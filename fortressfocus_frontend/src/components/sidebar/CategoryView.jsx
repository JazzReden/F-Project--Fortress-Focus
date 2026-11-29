import React, { useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { CATEGORIES, getBuildingsByCategory } from '../../data/gameData';
import CategoryHeader from './CategoryHeader';
import BuildingRow from './BuildingRow';

/** Sidebar view for one category: header controls and every building in it. */
export default function CategoryView({ categoryId }) {
  const { dispatch } = useGame();
  const category = CATEGORIES.find((c) => c.id === categoryId);
  const buildings = getBuildingsByCategory(categoryId);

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

      {buildings.map((building) => (
        <BuildingRow key={building.id} building={building} />
      ))}
    </div>
  );
}
