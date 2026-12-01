import React from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { COST_LABELS } from '../../data/gameData';

// Which balance on the signed-in user pays each cost key.
const BALANCE_KEY = { coins: 'coins', knowledge: 'knowledge', stones: 'stone', woods: 'wood' };

/** One buildable option: name, summary, each cost against your balance, and a Build button. */
function OptionCard({ option, slotId }) {
  const { state, build } = useGame();
  const { user } = useAuth();
  const keys = Object.keys(COST_LABELS).filter((key) => option.cost[key]);
  const affordable = keys.every((key) => (user[BALANCE_KEY[key]] ?? 0) >= option.cost[key]);
  const disabled = !!option.lockedReason || !affordable || state.building;

  let label = 'Build';
  if (state.building) label = 'Building...';
  else if (option.lockedReason) label = option.lockedReason;
  else if (!affordable) label = 'Not enough materials';

  return (
    <div className="build-panel__option">
      <h3 className="build-panel__name">{option.name}</h3>
      <p className="build-panel__summary">{option.summary}</p>

      {keys.length === 0 ? (
        <p className="build-panel__free">Free</p>
      ) : (
        <ul className="build-panel__costs">
          {keys.map((key) => {
            const have = user[BALANCE_KEY[key]] ?? 0;
            return (
              <li key={key} className={have < option.cost[key] ? 'build-panel__cost build-panel__cost--short' : 'build-panel__cost'}>
                <span>{COST_LABELS[key]}</span>
                <span>
                  {option.cost[key]} <span className="build-panel__have">(you have {have})</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <button type="button" className="btn btn--block btn--primary" disabled={disabled} onClick={() => build(slotId, option.code)}>
        {label}
      </button>
    </div>
  );
}

/** Sidebar panel for an empty tile: everything that fits that slot's category, with costs and Build buttons. */
export default function BuildSlotPanel({ slot }) {
  const { state, dispatch } = useGame();
  const options = state.castle.options.filter((o) => o.category === slot.category);

  return (
    <div className="build-panel">
      <p className="eyebrow">Empty {slot.category} slot</p>
      <h2 className="build-panel__title">Build</h2>

      {state.castleError && (
        <p className="build-panel__error" role="alert">
          {state.castleError}
        </p>
      )}

      {options.map((option) => (
        <OptionCard key={option.code} option={option} slotId={slot.id} />
      ))}

      <button type="button" className="btn btn--block" onClick={() => dispatch({ type: 'SELECT_SLOT', slotId: slot.id })}>
        Cancel
      </button>
    </div>
  );
}
