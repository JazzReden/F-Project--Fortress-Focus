import React from 'react';
import { useGame } from '../../context/GameContext';
import { CATEGORIES } from '../../data/gameData';
import Icon from '../layout/Icon';

/**
 * "Back to ..." button for a panel opened from a tile. Closes the panel and returns to where the
 * player came from: the Build Menu, or the category list that was open.
 */
export default function BackButton() {
  const { state, dispatch } = useGame();
  const category = CATEGORIES.find((c) => c.id === state.view);
  const label = category ? category.label : 'Build Menu';

  return (
    <button type="button" className="back-button" onClick={() => dispatch({ type: 'CLEAR_SELECTION' })}>
      <Icon name="back" size={10} />
      <span>Back to {label}</span>
    </button>
  );
}
