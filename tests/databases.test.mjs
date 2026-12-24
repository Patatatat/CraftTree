import test from 'node:test';
import assert from 'node:assert/strict';

import {
  listGames,
  getRawGameDataset,
  getRawModDataset,
  resolveGameDataset,
} from '../src/databases/registry.js';
import { validateGameDataset, validateModDataset } from '../src/databases/schema.js';
import { detectCycle } from '../src/engine/graph.js';
import { calculateCraftingPlan } from '../src/engine/calculator.js';

test('all registered base games pass strict schema validation', () => {
  const games = listGames();
  assert.equal(games.length, 4);
  for (const meta of games) {
    const raw = getRawGameDataset(meta.id);
    const res = validateGameDataset(raw);
    assert.equal(res.valid, true, `${meta.id} failed validation: ${res.errors.join('; ')}`);
    assert.ok(raw.items.length >= 40, `${meta.id} should have meaningful item count`);
    assert.ok(raw.recipes.length >= 30, `${meta.id} should have meaningful recipe count`);
  }
});

test('Terraria Calamity Mod passes strict compatibility and schema validation', () => {
  const terraria = getRawGameDataset('terraria');
  const calamity = getRawModDataset('calamity');
  const res = validateModDataset(calamity, terraria);
  assert.equal(res.valid, true, `Calamity failed validation: ${res.errors.join('; ')}`);
  assert.ok(calamity.recipes.length >= 25);
  assert.ok(calamity.additions.length >= 6);
  assert.ok(calamity.overrides.length >= 4);
});

test('zero circular dependencies across every game, version, and mod context', () => {
  const contexts = [
    { gameId: 'minecraft', version: '1.21', enabledModIds: [] },
    { gameId: 'minecraft', version: '1.19', enabledModIds: [] },
    { gameId: 'terraria', version: '1.4.4.9', enabledModIds: [] },
    { gameId: 'terraria', version: '1.4.3', enabledModIds: [] },
    { gameId: 'terraria', version: '1.4.4.9', enabledModIds: ['calamity'] },
    { gameId: 'the-forest', version: '1.12', enabledModIds: [] },
    { gameId: 'sons-of-the-forest', version: '1.0', enabledModIds: [] },
  ];

  for (const ctx of contexts) {
    const resolved = resolveGameDataset(ctx);
    const nonDupRecipes = resolved.recipes.filter((r) => !r.isDuplication);
    const cycle = detectCycle(nonDupRecipes, null);
    assert.equal(cycle.hasCycle, false, `Cycle in ${resolved.contextKey}: ${cycle.path.join(' -> ')}`);
  }
});

test('Minecraft version resolution switches Netherite Smithing template requirement', () => {
  const mc121 = resolveGameDataset({ gameId: 'minecraft', version: '1.21' });
  const mc119 = resolveGameDataset({ gameId: 'minecraft', version: '1.19' });

  const pick121 = mc121.recipes.find((r) => r.outputItemId === 'mc:netherite_pickaxe');
  const pick119 = mc119.recipes.find((r) => r.outputItemId === 'mc:netherite_pickaxe');

  assert.equal(pick121.ingredients.some((i) => i.itemId === 'mc:netherite_upgrade_template'), true);
  assert.equal(pick119.ingredients.some((i) => i.itemId === 'mc:netherite_upgrade_template'), false);
  assert.ok(pick121.versionDiff?.changes?.length > 0);
  assert.equal(mc121.recipes.some((r) => r.outputItemId === 'mc:mace'), true);
  assert.equal(mc119.recipes.some((r) => r.outputItemId === 'mc:mace'), false);
});

test('Terraria version resolution switches True Excalibur and Terra Blade recipes', () => {
  const t144 = resolveGameDataset({ gameId: 'terraria', version: '1.4.4.9' });
  const t143 = resolveGameDataset({ gameId: 'terraria', version: '1.4.3' });

  const trueEx144 = t144.recipes.find((r) => r.outputItemId === 'ter:true_excalibur');
  const trueEx143 = t143.recipes.find((r) => r.outputItemId === 'ter:true_excalibur');

  assert.equal(trueEx144.ingredients.some((i) => i.itemId === 'ter:chlorophyte_bar' && i.qty === 24), true);
  assert.equal(trueEx143.ingredients.some((i) => i.itemId === 'ter:broken_hero_sword'), true);
});

test('Calamity Mod cleanly adds QoL recipes and tracks vanilla override diffs', () => {
  const merged = resolveGameDataset({ gameId: 'terraria', version: '1.4.4.9', enabledModIds: ['calamity'] });

  const hermes = merged.recipes.find((r) => r.outputItemId === 'ter:hermes_boots');
  assert.ok(hermes);
  assert.equal(hermes.origin, 'mod-addition');

  const zenith = merged.recipes.find((r) => r.outputItemId === 'ter:zenith');
  assert.ok(zenith);
  assert.equal(zenith.origin, 'mod-override');
  assert.equal(zenith.station, 'Cosmic Anvil');
  assert.equal(zenith.ingredients.some((i) => i.itemId === 'cal:auric_bar' && i.qty === 5), true);
  assert.ok(zenith.vanillaRecipe);
  assert.equal(zenith.vanillaRecipe.station, 'Mythril/Orichalcum Anvil');
  assert.ok(zenith.diffSummary.length >= 2);
});

test('deep crafting trees calculate cleanly for showcase items in all 5 databases', () => {
  const showcases = [
    { ctx: { gameId: 'minecraft', version: '1.21' }, itemId: 'mc:netherite_pickaxe' },
    { ctx: { gameId: 'terraria', version: '1.4.4.9' }, itemId: 'ter:zenith' },
    { ctx: { gameId: 'terraria', version: '1.4.4.9', enabledModIds: ['calamity'] }, itemId: 'cal:exoblade' },
    { ctx: { gameId: 'the-forest', version: '1.12' }, itemId: 'tf:sticky_bomb' },
    { ctx: { gameId: 'sons-of-the-forest', version: '1.0' }, itemId: 'sotf:explosive_arrow' },
  ];

  for (const s of showcases) {
    const resolved = resolveGameDataset(s.ctx);
    const plan = calculateCraftingPlan({
      targets: [{ itemId: s.itemId, qty: 1 }],
      items: resolved.items,
      recipes: resolved.recipes,
      useInventory: true,
    });
    assert.ok(plan.root, `Missing root tree for ${s.itemId}`);
    assert.ok(plan.root.children.length > 0, `Expected children for ${s.itemId}`);
    assert.equal(plan.warnings.length, 0, `Warnings for ${s.itemId}: ${plan.warnings.join('; ')}`);
  }
});
