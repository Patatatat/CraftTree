/**
 * Original, non-copyrighted starter recipe packs for CraftTree.
 * Demonstrates multi-tier crafting chains (up to 5 tiers), batch yields,
 * shared intermediate sub-components, stations, and multi-goal projects.
 */

const now = () => new Date().toISOString();

function createAetherworksPreset() {
  const ts = now();
  const items = [
    // Raw Materials (Tier 0)
    { id: 'iron-ore', name: 'Iron Ore', category: 'Raw Ore', rarity: 'common', unit: 'pcs', owned: 38, icon: 'ore', description: 'Dense ferrous ore mined from highland seams.', updatedAt: ts },
    { id: 'copper-ore', name: 'Copper Ore', category: 'Raw Ore', rarity: 'common', unit: 'pcs', owned: 26, icon: 'ore', description: 'Conductive reddish ore prized for wiring and coils.', updatedAt: ts },
    { id: 'coal', name: 'Charcoal Fuel', category: 'Fuel', rarity: 'common', unit: 'pcs', owned: 30, icon: 'flame', description: 'High-heat forge fuel used across smelters and furnaces.', updatedAt: ts },
    { id: 'quartz-sand', name: 'Quartz Sand', category: 'Raw Mineral', rarity: 'common', unit: 'pcs', owned: 22, icon: 'crystal', description: 'Pure silica grains refined into optical lenses.', updatedAt: ts },
    { id: 'timber', name: 'Ironbark Timber', category: 'Wood', rarity: 'common', unit: 'pcs', owned: 28, icon: 'leaf', description: 'Resilient hardwood harvested from ridge forests.', updatedAt: ts },
    { id: 'aether-shard', name: 'Aether Shard', category: 'Arcane Raw', rarity: 'rare', unit: 'pcs', owned: 7, icon: 'spark', description: 'Crystallized energy fragment found near rift vents.', updatedAt: ts },
    { id: 'silver-ore', name: 'Silver Ore', category: 'Raw Ore', rarity: 'uncommon', unit: 'pcs', owned: 10, icon: 'ore', description: 'Bright noble metal used for precision contacts.', updatedAt: ts },
    { id: 'rubber-sap', name: 'Resin Sap', category: 'Organic', rarity: 'common', unit: 'pcs', owned: 14, icon: 'flask', description: 'Flexible amber sap refined into insulated seals.', updatedAt: ts },
    { id: 'star-dust', name: 'Lumen Dust', category: 'Arcane Raw', rarity: 'epic', unit: 'pcs', owned: 3, icon: 'spark', description: 'Radiant mineral powder harvested from nightfall meteors.', updatedAt: ts },

    // Tier 1 Refined
    { id: 'iron-ingot', name: 'Iron Ingot', category: 'Refined Metal', rarity: 'common', unit: 'pcs', owned: 12, icon: 'ingot', description: 'Standardized structural bar smelted from iron ore.', updatedAt: ts },
    { id: 'copper-ingot', name: 'Copper Ingot', category: 'Refined Metal', rarity: 'common', unit: 'pcs', owned: 10, icon: 'ingot', description: 'Refined copper bar ready for drawing into wire.', updatedAt: ts },
    { id: 'silver-ingot', name: 'Silver Ingot', category: 'Refined Metal', rarity: 'uncommon', unit: 'pcs', owned: 3, icon: 'ingot', description: 'High-purity conductive bar for resonators.', updatedAt: ts },
    { id: 'tempered-glass', name: 'Tempered Glass', category: 'Refined Mineral', rarity: 'common', unit: 'pcs', owned: 4, icon: 'crystal', description: 'Shatter-resistant silica pane.', updatedAt: ts },
    { id: 'hardwood-plank', name: 'Treated Plank', category: 'Refined Wood', rarity: 'common', unit: 'pcs', owned: 12, icon: 'box', description: 'Kiln-sealed plank for sturdy framing.', updatedAt: ts },
    { id: 'insulator-ring', name: 'Insulator Ring', category: 'Component', rarity: 'common', unit: 'pcs', owned: 6, icon: 'shield', description: 'Heat-tolerant seal preventing arcane discharge.', updatedAt: ts },

    // Tier 2 Components
    { id: 'steel-plate', name: 'Steel Plate', category: 'Alloy', rarity: 'uncommon', unit: 'pcs', owned: 4, icon: 'shield', description: 'Reinforced alloy plating forged with extra carbon.', updatedAt: ts },
    { id: 'copper-coil', name: 'Copper Coil', category: 'Component', rarity: 'common', unit: 'pcs', owned: 5, icon: 'zap', description: 'Tightly wound conductive coil (crafted in pairs).', updatedAt: ts },
    { id: 'gear-assembly', name: 'Gear Assembly', category: 'Component', rarity: 'common', unit: 'pcs', owned: 3, icon: 'cog', description: 'Precision-cut iron gear train for heavy machinery.', updatedAt: ts },
    { id: 'focus-lens', name: 'Focus Lens', category: 'Optical', rarity: 'uncommon', unit: 'pcs', owned: 1, icon: 'crystal', description: 'Curved silica lens polished with silver inlay.', updatedAt: ts },
    { id: 'aether-weave', name: 'Aether Weave', category: 'Arcane Part', rarity: 'rare', unit: 'pcs', owned: 1, icon: 'spark', description: 'Harmonic lattice woven from shards and resin.', updatedAt: ts },

    // Tier 3 Assemblies
    { id: 'power-relay', name: 'Power Relay', category: 'Module', rarity: 'uncommon', unit: 'pcs', owned: 1, icon: 'zap', description: 'Distributes high-current surges across forge rigs.', updatedAt: ts },
    { id: 'reinforced-frame', name: 'Reinforced Frame', category: 'Module', rarity: 'uncommon', unit: 'pcs', owned: 1, icon: 'box', description: 'Load-bearing chassis combining steel and ironbark.', updatedAt: ts },
    { id: 'arc-capacitor', name: 'Arc Capacitor', category: 'Module', rarity: 'rare', unit: 'pcs', owned: 0, icon: 'zap', description: 'Stabilizes volatile aether pulses inside containment.', updatedAt: ts },
    { id: 'chrono-prism', name: 'Chrono Prism', category: 'Arcane Part', rarity: 'epic', unit: 'pcs', owned: 0, icon: 'crystal', description: 'Splits lumen frequencies into steady harmonic beams.', updatedAt: ts },

    // Tier 4 & 5 Endgame Items
    { id: 'storm-turbine', name: 'Storm Turbine', category: 'Endgame', rarity: 'epic', unit: 'pcs', owned: 0, icon: 'cog', description: 'Self-sustaining rotor powering high-tier settlements.', updatedAt: ts },
    { id: 'skyforge-beacon', name: 'Skyforge Beacon', category: 'Artifact', rarity: 'legendary', unit: 'pcs', owned: 0, icon: 'star', description: 'Monumental spire core that anchors skyward workshops.', updatedAt: ts },
  ];

  const recipes = [
    // Tier 1
    {
      id: 'rec-iron-ingot',
      name: 'Smelt Iron Ingot',
      outputItemId: 'iron-ingot',
      outputQty: 2,
      station: 'Smelter',
      craftTimeSec: 12,
      category: 'Refining',
      ingredients: [
        { itemId: 'iron-ore', qty: 3 },
        { itemId: 'coal', qty: 1 },
      ],
      byproducts: [],
      steps: ['Load iron ore and charcoal into smelter hopper.', 'Hold peak draw until slag separates, pour 2 bars.'],
      notes: 'Yields 2 ingots per batch.',
      updatedAt: ts,
    },
    {
      id: 'rec-copper-ingot',
      name: 'Smelt Copper Ingot',
      outputItemId: 'copper-ingot',
      outputQty: 2,
      station: 'Smelter',
      craftTimeSec: 10,
      category: 'Refining',
      ingredients: [
        { itemId: 'copper-ore', qty: 2 },
        { itemId: 'coal', qty: 1 },
      ],
      byproducts: [],
      steps: ['Preheat crucible to medium glow.', 'Cast twin conductive copper ingots.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-silver-ingot',
      name: 'Refine Silver Ingot',
      outputItemId: 'silver-ingot',
      outputQty: 1,
      station: 'Arc Furnace',
      craftTimeSec: 18,
      category: 'Refining',
      ingredients: [
        { itemId: 'silver-ore', qty: 2 },
        { itemId: 'coal', qty: 1 },
      ],
      byproducts: [],
      steps: ['Skim impurities during slow arc melt.', 'Quench in neutral mineral bath.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-tempered-glass',
      name: 'Bake Tempered Glass',
      outputItemId: 'tempered-glass',
      outputQty: 2,
      station: 'Smelter',
      craftTimeSec: 14,
      category: 'Refining',
      ingredients: [
        { itemId: 'quartz-sand', qty: 3 },
        { itemId: 'coal', qty: 1 },
      ],
      byproducts: [],
      steps: ['Fuse pure quartz sand into clear sheet.', 'Anneal gradually to prevent micro-fractures.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-hardwood-plank',
      name: 'Mill Treated Plank',
      outputItemId: 'hardwood-plank',
      outputQty: 4,
      station: 'Workbench',
      craftTimeSec: 8,
      category: 'Carpentry',
      ingredients: [{ itemId: 'timber', qty: 2 }],
      byproducts: [],
      steps: ['Rip raw logs into straight planks.', 'Seal edges with wax oil.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-insulator-ring',
      name: 'Mold Insulator Ring',
      outputItemId: 'insulator-ring',
      outputQty: 3,
      station: 'Workbench',
      craftTimeSec: 10,
      category: 'Components',
      ingredients: [{ itemId: 'rubber-sap', qty: 2 }],
      byproducts: [],
      steps: ['Warm sap until pliable.', 'Press into ring mold and air-cure.'],
      notes: '',
      updatedAt: ts,
    },

    // Tier 2
    {
      id: 'rec-steel-plate',
      name: 'Forge Steel Plate',
      outputItemId: 'steel-plate',
      outputQty: 2,
      station: 'Arc Furnace',
      craftTimeSec: 20,
      category: 'Alloys',
      ingredients: [
        { itemId: 'iron-ingot', qty: 3 },
        { itemId: 'coal', qty: 2 },
      ],
      byproducts: [],
      steps: ['Infuse molten iron with carbon fuel.', 'Roll alloy flat into two thick armor plates.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-copper-coil',
      name: 'Wind Copper Coil',
      outputItemId: 'copper-coil',
      outputQty: 2,
      station: 'Workbench',
      craftTimeSec: 12,
      category: 'Components',
      ingredients: [
        { itemId: 'copper-ingot', qty: 2 },
        { itemId: 'insulator-ring', qty: 1 },
      ],
      byproducts: [],
      steps: ['Draw copper ingot into fine wire.', 'Wind evenly around insulator core.'],
      notes: 'Used in relays and arc capacitors.',
      updatedAt: ts,
    },
    {
      id: 'rec-gear-assembly',
      name: 'Cut Gear Assembly',
      outputItemId: 'gear-assembly',
      outputQty: 1,
      station: 'Workbench',
      craftTimeSec: 15,
      category: 'Components',
      ingredients: [
        { itemId: 'iron-ingot', qty: 2 },
        { itemId: 'copper-ingot', qty: 1 },
      ],
      byproducts: [],
      steps: ['Stamp interlocking teeth into iron disc.', 'Fit low-friction copper bushing.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-focus-lens',
      name: 'Grind Focus Lens',
      outputItemId: 'focus-lens',
      outputQty: 1,
      station: 'Crystal Loom',
      craftTimeSec: 24,
      category: 'Optics',
      ingredients: [
        { itemId: 'tempered-glass', qty: 2 },
        { itemId: 'silver-ingot', qty: 1 },
      ],
      byproducts: [],
      steps: ['Laminate twin glass panes into convex profile.', 'Etch silver rim to stabilize focal beam.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-aether-weave',
      name: 'Loom Aether Weave',
      outputItemId: 'aether-weave',
      outputQty: 1,
      station: 'Crystal Loom',
      craftTimeSec: 30,
      category: 'Arcane',
      ingredients: [
        { itemId: 'aether-shard', qty: 2 },
        { itemId: 'silver-ingot', qty: 1 },
        { itemId: 'insulator-ring', qty: 2 },
      ],
      byproducts: [],
      steps: ['Spin shard filaments across silver loom frame.', 'Lock weave between dual insulator rings.'],
      notes: '',
      updatedAt: ts,
    },

    // Tier 3
    {
      id: 'rec-power-relay',
      name: 'Assemble Power Relay',
      outputItemId: 'power-relay',
      outputQty: 1,
      station: 'Assembly Bay',
      craftTimeSec: 28,
      category: 'Modules',
      ingredients: [
        { itemId: 'copper-coil', qty: 3 },
        { itemId: 'steel-plate', qty: 1 },
        { itemId: 'insulator-ring', qty: 2 },
      ],
      byproducts: [],
      steps: ['Mount coils to insulated steel backplate.', 'Bridge terminal bus and test continuity.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-reinforced-frame',
      name: 'Build Reinforced Frame',
      outputItemId: 'reinforced-frame',
      outputQty: 1,
      station: 'Assembly Bay',
      craftTimeSec: 32,
      category: 'Modules',
      ingredients: [
        { itemId: 'steel-plate', qty: 3 },
        { itemId: 'hardwood-plank', qty: 4 },
        { itemId: 'gear-assembly', qty: 2 },
      ],
      byproducts: [],
      steps: ['Bolt cross-braced ironbark beams inside steel ribs.', 'Install torque gear mounts at corners.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-arc-capacitor',
      name: 'Wire Arc Capacitor',
      outputItemId: 'arc-capacitor',
      outputQty: 1,
      station: 'Assembly Bay',
      craftTimeSec: 38,
      category: 'Modules',
      ingredients: [
        { itemId: 'copper-coil', qty: 4 },
        { itemId: 'tempered-glass', qty: 2 },
        { itemId: 'aether-weave', qty: 1 },
      ],
      byproducts: [],
      steps: ['Enclose aether weave inside tempered glass cylinder.', 'Wrap copper induction coils and charge slowly.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-chrono-prism',
      name: 'Attune Chrono Prism',
      outputItemId: 'chrono-prism',
      outputQty: 1,
      station: 'Crystal Loom',
      craftTimeSec: 45,
      category: 'Arcane',
      ingredients: [
        { itemId: 'focus-lens', qty: 2 },
        { itemId: 'aether-shard', qty: 3 },
        { itemId: 'star-dust', qty: 2 },
      ],
      byproducts: [],
      steps: ['Align twin lenses on rotating loom gimbal.', 'Infuse lumen dust until phase locks steady.'],
      notes: '',
      updatedAt: ts,
    },

    // Tier 4 & 5
    {
      id: 'rec-storm-turbine',
      name: 'Construct Storm Turbine',
      outputItemId: 'storm-turbine',
      outputQty: 1,
      station: 'Assembly Bay',
      craftTimeSec: 60,
      category: 'Endgame',
      ingredients: [
        { itemId: 'reinforced-frame', qty: 2 },
        { itemId: 'power-relay', qty: 2 },
        { itemId: 'gear-assembly', qty: 3 },
      ],
      byproducts: [],
      steps: ['Join dual reinforced frames into rotor shroud.', 'Seat power relays around stator perimeter.', 'Balance main gear shaft and spin-test.'],
      notes: 'Powers mid-to-late game outpost automation.',
      updatedAt: ts,
    },
    {
      id: 'rec-skyforge-beacon',
      name: 'Erect Skyforge Beacon',
      outputItemId: 'skyforge-beacon',
      outputQty: 1,
      station: 'Assembly Bay',
      craftTimeSec: 120,
      category: 'Endgame',
      ingredients: [
        { itemId: 'storm-turbine', qty: 1 },
        { itemId: 'arc-capacitor', qty: 2 },
        { itemId: 'chrono-prism', qty: 1 },
        { itemId: 'aether-weave', qty: 2 },
      ],
      byproducts: [],
      steps: ['Anchor storm turbine at beacon base.', 'Install dual arc capacitors in opposite pylons.', 'Crown spire with chrono prism wrapped in aether weave.', 'Run full harmonic ignition check.'],
      notes: 'Showcase 5-tier dependency chain.',
      updatedAt: ts,
    },
  ];

  const projects = [
    {
      id: 'proj-skyforge-outpost',
      name: 'Skyforge Outpost Core',
      description: 'Complete the centerpiece Skyforge Beacon and spare relay network for the mountain citadel.',
      priority: 'high',
      status: 'active',
      goals: [
        { itemId: 'skyforge-beacon', targetQty: 1, completedQty: 0 },
        { itemId: 'power-relay', targetQty: 2, completedQty: 1 },
      ],
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'proj-workshop-upgrade',
      name: 'Workshop Reserve Stock',
      description: 'Stockpile structural frames and coils before expanding the crystal foundry.',
      priority: 'medium',
      status: 'active',
      goals: [
        { itemId: 'reinforced-frame', targetQty: 2, completedQty: 1 },
        { itemId: 'copper-coil', targetQty: 8, completedQty: 4 },
      ],
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  return {
    items,
    recipes,
    projects,
    settings: { theme: 'dark', presetName: 'Aetherworks & Ironhearth' },
  };
}

function createAlchemyPreset() {
  const ts = now();
  const items = [
    { id: 'moon-herb', name: 'Moon Herb', category: 'Herb', rarity: 'common', unit: 'sprigs', owned: 12, icon: 'leaf', description: 'Silver-leafed herb gathered at dusk.', updatedAt: ts },
    { id: 'spring-water', name: 'Spring Water', category: 'Liquid', rarity: 'common', unit: 'vials', owned: 15, icon: 'flask', description: 'Clear alpine water for tinctures.', updatedAt: ts },
    { id: 'ember-root', name: 'Ember Root', category: 'Herb', rarity: 'uncommon', unit: 'roots', owned: 5, icon: 'flame', description: 'Warm spiced root that stabilizes brews.', updatedAt: ts },
    { id: 'amber-honey', name: 'Amber Honey', category: 'Organic', rarity: 'common', unit: 'jars', owned: 8, icon: 'spark', description: 'Sweet natural binder and preservative.', updatedAt: ts },
    { id: 'glass-phial', name: 'Glass Phial', category: 'Vessel', rarity: 'common', unit: 'pcs', owned: 6, icon: 'crystal', description: 'Blown stopper bottle for potions.', updatedAt: ts },
    { id: 'dew-essence', name: 'Dew Essence', category: 'Extract', rarity: 'common', unit: 'drops', owned: 2, icon: 'flask', description: 'Distilled base extract from moon herbs.', updatedAt: ts },
    { id: 'ember-salve', name: 'Ember Salve', category: 'Extract', rarity: 'uncommon', unit: 'doses', owned: 1, icon: 'flame', description: 'Warming alchemical paste.', updatedAt: ts },
    { id: 'dawn-elixir', name: 'Dawn Elixir', category: 'Potion', rarity: 'rare', unit: 'bottles', owned: 0, icon: 'star', description: 'Restorative tonic prized by explorers.', updatedAt: ts },
    { id: 'phoenix-draught', name: 'Phoenix Draught', category: 'Elixir', rarity: 'epic', unit: 'bottles', owned: 0, icon: 'spark', description: 'Legendary warmth and stamina draught.', updatedAt: ts },
  ];

  const recipes = [
    {
      id: 'rec-dew-essence',
      name: 'Distill Dew Essence',
      outputItemId: 'dew-essence',
      outputQty: 2,
      station: 'Alembic',
      craftTimeSec: 15,
      category: 'Extracts',
      ingredients: [
        { itemId: 'moon-herb', qty: 3 },
        { itemId: 'spring-water', qty: 1 },
      ],
      byproducts: [],
      steps: ['Steep moon herbs gently in spring water.', 'Collect clear distillate vapor.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-ember-salve',
      name: 'Simmer Ember Salve',
      outputItemId: 'ember-salve',
      outputQty: 1,
      station: 'Cauldron',
      craftTimeSec: 18,
      category: 'Extracts',
      ingredients: [
        { itemId: 'ember-root', qty: 2 },
        { itemId: 'amber-honey', qty: 1 },
      ],
      byproducts: [],
      steps: ['Grate ember root into warmed honey.', 'Reduce until glossy amber texture forms.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-dawn-elixir',
      name: 'Brew Dawn Elixir',
      outputItemId: 'dawn-elixir',
      outputQty: 1,
      station: 'Cauldron',
      craftTimeSec: 25,
      category: 'Potions',
      ingredients: [
        { itemId: 'dew-essence', qty: 2 },
        { itemId: 'amber-honey', qty: 1 },
        { itemId: 'glass-phial', qty: 1 },
      ],
      byproducts: [],
      steps: ['Blend dew essence with honey base.', 'Seal warm tonic inside glass phial.'],
      notes: '',
      updatedAt: ts,
    },
    {
      id: 'rec-phoenix-draught',
      name: 'Craft Phoenix Draught',
      outputItemId: 'phoenix-draught',
      outputQty: 1,
      station: 'Alembic',
      craftTimeSec: 40,
      category: 'Elixirs',
      ingredients: [
        { itemId: 'dawn-elixir', qty: 2 },
        { itemId: 'ember-salve', qty: 2 },
        { itemId: 'glass-phial', qty: 1 },
      ],
      byproducts: [],
      steps: ['Layer dawn elixir above simmered ember salve.', 'Catalyze slowly until glowing crimson.', 'Bottle and wax-seal immediately.'],
      notes: '',
      updatedAt: ts,
    },
  ];

  const projects = [
    {
      id: 'proj-expedition-pack',
      name: 'Northern Expedition Pack',
      description: 'Prepare warming draughts and healing elixirs for the winter crossing.',
      priority: 'high',
      status: 'active',
      goals: [
        { itemId: 'phoenix-draught', targetQty: 1, completedQty: 0 },
        { itemId: 'dawn-elixir', targetQty: 2, completedQty: 0 },
      ],
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  return {
    items,
    recipes,
    projects,
    settings: { theme: 'dark', presetName: 'Timber & Alchemy' },
  };
}

export const PRESET_CATALOG = [
  {
    id: 'aetherworks',
    name: 'Aetherworks & Ironhearth',
    description: '26 items, 17 multi-step recipes up to 5 tiers deep, batch yields & 2 active projects.',
  },
  {
    id: 'alchemy',
    name: 'Timber & Alchemy',
    description: 'Compact 9-item fantasy alchemy chain ideal for quick exploration.',
  },
];

export function getPresetById(presetId) {
  if (presetId === 'alchemy') return createAlchemyPreset();
  return createAetherworksPreset();
}
