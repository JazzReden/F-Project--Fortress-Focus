import React from 'react';
import { useGame } from '../context/GameContext';
import Icon from '../components/layout/Icon';

/** Temporary "coming soon" page used by the pages that are not built yet, with a way back to the castle. */
export default function PlaceholderPage({ title }) {
  const { dispatch } = useGame();

  return (
    <main className="page-placeholder">
      <button type="button" className="back-button" onClick={() => dispatch({ type: 'NAVIGATE', page: 'castle' })}>
        <Icon name="back" size={10} />
        <span>Back to Castle</span>
      </button>
      <h2>{title}</h2>
      <p>Coming soon.</p>
    </main>
  );
}
