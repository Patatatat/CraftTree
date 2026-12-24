import { minecraftDataset } from './games/minecraft.js';
import { terrariaDataset } from './games/terraria.js';
import { theForestDataset } from './games/theForest.js';
import { sonsOfTheForestDataset } from './games/sonsOfTheForest.js';
import { terrariaCalamityMod } from './mods/terrariaCalamity.js';

const GAME_DATASETS = new Map([
  [minecraftDataset.id, minecraftDataset],
  [terrariaDataset.id, terrariaDataset],
  [theForestDataset.id, theForestDataset],
  [sonsOfTheForestDataset.id, sonsOfTheForestDataset],
]);

const MOD_DATASETS = new Map([
  [terrariaCalamityMod.id, terrariaCalamityMod],
]);

export function listGames() {
  return Array.from(GAME_DATASETS.values()).map((g) => ({
    id: g.id,
    name: g.name,
    shortName: g.shortName || g.name,
    tagline: g.tagline,
    description: g.description,
    icon: g.icon || 'cog',
    accentColor: g.accentColor || '#f2b95b',
    defaultVersion: g.defaultVersion,
    versions: g.versions,
    featuredItemId: g.featuredItemId,
    itemCount: g.items.length,
    recipeCount: g.recipes.length,
    sourceLabel: g.sourceLabel,
    sourceHomeUrl: g.sourceHomeUrl,
    verifiedAt: g.verifiedAt,
    mods: listModsForGame(g.id),
  }));
}

export function listAllMods() {
  return Array.from(MOD_DATASETS.values()).map((m) => ({
    id: m.id,
    name: m.name,
    gameId: m.gameId,
    version: m.version,
    compatibleGameVersions: m.compatibleGameVersions || [],
    tagline: m.tagline,
    description: m.description,
    accentColor: m.accentColor || '#9d7be8',
    featuredItemId: m.featuredItemId,
    itemCount: m.items.length,
    recipeCount: m.recipes.length,
    additionCount: (m.additions || []).length,
    overrideCount: (m.overrides || []).length,
    sourceLabel: m.sourceLabel,
    sourceHomeUrl: m.sourceHomeUrl,
    verifiedAt: m.verifiedAt,
  }));
}

export function listModsForGame(gameId) {
  return listAllMods().filter((m) => m.gameId === gameId);
}

export function getGameMeta(gameId) {
  return listGames().find((g) => g.id === gameId) || null;
}

export function getModMeta(modId) {
  return listAllMods().find((m) => m.id === modId) || null;
}

export function getRawGameDataset(gameId) {
  return GAME_DATASETS.get(gameId) || null;
}

export function getRawModDataset(modId) {
  return MOD_DATASETS.get(modId) || null;
}

/**
 * Builds a deterministic human-readable diff summary between two recipe definitions.
 */
export function buildRecipeDiffSummary(baseRecipe, nextRecipe, itemsById) {
  const changes = [];
  if (!baseRecipe || !nextRecipe) return changes;

  if (baseRecipe.station !== nextRecipe.station) {
    changes.push(`Station: ${baseRecipe.station} → ${nextRecipe.station}`);
  }
  if ((baseRecipe.outputQty || 1) !== (nextRecipe.outputQty || 1)) {
    changes.push(`Output Qty: ${baseRecipe.outputQty || 1} → ${nextRecipe.outputQty || 1}`);
  }

  const baseMap = new Map((baseRecipe.ingredients || []).map((i) => [i.itemId, i.qty]));
  const nextMap = new Map((nextRecipe.ingredients || []).map((i) => [i.itemId, i.qty]));

  for (const [itemId, nextQty] of nextMap.entries()) {
    const label = itemsById.get(itemId)?.name || itemId;
    if (!baseMap.has(itemId)) {
      changes.push(`Added ${nextQty}× ${label}`);
    } else if (baseMap.get(itemId) !== nextQty) {
      changes.push(`${label}: ${baseMap.get(itemId)}× → ${nextQty}×`);
    }
  }
  for (const [itemId, baseQty] of baseMap.entries()) {
    if (!nextMap.has(itemId)) {
      const label = itemsById.get(itemId)?.name || itemId;
      changes.push(`Removed ${baseQty}× ${label}`);
    }
  }
  return changes;
}

/**
 * Resolves a complete, version-aware, mod-merged crafting dataset.
 * Guarantees clear origin tracking ('vanilla' | 'mod' | 'mod-addition' | 'mod-override')
 * and preserves original vanilla definitions whenever a mod modifies a recipe.
 */
export function resolveGameDataset({ gameId = 'minecraft', version = null, enabledModIds = [] } = {}) {
  const baseGame = GAME_DATASETS.get(gameId) || minecraftDataset;
  const activeVersion = baseGame.versions.some((v) => v.id === version)
    ? version
    : baseGame.defaultVersion;

  const validMods = [];
  for (const modId of enabledModIds || []) {
    const mod = MOD_DATASETS.get(modId);
    if (mod && mod.gameId === baseGame.id) {
      validMods.push(mod);
    }
  }

  // Clone base items
  const items = baseGame.items.map((item) => ({
    ...item,
    gameId: baseGame.id,
    gameName: baseGame.name,
    modId: null,
    modName: null,
    origin: 'vanilla',
    owned: Number(item.owned) || 0,
  }));

  // Add enabled mod items
  for (const mod of validMods) {
    for (const item of mod.items) {
      items.push({
        ...item,
        gameId: baseGame.id,
        gameName: baseGame.name,
        modId: mod.id,
        modName: mod.name,
        origin: 'mod',
        owned: Number(item.owned) || 0,
      });
    }
  }

  const itemsById = new Map(items.map((i) => [i.id, i]));

  // Resolve base recipes for activeVersion, preserving version diffs where applicable
  const recipes = baseGame.recipes
    .filter((recipe) => {
      if (Array.isArray(recipe.onlyVersions) && !recipe.onlyVersions.includes(activeVersion)) {
        return false;
      }
      return true;
    })
    .map((recipe) => {
      const override = recipe.versions?.[activeVersion] || null;
      const resolved = override
        ? {
            ...recipe,
            ...override,
            gameVersion: activeVersion,
            ingredients: (override.ingredients || recipe.ingredients).map((i) => ({ ...i })),
            steps: [...(override.steps || recipe.steps || [])],
          }
        : {
            ...recipe,
            gameVersion: recipe.versions ? activeVersion : recipe.gameVersion,
            ingredients: recipe.ingredients.map((i) => ({ ...i })),
            steps: [...(recipe.steps || [])],
          };

      let versionDiff = null;
      if (recipe.versions) {
        const otherVerId = Object.keys(recipe.versions).find((v) => v !== activeVersion);
        if (otherVerId) {
          const otherSpec = { ...recipe, ...recipe.versions[otherVerId] };
          const diffs = buildRecipeDiffSummary(otherSpec, resolved, itemsById);
          if (diffs.length > 0) {
            versionDiff = {
              comparedVersion: otherVerId,
              changes: diffs,
            };
          }
        }
      }

      return {
        ...resolved,
        origin: 'vanilla',
        modId: null,
        modName: null,
        versionDiff,
        vanillaRecipe: null,
        diffSummary: [],
      };
    });

  // Merge enabled mods (new recipes, vanilla additions, vanilla overrides)
  for (const mod of validMods) {
    // 1. Mod-exclusive recipes
    for (const r of mod.recipes || []) {
      recipes.push({
        ...r,
        gameId: baseGame.id,
        gameName: baseGame.name,
        modId: mod.id,
        modName: mod.name,
        origin: 'mod',
        ingredients: r.ingredients.map((i) => ({ ...i })),
        steps: [...(r.steps || [])],
        vanillaRecipe: null,
        diffSummary: [],
      });
    }

    // 2. Mod crafting recipes added for vanilla items that had no vanilla recipe
    for (const r of mod.additions || []) {
      recipes.push({
        ...r,
        gameId: baseGame.id,
        gameName: baseGame.name,
        modId: mod.id,
        modName: mod.name,
        origin: 'mod-addition',
        ingredients: r.ingredients.map((i) => ({ ...i })),
        steps: [...(r.steps || [])],
        vanillaRecipe: null,
        diffSummary: [`Added craftable recipe via ${mod.name} (not craftable in vanilla ${baseGame.name})`],
      });
    }

    // 3. Mod overrides of existing vanilla recipes
    for (const ov of mod.overrides || []) {
      const idx = recipes.findIndex(
        (r) => r.outputItemId === ov.targetOutputItemId && r.origin === 'vanilla',
      );
      if (idx === -1) continue;
      const vanilla = recipes[idx];
      const nextIngredients = vanilla.ingredients.map((i) => ({ ...i }));

      for (const remId of ov.removeIngredientIds || []) {
        const ri = nextIngredients.findIndex((x) => x.itemId === remId);
        if (ri >= 0) nextIngredients.splice(ri, 1);
      }
      for (const add of ov.addIngredients || []) {
        const existing = nextIngredients.find((x) => x.itemId === add.itemId);
        if (existing) existing.qty += add.qty;
        else nextIngredients.push({ itemId: add.itemId, qty: add.qty });
      }

      const modified = {
        ...vanilla,
        station: ov.station || vanilla.station,
        ingredients: nextIngredients,
        origin: 'mod-override',
        modId: mod.id,
        modName: mod.name,
        sourceUrl: ov.sourceUrl || vanilla.sourceUrl,
        verifiedAt: ov.verifiedAt || mod.verifiedAt,
        verified: ov.verified ?? true,
        notes: ov.notes ? `${vanilla.notes ? vanilla.notes + ' ' : ''}${ov.notes}` : vanilla.notes,
        vanillaRecipe: {
          station: vanilla.station,
          outputQty: vanilla.outputQty,
          ingredients: vanilla.ingredients.map((i) => ({ ...i })),
          sourceUrl: vanilla.sourceUrl,
        },
      };
      modified.diffSummary = buildRecipeDiffSummary(vanilla, modified, itemsById);
      recipes[idx] = modified;
    }
  }

  // Pick starter projects (prefer mod showcase projects when Calamity is active)
  const modProjects = validMods.flatMap((m) => m.starterProjects || []);
  const starterProjects = [...modProjects, ...(baseGame.starterProjects || [])].map((p) => ({
    ...p,
    goals: p.goals.map((g) => ({ ...g })),
  }));

  const featuredItemId = validMods[0]?.featuredItemId || baseGame.featuredItemId;

  return {
    gameId: baseGame.id,
    gameName: baseGame.name,
    shortName: baseGame.shortName || baseGame.name,
    version: activeVersion,
    versions: baseGame.versions,
    enabledModIds: validMods.map((m) => m.id),
    activeMods: validMods.map((m) => ({ id: m.id, name: m.name, version: m.version })),
    availableMods: listModsForGame(baseGame.id),
    featuredItemId,
    sourceLabel: baseGame.sourceLabel,
    sourceHomeUrl: baseGame.sourceHomeUrl,
    verifiedAt: baseGame.verifiedAt,
    items,
    recipes,
    starterProjects,
    contextKey: buildContextKey(baseGame.id, activeVersion, validMods.map((m) => m.id)),
  };
}

export function buildContextKey(gameId, version, enabledModIds = []) {
  const modsKey = [...(enabledModIds || [])].sort().join(',') || 'vanilla';
  return `${gameId}@${version}::${modsKey}`;
}
