import {
  getRecord,
  getAllRecords,
  putRecord,
  deleteRecord,
  checkDatabaseHealth,
} from './database.js';
import { APP_CONFIG } from '../config/env.js';
import { validateWorkspacePayload } from '../engine/validator.js';

export async function loadActiveGamePrefs() {
  const row = await getRecord('meta', 'activeGame');
  const settingsRow = await getRecord('meta', 'settings');
  return {
    activeGame: row?.value || {
      gameId: APP_CONFIG.defaultGameId,
      version: null,
      enabledModIds: [],
    },
    settings: settingsRow?.value || { theme: 'dark', presetName: 'Minecraft' },
  };
}

export async function saveActiveGamePrefs(activeGame) {
  return putRecord('meta', { key: 'activeGame', value: activeGame });
}

export async function saveSettings(settings) {
  return putRecord('meta', { key: 'settings', value: settings });
}

export async function loadGameOverlay(contextKey) {
  const existing = await getRecord('gameContexts', contextKey);
  if (existing) {
    return {
      contextKey,
      inventoryOverrides: existing.inventoryOverrides || {},
      customItems: Array.isArray(existing.customItems) ? existing.customItems : [],
      customRecipes: Array.isArray(existing.customRecipes) ? existing.customRecipes : [],
      deletedRecipeIds: Array.isArray(existing.deletedRecipeIds) ? existing.deletedRecipeIds : [],
      projects: Array.isArray(existing.projects) ? existing.projects : null,
      updatedAt: existing.updatedAt || new Date().toISOString(),
    };
  }
  return {
    contextKey,
    inventoryOverrides: {},
    customItems: [],
    customRecipes: [],
    deletedRecipeIds: [],
    projects: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function saveGameOverlay(overlay) {
  const record = {
    ...overlay,
    updatedAt: new Date().toISOString(),
  };
  await putRecord('gameContexts', record);
  return record;
}

export async function clearGameOverlay(contextKey) {
  return deleteRecord('gameContexts', contextKey);
}

export async function listSavedOverlays() {
  return getAllRecords('gameContexts');
}

export function exportWorkspaceJson({
  gameId,
  gameName,
  version,
  enabledModIds,
  items,
  recipes,
  projects,
  settings,
}) {
  return JSON.stringify(
    {
      app: APP_CONFIG.appName,
      version: APP_CONFIG.version,
      exportedAt: new Date().toISOString(),
      gameContext: { gameId, gameName, version, enabledModIds },
      settings,
      items,
      recipes,
      projects,
    },
    null,
    2,
  );
}

export function parseAndValidateImportJson(jsonString) {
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
  return { ...validation.value, warnings: validation.errors };
}

export { checkDatabaseHealth };
