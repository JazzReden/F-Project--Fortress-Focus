import { apiRequest, ApiError } from './client';

// Castle calls. With VITE_MOCK_AUTH=true they run against an in-memory castle so the screen
// works without the backend. The real endpoints are GET /api/castle and POST /api/castle/housing.
const MOCK = import.meta.env?.VITE_MOCK_AUTH === 'true';

const HOUSING_COST = { coins: 50, knowledge: 0, stones: 20, woods: 40 };

// Same 12-slot layout as the backend's CastleSlot enum.
const LAYOUT = [
  ['slot-1', 'defense', 1, 1, 1], ['slot-2', 'core', 2, 1, 1], ['slot-3', 'core', 3, 1, 2],
  ['slot-4', 'core', 4, 1, 1], ['slot-5', 'defense', 5, 1, 1], ['slot-6', 'resource', 1, 2, 1],
  ['slot-7', 'special', 2, 2, 1], ['slot-8', 'special', 4, 2, 1], ['slot-9', 'resource', 5, 2, 1],
  ['slot-10', 'defense', 1, 3, 1], ['slot-11', 'resource', 2, 3, 1], ['slot-12', 'resource', 3, 3, 1],
];

let mockCastle = null;

/** Builds the demo castle: Keep in slot-3, one Housing in slot-2. */
function createMockCastle() {
  const placed = { 'slot-3': 'Keep', 'slot-2': 'Housing' };
  return {
    castleLvl: 1, visualTier: 1, defenderPower: 100, healthPoints: 1000, maxHealthPoints: 1000,
    slots: LAYOUT.map(([id, category, col, row, rowSpan]) => ({
      id, category, col, row, rowSpan,
      building: placed[id] ? { buildingId: id, code: placed[id].toLowerCase(), name: placed[id], category: 'core', level: 1, hp: 100, maxHp: 100 } : null,
      canBuild: !placed[id] && category === 'core',
    })),
    canBuildHousing: true,
    housingCost: HOUSING_COST,
    materials: { coins: 500, diamonds: 50, stone: 200, wood: 200, knowledge: 20 },
  };
}

/** Loads the signed-in player's castle, slots and balances. */
export async function fetchCastle() {
  if (MOCK) {
    mockCastle = mockCastle || createMockCastle();
    return structuredClone(mockCastle);
  }
  return apiRequest('/castle');
}

/** Builds the second Housing; returns the updated castle and balances. */
export async function buildHousing() {
  if (MOCK) {
    mockCastle = mockCastle || createMockCastle();
    const m = mockCastle.materials;
    const c = HOUSING_COST;
    if (m.coins < c.coins || m.stone < c.stones || m.wood < c.woods) {
      throw new ApiError(409, 'You do not have enough materials to build Housing.');
    }
    const slot = mockCastle.slots.find((s) => s.canBuild);
    if (!slot) throw new ApiError(409, 'Both housing slots are already built.');
    m.coins -= c.coins; m.stone -= c.stones; m.wood -= c.woods;
    slot.building = { buildingId: slot.id, code: 'housing', name: 'Housing', category: 'core', level: 1, hp: 100, maxHp: 100 };
    slot.canBuild = false;
    mockCastle.canBuildHousing = false;
    return structuredClone(mockCastle);
  }
  return apiRequest('/castle/housing', { method: 'POST' });
}
