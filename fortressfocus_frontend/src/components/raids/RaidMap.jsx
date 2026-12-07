import React from 'react';
import { useGame } from '../../context/GameContext';
import Icon from '../layout/Icon';
import { CastleMark, CheckMark } from './Glyphs';
import { formatClock } from './raidFlavor';
import useRaidClock from './useRaidClock';

const SERPENTINE_10 = [
  { x: 12, y: 84 },
  { x: 37, y: 80 },
  { x: 62, y: 84 },
  { x: 86, y: 78 },
  { x: 84, y: 49 },
  { x: 50, y: 52 },
  { x: 16, y: 49 },
  { x: 18, y: 20 },
  { x: 52, y: 16 },
  { x: 86, y: 18 },
];

/** Where stage `i` of `n` sits on the map, as percentages. */
function position(i, n) {
  if (n <= 5) {
    const t = n > 1 ? i / (n - 1) : 0.5;
    return { x: 11 + t * 73, y: 88 - t * 72 };
  }
  if (n === 10) {
    return SERPENTINE_10[i];
  }
  const cols = Math.ceil(n / 3);
  const row = Math.floor(i / cols);
  const col = i % cols;
  const xNorm = cols > 1 ? col / (cols - 1) : 0.5;
  const x = row % 2 === 1 ? 86 - xNorm * 72 : 14 + xNorm * 72;
  const y = 84 - row * 33;
  return { x, y };
}

/** The mark inside a stage's disc. */
function discContent(stage, isLast) {
  if (stage.cleared) return <CheckMark size={30} strokeWidth={2.6} />;
  if (stage.locked) return isLast ? <CastleMark size={34} /> : <Icon name="lock" size={22} />;
  if (isLast) return <CastleMark size={34} />;
  return <span className="raid-pin__number">{stage.sequence}</span>;
}

/**
 * The raid map: every stage as a stop on a dotted path climbing from the first raid to the last.
 * Gold = cleared, teal = available, purple = locked. Clicking a stop selects it for the panel
 * beside the map.
 */
export default function RaidMap({ raids, selectedCode }) {
  const { state, selectRaid, showRaidRun } = useGame();
  const { stages, defense, materials } = raids;
  const structures = defense?.structures || [];
  const usingWizard = !defense || defense.usingFallbackWizard || structures.length === 0;
  const clearedCount = stages.filter((s) => s.cleared).length;
  const running = stages.find((s) => s.inProgress) || null;
  const { remaining } = useRaidClock(running, state.raidsFetchedAt);

  return (
    <div className="raid-map">
      <header className="raid-head">
        <div>
          <p className="eyebrow eyebrow--accent">Levels</p>
          <h2 className="raid-title">Raid Map</h2>
        </div>
        <div className="raid-map__stats">
          <span className={`pill ${usingWizard ? 'pill--warn' : ''}`}>
            {usingWizard
              ? `Defense: Lone Wizard (${defense?.fallbackWizardDps ?? 5} dps · Weak)`
              : `Defenses: ${structures.length} ${structures.length === 1 ? 'structure' : 'structures'} · ${defense.totalDps} dps`}
          </span>
          <span className="pill">
            Cleared {clearedCount}/{stages.length}
          </span>
          <span className="pill">
            <Icon name="coins" size={14} />
            {materials?.coins ?? 0} Coins
          </span>
        </div>
      </header>

      {running && (
        <div className="raid-active-banner">
          <div>
            <strong>Raid {running.sequence} · {running.name} in progress</strong>
            <span>{formatClock(remaining ?? running.secondsRemaining)} remaining</span>
          </div>
          <button type="button" className="btn btn--primary" onClick={showRaidRun}>
            Return to Battle
          </button>
        </div>
      )}

      <div className={`raid-map__field ${stages.length > 6 ? 'raid-map__field--dense' : ''}`}>
        <svg className="raid-map__path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {stages.slice(1).map((stage, i) => {
            const from = position(i, stages.length);
            const to = position(i + 1, stages.length);
            return (
              <line
                key={stage.code}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                vectorEffect="non-scaling-stroke"
                className={stages[i].cleared ? 'raid-map__seg raid-map__seg--done' : 'raid-map__seg'}
              />
            );
          })}
        </svg>

        {stages.map((stage, i) => {
          const { x, y } = position(i, stages.length);
          const totalDps = defense?.totalDps ?? 5;
          const underpowered = !stage.locked && !stage.cleared && totalDps < (stage.requiredDps ?? 5);
          const stateClass = stage.cleared ? 'cleared' : stage.locked ? 'locked' : 'available';
          const classes = ['raid-pin', `raid-pin--${stateClass}`];
          if (underpowered) classes.push('raid-pin--underpowered');
          if (stage.inProgress) classes.push('raid-pin--running');
          if (selectedCode === stage.code) classes.push('raid-pin--selected');
          return (
            <button
              key={stage.code}
              type="button"
              className={classes.join(' ')}
              style={{ left: `${x}%`, top: `${y}%` }}
              onClick={() => selectRaid(stage.code)}
              aria-pressed={selectedCode === stage.code}
            >
              <span className="raid-pin__disc">{discContent(stage, i === stages.length - 1)}</span>
              <span className="raid-pin__label">
                Raid {stage.sequence} · {stage.name}
                {!stage.cleared && stage.requiredDps ? ` (${stage.requiredDps} dps)` : ''}
              </span>
            </button>
          );
        })}
      </div>

      <ul className="raid-legend">
        <li className="raid-legend__item raid-legend__item--cleared">Cleared</li>
        <li className="raid-legend__item raid-legend__item--available">Available</li>
        <li className="raid-legend__item raid-legend__item--locked">Locked</li>
      </ul>
    </div>
  );
}
