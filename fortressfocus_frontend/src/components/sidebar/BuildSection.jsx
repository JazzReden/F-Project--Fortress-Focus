import React from 'react';
import { useGame } from '../../context/GameContext';
import { getBuildingsByCategory } from '../../data/gameData';
import Icon from '../layout/Icon';
import BuildCard from './BuildCard';

/** One build menu section: a clickable category title plus its unlocked building cards. */
export default function BuildSection({ category }) {
  const { dispatch } = useGame();
  const buildings = getBuildingsByCategory(category.id).filter((b) => !b.locked);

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

      {buildings.map((building) => (
        <BuildCard key={building.id} building={building} />
      ))}
    </section>
  );
}
