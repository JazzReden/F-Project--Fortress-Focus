import React from 'react';
import { useGame } from '../../context/GameContext';
import { CATEGORIES } from '../../data/gameData';
import BuildSection from './BuildSection';
import BuildCard from './BuildCard';

/** Default sidebar view: only the buildings currently placed in your castle, grouped by category. */
export default function BuildMenu() {
  const { state, dispatch } = useGame();
  const core = state.castle.slots.filter((s) => s.building && s.building.category === 'core');

  return (
    <div className="build-menu">
      <p className="eyebrow">Homepage</p>
      <h2 className="sidebar__title">Build Menu</h2>

      <section className="build-section">
        <p className="section-label">Castle</p>
        {core.map((slot) => (
          <BuildCard key={slot.id} building={slot.building} onSelect={() => dispatch({ type: 'SELECT_SLOT', slotId: slot.id })} />
        ))}
      </section>

      {CATEGORIES.map((category) => (
        <BuildSection key={category.id} category={category} />
      ))}
    </div>
  );
}
