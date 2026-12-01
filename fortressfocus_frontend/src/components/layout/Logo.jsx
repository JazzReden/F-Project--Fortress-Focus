import React from 'react';
import { uiIcon } from '../../data/icons';

/** Logo shown at the left of the header: emblem plus the two-line name. */
export default function Logo() {
  return (
    <div className="logo">
      <img className="logo__mark" src={uiIcon('logo')} width={30} height={30} alt="" />
      <div className="logo__text">
        <span>Fortress</span>
        <span>Focus</span>
      </div>
    </div>
  );
}
