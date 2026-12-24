import { APP_CONFIG } from '../config/env.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clampQty(value, min = 0, max = APP_CONFIG.maxQuantity) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num * 100) / 100));
}

export function sanitizeText(value, maxLength = 140) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function generateId(prefix = 'id') {
  const rand =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

export function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function stripDangerousKeys(input) {
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item));
  }
  if (!isPlainObject(input)) {
    return input;
  }
  const clean = {};
  for (const [key, val] of Object.entries(input)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(val);
  }
  return clean;
}

function sanitizeSafeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export function validateItem(raw) {
  const errors = [];
  if (!isPlainObject(raw)) {
    return { valid: false, errors: ['Item must be an object.'], value: null };
  }
  const name = sanitizeText(raw.name, 90);
  if (!name) errors.push('Item name is required.');

  const id = sanitizeText(raw.id || generateId('item'), 80);
  const category = sanitizeText(raw.category || 'Material', 40);
  const rarity = ['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(raw.rarity)
    ? raw.rarity
    : 'common';
  const unit = sanitizeText(raw.unit || 'pcs', 20) || 'pcs';
  const owned = clampQty(raw.owned ?? 0, 0);
  const icon = sanitizeText(raw.icon || 'gem', 32) || 'gem';
  const description = sanitizeText(raw.description || '', 300);

  if (errors.length) return { valid: false, errors, value: null };
  return {
    valid: true,
    errors: [],
    value: {
      id,
      name,
      category,
      rarity,
      unit,
      owned,
      icon,
      description,
      gameId: raw.gameId ? sanitizeText(raw.gameId, 40) : undefined,
      gameName: raw.gameName ? sanitizeText(raw.gameName, 60) : undefined,
      modId: raw.modId ? sanitizeText(raw.modId, 40) : null,
      modName: raw.modName ? sanitizeText(raw.modName, 60) : null,
      origin: sanitizeText(raw.origin || 'custom', 24) || 'custom',
      progressionStage: raw.progressionStage ? sanitizeText(raw.progressionStage, 60) : null,
      enchantingInfo: raw.enchantingInfo ? sanitizeText(raw.enchantingInfo, 220) : null,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    },
  };
}

export function validateRecipe(raw, knownItemIds = null) {
  const errors = [];
  if (!isPlainObject(raw)) {
    return { valid: false, errors: ['Recipe must be an object.'], value: null };
  }
  const id = sanitizeText(raw.id || generateId('rec'), 80);
  const name = sanitizeText(raw.name, 100);
  const outputItemId = sanitizeText(raw.outputItemId, 80);
  const outputQty = clampQty(raw.outputQty ?? 1, 1);

  if (!outputItemId) errors.push('Output item is required.');
  if (knownItemIds && outputItemId && !knownItemIds.has(outputItemId)) {
    errors.push('Output item does not exist in inventory.');
  }
  if (!Number.isFinite(outputQty) || outputQty <= 0) {
    errors.push('Output quantity must be at least 1.');
  }

  const rawIngredients = Array.isArray(raw.ingredients) ? raw.ingredients : [];
  const ingredients = [];
  const seenIng = new Set();
  for (const ing of rawIngredients) {
    if (!isPlainObject(ing)) continue;
    const itemId = sanitizeText(ing.itemId, 80);
    const qty = clampQty(ing.qty ?? 1, 1);
    if (!itemId) continue;
    if (knownItemIds && !knownItemIds.has(itemId)) {
      errors.push(`Ingredient "${itemId}" does not exist.`);
      continue;
    }
    if (seenIng.has(itemId)) {
      const existing = ingredients.find((entry) => entry.itemId === itemId);
      if (existing) existing.qty = clampQty(existing.qty + qty, 1);
    } else {
      seenIng.add(itemId);
      ingredients.push({ itemId, qty });
    }
  }
  if (ingredients.length === 0) {
    errors.push('At least one ingredient is required.');
  }

  const byproducts = [];
  if (Array.isArray(raw.byproducts)) {
    for (const bp of raw.byproducts) {
      if (!isPlainObject(bp)) continue;
      const itemId = sanitizeText(bp.itemId, 80);
      const qty = clampQty(bp.qty ?? 1, 1);
      if (!itemId) continue;
      if (knownItemIds && !knownItemIds.has(itemId)) continue;
      byproducts.push({ itemId, qty });
    }
  }

  const steps = Array.isArray(raw.steps)
    ? raw.steps
        .map((s) => sanitizeText(s, 220))
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const station = sanitizeText(raw.station || 'Workbench', 60) || 'Workbench';
  const craftTimeSec = clampQty(raw.craftTimeSec ?? 0, 0, 86400);
  const category = sanitizeText(raw.category || 'General', 40) || 'General';
  const notes = sanitizeText(raw.notes || '', 400);

  if (errors.length) return { valid: false, errors, value: null };
  return {
    valid: true,
    errors: [],
    value: {
      id,
      name: name || `${outputItemId} Recipe`,
      itemId: sanitizeText(raw.itemId || outputItemId, 80),
      itemName: sanitizeText(raw.itemName || name || outputItemId, 100),
      outputItemId,
      outputQty,
      station,
      craftTimeSec,
      category,
      ingredients,
      byproducts,
      steps,
      notes,
      gameId: raw.gameId ? sanitizeText(raw.gameId, 40) : undefined,
      gameName: raw.gameName ? sanitizeText(raw.gameName, 60) : undefined,
      modId: raw.modId ? sanitizeText(raw.modId, 40) : null,
      modName: raw.modName ? sanitizeText(raw.modName, 60) : null,
      gameVersion: raw.gameVersion ? sanitizeText(raw.gameVersion, 50) : 'Custom',
      sourceUrl: sanitizeSafeUrl(raw.sourceUrl),
      verifiedAt: raw.verifiedAt ? sanitizeText(raw.verifiedAt, 20) : new Date().toISOString().slice(0, 10),
      verified: Boolean(raw.verified),
      origin: sanitizeText(raw.origin || 'custom', 24) || 'custom',
      progressionStage: raw.progressionStage ? sanitizeText(raw.progressionStage, 60) : null,
      enchantingInfo: raw.enchantingInfo ? sanitizeText(raw.enchantingInfo, 220) : null,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    },
  };
}

export function validateProject(raw, knownItemIds = null) {
  const errors = [];
  if (!isPlainObject(raw)) {
    return { valid: false, errors: ['Project must be an object.'], value: null };
  }
  const id = sanitizeText(raw.id || generateId('proj'), 80);
  const name = sanitizeText(raw.name, 90);
  if (!name) errors.push('Project name is required.');

  const priority = ['low', 'medium', 'high'].includes(raw.priority) ? raw.priority : 'medium';
  const status = ['active', 'paused', 'completed'].includes(raw.status) ? raw.status : 'active';
  const description = sanitizeText(raw.description || '', 300);

  const rawGoals = Array.isArray(raw.goals) ? raw.goals : [];
  const goals = [];
  for (const g of rawGoals) {
    if (!isPlainObject(g)) continue;
    const itemId = sanitizeText(g.itemId, 80);
    const targetQty = clampQty(g.targetQty ?? 1, 1);
    const completedQty = clampQty(g.completedQty ?? 0, 0, targetQty);
    if (!itemId) continue;
    if (knownItemIds && !knownItemIds.has(itemId)) continue;
    goals.push({ itemId, targetQty, completedQty });
  }
  if (goals.length === 0) {
    errors.push('At least one valid crafting goal is required.');
  }

  if (errors.length) return { valid: false, errors, value: null };
  return {
    valid: true,
    errors: [],
    value: {
      id,
      name,
      description,
      priority,
      status,
      goals,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    },
  };
}

export function validateWorkspacePayload(rawPayload) {
  const errors = [];
  if (!isPlainObject(rawPayload)) {
    return { valid: false, errors: ['Imported file must be a JSON object.'], value: null };
  }
  const clean = stripDangerousKeys(rawPayload);

  if (!Array.isArray(clean.items) || !Array.isArray(clean.recipes) || !Array.isArray(clean.projects)) {
    return {
      valid: false,
      errors: ['Workspace JSON must include "items", "recipes", and "projects" arrays.'],
      value: null,
    };
  }

  const items = [];
  const itemIds = new Set();
  for (const rawItem of clean.items) {
    const res = validateItem(rawItem);
    if (!res.valid) {
      errors.push(`Invalid item: ${res.errors.join(' ')}`);
      continue;
    }
    if (!itemIds.has(res.value.id)) {
      itemIds.add(res.value.id);
      items.push(res.value);
    }
  }

  const recipes = [];
  const recipeIds = new Set();
  for (const rawRec of clean.recipes) {
    const res = validateRecipe(rawRec, itemIds);
    if (!res.valid) {
      errors.push(`Invalid recipe: ${res.errors.join(' ')}`);
      continue;
    }
    if (!recipeIds.has(res.value.id)) {
      recipeIds.add(res.value.id);
      recipes.push(res.value);
    }
  }

  const projects = [];
  const projectIds = new Set();
  for (const rawProj of clean.projects) {
    const res = validateProject(rawProj, itemIds);
    if (!res.valid) {
      errors.push(`Invalid project: ${res.errors.join(' ')}`);
      continue;
    }
    if (!projectIds.has(res.value.id)) {
      projectIds.add(res.value.id);
      projects.push(res.value);
    }
  }

  const settings = isPlainObject(clean.settings)
    ? {
        theme: clean.settings.theme === 'light' ? 'light' : 'dark',
        presetName: sanitizeText(clean.settings.presetName || 'Custom Workspace', 60),
      }
    : { theme: 'dark', presetName: 'Custom Workspace' };

  if (errors.length > 0 && items.length === 0) {
    return { valid: false, errors, value: null };
  }

  return {
    valid: true,
    errors,
    value: {
      items,
      recipes,
      projects,
      settings,
      gameContext: isPlainObject(clean.gameContext) ? clean.gameContext : null,
    },
  };
}
