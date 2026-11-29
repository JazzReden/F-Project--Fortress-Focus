import React from 'react';

/** One castle grid cell. Shows the building name (image goes here later). */
export default function BuildingTile({ slot, building, highlighted, selected, rearranging, onSelect }) {
  const classes = [
    'tile',
    highlighted && 'tile--highlight',
    selected && 'tile--selected',
    rearranging && 'tile--rearranging',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      style={{ gridColumn: slot.col, gridRow: `${slot.row} / span ${slot.rowSpan || 1}` }}
      onClick={onSelect}
    >
      {building.name}
    </button>
  );
}
