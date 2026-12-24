/**
 * Sons of the Forest Official Crafting Database (v1.0)
 * Primary reference: https://sonsoftheforest.wiki.gg/
 */

const GAME_ID = 'sons-of-the-forest';
const GAME_NAME = 'Sons of the Forest';
const VERIFIED_AT = '2026-12-23';
const WIKI = (slug) => `https://sonsoftheforest.wiki.gg/wiki/${slug}`;

const mkItem = (id, name, category, opts = {}) => ({
  id: `sotf:${id}`,
  gameId: GAME_ID,
  modId: null,
  name,
  category,
  rarity: opts.rarity || 'common',
  unit: opts.unit || 'pcs',
  owned: opts.owned ?? 0,
  icon: opts.icon || 'box',
  description: opts.description || '',
});

const mkRec = (id, outId, outputQty, station, category, ingredients, sourceSlug, opts = {}) => ({
  id: `sotf:rec_${id}`,
  gameId: GAME_ID,
  gameName: GAME_NAME,
  modId: null,
  modName: null,
  itemId: `sotf:${outId}`,
  itemName: opts.itemName || outId,
  name: opts.name || opts.itemName || outId,
  outputItemId: `sotf:${outId}`,
  outputQty,
  station,
  category,
  gameVersion: '1.0',
  sourceUrl: WIKI(sourceSlug),
  verifiedAt: VERIFIED_AT,
  verified: true,
  craftTimeSec: 0,
  ingredients: ingredients.map(([itemId, qty]) => ({ itemId: `sotf:${itemId}`, qty })),
  byproducts: [],
  steps: opts.steps || [],
  notes: opts.notes || '',
  progressionStage: opts.progressionStage || null,
});

const items = [
  // Raw & scavenged items
  mkItem('stick', 'Stick', 'Material', { owned: 20, icon: 'leaf' }),
  mkItem('log', 'Log', 'Building', { owned: 16, icon: 'box' }),
  mkItem('half_log', 'Half Log', 'Building', { owned: 0, icon: 'box' }),
  mkItem('quarter_log', 'Quarter Log', 'Building', { owned: 0, icon: 'box' }),
  mkItem('three_quarter_log', 'Three-Quarter Log', 'Building', { owned: 0, icon: 'box' }),
  mkItem('plank', 'Plank', 'Building', { owned: 12, icon: 'box' }),
  mkItem('rock', 'Rock', 'Material', { owned: 8, icon: 'ore' }),
  mkItem('small_rock', 'Small Rock', 'Material', { owned: 12, icon: 'ore' }),
  mkItem('leaf', 'Leaf', 'Material', { owned: 30, icon: 'leaf' }),
  mkItem('cloth', 'Cloth', 'Material', { owned: 10, icon: 'box' }),
  mkItem('rope', 'Rope', 'Material', { owned: 6, icon: 'leaf' }),
  mkItem('duct_tape', 'Duct Tape', 'Material', { owned: 6, icon: 'cog' }),
  mkItem('utility_knife', 'Utility Knife', 'Tool', { owned: 1, icon: 'hammer' }),
  mkItem('feather', 'Feather', 'Material', { owned: 10, icon: 'leaf' }),
  mkItem('bone', 'Bone', 'Material', { owned: 12, icon: 'box' }),
  mkItem('skull', 'Skull', 'Material', { owned: 2, icon: 'shield' }),
  mkItem('animal_hide', 'Animal Hide', 'Hide', { owned: 4, icon: 'box' }),
  mkItem('turtle_shell', 'Turtle Shell', 'Material', { rarity: 'uncommon', owned: 1, icon: 'shield' }),
  mkItem('vodka_bottle', 'Vodka Bottle', 'Material', { owned: 3, icon: 'flask' }),
  mkItem('wire', 'Wire', 'Electronics', { owned: 4, icon: 'zap' }),
  mkItem('circuit_board', 'Circuit Board', 'Electronics', { rarity: 'uncommon', owned: 2, icon: 'zap' }),
  mkItem('batteries', 'Batteries', 'Electronics', { owned: 4, icon: 'zap' }),
  mkItem('watch', 'Wrist Watch', 'Electronics', { owned: 1, icon: 'cog' }),
  mkItem('coins', 'Coins', 'Material', { owned: 10, icon: 'spark' }),
  mkItem('c4_brick', 'C4 Brick', 'Explosive', { rarity: 'rare', owned: 2, icon: 'flame' }),
  mkItem('printer_resin', 'Printer Resin', '3D Material', { rarity: 'uncommon', unit: 'ml', owned: 500, icon: 'flask' }),
  mkItem('aloe_vera', 'Aloe Vera', 'Herb', { owned: 3, icon: 'leaf' }),
  mkItem('yarrow', 'Yarrow', 'Herb', { owned: 3, icon: 'leaf' }),
  mkItem('horsetail', 'Horsetail', 'Herb', { owned: 2, icon: 'leaf' }),
  mkItem('fireweed', 'Fireweed', 'Herb', { owned: 2, icon: 'leaf' }),
  mkItem('chicory', 'Chicory', 'Herb', { owned: 3, icon: 'leaf' }),
  mkItem('arrowleaf', 'Arrowleaf', 'Herb', { owned: 2, icon: 'leaf' }),
  mkItem('devils_club', "Devil's Club", 'Herb', { owned: 2, icon: 'leaf' }),
  mkItem('snowberries', 'Snowberries', 'Herb', { owned: 4, icon: 'flask' }),
  mkItem('fly_amanita', 'Fly Amanita', 'Herb', { owned: 2, icon: 'flask' }),

  // 3D printed items
  mkItem('printed_arrow', '3D Printed Arrow', 'Ammo', { owned: 0, icon: 'star' }),
  mkItem('tech_mesh', 'Tech Mesh', 'Component', { rarity: 'rare', owned: 0, icon: 'zap' }),
  mkItem('flask', 'Flask', 'Utility', { owned: 0, icon: 'flask' }),
  mkItem('grappling_hook', 'Grappling Hook', 'Utility', { rarity: 'uncommon', owned: 0, icon: 'cog' }),
  mkItem('red_mask', 'Red Mask', 'Utility', { rarity: 'uncommon', owned: 0, icon: 'shield' }),
  mkItem('sled', 'Sled', 'Utility', { rarity: 'uncommon', owned: 0, icon: 'box' }),

  // Crafted weapons, armor, consumables, utilities
  mkItem('crafted_spear', 'Crafted Spear', 'Weapons', { owned: 0, icon: 'star' }),
  mkItem('crafted_bow', 'Crafted Bow', 'Weapons', { owned: 0, icon: 'star' }),
  mkItem('crafted_club', 'Crafted Club', 'Weapons', { owned: 0, icon: 'hammer' }),
  mkItem('torch', 'Torch', 'Utilities', { owned: 0, icon: 'flame' }),
  mkItem('molotov', 'Molotov', 'Weapons', { owned: 0, icon: 'flame' }),
  mkItem('time_bomb', 'Time Bomb', 'Weapons', { rarity: 'rare', owned: 0, icon: 'zap' }),
  mkItem('stone_arrow', 'Stone Arrow', 'Ammo', { owned: 0, icon: 'star' }),
  mkItem('fire_arrow', 'Fire Arrow', 'Ammo', { rarity: 'uncommon', owned: 0, icon: 'flame' }),
  mkItem('shock_arrow', 'Shock Arrow', 'Ammo', { rarity: 'rare', owned: 0, icon: 'zap' }),
  mkItem('poison_arrow', 'Poison Arrow', 'Ammo', { rarity: 'uncommon', owned: 0, icon: 'flask' }),
  mkItem('explosive_arrow', 'Explosive Arrow', 'Ammo', { rarity: 'epic', owned: 0, icon: 'flame' }),
  mkItem('leaf_armor', 'Leaf Armor', 'Armor', { owned: 0, icon: 'leaf' }),
  mkItem('hide_armor', 'Hide Armor', 'Armor', { owned: 0, icon: 'shield' }),
  mkItem('bone_armor', 'Bone Armor', 'Armor', { rarity: 'uncommon', owned: 0, icon: 'shield' }),
  mkItem('tech_armor', 'Tech Armor', 'Armor', { rarity: 'epic', owned: 0, icon: 'zap' }),
  mkItem('repair_tool', 'Repair Tool', 'Utilities', { owned: 0, icon: 'hammer' }),
  mkItem('zipline_rope', 'Zipline Rope', 'Utilities', { rarity: 'uncommon', owned: 0, icon: 'cog' }),
  mkItem('health_mix', 'Health Mix', 'Consumables', { owned: 0, icon: 'flask' }),
  mkItem('health_mix_plus', 'Health Mix+', 'Consumables', { rarity: 'uncommon', owned: 0, icon: 'flask' }),
  mkItem('energy_mix', 'Energy Mix', 'Consumables', { owned: 0, icon: 'flask' }),
  mkItem('energy_mix_plus', 'Energy Mix+', 'Consumables', { rarity: 'uncommon', owned: 0, icon: 'flask' }),

  // Structures & Traps
  mkItem('stick_bed', 'Stick Bed', 'Structures', { owned: 0, icon: 'box' }),
  mkItem('drying_rack', 'Drying Rack', 'Structures', { owned: 0, icon: 'box' }),
  mkItem('small_log_cabin', 'Small Log Cabin', 'Structures', { rarity: 'uncommon', owned: 0, icon: 'box' }),
  mkItem('fly_swatter_trap', 'Fly Swatter Trap', 'Traps', { owned: 0, icon: 'alert' }),
  mkItem('bone_maker_trap', 'Bone Maker Trap', 'Traps', { rarity: 'uncommon', owned: 0, icon: 'flame' }),
  mkItem('spring_trap', 'Spring Trap', 'Traps', { rarity: 'uncommon', owned: 0, icon: 'cog' }),
  mkItem('fish_trap', 'Fish Trap', 'Traps', { owned: 0, icon: 'box' }),
];

const recipes = [
  // 3D Printer
  mkRec('printed_arrow', 'printed_arrow', 5, '3D Printer', '3D Printer', [['printer_resin', 50]], '3D_Printer', { itemName: '3D Printed Arrow', notes: 'Consumes 50 ml Printer Resin per batch of 5.' }),
  mkRec('tech_mesh', 'tech_mesh', 1, '3D Printer', '3D Printer', [['printer_resin', 250]], 'Tech_Mesh', { itemName: 'Tech Mesh', notes: 'Consumes 250 ml Printer Resin.' }),
  mkRec('flask', 'flask', 1, '3D Printer', '3D Printer', [['printer_resin', 100]], 'Flask', { itemName: 'Flask' }),
  mkRec('grappling_hook', 'grappling_hook', 1, '3D Printer', '3D Printer', [['printer_resin', 100]], 'Grappling_Hook', { itemName: 'Grappling Hook' }),
  mkRec('red_mask', 'red_mask', 1, '3D Printer', '3D Printer', [['printer_resin', 150]], 'Red_Mask', { itemName: 'Red Mask' }),
  mkRec('sled', 'sled', 1, '3D Printer', '3D Printer', [['printer_resin', 1000]], 'Sled', { itemName: 'Sled' }),

  // Weapons & Projectiles
  mkRec('crafted_spear', 'crafted_spear', 1, 'Inventory Craft', 'Weapons', [['stick', 2], ['duct_tape', 1], ['utility_knife', 1]], 'Crafted_Spear', { itemName: 'Crafted Spear' }),
  mkRec('crafted_bow', 'crafted_bow', 1, 'Inventory Craft', 'Weapons', [['stick', 2], ['rope', 1], ['duct_tape', 1]], 'Crafted_Bow', { itemName: 'Crafted Bow' }),
  mkRec('crafted_club', 'crafted_club', 1, 'Inventory Craft', 'Weapons', [['stick', 1], ['skull', 1], ['rope', 1]], 'Crafted_Club', { itemName: 'Crafted Club' }),
  mkRec('torch', 'torch', 1, 'Inventory Craft', 'Utilities', [['stick', 1], ['cloth', 1]], 'Torch', { itemName: 'Torch' }),
  mkRec('molotov', 'molotov', 1, 'Inventory Craft', 'Weapons', [['vodka_bottle', 1], ['cloth', 1]], 'Molotov', { itemName: 'Molotov' }),
  mkRec('time_bomb', 'time_bomb', 1, 'Inventory Craft', 'Weapons', [['c4_brick', 1], ['watch', 1], ['wire', 1], ['duct_tape', 1], ['coins', 5], ['circuit_board', 1]], 'Time_Bomb', { itemName: 'Time Bomb' }),
  mkRec('stone_arrow', 'stone_arrow', 4, 'Inventory Craft', 'Weapons', [['stick', 2], ['feather', 2], ['small_rock', 4]], 'Stone_Arrow', { itemName: 'Stone Arrow' }),
  mkRec('fire_arrow', 'fire_arrow', 4, 'Inventory Craft', 'Weapons', [['printed_arrow', 4], ['vodka_bottle', 1], ['cloth', 1]], 'Fire_Arrow', { itemName: 'Fire Arrow' }),
  mkRec('shock_arrow', 'shock_arrow', 4, 'Inventory Craft', 'Weapons', [['printed_arrow', 4], ['batteries', 2], ['wire', 1], ['circuit_board', 1]], 'Shock_Arrow', { itemName: 'Shock Arrow' }),
  mkRec('poison_arrow', 'poison_arrow', 4, 'Inventory Craft', 'Weapons', [['printed_arrow', 4], ['snowberries', 2], ['fly_amanita', 1]], 'Poison_Arrow', { itemName: 'Poison Arrow' }),
  mkRec('explosive_arrow', 'explosive_arrow', 4, 'Inventory Craft', 'Weapons', [['printed_arrow', 4], ['batteries', 2], ['wire', 1], ['circuit_board', 1], ['c4_brick', 1]], 'Explosive_Arrow', { itemName: 'Explosive Arrow' }),

  // Armor & Utilities
  mkRec('leaf_armor', 'leaf_armor', 1, 'Inventory Craft', 'Armor', [['leaf', 10], ['cloth', 1]], 'Leaf_Armor', { itemName: 'Leaf Armor' }),
  mkRec('hide_armor', 'hide_armor', 1, 'Inventory Craft', 'Armor', [['animal_hide', 2], ['cloth', 1]], 'Hide_Armor', { itemName: 'Hide Armor' }),
  mkRec('bone_armor', 'bone_armor', 1, 'Inventory Craft', 'Armor', [['bone', 4], ['duct_tape', 1], ['rope', 1]], 'Bone_Armor', { itemName: 'Bone Armor', notes: 'Per piece (full 10-piece set uses 40 Bones, 10 Duct Tape, 10 Rope).' }),
  mkRec('tech_armor', 'tech_armor', 1, 'Inventory Craft', 'Armor', [['tech_mesh', 1], ['wire', 1], ['circuit_board', 1], ['batteries', 1], ['duct_tape', 1]], 'Tech_Armor', { itemName: 'Tech Armor' }),
  mkRec('repair_tool', 'repair_tool', 1, 'Inventory Craft', 'Utilities', [['stick', 1], ['rope', 1], ['rock', 1]], 'Repair_Tool', { itemName: 'Repair Tool' }),
  mkRec('zipline_rope', 'zipline_rope', 1, 'Inventory Craft', 'Utilities', [['grappling_hook', 1], ['rope', 1]], 'Zipline_Rope', { itemName: 'Zipline Rope' }),

  // Consumables
  mkRec('health_mix', 'health_mix', 1, 'Inventory Craft', 'Consumables', [['aloe_vera', 1], ['yarrow', 1]], 'Health_Mix', { itemName: 'Health Mix' }),
  mkRec('health_mix_plus', 'health_mix_plus', 1, 'Inventory Craft', 'Consumables', [['aloe_vera', 1], ['horsetail', 1], ['fireweed', 1]], 'Health_Mix_%2B', { itemName: 'Health Mix+' }),
  mkRec('energy_mix', 'energy_mix', 1, 'Inventory Craft', 'Consumables', [['chicory', 1], ['arrowleaf', 1]], 'Energy_Mix', { itemName: 'Energy Mix' }),
  mkRec('energy_mix_plus', 'energy_mix_plus', 1, 'Inventory Craft', 'Consumables', [['chicory', 1], ['fireweed', 1], ['devils_club', 1]], 'Energy_Mix_%2B', { itemName: 'Energy Mix+' }),

  // Structures & Traps (Guidebook)
  mkRec('stick_bed', 'stick_bed', 1, 'Guidebook', 'Structures', [['stick', 16], ['duct_tape', 1]], 'Stick_Bed', { itemName: 'Stick Bed' }),
  mkRec('drying_rack', 'drying_rack', 1, 'Guidebook', 'Structures', [['stick', 13]], 'Drying_Rack', { itemName: 'Drying Rack' }),
  mkRec('small_log_cabin', 'small_log_cabin', 1, 'Guidebook', 'Structures', [['log', 46], ['quarter_log', 8], ['plank', 35], ['three_quarter_log', 3], ['half_log', 3]], 'Small_Log_Cabin', { itemName: 'Small Log Cabin' }),
  mkRec('fly_swatter_trap', 'fly_swatter_trap', 1, 'Guidebook', 'Traps', [['stick', 10], ['rock', 3], ['rope', 1]], 'Fly_Swatter_Trap', { itemName: 'Fly Swatter Trap' }),
  mkRec('bone_maker_trap', 'bone_maker_trap', 1, 'Guidebook', 'Traps', [['stick', 2], ['leaf', 3], ['rock', 3], ['vodka_bottle', 1], ['rope', 1]], 'Bone_Maker_Trap', { itemName: 'Bone Maker Trap' }),
  mkRec('spring_trap', 'spring_trap', 1, 'Guidebook', 'Traps', [['stick', 7], ['turtle_shell', 1], ['wire', 2]], 'Spring_Trap', { itemName: 'Spring Trap' }),
  mkRec('fish_trap', 'fish_trap', 1, 'Guidebook', 'Traps', [['stick', 25]], 'Fish_Trap', { itemName: 'Fish Trap' }),
];

const starterProjects = [
  {
    id: 'sotf:proj_tech_kit',
    name: 'Tech Armor & Bunker Kit',
    description: 'Print Tech Mesh and 3D arrows to assemble Tech Armor and Explosive Arrows.',
    priority: 'high',
    status: 'active',
    goals: [
      { itemId: 'sotf:tech_armor', targetQty: 1, completedQty: 0 },
      { itemId: 'sotf:explosive_arrow', targetQty: 4, completedQty: 0 },
    ],
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  {
    id: 'sotf:proj_camp',
    name: 'Camp Utilities & Traps',
    description: 'Set up a Stick Bed, Drying Rack, and perimeter Fly Swatter Trap.',
    priority: 'medium',
    status: 'active',
    goals: [
      { itemId: 'sotf:stick_bed', targetQty: 1, completedQty: 0 },
      { itemId: 'sotf:fly_swatter_trap', targetQty: 1, completedQty: 0 },
    ],
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
];

export const sonsOfTheForestDataset = {
  id: GAME_ID,
  name: GAME_NAME,
  shortName: 'Sons of the Forest',
  tagline: '3D Printer resin trees, Tech Armor, special arrows, traps & structures',
  description: 'Verified v1.0 Sons of the Forest recipes across inventory crafting, 3D Printer resin costs, consumables, explosive/shock arrows, and Guidebook structures.',
  icon: 'zap',
  accentColor: '#9d7be8',
  defaultVersion: '1.0',
  versions: [
    { id: '1.0', label: '1.0 (Full Release)', note: 'Official release recipes including 3D Printer resin and Guidebook blueprints.' },
  ],
  featuredItemId: 'sotf:tech_armor',
  sourceLabel: 'Sons of the Forest Wiki (wiki.gg)',
  sourceHomeUrl: 'https://sonsoftheforest.wiki.gg/',
  verifiedAt: VERIFIED_AT,
  items,
  recipes,
  starterProjects,
};
