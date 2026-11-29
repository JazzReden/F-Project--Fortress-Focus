import React from 'react';

/** Compact build menu card: name on the left, short description on the right. */
export default function BuildCard({ building }) {
  return (
    <div className="build-card">
      <span className="build-card__name">{building.name}</span>
      <span className="build-card__summary">{building.summary}</span>
    </div>
  );
}
