import React, { useState } from 'react';
import ResourceToggle from './ResourceToggle';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS } from '../../data/gameData';
import Logo from './Logo';
import KnowledgeCount from './KnowledgeCount';
import ResourceBar from './ResourceBar';
import GainToasts from './GainToasts';
import ThemeToggle from './ThemeToggle';
import LogoutButton from './LogoutButton';

/** Top bar: logo, page navigation on the left; resources, knowledge and controls on the right. */
export default function Header() {
  const { state, dispatch } = useGame();
  const { user } = useAuth();
  const [showResources, setShowResources] = useState(true);

  return (
    <header className="header">
      <Logo />

      <nav className="nav" aria-label="Main">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav__item ${state.page === item.id ? 'nav__item--active' : ''}`}
            aria-current={state.page === item.id ? 'page' : undefined}
            onClick={() => dispatch({ type: 'NAVIGATE', page: item.id })}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="header__spacer" />

      {user && (
        <span className="welcome" title={user.email}>
          Welcome, <strong>{user.username}</strong>!
        </span>
      )}
      {user && <ResourceToggle open={showResources} onToggle={() => setShowResources((prev) => !prev)} />}
      {user && showResources && <ResourceBar />}
      <KnowledgeCount count={user ? user.knowledge : state.knowledge} />
      <ThemeToggle />
      <LogoutButton />
      <GainToasts />
    </header>
  );
}
