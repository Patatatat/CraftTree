import { APP_CONFIG } from '../config/env.js';
import { buildRecipesByOutputMap, getRecipeDepth } from './graph.js';

/**
 * Calculates a complete crafting plan for one or more target items.
 * Uses a cloned virtual inventory pool so shared sub-components and
 * batch-yield surpluses are accurately reused across branches with zero double counting.
 */
export function calculateCraftingPlan({ targets, items, recipes, useInventory = true }) {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const recipesByOutput = buildRecipesByOutputMap(recipes);

  // Virtual available stock pool
  const stockPool = new Map();
  for (const item of items) {
    stockPool.set(item.id, useInventory ? Math.max(0, Number(item.owned) || 0) : 0);
  }

  const rawTotalsMap = new Map();
  const intermediateUsageMap = new Map();
  const stepMap = new Map();
  const warnings = [];
  let nodeCounter = 0;

  function addRawEntry(itemId, needed, consumedFromStock, deficit) {
    const item = itemsById.get(itemId);
    const existing = rawTotalsMap.get(itemId) || {
      itemId,
      name: item?.name || itemId,
      category: item?.category || 'Material',
      unit: item?.unit || 'pcs',
      owned: Math.max(0, Number(item?.owned) || 0),
      totalNeeded: 0,
      usedFromStock: 0,
      deficit: 0,
    };
    existing.totalNeeded += needed;
    existing.usedFromStock += consumedFromStock;
    existing.deficit += deficit;
    rawTotalsMap.set(itemId, existing);
  }

  function addCraftStep(recipe, craftsToAdd, neededUnits, depth) {
    const existing = stepMap.get(recipe.id) || {
      recipeId: recipe.id,
      recipeName: recipe.name,
      outputItemId: recipe.outputItemId,
      outputItemName: itemsById.get(recipe.outputItemId)?.name || recipe.outputItemId,
      outputQty: recipe.outputQty,
      station: recipe.station || 'Workbench',
      craftTimeSec: Number(recipe.craftTimeSec) || 0,
      depth,
      craftsNeeded: 0,
      totalProduced: 0,
      totalConsumed: 0,
    };
    existing.craftsNeeded += craftsToAdd;
    existing.totalProduced += craftsToAdd * recipe.outputQty;
    existing.totalConsumed += neededUnits;
    if (depth > existing.depth) existing.depth = depth;
    stepMap.set(recipe.id, existing);
  }

  function expandNode(itemId, requiredQty, depth, pathSet, isRoot = false) {
    nodeCounter += 1;
    const nodeId = `n-${nodeCounter}-${itemId}`;
    const item = itemsById.get(itemId);
    const recipe = recipesByOutput.get(itemId) || null;
    const realOwned = Math.max(0, Number(item?.owned) || 0);
    const availableInPool = stockPool.get(itemId) || 0;

    let usedFromStock = 0;
    let toAcquire = requiredQty;

    // For root targets we let the caller decide if inventory satisfies root.
    if (useInventory && availableInPool > 0) {
      usedFromStock = Math.min(availableInPool, requiredQty);
      toAcquire = Math.max(0, requiredQty - usedFromStock);
      stockPool.set(itemId, availableInPool - usedFromStock);
    }

    if (pathSet.has(itemId)) {
      warnings.push(`Circular dependency detected involving "${item?.name || itemId}".`);
      return {
        nodeId,
        itemId,
        name: item?.name || itemId,
        category: item?.category || 'Material',
        rarity: item?.rarity || 'common',
        unit: item?.unit || 'pcs',
        icon: item?.icon || 'gem',
        depth,
        isRoot,
        isRaw: true,
        hasRecipe: false,
        recipeId: null,
        station: null,
        outputQty: 1,
        recipeNeeded: requiredQty,
        owned: realOwned,
        usedFromStock,
        toAcquire,
        craftsNeeded: 0,
        batchProduced: 0,
        surplus: 0,
        status: 'cycle',
        children: [],
      };
    }

    if (depth >= APP_CONFIG.maxTreeDepth) {
      warnings.push(`Maximum crafting depth (${APP_CONFIG.maxTreeDepth}) reached at "${item?.name || itemId}".`);
    }

    const isRaw = !recipe || !recipe.ingredients?.length || depth >= APP_CONFIG.maxTreeDepth;

    if (isRaw) {
      const deficit = toAcquire;
      addRawEntry(itemId, requiredQty, usedFromStock, deficit);
      return {
        nodeId,
        itemId,
        name: item?.name || itemId,
        category: item?.category || 'Material',
        rarity: item?.rarity || 'common',
        unit: item?.unit || 'pcs',
        icon: item?.icon || 'gem',
        depth,
        isRoot,
        isRaw: true,
        hasRecipe: false,
        recipeId: null,
        station: null,
        outputQty: 1,
        recipeNeeded: requiredQty,
        owned: realOwned,
        usedFromStock,
        toAcquire,
        craftsNeeded: 0,
        batchProduced: 0,
        surplus: 0,
        status: deficit === 0 ? 'satisfied' : usedFromStock > 0 ? 'partial' : 'missing',
        children: [],
      };
    }

    // Track intermediate usage
    const intExisting = intermediateUsageMap.get(itemId) || {
      itemId,
      name: item?.name || itemId,
      totalNeeded: 0,
      usedFromStock: 0,
      toCraft: 0,
    };
    intExisting.totalNeeded += requiredQty;
    intExisting.usedFromStock += usedFromStock;
    intExisting.toCraft += toAcquire;
    intermediateUsageMap.set(itemId, intExisting);

    const outputQty = Math.max(1, Number(recipe.outputQty) || 1);
    const craftsNeeded = toAcquire > 0 ? Math.ceil(toAcquire / outputQty) : 0;
    const batchProduced = craftsNeeded * outputQty;
    const surplus = Math.max(0, batchProduced - toAcquire);

    // Return surplus produced by batch yields to the virtual stock pool for sibling branches
    if (surplus > 0) {
      stockPool.set(itemId, (stockPool.get(itemId) || 0) + surplus);
    }

    if (craftsNeeded > 0) {
      addCraftStep(recipe, craftsNeeded, toAcquire, getRecipeDepth(itemId, recipesByOutput));
    }

    const nextPath = new Set(pathSet);
    nextPath.add(itemId);

    const children = [];
    // Even if satisfied from inventory, build children based on the gross recipe requirement
    // when displaying the tree so users can inspect how the item is made.
    const expansionCrafts = craftsNeeded > 0 ? craftsNeeded : Math.ceil(requiredQty / outputQty);
    const expansionActive = craftsNeeded > 0;

    for (const ing of recipe.ingredients) {
      if (expansionActive) {
        const ingNeeded = ing.qty * craftsNeeded;
        children.push(expandNode(ing.itemId, ingNeeded, depth + 1, nextPath, false));
      } else {
        // Branch already satisfied by inventory; show informational blueprint preview without consuming stock
        const previewNode = buildBlueprintPreview(
          ing.itemId,
          ing.qty * expansionCrafts,
          depth + 1,
          nextPath,
          itemsById,
          recipesByOutput,
        );
        children.push(previewNode);
      }
    }

    let status;
    if (toAcquire === 0) {
      status = 'satisfied';
    } else if (children.every((child) => child.status === 'satisfied' || child.status === 'craftable')) {
      status = 'craftable';
    } else if (usedFromStock > 0 || children.some((child) => child.status !== 'missing')) {
      status = 'partial';
    } else {
      status = 'missing';
    }

    return {
      nodeId,
      itemId,
      name: item?.name || itemId,
      category: item?.category || 'Component',
      rarity: item?.rarity || 'common',
      unit: item?.unit || 'pcs',
      icon: item?.icon || 'cog',
      depth,
      isRoot,
      isRaw: false,
      hasRecipe: true,
      recipeId: recipe.id,
      station: recipe.station || 'Workbench',
      craftTimeSec: Number(recipe.craftTimeSec) || 0,
      outputQty,
      recipeNeeded: requiredQty,
      owned: realOwned,
      usedFromStock,
      toAcquire,
      craftsNeeded,
      batchProduced,
      surplus,
      status,
      children,
    };
  }

  function buildBlueprintPreview(itemId, requiredQty, depth, pathSet, itemsMap, recipesMap) {
    nodeCounter += 1;
    const nodeId = `n-${nodeCounter}-${itemId}`;
    const item = itemsMap.get(itemId);
    const recipe = recipesMap.get(itemId) || null;
    const realOwned = Math.max(0, Number(item?.owned) || 0);
    const isRaw = !recipe || !recipe.ingredients?.length || pathSet.has(itemId) || depth >= APP_CONFIG.maxTreeDepth;

    const children = [];
    if (!isRaw) {
      const nextPath = new Set(pathSet);
      nextPath.add(itemId);
      const outputQty = Math.max(1, Number(recipe.outputQty) || 1);
      const crafts = Math.ceil(requiredQty / outputQty);
      for (const ing of recipe.ingredients) {
        children.push(buildBlueprintPreview(ing.itemId, ing.qty * crafts, depth + 1, nextPath, itemsMap, recipesMap));
      }
    }

    return {
      nodeId,
      itemId,
      name: item?.name || itemId,
      category: item?.category || (isRaw ? 'Material' : 'Component'),
      rarity: item?.rarity || 'common',
      unit: item?.unit || 'pcs',
      icon: item?.icon || (isRaw ? 'gem' : 'cog'),
      depth,
      isRoot: false,
      isRaw,
      hasRecipe: !isRaw,
      recipeId: recipe?.id || null,
      station: recipe?.station || null,
      craftTimeSec: Number(recipe?.craftTimeSec) || 0,
      outputQty: recipe ? Math.max(1, Number(recipe.outputQty) || 1) : 1,
      recipeNeeded: requiredQty,
      owned: realOwned,
      usedFromStock: 0,
      toAcquire: 0,
      craftsNeeded: 0,
      batchProduced: 0,
      surplus: 0,
      status: 'satisfied',
      coveredByParent: true,
      children,
    };
  }

  const normalizedTargets = (targets || []).filter((t) => t && t.itemId && Number(t.qty) > 0);
  const trees = normalizedTargets.map((target) =>
    expandNode(target.itemId, Math.ceil(Number(target.qty)), 0, new Set(), true),
  );

  // Sort raw totals with deficits first
  const rawTotals = Array.from(rawTotalsMap.values()).sort((a, b) => {
    if (b.deficit !== a.deficit) return b.deficit - a.deficit;
    return a.name.localeCompare(b.name);
  });

  // Topological sort: lowest depth (earliest crafting stage) first
  const steps = Array.from(stepMap.values())
    .sort((a, b) => a.depth - b.depth || a.outputItemName.localeCompare(b.outputItemName))
    .map((step) => {
      const recipe = recipes.find((r) => r.id === step.recipeId);
      const craftCheck = recipe ? canCraftRecipe(recipe, 1, items) : { canCraft: false, maxCrafts: 0, missing: [] };
      return {
        ...step,
        canCraftOne: craftCheck.canCraft,
        canCraftAll: recipe ? canCraftRecipe(recipe, step.craftsNeeded, items).canCraft : false,
        maxCraftableNow: craftCheck.maxCrafts,
        missingNow: craftCheck.missing,
        totalTimeSec: step.craftsNeeded * step.craftTimeSec,
      };
    });

  const totalRawNeeded = rawTotals.reduce((acc, r) => acc + r.totalNeeded, 0);
  const totalRawCovered = rawTotals.reduce((acc, r) => acc + Math.min(r.totalNeeded, r.usedFromStock), 0);
  const totalRawDeficit = rawTotals.reduce((acc, r) => acc + r.deficit, 0);
  const totalCraftsRemaining = steps.reduce((acc, s) => acc + s.craftsNeeded, 0);
  const totalTimeSec = steps.reduce((acc, s) => acc + s.totalTimeSec, 0);

  return {
    trees,
    root: trees[0] || null,
    rawTotals,
    intermediateUsage: Array.from(intermediateUsageMap.values()),
    steps,
    warnings,
    summary: {
      totalRawNeeded,
      totalRawCovered,
      totalRawDeficit,
      totalCraftsRemaining,
      totalTimeSec,
      readinessPct: totalRawNeeded > 0 ? Math.round((totalRawCovered / totalRawNeeded) * 100) : 100,
    },
  };
}

/**
 * Checks whether the current inventory supports crafting `count` batches of `recipe`.
 */
export function canCraftRecipe(recipe, count, items) {
  const safeCount = Math.max(1, Math.floor(Number(count) || 1));
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const missing = [];
  let maxCrafts = Infinity;

  for (const ing of recipe.ingredients || []) {
    const item = itemsById.get(ing.itemId);
    const owned = Math.max(0, Number(item?.owned) || 0);
    const required = ing.qty * safeCount;
    const possible = ing.qty > 0 ? Math.floor(owned / ing.qty) : Infinity;
    if (possible < maxCrafts) maxCrafts = possible;
    if (owned < required) {
      missing.push({
        itemId: ing.itemId,
        name: item?.name || ing.itemId,
        required,
        owned,
        short: required - owned,
      });
    }
  }

  return {
    canCraft: missing.length === 0,
    maxCrafts: maxCrafts === Infinity ? 0 : Math.max(0, maxCrafts),
    missing,
  };
}

/**
 * Applies a crafting batch to a cloned items array.
 * Throws an error if inventory is insufficient.
 */
export function applyCraftToInventory(recipe, count, items) {
  const safeCount = Math.max(1, Math.floor(Number(count) || 1));
  const check = canCraftRecipe(recipe, safeCount, items);
  if (!check.canCraft) {
    const first = check.missing[0];
    throw new Error(`Not enough ${first.name} (need ${first.required}, have ${first.owned}).`);
  }

  const deltas = new Map();
  for (const ing of recipe.ingredients || []) {
    deltas.set(ing.itemId, (deltas.get(ing.itemId) || 0) - ing.qty * safeCount);
  }
  deltas.set(recipe.outputItemId, (deltas.get(recipe.outputItemId) || 0) + (recipe.outputQty || 1) * safeCount);
  for (const bp of recipe.byproducts || []) {
    deltas.set(bp.itemId, (deltas.get(bp.itemId) || 0) + bp.qty * safeCount);
  }

  const updatedItems = items.map((item) => {
    const delta = deltas.get(item.id);
    if (!delta) return item;
    return {
      ...item,
      owned: Math.max(0, item.owned + delta),
      updatedAt: new Date().toISOString(),
    };
  });

  return { updatedItems, deltas: Object.fromEntries(deltas.entries()) };
}

/**
 * Computes progress metrics and remaining resource needs for a single project.
 */
export function calculateProjectMetrics(project, items, recipes) {
  const itemsById = new Map(items.map((i) => [i.id, i]));
  const goals = project.goals || [];

  const goalDetails = goals.map((goal) => {
    const item = itemsById.get(goal.itemId);
    const remainingQty = Math.max(0, goal.targetQty - (goal.completedQty || 0));
    const owned = Math.max(0, Number(item?.owned) || 0);
    return {
      ...goal,
      name: item?.name || goal.itemId,
      unit: item?.unit || 'pcs',
      icon: item?.icon || 'gem',
      owned,
      remainingQty,
      progressPct: goal.targetQty > 0 ? Math.min(100, Math.round(((goal.completedQty || 0) / goal.targetQty) * 100)) : 100,
    };
  });

  const activeTargets = goalDetails
    .filter((g) => g.remainingQty > 0)
    .map((g) => ({ itemId: g.itemId, qty: g.remainingQty }));

  const plan = calculateCraftingPlan({
    targets: activeTargets,
    items,
    recipes,
    useInventory: true,
  });

  const totalTargetUnits = goalDetails.reduce((acc, g) => acc + g.targetQty, 0);
  const totalCompletedUnits = goalDetails.reduce((acc, g) => acc + Math.min(g.targetQty, g.completedQty || 0), 0);

  // Blend completed goal progress (70% weight) with material readiness of remaining goals (30% weight)
  const completedRatio = totalTargetUnits > 0 ? totalCompletedUnits / totalTargetUnits : 1;
  const materialRatio = activeTargets.length > 0 ? plan.summary.readinessPct / 100 : 1;
  const progressPct =
    project.status === 'completed' || totalCompletedUnits >= totalTargetUnits
      ? 100
      : Math.round((completedRatio * 0.7 + (1 - completedRatio) * materialRatio * 0.3) * 100);

  const missingRaw = plan.rawTotals.filter((r) => r.deficit > 0);
  const readySteps = plan.steps.filter((s) => s.canCraftOne);

  return {
    goalDetails,
    plan,
    missingRaw,
    readySteps,
    progressPct: Math.min(100, Math.max(0, progressPct)),
    completedPct: Math.round(completedRatio * 100),
    isGoalComplete: totalTargetUnits > 0 && totalCompletedUnits >= totalTargetUnits,
    totalDeficitUnits: plan.summary.totalRawDeficit,
    totalTargetUnits,
    totalCompletedUnits,
  };
}

/**
 * Aggregates remaining raw resource demands and deficits across all active projects.
 */
export function calculateGlobalDeficits(projects, items, recipes) {
  const activeTargetsMap = new Map();
  for (const project of projects) {
    if (project.status === 'completed') continue;
    for (const goal of project.goals || []) {
      const rem = Math.max(0, goal.targetQty - (goal.completedQty || 0));
      if (rem <= 0) continue;
      activeTargetsMap.set(goal.itemId, (activeTargetsMap.get(goal.itemId) || 0) + rem);
    }
  }

  const targets = Array.from(activeTargetsMap.entries()).map(([itemId, qty]) => ({ itemId, qty }));
  const plan = calculateCraftingPlan({ targets, items, recipes, useInventory: true });
  return {
    byItemId: new Map(plan.rawTotals.map((r) => [r.itemId, r])),
    rawTotals: plan.rawTotals,
    deficits: plan.rawTotals.filter((r) => r.deficit > 0),
    totalDeficitUnits: plan.summary.totalRawDeficit,
  };
}
