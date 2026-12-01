import React from 'react';
import BuildingIcon from '../castle/BuildingIcon';

/** Category view row for a placed building: name, level and HP. Click selects its tile. */
export default function BuildingRow({ building, onSelect }) {
  return (
    <button type="button" className="building-row" onClick={onSelect}>
      <BuildingIcon code={building.code} size={36} />
      <div className="building-row__info">
        <span className="building-row__name">{building.name}</span>
        <span className="building-row__stat">
          Level {building.level} &middot; HP {building.hp}/{building.maxHp}{building.statLabel ? ` · ${building.statLabel}` : ''}
        </span>
      </div>
    </button>
  );
}
