/**
 * Terraria Official Vanilla Crafting Database
 * Versions: 1.4.4.9 (Labor of Love, default) & 1.4.3 (Legacy pre-1.4.4 sword recipes)
 * Primary reference: https://terraria.wiki.gg/
 */

const GAME_ID = 'terraria';
const GAME_NAME = 'Terraria';
const VERIFIED_AT = '2026-12-23';
const WIKI = (slug) => `https://terraria.wiki.gg/wiki/${slug}`;

const mkItem = (id, name, category, opts = {}) => ({
  id: `ter:${id}`,
  gameId: GAME_ID,
  modId: null,
  name,
  category,
  rarity: opts.rarity || 'common',
  unit: opts.unit || 'pcs',
  owned: opts.owned ?? 0,
  icon: opts.icon || 'gem',
  description: opts.description || '',
  progressionStage: opts.progressionStage || null,
});

const mkRec = (id, outId, outputQty, station, category, ingredients, sourceSlug, opts = {}) => ({
  id: `ter:rec_${id}`,
  gameId: GAME_ID,
  gameName: GAME_NAME,
  modId: null,
  modName: null,
  itemId: `ter:${outId}`,
  itemName: opts.itemName || outId,
  name: opts.name || opts.itemName || outId,
  outputItemId: `ter:${outId}`,
  outputQty,
  station,
  category,
  gameVersion: opts.gameVersion || '1.4.4.9',
  sourceUrl: WIKI(sourceSlug),
  verifiedAt: VERIFIED_AT,
  verified: opts.verified ?? true,
  craftTimeSec: 0,
  ingredients: ingredients.map(([itemId, qty]) => ({ itemId: itemId.includes(':') ? itemId : `ter:${itemId}`, qty })),
  byproducts: [],
  steps: opts.steps || [],
  notes: opts.notes || '',
  progressionStage: opts.progressionStage || null,
  versions: opts.versions || null,
});

const items = [
  // Ores & Raw Materials
  mkItem('copper_ore', 'Copper Ore', 'Ore', { owned: 18, icon: 'ore' }),
  mkItem('iron_ore', 'Iron Ore', 'Ore', { owned: 20, icon: 'ore' }),
  mkItem('gold_ore', 'Gold Ore', 'Ore', { owned: 16, icon: 'ore' }),
  mkItem('demonite_ore', 'Demonite Ore', 'Ore', { rarity: 'uncommon', owned: 30, icon: 'ore' }),
  mkItem('hellstone', 'Hellstone', 'Ore', { rarity: 'uncommon', owned: 60, icon: 'flame' }),
  mkItem('obsidian', 'Obsidian', 'Ore', { owned: 40, icon: 'ore' }),
  mkItem('chlorophyte_ore', 'Chlorophyte Ore', 'Ore', { rarity: 'rare', owned: 45, icon: 'leaf' }),
  mkItem('luminite', 'Luminite', 'Ore', { rarity: 'epic', owned: 12, icon: 'spark' }),
  mkItem('cobweb', 'Cobweb', 'Material', { owned: 21, icon: 'leaf' }),
  mkItem('jungle_spores', 'Jungle Spores', 'Material', { owned: 15, icon: 'leaf' }),
  mkItem('stinger', 'Stinger', 'Material', { owned: 12, icon: 'spark' }),
  mkItem('vine', 'Vine', 'Material', { owned: 3, icon: 'leaf' }),
  mkItem('bone', 'Bone', 'Material', { owned: 30, icon: 'box' }),
  mkItem('lens', 'Lens', 'Material', { owned: 9, icon: 'crystal' }),
  mkItem('rotten_chunk', 'Rotten Chunk', 'Material', { owned: 6, icon: 'box' }),
  mkItem('soul_of_light', 'Soul of Light', 'Soul', { rarity: 'uncommon', owned: 12, icon: 'spark' }),
  mkItem('soul_of_night', 'Soul of Night', 'Soul', { rarity: 'uncommon', owned: 12, icon: 'spark' }),
  mkItem('soul_of_might', 'Soul of Might', 'Soul', { rarity: 'rare', owned: 20, icon: 'spark' }),
  mkItem('soul_of_sight', 'Soul of Sight', 'Soul', { rarity: 'rare', owned: 20, icon: 'spark' }),
  mkItem('soul_of_fright', 'Soul of Fright', 'Soul', { rarity: 'rare', owned: 20, icon: 'spark' }),
  mkItem('broken_hero_sword', 'Broken Hero Sword', 'Drop', { rarity: 'rare', owned: 0, icon: 'star', description: 'Dropped by Mothron during a Post-Plantera Solar Eclipse.' }),

  // Bars & Refined
  mkItem('copper_bar', 'Copper Bar', 'Bar', { owned: 5, icon: 'ingot' }),
  mkItem('iron_bar', 'Iron Bar', 'Bar', { owned: 10, icon: 'ingot' }),
  mkItem('gold_bar', 'Gold Bar', 'Bar', { owned: 5, icon: 'ingot' }),
  mkItem('demonite_bar', 'Demonite Bar', 'Bar', { rarity: 'uncommon', owned: 0, icon: 'ingot' }),
  mkItem('hellstone_bar', 'Hellstone Bar', 'Bar', { rarity: 'uncommon', owned: 0, icon: 'ingot' }),
  mkItem('hallowed_bar', 'Hallowed Bar', 'Bar', { rarity: 'rare', owned: 12, icon: 'ingot' }),
  mkItem('chlorophyte_bar', 'Chlorophyte Bar', 'Bar', { rarity: 'rare', owned: 0, icon: 'ingot' }),
  mkItem('luminite_bar', 'Luminite Bar', 'Bar', { rarity: 'epic', owned: 0, icon: 'ingot' }),
  mkItem('silk', 'Silk', 'Material', { owned: 0, icon: 'leaf' }),

  // Swords (Zenith Line)
  mkItem('copper_shortsword', 'Copper Shortsword', 'Weapon', { owned: 1, icon: 'star' }),
  mkItem('lights_bane', "Light's Bane", 'Weapon', { rarity: 'uncommon', owned: 0, icon: 'star' }),
  mkItem('blade_of_grass', 'Blade of Grass', 'Weapon', { rarity: 'uncommon', owned: 0, icon: 'leaf' }),
  mkItem('muramasa', 'Muramasa', 'Weapon', { rarity: 'uncommon', owned: 1, icon: 'star', description: 'Found in Locked Gold Chests in the Dungeon.' }),
  mkItem('volcano', 'Volcano', 'Weapon', { rarity: 'uncommon', owned: 0, icon: 'flame', description: 'Formerly named Fiery Greatsword prior to 1.4.4.' }),
  mkItem('nights_edge', "Night's Edge", 'Weapon', { rarity: 'rare', owned: 0, icon: 'star', progressionStage: 'Pre-Hardmode Finale' }),
  mkItem('excalibur', 'Excalibur', 'Weapon', { rarity: 'rare', owned: 0, icon: 'star', progressionStage: 'Post-Mech' }),
  mkItem('true_nights_edge', "True Night's Edge", 'Weapon', { rarity: 'epic', owned: 0, icon: 'star', progressionStage: 'Post-Mech' }),
  mkItem('true_excalibur', 'True Excalibur', 'Weapon', { rarity: 'epic', owned: 0, icon: 'star', progressionStage: 'Post-Plantera' }),
  mkItem('terra_blade', 'Terra Blade', 'Weapon', { rarity: 'epic', owned: 0, icon: 'star', progressionStage: 'Post-Plantera' }),
  mkItem('enchanted_sword', 'Enchanted Sword', 'Weapon', { rarity: 'uncommon', owned: 0, icon: 'star', description: 'Found in Enchanted Sword Shrines.' }),
  mkItem('starfury', 'Starfury', 'Weapon', { rarity: 'uncommon', owned: 0, icon: 'star', description: 'Found in Skyware Chests on Floating Islands.' }),
  mkItem('bee_keeper', 'Bee Keeper', 'Weapon', { rarity: 'uncommon', owned: 0, icon: 'star', description: 'Dropped by Queen Bee.' }),
  mkItem('seedler', 'Seedler', 'Weapon', { rarity: 'rare', owned: 0, icon: 'leaf', description: 'Dropped by Plantera.' }),
  mkItem('horsemans_blade', "The Horseman's Blade", 'Weapon', { rarity: 'rare', owned: 0, icon: 'flame', description: 'Dropped by Pumpking (Pumpkin Moon).' }),
  mkItem('influx_waver', 'Influx Waver', 'Weapon', { rarity: 'epic', owned: 0, icon: 'zap', description: 'Dropped by Martian Saucer.' }),
  mkItem('meowmere', 'Meowmere', 'Weapon', { rarity: 'legendary', owned: 0, icon: 'star', description: 'Dropped by Moon Lord.' }),
  mkItem('star_wrath', 'Star Wrath', 'Weapon', { rarity: 'legendary', owned: 0, icon: 'star', description: 'Dropped by Moon Lord.' }),
  mkItem('zenith', 'Zenith', 'Weapon', { rarity: 'legendary', owned: 0, icon: 'star', progressionStage: 'Post-Moon Lord' }),

  // Terraspark Boots Line
  mkItem('hermes_boots', 'Hermes Boots', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'shield', description: 'Found in Underground Gold Chests.' }),
  mkItem('rocket_boots', 'Rocket Boots', 'Accessory', { rarity: 'uncommon', owned: 1, icon: 'shield', description: 'Bought from the Goblin Tinkerer.' }),
  mkItem('spectre_boots', 'Spectre Boots', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'shield' }),
  mkItem('aglet', 'Aglet', 'Accessory', { owned: 0, icon: 'shield', description: 'Found in Surface Wooden Chests.' }),
  mkItem('anklet_of_the_wind', 'Anklet of the Wind', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'shield', description: 'Found in Underground Jungle Shrines.' }),
  mkItem('lightning_boots', 'Lightning Boots', 'Accessory', { rarity: 'rare', owned: 0, icon: 'zap' }),
  mkItem('ice_skates', 'Ice Skates', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'crystal', description: 'Found in Frozen Chests.' }),
  mkItem('frostspark_boots', 'Frostspark Boots', 'Accessory', { rarity: 'rare', owned: 0, icon: 'crystal' }),
  mkItem('water_walking_boots', 'Water Walking Boots', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'shield', description: 'Found in Water Chests.' }),
  mkItem('obsidian_skull', 'Obsidian Skull', 'Accessory', { owned: 0, icon: 'shield' }),
  mkItem('obsidian_water_walking_boots', 'Obsidian Water Walking Boots', 'Accessory', { rarity: 'rare', owned: 0, icon: 'shield' }),
  mkItem('lava_charm', 'Lava Charm', 'Accessory', { rarity: 'rare', owned: 0, icon: 'flame', description: 'Found in Cavern layer Gold Chests.' }),
  mkItem('obsidian_rose', 'Obsidian Rose', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'flame', description: 'Dropped by Fire Imps in the Underworld.' }),
  mkItem('lava_waders', 'Lava Waders', 'Accessory', { rarity: 'epic', owned: 0, icon: 'flame' }),
  mkItem('terraspark_boots', 'Terraspark Boots', 'Accessory', { rarity: 'legendary', owned: 0, icon: 'zap', progressionStage: 'Pre-Hardmode+' }),

  // Ankh Shield Line
  mkItem('armor_polish', 'Armor Polish', 'Accessory', { owned: 1, icon: 'shield' }),
  mkItem('vitamins', 'Vitamins', 'Accessory', { owned: 1, icon: 'flask' }),
  mkItem('armor_bracing', 'Armor Bracing', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'shield' }),
  mkItem('bezoar', 'Bezoar', 'Accessory', { owned: 1, icon: 'flask' }),
  mkItem('adhesive_bandage', 'Adhesive Bandage', 'Accessory', { owned: 0, icon: 'shield' }),
  mkItem('medicated_bandage', 'Medicated Bandage', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'shield' }),
  mkItem('fast_clock', 'Fast Clock', 'Accessory', { owned: 0, icon: 'cog' }),
  mkItem('trifold_map', 'Trifold Map', 'Accessory', { owned: 0, icon: 'box' }),
  mkItem('the_plan', 'The Plan', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'recipes' }),
  mkItem('megaphone', 'Megaphone', 'Accessory', { owned: 0, icon: 'zap' }),
  mkItem('nazar', 'Nazar', 'Accessory', { owned: 0, icon: 'spark' }),
  mkItem('countercurse_mantra', 'Countercurse Mantra', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'spark' }),
  mkItem('blindfold', 'Blindfold', 'Accessory', { owned: 0, icon: 'shield' }),
  mkItem('pocket_mirror', 'Pocket Mirror', 'Accessory', { owned: 0, icon: 'crystal' }),
  mkItem('reflective_shades', 'Reflective Shades', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'crystal' }),
  mkItem('ankh_charm', 'Ankh Charm', 'Accessory', { rarity: 'epic', owned: 0, icon: 'star' }),
  mkItem('cobalt_shield', 'Cobalt Shield', 'Accessory', { rarity: 'uncommon', owned: 1, icon: 'shield', description: 'Found in Locked Gold Chests in the Dungeon.' }),
  mkItem('obsidian_shield', 'Obsidian Shield', 'Accessory', { rarity: 'rare', owned: 0, icon: 'shield' }),
  mkItem('ankh_shield', 'Ankh Shield', 'Accessory', { rarity: 'epic', owned: 0, icon: 'shield', progressionStage: 'Hardmode' }),

  // Shellphone / Cell Phone Line
  mkItem('gold_watch', 'Gold Watch', 'Accessory', { owned: 1, icon: 'cog' }),
  mkItem('depth_meter', 'Depth Meter', 'Accessory', { owned: 1, icon: 'cog' }),
  mkItem('compass', 'Compass', 'Accessory', { owned: 0, icon: 'cog' }),
  mkItem('gps', 'GPS', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'cog' }),
  mkItem('fishermans_pocket_guide', "Fisherman's Pocket Guide", 'Accessory', { owned: 0, icon: 'recipes' }),
  mkItem('weather_radio', 'Weather Radio', 'Accessory', { owned: 0, icon: 'zap' }),
  mkItem('sextant', 'Sextant', 'Accessory', { owned: 0, icon: 'cog' }),
  mkItem('fish_finder', 'Fish Finder', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'cog' }),
  mkItem('radar', 'Radar', 'Accessory', { owned: 1, icon: 'zap' }),
  mkItem('tally_counter', 'Tally Counter', 'Accessory', { owned: 0, icon: 'cog' }),
  mkItem('lifeform_analyzer', 'Lifeform Analyzer', 'Accessory', { owned: 0, icon: 'zap' }),
  mkItem('rek_3000', 'R.E.K. 3000', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'zap' }),
  mkItem('dps_meter', 'DPS Meter', 'Accessory', { owned: 1, icon: 'zap' }),
  mkItem('stopwatch', 'Stopwatch', 'Accessory', { owned: 1, icon: 'cog' }),
  mkItem('metal_detector', 'Metal Detector', 'Accessory', { owned: 0, icon: 'zap' }),
  mkItem('goblin_tech', 'Goblin Tech', 'Accessory', { rarity: 'uncommon', owned: 0, icon: 'cog' }),
  mkItem('pda', 'PDA', 'Accessory', { rarity: 'rare', owned: 0, icon: 'cog' }),
  mkItem('magic_mirror', 'Magic Mirror', 'Tool', { rarity: 'uncommon', owned: 1, icon: 'crystal' }),
  mkItem('cell_phone', 'Cell Phone', 'Tool', { rarity: 'epic', owned: 0, icon: 'cog' }),
  mkItem('magic_conch', 'Magic Conch', 'Tool', { rarity: 'rare', owned: 0, icon: 'crystal' }),
  mkItem('demon_conch', 'Demon Conch', 'Tool', { rarity: 'rare', owned: 0, icon: 'flame' }),
  mkItem('shellphone', 'Shellphone', 'Tool', { rarity: 'legendary', owned: 0, icon: 'star', progressionStage: 'Hardmode' }),

  // Boss Summons
  mkItem('suspicious_looking_eye', 'Suspicious Looking Eye', 'Boss Summon', { rarity: 'uncommon', owned: 0, icon: 'spark', progressionStage: 'Eye of Cthulhu' }),
  mkItem('mechanical_eye', 'Mechanical Eye', 'Boss Summon', { rarity: 'rare', owned: 0, icon: 'cog', progressionStage: 'The Twins' }),
  mkItem('mechanical_worm', 'Mechanical Worm', 'Boss Summon', { rarity: 'rare', owned: 0, icon: 'cog', progressionStage: 'The Destroyer' }),
  mkItem('mechanical_skull', 'Mechanical Skull', 'Boss Summon', { rarity: 'rare', owned: 0, icon: 'cog', progressionStage: 'Skeletron Prime' }),
];

const recipes = [
  // Bars & Refining
  mkRec('copper_bar', 'copper_bar', 1, 'Furnace', 'Bars', [['copper_ore', 3]], 'Copper_Bar', { itemName: 'Copper Bar' }),
  mkRec('iron_bar', 'iron_bar', 1, 'Furnace', 'Bars', [['iron_ore', 3]], 'Iron_Bar', { itemName: 'Iron Bar' }),
  mkRec('gold_bar', 'gold_bar', 1, 'Furnace', 'Bars', [['gold_ore', 4]], 'Gold_Bar', { itemName: 'Gold Bar' }),
  mkRec('demonite_bar', 'demonite_bar', 1, 'Furnace', 'Bars', [['demonite_ore', 3]], 'Demonite_Bar', { itemName: 'Demonite Bar' }),
  mkRec('hellstone_bar', 'hellstone_bar', 1, 'Hellforge', 'Bars', [['hellstone', 3], ['obsidian', 1]], 'Hellstone_Bar', { itemName: 'Hellstone Bar', progressionStage: 'Pre-Hardmode' }),
  mkRec('chlorophyte_bar', 'chlorophyte_bar', 1, 'Adamantite/Titanium Forge', 'Bars', [['chlorophyte_ore', 5]], 'Chlorophyte_Bar', { itemName: 'Chlorophyte Bar', progressionStage: 'Post-Mech' }),
  mkRec('luminite_bar', 'luminite_bar', 1, 'Ancient Manipulator', 'Bars', [['luminite', 4]], 'Luminite_Bar', { itemName: 'Luminite Bar', progressionStage: 'Post-Moon Lord' }),
  mkRec('silk', 'silk', 1, 'Loom', 'Materials', [['cobweb', 7]], 'Silk', { itemName: 'Silk' }),
  mkRec('obsidian_skull', 'obsidian_skull', 1, 'Furnace', 'Accessories', [['obsidian', 20]], 'Obsidian_Skull', { itemName: 'Obsidian Skull' }),

  // Swords
  mkRec('copper_shortsword', 'copper_shortsword', 1, 'Iron/Lead Anvil', 'Weapons', [['copper_bar', 5]], 'Copper_Shortsword', { itemName: 'Copper Shortsword' }),
  mkRec('lights_bane', 'lights_bane', 1, 'Iron/Lead Anvil', 'Weapons', [['demonite_bar', 10]], 'Light%27s_Bane', { itemName: "Light's Bane", progressionStage: 'Pre-Hardmode' }),
  mkRec('blade_of_grass', 'blade_of_grass', 1, 'Iron/Lead Anvil', 'Weapons', [['jungle_spores', 15], ['stinger', 12], ['vine', 3]], 'Blade_of_Grass', { itemName: 'Blade of Grass', progressionStage: 'Pre-Hardmode' }),
  mkRec('volcano', 'volcano', 1, 'Iron/Lead Anvil', 'Weapons', [['hellstone_bar', 20]], 'Volcano', { itemName: 'Volcano', progressionStage: 'Pre-Hardmode' }),
  mkRec('nights_edge', 'nights_edge', 1, 'Demon/Crimson Altar', 'Weapons', [['lights_bane', 1], ['blade_of_grass', 1], ['muramasa', 1], ['volcano', 1]], 'Night%27s_Edge', { itemName: "Night's Edge", progressionStage: 'Pre-Hardmode Finale' }),
  mkRec('excalibur', 'excalibur', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [['hallowed_bar', 12]], 'Excalibur', { itemName: 'Excalibur', progressionStage: 'Post-Mech' }),

  // Version-aware 1.4.4.9 vs 1.4.3 recipes
  mkRec('true_nights_edge', 'true_nights_edge', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [['nights_edge', 1], ['soul_of_fright', 20], ['soul_of_might', 20], ['soul_of_sight', 20]], 'True_Night%27s_Edge', {
    itemName: "True Night's Edge",
    progressionStage: 'Post-Mech',
    versions: {
      '1.4.4.9': {
        ingredients: [
          { itemId: 'ter:nights_edge', qty: 1 },
          { itemId: 'ter:soul_of_fright', qty: 20 },
          { itemId: 'ter:soul_of_might', qty: 20 },
          { itemId: 'ter:soul_of_sight', qty: 20 },
        ],
      },
      '1.4.3': {
        ingredients: [
          { itemId: 'ter:nights_edge', qty: 1 },
          { itemId: 'ter:broken_hero_sword', qty: 1 },
        ],
      },
    },
  }),
  mkRec('true_excalibur', 'true_excalibur', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [['excalibur', 1], ['chlorophyte_bar', 24]], 'True_Excalibur', {
    itemName: 'True Excalibur',
    progressionStage: 'Post-Plantera',
    versions: {
      '1.4.4.9': {
        ingredients: [
          { itemId: 'ter:excalibur', qty: 1 },
          { itemId: 'ter:chlorophyte_bar', qty: 24 },
        ],
      },
      '1.4.3': {
        ingredients: [
          { itemId: 'ter:excalibur', qty: 1 },
          { itemId: 'ter:broken_hero_sword', qty: 1 },
        ],
      },
    },
  }),
  mkRec('terra_blade', 'terra_blade', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [['true_nights_edge', 1], ['true_excalibur', 1], ['broken_hero_sword', 1]], 'Terra_Blade', {
    itemName: 'Terra Blade',
    progressionStage: 'Post-Plantera',
    versions: {
      '1.4.4.9': {
        ingredients: [
          { itemId: 'ter:true_nights_edge', qty: 1 },
          { itemId: 'ter:true_excalibur', qty: 1 },
          { itemId: 'ter:broken_hero_sword', qty: 1 },
        ],
      },
      '1.4.3': {
        ingredients: [
          { itemId: 'ter:true_nights_edge', qty: 1 },
          { itemId: 'ter:true_excalibur', qty: 1 },
        ],
      },
    },
  }),
  mkRec('zenith', 'zenith', 1, 'Mythril/Orichalcum Anvil', 'Weapons', [
    ['terra_blade', 1],
    ['meowmere', 1],
    ['star_wrath', 1],
    ['influx_waver', 1],
    ['horsemans_blade', 1],
    ['seedler', 1],
    ['bee_keeper', 1],
    ['enchanted_sword', 1],
    ['starfury', 1],
    ['copper_shortsword', 1],
  ], 'Zenith', { itemName: 'Zenith', progressionStage: 'Post-Moon Lord' }),

  // Terraspark Boots
  mkRec('spectre_boots', 'spectre_boots', 1, "Tinkerer's Workshop", 'Accessories', [['rocket_boots', 1], ['hermes_boots', 1]], 'Spectre_Boots', { itemName: 'Spectre Boots' }),
  mkRec('lightning_boots', 'lightning_boots', 1, "Tinkerer's Workshop", 'Accessories', [['spectre_boots', 1], ['aglet', 1], ['anklet_of_the_wind', 1]], 'Lightning_Boots', { itemName: 'Lightning Boots' }),
  mkRec('frostspark_boots', 'frostspark_boots', 1, "Tinkerer's Workshop", 'Accessories', [['lightning_boots', 1], ['ice_skates', 1]], 'Frostspark_Boots', { itemName: 'Frostspark Boots' }),
  mkRec('obsidian_water_walking_boots', 'obsidian_water_walking_boots', 1, "Tinkerer's Workshop", 'Accessories', [['water_walking_boots', 1], ['obsidian_skull', 1]], 'Obsidian_Water_Walking_Boots', { itemName: 'Obsidian Water Walking Boots' }),
  mkRec('lava_waders', 'lava_waders', 1, "Tinkerer's Workshop", 'Accessories', [['obsidian_water_walking_boots', 1], ['lava_charm', 1], ['obsidian_rose', 1]], 'Lava_Waders', { itemName: 'Lava Waders' }),
  mkRec('terraspark_boots', 'terraspark_boots', 1, "Tinkerer's Workshop", 'Accessories', [['frostspark_boots', 1], ['lava_waders', 1]], 'Terraspark_Boots', { itemName: 'Terraspark Boots', progressionStage: 'Pre-Hardmode+' }),

  // Ankh Shield
  mkRec('armor_bracing', 'armor_bracing', 1, "Tinkerer's Workshop", 'Accessories', [['armor_polish', 1], ['vitamins', 1]], 'Armor_Bracing', { itemName: 'Armor Bracing' }),
  mkRec('medicated_bandage', 'medicated_bandage', 1, "Tinkerer's Workshop", 'Accessories', [['bezoar', 1], ['adhesive_bandage', 1]], 'Medicated_Bandage', { itemName: 'Medicated Bandage' }),
  mkRec('the_plan', 'the_plan', 1, "Tinkerer's Workshop", 'Accessories', [['fast_clock', 1], ['trifold_map', 1]], 'The_Plan', { itemName: 'The Plan' }),
  mkRec('countercurse_mantra', 'countercurse_mantra', 1, "Tinkerer's Workshop", 'Accessories', [['megaphone', 1], ['nazar', 1]], 'Countercurse_Mantra', { itemName: 'Countercurse Mantra' }),
  mkRec('reflective_shades', 'reflective_shades', 1, "Tinkerer's Workshop", 'Accessories', [['blindfold', 1], ['pocket_mirror', 1]], 'Reflective_Shades', { itemName: 'Reflective Shades' }),
  mkRec('ankh_charm', 'ankh_charm', 1, "Tinkerer's Workshop", 'Accessories', [['armor_bracing', 1], ['medicated_bandage', 1], ['the_plan', 1], ['countercurse_mantra', 1], ['reflective_shades', 1]], 'Ankh_Charm', { itemName: 'Ankh Charm' }),
  mkRec('obsidian_shield', 'obsidian_shield', 1, "Tinkerer's Workshop", 'Accessories', [['cobalt_shield', 1], ['obsidian_skull', 1]], 'Obsidian_Shield', { itemName: 'Obsidian Shield' }),
  mkRec('ankh_shield', 'ankh_shield', 1, "Tinkerer's Workshop", 'Accessories', [['obsidian_shield', 1], ['ankh_charm', 1]], 'Ankh_Shield', { itemName: 'Ankh Shield', progressionStage: 'Hardmode' }),

  // Shellphone
  mkRec('gps', 'gps', 1, "Tinkerer's Workshop", 'Accessories', [['gold_watch', 1], ['depth_meter', 1], ['compass', 1]], 'GPS', { itemName: 'GPS' }),
  mkRec('fish_finder', 'fish_finder', 1, "Tinkerer's Workshop", 'Accessories', [['fishermans_pocket_guide', 1], ['weather_radio', 1], ['sextant', 1]], 'Fish_Finder', { itemName: 'Fish Finder' }),
  mkRec('rek_3000', 'rek_3000', 1, "Tinkerer's Workshop", 'Accessories', [['radar', 1], ['tally_counter', 1], ['lifeform_analyzer', 1]], 'R.E.K._3000', { itemName: 'R.E.K. 3000' }),
  mkRec('goblin_tech', 'goblin_tech', 1, "Tinkerer's Workshop", 'Accessories', [['dps_meter', 1], ['stopwatch', 1], ['metal_detector', 1]], 'Goblin_Tech', { itemName: 'Goblin Tech' }),
  mkRec('pda', 'pda', 1, "Tinkerer's Workshop", 'Accessories', [['gps', 1], ['fish_finder', 1], ['rek_3000', 1], ['goblin_tech', 1]], 'PDA', { itemName: 'PDA' }),
  mkRec('cell_phone', 'cell_phone', 1, "Tinkerer's Workshop", 'Tools', [['pda', 1], ['magic_mirror', 1]], 'Cell_Phone', { itemName: 'Cell Phone' }),
  mkRec('shellphone', 'shellphone', 1, "Tinkerer's Workshop", 'Tools', [['cell_phone', 1], ['magic_conch', 1], ['demon_conch', 1]], 'Shellphone', { itemName: 'Shellphone', progressionStage: 'Hardmode' }),

  // Boss Summons
  mkRec('suspicious_looking_eye', 'suspicious_looking_eye', 1, 'Demon/Crimson Altar', 'Boss Summons', [['lens', 6]], 'Suspicious_Looking_Eye', { itemName: 'Suspicious Looking Eye', progressionStage: 'Eye of Cthulhu' }),
  mkRec('mechanical_eye', 'mechanical_eye', 1, 'Mythril/Orichalcum Anvil', 'Boss Summons', [['lens', 3], ['iron_bar', 5], ['soul_of_light', 6]], 'Mechanical_Eye', { itemName: 'Mechanical Eye', progressionStage: 'The Twins' }),
  mkRec('mechanical_worm', 'mechanical_worm', 1, 'Mythril/Orichalcum Anvil', 'Boss Summons', [['rotten_chunk', 6], ['iron_bar', 5], ['soul_of_night', 6]], 'Mechanical_Worm', { itemName: 'Mechanical Worm', progressionStage: 'The Destroyer' }),
  mkRec('mechanical_skull', 'mechanical_skull', 1, 'Mythril/Orichalcum Anvil', 'Boss Summons', [['bone', 30], ['iron_bar', 5], ['soul_of_light', 3], ['soul_of_night', 3]], 'Mechanical_Skull', { itemName: 'Mechanical Skull', progressionStage: 'Skeletron Prime' }),
];

const starterProjects = [
  {
    id: 'ter:proj_zenith',
    name: 'Forge the Zenith',
    description: 'Assemble the full sword progression chain from Copper Shortsword & Night’s Edge to Zenith.',
    priority: 'high',
    status: 'active',
    goals: [{ itemId: 'ter:zenith', targetQty: 1, completedQty: 0 }],
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  {
    id: 'ter:proj_terraspark',
    name: 'Mobility: Terraspark Boots',
    description: 'Combine Frostspark Boots and Lava Waders at the Tinkerer’s Workshop.',
    priority: 'medium',
    status: 'active',
    goals: [{ itemId: 'ter:terraspark_boots', targetQty: 1, completedQty: 0 }],
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
];

export const terrariaDataset = {
  id: GAME_ID,
  name: GAME_NAME,
  shortName: 'Terraria',
  tagline: 'Zenith, Terraspark Boots, Ankh Shield, Shellphone & boss progression',
  description: 'Verified Terraria crafting trees covering bars, swords, iconic Tinkerer’s Workshop combinations, and boss summoners across 1.4.4.9 and 1.4.3. Toggle Calamity Mod v2.2.2 for modded recipes and diffs.',
  icon: 'star',
  accentColor: '#56b4f0',
  defaultVersion: '1.4.4.9',
  versions: [
    { id: '1.4.4.9', label: '1.4.4.9 (Labor of Love)', note: 'Updated True Night’s Edge, True Excalibur & Terra Blade recipes.' },
    { id: '1.4.3', label: '1.4.3 (Legacy)', note: 'Pre-1.4.4 Broken Hero Sword recipes for True Night’s Edge & True Excalibur.' },
  ],
  featuredItemId: 'ter:zenith',
  sourceLabel: 'Official Terraria Wiki (wiki.gg)',
  sourceHomeUrl: 'https://terraria.wiki.gg/',
  verifiedAt: VERIFIED_AT,
  items,
  recipes,
  starterProjects,
};
