import React from 'react';
import { useGame } from '../../context/GameContext';
import { CATEGORIES } from '../../data/gameData';
import BuildSection from './BuildSection';
import BuildCard from './BuildCard';

/** Default sidebar view: only the buildings currently placed in your castle, grouped by category, with unequipped ones at the top. */
export default function BuildMenu() {
  const { state, dispatch } = useGame();
  const core = state.castle.slots.filter((s) => s.building && s.building.category === 'core');

  return (
    <div className="build-menu">
      <p className="eyebrow">Homepage</p>
      <h2 className="sidebar__title">Build Menu</h2>

      {/* Buildings taken off the grid sit at the top so they are noticed; click one to place or swap it.
          The whole section is hidden while nothing is unequipped. */}
      {state.castle.stored.length > 0 && (
        <section className="build-section">
          <p className="section-label">Unequipped</p>
          {state.castle.stored.map((stored) => (
            <BuildCard key={stored.storedId} building={stored} onSelect={() => dispatch({ type: 'SELECT_STORED', storedId: stored.storedId })} />
          ))}
        </section>
      )}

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
