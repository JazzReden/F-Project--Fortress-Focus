import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { ApiError } from '../api/client';
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from '../api/authApi';

// Who is signed in.
//   status 'checking'      asking the backend if a session already exists
//   status 'anonymous'     nobody signed in (show login / register)
//   status 'authenticated' user is set (show the app)

const AuthContext = createContext(null);

const initialState = { status: 'checking', user: null };

/** Reducer for the sign-in state. */
function authReducer(state, action) {
  switch (action.type) {
    case 'SESSION_CHECKED':
      return action.user
        ? { status: 'authenticated', user: action.user }
        : { status: 'anonymous', user: null };
    case 'LOGGED_IN':
      return { status: 'authenticated', user: action.user };
    case 'MATERIALS_UPDATED':
      // Fresh balances from the backend (e.g. after building); the header reads them from here.
      return state.user ? { ...state, user: { ...state.user, ...action.materials } } : state;
    case 'LOGGED_OUT':
      return { status: 'anonymous', user: null };
    default:
      return state;
  }
}

/** Provides { status, user, login, register, logout, updateMaterials } to the app. */
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // On first load, ask the backend whether the browser already has a session.
  useEffect(() => {
    let cancelled = false; // ignore the answer if the component unmounts first
    fetchCurrentUser()
      .then((user) => {
        if (!cancelled) dispatch({ type: 'SESSION_CHECKED', user });
      })
      .catch(() => {
        if (!cancelled) dispatch({ type: 'SESSION_CHECKED', user: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Signs in. Throws an ApiError on failure so the form can show it. */
  const login = useCallback(async (credentials) => {
    const user = await loginUser(credentials);
    dispatch({ type: 'LOGGED_IN', user });
  }, []);

  /** Creates the account, then signs in with the same credentials. */
  const register = useCallback(
    async ({ username, email, password }) => {
      await registerUser({ username, email, password });
      try {
        await login({ email, password, rememberMe: false });
      } catch {
        // Account exists but the automatic sign-in failed; the user can log in by hand.
        throw new ApiError(0, 'Your account was created. Please log in.');
      }
    },
    [login]
  );

  /** Ends the session; the login page shows even if the request fails. */
  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      dispatch({ type: 'LOGGED_OUT' });
    }
  }, []);

  /** Replaces the balances of the signed-in user with the ones the backend returned. */
  const updateMaterials = useCallback((materials) => {
    dispatch({ type: 'MATERIALS_UPDATED', materials });
  }, []);

  return <AuthContext.Provider value={{ ...state, login, register, logout, updateMaterials }}>{children}</AuthContext.Provider>;
}

/** Hook to read auth state and actions; must be used inside <AuthProvider>. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
