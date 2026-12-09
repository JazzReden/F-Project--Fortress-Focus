import React from 'react';
import BuildingIcon from '../castle/BuildingIcon';

/**
 * Compact top of a building panel: a small icon (the same size as the Build Menu cards), the building
 * type in small letters, the name, and an optional action (e.g. the Unequip button) on the right.
 * Keeping the action here means it never scrolls out of view.
 */
export default function PanelHeader({ code, type, name, action }) {
  return (
    <div className="panel-header">
      <BuildingIcon code={code} size={36} />
      <div className="panel-header__text">
        <p className="eyebrow">{type}</p>
        <h2 className="panel-header__name">{name}</h2>
      </div>
      {action}
    </div>
  );
}
