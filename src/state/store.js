import {
  loadWorkspace,
  saveItem,
  saveItemsBulk,
  deleteItem,
  saveRecipe,
  deleteRecipe,
  saveProject,
  deleteProject,
  saveSettings,
  resetToPreset,
  clearWorkspace,
  exportWorkspaceJson,
  importWorkspaceJson,
  checkDatabaseHealth,
} from '../storage/repository.js';
import { validateItem, validateRecipe, validateProject, clampQty } from '../engine/validator.js';
import { detectCycle, buildRecipesByOutputMap } from '../engine/graph.js';
import { applyCraftToInventory } from '../engine/calculator.js';

const listeners = new Set();

const state = {
  ready: false,
  route: 'dashboard',
  items: [],
  recipes: [],
  projects: [],
  settings: { theme: 'dark', presetName: 'Aetherworks & Ironhearth' },
  health: { connected: false, driver: 'Initializing', recordCount: 0, latencyMs: 0 },
  globalSearch: '',
  tree: {
    targetItemId: null,
    targetQty: 1,
    useInventory: true,
    highlightBottlenecks: true,
    orientation: 'horizontal',
    collapsedNodeIds: [],
    selectedNodeId: null,
    selectedItemId: null,
    zoom: 1,
  },
  filters: {
    recipeSearch: '',
    recipeStation: 'all',
    recipeCategory: 'all',
    recipeMultiStepOnly: false,
    resourceSearch: '',
    resourceFilter: 'all',
    projectFilter: 'all',
  },
};

function notify() {
  for (const listener of listeners) {
    listener(state);
  }
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getState() {
  return state;
}

function applyTheme(theme) {
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safeTheme);
  state.settings = { ...state.settings, theme: safeTheme };
}

function pickDefaultTreeItem(items, recipes) {
  if (!items.length) return null;
  const preferred = items.find((i) => i.id === 'skyforge-beacon');
  if (preferred) return preferred.id;
  if (recipes.length > 0) {
    const outputIds = new Set(recipes.map((r) => r.outputItemId));
    const ingredientIds = new Set(recipes.flatMap((r) => (r.ingredients || []).map((x) => x.itemId)));
    const topLevel = items.find((i) => outputIds.has(i.id) && !ingredientIds.has(i.id));
    if (topLevel) return topLevel.id;
    return recipes[recipes.length - 1].outputItemId;
  }
  return items[0].id;
}

export async function initStore() {
  const workspace = await loadWorkspace();
  state.items = workspace.items;
  state.recipes = workspace.recipes;
  state.projects = workspace.projects;
  state.settings = workspace.settings || { theme: 'dark', presetName: 'Aetherworks & Ironhearth' };
  state.health = workspace.health;

  const savedTheme = globalThis.localStorage?.getItem('crafttree_theme');
  applyTheme(savedTheme || state.settings.theme || 'dark');

  state.tree.targetItemId = pickDefaultTreeItem(state.items, state.recipes);
  state.ready = true;
  notify();
}

export async function refreshHealth() {
  state.health = await checkDatabaseHealth();
  notify();
}

export function setRoute(route) {
  const allowed = new Set(['dashboard', 'tree', 'recipes', 'resources', 'projects']);
  const next = allowed.has(route) ? route : 'dashboard';
  if (state.route !== next) {
    state.route = next;
    notify();
  }
}

export async function toggleTheme() {
  const nextTheme = state.settings.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  try {
    globalThis.localStorage?.setItem('crafttree_theme', nextTheme);
    await saveSettings(state.settings);
  } catch {
    // Non-fatal
  }
  notify();
}

export function setGlobalSearch(query) {
  state.globalSearch = query;
  state.filters.recipeSearch = query;
  state.filters.resourceSearch = query;
  notify();
}

export function updateFilters(partial) {
  state.filters = { ...state.filters, ...partial };
  notify();
}

export function updateTreeState(partial) {
  state.tree = { ...state.tree, ...partial };
  notify();
}

export function openItemInTree(itemId, qty = 1) {
  state.tree = {
    ...state.tree,
    targetItemId: itemId,
    targetQty: clampQty(qty, 1),
    collapsedNodeIds: [],
    selectedItemId: itemId,
    selectedNodeId: null,
  };
  state.route = 'tree';
  if (globalThis.location.hash !== '#/tree') {
    globalThis.location.hash = '#/tree';
  }
  notify();
}

export async function upsertItem(rawItem) {
  const validation = validateItem(rawItem);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }
  const item = { ...validation.value, updatedAt: new Date().toISOString() };
  await saveItem(item);

  const idx = state.items.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    state.items = state.items.map((i) => (i.id === item.id ? item : i));
  } else {
    state.items = [...state.items, item];
  }
  if (!state.tree.targetItemId) state.tree.targetItemId = item.id;
  state.health = await checkDatabaseHealth();
  notify();
  return item;
}

export async function adjustItemStock(itemId, deltaOrValue, isAbsolute = false) {
  const existing = state.items.find((i) => i.id === itemId);
  if (!existing) throw new Error('Item not found.');
  const nextOwned = isAbsolute
    ? clampQty(deltaOrValue, 0)
    : clampQty((existing.owned || 0) + Number(deltaOrValue || 0), 0);
  const updated = { ...existing, owned: nextOwned, updatedAt: new Date().toISOString() };
  await saveItem(updated);
  state.items = state.items.map((i) => (i.id === itemId ? updated : i));
  notify();
  return updated;
}

export async function removeItem(itemId) {
  const usedInRecipe = state.recipes.find(
    (r) => r.outputItemId === itemId || (r.ingredients || []).some((ing) => ing.itemId === itemId),
  );
  if (usedInRecipe) {
    throw new Error(`Cannot delete: this resource is used in recipe "${usedInRecipe.name}".`);
  }
  await deleteItem(itemId);
  state.items = state.items.filter((i) => i.id !== itemId);
  state.projects = state.projects.map((proj) => ({
    ...proj,
    goals: (proj.goals || []).filter((g) => g.itemId !== itemId),
  }));
  if (state.tree.targetItemId === itemId) {
    state.tree.targetItemId = pickDefaultTreeItem(state.items, state.recipes);
  }
  state.health = await checkDatabaseHealth();
  notify();
}

export async function upsertRecipe(rawRecipe) {
  const itemIds = new Set(state.items.map((i) => i.id));
  const validation = validateRecipe(rawRecipe, itemIds);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }
  const candidate = validation.value;

  const cycle = detectCycle(state.recipes, candidate);
  if (cycle.hasCycle) {
    const names = cycle.path.map((id) => state.items.find((i) => i.id === id)?.name || id);
    throw new Error(`Circular dependency detected: ${names.join(' → ')}.`);
  }

  const recipe = { ...candidate, updatedAt: new Date().toISOString() };
  await saveRecipe(recipe);

  const idx = state.recipes.findIndex((r) => r.id === recipe.id);
  if (idx >= 0) {
    state.recipes = state.recipes.map((r) => (r.id === recipe.id ? recipe : r));
  } else {
    state.recipes = [...state.recipes, recipe];
  }
  state.health = await checkDatabaseHealth();
  notify();
  return recipe;
}

export async function removeRecipe(recipeId) {
  await deleteRecipe(recipeId);
  state.recipes = state.recipes.filter((r) => r.id !== recipeId);
  state.health = await checkDatabaseHealth();
  notify();
}

export async function executeCraft(recipeId, count = 1, projectId = null) {
  const recipe = state.recipes.find((r) => r.id === recipeId);
  if (!recipe) throw new Error('Recipe not found.');
  const { updatedItems, deltas } = applyCraftToInventory(recipe, count, state.items);

  const changedItems = updatedItems.filter((item) => deltas[item.id]);
  await saveItemsBulk(changedItems);
  state.items = updatedItems;

  // If executing within a project and the crafted output matches a goal, increment completedQty
  if (projectId) {
    const proj = state.projects.find((p) => p.id === projectId);
    if (proj) {
      const produced = (recipe.outputQty || 1) * Math.max(1, Math.floor(count));
      let changed = false;
      const goals = (proj.goals || []).map((g) => {
        if (g.itemId === recipe.outputItemId && g.completedQty < g.targetQty) {
          changed = true;
          return { ...g, completedQty: Math.min(g.targetQty, g.completedQty + produced) };
        }
        return g;
      });
      if (changed) {
        const allDone = goals.every((g) => g.completedQty >= g.targetQty);
        const updatedProj = {
          ...proj,
          goals,
          status: allDone ? 'completed' : proj.status,
          updatedAt: new Date().toISOString(),
        };
        await saveProject(updatedProj);
        state.projects = state.projects.map((p) => (p.id === proj.id ? updatedProj : p));
      }
    }
  }

  state.health = await checkDatabaseHealth();
  notify();
  return { recipe, count, produced: (recipe.outputQty || 1) * Math.max(1, Math.floor(count)) };
}

export async function upsertProject(rawProject) {
  const itemIds = new Set(state.items.map((i) => i.id));
  const validation = validateProject(rawProject, itemIds);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }
  const project = { ...validation.value, updatedAt: new Date().toISOString() };
  await saveProject(project);

  const idx = state.projects.findIndex((p) => p.id === project.id);
  if (idx >= 0) {
    state.projects = state.projects.map((p) => (p.id === project.id ? project : p));
  } else {
    state.projects = [project, ...state.projects];
  }
  state.health = await checkDatabaseHealth();
  notify();
  return project;
}

export async function updateProjectGoalProgress(projectId, itemId, nextCompletedQty) {
  const proj = state.projects.find((p) => p.id === projectId);
  if (!proj) throw new Error('Project not found.');
  const goals = (proj.goals || []).map((g) =>
    g.itemId === itemId ? { ...g, completedQty: clampQty(nextCompletedQty, 0, g.targetQty) } : g,
  );
  const allDone = goals.length > 0 && goals.every((g) => g.completedQty >= g.targetQty);
  const updated = {
    ...proj,
    goals,
    status: allDone ? 'completed' : proj.status === 'completed' ? 'active' : proj.status,
    updatedAt: new Date().toISOString(),
  };
  await saveProject(updated);
  state.projects = state.projects.map((p) => (p.id === projectId ? updated : p));
  notify();
  return updated;
}

export async function removeProject(projectId) {
  await deleteProject(projectId);
  state.projects = state.projects.filter((p) => p.id !== projectId);
  state.health = await checkDatabaseHealth();
  notify();
}

export async function loadPreset(presetId) {
  const workspace = await resetToPreset(presetId);
  state.items = workspace.items;
  state.recipes = workspace.recipes;
  state.projects = workspace.projects;
  state.settings = { ...workspace.settings, theme: state.settings.theme };
  state.health = workspace.health;
  state.tree.targetItemId = pickDefaultTreeItem(state.items, state.recipes);
  state.tree.collapsedNodeIds = [];
  state.tree.selectedNodeId = null;
  state.tree.selectedItemId = null;
  await saveSettings(state.settings);
  notify();
}

export async function resetBlankWorkspace() {
  const workspace = await clearWorkspace();
  state.items = [];
  state.recipes = [];
  state.projects = [];
  state.settings = { ...workspace.settings, theme: state.settings.theme };
  state.health = workspace.health;
  state.tree.targetItemId = null;
  state.tree.collapsedNodeIds = [];
  state.tree.selectedNodeId = null;
  state.tree.selectedItemId = null;
  await saveSettings(state.settings);
  notify();
}

export function getExportJson() {
  return exportWorkspaceJson({
    items: state.items,
    recipes: state.recipes,
    projects: state.projects,
    settings: state.settings,
  });
}

export async function importJson(jsonString) {
  const result = await importWorkspaceJson(jsonString);
  state.items = result.items;
  state.recipes = result.recipes;
  state.projects = result.projects;
  state.settings = result.settings;
  state.health = result.health;
  applyTheme(state.settings.theme || 'dark');
  state.tree.targetItemId = pickDefaultTreeItem(state.items, state.recipes);
  state.tree.collapsedNodeIds = [];
  notify();
  return result;
}

export function getRecipesByOutput() {
  return buildRecipesByOutputMap(state.recipes);
}
