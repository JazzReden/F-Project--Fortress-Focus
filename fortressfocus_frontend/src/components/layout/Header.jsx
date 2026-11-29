import React from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS } from '../../data/gameData';
import Logo from './Logo';
import KnowledgeCount from './KnowledgeCount';
import ThemeToggle from './ThemeToggle';
import LogoutButton from './LogoutButton';

/** Top bar: logo, page navigation on the left, status controls on the right. */
export default function Header() {
  const { state, dispatch } = useGame();
  const { user } = useAuth();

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

      <KnowledgeCount count={user ? user.knowledge : state.knowledge} />
      <ThemeToggle />
      <LogoutButton />
    </header>
  );
}
