import React from 'react';
import { useGame } from '../../context/GameContext';
import Icon from '../layout/Icon';
import BuildCard from './BuildCard';

/** One build menu section: a clickable category title plus the buildings you have placed in it. */
export default function BuildSection({ category }) {
  const { state, dispatch } = useGame();
  const placed = state.castle.slots.filter((s) => s.building && s.building.category === category.id);

  return (
    <section className="build-section">
      <button
        type="button"
        className="build-section__header"
        onClick={() => dispatch({ type: 'OPEN_CATEGORY', category: category.id })}
      >
        <span>{category.label}</span>
        <Icon name="chevron" size={8} />
      </button>

      {placed.length === 0 && <p className="sidebar__note">Nothing built yet. Click an empty tile to build.</p>}
      {placed.map((slot) => (
        <BuildCard key={slot.id} building={slot.building} onSelect={() => dispatch({ type: 'SELECT_SLOT', slotId: slot.id })} />
      ))}
    </section>
  );
}
