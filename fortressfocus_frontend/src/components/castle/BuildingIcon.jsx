import React from 'react';
import { buildingIcon } from '../../data/icons';

/** A building's picture, looked up by its catalog code. Falls back to nothing if the file is missing. */
export default function BuildingIcon({ code, size = 48, className = '' }) {
  return (
    <img
      className={`building-icon ${className}`}
      src={buildingIcon(code)}
      width={size}
      height={size}
      alt=""
      draggable="false"
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden';
      }}
    />
  );
}
