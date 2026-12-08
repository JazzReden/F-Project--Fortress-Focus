import React from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import Icon from '../layout/Icon';
import { StatusRing, Stars } from './Glyphs';
import { difficultyOf, formatClock } from './raidFlavor';
import useRaidClock from './useRaidClock';

/** One line of the Requirements card. */
function Requirement({ label, value, met }) {
  return (
    <li className="raid-req">
      <span className="raid-req__label">{label}</span>
      <span className={met ? 'raid-req__value raid-req__value--met' : 'raid-req__value raid-req__value--unmet'}>
        {value}
        <StatusRing ok={met} />
      </span>
    </li>
  );
}

/**
 * Right-hand panel of the map: the selected stage's story, what it requires and what it pays, and
 * the button that starts it. Requirements are the real rules: clear the stage before it, and have
 * the Knowledge to enter.
 */
export default function RaidPanel({ raids, stage }) {
  const { state, dispatch, beginRaid, showRaidRun } = useGame();
  const { user } = useAuth();
  const busy = state.raidBusy;

  const running = raids.stages.find((s) => s.inProgress) || null;
  const { remaining } = useRaidClock(running, state.raidsFetchedAt);
  const runningClock = running ? formatClock(remaining ?? running.secondsRemaining) : null;
  const previous = raids.stages.find((s) => s.sequence === stage.sequence - 1) || null;
  const owned = (user && user.knowledge) || 0;
  const affordable = owned >= stage.entryKnowledge;
  const defense = raids.defense;
  const structures = defense?.structures || [];
  const usingWizard = !defense || defense.usingFallbackWizard || structures.length === 0;
  const totalDps = defense?.totalDps ?? 5;
  const requiredDps = stage.requiredDps ?? 5;
  const powerMet = totalDps >= requiredDps;
  const blockedByOther = running && running.code !== stage.code ? `${running.name} is currently running (${runningClock} left).` : null;

  let label = stage.cleared ? 'Replay Raid' : 'Start Raid';
  let disabled = busy;
  let onClick = () => beginRaid(stage.code);
  if (stage.inProgress) {
    label = `Return to Battle (${runningClock})`;
    onClick = showRaidRun;
  } else if (stage.locked) {
    label = 'Locked';
    disabled = true;
  } else if (blockedByOther) {
    label = `Return to ${running.name}`;
    onClick = showRaidRun;
  } else if (!affordable) {
    label = 'Not enough Knowledge';
    disabled = true;
  } else if (!powerMet) {
    label = stage.cleared ? 'Replay Raid (Will Lose)' : 'Start Raid (Will Lose)';
  }

  const boosted = !usingWizard && stage.baseDurationSeconds && stage.durationSeconds < stage.baseDurationSeconds;

  const error = state.raidActionError;

  return (
    <div className="raid-panel">
      <p className="eyebrow eyebrow--accent">Raid {stage.sequence} · Selected</p>
      <h2 className="raid-title raid-title--small">{stage.name}</h2>
      <p className="raid-panel__summary">{stage.summary}</p>

      <div className="raid-panel__difficulty">
        <span>Difficulty</span>
        <Stars filled={difficultyOf(stage.sequence)} total={5} />
      </div>

      <p className="eyebrow">Active Castle Defense</p>
      <ul className="raid-card">
        <li className="raid-reward-row">
          <span>{usingWizard ? 'Lone Wizard (Weak)' : structures.map((s) => s.name).join(', ')}</span>
          <span className={usingWizard ? 'raid-reward-row__warn' : 'raid-reward-row__stake'}>
            {defense?.totalDps ?? 5} dps
          </span>
        </li>
        <li className="raid-reward-row">
          <span>Estimated duration</span>
          <span>
            {formatClock(stage.durationSeconds)}
            {boosted ? ` (base ${formatClock(stage.baseDurationSeconds)})` : ''}
          </span>
        </li>
      </ul>

      <p className="eyebrow">Requirements</p>
      <ul className="raid-card">
        {previous && (
          <Requirement
            label={`Clear Raid ${previous.sequence} · ${previous.name}`}
            value={previous.cleared ? 'Met' : 'Not met'}
            met={previous.cleared}
          />
        )}
        <Requirement
          label={`Recommended defense: ${requiredDps} dps`}
          value={`${totalDps} dps`}
          met={powerMet}
        />
        <Requirement
          label={stage.entryKnowledge > 0 ? `${stage.entryKnowledge} Knowledge to enter` : 'Free to enter'}
          value={stage.entryKnowledge > 0 ? `${owned} owned` : 'Met'}
          met={affordable}
        />
      </ul>

      <p className="eyebrow">Rewards on victory</p>
      <ul className="raid-card">
        <li className="raid-reward-row">
          <span className="raid-reward-coin-label">
            <Icon name="coins" size={16} />
            Coins
          </span>
          <span className="raid-reward-row__xp">+{stage.rewardCoins} Coins</span>
        </li>
      </ul>

      <div className="raid-panel__foot">
        {blockedByOther && <p className="raid-panel__note">{blockedByOther}</p>}
        {!powerMet && !stage.locked && !blockedByOther && (
          <>
            <p className="raid-panel__warn">
              Defense below recommended ({totalDps} / {requiredDps} dps) — you can still run this raid, but you will lose and earn 0 Coins.
            </p>
            <button
              type="button"
              className="btn btn--block raid-cta--ghost"
              onClick={() => dispatch({ type: 'NAVIGATE', page: 'castle' })}
            >
              Upgrade Defense on Castle
            </button>
          </>
        )}
        {error && <p className="build-panel__error">{error}</p>}
        <button
          type="button"
          className={`btn btn--block raid-cta ${!powerMet && !stage.locked && !blockedByOther && affordable ? 'btn--outline-ember' : 'btn--primary'}`}
          disabled={disabled}
          onClick={onClick}
        >
          {label}
        </button>
        <p className="raid-panel__note">
          {stage.inProgress
            ? 'This raid is running on the server clock.'
            : 'The raid runs on the server clock and finishes automatically when time is up.'}
        </p>
      </div>
    </div>
  );
}
