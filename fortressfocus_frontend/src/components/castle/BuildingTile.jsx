import React from 'react';
import BuildingIcon from './BuildingIcon';

// What an empty slot is for, shown under the "+" so players know what goes where.
// The empty 'core' slot takes the second Housing.
const SLOT_LABELS = { core: 'Housing', defense: 'Defense', resource: 'Resource', special: 'Special' };

/**
 * One castle grid cell. A placed building shows its picture and name; an empty core slot is a clickable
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
      {building ? (
        <>
          <BuildingIcon code={building.code} size={slot.rowSpan > 1 ? 128 : 88} />
          <span className="tile__name">{building.name}</span>
          {building.maxLevel > 1 && <span className="tile__level">Lv {building.level}</span>}
        </>
      ) : (
        <>
          {buildable && !rearranging && <span className="tile__plus">+</span>}
          <span className="tile__slot-label">{SLOT_LABELS[slot.category] || slot.category} Slot</span>
        </>
      )}
    </button>
  );
}
