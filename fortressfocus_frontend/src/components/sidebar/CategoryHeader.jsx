import React from 'react';
import { useGame } from '../../context/GameContext';
import { CATEGORIES } from '../../data/gameData';
import Icon from '../layout/Icon';

/** Top controls of the category view: back button and the category dropdown. */
export default function CategoryHeader({ categoryId }) {
  const { dispatch } = useGame();

  return (
    <div className="category-header">
      <button type="button" className="back-button" onClick={() => dispatch({ type: 'BACK_TO_MENU' })}>
        <Icon name="back" size={10} />
        <span>Back to Build Menu</span>
      </button>

      <label className="category-select">
        <select
          value={categoryId}
          onChange={(e) => dispatch({ type: 'OPEN_CATEGORY', category: e.target.value })}
          aria-label="Category"
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              Category: {c.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={8} />
      </label>
    </div>
  );
}
