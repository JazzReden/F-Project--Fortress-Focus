// Static game data: navigation, categories, building catalog and the castle layout.

/** Header navigation entries. `id` matches a key in the PAGES map in App.jsx. */
export const NAV_ITEMS = [
  { id: 'castle', label: 'Castle' },
  { id: 'timer', label: 'Study Timer' },
  { id: 'brewery', label: 'Brewery' },
  { id: 'defense', label: 'Defense' },
  { id: 'levels', label: 'Levels' },
];

/** Buildable categories: used by the build menu sections and the category dropdown. */
export const CATEGORIES = [
  {
    id: 'defense',
    label: 'Defense',
    description: 'Defense Buildings are your primary defense against looters while you are away.',
  },
  {
    id: 'resource',
    label: 'Resource',
    description: 'Resource Buildings gather the stone and wood your castle needs to grow.',
  },
  {
    id: 'special',
    label: 'Special',
    description: 'Special Buildings boost your studying and keep your fortress running.',
  },
];

/** Display order and labels for building costs (zero or missing costs are hidden). */
export const COST_LABELS = {
  coins: 'Coins',
  knowledge: 'Knowledge',
  stones: 'Stones',
  woods: 'Woods',
};

/** Buildable catalog. `locked` buildings only appear in the category view. */
export const BUILDINGS = [
  // ---- Defense ----
  { id: 'wizard-tower', category: 'defense', name: 'Wizard Tower', summary: 'Casts arcane bolts that hit several enemies at once.', stat: '16 dps', locked: false, cost: { coins: 140, knowledge: 30, stones: 100 } },
  { id: 'archer-tower', category: 'defense', name: 'Archer Tower', summary: 'Shoots single-target arrows with deadly accuracy.', stat: '32 dps', locked: false, cost: { coins: 100, knowledge: 20, stones: 80 } },
  { id: 'ballista', category: 'defense', name: 'Ballista', summary: 'Fires huge bolts that pierce armor. Slow to reload, heavy damage.', stat: '40 dps', locked: false, cost: { coins: 200, knowledge: 50, stones: 150 } },
  { id: 'crossbow-tower', category: 'defense', name: 'Crossbow Tower', summary: 'Rapid-fire bolts for close-range defense.', stat: 'Locked', locked: true, cost: { coins: 100, knowledge: 20, woods: 100, stones: 40 } },
  { id: 'tesla-tower', category: 'defense', name: 'Tesla Tower', summary: 'Chains lightning between nearby enemies.', stat: 'Locked', locked: true, cost: { coins: 100, knowledge: 60 } },

  // ---- Resource (only these two) ----
  { id: 'quarry', category: 'resource', name: 'Quarry', summary: 'Cuts raw stone from the hillside for your sturdier buildings.', stat: 'Produces stone', locked: false, cost: { coins: 100, knowledge: 20 } },
  { id: 'lumber-hut', category: 'resource', name: 'Lumber Hut', summary: "A small woodcutter's cabin that slowly gathers lumber for your castle.", stat: 'Produces wood', locked: false, cost: { coins: 60, knowledge: 10 } },

  // ---- Special (only these two) ----
  { id: 'brewery', category: 'special', name: 'Brewery', summary: 'Brews tonics that boost your focus sessions.', stat: 'Focus boost', locked: false, cost: { coins: 300, knowledge: 60 } },
  { id: 'study-hall', category: 'special', name: 'Study Hall', summary: 'A quiet hall that earns bonus knowledge from every study session.', stat: 'Knowledge bonus', locked: false, cost: { coins: 250, knowledge: 40 } },
];

/** Structural buildings that appear on the grid but are not in any build menu. */
export const CORE_BUILDINGS = [
  { id: 'keep', category: 'core', name: 'Keep', summary: 'The heart of your castle. Stores your resources.', stat: '', locked: false, cost: {} },
  { id: 'housing', category: 'core', name: 'Housing', summary: 'A place for your villagers to stay.', stat: '', locked: false, cost: {} },
];

const ALL_BUILDINGS = [...BUILDINGS, ...CORE_BUILDINGS];

/** Finds any building (buildable or core) by id. */
export function getBuilding(id) {
  return ALL_BUILDINGS.find((b) => b.id === id);
}

/** Returns the buildable buildings of one category, in catalog order. */
export function getBuildingsByCategory(categoryId) {
  return BUILDINGS.filter((b) => b.category === categoryId);
}

/** Placed buildings on the castle grid (5 columns x 3 rows, 1-based). */
export const CASTLE_SLOTS = [
  { id: 'slot-1', buildingId: 'wizard-tower', col: 1, row: 1 },
  { id: 'slot-2', buildingId: 'housing', col: 2, row: 1 },
  { id: 'slot-3', buildingId: 'keep', col: 3, row: 1, rowSpan: 2 },
  { id: 'slot-4', buildingId: 'housing', col: 4, row: 1 },
  { id: 'slot-5', buildingId: 'archer-tower', col: 5, row: 1 },
  { id: 'slot-6', buildingId: 'lumber-hut', col: 1, row: 2 },
  { id: 'slot-7', buildingId: 'brewery', col: 2, row: 2 },
  { id: 'slot-8', buildingId: 'study-hall', col: 4, row: 2 },
  { id: 'slot-9', buildingId: 'lumber-hut', col: 5, row: 2 },
  { id: 'slot-10', buildingId: 'ballista', col: 1, row: 3 },
  { id: 'slot-11', buildingId: 'quarry', col: 2, row: 3 },
  { id: 'slot-12', buildingId: 'quarry', col: 3, row: 3 },
];

export const INITIAL_KNOWLEDGE = 128;
