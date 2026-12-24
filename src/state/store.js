import {
  loadActiveGamePrefs,
  saveActiveGamePrefs,
  loadGameOverlay,
  saveGameOverlay,
  clearGameOverlay,
  saveSettings,
  exportWorkspaceJson,
  parseAndValidateImportJson,
  checkDatabaseHealth,
} from '../storage/repository.js';
import { resolveGameDataset } from '../databases/registry.js';
import { validateItem, validateRecipe, validateProject, clampQty } from '../engine/validator.js';
import { detectCycle, buildRecipesByOutputMap } from '../engine/graph.js';
import { applyCraftToInventory } from '../engine/calculator.js';
import { APP_CONFIG } from '../config/env.js';

const listeners = new Set();

const state = {
  ready: false,
  route: 'dashboard',
  gameContext: {
    gameId: APP_CONFIG.defaultGameId,
    gameName: 'Minecraft',
    shortName: 'Minecraft',
    version: '1.21',
    versions: [],
    enabledModIds: [],
    activeMods: [],
    availableMods: [],
    contextKey: 'minecraft@1.21::vanilla',
    sourceLabel: 'Minecraft Wiki',
    sourceHomeUrl: 'https://minecraft.wiki/',
    verifiedAt: '2026-12-23',
    featuredItemId: 'mc:netherite_pickaxe',
  },
  overlay: null,
  items: [],
  recipes: [],
  projects: [],
  settings: { theme: 'dark', presetName: 'Minecraft' },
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
    recipeOrigin: 'all',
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

function mergeResolvedWithOverlay(resolved, overlay) {
  const invOverrides = overlay.inventoryOverrides || {};
  const deletedIds = new Set(overlay.deletedRecipeIds || []);

  const itemMap = new Map();
  for (const item of resolved.items) {
    const owned = item.id in invOverrides ? Number(invOverrides[item.id]) : Number(item.owned || 0);
    itemMap.set(item.id, { ...item, owned: clampQty(owned, 0) });
  }
  for (const custom of overlay.customItems || []) {
    const owned = custom.id in invOverrides ? Number(invOverrides[custom.id]) : Number(custom.owned || 0);
    itemMap.set(custom.id, {
      ...custom,
      origin: 'custom',
      gameId: resolved.gameId,
      gameName: resolved.gameName,
      owned: clampQty(owned, 0),
    });
  }

  const recipeMap = new Map();
  for (const recipe of resolved.recipes) {
    if (deletedIds.has(recipe.id)) continue;
    recipeMap.set(recipe.id, recipe);
  }
  for (const customRec of overlay.customRecipes || []) {
    if (deletedIds.has(customRec.id)) continue;
    recipeMap.set(customRec.id, {
      ...customRec,
      origin: 'custom',
      verified: Boolean(customRec.verified),
      gameId: resolved.gameId,
      gameName: resolved.gameName,
    });
  }

  const projects = Array.isArray(overlay.projects)
    ? overlay.projects
    : resolved.starterProjects.map((p) => ({ ...p, goals: p.goals.map((g) => ({ ...g })) }));

  return {
    items: Array.from(itemMap.values()),
    recipes: Array.from(recipeMap.values()),
    projects,
  };
}

async function activateGameContext({ gameId, version = null, enabledModIds = [] }, resetTree = true) {
  const resolved = resolveGameDataset({ gameId, version, enabledModIds });
  const overlay = await loadGameOverlay(resolved.contextKey);
  if (overlay.projects === null) {
    overlay.projects = resolved.starterProjects.map((p) => ({ ...p, goals: p.goals.map((g) => ({ ...g })) }));
    await saveGameOverlay(overlay);
  }

  const merged = mergeResolvedWithOverlay(resolved, overlay);

  state.gameContext = {
    gameId: resolved.gameId,
    gameName: resolved.gameName,
    shortName: resolved.shortName,
    version: resolved.version,
    versions: resolved.versions,
    enabledModIds: resolved.enabledModIds,
    activeMods: resolved.activeMods,
    availableMods: resolved.availableMods,
    contextKey: resolved.contextKey,
    sourceLabel: resolved.sourceLabel,
    sourceHomeUrl: resolved.sourceHomeUrl,
    verifiedAt: resolved.verifiedAt,
    featuredItemId: resolved.featuredItemId,
  };
  state.overlay = overlay;
  state.items = merged.items;
  state.recipes = merged.recipes;
  state.projects = merged.projects;

  const modSuffix = resolved.activeMods.length ? ` + ${resolved.activeMods.map((m) => m.name).join(', ')}` : '';
  state.settings = { ...state.settings, presetName: `${resolved.shortName} ${resolved.version}${modSuffix}` };

  if (resetTree || !state.items.some((i) => i.id === state.tree.targetItemId)) {
    state.tree = {
      ...state.tree,
      targetItemId: resolved.featuredItemId || merged.items[0]?.id || null,
      targetQty: 1,
      collapsedNodeIds: [],
      selectedNodeId: null,
      selectedItemId: null,
    };
  }

  state.filters = {
    ...state.filters,
    recipeStation: 'all',
    recipeCategory: 'all',
    recipeOrigin: 'all',
    recipeMultiStepOnly: false,
  };

  await saveActiveGamePrefs({
    gameId: resolved.gameId,
    version: resolved.version,
    enabledModIds: resolved.enabledModIds,
  });

  state.health = await checkDatabaseHealth();
}

export async function initStore() {
  const { activeGame, settings } = await loadActiveGamePrefs();
  state.settings = settings || { theme: 'dark', presetName: 'Minecraft 1.21' };
  const savedTheme = globalThis.localStorage?.getItem('crafttree_theme');
  applyTheme(savedTheme || state.settings.theme || 'dark');

  await activateGameContext(activeGame, true);
  state.ready = true;
  notify();
}

export async function selectGame(gameId, { version = null, enabledModIds = [] } = {}) {
  await activateGameContext({ gameId, version, enabledModIds }, true);
  notify();
}

export async function setGameVersion(version) {
  await activateGameContext(
    {
      gameId: state.gameContext.gameId,
      version,
      enabledModIds: state.gameContext.enabledModIds,
    },
    false,
  );
  notify();
}

export async function toggleGameMod(modId) {
  const current = new Set(state.gameContext.enabledModIds || []);
  if (current.has(modId)) current.delete(modId);
  else current.add(modId);
  await activateGameContext(
    {
      gameId: state.gameContext.gameId,
      version: state.gameContext.version,
      enabledModIds: Array.from(current),
    },
    true,
  );
  notify();
}

export async function refreshHealth() {
  state.health = await checkDatabaseHealth();
  notify();
}

export function setRoute(route) {
  const allowed = new Set(['games', 'dashboard', 'tree', 'recipes', 'resources', 'projects']);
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

async function persistOverlay() {
  state.overlay = await saveGameOverlay(state.overlay);
  state.health = await checkDatabaseHealth();
}

export async function upsertItem(rawItem) {
  const validation = validateItem(rawItem);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }
  const existingIdx = state.items.findIndex((i) => i.id === validation.value.id);
  const existing = existingIdx >= 0 ? state.items[existingIdx] : null;
  const item = {
    ...validation.value,
    gameId: state.gameContext.gameId,
    gameName: state.gameContext.gameName,
    origin: existing && existing.origin !== 'custom' ? existing.origin : 'custom',
    updatedAt: new Date().toISOString(),
  };

  if (existing && existing.origin !== 'custom') {
    state.overlay.inventoryOverrides = {
      ...state.overlay.inventoryOverrides,
      [item.id]: item.owned,
    };
  } else {
    const customs = [...(state.overlay.customItems || [])];
    const cIdx = customs.findIndex((c) => c.id === item.id);
    if (cIdx >= 0) customs[cIdx] = item;
    else customs.push(item);
    state.overlay.customItems = customs;
    state.overlay.inventoryOverrides = {
      ...state.overlay.inventoryOverrides,
      [item.id]: item.owned,
    };
  }

  await persistOverlay();

  if (existingIdx >= 0) {
    state.items = state.items.map((i) => (i.id === item.id ? item : i));
  } else {
    state.items = [...state.items, item];
  }
  if (!state.tree.targetItemId) state.tree.targetItemId = item.id;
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

  state.overlay.inventoryOverrides = {
    ...state.overlay.inventoryOverrides,
    [itemId]: nextOwned,
  };
  await persistOverlay();

  state.items = state.items.map((i) => (i.id === itemId ? updated : i));
  notify();
  return updated;
}

export async function removeItem(itemId) {
  const item = state.items.find((i) => i.id === itemId);
  if (item && item.origin !== 'custom') {
    throw new Error('Official database items cannot be deleted. You can reset stock to 0 instead.');
  }
  const usedInRecipe = state.recipes.find(
    (r) => r.outputItemId === itemId || (r.ingredients || []).some((ing) => ing.itemId === itemId),
  );
  if (usedInRecipe) {
    throw new Error(`Cannot delete: this resource is used in recipe "${usedInRecipe.name}".`);
  }

  state.overlay.customItems = (state.overlay.customItems || []).filter((i) => i.id !== itemId);
  delete state.overlay.inventoryOverrides[itemId];
  state.overlay.projects = (state.overlay.projects || []).map((proj) => ({
    ...proj,
    goals: (proj.goals || []).filter((g) => g.itemId !== itemId),
  }));
  await persistOverlay();

  state.items = state.items.filter((i) => i.id !== itemId);
  state.projects = state.overlay.projects;
  if (state.tree.targetItemId === itemId) {
    state.tree.targetItemId = state.gameContext.featuredItemId || state.items[0]?.id || null;
  }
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

  const outputItem = state.items.find((i) => i.id === candidate.outputItemId);
  const recipe = {
    ...candidate,
    itemName: outputItem?.name || candidate.name,
    gameId: state.gameContext.gameId,
    gameName: state.gameContext.gameName,
    gameVersion: `${state.gameContext.version} (Custom)`,
    origin: 'custom',
    verified: false,
    updatedAt: new Date().toISOString(),
  };

  const customs = [...(state.overlay.customRecipes || [])];
  const cIdx = customs.findIndex((r) => r.id === recipe.id);
  if (cIdx >= 0) customs[cIdx] = recipe;
  else customs.push(recipe);
  state.overlay.customRecipes = customs;
  state.overlay.deletedRecipeIds = (state.overlay.deletedRecipeIds || []).filter((id) => id !== recipe.id);
  await persistOverlay();

  const idx = state.recipes.findIndex((r) => r.id === recipe.id);
  if (idx >= 0) {
    state.recipes = state.recipes.map((r) => (r.id === recipe.id ? recipe : r));
  } else {
    state.recipes = [...state.recipes, recipe];
  }
  notify();
  return recipe;
}

export async function removeRecipe(recipeId) {
  const customOnly = (state.overlay.customRecipes || []).some((r) => r.id === recipeId);
  if (customOnly) {
    state.overlay.customRecipes = state.overlay.customRecipes.filter((r) => r.id !== recipeId);
  }
  if (!state.overlay.deletedRecipeIds.includes(recipeId)) {
    state.overlay.deletedRecipeIds = [...state.overlay.deletedRecipeIds, recipeId];
  }
  await persistOverlay();

  state.recipes = state.recipes.filter((r) => r.id !== recipeId);
  notify();
}

export async function executeCraft(recipeId, count = 1, projectId = null) {
  const recipe = state.recipes.find((r) => r.id === recipeId);
  if (!recipe) throw new Error('Recipe not found.');
  const { updatedItems, deltas } = applyCraftToInventory(recipe, count, state.items);

  for (const [itemId] of Object.entries(deltas)) {
    const updatedItem = updatedItems.find((i) => i.id === itemId);
    if (updatedItem) {
      state.overlay.inventoryOverrides[itemId] = updatedItem.owned;
    }
  }

  state.items = updatedItems;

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
        state.projects = state.projects.map((p) => (p.id === proj.id ? updatedProj : p));
        state.overlay.projects = state.projects;
      }
    }
  }

  await persistOverlay();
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
  const idx = state.projects.findIndex((p) => p.id === project.id);
  if (idx >= 0) {
    state.projects = state.projects.map((p) => (p.id === project.id ? project : p));
  } else {
    state.projects = [project, ...state.projects];
  }
  state.overlay.projects = state.projects;
  await persistOverlay();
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
  state.projects = state.projects.map((p) => (p.id === projectId ? updated : p));
  state.overlay.projects = state.projects;
  await persistOverlay();
  notify();
  return updated;
}

export async function removeProject(projectId) {
  state.projects = state.projects.filter((p) => p.id !== projectId);
  state.overlay.projects = state.projects;
  await persistOverlay();
  notify();
}

export async function resetCurrentGameContext() {
  await clearGameOverlay(state.gameContext.contextKey);
  await activateGameContext(
    {
      gameId: state.gameContext.gameId,
      version: state.gameContext.version,
      enabledModIds: state.gameContext.enabledModIds,
    },
    true,
  );
  notify();
}

export function getExportJson() {
  return exportWorkspaceJson({
    gameId: state.gameContext.gameId,
    gameName: state.gameContext.gameName,
    version: state.gameContext.version,
    enabledModIds: state.gameContext.enabledModIds,
    items: state.items,
    recipes: state.recipes,
    projects: state.projects,
    settings: state.settings,
  });
}

export async function importJson(jsonString) {
  const result = parseAndValidateImportJson(jsonString);
  const resolved = resolveGameDataset({
    gameId: state.gameContext.gameId,
    version: state.gameContext.version,
    enabledModIds: state.gameContext.enabledModIds,
  });
  const officialItemIds = new Set(resolved.items.map((i) => i.id));
  const officialRecipeIds = new Set(resolved.recipes.map((r) => r.id));

  for (const item of result.items) {
    state.overlay.inventoryOverrides[item.id] = item.owned;
    if (!officialItemIds.has(item.id)) {
      state.overlay.customItems = [
        ...(state.overlay.customItems || []).filter((c) => c.id !== item.id),
        { ...item, origin: 'custom' },
      ];
    }
  }
  for (const rec of result.recipes) {
    if (!officialRecipeIds.has(rec.id)) {
      state.overlay.customRecipes = [
        ...(state.overlay.customRecipes || []).filter((c) => c.id !== rec.id),
        { ...rec, origin: 'custom', verified: false },
      ];
    }
  }
  if (result.projects.length > 0) {
    state.overlay.projects = result.projects;
  }

  await persistOverlay();
  await activateGameContext(
    {
      gameId: state.gameContext.gameId,
      version: state.gameContext.version,
      enabledModIds: state.gameContext.enabledModIds,
    },
    false,
  );
  notify();
  return result;
}

export function getRecipesByOutput() {
  return buildRecipesByOutputMap(state.recipes);
}
