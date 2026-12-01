import React from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { COST_LABELS, getBuilding } from '../../data/gameData';

// Which balance on the signed-in user pays each cost key.
const BALANCE_KEY = { coins: 'coins', knowledge: 'knowledge', stones: 'stone', woods: 'wood' };

/** Sidebar panel for an empty housing tile: cost, your balance and the Build button. */
export default function BuildSlotPanel() {
  const { state, dispatch, buildHousing } = useGame();
  const { user } = useAuth();
  const cost = state.castle.housingCost;
  const housing = getBuilding('housing');

  const rows = Object.keys(COST_LABELS).filter((key) => cost[key]);
  const canAfford = rows.every((key) => (user[BALANCE_KEY[key]] ?? 0) >= cost[key]);

  return (
    <div className="build-panel">
      <h2 className="build-panel__title">Build Housing</h2>
      <p className="build-panel__summary">{housing.summary}</p>

      <ul className="build-panel__costs">
        {rows.map((key) => {
          const have = user[BALANCE_KEY[key]] ?? 0;
          return (
            <li key={key} className={have < cost[key] ? 'build-panel__cost build-panel__cost--short' : 'build-panel__cost'}>
              <span>{COST_LABELS[key]}</span>
              <span>
                {cost[key]} <span className="build-panel__have">(you have {have})</span>
              </span>
            </li>
          );
        })}
      </ul>

      {state.castleError && (
        <p className="build-panel__error" role="alert">
          {state.castleError}
        </p>
      )}

      <button type="button" className="btn btn--block btn--primary" disabled={!canAfford || state.building} onClick={buildHousing}>
        {state.building ? 'Building...' : canAfford ? 'Build' : 'Not enough materials'}
      </button>
      <button type="button" className="btn btn--block" onClick={() => dispatch({ type: 'SELECT_SLOT', slotId: state.selectedSlotId })}>
        Cancel
      </button>
    </div>
  );
}
