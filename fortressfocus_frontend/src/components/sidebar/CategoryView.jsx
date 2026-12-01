import React, { useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { CATEGORIES } from '../../data/gameData';
import CategoryHeader from './CategoryHeader';
import BuildingRow from './BuildingRow';

/** Sidebar view for one category: header controls and the buildings you placed in it. */
export default function CategoryView({ categoryId }) {
  const { state, dispatch } = useGame();
  const category = CATEGORIES.find((c) => c.id === categoryId);
  const placed = state.castle.slots.filter((s) => s.building && s.building.category === categoryId);

  // Pressing Escape returns to the build menu; the listener is removed on cleanup.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') dispatch({ type: 'BACK_TO_MENU' });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  return (
    <div className="category-view">
      <CategoryHeader categoryId={categoryId} />
      <p className="section-label">{category.label} Buildings</p>

      {placed.length === 0 && <p className="sidebar__note">Nothing built yet. Click an empty tile to build.</p>}
      {placed.map((slot) => (
        <BuildingRow key={slot.id} building={slot.building} onSelect={() => dispatch({ type: 'SELECT_SLOT', slotId: slot.id })} />
      ))}
    </div>
  );
}
