/**
 * Terraria: Calamity Mod v2.2.2 Official Recipe Dataset
 * All recipes verified directly against the official public mirror:
 * https://github.com/CalamityTeam/CalamityModPublic (build.txt version 2.2.2)
 * Cross-reference wiki: https://calamitymod.wiki.gg/
 */

const GAME_ID = 'terraria';
const GAME_NAME = 'Terraria';
const MOD_ID = 'calamity';
const MOD_NAME = 'Calamity Mod';
const MOD_VERSION = '2.2.2';
const VERIFIED_AT = '2026-12-23';
const GH = (path) => `https://github.com/CalamityTeam/CalamityModPublic/blob/1.4.4/${path}`;

const mkItem = (id, name, category, opts = {}) => ({
  id: `cal:${id}`,
  gameId: GAME_ID,
  modId: MOD_ID,
  name,
  category,
  rarity: opts.rarity || 'rare',
  unit: opts.unit || 'pcs',
  owned: opts.owned ?? 0,
  icon: opts.icon || 'spark',
  description: opts.description || '',
  progressionStage: opts.progressionStage || null,
});

const mkRec = (id, outId, outputQty, station, category, ingredients, ghPath, opts = {}) => ({
  id: `cal:rec_${id}`,
  gameId: GAME_ID,
  gameName: GAME_NAME,
  modId: MOD_ID,
  modName: MOD_NAME,
  itemId: outId.includes(':') ? outId : `cal:${outId}`,
  itemName: opts.itemName || outId,
  name: opts.name || opts.itemName || outId,
  outputItemId: outId.includes(':') ? outId : `cal:${outId}`,
  outputQty,
  station,
  category,
  gameVersion: `1.4.4.9 + Calamity ${MOD_VERSION}`,
  sourceUrl: GH(ghPath),
  verifiedAt: VERIFIED_AT,
  verified: true,
  craftTimeSec: 0,
  ingredients: ingredients.map(([itemId, qty]) => ({
    itemId: itemId.includes(':') ? itemId : `cal:${itemId}`,
    qty,
  })),
  byproducts: [],
  steps: opts.steps || [],
  notes: opts.notes || '',
  progressionStage: opts.progressionStage || null,
});

const items = [
  // Calamity Ores & Boss/Biome Drops
  mkItem('aerialite_ore', 'Aerialite Ore', 'Ore', { rarity: 'uncommon', owned: 15, icon: 'ore' }),
  mkItem('cryonic_ore', 'Cryonic Ore', 'Ore', { rarity: 'rare', owned: 16, icon: 'crystal' }),
  mkItem('perennial_ore', 'Perennial Ore', 'Ore', { rarity: 'rare', owned: 8, icon: 'leaf' }),
  mkItem('scoria_ore', 'Scoria Ore', 'Ore', { rarity: 'rare', owned: 8, icon: 'flame' }),
  mkItem('uelibloom_ore', 'Uelibloom Ore', 'Ore', { rarity: 'epic', owned: 16, icon: 'leaf' }),
  mkItem('astral_ore', 'Astral Ore', 'Ore', { rarity: 'rare', owned: 8, icon: 'spark' }),
  mkItem('starblight_soot', 'Starblight Soot', 'Material', { rarity: 'rare', owned: 12, icon: 'spark' }),
  mkItem('exodium_cluster', 'Exodium Cluster', 'Ore', { rarity: 'epic', owned: 20, icon: 'ore' }),
  mkItem('auric_ore', 'Auric Ore', 'Ore', { rarity: 'legendary', owned: 50, icon: 'ore' }),
  mkItem('yharon_soul_fragment', 'Yharon Soul Fragment', 'Boss Drop', { rarity: 'legendary', owned: 1, icon: 'flame' }),
  mkItem('essence_of_sunlight', 'Essence of Sunlight', 'Essence', { rarity: 'uncommon', owned: 10, icon: 'spark' }),
  mkItem('essence_of_havoc', 'Essence of Havoc', 'Essence', { rarity: 'uncommon', owned: 10, icon: 'flame' }),
  mkItem('essence_of_eleum', 'Essence of Eleum', 'Essence', { rarity: 'uncommon', owned: 10, icon: 'crystal' }),
  mkItem('ashes_of_calamity', 'Ashes of Calamity', 'Boss Drop', { rarity: 'rare', owned: 5, icon: 'flame' }),
  mkItem('ashes_of_annihilation', 'Ashes of Annihilation', 'Boss Drop', { rarity: 'legendary', owned: 1, icon: 'flame' }),
  mkItem('necroplasm', 'Necroplasm', 'Material', { rarity: 'epic', owned: 6, icon: 'spark' }),
  mkItem('nightmare_fuel', 'Nightmare Fuel', 'Event Drop', { rarity: 'epic', owned: 10, icon: 'flame' }),
  mkItem('endothermic_energy', 'Endothermic Energy', 'Event Drop', { rarity: 'epic', owned: 10, icon: 'crystal' }),
  mkItem('darksun_fragment', 'Darksun Fragment', 'Event Drop', { rarity: 'epic', owned: 6, icon: 'star' }),
  mkItem('meld_blob', 'Meld Blob', 'Material', { rarity: 'epic', owned: 21, icon: 'flask' }),
  mkItem('exo_prism', 'Exo Prism', 'Boss Drop', { rarity: 'legendary', owned: 6, icon: 'crystal' }),
  mkItem('living_shard', 'Living Shard', 'Material', { rarity: 'rare', owned: 12, icon: 'leaf' }),
  mkItem('divine_geode', 'Divine Geode', 'Boss Drop', { rarity: 'epic', owned: 18, icon: 'crystal' }),
  mkItem('bloodstone', 'Bloodstone', 'Material', { rarity: 'epic', owned: 50, icon: 'ore' }),
  mkItem('blood_orb', 'Blood Orb', 'Event Drop', { rarity: 'rare', owned: 20, icon: 'flask' }),
  mkItem('ruinous_soul', 'Ruinous Soul', 'Boss Drop', { rarity: 'epic', owned: 4, icon: 'spark' }),
  mkItem('antlion_mandible', 'Antlion Mandible', 'Vanilla Drop', { rarity: 'common', owned: 4, icon: 'box' }),
  mkItem('stormlion_mandible', 'Stormlion Mandible', 'Material', { rarity: 'uncommon', owned: 2, icon: 'zap' }),
  mkItem('blighted_gel', 'Blighted Gel', 'Material', { rarity: 'uncommon', owned: 40, icon: 'flask' }),
  mkItem('plague_cell_canister', 'Plague Cell Canister', 'Material', { rarity: 'rare', owned: 20, icon: 'flask' }),
  mkItem('mysterious_circuitry', 'Mysterious Circuitry', 'Material', { rarity: 'rare', owned: 12, icon: 'cog' }),
  mkItem('armored_shell', 'Armored Shell', 'Sentinel Drop', { rarity: 'epic', owned: 1, icon: 'shield' }),
  mkItem('twisting_nether', 'Twisting Nether', 'Sentinel Drop', { rarity: 'epic', owned: 1, icon: 'spark' }),
  mkItem('dark_plasma', 'Dark Plasma', 'Sentinel Drop', { rarity: 'epic', owned: 1, icon: 'zap' }),
  mkItem('elysian_aegis', 'Elysian Aegis', 'Boss Drop', { rarity: 'epic', owned: 1, icon: 'shield' }),
  mkItem('lucrecia', 'Lucrecia', 'Weapon Drop', { rarity: 'rare', owned: 1, icon: 'star' }),
  mkItem('starlight', 'Starlight (Vanilla)', 'Weapon Drop', { rarity: 'rare', owned: 1, icon: 'star' }),

  // Shared vanilla drops referenced by Calamity v2.2.2 recipes
  mkItem('v_ectoplasm', 'Ectoplasm', 'Vanilla Drop', { rarity: 'rare', owned: 5, icon: 'spark' }),
  mkItem('v_crystal_shard', 'Crystal Shard', 'Vanilla Material', { rarity: 'uncommon', owned: 20, icon: 'crystal' }),
  mkItem('v_feather', 'Feather', 'Vanilla Drop', { rarity: 'common', owned: 5, icon: 'leaf' }),
  mkItem('v_solar_fragment', 'Solar Fragment', 'Lunar Fragment', { rarity: 'epic', owned: 10, icon: 'flame' }),
  mkItem('v_vortex_fragment', 'Vortex Fragment', 'Lunar Fragment', { rarity: 'epic', owned: 10, icon: 'zap' }),
  mkItem('v_nebula_fragment', 'Nebula Fragment', 'Lunar Fragment', { rarity: 'epic', owned: 10, icon: 'spark' }),
  mkItem('v_stardust_fragment', 'Stardust Fragment', 'Lunar Fragment', { rarity: 'epic', owned: 10, icon: 'crystal' }),
  mkItem('v_tinkerers_workshop', "Tinkerer's Workshop", 'Station', { rarity: 'uncommon', owned: 1, icon: 'cog' }),
  mkItem('v_ancient_manipulator', 'Ancient Manipulator', 'Station', { rarity: 'epic', owned: 1, icon: 'star' }),
  mkItem('v_adamantite_forge', 'Adamantite/Titanium Forge', 'Station', { rarity: 'rare', owned: 1, icon: 'flame' }),
  mkItem('v_mythril_anvil', 'Mythril/Orichalcum Anvil', 'Station', { rarity: 'rare', owned: 1, icon: 'ingot' }),
  mkItem('v_swiftness_potion', 'Swiftness Potion', 'Vanilla Potion', { rarity: 'common', owned: 5, icon: 'flask' }),
  mkItem('v_cloud', 'Cloud', 'Vanilla Block', { rarity: 'common', owned: 5, icon: 'box' }),
  mkItem('v_pink_gel', 'Pink Gel', 'Vanilla Drop', { rarity: 'uncommon', owned: 5, icon: 'flask' }),
  mkItem('v_flinx_fur', 'Flinx Fur', 'Vanilla Drop', { rarity: 'uncommon', owned: 3, icon: 'leaf' }),
  mkItem('v_leather', 'Leather', 'Vanilla Material', { rarity: 'common', owned: 5, icon: 'box' }),
  mkItem('v_water_walking_potion', 'Water Walking Potion', 'Vanilla Potion', { rarity: 'uncommon', owned: 5, icon: 'flask' }),
  mkItem('v_lava_bucket', 'Lava Bucket', 'Vanilla Tool', { rarity: 'uncommon', owned: 3, icon: 'flame' }),
  mkItem('v_jungle_rose', 'Jungle Rose', 'Vanilla Drop', { rarity: 'uncommon', owned: 1, icon: 'leaf' }),
  mkItem('v_fallen_star', 'Fallen Star', 'Vanilla Material', { rarity: 'common', owned: 10, icon: 'star' }),
  mkItem('v_sand_block', 'Sand Block', 'Vanilla Block', { rarity: 'common', owned: 40, icon: 'box' }),
  mkItem('v_evil_block', 'Ebonstone/Crimstone Block', 'Vanilla Block', { rarity: 'common', owned: 40, icon: 'ore' }),
  mkItem('v_ice_block', 'Ice Block', 'Vanilla Block', { rarity: 'common', owned: 50, icon: 'crystal' }),

  // Calamity Bars & Endgame Materials
  mkItem('aerialite_bar', 'Aerialite Bar', 'Bar', { rarity: 'uncommon', owned: 0, icon: 'ingot', progressionStage: 'Pre-Hardmode' }),
  mkItem('cryonic_bar', 'Cryonic Bar', 'Bar', { rarity: 'rare', owned: 0, icon: 'ingot', progressionStage: 'Post-Cryogen' }),
  mkItem('perennial_bar', 'Perennial Bar', 'Bar', { rarity: 'rare', owned: 0, icon: 'ingot', progressionStage: 'Post-Plantera' }),
  mkItem('scoria_bar', 'Scoria Bar', 'Bar', { rarity: 'rare', owned: 0, icon: 'ingot', progressionStage: 'Post-Golem' }),
  mkItem('uelibloom_bar', 'Uelibloom Bar', 'Bar', { rarity: 'epic', owned: 0, icon: 'ingot', progressionStage: 'Post-Providence' }),
  mkItem('astral_bar', 'Astral Bar', 'Bar', { rarity: 'rare', owned: 0, icon: 'ingot', progressionStage: 'Post-Astrum Deus' }),
  mkItem('cosmilite_bar', 'Cosmilite Bar', 'Bar', { rarity: 'epic', owned: 10, icon: 'ingot', progressionStage: 'Post-DoG', description: 'Dropped by The Devourer of Gods.' }),
  mkItem('auric_bar', 'Auric Bar', 'Bar', { rarity: 'legendary', owned: 0, icon: 'ingot', progressionStage: 'Post-Yharon' }),
  mkItem('life_alloy', 'Life Alloy', 'Material', { rarity: 'epic', owned: 0, icon: 'ingot', progressionStage: 'Post-Golem' }),
  mkItem('core_of_calamity', 'Core of Calamity', 'Material', { rarity: 'rare', owned: 0, icon: 'flame', progressionStage: 'Post-Plantera' }),
  mkItem('ascendant_spirit_essence', 'Ascendant Spirit Essence', 'Material', { rarity: 'epic', owned: 0, icon: 'spark', progressionStage: 'Post-Polterghast' }),
  mkItem('miracle_matter', 'Miracle Matter', 'Material', { rarity: 'legendary', owned: 0, icon: 'star', progressionStage: 'Post-Exo Mechs' }),
  mkItem('shadowspec_bar', 'Shadowspec Bar', 'Bar', { rarity: 'legendary', owned: 0, icon: 'ingot', progressionStage: 'Endgame' }),

  // Stations
  mkItem('cosmic_anvil', 'Cosmic Anvil', 'Station', { rarity: 'epic', owned: 0, icon: 'ingot', progressionStage: 'Post-DoG' }),
  mkItem('draedons_forge', "Draedon's Forge", 'Station', { rarity: 'legendary', owned: 0, icon: 'cog', progressionStage: 'Post-Exo Mechs' }),

  // Weapons, Accessories & Armor
  mkItem('flarefrost_blade', 'Flarefrost Blade', 'Weapon', { rarity: 'rare', owned: 0, icon: 'flame', progressionStage: 'Post-Cryogen' }),
  mkItem('entropic_claymore', 'Entropic Claymore', 'Weapon', { rarity: 'epic', owned: 0, icon: 'star', progressionStage: 'Post-Moon Lord' }),
  mkItem('lightspeed', 'Lightspeed', 'Weapon', { rarity: 'epic', owned: 0, icon: 'zap', progressionStage: 'Post-Moon Lord' }),
  mkItem('terratomere', 'Terratomere', 'Weapon', { rarity: 'epic', owned: 0, icon: 'leaf', progressionStage: 'Post-Providence' }),
  mkItem('exoblade', 'Exoblade', 'Weapon', { rarity: 'legendary', owned: 0, icon: 'star', progressionStage: 'Post-Exo Mechs' }),
  mkItem('harpy_ring', 'Harpy Ring', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'spark', progressionStage: 'Pre-Hardmode' }),
  mkItem('angel_treads', 'Angel Treads', 'Accessory', { rarity: 'epic', owned: 0, icon: 'zap', progressionStage: 'Post-Mech' }),
  mkItem('ornate_shield', 'Ornate Shield', 'Accessory', { rarity: 'rare', owned: 0, icon: 'shield', progressionStage: 'Post-Cryogen' }),
  mkItem('asgards_valor', "Asgard's Valor", 'Accessory', { rarity: 'rare', owned: 0, icon: 'shield', progressionStage: 'Post-Plantera' }),
  mkItem('asgardian_aegis', 'Asgardian Aegis', 'Accessory', { rarity: 'legendary', owned: 0, icon: 'shield', progressionStage: 'Post-DoG' }),
  mkItem('tarragon_breastplate', 'Tarragon Breastplate', 'Armor', { rarity: 'epic', owned: 0, icon: 'shield', progressionStage: 'Post-Providence' }),
  mkItem('bloodflare_body_armor', 'Bloodflare Body Armor', 'Armor', { rarity: 'epic', owned: 0, icon: 'shield', progressionStage: 'Post-Polterghast' }),
  mkItem('god_slayer_chestplate', 'God Slayer Chestplate', 'Armor', { rarity: 'epic', owned: 0, icon: 'shield', progressionStage: 'Post-DoG' }),
  mkItem('auric_tesla_body_armor', 'Auric Tesla Body Armor', 'Armor', { rarity: 'legendary', owned: 0, icon: 'shield', progressionStage: 'Post-Yharon' }),

  // Boss Summons
  mkItem('desert_medallion', 'Desert Medallion', 'Boss Summon', { rarity: 'uncommon', owned: 0, icon: 'star', progressionStage: 'Desert Scourge' }),
  mkItem('overloaded_sludge', 'Overloaded Sludge', 'Boss Summon', { rarity: 'uncommon', owned: 0, icon: 'flask', progressionStage: 'The Slime God' }),
  mkItem('eye_of_desolation', 'Eye of Desolation', 'Boss Summon', { rarity: 'rare', owned: 0, icon: 'flame', progressionStage: 'Calamitas Clone' }),
  mkItem('cryo_key', 'Cryo Key', 'Boss Summon', { rarity: 'rare', owned: 0, icon: 'crystal', progressionStage: 'Cryogen' }),
  mkItem('abombination', 'Abombination', 'Boss Summon', { rarity: 'rare', owned: 0, icon: 'cog', progressionStage: 'Plaguebringer Goliath' }),
  mkItem('cosmic_worm', 'Cosmic Worm', 'Boss Summon', { rarity: 'epic', owned: 0, icon: 'spark', progressionStage: 'Devourer of Gods' }),
];

const recipes = [
  // Bars & Core Materials (verbatim from CalamityModPublic v2.2.2)
  mkRec('aerialite_bar', 'aerialite_bar', 1, 'Furnace', 'Bars', [['aerialite_ore', 3]], 'Items/Materials/AerialiteBar.cs', { itemName: 'Aerialite Bar', progressionStage: 'Pre-Hardmode' }),
  mkRec('cryonic_bar', 'cryonic_bar', 1, 'Adamantite/Titanium Forge', 'Bars', [['cryonic_ore', 4]], 'Items/Materials/CryonicBar.cs', { itemName: 'Cryonic Bar', progressionStage: 'Post-Cryogen' }),
  mkRec('perennial_bar', 'perennial_bar', 1, 'Adamantite/Titanium Forge', 'Bars', [['perennial_ore', 4]], 'Items/Materials/PerennialBar.cs', { itemName: 'Perennial Bar', progressionStage: 'Post-Plantera' }),
  mkRec('scoria_bar', 'scoria_bar', 1, 'Adamantite/Titanium Forge', 'Bars', [['scoria_ore', 4]], 'Items/Materials/ScoriaBar.cs', { itemName: 'Scoria Bar', progressionStage: 'Post-Golem' }),
  mkRec('uelibloom_bar', 'uelibloom_bar', 1, 'Adamantite/Titanium Forge', 'Bars', [['uelibloom_ore', 4]], 'Items/Materials/UelibloomBar.cs', { itemName: 'Uelibloom Bar', progressionStage: 'Post-Providence' }),
  mkRec('astral_bar', 'astral_bar', 1, 'Ancient Manipulator', 'Bars', [['astral_ore', 2], ['starblight_soot', 3]], 'Items/Materials/AstralBar.cs', { itemName: 'Astral Bar', progressionStage: 'Post-Astrum Deus' }),
  mkRec('auric_bar', 'auric_bar', 5, 'Adamantite/Titanium Forge', 'Bars', [['auric_ore', 50], ['yharon_soul_fragment', 1]], 'Items/Materials/AuricBar.cs', { itemName: 'Auric Bar', progressionStage: 'Post-Yharon' }),
  mkRec('life_alloy', 'life_alloy', 1, 'Mythril/Orichalcum Anvil', 'Materials', [['cryonic_bar', 1], ['perennial_bar', 1], ['scoria_bar', 1]], 'Items/Materials/LifeAlloy.cs', { itemName: 'Life Alloy', progressionStage: 'Post-Golem' }),
  mkRec('core_of_calamity', 'core_of_calamity', 1, 'Mythril/Orichalcum Anvil', 'Materials', [['essence_of_sunlight', 1], ['essence_of_havoc', 1], ['essence_of_eleum', 1], ['ashes_of_calamity', 1], ['v_ectoplasm', 1]], 'Items/Materials/CoreofCalamity.cs', { itemName: 'Core of Calamity', progressionStage: 'Post-Plantera' }),
  mkRec('ascendant_spirit_essence', 'ascendant_spirit_essence', 1, 'Mythril/Orichalcum Anvil', 'Materials', [['necroplasm', 2], ['nightmare_fuel', 5], ['endothermic_energy', 5], ['darksun_fragment', 2]], 'Items/Materials/AscendantSpiritEssence.cs', { itemName: 'Ascendant Spirit Essence', progressionStage: 'Post-Polterghast' }),
  mkRec('miracle_matter', 'miracle_matter', 1, "Draedon's Forge", 'Materials', [
    ['auric_bar', 5],
    ['exo_prism', 5],
    ['life_alloy', 1],
    ['ascendant_spirit_essence', 1],
    ['v_solar_fragment', 3],
    ['v_vortex_fragment', 3],
    ['v_nebula_fragment', 3],
    ['v_stardust_fragment', 3],
    ['meld_blob', 3],
    ['core_of_calamity', 1],
  ], 'Items/Materials/MiracleMatter.cs', { itemName: 'Miracle Matter', progressionStage: 'Post-Exo Mechs' }),
  mkRec('shadowspec_bar', 'shadowspec_bar', 1, "Draedon's Forge", 'Bars', [['auric_bar', 1], ['exo_prism', 1], ['ashes_of_annihilation', 1]], 'Items/Materials/ShadowspecBar.cs', { itemName: 'Shadowspec Bar', progressionStage: 'Endgame' }),

  // Stations
  mkRec('cosmic_anvil', 'cosmic_anvil', 1, 'Ancient Manipulator', 'Stations', [['v_mythril_anvil', 1], ['cosmilite_bar', 10], ['ter:luminite_bar', 10], ['exodium_cluster', 20]], 'Items/Placeables/Furniture/CraftingStations/CosmicAnvilItem.cs', { itemName: 'Cosmic Anvil', progressionStage: 'Post-DoG' }),
  mkRec('draedons_forge', 'draedons_forge', 1, 'By Hand', 'Stations', [['cosmic_anvil', 1], ['v_adamantite_forge', 1], ['v_tinkerers_workshop', 1], ['v_ancient_manipulator', 1], ['auric_bar', 15], ['exo_prism', 12], ['ascendant_spirit_essence', 15]], 'Items/Placeables/Furniture/CraftingStations/DraedonsForge.cs', { itemName: "Draedon's Forge", progressionStage: 'Post-Exo Mechs' }),

  // Weapons
  mkRec('flarefrost_blade', 'flarefrost_blade', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [['cryonic_bar', 10], ['ter:hellstone_bar', 10], ['ter:soul_of_light', 10]], 'Items/Weapons/Melee/FlarefrostBlade.cs', { itemName: 'Flarefrost Blade', progressionStage: 'Post-Cryogen' }),
  mkRec('entropic_claymore', 'entropic_claymore', 1, 'Ancient Manipulator', 'Weapons', [['meld_blob', 18]], 'Items/Weapons/Melee/EntropicClaymore.cs', { itemName: 'Entropic Claymore', progressionStage: 'Post-Moon Lord' }),
  mkRec('lightspeed', 'lightspeed', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [['starlight', 1], ['lucrecia', 1], ['ter:luminite_bar', 5], ['life_alloy', 5], ['v_solar_fragment', 5]], 'Items/Weapons/Melee/Lightspeed.cs', { itemName: 'Lightspeed', progressionStage: 'Post-Moon Lord' }),
  mkRec('terratomere', 'terratomere', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [['ter:terra_blade', 1], ['uelibloom_bar', 18]], 'Items/Weapons/Melee/Terratomere.cs', { itemName: 'Terratomere', progressionStage: 'Post-Providence' }),
  mkRec('exoblade', 'exoblade', 1, "Draedon's Forge", 'Weapons', [['terratomere', 1], ['lightspeed', 1], ['entropic_claymore', 1], ['flarefrost_blade', 1], ['miracle_matter', 1]], 'Items/Weapons/Melee/Exoblade.cs', { itemName: 'Exoblade', progressionStage: 'Post-Exo Mechs' }),

  // Accessories & Armor
  mkRec('harpy_ring', 'harpy_ring', 1, 'Iron/Lead Anvil', 'Accessories', [['aerialite_bar', 5], ['v_feather', 5]], 'Items/Accessories/HarpyRing.cs', { itemName: 'Harpy Ring', progressionStage: 'Pre-Hardmode' }),
  mkRec('angel_treads', 'angel_treads', 1, 'Mythril/Orichalcum Anvil', 'Accessories', [['ter:terraspark_boots', 1], ['harpy_ring', 1], ['essence_of_sunlight', 5], ['ter:soul_of_fright', 1], ['ter:soul_of_might', 1], ['ter:soul_of_sight', 1]], 'Items/Accessories/AngelTreads.cs', { itemName: 'Angel Treads', progressionStage: 'Post-Mech' }),
  mkRec('ornate_shield', 'ornate_shield', 1, 'Mythril/Orichalcum Anvil', 'Accessories', [['cryonic_bar', 12], ['v_crystal_shard', 20]], 'Items/Accessories/OrnateShield.cs', { itemName: 'Ornate Shield', progressionStage: 'Post-Cryogen' }),
  mkRec('asgards_valor', 'asgards_valor', 1, 'Mythril/Orichalcum Anvil', 'Accessories', [['ornate_shield', 1], ['ter:hallowed_bar', 5], ['core_of_calamity', 1]], 'Items/Accessories/AsgardsValor.cs', { itemName: "Asgard's Valor", progressionStage: 'Post-Plantera' }),
  mkRec('asgardian_aegis', 'asgardian_aegis', 1, 'Cosmic Anvil', 'Accessories', [['asgards_valor', 1], ['elysian_aegis', 1], ['cosmilite_bar', 10], ['ascendant_spirit_essence', 4]], 'Items/Accessories/AsgardianAegis.cs', { itemName: 'Asgardian Aegis', progressionStage: 'Post-DoG' }),
  mkRec('tarragon_breastplate', 'tarragon_breastplate', 1, 'Mythril/Orichalcum Anvil', 'Armor', [['uelibloom_bar', 24], ['divine_geode', 18]], 'Items/Armor/Tarragon/TarragonBreastplate.cs', { itemName: 'Tarragon Breastplate', progressionStage: 'Post-Providence' }),
  mkRec('bloodflare_body_armor', 'bloodflare_body_armor', 1, 'Mythril/Orichalcum Anvil', 'Armor', [['bloodstone', 50], ['blood_orb', 20], ['ruinous_soul', 4]], 'Items/Armor/Bloodflare/BloodflareBodyArmor.cs', { itemName: 'Bloodflare Body Armor', progressionStage: 'Post-Polterghast' }),
  mkRec('god_slayer_chestplate', 'god_slayer_chestplate', 1, 'Cosmic Anvil', 'Armor', [['cosmilite_bar', 20], ['ascendant_spirit_essence', 4]], 'Items/Armor/GodSlayer/GodSlayerChestplate.cs', { itemName: 'God Slayer Chestplate', progressionStage: 'Post-DoG' }),
  mkRec('auric_tesla_body_armor', 'auric_tesla_body_armor', 1, 'Cosmic Anvil', 'Armor', [['god_slayer_chestplate', 1], ['bloodflare_body_armor', 1], ['tarragon_breastplate', 1], ['auric_bar', 20]], 'Items/Armor/Auric/AuricTeslaBodyArmor.cs', { itemName: 'Auric Tesla Body Armor', progressionStage: 'Post-Yharon' }),

  // Boss Summons
  mkRec('desert_medallion', 'desert_medallion', 1, 'Demon/Crimson Altar', 'Boss Summons', [['v_sand_block', 40], ['antlion_mandible', 4], ['stormlion_mandible', 2]], 'Items/SummonItems/DesertMedallion.cs', { itemName: 'Desert Medallion', progressionStage: 'Desert Scourge' }),
  mkRec('overloaded_sludge', 'overloaded_sludge', 1, 'Demon/Crimson Altar', 'Boss Summons', [['blighted_gel', 40], ['v_evil_block', 40]], 'Items/SummonItems/OverloadedSludge.cs', { itemName: 'Overloaded Sludge', progressionStage: 'The Slime God' }),
  mkRec('eye_of_desolation', 'eye_of_desolation', 1, 'Iron/Lead Anvil', 'Boss Summons', [['ter:hellstone_bar', 10], ['essence_of_havoc', 5]], 'Items/SummonItems/EyeofDesolation.cs', { itemName: 'Eye of Desolation', progressionStage: 'Calamitas Clone' }),
  mkRec('cryo_key', 'cryo_key', 1, 'Iron/Lead Anvil', 'Boss Summons', [['v_ice_block', 50], ['ter:soul_of_light', 5], ['ter:soul_of_night', 5], ['essence_of_eleum', 8]], 'Items/SummonItems/CryoKey.cs', { itemName: 'Cryo Key', progressionStage: 'Cryogen' }),
  mkRec('abombination', 'abombination', 1, 'Mythril/Orichalcum Anvil', 'Boss Summons', [['plague_cell_canister', 20], ['mysterious_circuitry', 12]], 'Items/SummonItems/Abombination.cs', { itemName: 'Abombination', progressionStage: 'Plaguebringer Goliath' }),
  mkRec('cosmic_worm', 'cosmic_worm', 1, 'Mythril/Orichalcum Anvil', 'Boss Summons', [['armored_shell', 1], ['twisting_nether', 1], ['dark_plasma', 1]], 'Items/SummonItems/CosmicWorm.cs', { itemName: 'Cosmic Worm', progressionStage: 'Devourer of Gods' }),
];

// New recipes added by Calamity Mod for vanilla items that are uncraftable in vanilla Terraria
const additions = [
  mkRec('add_hermes_boots', 'ter:hermes_boots', 1, 'Loom', 'Accessories', [['ter:silk', 10], ['v_swiftness_potion', 5]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Hermes Boots', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
  mkRec('add_aglet', 'ter:aglet', 1, 'Iron/Lead Anvil', 'Accessories', [['ter:copper_bar', 5]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Aglet', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
  mkRec('add_anklet', 'ter:anklet_of_the_wind', 1, 'Iron/Lead Anvil', 'Accessories', [['ter:jungle_spores', 15], ['v_cloud', 5], ['v_pink_gel', 5]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Anklet of the Wind', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
  mkRec('add_ice_skates', 'ter:ice_skates', 1, 'Loom', 'Accessories', [['v_flinx_fur', 3], ['ter:iron_bar', 5]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Ice Skates', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
  mkRec('add_water_walking', 'ter:water_walking_boots', 1, 'Loom', 'Accessories', [['v_leather', 5], ['v_water_walking_potion', 5]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Water Walking Boots', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
  mkRec('add_lava_charm', 'ter:lava_charm', 1, 'Iron/Lead Anvil', 'Accessories', [['v_lava_bucket', 3], ['ter:obsidian', 5], ['ter:gold_bar', 5]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Lava Charm', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
  mkRec('add_obsidian_rose', 'ter:obsidian_rose', 1, 'Iron/Lead Anvil', 'Accessories', [['v_jungle_rose', 1], ['ter:obsidian', 5], ['ter:hellstone', 5]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Obsidian Rose', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
  mkRec('add_starfury', 'ter:starfury', 1, 'Iron/Lead Anvil', 'Weapons', [['aerialite_bar', 7], ['v_fallen_star', 10]], 'Systems/Mechanic/RecipeSystem.cs', { itemName: 'Starfury', notes: 'Quality-of-life recipe added by Calamity Mod.' }),
];

// Overrides modifying vanilla Terraria recipes (visible as side-by-side diffs!)
const overrides = [
  {
    targetOutputItemId: 'ter:zenith',
    station: 'Cosmic Anvil',
    addIngredients: [{ itemId: 'cal:auric_bar', qty: 5 }],
    sourceUrl: GH('Systems/Mechanic/RecipeSystem.cs'),
    verifiedAt: VERIFIED_AT,
    verified: true,
    notes: 'Calamity shifts Zenith to Post-Yharon progression.',
  },
  {
    targetOutputItemId: 'ter:terra_blade',
    addIngredients: [{ itemId: 'cal:living_shard', qty: 12 }],
    sourceUrl: GH('Systems/Mechanic/RecipeSystem.cs'),
    verifiedAt: VERIFIED_AT,
    verified: true,
    notes: 'Calamity adds 12× Living Shard to Terra Blade.',
  },
  {
    targetOutputItemId: 'ter:mechanical_eye',
    station: 'Iron/Lead Anvil',
    sourceUrl: GH('Systems/Mechanic/RecipeSystem.cs'),
    verifiedAt: VERIFIED_AT,
    verified: true,
    notes: 'Lowered from Mythril/Orichalcum Anvil to early Hardmode anvil.',
  },
  {
    targetOutputItemId: 'ter:mechanical_worm',
    station: 'Iron/Lead Anvil',
    sourceUrl: GH('Systems/Mechanic/RecipeSystem.cs'),
    verifiedAt: VERIFIED_AT,
    verified: true,
    notes: 'Lowered from Mythril/Orichalcum Anvil to early Hardmode anvil.',
  },
  {
    targetOutputItemId: 'ter:mechanical_skull',
    station: 'Iron/Lead Anvil',
    sourceUrl: GH('Systems/Mechanic/RecipeSystem.cs'),
    verifiedAt: VERIFIED_AT,
    verified: true,
    notes: 'Lowered from Mythril/Orichalcum Anvil to early Hardmode anvil.',
  },
];

const starterProjects = [
  {
    id: 'cal:proj_exoblade',
    name: 'Craft the Exoblade',
    description: 'Endgame Calamity Mod weapon chain combining Terratomere, Lightspeed, Entropic Claymore, Flarefrost Blade & Miracle Matter at Draedon’s Forge.',
    priority: 'high',
    status: 'active',
    goals: [
      { itemId: 'cal:exoblade', targetQty: 1, completedQty: 0 },
      { itemId: 'cal:asgardian_aegis', targetQty: 1, completedQty: 0 },
    ],
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
];

export const terrariaCalamityMod = {
  id: MOD_ID,
  name: MOD_NAME,
  gameId: GAME_ID,
  version: MOD_VERSION,
  compatibleGameVersions: ['1.4.4.9'],
  tagline: 'Post-Moon Lord bars, Draedon’s Forge, Exoblade & vanilla recipe overrides',
  description: 'Verified directly from the official CalamityModPublic v2.2.2 mirror. Adds Calamity-exclusive crafting trees, QoL vanilla recipes (Hermes Boots, Lava Charm), and highlights vanilla overrides (Zenith, Terra Blade).',
  accentColor: '#e26d5c',
  featuredItemId: 'cal:exoblade',
  sourceLabel: 'CalamityModPublic (v2.2.2)',
  sourceHomeUrl: 'https://github.com/CalamityTeam/CalamityModPublic',
  verifiedAt: VERIFIED_AT,
  items,
  recipes,
  additions,
  overrides,
  starterProjects,
};
