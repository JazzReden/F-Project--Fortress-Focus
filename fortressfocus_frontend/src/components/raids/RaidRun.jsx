import React from 'react';
import RaidBattle from './RaidBattle';
import RaidComplete from './RaidComplete';
import useRaidClock from './useRaidClock';

/**
 * The screen for the stage that is running: the battle while time is left, the results screen
 * (ready to claim) once its full duration has passed.
 */
export default function RaidRun({ raids, stage }) {
  const { remaining, startedAtMs } = useRaidClock(stage);

  if (remaining !== null && remaining <= 0) {
    return <RaidComplete raids={raids} stage={stage} startedAtMs={startedAtMs} claimed={false} />;
  }
  return <RaidBattle raids={raids} stage={stage} remaining={remaining ?? stage.secondsRemaining} startedAtMs={startedAtMs} />;
}
