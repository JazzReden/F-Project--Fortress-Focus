import React from 'react';

/** Compact card for a placed building: name on the left, short description on the right. Click selects its tile. */
export default function BuildCard({ building, onSelect }) {
  return (
    <button type="button" className="build-card" onClick={onSelect}>
      <span className="build-card__name">{building.name}</span>
      <span className="build-card__summary">{building.summary}</span>
    </button>
  );
}
