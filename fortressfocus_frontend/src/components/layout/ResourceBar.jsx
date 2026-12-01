import React, { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import Icon from './Icon';

/** One resource pill: icon, amount and (when the player has storage for it) "amount / cap". */
function ResourcePill({ icon, label, value, cap, gain }) {
  const full = cap > 0 && value >= cap;
  return (
    <div className={`pill pill--resource ${full ? 'pill--full' : ''}`} title={cap > 0 ? `${label}: ${value} of ${cap} stored${full ? ' (full)' : ''}` : label}>
      <Icon name={icon} size={16} />
      <span>
        {value}
        {cap > 0 && <span className="pill__cap"> / {cap}</span>}
      </span>
      {/* Floating "+10" that appears each time production pays out (new key restarts the animation) */}
      {gain ? (
        <span key={gain.id} className="pill__gain" aria-live="polite">
          +{gain.amount}
        </span>
      ) : null}
    </div>
  );
}

/** Seconds left until the next production payout, ticking every second. */
function useCountdown(nextTickAt) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!nextTickAt) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [nextTickAt]);
  return nextTickAt ? Math.max(0, Math.ceil((nextTickAt - now) / 1000)) : null;
}

/**
 * Header resources: coins, stone, wood (with storage caps) and a countdown to the next
 * automatic production payout. Gains show as a floating +N and as notices (GainToasts).
 */
export default function ResourceBar() {
  const { state } = useGame();
  const { user } = useAuth();
  const production = state.castle?.production;
  const seconds = useCountdown(state.nextTickAt);
  const latest = state.gains[state.gains.length - 1];

  return (
    <div className="resource-bar">
      <ResourcePill icon="coins" label="Coins" value={user.coins} />
      <ResourcePill
        icon="stone"
        label="Stone"
        value={user.stone}
        cap={production?.stoneCap ?? 0}
        gain={latest?.stone ? { id: `s${latest.id}`, amount: latest.stone } : null}
      />
      <ResourcePill
        icon="wood"
        label="Wood"
        value={user.wood}
        cap={production?.woodCap ?? 0}
        gain={latest?.wood ? { id: `w${latest.id}`, amount: latest.wood } : null}
      />
      {seconds !== null && (
        <div className="pill pill--timer" title="Resources are added automatically every minute">
          <span>Next payout {seconds}s</span>
        </div>
      )}
    </div>
  );
}
