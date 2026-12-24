/**
 * Minecraft Official Crafting Database
 * Versions: 1.21 (Tricky Trials, default) & 1.19 (The Wild Update)
 * Primary reference: https://minecraft.wiki/
 */

const GAME_ID = 'minecraft';
const GAME_NAME = 'Minecraft';
const VERIFIED_AT = '2026-12-23';
const WIKI = (slug) => `https://minecraft.wiki/w/${slug}`;

const mkItem = (id, name, category, opts = {}) => ({
  id: `mc:${id}`,
  gameId: GAME_ID,
  modId: null,
  name,
  category,
  rarity: opts.rarity || 'common',
  unit: opts.unit || 'pcs',
  owned: opts.owned ?? 0,
  icon: opts.icon || 'box',
  description: opts.description || '',
  enchantingInfo: opts.enchantingInfo || null,
});

const mkRec = (id, outId, outputQty, station, category, ingredients, sourceSlug, opts = {}) => ({
  id: `mc:rec_${id}`,
  gameId: GAME_ID,
  gameName: GAME_NAME,
  modId: null,
  modName: null,
  itemId: `mc:${outId}`,
  itemName: opts.itemName || outId,
  name: opts.name || opts.itemName || outId,
  outputItemId: `mc:${outId}`,
  outputQty,
  station,
  category,
  gameVersion: opts.gameVersion || '1.21',
  sourceUrl: WIKI(sourceSlug),
  verifiedAt: VERIFIED_AT,
  verified: opts.verified ?? true,
  craftTimeSec: opts.craftTimeSec ?? (station === 'Furnace' ? 10 : station === 'Brewing Stand' ? 20 : 2),
  ingredients: ingredients.map(([itemId, qty]) => ({ itemId: `mc:${itemId}`, qty })),
  byproducts: [],
  steps: opts.steps || [],
  notes: opts.notes || '',
  progressionStage: opts.progressionStage || null,
  enchantingInfo: opts.enchantingInfo || null,
  onlyVersions: opts.onlyVersions || null,
  versions: opts.versions || null,
  isDuplication: Boolean(opts.isDuplication),
});

const items = [
  // Raw & gathered resources
  mkItem('oak_log', 'Oak Log', 'Raw Wood', { owned: 16, icon: 'leaf', description: 'Harvested from oak trees in forests and plains.' }),
  mkItem('cobblestone', 'Cobblestone', 'Raw Stone', { owned: 48, icon: 'ore', description: 'Mined from stone without Silk Touch.' }),
  mkItem('sand', 'Sand', 'Raw Mineral', { owned: 20, icon: 'ore', description: 'Found in deserts, beaches, and riverbeds.' }),
  mkItem('raw_iron', 'Raw Iron', 'Raw Ore', { owned: 18, icon: 'ore', description: 'Dropped when mining iron ore.' }),
  mkItem('raw_gold', 'Raw Gold', 'Raw Ore', { owned: 12, icon: 'ore', description: 'Dropped when mining gold ore.' }),
  mkItem('raw_copper', 'Raw Copper', 'Raw Ore', { owned: 16, icon: 'ore', description: 'Dropped when mining copper ore.' }),
  mkItem('diamond', 'Diamond', 'Gem', { rarity: 'rare', owned: 6, icon: 'crystal', description: 'Rare mineral found deep underground (Y -64 to 16).' }),
  mkItem('obsidian', 'Obsidian', 'Raw Stone', { rarity: 'uncommon', owned: 10, icon: 'ore', description: 'Formed when water flows onto lava source blocks.' }),
  mkItem('ancient_debris', 'Ancient Debris', 'Nether Ore', { rarity: 'epic', owned: 4, icon: 'ore', description: 'Rare blast-resistant ore found in the Nether.' }),
  mkItem('netherrack', 'Netherrack', 'Nether Block', { owned: 16, icon: 'ore', description: 'Abundant stone block of the Nether.' }),
  mkItem('nether_quartz', 'Nether Quartz', 'Nether Mineral', { owned: 12, icon: 'crystal', description: 'Mined from Nether Quartz Ore.' }),
  mkItem('redstone_dust', 'Redstone Dust', 'Redstone Raw', { owned: 24, icon: 'zap', description: 'Conductive dust dropped by Redstone Ore.' }),
  mkItem('sugar_cane', 'Sugar Cane', 'Plant', { owned: 12, icon: 'leaf', description: 'Grows alongside water on sand or dirt.' }),
  mkItem('sugar', 'Sugar', 'Brewing', { owned: 6, icon: 'spark', description: 'Refined from sugar cane; used in Swiftness potions.' }),
  mkItem('leather', 'Leather', 'Drop', { owned: 6, icon: 'box', description: 'Dropped by cows, horses, and llamas.' }),
  mkItem('string', 'String', 'Drop', { owned: 6, icon: 'leaf', description: 'Dropped by spiders or broken cobwebs.' }),
  mkItem('slimeball', 'Slimeball', 'Drop', { rarity: 'uncommon', owned: 4, icon: 'flask', description: 'Dropped by slimes in swamps and slime chunks.' }),
  mkItem('blaze_rod', 'Blaze Rod', 'Nether Drop', { rarity: 'uncommon', owned: 4, icon: 'flame', description: 'Dropped by Blazes in Nether Fortresses.' }),
  mkItem('ender_pearl', 'Ender Pearl', 'Drop', { rarity: 'uncommon', owned: 3, icon: 'crystal', description: 'Dropped by Endermen or via Piglin bartering.' }),
  mkItem('ghast_tear', 'Ghast Tear', 'Nether Drop', { rarity: 'rare', owned: 1, icon: 'flask', description: 'Dropped by Ghasts in the Nether.' }),
  mkItem('nether_star', 'Nether Star', 'Boss Drop', { rarity: 'legendary', owned: 1, icon: 'star', description: 'Dropped by the Wither boss.' }),
  mkItem('heart_of_the_sea', 'Heart of the Sea', 'Treasure', { rarity: 'rare', owned: 1, icon: 'crystal', description: 'Found in Buried Treasure chests.' }),
  mkItem('nautilus_shell', 'Nautilus Shell', 'Treasure', { rarity: 'uncommon', owned: 4, icon: 'shield', description: 'Dropped by Drowned or caught fishing.' }),
  mkItem('nether_wart', 'Nether Wart', 'Brewing', { rarity: 'uncommon', owned: 8, icon: 'leaf', description: 'Found in Nether Fortresses; base brewing reagent.' }),
  mkItem('melon_slice', 'Melon Slice', 'Crop', { owned: 4, icon: 'leaf', description: 'Harvested from melon blocks.' }),
  mkItem('gunpowder', 'Gunpowder', 'Drop', { owned: 6, icon: 'flame', description: 'Dropped by Creepers and Ghasts.' }),
  mkItem('water_bottle', 'Water Bottle', 'Brewing', { owned: 6, icon: 'flask', description: 'Glass bottle filled from a water source or cauldron.' }),
  mkItem('netherite_upgrade_template', 'Netherite Upgrade Template', 'Template', { rarity: 'epic', owned: 1, icon: 'shield', description: 'Found in Bastion Remnants; required for Netherite smithing in 1.20+.' }),
  mkItem('breeze_rod', 'Breeze Rod', 'Trial Drop', { rarity: 'rare', owned: 2, icon: 'zap', description: 'Dropped by the Breeze inside Trial Chambers (1.21+).' }),
  mkItem('heavy_core', 'Heavy Core', 'Trial Drop', { rarity: 'epic', owned: 0, icon: 'ore', description: 'Rare reward from Ominous Vaults in Trial Chambers (1.21+).' }),

  // Refined & intermediate items
  mkItem('oak_planks', 'Oak Planks', 'Refined Wood', { owned: 24, icon: 'box', description: 'Foundational wood building and crafting material.' }),
  mkItem('stick', 'Stick', 'Component', { owned: 12, icon: 'box', description: 'Tool handle and structural rod.' }),
  mkItem('stone', 'Stone', 'Smelted Block', { owned: 12, icon: 'ore', description: 'Smelted cobblestone used for repeaters and comparators.' }),
  mkItem('glass', 'Glass', 'Smelted Block', { owned: 10, icon: 'crystal', description: 'Transparent block smelted from sand.' }),
  mkItem('iron_ingot', 'Iron Ingot', 'Smelted Metal', { owned: 16, icon: 'ingot', description: 'Core metal ingot for tools, redstone, and anvils.' }),
  mkItem('gold_ingot', 'Gold Ingot', 'Smelted Metal', { owned: 8, icon: 'ingot', description: 'Smelted gold used for Netherite alloying and nuggets.' }),
  mkItem('copper_ingot', 'Copper Ingot', 'Smelted Metal', { owned: 8, icon: 'ingot', description: 'Smelted copper ingot.' }),
  mkItem('gold_nugget', 'Gold Nugget', 'Component', { owned: 8, icon: 'spark', description: 'One ninth of a gold ingot.' }),
  mkItem('iron_block', 'Block of Iron', 'Storage Block', { owned: 1, icon: 'box', description: 'Compact block of 9 iron ingots.' }),
  mkItem('netherite_scrap', 'Netherite Scrap', 'Smelted Alloy', { rarity: 'rare', owned: 2, icon: 'ingot', description: 'Refined from Ancient Debris in a furnace or blast furnace.' }),
  mkItem('netherite_ingot', 'Netherite Ingot', 'Alloy', { rarity: 'epic', owned: 0, icon: 'ingot', description: 'Top-tier alloy combining Netherite Scrap and Gold.' }),
  mkItem('paper', 'Paper', 'Component', { owned: 6, icon: 'box', description: 'Crafted from sugar cane.' }),
  mkItem('book', 'Book', 'Component', { owned: 2, icon: 'recipes', description: 'Used for Enchanting Tables and Bookshelves.' }),
  mkItem('bookshelf', 'Bookshelf', 'Utility', { owned: 0, icon: 'recipes', description: 'Up to 15 surrounding an Enchanting Table unlock level-30 enchants.' }),
  mkItem('blaze_powder', 'Blaze Powder', 'Brewing', { rarity: 'uncommon', owned: 2, icon: 'flame', description: 'Fuel for Brewing Stands and ingredient for Eyes of Ender.' }),
  mkItem('magma_cream', 'Magma Cream', 'Brewing', { rarity: 'uncommon', owned: 1, icon: 'flame', description: 'Used for Potions of Fire Resistance.' }),
  mkItem('glistering_melon_slice', 'Glistering Melon Slice', 'Brewing', { rarity: 'uncommon', owned: 0, icon: 'spark', description: 'Used for Potions of Healing.' }),
  mkItem('glass_bottle', 'Glass Bottle', 'Brewing', { owned: 3, icon: 'flask', description: 'Holds water and brewed potions.' }),
  mkItem('bow', 'Bow', 'Weapon', { owned: 0, icon: 'star', description: 'Ranged weapon; also used in Dispenser recipe.', enchantingInfo: 'Top enchants: Power V, Infinity / Mending, Flame, Punch II, Unbreaking III.' }),

  // Stations & utility
  mkItem('crafting_table', 'Crafting Table', 'Station', { owned: 1, icon: 'box', description: 'Unlocks the 3×3 crafting grid.' }),
  mkItem('chest', 'Chest', 'Storage', { owned: 2, icon: 'box', description: '27-slot storage container; used in Hoppers.' }),
  mkItem('furnace', 'Furnace', 'Station', { owned: 1, icon: 'flame', description: 'Smelts ores, sand, and cobblestone.' }),
  mkItem('smithing_table', 'Smithing Table', 'Station', { owned: 0, icon: 'shield', description: 'Used to upgrade Diamond gear to Netherite.' }),
  mkItem('enchanting_table', 'Enchanting Table', 'Station', { rarity: 'rare', owned: 0, icon: 'spark', description: 'Applies enchantments using XP levels and Lapis Lazuli.' }),
  mkItem('anvil', 'Anvil', 'Station', { owned: 0, icon: 'ingot', description: 'Combines enchanted books, repairs, and renames gear.' }),
  mkItem('brewing_stand', 'Brewing Stand', 'Station', { rarity: 'uncommon', owned: 0, icon: 'flask', description: 'Brews potions using Blaze Powder as fuel.' }),

  // Diamond & Netherite gear
  mkItem('diamond_pickaxe', 'Diamond Pickaxe', 'Tool', { rarity: 'rare', owned: 0, icon: 'cog', description: 'Mines Obsidian and Ancient Debris.', enchantingInfo: 'Top enchants: Efficiency V, Fortune III / Silk Touch, Unbreaking III, Mending.' }),
  mkItem('diamond_sword', 'Diamond Sword', 'Weapon', { rarity: 'rare', owned: 0, icon: 'star', description: 'High-damage melee weapon.', enchantingInfo: 'Top enchants: Sharpness V, Looting III, Sweeping Edge III, Fire Aspect II, Unbreaking III, Mending.' }),
  mkItem('diamond_chestplate', 'Diamond Chestplate', 'Armor', { rarity: 'rare', owned: 0, icon: 'shield', description: 'Provides 8 armor points.', enchantingInfo: 'Top enchants: Protection IV, Unbreaking III, Mending, Thorns III.' }),
  mkItem('netherite_pickaxe', 'Netherite Pickaxe', 'Tool', { rarity: 'epic', owned: 0, icon: 'cog', description: 'Fireproof endgame pickaxe with highest speed & durability.', enchantingInfo: 'Top enchants: Efficiency V, Fortune III / Silk Touch, Unbreaking III, Mending.' }),
  mkItem('netherite_sword', 'Netherite Sword', 'Weapon', { rarity: 'epic', owned: 0, icon: 'star', description: 'Fireproof endgame sword (+8 base damage).', enchantingInfo: 'Top enchants: Sharpness V, Looting III, Sweeping Edge III, Unbreaking III, Mending.' }),
  mkItem('netherite_chestplate', 'Netherite Chestplate', 'Armor', { rarity: 'epic', owned: 0, icon: 'shield', description: 'Fireproof chestplate with knockback resistance.', enchantingInfo: 'Top enchants: Protection IV, Unbreaking III, Mending.' }),
  mkItem('mace', 'Mace', 'Weapon', { rarity: 'epic', owned: 0, icon: 'star', description: '1.21 smash weapon whose damage scales with fall distance.', enchantingInfo: 'Exclusive enchants: Density V, Breach IV, Wind Burst III.' }),
  mkItem('wind_charge', 'Wind Charge', 'Projectile', { rarity: 'uncommon', owned: 0, icon: 'zap', description: '1.21 knockback & jump projectile crafted from Breeze Rods.' }),

  // Redstone & progression
  mkItem('redstone_torch', 'Redstone Torch', 'Redstone', { owned: 4, icon: 'flame', description: 'Emits a constant signal and inverts inputs.' }),
  mkItem('piston', 'Piston', 'Redstone', { owned: 0, icon: 'cog', description: 'Pushes up to 12 blocks when powered.' }),
  mkItem('sticky_piston', 'Sticky Piston', 'Redstone', { owned: 0, icon: 'cog', description: 'Pushes and pulls blocks when toggled.' }),
  mkItem('dropper', 'Dropper', 'Redstone', { owned: 0, icon: 'box', description: 'Ejects items forward when powered.' }),
  mkItem('dispenser', 'Dispenser', 'Redstone', { owned: 0, icon: 'box', description: 'Uses arrows, potions, water buckets, and more.' }),
  mkItem('observer', 'Observer', 'Redstone', { owned: 0, icon: 'crystal', description: 'Outputs a 1-tick pulse on block state changes.' }),
  mkItem('repeater', 'Redstone Repeater', 'Redstone', { owned: 0, icon: 'zap', description: 'Delays, boosts, and locks redstone signals.' }),
  mkItem('comparator', 'Redstone Comparator', 'Redstone', { owned: 0, icon: 'zap', description: 'Reads container fullness and compares signals.' }),
  mkItem('hopper', 'Hopper', 'Redstone', { owned: 0, icon: 'box', description: 'Transfers items automatically between containers.' }),
  mkItem('crafter', 'Crafter', 'Redstone', { rarity: 'uncommon', owned: 0, icon: 'cog', description: '1.21 automated redstone crafting block.' }),
  mkItem('eye_of_ender', 'Eye of Ender', 'Progression', { rarity: 'rare', owned: 0, icon: 'crystal', description: 'Locates Strongholds and activates End Portals.' }),
  mkItem('end_crystal', 'End Crystal', 'Progression', { rarity: 'epic', owned: 0, icon: 'crystal', description: 'Used to respawn the Ender Dragon.' }),
  mkItem('beacon', 'Beacon', 'Progression', { rarity: 'legendary', owned: 0, icon: 'star', description: 'Grants area status effects on mineral pyramids.' }),
  mkItem('conduit', 'Conduit', 'Progression', { rarity: 'epic', owned: 0, icon: 'crystal', description: 'Grants Conduit Power underwater inside a prismarine frame.' }),

  // Potions
  mkItem('awkward_potion', 'Awkward Potion', 'Potion', { owned: 0, icon: 'flask', description: 'Base potion required for effect brewing.' }),
  mkItem('potion_strength', 'Potion of Strength', 'Potion', { rarity: 'uncommon', owned: 0, icon: 'flask', description: '+3 melee attack damage for 3:00.' }),
  mkItem('potion_healing', 'Potion of Healing', 'Potion', { rarity: 'uncommon', owned: 0, icon: 'flask', description: 'Instantly restores 4 health (2 hearts).' }),
  mkItem('potion_fire_res', 'Potion of Fire Resistance', 'Potion', { rarity: 'uncommon', owned: 0, icon: 'flask', description: 'Fire & lava immunity for 3:00.' }),
  mkItem('potion_swiftness', 'Potion of Swiftness', 'Potion', { rarity: 'uncommon', owned: 0, icon: 'flask', description: '+20% movement speed for 3:00.' }),
  mkItem('splash_potion_healing', 'Splash Potion of Healing', 'Potion', { rarity: 'uncommon', owned: 0, icon: 'flask', description: 'Throwable healing potion.' }),
];

const recipes = [
  // Basic & Refining
  mkRec('oak_planks', 'oak_planks', 4, 'Crafting Table', 'Basic', [['oak_log', 1]], 'Planks', { itemName: 'Oak Planks', steps: ['Place 1 Oak Log in any crafting slot to yield 4 planks.'] }),
  mkRec('stick', 'stick', 4, 'Crafting Table', 'Basic', [['oak_planks', 2]], 'Stick', { itemName: 'Stick', steps: ['Stack 2 planks vertically.'] }),
  mkRec('crafting_table', 'crafting_table', 1, 'Inventory', 'Station', [['oak_planks', 4]], 'Crafting_Table', { itemName: 'Crafting Table' }),
  mkRec('chest', 'chest', 1, 'Crafting Table', 'Storage', [['oak_planks', 8]], 'Chest', { itemName: 'Chest' }),
  mkRec('furnace', 'furnace', 1, 'Crafting Table', 'Station', [['cobblestone', 8]], 'Furnace', { itemName: 'Furnace' }),
  mkRec('stone', 'stone', 1, 'Furnace', 'Smelting', [['cobblestone', 1]], 'Stone', { itemName: 'Stone' }),
  mkRec('glass', 'glass', 1, 'Furnace', 'Smelting', [['sand', 1]], 'Glass', { itemName: 'Glass' }),
  mkRec('iron_ingot', 'iron_ingot', 1, 'Furnace', 'Smelting', [['raw_iron', 1]], 'Iron_Ingot', { itemName: 'Iron Ingot' }),
  mkRec('gold_ingot', 'gold_ingot', 1, 'Furnace', 'Smelting', [['raw_gold', 1]], 'Gold_Ingot', { itemName: 'Gold Ingot' }),
  mkRec('copper_ingot', 'copper_ingot', 1, 'Furnace', 'Smelting', [['raw_copper', 1]], 'Copper_Ingot', { itemName: 'Copper Ingot' }),
  mkRec('gold_nugget', 'gold_nugget', 9, 'Crafting Table', 'Basic', [['gold_ingot', 1]], 'Gold_Nugget', { itemName: 'Gold Nugget' }),
  mkRec('iron_block', 'iron_block', 1, 'Crafting Table', 'Storage', [['iron_ingot', 9]], 'Block_of_Iron', { itemName: 'Block of Iron' }),
  mkRec('netherite_scrap', 'netherite_scrap', 1, 'Furnace', 'Smelting', [['ancient_debris', 1]], 'Netherite_Scrap', { itemName: 'Netherite Scrap', progressionStage: 'Nether' }),
  mkRec('netherite_ingot', 'netherite_ingot', 1, 'Crafting Table', 'Alloy', [['netherite_scrap', 4], ['gold_ingot', 4]], 'Netherite_Ingot', { itemName: 'Netherite Ingot', progressionStage: 'Nether' }),
  mkRec('paper', 'paper', 3, 'Crafting Table', 'Basic', [['sugar_cane', 3]], 'Paper', { itemName: 'Paper' }),
  mkRec('sugar', 'sugar', 1, 'Crafting Table', 'Brewing', [['sugar_cane', 1]], 'Sugar', { itemName: 'Sugar' }),
  mkRec('book', 'book', 1, 'Crafting Table', 'Utility', [['paper', 3], ['leather', 1]], 'Book', { itemName: 'Book' }),
  mkRec('bookshelf', 'bookshelf', 1, 'Crafting Table', 'Enchanting', [['oak_planks', 6], ['book', 3]], 'Bookshelf', { itemName: 'Bookshelf' }),
  mkRec('blaze_powder', 'blaze_powder', 2, 'Crafting Table', 'Brewing', [['blaze_rod', 1]], 'Blaze_Powder', { itemName: 'Blaze Powder', progressionStage: 'Nether' }),
  mkRec('magma_cream', 'magma_cream', 1, 'Crafting Table', 'Brewing', [['blaze_powder', 1], ['slimeball', 1]], 'Magma_Cream', { itemName: 'Magma Cream' }),
  mkRec('glistering_melon_slice', 'glistering_melon_slice', 1, 'Crafting Table', 'Brewing', [['melon_slice', 1], ['gold_nugget', 8]], 'Glistering_Melon_Slice', { itemName: 'Glistering Melon Slice' }),
  mkRec('glass_bottle', 'glass_bottle', 3, 'Crafting Table', 'Brewing', [['glass', 3]], 'Glass_Bottle', { itemName: 'Glass Bottle' }),
  mkRec('bow', 'bow', 1, 'Crafting Table', 'Weapon', [['stick', 3], ['string', 3]], 'Bow', { itemName: 'Bow', enchantingInfo: 'Power V, Infinity/Mending, Flame, Punch II.' }),

  // Stations
  mkRec('smithing_table', 'smithing_table', 1, 'Crafting Table', 'Station', [['oak_planks', 4], ['iron_ingot', 2]], 'Smithing_Table', { itemName: 'Smithing Table' }),
  mkRec('enchanting_table', 'enchanting_table', 1, 'Crafting Table', 'Enchanting', [['obsidian', 4], ['diamond', 2], ['book', 1]], 'Enchanting_Table', { itemName: 'Enchanting Table', notes: 'Surround with 15 Bookshelves for level 30 enchantments.' }),
  mkRec('anvil', 'anvil', 1, 'Crafting Table', 'Station', [['iron_block', 3], ['iron_ingot', 4]], 'Anvil', { itemName: 'Anvil' }),
  mkRec('brewing_stand', 'brewing_stand', 1, 'Crafting Table', 'Brewing', [['blaze_rod', 1], ['cobblestone', 3]], 'Brewing_Stand', { itemName: 'Brewing Stand', progressionStage: 'Nether' }),

  // Diamond Gear
  mkRec('diamond_pickaxe', 'diamond_pickaxe', 1, 'Crafting Table', 'Tools', [['diamond', 3], ['stick', 2]], 'Diamond_Pickaxe', { itemName: 'Diamond Pickaxe', enchantingInfo: 'Efficiency V, Fortune III/Silk Touch, Unbreaking III, Mending.' }),
  mkRec('diamond_sword', 'diamond_sword', 1, 'Crafting Table', 'Weapons', [['diamond', 2], ['stick', 1]], 'Diamond_Sword', { itemName: 'Diamond Sword', enchantingInfo: 'Sharpness V, Looting III, Sweeping Edge III, Unbreaking III, Mending.' }),
  mkRec('diamond_chestplate', 'diamond_chestplate', 1, 'Crafting Table', 'Armor', [['diamond', 8]], 'Diamond_Chestplate', { itemName: 'Diamond Chestplate', enchantingInfo: 'Protection IV, Unbreaking III, Mending.' }),

  // Version-aware Netherite Smithing (1.21 uses Upgrade Template; 1.19 did NOT)
  mkRec('netherite_pickaxe', 'netherite_pickaxe', 1, 'Smithing Table', 'Smithing', [['netherite_upgrade_template', 1], ['diamond_pickaxe', 1], ['netherite_ingot', 1]], 'Netherite_Pickaxe', {
    itemName: 'Netherite Pickaxe',
    progressionStage: 'Nether Endgame',
    enchantingInfo: 'Preserves all enchantments from the Diamond Pickaxe.',
    notes: 'In 1.20+, upgrading requires a Netherite Upgrade Smithing Template from a Bastion Remnant.',
    versions: {
      '1.21': {
        ingredients: [
          { itemId: 'mc:netherite_upgrade_template', qty: 1 },
          { itemId: 'mc:diamond_pickaxe', qty: 1 },
          { itemId: 'mc:netherite_ingot', qty: 1 },
        ],
      },
      '1.19': {
        ingredients: [
          { itemId: 'mc:diamond_pickaxe', qty: 1 },
          { itemId: 'mc:netherite_ingot', qty: 1 },
        ],
      },
    },
  }),
  mkRec('netherite_sword', 'netherite_sword', 1, 'Smithing Table', 'Smithing', [['netherite_upgrade_template', 1], ['diamond_sword', 1], ['netherite_ingot', 1]], 'Netherite_Sword', {
    itemName: 'Netherite Sword',
    progressionStage: 'Nether Endgame',
    enchantingInfo: 'Preserves all enchantments from the Diamond Sword.',
    versions: {
      '1.21': {
        ingredients: [
          { itemId: 'mc:netherite_upgrade_template', qty: 1 },
          { itemId: 'mc:diamond_sword', qty: 1 },
          { itemId: 'mc:netherite_ingot', qty: 1 },
        ],
      },
      '1.19': {
        ingredients: [
          { itemId: 'mc:diamond_sword', qty: 1 },
          { itemId: 'mc:netherite_ingot', qty: 1 },
        ],
      },
    },
  }),
  mkRec('netherite_chestplate', 'netherite_chestplate', 1, 'Smithing Table', 'Smithing', [['netherite_upgrade_template', 1], ['diamond_chestplate', 1], ['netherite_ingot', 1]], 'Netherite_Chestplate', {
    itemName: 'Netherite Chestplate',
    progressionStage: 'Nether Endgame',
    enchantingInfo: 'Preserves all enchantments from the Diamond Chestplate.',
    versions: {
      '1.21': {
        ingredients: [
          { itemId: 'mc:netherite_upgrade_template', qty: 1 },
          { itemId: 'mc:diamond_chestplate', qty: 1 },
          { itemId: 'mc:netherite_ingot', qty: 1 },
        ],
      },
      '1.19': {
        ingredients: [
          { itemId: 'mc:diamond_chestplate', qty: 1 },
          { itemId: 'mc:netherite_ingot', qty: 1 },
        ],
      },
    },
  }),

  // 1.21 Exclusive Recipes
  mkRec('netherite_template_dup', 'netherite_upgrade_template', 2, 'Crafting Table', 'Smithing', [['diamond', 7], ['netherrack', 1], ['netherite_upgrade_template', 1]], 'Netherite_Upgrade', {
    itemName: 'Duplicate Netherite Template',
    name: 'Duplicate Netherite Template',
    onlyVersions: ['1.21'],
    isDuplication: true,
    notes: 'Intentional duplication recipe: copies 1 existing template into 2 (costs 7 Diamonds + 1 Netherrack).',
  }),
  mkRec('mace', 'mace', 1, 'Crafting Table', 'Weapons', [['heavy_core', 1], ['breeze_rod', 1]], 'Mace', {
    itemName: 'Mace',
    onlyVersions: ['1.21'],
    progressionStage: 'Trial Chambers',
    enchantingInfo: 'Density V, Breach IV, Wind Burst III, Unbreaking III, Mending.',
  }),
  mkRec('wind_charge', 'wind_charge', 4, 'Crafting Table', 'Weapons', [['breeze_rod', 1]], 'Wind_Charge', {
    itemName: 'Wind Charge',
    onlyVersions: ['1.21'],
    progressionStage: 'Trial Chambers',
  }),
  mkRec('crafter', 'crafter', 1, 'Crafting Table', 'Redstone', [['iron_ingot', 5], ['redstone_dust', 2], ['crafting_table', 1], ['dropper', 1]], 'Crafter', {
    itemName: 'Crafter',
    onlyVersions: ['1.21'],
    notes: 'Automated redstone crafting block added in 1.21.',
  }),

  // Redstone & Progression
  mkRec('redstone_torch', 'redstone_torch', 1, 'Crafting Table', 'Redstone', [['stick', 1], ['redstone_dust', 1]], 'Redstone_Torch', { itemName: 'Redstone Torch' }),
  mkRec('piston', 'piston', 1, 'Crafting Table', 'Redstone', [['oak_planks', 3], ['cobblestone', 4], ['iron_ingot', 1], ['redstone_dust', 1]], 'Piston', { itemName: 'Piston' }),
  mkRec('sticky_piston', 'sticky_piston', 1, 'Crafting Table', 'Redstone', [['piston', 1], ['slimeball', 1]], 'Sticky_Piston', { itemName: 'Sticky Piston' }),
  mkRec('dropper', 'dropper', 1, 'Crafting Table', 'Redstone', [['cobblestone', 7], ['redstone_dust', 1]], 'Dropper', { itemName: 'Dropper' }),
  mkRec('dispenser', 'dispenser', 1, 'Crafting Table', 'Redstone', [['cobblestone', 7], ['bow', 1], ['redstone_dust', 1]], 'Dispenser', { itemName: 'Dispenser' }),
  mkRec('observer', 'observer', 1, 'Crafting Table', 'Redstone', [['cobblestone', 6], ['redstone_dust', 2], ['nether_quartz', 1]], 'Observer', { itemName: 'Observer' }),
  mkRec('repeater', 'repeater', 1, 'Crafting Table', 'Redstone', [['stone', 3], ['redstone_torch', 2], ['redstone_dust', 1]], 'Redstone_Repeater', { itemName: 'Redstone Repeater' }),
  mkRec('comparator', 'comparator', 1, 'Crafting Table', 'Redstone', [['stone', 3], ['redstone_torch', 3], ['nether_quartz', 1]], 'Redstone_Comparator', { itemName: 'Redstone Comparator' }),
  mkRec('hopper', 'hopper', 1, 'Crafting Table', 'Redstone', [['iron_ingot', 5], ['chest', 1]], 'Hopper', { itemName: 'Hopper' }),
  mkRec('eye_of_ender', 'eye_of_ender', 1, 'Crafting Table', 'Progression', [['ender_pearl', 1], ['blaze_powder', 1]], 'Eye_of_Ender', { itemName: 'Eye of Ender', progressionStage: 'End Access' }),
  mkRec('end_crystal', 'end_crystal', 1, 'Crafting Table', 'Progression', [['glass', 7], ['eye_of_ender', 1], ['ghast_tear', 1]], 'End_Crystal', { itemName: 'End Crystal', progressionStage: 'End' }),
  mkRec('beacon', 'beacon', 1, 'Crafting Table', 'Progression', [['glass', 5], ['obsidian', 3], ['nether_star', 1]], 'Beacon', { itemName: 'Beacon', progressionStage: 'Endgame' }),
  mkRec('conduit', 'conduit', 1, 'Crafting Table', 'Progression', [['nautilus_shell', 8], ['heart_of_the_sea', 1]], 'Conduit', { itemName: 'Conduit', progressionStage: 'Ocean' }),

  // Brewing
  mkRec('awkward_potion', 'awkward_potion', 1, 'Brewing Stand', 'Brewing', [['water_bottle', 1], ['nether_wart', 1]], 'Awkward_Potion', { itemName: 'Awkward Potion', notes: 'Requires Blaze Powder fuel in the Brewing Stand (1 powder = 20 brews).' }),
  mkRec('potion_strength', 'potion_strength', 1, 'Brewing Stand', 'Brewing', [['awkward_potion', 1], ['blaze_powder', 1]], 'Potion', { itemName: 'Potion of Strength' }),
  mkRec('potion_healing', 'potion_healing', 1, 'Brewing Stand', 'Brewing', [['awkward_potion', 1], ['glistering_melon_slice', 1]], 'Potion', { itemName: 'Potion of Healing' }),
  mkRec('potion_fire_res', 'potion_fire_res', 1, 'Brewing Stand', 'Brewing', [['awkward_potion', 1], ['magma_cream', 1]], 'Potion', { itemName: 'Potion of Fire Resistance' }),
  mkRec('potion_swiftness', 'potion_swiftness', 1, 'Brewing Stand', 'Brewing', [['awkward_potion', 1], ['sugar', 1]], 'Potion', { itemName: 'Potion of Swiftness' }),
  mkRec('splash_potion_healing', 'splash_potion_healing', 1, 'Brewing Stand', 'Brewing', [['potion_healing', 1], ['gunpowder', 1]], 'Splash_Potion', { itemName: 'Splash Potion of Healing' }),
];

const starterProjects = [
  {
    id: 'mc:proj_netherite_kit',
    name: 'Netherite Upgrade Kit',
    description: 'Forge a Netherite Pickaxe and prepare a Beacon + End Crystal for endgame survival.',
    priority: 'high',
    status: 'active',
    goals: [
      { itemId: 'mc:netherite_pickaxe', targetQty: 1, completedQty: 0 },
      { itemId: 'mc:beacon', targetQty: 1, completedQty: 0 },
    ],
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  {
    id: 'mc:proj_redstone_factory',
    name: 'Redstone Automation Starter',
    description: 'Build a Hopper, Observer, Repeater, and Comparator kit for automated farms.',
    priority: 'medium',
    status: 'active',
    goals: [
      { itemId: 'mc:hopper', targetQty: 2, completedQty: 0 },
      { itemId: 'mc:observer', targetQty: 1, completedQty: 0 },
      { itemId: 'mc:repeater', targetQty: 2, completedQty: 0 },
    ],
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
];

export const minecraftDataset = {
  id: GAME_ID,
  name: GAME_NAME,
  shortName: 'Minecraft',
  tagline: 'Crafting, smelting, smithing, brewing, redstone & enchanting info',
  description: 'Verified vanilla Minecraft recipes with version-aware Netherite smithing (1.21 Tricky Trials vs 1.19), brewing chains, redstone blocks, and 1.21 Trial Chambers gear.',
  icon: 'box',
  accentColor: '#3ecf9a',
  defaultVersion: '1.21',
  versions: [
    { id: '1.21', label: '1.21 (Tricky Trials)', note: 'Includes Mace, Crafter, Wind Charge & Netherite Upgrade Template smithing.' },
    { id: '1.19', label: '1.19 (The Wild Update)', note: 'Legacy Netherite smithing without Upgrade Templates.' },
  ],
  featuredItemId: 'mc:netherite_pickaxe',
  sourceLabel: 'Minecraft Wiki',
  sourceHomeUrl: 'https://minecraft.wiki/',
  verifiedAt: VERIFIED_AT,
  items,
  recipes,
  starterProjects,
};
