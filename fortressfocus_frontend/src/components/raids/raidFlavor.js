// Display helpers for the Levels page: clocks, difficulty, defense battle log, and story text
// shown around each raid (enemy name, wave names, victory title). None of this changes what a raid
// costs or pays; those numbers come from the backend (RaidCatalogSeeder).

const pad = (n) => String(n).padStart(2, '0');

/** Seconds as "mm:ss", e.g. 134 -> "02:14". */
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** A moment (ms) as a clock time, e.g. "9:12 AM". */
export function clockTime(ms) {
  if (!ms) return '--';
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** The same without AM/PM, for the battle log ("9:12"). */
function shortTime(ms) {
  return clockTime(ms).replace(/\s?[AP]M$/i, '');
}

/** 1 to 5 stars, scaled across the 10-stage campaign. */
export function difficultyOf(sequence) {
  return Math.min(5, Math.max(1, Math.ceil(sequence / 2)));
}

const FLAVOR = {
  'goblin-skirmish': { enemy: 'Goblin Scouts', waves: ['Scouts', 'Slingers', 'Goblin Chief'], victory: 'Goblins Routed.' },
  'wolf-den': { enemy: 'Wolf Pack', waves: ['Pups', 'Hunters', 'Alpha Wolf'], victory: 'Wolves Driven Off.' },
  'bandit-ambush': { enemy: 'Bandit Warband', waves: ['Scouts', 'Archers', 'Bandit Captain'], victory: 'Bandits Routed.' },
  'orc-outpost': { enemy: 'Orc Warband', waves: ['Grunts', 'Berserkers', 'Orc Warlord'], victory: 'Outpost Overrun.' },
  'dragons-lair': { enemy: 'Young Dragon', waves: ['Drakes', 'Fire Wyrms', 'Young Dragon'], victory: 'Dragon Driven Back.' },
  'cursed-ruins': { enemy: 'Undead Legion', waves: ['Skeletons', 'Shadow Wraiths', 'Crypt Lord'], victory: 'Ruins Cleansed.' },
  'troll-bridge': { enemy: 'Stone Trolls', waves: ['River Trolls', 'Brutes', 'Troll Chieftain'], victory: 'Bridge Secured.' },
  'wyvern-peak': { enemy: 'Wyvern Flock', waves: ['Sky Stalkers', 'Venom Drakes', 'Broodmother'], victory: 'Peak Conquered.' },
  'obsidian-keep': { enemy: 'Dark Vanguard', waves: ['Shadow Knights', 'Siege Rams', 'Dread Warden'], victory: 'Keep Breached.' },
  'abyssal-citadel': { enemy: 'Dread Sovereign', waves: ['Abyssal Guard', 'Void Titans', 'Dread Sovereign'], victory: 'Citadel Fallen.' },
};

/** Enemy name, three wave names and the victory headline for a stage (generic text for unknown codes). */
export function flavorOf(stage) {
  return FLAVOR[stage.code] || { enemy: stage.name, waves: ['Vanguard', 'Raiders', 'Leader'], victory: 'Raid Cleared.' };
}

const STRUCTURE_ATTACK = {
  'archer-tower': (enemy) => `Archer Tower looses a volley into ${enemy}`,
  'wizard-tower': (enemy) => `Wizard Tower blasts ${enemy} with arcane bolts`,
  'crossbow-tower': (enemy) => `Crossbow Tower fires rapid bolts at ${enemy}`,
  'ballista': (enemy) => `Ballista pierces ${enemy} with a heavy bolt`,
  'tesla-tower': (enemy) => `Tesla Tower arcs lightning across ${enemy}`,
};

function structureHitText(defense, enemy, hitIndex) {
  const structures = defense?.structures || [];
  if (structures.length === 0) {
    return hitIndex === 0
      ? `Lone Wizard casts a weak spark at ${enemy}`
      : `Lone Wizard struggles to hold ${enemy} back`;
  }
  const picked = structures[hitIndex % structures.length];
  const fn = STRUCTURE_ATTACK[picked.code];
  return fn ? fn(enemy) : `${picked.name} strikes ${enemy}`;
}

// Moments of the fight as a share of the raid's length. `coins` is the share of the stage's Coin
// reward looted at that moment (they add up to 1, so the total shown matches the real payout).
const BEATS = [
  { at: 0, tone: 'start', coins: 0, text: () => 'Raid started and logged' },
  { at: 0.12, tone: 'hit', coins: 0, hitIndex: 0 },
  { at: 0.28, tone: 'xp', coins: 0.2, text: ({ waves }) => `Wave 1 · ${waves[0]} routed`, defeatText: ({ waves }) => `Wave 1 · ${waves[0]} press forward` },
  { at: 0.4, tone: 'info', coins: 0, text: ({ waves }) => `Wave 2 · ${waves[1]} advance` },
  { at: 0.52, tone: 'hit', coins: 0, hitIndex: 1 },
  { at: 0.64, tone: 'xp', coins: 0.35, text: ({ waves }) => `Wave 2 · ${waves[1]} fall`, defeatText: ({ waves }) => `Wave 2 · ${waves[1]} breach outer wall` },
  { at: 0.78, tone: 'info', coins: 0, text: ({ waves }) => `Wave 3 · ${waves[2]} charges` },
  { at: 1, tone: 'xp', coins: 0.45, text: ({ waves }) => `Wave 3 · ${waves[2]} defeated`, defeatTone: 'hit', defeatText: ({ waves }) => `Defeat · ${waves[2]} overwhelm defense` },
];

/**
 * The battle log for a raid that is `progress` (0 to 1) of the way done: only the moments already
 * reached, each with its clock time and Coins looted, plus the Coins earned so far.
 */
export function battleLog(stage, startedAtMs, progress, defense) {
  const flavor = flavorOf(stage);
  const willLose = (defense?.totalDps ?? 5) < (stage.requiredDps ?? 5);
  const rewardCoins = willLose ? 0 : (stage.rewardCoins ?? 0);
  let paid = 0;
  let cumulativeShare = 0;
  const entries = BEATS.map((beat, i) => {
    cumulativeShare += beat.coins;
    const target = Math.round(cumulativeShare * rewardCoins);
    const coins = target - paid;
    paid = target;
    let text;
    if (beat.hitIndex !== undefined) {
      text = structureHitText(defense, flavor.enemy, beat.hitIndex);
    } else if (willLose && beat.defeatText) {
      text = beat.defeatText(flavor);
    } else {
      text = beat.text(flavor);
    }
    return {
      id: i,
      tone: willLose && beat.defeatTone ? beat.defeatTone : beat.tone,
      coins,
      text,
      time: shortTime(startedAtMs + beat.at * stage.durationSeconds * 1000),
      done: progress >= beat.at,
    };
  }).filter((entry) => entry.done);
  return { entries, coinsSoFar: entries.reduce((sum, entry) => sum + entry.coins, 0) };
}
