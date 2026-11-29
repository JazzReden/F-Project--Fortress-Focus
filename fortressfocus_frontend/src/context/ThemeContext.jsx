import React, { createContext, useContext, useEffect, useReducer } from 'react';

// Theme state: 'dark' (default) or 'light'. Saved to localStorage and applied
// to <html data-theme="..."> so styles.css can switch its variables.

const STORAGE_KEY = 'fortress-focus-theme';
const ThemeContext = createContext(null);

/** Reads the saved theme; falls back to dark if nothing valid is stored. */
function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

/** Reducer for the theme value: TOGGLE flips it, SET assigns it directly. */
function themeReducer(theme, action) {
  switch (action.type) {
    case 'TOGGLE':
      return theme === 'dark' ? 'light' : 'dark';
    case 'SET':
      return action.theme;
    default:
      return theme;
  }
}

/** Provides { theme, toggleTheme, setTheme } to the whole app. */
export function ThemeProvider({ children }) {
  const [theme, dispatch] = useReducer(themeReducer, undefined, getInitialTheme);

  // Whenever the theme changes: apply it to <html> and remember it.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage can be unavailable (private mode); the theme still works.
    }
  }, [theme]);

  const value = {
    theme,
    toggleTheme: () => dispatch({ type: 'TOGGLE' }),
    setTheme: (next) => dispatch({ type: 'SET', theme: next }),
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Hook to read the theme context; must be used inside <ThemeProvider>. */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
