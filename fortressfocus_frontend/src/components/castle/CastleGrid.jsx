import React from 'react';
import { useGame } from '../../context/GameContext';
import BuildingTile from './BuildingTile';

/** Framed 5x3 grid drawn from the signed-in account's castle. Also drives the tile picks in Rearrange mode. */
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
    const first = castle.slots.find((s) => s.id === state.picks[0]);
    body = (
      <div className="castle-grid">
        {castle.slots.map((slot) => {
          // In Rearrange mode: picked tiles are selected, valid second picks are highlighted.
          const picked = state.picks.includes(slot.id);
          const target = !!first && !picked && slot.category === first.category;
          const pickable = slot.category !== 'core' && (slot.building ? true : target);
          return (
            <BuildingTile
              key={slot.id}
              slot={slot}
              highlighted={state.rearranging ? target : !!slot.building && state.view === slot.building.category}
              selected={state.rearranging ? picked : state.selectedSlotId === slot.id}
              rearranging={state.rearranging}
              unavailable={state.rearranging && !pickable}
              onSelect={() =>
                dispatch(state.rearranging ? { type: 'PICK_SLOT', slotId: slot.id } : { type: 'SELECT_SLOT', slotId: slot.id })
              }
            />
          );
        })}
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
