import { useEffect, useState } from 'react';

/**
 * Live clock for an in-progress stage. Anchors the deadline to `fetchedAtMs + stage.secondsRemaining * 1000`
 * (when the snapshot arrived from the server) so toggling between the Raid Map and Battle screen
 * never resets elapsed progress.
 */
export default function useRaidClock(stage, fetchedAtMs) {
  const inProgress = Boolean(stage && stage.inProgress);
  const baseline = inProgress ? stage.secondsRemaining : null;
  const deadline = inProgress && fetchedAtMs && baseline !== null
    ? fetchedAtMs + baseline * 1000
    : null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!deadline) return undefined;
    const immediate = setTimeout(() => setNow(Date.now()), 0);
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => {
      clearTimeout(immediate);
      clearInterval(timer);
    };
  }, [deadline]);

  if (!deadline) return { remaining: null, startedAtMs: null };
  return {
    remaining: Math.max(0, (deadline - now) / 1000),
    startedAtMs: deadline - stage.durationSeconds * 1000,
  };
}
