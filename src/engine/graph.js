/**
 * Dependency graph utilities: cycle detection, tier depth calculation,
 * and tidy non-overlapping hierarchical tree layout.
 */

export function buildRecipesByOutputMap(recipes) {
  const map = new Map();
  for (const recipe of recipes) {
    if (!recipe || !recipe.outputItemId || recipe.isDuplication) continue;
    if (!map.has(recipe.outputItemId)) {
      map.set(recipe.outputItemId, recipe);
    }
  }
  return map;
}

/**
 * 3-color DFS cycle detector.
 * Evaluates adding or replacing `candidateRecipe` inside `recipes`.
 * Returns `{ hasCycle: boolean, path: string[] }` containing item IDs of the cycle.
 */
export function detectCycle(recipes, candidateRecipe = null) {
  const combined = [];
  for (const recipe of recipes) {
    if (candidateRecipe && (recipe.id === candidateRecipe.id || recipe.outputItemId === candidateRecipe.outputItemId)) {
      continue;
    }
    combined.push(recipe);
  }
  if (candidateRecipe) {
    // Immediate self-loop check
    if (candidateRecipe.ingredients?.some((ing) => ing.itemId === candidateRecipe.outputItemId)) {
      return {
        hasCycle: true,
        path: [candidateRecipe.outputItemId, candidateRecipe.outputItemId],
      };
    }
    combined.push(candidateRecipe);
  }

  const adj = new Map();
  for (const recipe of combined) {
    const deps = recipe.ingredients ? recipe.ingredients.map((i) => i.itemId) : [];
    adj.set(recipe.outputItemId, deps);
  }

  // 0 = unvisited, 1 = visiting, 2 = visited
  const color = new Map();
  const stack = [];

  function dfs(nodeId) {
    color.set(nodeId, 1);
    stack.push(nodeId);

    const neighbors = adj.get(nodeId) || [];
    for (const nextId of neighbors) {
      const state = color.get(nextId) || 0;
      if (state === 1) {
        const cycleStart = stack.indexOf(nextId);
        return [...stack.slice(cycleStart), nextId];
      }
      if (state === 0) {
        const found = dfs(nextId);
        if (found) return found;
      }
    }

    stack.pop();
    color.set(nodeId, 2);
    return null;
  }

  for (const nodeId of adj.keys()) {
    if ((color.get(nodeId) || 0) === 0) {
      const cyclePath = dfs(nodeId);
      if (cyclePath) {
        return { hasCycle: true, path: cyclePath };
      }
    }
  }

  return { hasCycle: false, path: [] };
}

/**
 * Computes maximum crafting tier depth of an item (0 = raw/base resource).
 */
export function getRecipeDepth(itemId, recipesByOutput, memo = new Map(), visiting = new Set()) {
  if (memo.has(itemId)) return memo.get(itemId);
  if (visiting.has(itemId)) return 0;

  const recipe = recipesByOutput.get(itemId);
  if (!recipe || !recipe.ingredients || recipe.ingredients.length === 0) {
    memo.set(itemId, 0);
    return 0;
  }

  visiting.add(itemId);
  let maxChild = 0;
  for (const ing of recipe.ingredients) {
    const d = getRecipeDepth(ing.itemId, recipesByOutput, memo, visiting);
    if (d > maxChild) maxChild = d;
  }
  visiting.delete(itemId);

  const depth = maxChild + 1;
  memo.set(itemId, depth);
  return depth;
}

/**
 * Counts all descendant nodes under a tree node (for collapsed badges).
 */
export function countDescendants(node) {
  if (!node.children || node.children.length === 0) return 0;
  let total = 0;
  for (const child of node.children) {
    total += 1 + countDescendants(child);
  }
  return total;
}

/**
 * Computes a clean, non-overlapping hierarchical layout for a crafting tree.
 * Respects `collapsedNodeIds` so collapsed branches shrink smoothly.
 * Supports `orientation: 'horizontal' | 'vertical'`.
 */
export function computeTreeLayout(rootNode, options = {}) {
  const {
    orientation = 'horizontal',
    nodeWidth = 228,
    nodeHeight = 112,
    horizontalGap = 86,
    verticalGap = 28,
    padding = 48,
    collapsedNodeIds = new Set(),
  } = options;

  const isHorizontal = orientation === 'horizontal';
  const primarySize = isHorizontal ? nodeWidth : nodeHeight;
  const secondarySize = isHorizontal ? nodeHeight : nodeWidth;
  const primaryGap = isHorizontal ? horizontalGap : 74;
  const secondaryGap = isHorizontal ? verticalGap : 34;

  const nodes = [];
  const edges = [];

  let cursor = 0;

  function place(node, depth) {
    const isCollapsed = collapsedNodeIds.has(node.nodeId);
    const visibleChildren = !isCollapsed && node.children ? node.children : [];

    let secondaryCenter;
    const placedChildren = [];

    if (visibleChildren.length === 0) {
      secondaryCenter = cursor + secondarySize / 2;
      cursor += secondarySize + secondaryGap;
    } else {
      for (const child of visibleChildren) {
        const placed = place(child, depth + 1);
        placedChildren.push(placed);
      }
      const first = placedChildren[0].secondaryCenter;
      const last = placedChildren[placedChildren.length - 1].secondaryCenter;
      secondaryCenter = (first + last) / 2;
    }

    const primaryPos = padding + depth * (primarySize + primaryGap);
    const secondaryPos = padding + secondaryCenter - secondarySize / 2;

    const x = isHorizontal ? primaryPos : secondaryPos;
    const y = isHorizontal ? secondaryPos : primaryPos;

    const layoutNode = {
      node,
      x,
      y,
      width: nodeWidth,
      height: nodeHeight,
      depth,
      isCollapsed,
      hiddenDescendantCount: isCollapsed ? countDescendants(node) : 0,
      hasChildren: Boolean(node.children && node.children.length > 0),
    };
    nodes.push(layoutNode);

    for (const childPlaced of placedChildren) {
      const fromX = isHorizontal ? x + nodeWidth : x + nodeWidth / 2;
      const fromY = isHorizontal ? y + nodeHeight / 2 : y + nodeHeight;
      const toX = isHorizontal ? childPlaced.x : childPlaced.x + nodeWidth / 2;
      const toY = isHorizontal ? childPlaced.y + nodeHeight / 2 : childPlaced.y;

      edges.push({
        id: `${node.nodeId}->${childPlaced.node.nodeId}`,
        fromNodeId: node.nodeId,
        toNodeId: childPlaced.node.nodeId,
        fromX,
        fromY,
        toX,
        toY,
        qty: childPlaced.node.recipeNeeded,
        status: childPlaced.node.status,
      });
    }

    return { ...layoutNode, secondaryCenter };
  }

  place(rootNode, 0);

  let maxX = 0;
  let maxY = 0;
  for (const n of nodes) {
    if (n.x + n.width > maxX) maxX = n.x + n.width;
    if (n.y + n.height > maxY) maxY = n.y + n.height;
  }

  return {
    nodes,
    edges,
    width: Math.max(480, maxX + padding),
    height: Math.max(320, maxY + padding),
    orientation,
  };
}
