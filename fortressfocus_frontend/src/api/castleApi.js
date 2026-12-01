import { apiRequest, ApiError } from './client';

// Castle calls. With VITE_MOCK_AUTH=true they run against an in-memory castle that follows the
// same rules as the backend (CatalogSeeder + BuildRules), so the screen works without it.
// Real endpoints: GET /api/castle and POST /api/castle/build { slotId, code }.
const MOCK = import.meta.env?.VITE_MOCK_AUTH === 'true';

// Same 12-slot layout as the backend's CastleSlot enum.
const LAYOUT = [
  ['slot-1', 'defense', 1, 1, 1], ['slot-2', 'core', 2, 1, 1], ['slot-3', 'core', 3, 1, 2],
  ['slot-4', 'core', 4, 1, 1], ['slot-5', 'defense', 5, 1, 1], ['slot-6', 'resource', 1, 2, 1],
  ['slot-7', 'special', 2, 2, 1], ['slot-8', 'special', 4, 2, 1], ['slot-9', 'resource', 5, 2, 1],
  ['slot-10', 'defense', 1, 3, 1], ['slot-11', 'resource', 2, 3, 1], ['slot-12', 'resource', 3, 3, 1],
];

// [code, name, category, summary, cost {coins, knowledge, stones, woods}, max copies]
const c = (coins = 0, knowledge = 0, stones = 0, woods = 0) => ({ coins, knowledge, stones, woods });
const CATALOG = [
  ['housing', 'Housing', 'core', 'A place for your villagers to stay.', c(50, 0, 20, 40), 2],
  ['quarry', 'Quarry', 'resource', 'Cuts raw stone from the hillside for your sturdier buildings.', c(50, 5), 2],
  ['lumber-hut', 'Lumber Hut', 'resource', "A small woodcutter's cabin that slowly gathers lumber for your castle.", c(50, 5), 2],
  ['wizard-tower', 'Wizard Tower', 'defense', 'Casts arcane bolts that hit several enemies at once.', c(120, 20, 120, 40), 99],
  ['archer-tower', 'Archer Tower', 'defense', 'Shoots single-target arrows with deadly accuracy.', c(100, 10, 100, 50), 99],
  ['ballista', 'Ballista', 'defense', 'Fires huge bolts that pierce armor. Slow to reload, heavy damage.', c(200, 40, 100, 200), 99],
  ['crossbow-tower', 'Crossbow Tower', 'defense', 'Rapid-fire bolts for close-range defense.', c(160, 40, 80, 160), 99],
  ['tesla-tower', 'Tesla Tower', 'defense', 'Chains lightning between nearby enemies.', c(200, 50), 99],
  ['study-hall', 'Study Hall', 'special', 'A quiet hall where you review your knowledge and start studying.', c(), 1],
  ['brewery', 'Brewery', 'special', 'Brews tonics that boost your focus sessions.', c(), 1],
];
const SECOND_RESOURCE_COST = c(100, 10);

let mockCastle = null;

function placed(code, name, category, summary) {
  return { buildingId: code, code, name, category, summary, level: 1, hp: 100, maxHp: 100 };
}

/** Builds the demo castle: Keep in slot-3, one Housing in slot-2. */
function createMockCastle() {
  const start = {
    'slot-3': placed('keep', 'Keep', 'core', 'The heart of your castle. Stores your resources.'),
    'slot-2': placed('housing', 'Housing', 'core', CATALOG[0][3]),
  };
  return {
    castleLvl: 1, visualTier: 1, defenderPower: 100, healthPoints: 1000, maxHealthPoints: 1000,
    slots: LAYOUT.map(([id, category, col, row, rowSpan]) => ({ id, category, col, row, rowSpan, building: start[id] || null, canBuild: !start[id] })),
    materials: { coins: 500, diamonds: 50, stone: 200, wood: 200, knowledge: 20 },
  };
}

const countOf = (castle, code) => castle.slots.filter((s) => s.building?.code === code).length;

/** The mock backend's rule for why a building is blocked (null = buildable). */
function blockedReason(castle, code, max) {
  const built = countOf(castle, code);
  if (built >= max) return 'Already built.';
  if ((code === 'quarry' || code === 'lumber-hut') && built >= 1 && countOf(castle, 'housing') < 2) {
    return 'Build your second Housing first.';
  }
  return null;
}

/** Adds the options list (what can be built, next price, blocked reason) like the backend does. */
function withOptions(castle) {
  const options = CATALOG.map(([code, name, category, summary, cost, max]) => {
    const built = countOf(castle, code);
    const next = (code === 'quarry' || code === 'lumber-hut') && built >= 1 ? SECOND_RESOURCE_COST : cost;
    return { code, name, category, summary, cost: next, built, lockedReason: blockedReason(castle, code, max) };
  });
  return structuredClone({ ...castle, options });
}

/** Loads the signed-in player's castle, slots, build options and balances. */
export async function fetchCastle() {
  if (MOCK) {
    mockCastle = mockCastle || createMockCastle();
    return withOptions(mockCastle);
  }
  return apiRequest('/castle');
}

/** Builds `code` in `slotId`; returns the updated castle and balances. */
export async function buildBuilding(slotId, code) {
  if (MOCK) {
    mockCastle = mockCastle || createMockCastle();
    const slot = mockCastle.slots.find((s) => s.id === slotId);
    const option = withOptions(mockCastle).options.find((o) => o.code === code);
    if (!slot || !option || slot.category !== option.category) throw new ApiError(400, 'That cannot be built there.');
    if (slot.building) throw new ApiError(409, 'That slot is already built.');
    if (option.lockedReason) throw new ApiError(409, option.lockedReason);
    const m = mockCastle.materials;
    const k = option.cost;
    if (m.coins < k.coins || m.knowledge < k.knowledge || m.stone < k.stones || m.wood < k.woods) {
      throw new ApiError(409, `You do not have enough materials to build ${option.name}.`);
    }
    m.coins -= k.coins; m.knowledge -= k.knowledge; m.stone -= k.stones; m.wood -= k.woods;
    slot.building = placed(code, option.name, option.category, option.summary);
    slot.canBuild = false;
    return withOptions(mockCastle);
  }
  return apiRequest('/castle/build', { method: 'POST', body: { slotId, code } });
}

/** Swaps the buildings in two same-category slots, or moves one into an empty slot of that category. */
export async function rearrangeBuildings(fromSlotId, toSlotId) {
  if (MOCK) {
    mockCastle = mockCastle || createMockCastle();
    const from = mockCastle.slots.find((s) => s.id === fromSlotId);
    const to = mockCastle.slots.find((s) => s.id === toSlotId);
    if (!from || !to || from === to || from.category !== to.category) throw new ApiError(400, 'Buildings can only be rearranged within the same category.');
    if (from.category === 'core') throw new ApiError(409, 'The Keep and Housing cannot be moved.');
    if (!from.building) throw new ApiError(409, `There is no building in ${fromSlotId}`);
    [from.building, to.building] = [to.building, from.building];
    for (const slot of [from, to]) slot.canBuild = !slot.building;
    return withOptions(mockCastle);
  }
  return apiRequest('/castle/rearrange', { method: 'POST', body: { fromSlotId, toSlotId } });
}
