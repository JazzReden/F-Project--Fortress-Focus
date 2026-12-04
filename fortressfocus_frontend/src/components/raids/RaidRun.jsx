import React, { useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import RaidBattle from './RaidBattle';
import RaidComplete from './RaidComplete';
import useRaidClock from './useRaidClock';

/**
 * The screen for the stage that is running: the battle while time is left, then automatically
 * records victory and pays Coins as soon as the duration ends.
 */
export default function RaidRun({ raids, stage }) {
  const { state, completeRaid } = useGame();
  const { remaining, startedAtMs } = useRaidClock(stage, state.raidsFetchedAt);
  const finished = remaining !== null && remaining <= 0;
  const triggeredForCode = useRef(null);

  useEffect(() => {
    if (!finished) {
      triggeredForCode.current = null;
      return;
    }
    if (triggeredForCode.current === stage.code || state.raidBusy || state.raidActionError) return;
    triggeredForCode.current = stage.code;
    const nextStage = raids.stages.find((s) => s.sequence === stage.sequence + 1);
    const unlockedNext = Boolean(nextStage && nextStage.locked);
    completeRaid(stage.code, { startedAtMs, unlockedNext });
  }, [finished, stage.code, stage.sequence, raids.stages, startedAtMs, state.raidBusy, state.raidActionError, completeRaid]);

  if (finished) {
    return (
      <RaidComplete
        raids={raids}
        stage={stage}
        startedAtMs={startedAtMs}
        claimed={false}
        autoSaving={state.raidBusy || !state.raidActionError}
      />
    );
  }
  return <RaidBattle raids={raids} stage={stage} remaining={remaining ?? stage.secondsRemaining} startedAtMs={startedAtMs} />;
}
