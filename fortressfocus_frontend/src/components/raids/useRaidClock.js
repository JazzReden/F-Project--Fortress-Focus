import { useEffect, useMemo, useState } from 'react';

/**
 * Live clock for an in-progress stage. The backend's own figure (secondsRemaining, measured from
 * the time the raid started) is the source of truth and is re-read every time it changes (a fresh
 * load or just starting the raid); between those it ticks a local clock so the screen moves smoothly.
 * Returns { remaining, startedAtMs }: seconds left (never below 0) and when the raid began, or
 * nulls when the stage is not running.
 */
export default function useRaidClock(stage) {
  const inProgress = Boolean(stage && stage.inProgress);
  const baseline = inProgress ? stage.secondsRemaining : null;
  const [now, setNow] = useState(() => Date.now());
  const deadline = useMemo(() => (inProgress ? Date.now() + baseline * 1000 : null), [inProgress, baseline]);

  useEffect(() => {
    if (!deadline) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [deadline]);

  if (!deadline) return { remaining: null, startedAtMs: null };
  return {
    remaining: Math.max(0, (deadline - now) / 1000),
    startedAtMs: deadline - stage.durationSeconds * 1000,
  };
}
