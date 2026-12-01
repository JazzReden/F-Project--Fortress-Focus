import React from 'react';

/**
 * One castle grid cell. A placed building shows its name; an empty core slot is a clickable
 * "+" build tile for any category (the sidebar then lists what fits).
 */
export default function BuildingTile({ slot, highlighted, selected, rearranging, unavailable, onSelect }) {
  const building = slot.building;
  const buildable = !building && slot.canBuild;
  const classes = [
    'tile',
    highlighted && 'tile--highlight',
    selected && 'tile--selected',
    rearranging && building && 'tile--rearranging',
    !building && 'tile--empty',
    buildable && !rearranging && 'tile--buildable',
    unavailable && 'tile--unavailable',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      style={{ gridColumn: slot.col, gridRow: `${slot.row} / span ${slot.rowSpan || 1}` }}
      disabled={(!building && !buildable) || unavailable}
      aria-label={buildable ? `Build in ${slot.category} slot` : undefined}
      onClick={onSelect}
    >
      {building ? building.name : buildable && !rearranging ? '+' : ''}
    </button>
  );
}
