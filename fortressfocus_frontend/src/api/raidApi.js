import { apiRequest, ApiError } from './client';
import { getMockDefense, getMockMaterials } from './castleApi';

// Raid calls (Levels page). With VITE_MOCK_AUTH=true they run against an in-memory stage list that
// follows the same rules as the backend (RaidCatalogSeeder + RaidService), sharing the castle mock's
// balances and defense structures. Real endpoints:
//   GET  /api/raids                  stage list + active defenses + balances
//   POST /api/raids/{code}/start     spends the entry cost, marks the stage in progress
//   POST /api/raids/{code}/finish    pays Coins only; marks the stage cleared
//   POST /api/raids/{code}/abandon   leaves the stage in progress with no reward (no refund)
const MOCK = import.meta.env?.VITE_MOCK_AUTH === 'true';

// Same 10 stages as RaidCatalogSeeder: [code, name, sequence, summary, entryKnowledge, rewardCoins, durationSeconds, requiredDps]
const CATALOG = [
  ['goblin-skirmish', 'Goblin Skirmish', 1, 'A lone goblin scout guarding the forest path.', 0, 75, 60, 5],
  ['wolf-den', 'Wolf Den', 2, 'A pack of wolves denning near the old watchtower.', 5, 120, 90, 10],
  ['bandit-ambush', 'Bandit Ambush', 3, 'Bandits waiting to ambush travelers on the trade road.', 10, 180, 120, 20],
  ['orc-outpost', 'Orc Outpost', 4, 'A fortified orc camp guarding the mountain pass.', 15, 250, 150, 35],
  ['dragons-lair', "Dragon's Lair", 5, 'A fiery ambush against a fierce young dragon.', 25, 350, 180, 55],
  ['cursed-ruins', 'Cursed Ruins', 6, 'Restless skeletons and shadow wraiths patrol the sunken temple.', 35, 475, 210, 80],
  ['troll-bridge', 'Troll Bridge', 7, 'Armored stone trolls block the river crossing with iron clubs.', 45, 620, 240, 115],
  ['wyvern-peak', 'Wyvern Peak', 8, 'Venomous wyverns swoop down from the jagged alpine cliffs.', 60, 800, 270, 155],
  ['obsidian-keep', 'Obsidian Keep', 9, 'Dark knights and siege engines guard the dread fortress gates.', 75, 1000, 300, 200],
  ['abyssal-citadel', 'Abyssal Citadel', 10, 'The final siege against the Dread Sovereign atop the Abyssal Citadel.', 100, 1500, 360, 260],
];
const catalogOf = (code) => CATALOG.find((entry) => entry[0] === code);

// Per-stage progress: code -> { cleared, timesCleared, inProgress, startedAt, effectiveDuration, lastDurationSeconds }
let mockProgress = {};

const progressOf = (code) => mockProgress[code] || {
  cleared: false, timesCleared: 0, inProgress: false, startedAt: null, effectiveDuration: null, lastDurationSeconds: null,
};

function effectiveDurationSeconds(baseDuration, requiredDps, totalDps) {
  if (totalDps <= requiredDps) return baseDuration;
  const ratio = Math.max(0.4, (requiredDps + 15) / (totalDps + 15));
  return Math.max(15, Math.round(baseDuration * ratio));
}

/** Why a stage is locked (null = buildable): only the immediately previous stage, by sequence, matters. */
function lockedReasonOf([, , sequence]) {
  if (sequence <= 1) return null;
  const previous = CATALOG.find((entry) => entry[2] === sequence - 1);
  if (!previous) return null;
  return progressOf(previous[0]).cleared ? null : `Clear ${previous[1]} first.`;
}

/** The response shape the real backend would send. */
function snapshot(lastReward) {
  const materials = getMockMaterials();
  const defense = getMockDefense();
  const stages = CATALOG.map(([code, name, sequence, summary, entryKnowledge, rewardCoins, baseDurationSeconds, requiredDps]) => {
    const p = progressOf(code);
    const lockedReason = lockedReasonOf([code, name, sequence]);
    const durationSeconds = p.inProgress && p.effectiveDuration
      ? p.effectiveDuration
      : effectiveDurationSeconds(baseDurationSeconds, requiredDps, defense.totalDps);
    const secondsRemaining = p.inProgress
      ? Math.max(0, durationSeconds - Math.floor((Date.now() - p.startedAt) / 1000))
      : null;
    return {
      code, name, summary, sequence, entryKnowledge, rewardCoins, requiredDps,
      durationSeconds, baseDurationSeconds,
      locked: lockedReason !== null, lockedReason,
      cleared: p.cleared, timesCleared: p.timesCleared, lastDurationSeconds: p.lastDurationSeconds,
      inProgress: p.inProgress, secondsRemaining,
    };
  });
  return structuredClone({ stages, gear: [], materials, xp: 0, defense, lastReward });
}

function resolveMockRaidOutcome(entry, p, elapsedSeconds) {
  const [code, name, , , , rewardCoins, , requiredDps] = entry;
  const defense = getMockDefense();
  const victory = defense.totalDps >= requiredDps;
  if (!victory) {
    mockProgress[code] = {
      ...p,
      inProgress: false,
      startedAt: null,
      effectiveDuration: null,
      defeatedAt: Date.now(),
    };
    return { raidCode: code, raidName: name, rewardCoins: 0, victory: false, defenderDps: defense.totalDps, requiredDps };
  }
  const materials = getMockMaterials();
  materials.coins += rewardCoins;
  mockProgress[code] = {
    cleared: true,
    timesCleared: p.timesCleared + 1,
    inProgress: false,
    startedAt: null,
    effectiveDuration: null,
    lastDurationSeconds: elapsedSeconds,
    completedAt: Date.now(),
  };
  return { raidCode: code, raidName: name, rewardCoins, victory: true, defenderDps: defense.totalDps, requiredDps };
}

function settleExpiredMockRaids() {
  for (const entry of CATALOG) {
    const [code, , , , , , baseDurationSeconds] = entry;
    const p = mockProgress[code];
    if (!p || !p.inProgress) continue;
    const required = p.effectiveDuration || baseDurationSeconds;
    const elapsedSeconds = Math.floor((Date.now() - p.startedAt) / 1000);
    if (elapsedSeconds >= required) {
      return resolveMockRaidOutcome(entry, p, elapsedSeconds);
    }
  }
  return null;
}

/** Loads the stage list, castle defenses, and balances. Auto-settles any finished raid. */
export async function fetchRaids() {
  if (MOCK) {
    const settled = settleExpiredMockRaids();
    return snapshot(settled);
  }
  return apiRequest('/raids');
}

/** Starts `code`: checks it is unlocked, nothing else is running, and spends the entry cost. */
export async function startRaid(code) {
  if (MOCK) {
    settleExpiredMockRaids();
    const entry = catalogOf(code);
    if (!entry) throw new ApiError(404, 'Unknown raid.');
    const [, name, , , entryKnowledge, , baseDurationSeconds, requiredDps] = entry;
    const running = Object.entries(mockProgress).find(([, p]) => p.inProgress);
    if (running) {
      const [runningCode] = running;
      throw new ApiError(409, `Finish or retreat from ${catalogOf(runningCode)[1]} first.`);
    }
    const lockedReason = lockedReasonOf(entry);
    if (lockedReason) throw new ApiError(409, lockedReason);
    const defense = getMockDefense();
    const materials = getMockMaterials();
    if (materials.knowledge < entryKnowledge) {
      throw new ApiError(409, `Not enough Knowledge to start ${name}.`);
    }
    materials.knowledge -= entryKnowledge;
    const p = progressOf(code);
    mockProgress[code] = {
      ...p,
      inProgress: true,
      startedAt: Date.now(),
      effectiveDuration: effectiveDurationSeconds(baseDurationSeconds, requiredDps, defense.totalDps),
    };
    return snapshot(null);
  }
  return apiRequest(`/raids/${code}/start`, { method: 'POST' });
}

/** Finishes `code`: pays Coins only once the stage has actually run its full duration. */
export async function finishRaid(code) {
  if (MOCK) {
    const entry = catalogOf(code);
    if (!entry) throw new ApiError(404, 'Unknown raid.');
    const [, name, , , , rewardCoins, baseDurationSeconds, requiredDps] = entry;
    const p = progressOf(code);
    if (!p.inProgress) {
      const defense = getMockDefense();
      if (p.cleared && p.completedAt && Date.now() - p.completedAt <= 15000) {
        return snapshot({
          raidCode: code, raidName: name, rewardCoins, victory: true,
          defenderDps: defense.totalDps, requiredDps,
        });
      }
      if (p.defeatedAt && Date.now() - p.defeatedAt <= 15000) {
        return snapshot({
          raidCode: code, raidName: name, rewardCoins: 0, victory: false,
          defenderDps: defense.totalDps, requiredDps,
        });
      }
      throw new ApiError(409, `${name} is not in progress.`);
    }
    const required = p.effectiveDuration || baseDurationSeconds;
    const elapsedSeconds = Math.floor((Date.now() - p.startedAt) / 1000);
    if (elapsedSeconds < required) throw new ApiError(409, 'The raid is still running.');
    return snapshot(resolveMockRaidOutcome(entry, p, elapsedSeconds));
  }
  return apiRequest(`/raids/${code}/finish`, { method: 'POST' });
}

/** Leaves `code` with no reward. The entry cost already spent is not refunded. */
export async function abandonRaid(code) {
  if (MOCK) {
    const entry = catalogOf(code);
    if (!entry) throw new ApiError(404, 'Unknown raid.');
    const p = progressOf(code);
    if (!p.inProgress) throw new ApiError(409, `${entry[1]} is not in progress.`);
    mockProgress[code] = { ...p, inProgress: false, startedAt: null, effectiveDuration: null };
    return snapshot(null);
  }
  return apiRequest(`/raids/${code}/abandon`, { method: 'POST' });
}
