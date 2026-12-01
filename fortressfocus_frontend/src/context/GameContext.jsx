import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { INITIAL_KNOWLEDGE } from '../data/gameData';
import { useAuth } from './AuthContext';
import { buildHousing as buildHousingRequest, fetchCastle } from '../api/castleApi';

// Shared UI/game state, updated through one reducer.
//   page           which header page is showing
//   view           sidebar view: 'menu' or a category id ('defense' | 'resource' | 'special')
//   selectedSlotId castle tile the player clicked (or null)
//   rearranging    true while the Rearrange mode is on
//   knowledge      fallback knowledge points (the header normally uses the signed-in user's)
//   castle         the account's castle from the backend (slots, housingCost, ...) or null
//   castleStatus   'loading' | 'ready' | 'error'
//   castleError    message to show when loading or building fails
//   building       true while a Build request is in flight (disables the Build button)

const GameContext = createContext(null);

const initialState = {
  page: 'castle',
  view: 'menu',
  selectedSlotId: null,
  rearranging: false,
  knowledge: INITIAL_KNOWLEDGE,
  castle: null,
  castleStatus: 'loading',
  castleError: '',
  building: false,
};

/** Reducer: every state change in the app is one of these actions. */
function gameReducer(state, action) {
  switch (action.type) {
    case 'NAVIGATE':
      // Changing page resets the castle UI.
      return { ...state, page: action.page, view: 'menu', selectedSlotId: null, rearranging: false };
    case 'OPEN_CATEGORY':
      return { ...state, view: action.category };
    case 'BACK_TO_MENU':
      return { ...state, view: 'menu' };
    case 'SELECT_SLOT':
      // Clicking the selected tile again deselects it.
      return { ...state, selectedSlotId: state.selectedSlotId === action.slotId ? null : action.slotId };
    case 'TOGGLE_REARRANGE':
      return { ...state, rearranging: !state.rearranging };
    case 'CASTLE_LOADING':
      return { ...state, castleStatus: 'loading', castleError: '' };
    case 'CASTLE_LOADED':
      return { ...state, castle: action.castle, castleStatus: 'ready', castleError: '' };
    case 'CASTLE_FAILED':
      return { ...state, castleStatus: 'error', castleError: action.message };
    case 'BUILD_STARTED':
      return { ...state, building: true, castleError: '' };
    case 'BUILD_DONE':
      // New castle from the backend; close the build panel.
      return { ...state, building: false, castle: action.castle, selectedSlotId: null, castleError: '' };
    case 'BUILD_FAILED':
      return { ...state, building: false, castleError: action.message };
    default:
      return state;
  }
}

/** Provides { state, dispatch, loadCastle, buildHousing } to the whole app. */
export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const { updateMaterials } = useAuth();

  /** Fetches the account's castle and syncs the header balances. */
  const loadCastle = useCallback(async () => {
    dispatch({ type: 'CASTLE_LOADING' });
    try {
      const castle = await fetchCastle();
      dispatch({ type: 'CASTLE_LOADED', castle });
      updateMaterials(castle.materials);
    } catch (err) {
      dispatch({ type: 'CASTLE_FAILED', message: err.message || 'Could not load your castle.' });
    }
  }, [updateMaterials]);

  // Load the castle once when the signed-in app mounts.
  useEffect(() => {
    let cancelled = false; // ignore a late answer after unmount (e.g. React StrictMode's second run)
    fetchCastle()
      .then((castle) => {
        if (cancelled) return;
        dispatch({ type: 'CASTLE_LOADED', castle });
        updateMaterials(castle.materials);
      })
      .catch((err) => {
        if (!cancelled) dispatch({ type: 'CASTLE_FAILED', message: err.message || 'Could not load your castle.' });
      });
    return () => {
      cancelled = true;
    };
  }, [updateMaterials]);

  /** Builds the second Housing. The backend charges the account; we show what it returns. */
  const buildHousing = useCallback(async () => {
    dispatch({ type: 'BUILD_STARTED' });
    try {
      const castle = await buildHousingRequest();
      dispatch({ type: 'BUILD_DONE', castle });
      updateMaterials(castle.materials);
    } catch (err) {
      dispatch({ type: 'BUILD_FAILED', message: err.message || 'Could not build Housing.' });
    }
  }, [updateMaterials]);

  return (
    <GameContext.Provider value={{ state, dispatch, loadCastle, buildHousing }}>{children}</GameContext.Provider>
  );
}

/** Hook to read game state and dispatch actions; must be used inside <GameProvider>. */
export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}
