import React from 'react';
import BuildingIcon from '../castle/BuildingIcon';

/** Compact card for a placed building: picture and name on the left, short description on the right. Click selects its tile. */
export default function BuildCard({ building, onSelect }) {
  return (
    <button type="button" className="build-card" onClick={onSelect}>
      <BuildingIcon code={building.code} size={36} />
      <span className="build-card__name">{building.name}</span>
      <span className="build-card__summary">{building.summary}</span>
    </button>
  );
}
