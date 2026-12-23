import test from 'node:test';
import assert from 'node:assert/strict';

import { detectCycle, getRecipeDepth, buildRecipesByOutputMap, computeTreeLayout } from '../src/engine/graph.js';
import {
  calculateCraftingPlan,
  canCraftRecipe,
  applyCraftToInventory,
  calculateProjectMetrics,
  calculateGlobalDeficits,
} from '../src/engine/calculator.js';
import { escapeHtml, validateWorkspacePayload } from '../src/engine/validator.js';

const sampleItems = [
  { id: 'ore', name: 'Ore', owned: 5 },
  { id: 'coal', name: 'Coal', owned: 2 },
  { id: 'ingot', name: 'Ingot', owned: 1 },
  { id: 'plate', name: 'Plate', owned: 0 },
  { id: 'wire', name: 'Wire', owned: 0 },
  { id: 'gadget', name: 'Gadget', owned: 0 },
];

const sampleRecipes = [
  {
    id: 'r-ingot',
    name: 'Smelt Ingot',
    outputItemId: 'ingot',
    outputQty: 2,
    station: 'Smelter',
    craftTimeSec: 10,
    ingredients: [
      { itemId: 'ore', qty: 3 },
      { itemId: 'coal', qty: 1 },
    ],
  },
  {
    id: 'r-plate',
    name: 'Press Plate',
    outputItemId: 'plate',
    outputQty: 1,
    station: 'Forge',
    craftTimeSec: 15,
    ingredients: [{ itemId: 'ingot', qty: 2 }],
  },
  {
    id: 'r-wire',
    name: 'Draw Wire',
    outputItemId: 'wire',
    outputQty: 2,
    station: 'Workbench',
    craftTimeSec: 8,
    ingredients: [{ itemId: 'ingot', qty: 1 }],
  },
  {
    id: 'r-gadget',
    name: 'Build Gadget',
    outputItemId: 'gadget',
    outputQty: 1,
    station: 'Assembly',
    craftTimeSec: 20,
    ingredients: [
      { itemId: 'plate', qty: 1 },
      { itemId: 'wire', qty: 1 },
    ],
  },
];

test('detectCycle catches self-loop', () => {
  const result = detectCycle(sampleRecipes, {
    id: 'r-self',
    outputItemId: 'ore',
    ingredients: [{ itemId: 'ore', qty: 1 }],
  });
  assert.equal(result.hasCycle, true);
  assert.deepEqual(result.path, ['ore', 'ore']);
});

test('detectCycle catches 2-node and 3-node cycles', () => {
  const twoNode = detectCycle(sampleRecipes, {
    id: 'r-cycle-2',
    outputItemId: 'ingot',
    ingredients: [{ itemId: 'plate', qty: 1 }],
  });
  assert.equal(twoNode.hasCycle, true);

  const threeNode = detectCycle(sampleRecipes, {
    id: 'r-cycle-3',
    outputItemId: 'ore',
    ingredients: [{ itemId: 'gadget', qty: 1 }],
  });
  assert.equal(threeNode.hasCycle, true);
});

test('detectCycle allows valid DAG recipes', () => {
  const ok = detectCycle(sampleRecipes, {
    id: 'r-extra',
    outputItemId: 'super-gadget',
    ingredients: [{ itemId: 'gadget', qty: 2 }],
  });
  assert.equal(ok.hasCycle, false);
  assert.deepEqual(ok.path, []);
});

test('getRecipeDepth returns accurate tier depths', () => {
  const map = buildRecipesByOutputMap(sampleRecipes);
  assert.equal(getRecipeDepth('ore', map), 0);
  assert.equal(getRecipeDepth('ingot', map), 1);
  assert.equal(getRecipeDepth('plate', map), 2);
  assert.equal(getRecipeDepth('gadget', map), 3);
});

test('calculateCraftingPlan reuses shared stock and batch yield surplus without double counting', () => {
  // Gadget needs 1 plate (needs 2 ingots) + 1 wire (needs 1 ingot, yields 2).
  // Owned: 1 ingot. So plate consumes 1 owned ingot, needs 1 more -> crafts 1 batch of ingot (yields 2, 1 surplus!).
  // That 1 surplus ingot should cover wire's 1 ingot need completely!
  const plan = calculateCraftingPlan({
    targets: [{ itemId: 'gadget', qty: 1 }],
    items: sampleItems,
    recipes: sampleRecipes,
    useInventory: true,
  });

  const ingotStep = plan.steps.find((s) => s.outputItemId === 'ingot');
  assert.ok(ingotStep);
  assert.equal(ingotStep.craftsNeeded, 1);
  assert.equal(ingotStep.totalProduced, 2);

  const oreRaw = plan.rawTotals.find((r) => r.itemId === 'ore');
  const coalRaw = plan.rawTotals.find((r) => r.itemId === 'coal');
  assert.equal(oreRaw.totalNeeded, 3);
  assert.equal(oreRaw.deficit, 0);
  assert.equal(coalRaw.totalNeeded, 1);
  assert.equal(coalRaw.deficit, 0);
});

test('calculateCraftingPlan ignores inventory when useInventory is false', () => {
  const plan = calculateCraftingPlan({
    targets: [{ itemId: 'gadget', qty: 1 }],
    items: sampleItems,
    recipes: sampleRecipes,
    useInventory: false,
  });

  const ingotStep = plan.steps.find((s) => s.outputItemId === 'ingot');
  // 2 ingots for plate + 1 ingot for wire = 3 ingots needed -> 2 batches of 2 ingots
  assert.equal(ingotStep.craftsNeeded, 2);
  const oreRaw = plan.rawTotals.find((r) => r.itemId === 'ore');
  assert.equal(oreRaw.totalNeeded, 6);
  assert.equal(oreRaw.deficit, 6);
});

test('computeTreeLayout produces non-overlapping nodes in horizontal and vertical modes', () => {
  const plan = calculateCraftingPlan({
    targets: [{ itemId: 'gadget', qty: 1 }],
    items: sampleItems,
    recipes: sampleRecipes,
    useInventory: false,
  });

  for (const orientation of ['horizontal', 'vertical']) {
    const layout = computeTreeLayout(plan.root, { orientation });
    assert.ok(layout.nodes.length >= 5);
    assert.equal(layout.edges.length, layout.nodes.length - 1);

    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i];
        const b = layout.nodes[j];
        const overlaps =
          a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y;
        assert.equal(overlaps, false, `Nodes ${a.node.name} and ${b.node.name} overlap in ${orientation}`);
      }
    }
  }
});

test('canCraftRecipe and applyCraftToInventory compute exact inventory deltas', () => {
  const ingotRec = sampleRecipes[0];
  assert.equal(canCraftRecipe(ingotRec, 1, sampleItems).canCraft, true);
  assert.equal(canCraftRecipe(ingotRec, 2, sampleItems).canCraft, false);

  const { updatedItems } = applyCraftToInventory(ingotRec, 1, sampleItems);
  assert.equal(updatedItems.find((i) => i.id === 'ore').owned, 2);
  assert.equal(updatedItems.find((i) => i.id === 'coal').owned, 1);
  assert.equal(updatedItems.find((i) => i.id === 'ingot').owned, 3);
});

test('calculateProjectMetrics and calculateGlobalDeficits aggregate remaining demands', () => {
  const projects = [
    {
      id: 'p1',
      name: 'Build Two Gadgets',
      status: 'active',
      goals: [{ itemId: 'gadget', targetQty: 2, completedQty: 1 }],
    },
    {
      id: 'p2',
      name: 'Done Project',
      status: 'completed',
      goals: [{ itemId: 'plate', targetQty: 5, completedQty: 5 }],
    },
  ];
  const metrics = calculateProjectMetrics(projects[0], sampleItems, sampleRecipes);
  assert.equal(metrics.completedPct, 50);
  assert.equal(metrics.isGoalComplete, false);
  assert.equal(metrics.totalDeficitUnits, 0);

  const globalDef = calculateGlobalDeficits(projects, sampleItems, sampleRecipes);
  assert.equal(globalDef.totalDeficitUnits, 0);
});

test('escapeHtml neutralizes HTML/script payloads and validator strips dangerous keys', () => {
  const xss = '<script>alert("x")</script>';
  const escaped = escapeHtml(xss);
  assert.ok(!escaped.includes('<script>'));
  assert.ok(escaped.includes('&lt;script&gt;'));

  const payload = JSON.parse(
    '{"items":[{"id":"a","name":"Alpha","owned":2,"__proto__":{"polluted":true}}],"recipes":[],"projects":[]}',
  );
  const res = validateWorkspacePayload(payload);
  assert.equal(res.valid, true);
  assert.equal(({}).polluted, undefined);
});
