import React from 'react';
import { useGame } from '../../context/GameContext';

/**
 * Sidebar while Rearrange mode is on: shows the two picked tiles and the Rearrange button that
 * performs the swap (or the move, when the second pick is an empty slot of the same category).
 */
export default function RearrangePanel() {
  const { state, rearrange } = useGame();
  const [firstId, secondId] = state.picks;
  const first = state.castle.slots.find((s) => s.id === firstId);
  const second = state.castle.slots.find((s) => s.id === secondId);
  const ready = !!first && !!second;

  let hint = 'Select the building you want to move.';
  if (first && !second) hint = `Now select another ${first.category} building, or an empty ${first.category} tile.`;
  if (ready) hint = second.building ? 'Press Rearrange to swap them.' : 'Press Rearrange to move it to the empty tile.';

  return (
    <div className="build-panel">
      <p className="eyebrow">Rearrange mode</p>
      <h2 className="build-panel__title">Rearrange</h2>
      <p className="build-panel__summary">{hint}</p>
      <p className="build-panel__summary">The Keep and Housing cannot be moved. Only buildings of the same category can swap places.</p>

      <div className="build-panel__cost">
        <span>First</span>
        <span>{first ? first.building.name : 'None'}</span>
      </div>
      <div className="build-panel__cost">
        <span>Second</span>
        <span>{second ? (second.building ? second.building.name : 'Empty tile') : 'None'}</span>
      </div>

      {state.castleError && (
        <p className="build-panel__error" role="alert">
          {state.castleError}
        </p>
      )}

      <button type="button" className="btn btn--block btn--primary" disabled={!ready || state.building} onClick={() => rearrange(firstId, secondId)}>
        {state.building ? 'Rearranging...' : 'Rearrange'}
      </button>
    </div>
  );
}
