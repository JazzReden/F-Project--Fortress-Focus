import React, { useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GameProvider, useGame } from './context/GameContext';
import { NAV_ITEMS } from './data/gameData';
import Header from './components/layout/Header';
import AuthPage from './pages/AuthPage';
import CastlePage from './pages/CastlePage';
import StudyTimerPage from './pages/StudyTimerPage';
import BreweryPage from './pages/BreweryPage';
import DefensePage from './pages/DefensePage';
import LevelsPage from './pages/LevelsPage';

/** Maps a nav id to its page component. */
const PAGES = {
  castle: CastlePage,
  timer: StudyTimerPage,
  brewery: BreweryPage,
  defense: DefensePage,
  levels: LevelsPage,
};

/** Header plus the current page. Only rendered when signed in. */
function AppShell() {
  const { state } = useGame();
  const Page = PAGES[state.page];

  // Keep the browser tab title in sync with the current page.
  useEffect(() => {
    const item = NAV_ITEMS.find((n) => n.id === state.page);
    document.title = item ? `${item.label} | Fortress Focus` : 'Fortress Focus';
  }, [state.page]);

  return (
    <div className="app">
      <Header />
      <Page />
    </div>
  );
}
  /*Skip Login*/
// Dev only: set VITE_SKIP_LOGIN=true in .env.local to go straight to the castle.
  const SKIP_LOGIN = import.meta.env?.VITE_SKIP_LOGIN === 'true';

/** Shows a loading note, the login/register pages, or the app, depending on sign-in status. */
function AuthGate() {
  const { status } = useAuth();

  if (SKIP_LOGIN) {
    return (
        <GameProvider>
          <AppShell />
        </GameProvider>
    );
  }

  if (status === 'checking') return <div className="auth-loading">Checking your session...</div>;
  if (status === 'anonymous') return <AuthPage />;

  // GameProvider lives here so game state resets after logging out.
  return (
    <GameProvider>
      <AppShell />
    </GameProvider>
  );
}

/** Root component: theme and auth providers around the gate. */
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </ThemeProvider>
  );
}

/*
Auth logim register
<ThemeProvider>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </ThemeProvider>

 */
