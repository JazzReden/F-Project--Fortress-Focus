import React from 'react';
import Icon from '../layout/Icon';
import CostList from './CostList';

/** Category view row: name and stat, cost list, and an Upgrade/Unlock button (not wired yet). */
export default function BuildingRow({ building }) {
  return (
    <div className={`building-row ${building.locked ? 'building-row--locked' : ''}`}>
      <div className="building-row__info">
        <span className="building-row__name">{building.name}</span>
        <span className="building-row__stat">{building.stat}</span>
      </div>

      <CostList cost={building.cost} />

      <button type="button" className="action-button">
        <Icon name={building.locked ? 'lock' : 'upgrade'} size={12} />
        <span>{building.locked ? 'Unlock' : 'Upgrade'}</span>
      </button>
    </div>
  );
}
