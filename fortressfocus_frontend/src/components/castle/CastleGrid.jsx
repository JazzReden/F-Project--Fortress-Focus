import React from 'react';
import { useGame } from '../../context/GameContext';
import { CASTLE_SLOTS, getBuilding } from '../../data/gameData';
import BuildingTile from './BuildingTile';

/** Framed 5x3 grid of placed buildings. Tiles of the open sidebar category are highlighted. */
export default function CastleGrid() {
  const { state, dispatch } = useGame();

  return (
    <div className="castle-frame">
      {/* Decorative frame corners */}
      <span className="frame-corner frame-corner--tl" />
      <span className="frame-corner frame-corner--tr" />
      <span className="frame-corner frame-corner--bl" />
      <span className="frame-corner frame-corner--br" />

      <div className="castle-grid">
        {CASTLE_SLOTS.map((slot) => {
          const building = getBuilding(slot.buildingId);
          return (
            <BuildingTile
              key={slot.id}
              slot={slot}
              building={building}
              highlighted={state.view === building.category}
              selected={state.selectedSlotId === slot.id}
              rearranging={state.rearranging}
              onSelect={() => dispatch({ type: 'SELECT_SLOT', slotId: slot.id })}
            />
          );
        })}
      </div>
    </div>
  );
}
