import { apiRequest, ApiError } from './client';
import { getMockMaterials } from './castleApi';

// Brewery calls. With VITE_MOCK_AUTH=true they run in memory using the castle mock's balances.
// Real endpoints (BreweryController):
//   GET  /api/brewery        { boostActive, boostPercent, woodCost, stoneCost, materials }
//   POST /api/brewery/brew   pays the wood and stone and arms the boost (409 when it cannot)
const MOCK = import.meta.env?.VITE_MOCK_AUTH === 'true';

// Same numbers as BreweryService.
export const BOOST_PERCENT = 50;
const WOOD_COST = 50;
const STONE_COST = 50;

let mockBoostActive = false;

/** The reward of a quest with the tonic: the base plus 50% of it, rounded down (BreweryService.boostedKnowledge). */
export function boostedKnowledge(base) {
  return base + Math.floor((base * BOOST_PERCENT) / 100);
}

function mockSnapshot() {
  const m = getMockMaterials();
  return {
    boostActive: mockBoostActive,
    boostPercent: BOOST_PERCENT,
    woodCost: WOOD_COST,
    stoneCost: STONE_COST,
    materials: { coins: m.coins, diamonds: m.diamonds, stone: m.stone, wood: m.wood, knowledge: m.knowledge },
  };
}

/** Loads the boost status, the brew cost and the player's balances. */
export async function fetchBrewery() {
  if (MOCK) return mockSnapshot();
  return apiRequest('/brewery');
}

/** Sacrifices wood and stone to brew a tonic for the next study quest. */
export async function brewTonic() {
  if (MOCK) {
    const m = getMockMaterials();
    if (mockBoostActive) throw new ApiError(409, 'A tonic is already waiting for your next study quest.');
    if (m.wood < WOOD_COST) throw new ApiError(409, 'Not enough wood to brew.');
    if (m.stone < STONE_COST) throw new ApiError(409, 'Not enough stone to brew.');
    m.wood -= WOOD_COST;
    m.stone -= STONE_COST;
    mockBoostActive = true;
    return mockSnapshot();
  }
  return apiRequest('/brewery/brew', { method: 'POST' });
}
