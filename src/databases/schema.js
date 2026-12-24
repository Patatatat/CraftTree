/**
 * Validation schema for modular CraftTree game and mod crafting databases.
 * Ensures every official recipe carries complete provenance, versioning,
 * and integrity metadata before being displayed or merged into trees.
 */

export const VERIFIED_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const REQUIRED_RECIPE_FIELDS = Object.freeze([
  'gameId',
  'gameName',
  'modId',
  'modName',
  'itemId',
  'itemName',
  'ingredients',
  'outputItemId',
  'outputQty',
  'station',
  'gameVersion',
  'sourceUrl',
  'verifiedAt',
  'verified',
]);

export function isValidHttpsUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('https://')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function validateDatabaseItem(item, { expectedGameId = null, expectedModId = undefined } = {}) {
  const errors = [];
  if (!item || typeof item !== 'object') {
    return { valid: false, errors: ['Item must be an object.'] };
  }
  if (!item.id || typeof item.id !== 'string') errors.push('Missing item.id');
  if (!item.name || typeof item.name !== 'string') errors.push(`Item "${item.id}": missing name`);
  if (!item.category || typeof item.category !== 'string') errors.push(`Item "${item.id}": missing category`);
  if (expectedGameId && item.gameId && item.gameId !== expectedGameId) {
    errors.push(`Item "${item.id}": gameId "${item.gameId}" does not match "${expectedGameId}"`);
  }
  if (expectedModId !== undefined && item.modId !== expectedModId) {
    errors.push(`Item "${item.id}": modId "${item.modId}" does not match "${expectedModId}"`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateDatabaseRecipe(recipe, knownItemIds = null) {
  const errors = [];
  if (!recipe || typeof recipe !== 'object') {
    return { valid: false, errors: ['Recipe must be an object.'] };
  }

  for (const field of REQUIRED_RECIPE_FIELDS) {
    if (!(field in recipe) || recipe[field] === undefined) {
      errors.push(`Recipe "${recipe.id || '?'}": missing required field "${field}"`);
    }
  }

  if (!recipe.id || typeof recipe.id !== 'string') errors.push('Recipe missing id');
  if (!isValidHttpsUrl(recipe.sourceUrl)) {
    errors.push(`Recipe "${recipe.id}": sourceUrl must be a valid https:// URL`);
  }
  if (!VERIFIED_DATE_PATTERN.test(String(recipe.verifiedAt || ''))) {
    errors.push(`Recipe "${recipe.id}": verifiedAt must be YYYY-MM-DD`);
  }
  if (typeof recipe.verified !== 'boolean') {
    errors.push(`Recipe "${recipe.id}": verified must be a boolean`);
  }
  if (!Number.isFinite(recipe.outputQty) || recipe.outputQty < 1) {
    errors.push(`Recipe "${recipe.id}": outputQty must be >= 1`);
  }
  if (knownItemIds && recipe.outputItemId && !knownItemIds.has(recipe.outputItemId)) {
    errors.push(`Recipe "${recipe.id}": unknown outputItemId "${recipe.outputItemId}"`);
  }
  if (!Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
    errors.push(`Recipe "${recipe.id}": must include at least one ingredient`);
  } else {
    for (const ing of recipe.ingredients) {
      if (!ing || !ing.itemId || !Number.isFinite(ing.qty) || ing.qty < 1) {
        errors.push(`Recipe "${recipe.id}": invalid ingredient entry`);
        continue;
      }
      if (knownItemIds && !knownItemIds.has(ing.itemId)) {
        errors.push(`Recipe "${recipe.id}": unknown ingredient itemId "${ing.itemId}"`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateGameDataset(dataset) {
  const errors = [];
  if (!dataset || typeof dataset !== 'object') {
    return { valid: false, errors: ['Game dataset must be an object.'] };
  }
  for (const key of ['id', 'name', 'defaultVersion', 'versions', 'items', 'recipes']) {
    if (!(key in dataset)) errors.push(`Game dataset missing "${key}"`);
  }
  if (!Array.isArray(dataset.versions) || dataset.versions.length === 0) {
    errors.push(`Game "${dataset.id}": versions must be a non-empty array`);
  }

  const itemIds = new Set();
  for (const item of dataset.items || []) {
    if (itemIds.has(item.id)) {
      errors.push(`Game "${dataset.id}": duplicate item id "${item.id}"`);
    }
    const res = validateDatabaseItem(item, { expectedGameId: dataset.id, expectedModId: null });
    errors.push(...res.errors);
    itemIds.add(item.id);
  }

  const recipeIds = new Set();
  for (const recipe of dataset.recipes || []) {
    if (recipeIds.has(recipe.id)) {
      errors.push(`Game "${dataset.id}": duplicate recipe id "${recipe.id}"`);
    }
    const res = validateDatabaseRecipe(recipe, itemIds);
    errors.push(...res.errors);
    recipeIds.add(recipe.id);
  }

  return { valid: errors.length === 0, errors };
}

export function validateModDataset(mod, baseGameDataset) {
  const errors = [];
  if (!mod || typeof mod !== 'object') {
    return { valid: false, errors: ['Mod dataset must be an object.'] };
  }
  for (const key of ['id', 'name', 'gameId', 'version', 'items', 'recipes']) {
    if (!(key in mod)) errors.push(`Mod dataset missing "${key}"`);
  }
  if (baseGameDataset && mod.gameId !== baseGameDataset.id) {
    errors.push(`Mod "${mod.id}": incompatible gameId "${mod.gameId}" (expected "${baseGameDataset.id}")`);
  }

  const knownItemIds = new Set((baseGameDataset?.items || []).map((i) => i.id));
  const modItemIds = new Set();
  for (const item of mod.items || []) {
    if (modItemIds.has(item.id) || knownItemIds.has(item.id)) {
      errors.push(`Mod "${mod.id}": duplicate or colliding item id "${item.id}"`);
    }
    const res = validateDatabaseItem(item, { expectedGameId: mod.gameId, expectedModId: mod.id });
    errors.push(...res.errors);
    modItemIds.add(item.id);
    knownItemIds.add(item.id);
  }

  const recipeIds = new Set();
  for (const recipe of [...(mod.recipes || []), ...(mod.additions || [])]) {
    if (recipeIds.has(recipe.id)) {
      errors.push(`Mod "${mod.id}": duplicate recipe id "${recipe.id}"`);
    }
    const res = validateDatabaseRecipe(recipe, knownItemIds);
    errors.push(...res.errors);
    recipeIds.add(recipe.id);
  }

  for (const ov of mod.overrides || []) {
    if (!ov.targetOutputItemId) {
      errors.push(`Mod "${mod.id}": override missing targetOutputItemId`);
      continue;
    }
    if (!knownItemIds.has(ov.targetOutputItemId)) {
      errors.push(`Mod "${mod.id}": override target "${ov.targetOutputItemId}" not found`);
    }
    if (ov.station && typeof ov.station !== 'string') {
      errors.push(`Mod "${mod.id}": override station must be string`);
    }
    for (const add of ov.addIngredients || []) {
      if (!knownItemIds.has(add.itemId)) {
        errors.push(`Mod "${mod.id}": override addIngredient "${add.itemId}" not found`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
