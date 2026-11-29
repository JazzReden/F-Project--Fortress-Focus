import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import Icon from './Icon';

/** Button that switches between the dark and light theme. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" className="btn btn--small" onClick={toggleTheme} aria-label="Toggle theme">
      <Icon name="theme" size={12} />
      <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}
