import React from 'react';
import { useGame } from '../../context/GameContext';
import Icon from '../layout/Icon';

/** One stage's status, in a few words, under its name. */
function statusLine(stage) {
  if (stage.inProgress) return 'In progress';
  if (stage.locked) return stage.lockedReason;
  if (stage.cleared) return stage.timesCleared > 1 ? `Cleared x${stage.timesCleared}` : 'Cleared';
  return `${stage.entryKnowledge > 0 ? `${stage.entryKnowledge} Knowledge to enter` : 'Free to enter'}`;
}

/**
 * The Levels page's main view: every raid stage in order, connected by a dashed path like a
 * world map. A locked stage shows why; a cleared one shows how many times; the one in progress
 * is highlighted. Clicking a stage selects it so RaidPanel can show its details.
 */
export default function RaidTrail({ stages }) {
  const { state, selectRaid } = useGame();

  return (
    <div className="raid-trail">
      {stages.map((stage, i) => {
        const selected = state.selectedRaidCode === stage.code;
        const classes = ['raid-node'];
        if (stage.locked) classes.push('raid-node--locked');
        if (stage.cleared) classes.push('raid-node--cleared');
        if (stage.inProgress) classes.push('raid-node--active');
        if (selected) classes.push('raid-node--selected');

        return (
          <div className="raid-trail__row" key={stage.code}>
            {i > 0 && <span className="raid-trail__link" aria-hidden="true" />}
            <button type="button" className={classes.join(' ')} onClick={() => selectRaid(stage.code)}>
              <span className="raid-node__badge">
                {stage.locked ? <Icon name="lock" size={14} /> : stage.cleared ? '✓' : stage.sequence}
              </span>
              <span className="raid-node__info">
                <span className="raid-node__name">{stage.name}</span>
                <span className="raid-node__status">{statusLine(stage)}</span>
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
