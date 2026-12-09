import { apiRequest, ApiError } from './client';

// Castle calls. With VITE_MOCK_AUTH=true they run against an in-memory castle that follows the
// same rules as the backend (CatalogSeeder + BuildRules + CastleService), so the screen works
// without it. Real endpoints:
//   GET  /api/castle                              castle + pays out production
//   POST /api/castle/build      { slotId, code }
//   POST /api/castle/rearrange  { fromSlotId, toSlotId }
//   POST /api/castle/unequip    { slotId }
//   POST /api/castle/equip      { storedId, slotId? }   (no slotId = first empty slot of its category)
//   POST /api/castle/upgrade    { slotId }
const MOCK = import.meta.env?.VITE_MOCK_AUTH === 'true';

// Level rules (same as the backend's Building / BuildingDefinition):
//   resource: max level 3, output 10 -> 15 -> 20 per minute, storage 250 -> 375 -> 500
//   defense:  max level 20, damage grows by a fifth of the base per level, HP +10*level+90 per level
//   core and special buildings stay at level 1
const MAX_LEVEL = { defense: 20, resource: 10 };
const maxLevelOf = (category) => MAX_LEVEL[category] || 1;
const prodAt = (category, level) => (category === 'resource' ? 10 + 5 * (level - 1) : 0);
const storageAt = (category, level) => (category === 'resource' ? 250 + 125 * (level - 1) : 0);
const hpGainAt = (level) => 10 * level + 90;
const round5 = (value) => Math.round(value / 5) * 5;

// Same 12-slot layout as the backend's CastleSlot enum.
const LAYOUT = [
  ['slot-1', 'defense', 1, 1, 1], ['slot-2', 'core', 2, 1, 1], ['slot-3', 'core', 3, 1, 2],
  ['slot-4', 'core', 4, 1, 1], ['slot-5', 'defense', 5, 1, 1], ['slot-6', 'resource', 1, 2, 1],
  ['slot-7', 'special', 2, 2, 1], ['slot-8', 'special', 4, 2, 1], ['slot-9', 'resource', 5, 2, 1],
  ['slot-10', 'defense', 1, 3, 1], ['slot-11', 'resource', 2, 3, 1], ['slot-12', 'resource', 3, 3, 1],
];

// [code, name, category, summary, cost {coins, knowledge, stones, woods}, max copies owned, base damage (dps)]
const c = (coins = 0, knowledge = 0, stones = 0, woods = 0) => ({ coins, knowledge, stones, woods });
const CATALOG = [
  ['housing', 'Housing', 'core', 'A place for your villagers to stay.', c(50, 0, 20, 40), 2],
  ['quarry', 'Quarry', 'resource', 'Cuts raw stone from the hillside for your sturdier buildings.', c(50, 5), 2],
  ['lumber-hut', 'Lumber Hut', 'resource', "A small woodcutter's cabin that slowly gathers lumber for your castle.", c(50, 5), 2],
  ['wizard-tower', 'Wizard Tower', 'defense', 'Casts arcane bolts that hit several enemies at once.', c(120, 20, 120, 40), 1, 20],
  ['archer-tower', 'Archer Tower', 'defense', 'Shoots single-target arrows with deadly accuracy.', c(100, 10, 100, 50), 1, 10],
  ['ballista', 'Ballista', 'defense', 'Fires huge bolts that pierce armor. Slow to reload, heavy damage.', c(200, 40, 100, 200), 1, 30],
  ['crossbow-tower', 'Crossbow Tower', 'defense', 'Rapid-fire bolts for close-range defense.', c(160, 40, 80, 160), 1, 15],
  ['tesla-tower', 'Tesla Tower', 'defense', 'Chains lightning between nearby enemies.', c(200, 50), 1, 25],
  ['study-hall', 'Study Hall', 'special', 'A quiet hall where you review your knowledge and start studying.', c(), 1],
  ['brewery', 'Brewery', 'special', 'Brews tonics that boost your focus sessions.', c(), 1],
];
const SECOND_RESOURCE_COST = c(100, 10);
const PRODUCES = { quarry: 'stone', 'lumber-hut': 'wood' };

let mockCastle = null;

/** The mock castle's balances, shared with other mock modules (raidApi.js) so Knowledge and Coins stay synced. */
export function getMockMaterials() {
  mockCastle = mockCastle || createMockCastle();
  return mockCastle.materials;
}

/** The mock castle's active defense structures (or weak lone Wizard fallback), matching RaidService. */
export function getMockDefense() {
  mockCastle = mockCastle || createMockCastle();
  const structures = mockCastle.slots
    .filter((s) => s.category === 'defense' && s.building)
    .map((s) => {
      const b = s.building;
      return {
        slotId: s.id,
        code: b.code,
        name: b.name,
        level: b.level,
        dps: damageAt(b.code, b.level),
        hp: b.hp,
        maxHp: b.maxHp,
      };
    });
  const usingFallbackWizard = structures.length === 0;
  const fallbackWizardDps = 5;
  const totalDps = usingFallbackWizard
    ? fallbackWizardDps
    : structures.reduce((sum, d) => sum + d.dps, 0);
  return { structures, totalDps, usingFallbackWizard, fallbackWizardDps };
}

const catalogOf = (code) => CATALOG.find((entry) => entry[0] === code);
const baseDamageOf = (code) => catalogOf(code)?.[6] || 0;
const damageAt = (code, level) => {
  const base = baseDamageOf(code);
  return base > 0 ? base + (level - 1) * Math.floor(base / 5) : 0;
};
const statAt = (code, level) => (baseDamageOf(code) > 0 ? `${damageAt(code, level)} dps` : null);

/** Cost of upgrading from `level` to the next: defense = base x (2 + level) / 2 rounded to 5; resource = 100 coins + 10 knowledge per level. */
function upgradeCostOf(code, category, level) {
  if (category === 'defense') {
    const base = catalogOf(code)[4];
    const scale = (v) => round5((v * (2 + level)) / 2);
    return c(scale(base.coins), scale(base.knowledge), scale(base.stones), scale(base.woods));
  }
  if (category === 'resource') return c(100 * level, 10 * level);
  return null;
}

/** Mock building row (raw data only; derived fields are added in describe). `lastProducedAt` is the production clock (ms). */
function makeBuilding(code, name, category, summary, extra = {}) {
  return { buildingId: `${code}-${Math.random().toString(36).slice(2, 8)}`, code, name, category, summary, level: 1, hp: 100, maxHp: 100, lastProducedAt: Date.now(), ...extra };
}

/** Adds what the real backend adds to a placed building: max level, dps label, output, storage, upgrade cost and preview. */
function describe(b) {
  const maxLevel = maxLevelOf(b.category);
  const atMax = b.level >= maxLevel;
  const next = b.level + 1;
  const { lastProducedAt: _t, ...rest } = b;
  return {
    ...rest, maxLevel, statLabel: statAt(b.code, b.level), produces: PRODUCES[b.code] || null,
    perMinute: prodAt(b.category, b.level), storage: storageAt(b.category, b.level),
    canUnequip: b.category === 'defense' || b.category === 'resource',
    upgradeCost: atMax ? null : upgradeCostOf(b.code, b.category, b.level),
    next: atMax ? null : { level: next, maxHp: b.maxHp + hpGainAt(next), statLabel: statAt(b.code, next), perMinute: prodAt(b.category, next), storage: storageAt(b.category, next) },
  };
}

/** Stored (unequipped) building as the backend sends it. */
function describeStored(b) {
  return {
    storedId: b.storedId, code: b.code, name: b.name, category: b.category, summary: b.summary, level: b.level,
    maxLevel: maxLevelOf(b.category), hp: b.hp, maxHp: b.maxHp, statLabel: statAt(b.code, b.level),
    produces: PRODUCES[b.code] || null, perMinute: prodAt(b.category, b.level), storage: storageAt(b.category, b.level),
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
    slots: LAYOUT.map(([id, category, col, row, rowSpan]) => ({ id, category, col, row, rowSpan, building: start[id] || null })),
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

/** Pays out every whole minute each equipped Quarry / Lumber Hut has run, up to the storage cap of the matching buildings. */
function settle(castle) {
  const now = Date.now();
  const earned = { stone: 0, wood: 0 };
  const cap = { stone: 0, wood: 0 };
  for (const { building } of castle.slots) {
    const kind = building && PRODUCES[building.code];
    if (!kind) continue;
    cap[kind] += storageAt(building.category, building.level);
    const minutes = Math.floor((now - building.lastProducedAt) / 60000);
    if (minutes > 0) {
      building.lastProducedAt += minutes * 60000;
      earned[kind] += minutes * prodAt(building.category, building.level);
    }
  }
  const m = castle.materials;
  const gainedStone = Math.min(earned.stone, Math.max(0, cap.stone - m.stone));
  const gainedWood = Math.min(earned.wood, Math.max(0, cap.wood - m.wood));
  m.stone += gainedStone;
  m.wood += gainedWood;
  return { gainedStone, gainedWood };
}

/** The response the real backend would send: castle + options + stored + production. */
function snapshot(castle, gained) {
  const options = CATALOG.map(([code, name, category, summary, cost, max]) => {
    const owned = ownedOf(castle, code);
    const next = (code === 'quarry' || code === 'lumber-hut') && owned >= 1 ? SECOND_RESOURCE_COST : cost;
    return { code, name, category, summary, cost: next, built: owned, lockedReason: blockedReason(castle, code, max), statLabel: statAt(code, 1) };
  });
  const now = Date.now();
  const producers = castle.slots.map((s) => s.building).filter((b) => b && PRODUCES[b.code]);
  const sum = (kind, fn) => producers.filter((b) => PRODUCES[b.code] === kind).reduce((total, b) => total + fn(b.category, b.level), 0);
  const left = producers.map((b) => Math.max(1, Math.min(60, 60 - Math.floor((now - b.lastProducedAt) / 1000))));
  const production = {
    stonePerMinute: sum('stone', prodAt), woodPerMinute: sum('wood', prodAt),
    stoneCap: sum('stone', storageAt), woodCap: sum('wood', storageAt),
    secondsToNext: left.length ? Math.min(...left) : -1, ...gained,
  };
  return structuredClone({
    ...castle,
    slots: castle.slots.map((s) => ({ ...s, building: s.building ? describe(s.building) : null, canBuild: !s.building })),
    stored: castle.stored.map(describeStored),
    options, production,
  });
}

/** Runs a mock change: pay out production first, apply it, answer like the backend. */
function mockChange(apply) {
  mockCastle = mockCastle || createMockCastle();
  const gained = settle(mockCastle);
  apply(mockCastle);
  return snapshot(mockCastle, gained);
}

const slotOf = (castle, id) => castle.slots.find((s) => s.id === id);
const newStoredId = () => Math.floor(Math.random() * 1e9);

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
    });
  }
  return apiRequest('/castle/rearrange', { method: 'POST', body: { fromSlotId, toSlotId } });
}

/** Upgrades the building in `slotId` by one level and pays the upgrade cost. */
export async function upgradeBuilding(slotId) {
  if (MOCK) {
    return mockChange((castle) => {
      const b = slotOf(castle, slotId)?.building;
      if (!b) throw new ApiError(409, `There is no building in ${slotId}`);
      const info = describe(b);
      if (!info.upgradeCost) throw new ApiError(409, maxLevelOf(b.category) === 1 ? `${b.name} stays at level 1.` : `${b.name} is already at max level.`);
      const m = castle.materials;
      const k = info.upgradeCost;
      if (m.coins < k.coins || m.knowledge < k.knowledge || m.stone < k.stones || m.wood < k.woods) {
        throw new ApiError(409, `You do not have enough materials to upgrade ${b.name}.`);
      }
      m.coins -= k.coins; m.knowledge -= k.knowledge; m.stone -= k.stones; m.wood -= k.woods;
      b.level += 1; b.maxHp = info.next.maxHp; b.hp += hpGainAt(b.level);
    });
  }
  return apiRequest('/castle/upgrade', { method: 'POST', body: { slotId } });
}

/** Takes a defense or resource building off the grid into storage. */
export async function unequipBuilding(slotId) {
  if (MOCK) {
    return mockChange((castle) => {
      const slot = slotOf(castle, slotId);
      if (!slot?.building) throw new ApiError(409, `There is no building in ${slotId}`);
      if (!describe(slot.building).canUnequip) throw new ApiError(409, `${slot.building.name} cannot be unequipped`);
      const { code, name, category, summary, level, hp, maxHp } = slot.building;
      castle.stored.push({ storedId: newStoredId(), code, name, category, summary, level, hp, maxHp });
      slot.building = null;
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
      castle.stored = castle.stored.filter((s) => s !== stored);
      if (target.building) {
        const { code, name, category, summary, level, hp, maxHp } = target.building;
        castle.stored.push({ storedId: newStoredId(), code, name, category, summary, level, hp, maxHp });
      }
      target.building = makeBuilding(stored.code, stored.name, stored.category, stored.summary, { level: stored.level, hp: stored.hp, maxHp: stored.maxHp });
    });
  }
  return apiRequest('/castle/equip', { method: 'POST', body: { storedId, slotId: slotId || null } });
}
