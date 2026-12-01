import React from 'react';
import { useGame } from '../../context/GameContext';
import { CATEGORIES } from '../../data/gameData';

/** Pinned bottom of the sidebar: category description (when open) and the Rearrange toggle (Cancel while the mode is on). */
export default function SidebarFooter({ categoryId }) {
  const { state, dispatch } = useGame();
  const category = CATEGORIES.find((c) => c.id === categoryId);

  return (
    <div className="sidebar__footer">
      {category && <p className="sidebar__note">{category.description}</p>}

      <button
        type="button"
        className={`btn btn--block ${state.rearranging ? 'btn--active' : ''}`}
        aria-pressed={state.rearranging}
        onClick={() => dispatch({ type: 'TOGGLE_REARRANGE' })}
      >
        {state.rearranging ? 'Cancel' : 'Rearrange'}
      </button>
    </div>
  );
}
