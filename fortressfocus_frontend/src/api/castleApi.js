import { apiRequest, ApiError } from './client';

// Castle calls. With VITE_MOCK_AUTH=true they run against an in-memory castle that follows the
// same rules as the backend (CatalogSeeder + BuildRules + CastleService), so the screen works
// without it. Real endpoints:
//   GET  /api/castle                              castle + pays out production
//   POST /api/castle/build      { slotId, code }
//   POST /api/castle/rearrange  { fromSlotId, toSlotId }
//   POST /api/castle/unequip    { slotId }
//   POST /api/castle/equip      { storedId, slotId? }   (no slotId = first empty slot of its category)
const MOCK = import.meta.env?.VITE_MOCK_AUTH === 'true';

const PER_MINUTE = 10; // output of one Quarry (stone) or Lumber Hut (wood)
const CAP_PER_BUILDING = 250; // storage per matching building

// Same 12-slot layout as the backend's CastleSlot enum.
const LAYOUT = [
  ['slot-1', 'defense', 1, 1, 1], ['slot-2', 'core', 2, 1, 1], ['slot-3', 'core', 3, 1, 2],
  ['slot-4', 'core', 4, 1, 1], ['slot-5', 'defense', 5, 1, 1], ['slot-6', 'resource', 1, 2, 1],
  ['slot-7', 'special', 2, 2, 1], ['slot-8', 'special', 4, 2, 1], ['slot-9', 'resource', 5, 2, 1],
  ['slot-10', 'defense', 1, 3, 1], ['slot-11', 'resource', 2, 3, 1], ['slot-12', 'resource', 3, 3, 1],
];

// [code, name, category, summary, cost {coins, knowledge, stones, woods}, max copies owned]
const c = (coins = 0, knowledge = 0, stones = 0, woods = 0) => ({ coins, knowledge, stones, woods });
const CATALOG = [
  ['housing', 'Housing', 'core', 'A place for your villagers to stay.', c(50, 0, 20, 40), 2],
  ['quarry', 'Quarry', 'resource', 'Cuts raw stone from the hillside for your sturdier buildings.', c(50, 5), 2],
  ['lumber-hut', 'Lumber Hut', 'resource', "A small woodcutter's cabin that slowly gathers lumber for your castle.", c(50, 5), 2],
  ['wizard-tower', 'Wizard Tower', 'defense', 'Casts arcane bolts that hit several enemies at once.', c(120, 20, 120, 40), 1],
  ['archer-tower', 'Archer Tower', 'defense', 'Shoots single-target arrows with deadly accuracy.', c(100, 10, 100, 50), 1],
  ['ballista', 'Ballista', 'defense', 'Fires huge bolts that pierce armor. Slow to reload, heavy damage.', c(200, 40, 100, 200), 1],
  ['crossbow-tower', 'Crossbow Tower', 'defense', 'Rapid-fire bolts for close-range defense.', c(160, 40, 80, 160), 1],
  ['tesla-tower', 'Tesla Tower', 'defense', 'Chains lightning between nearby enemies.', c(200, 50), 1],
  ['study-hall', 'Study Hall', 'special', 'A quiet hall where you review your knowledge and start studying.', c(), 1],
  ['brewery', 'Brewery', 'special', 'Brews tonics that boost your focus sessions.', c(), 1],
];
const SECOND_RESOURCE_COST = c(100, 10);
const PRODUCES = { quarry: 'stone', 'lumber-hut': 'wood' };

let mockCastle = null;

/** Mock building row; `lastProducedAt` is the production clock (ms). */
function makeBuilding(code, name, category, summary, extra = {}) {
  const produces = PRODUCES[code] || null;
  return {
    buildingId: `${code}-${Math.random().toString(36).slice(2, 8)}`, code, name, category, summary,
    level: 1, hp: 100, maxHp: 100, produces, perMinute: produces ? PER_MINUTE : 0,
    canUnequip: category === 'defense' || category === 'resource', lastProducedAt: Date.now(), ...extra,
  };
}

/** Builds the demo castle: Keep in slot-3, one Housing in slot-2. */
function createMockCastle() {
  const start = {
    'slot-3': makeBuilding('keep', 'Keep', 'core', 'The heart of your castle. Stores your resources.'),
    'slot-2': makeBuilding('housing', 'Housing', 'core', CATALOG[0][3]),
  };
  return {
    castleLvl: 1, visualTier: 1, defenderPower: 100, healthPoints: 1000, maxHealthPoints: 1000,
    slots: LAYOUT.map(([id, category, col, row, rowSpan]) => ({ id, category, col, row, rowSpan, building: start[id] || null, canBuild: !start[id] })),
    stored: [],
    materials: { coins: 500, diamonds: 50, stone: 200, wood: 200, knowledge: 20 },
  };
}

const placedOf = (castle, code) => castle.slots.filter((s) => s.building?.code === code).length;
const ownedOf = (castle, code) => placedOf(castle, code) + castle.stored.filter((b) => b.code === code).length;

/** The mock backend's rule for why a building is blocked (null = buildable). */
function blockedReason(castle, code, max) {
  const owned = ownedOf(castle, code);
  if (owned >= max) return 'Already built.';
  if ((code === 'quarry' || code === 'lumber-hut') && owned >= 1 && placedOf(castle, 'housing') < 2) {
    return 'Build your second Housing first.';
  }
  return null;
}

/** Pays out every whole minute each equipped Quarry / Lumber Hut has run, up to the storage cap. */
function settle(castle) {
  const now = Date.now();
  const earned = { stone: 0, wood: 0 };
  const count = { stone: 0, wood: 0 };
  for (const { building } of castle.slots) {
    if (!building?.produces) continue;
    count[building.produces] += 1;
    const minutes = Math.floor((now - building.lastProducedAt) / 60000);
    if (minutes > 0) {
      building.lastProducedAt += minutes * 60000;
      earned[building.produces] += minutes * PER_MINUTE;
    }
  }
  const m = castle.materials;
  const gainedStone = Math.min(earned.stone, Math.max(0, count.stone * CAP_PER_BUILDING - m.stone));
  const gainedWood = Math.min(earned.wood, Math.max(0, count.wood * CAP_PER_BUILDING - m.wood));
  m.stone += gainedStone;
  m.wood += gainedWood;
  return { gainedStone, gainedWood };
}

/** The response the real backend would send: castle + options + stored + production. */
function snapshot(castle, gained) {
  const options = CATALOG.map(([code, name, category, summary, cost, max]) => {
    const owned = ownedOf(castle, code);
    const next = (code === 'quarry' || code === 'lumber-hut') && owned >= 1 ? SECOND_RESOURCE_COST : cost;
    return { code, name, category, summary, cost: next, built: owned, lockedReason: blockedReason(castle, code, max) };
  });
  const now = Date.now();
  const producers = castle.slots.filter((s) => s.building?.produces).map((s) => s.building);
  const quarries = producers.filter((b) => b.produces === 'stone').length;
  const huts = producers.filter((b) => b.produces === 'wood').length;
  const left = producers.map((b) => Math.max(1, Math.min(60, 60 - Math.floor((now - b.lastProducedAt) / 1000))));
  const production = {
    stonePerMinute: quarries * PER_MINUTE, woodPerMinute: huts * PER_MINUTE,
    stoneCap: quarries * CAP_PER_BUILDING, woodCap: huts * CAP_PER_BUILDING,
    secondsToNext: left.length ? Math.min(...left) : -1, ...gained,
  };
  return structuredClone({ ...castle, options, production });
}

/** Runs a mock change: pay out production first, apply it, answer like the backend. */
function mockChange(apply) {
  mockCastle = mockCastle || createMockCastle();
  const gained = settle(mockCastle);
  apply(mockCastle);
  return snapshot(mockCastle, gained);
}

const slotOf = (castle, id) => castle.slots.find((s) => s.id === id);
const setEmpty = (slot) => { slot.canBuild = !slot.building; };

/** Loads the signed-in player's castle, slots, stored buildings, build options, production and balances. */
export async function fetchCastle() {
  if (MOCK) return mockChange(() => {});
  return apiRequest('/castle');
}

/** Builds `code` in `slotId`; returns the updated castle and balances. */
export async function buildBuilding(slotId, code) {
  if (MOCK) {
    return mockChange((castle) => {
      const slot = slotOf(castle, slotId);
      const option = snapshot(castle, {}).options.find((o) => o.code === code);
      if (!slot || !option || slot.category !== option.category) throw new ApiError(400, 'That cannot be built there.');
      if (slot.building) throw new ApiError(409, 'That slot is already built.');
      if (option.lockedReason) throw new ApiError(409, option.lockedReason);
      const m = castle.materials;
      const k = option.cost;
      if (m.coins < k.coins || m.knowledge < k.knowledge || m.stone < k.stones || m.wood < k.woods) {
        throw new ApiError(409, `You do not have enough materials to build ${option.name}.`);
      }
      m.coins -= k.coins; m.knowledge -= k.knowledge; m.stone -= k.stones; m.wood -= k.woods;
      slot.building = makeBuilding(code, option.name, option.category, option.summary);
      setEmpty(slot);
    });
  }
  return apiRequest('/castle/build', { method: 'POST', body: { slotId, code } });
}

/** Swaps the buildings in two same-category slots, or moves one into an empty slot of that category. */
export async function rearrangeBuildings(fromSlotId, toSlotId) {
  if (MOCK) {
    return mockChange((castle) => {
      const from = slotOf(castle, fromSlotId);
      const to = slotOf(castle, toSlotId);
      if (!from || !to || from === to || from.category !== to.category) throw new ApiError(400, 'Buildings can only be rearranged within the same category.');
      if (from.category === 'core') throw new ApiError(409, 'The Keep and Housing cannot be moved.');
      if (!from.building) throw new ApiError(409, `There is no building in ${fromSlotId}`);
      [from.building, to.building] = [to.building, from.building];
      setEmpty(from); setEmpty(to);
    });
  }
  return apiRequest('/castle/rearrange', { method: 'POST', body: { fromSlotId, toSlotId } });
}

/** Takes a defense or resource building off the grid into storage. */
export async function unequipBuilding(slotId) {
  if (MOCK) {
    return mockChange((castle) => {
      const slot = slotOf(castle, slotId);
      if (!slot?.building) throw new ApiError(409, `There is no building in ${slotId}`);
      if (!slot.building.canUnequip) throw new ApiError(409, `${slot.building.name} cannot be unequipped`);
      const { buildingId: _id, lastProducedAt: _t, canUnequip: _c, ...rest } = slot.building;
      castle.stored.push({ ...rest, storedId: Math.floor(Math.random() * 1e9) });
      slot.building = null;
      setEmpty(slot);
    });
  }
  return apiRequest('/castle/unequip', { method: 'POST', body: { slotId } });
}

/** Places a stored building: into the first empty slot of its category, or swapped with the building in `slotId`. */
export async function equipBuilding(storedId, slotId) {
  if (MOCK) {
    return mockChange((castle) => {
      const stored = castle.stored.find((s) => s.storedId === storedId);
      if (!stored) throw new ApiError(409, 'That unequipped building was not found');
      const target = slotId
        ? slotOf(castle, slotId)
        : castle.slots.find((s) => s.category === stored.category && !s.building);
      if (!target) throw new ApiError(409, `No empty ${stored.category} slot. Choose a building to swap with.`);
      if (target.category !== stored.category) throw new ApiError(400, `${stored.name} cannot go in a ${target.category} slot`);
      const { storedId: _s, ...content } = stored;
      const placed = makeBuilding(stored.code, stored.name, stored.category, stored.summary, { level: stored.level, hp: stored.hp, maxHp: stored.maxHp });
      void content;
      castle.stored = castle.stored.filter((s) => s !== stored);
      if (target.building) {
        const { buildingId: _id, lastProducedAt: _t, canUnequip: _c, ...old } = target.building;
        castle.stored.push({ ...old, storedId: Math.floor(Math.random() * 1e9) });
      }
      target.building = placed;
      setEmpty(target);
    });
  }
  return apiRequest('/castle/equip', { method: 'POST', body: { storedId, slotId: slotId || null } });
}
