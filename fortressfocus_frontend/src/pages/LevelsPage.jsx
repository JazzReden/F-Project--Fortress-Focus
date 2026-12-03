import React, { useEffect } from 'react';
import { useGame } from '../context/GameContext';
import RaidMap from '../components/raids/RaidMap';
import RaidPanel from '../components/raids/RaidPanel';
import RaidRun from '../components/raids/RaidRun';
import RaidComplete from '../components/raids/RaidComplete';

/** The stage the panel shows when the player has not clicked one: the next to play, else the last. */
function defaultStage(stages) {
  return stages.find((s) => !s.cleared && !s.locked) || stages[stages.length - 1] || null;
}

/**
 * Levels page: clear PVE raid stages in order. Three screens share it:
 *   the map (pick a stage, see what it needs and pays, start it),
 *   the battle (a stage is running) or its results once the time is up,
 *   and the results after claiming.
 * A running stage always opens its own screen; "View raid map" steps out to the map and the raid
 * keeps running.
 */
export default function LevelsPage() {
  const { state, loadRaids } = useGame();
  const { raids, raidsStatus, raidsError } = state;

  useEffect(() => {
    loadRaids();
  }, [loadRaids]);

  if (!raids) {
    return (
      <div className="castle-page raid-page">
        <section className="raid-main">
          {raidsStatus === 'loading' ? (
            <p className="castle-note">Loading your raids...</p>
          ) : (
            <div className="castle-note">
              <p>{raidsError || 'Could not load your raids.'}</p>
              <button type="button" className="btn" onClick={loadRaids}>
                Try again
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  const running = raids.stages.find((s) => s.inProgress) || null;

  // Just claimed: the results screen, with the numbers the claim paid.
  const claimedReward = state.raidRewardCode && raids.lastReward && raids.lastReward.raidCode === state.raidRewardCode ? raids.lastReward : null;
  const claimedStage = claimedReward ? raids.stages.find((s) => s.code === claimedReward.raidCode) : null;
  if (claimedStage) {
    const meta = state.raidRewardMeta || {};
    return <RaidComplete raids={raids} stage={claimedStage} startedAtMs={meta.startedAtMs} claimed unlockedNext={Boolean(meta.unlockedNext)} />;
  }

  if (running && !state.raidShowMap) {
    return <RaidRun raids={raids} stage={running} />;
  }

  const selected = raids.stages.find((s) => s.code === state.selectedRaidCode) || running || defaultStage(raids.stages);
  return (
    <div className="castle-page raid-page">
      <section className="raid-main">
        <RaidMap raids={raids} selectedCode={selected ? selected.code : null} />
      </section>
      <aside className="raid-side">{selected && <RaidPanel raids={raids} stage={selected} />}</aside>
    </div>
  );
}
