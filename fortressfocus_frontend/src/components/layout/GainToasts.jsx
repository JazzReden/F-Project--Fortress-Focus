import React from 'react';
import { useGame } from '../../context/GameContext';
import Icon from './Icon';

/** Small notices under the header confirming what production just added ("+10 Wood"). They fade by themselves. */
export default function GainToasts() {
  const { state } = useGame();
  if (state.gains.length === 0) return null;

  return (
    <div className="gain-toasts" role="status" aria-live="polite">
      {state.gains.map((gain) => (
        <div key={gain.id} className="gain-toast">
          <span className="gain-toast__title">Gathered</span>
          {gain.stone > 0 && (
            <span className="gain-toast__item">
              <Icon name="stone" size={14} />+{gain.stone} Stone
            </span>
          )}
          {gain.wood > 0 && (
            <span className="gain-toast__item">
              <Icon name="wood" size={14} />+{gain.wood} Wood
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
