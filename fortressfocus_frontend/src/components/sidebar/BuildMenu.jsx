import React from 'react';
import { CATEGORIES } from '../../data/gameData';
import BuildSection from './BuildSection';

/** Default sidebar view: title plus one section per category. */
export default function BuildMenu() {
  return (
    <div className="build-menu">
      <p className="eyebrow">Homepage</p>
      <h2 className="sidebar__title">Build Menu</h2>

      {CATEGORIES.map((category) => (
        <BuildSection key={category.id} category={category} />
      ))}
    </div>
  );
}
