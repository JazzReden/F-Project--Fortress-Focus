import React from 'react';
import { useGame } from '../../context/GameContext';
import BuildingTile from './BuildingTile';

/** Framed 5x3 grid drawn from the signed-in account's castle. Tiles of the open sidebar category are highlighted. */
export default function CastleGrid() {
  const { state, dispatch, loadCastle } = useGame();
  const { castle, castleStatus, castleError } = state;

  let body;
  if (castleStatus === 'loading' && !castle) {
    body = <p className="castle-note">Loading your castle...</p>;
  } else if (!castle) {
    body = (
      <div className="castle-note">
        <p>{castleError || 'Could not load your castle.'}</p>
        <button type="button" className="btn" onClick={loadCastle}>
          Try again
        </button>
      </div>
    );
  } else {
    body = (
      <div className="castle-grid">
        {castle.slots.map((slot) => (
          <BuildingTile
            key={slot.id}
            slot={slot}
            highlighted={!!slot.building && state.view === slot.building.category}
            selected={state.selectedSlotId === slot.id}
            rearranging={state.rearranging}
            onSelect={() => dispatch({ type: 'SELECT_SLOT', slotId: slot.id })}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="castle-frame">
      {/* Decorative frame corners */}
      <span className="frame-corner frame-corner--tl" />
      <span className="frame-corner frame-corner--tr" />
      <span className="frame-corner frame-corner--bl" />
      <span className="frame-corner frame-corner--br" />
      {body}
    </div>
  );
}
