import React from 'react';
import { useGame } from '../../context/GameContext';
import BattleScene from './BattleScene';
import { InfoMark } from './Glyphs';
import { battleLog, clockTime, flavorOf, formatClock } from './raidFlavor';

const clamp01 = (n) => Math.min(1, Math.max(0, n));

function defenderTitle(defense) {
  const structures = defense?.structures || [];
  if (structures.length === 0) {
    return `Lone Wizard · Weak (${defense?.fallbackWizardDps ?? 5} dps)`;
  }
  if (structures.length === 1) {
    const s = structures[0];
    return `${s.name} · Lv ${s.level} (${s.dps} dps)`;
  }
  return `${structures.length} Defense Structures (${defense.totalDps} dps)`;
}

/**
 * A raid in progress: the battle picture and wave progress on the left, the clock, Coins so far and
 * battle log on the right. The fight is driven by the castle's defense structures (or the weak lone
 * Wizard if none are built); the server clock decides when the raid finishes.
 */
export default function RaidBattle({ raids, stage, remaining, startedAtMs }) {
  const { state, retreatRaid, showRaidMap } = useGame();
  const flavor = flavorOf(stage);
  const defense = raids.defense;
  const usingWizard = !defense || defense.usingFallbackWizard || (defense.structures || []).length === 0;

  const elapsed = Math.min(stage.durationSeconds, Math.max(0, stage.durationSeconds - remaining));
  const progress = clamp01(elapsed / stage.durationSeconds);
  const totalDps = defense?.totalDps ?? 5;
  const requiredDps = stage.requiredDps ?? 5;
  const willLose = totalDps < requiredDps;
  const powerRatio = totalDps / Math.max(1, requiredDps);
  const enemyHp = willLose
    ? Math.round((1 - progress * powerRatio * 0.65) * 100)
    : Math.round((1 - progress) * 100);
  // Underpowered defenses fall to 0% HP; meeting requiredDps takes moderate wear that shrinks as you over-level.
  const defenderLoss = willLose
    ? 100
    : usingWizard
      ? 68
      : Math.max(12, Math.min(38, Math.round(38 / Math.max(1, powerRatio))));
  const defenderHp = 100 - Math.round(progress * defenderLoss);
  const { entries, coinsSoFar } = battleLog(stage, startedAtMs, progress, defense);
  const log = entries.slice(-5);

  return (
    <div className="castle-page raid-page">
      <section className="raid-main">
        <header className="raid-head">
          <div>
            <p className="eyebrow eyebrow--accent">Raid in progress</p>
            <h2 className="raid-title">{stage.name}</h2>
          </div>
          <span className="raid-head__meta">
            Raid {stage.sequence} of {raids.stages.length}
          </span>
        </header>

        <div className="battle">
          <div className="battle__hp battle__hp--you">
            <div className="battle__hp-row">
              <strong>{defenderTitle(defense)}</strong>
              <span>{defenderHp}%</span>
            </div>
            <div className="battle__track">
              <div className="battle__fill battle__fill--you" style={{ width: `${defenderHp}%` }} />
            </div>
          </div>
          <div className="battle__hp battle__hp--foe">
            <div className="battle__hp-row">
              <span>{enemyHp}%</span>
              <strong>{flavor.enemy}</strong>
            </div>
            <div className="battle__track">
              <div className="battle__fill battle__fill--foe" style={{ width: `${enemyHp}%` }} />
            </div>
          </div>
          <BattleScene defense={defense} />
        </div>

        <p className="eyebrow raid-waves__title">Wave progress</p>
        <div className="raid-waves">
          {flavor.waves.map((name, i) => {
            const fill = clamp01(progress * 3 - i);
            const cls = fill >= 1 ? 'raid-wave raid-wave--done' : fill > 0 ? 'raid-wave raid-wave--now' : 'raid-wave';
            return (
              <div key={name} className={cls}>
                <div className="raid-wave__bar">
                  <div className="raid-wave__fill" style={{ width: `${Math.round(fill * 100)}%` }} />
                </div>
                <span className="raid-wave__name">
                  Wave {i + 1} · {name}
                </span>
              </div>
            );
          })}
        </div>

        <div className="raid-retreat">
          <button type="button" className="btn btn--outline-ember" disabled={state.raidBusy} onClick={() => retreatRaid(stage.code)}>
            Retreat
          </button>
          <span className="raid-retreat__note">Retreating ends the raid with no reward.</span>
          {state.raidActionError && <span className="build-panel__error">{state.raidActionError}</span>}
        </div>
      </section>

      <aside className="raid-side">
        <p className="eyebrow eyebrow--accent">Raid status</p>
        <div className="raid-clock">{formatClock(elapsed)}</div>
        <p className="raid-clock__label">Time elapsed</p>

        <ul className="raid-card raid-card--stats">
          <li className="raid-reward-row">
            <span>Started</span>
            <span className="raid-reward-row__big">{clockTime(startedAtMs)}</span>
          </li>
          <li className="raid-reward-row">
            <span>Coins looted so far</span>
            <span className="raid-reward-row__xp">+{coinsSoFar} Coins</span>
          </li>
          <li className="raid-reward-row">
            <span>Knowledge staked</span>
            <span className="raid-reward-row__stake">{stage.entryKnowledge > 0 ? `-${stage.entryKnowledge}` : 'Free'}</span>
          </li>
        </ul>

        <p className="eyebrow raid-side__label">Battle log</p>
        <ul className="raid-log">
          {log.map((entry) => (
            <li key={entry.id} className="raid-log__item">
              <span className={`raid-log__dot raid-log__dot--${entry.tone}`} />
              <span className="raid-log__time">{entry.time}</span>
              <span className="raid-log__text">
                {entry.text}
                {entry.coins > 0 ? ` · +${entry.coins} Coins` : ''}
              </span>
            </li>
          ))}
        </ul>

        <div className={`raid-note ${willLose ? 'raid-note--warn' : ''}`}>
          <InfoMark />
          <div>
            <strong>
              {willLose
                ? `Defense too weak (${totalDps} / ${requiredDps} dps)`
                : usingWizard
                  ? 'Weak fallback defense'
                  : 'Castle defenses active'}
            </strong>
            <p>
              {willLose
                ? `You are on track to lose and earn 0 Coins. Upgrade defense structures on your Castle to reach ${requiredDps} dps!`
                : usingWizard
                  ? 'No defense structures are placed on your castle, so only your weak Wizard (5 dps) is defending. Build towers on your Castle to fight faster!'
                  : `Defending with ${defense.structures.map((s) => s.name).join(', ')}. You can leave this page; the raid keeps running and you can claim your Coins when it ends.`}
            </p>
            <button type="button" className="link-button" onClick={showRaidMap}>
              View raid map
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
