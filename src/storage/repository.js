import {
  getAllRecords,
  putRecord,
  deleteRecord,
  replaceAllData,
  checkDatabaseHealth,
} from './database.js';
import { getPresetById } from '../data/seedData.js';
import { APP_CONFIG } from '../config/env.js';
import { validateWorkspacePayload } from '../engine/validator.js';

export async function loadWorkspace() {
  const [items, recipes, projects, metaRows] = await Promise.all([
    getAllRecords('items'),
    getAllRecords('recipes'),
    getAllRecords('projects'),
    getAllRecords('meta'),
  ]);

  const meta = new Map(metaRows.map((row) => [row.key, row.value]));
  const isSeeded = Boolean(meta.get('seeded'));

  if (!isSeeded && items.length === 0 && recipes.length === 0) {
    const preset = getPresetById('aetherworks');
    await replaceAllData(preset);
    const health = await checkDatabaseHealth();
    return { ...preset, health };
  }

  const settings = meta.get('settings') || { theme: 'dark', presetName: 'Aetherworks & Ironhearth' };
  const health = await checkDatabaseHealth();
  return { items, recipes, projects, settings, health };
}

export async function saveItem(item) {
  return putRecord('items', item);
}

export async function saveItemsBulk(items) {
  await Promise.all(items.map((item) => putRecord('items', item)));
}

export async function deleteItem(itemId) {
  return deleteRecord('items', itemId);
}

export async function saveRecipe(recipe) {
  return putRecord('recipes', recipe);
}

export async function deleteRecipe(recipeId) {
  return deleteRecord('recipes', recipeId);
}

export async function saveProject(project) {
  return putRecord('projects', project);
}

export async function deleteProject(projectId) {
  return deleteRecord('projects', projectId);
}

export async function saveSettings(settings) {
  return putRecord('meta', { key: 'settings', value: settings });
}

export async function resetToPreset(presetId) {
  const preset = getPresetById(presetId);
  await replaceAllData(preset);
  const health = await checkDatabaseHealth();
  return { ...preset, health };
}

export async function clearWorkspace() {
  const empty = {
    items: [],
    recipes: [],
    projects: [],
    settings: { theme: 'dark', presetName: 'Blank Workspace' },
  };
  await replaceAllData(empty);
  const health = await checkDatabaseHealth();
  return { ...empty, health };
}

export function exportWorkspaceJson({ items, recipes, projects, settings }) {
  return JSON.stringify(
    {
      app: APP_CONFIG.appName,
      version: APP_CONFIG.version,
      exportedAt: new Date().toISOString(),
      settings,
      items,
      recipes,
      projects,
    },
    null,
    2,
  );
}

export async function importWorkspaceJson(jsonString) {
  if (jsonString.length > APP_CONFIG.maxImportBytes) {
    throw new Error('Import file exceeds the 5 MB safety limit.');
  }
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  const validation = validateWorkspacePayload(parsed);
  if (!validation.valid) {
    throw new Error(validation.errors[0] || 'Invalid workspace format.');
  }

  await replaceAllData(validation.value);
  const health = await checkDatabaseHealth();
  return { ...validation.value, warnings: validation.errors, health };
}

export { checkDatabaseHealth };
