import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { INITIAL_KNOWLEDGE } from '../data/gameData';
import { useAuth } from './AuthContext';
import { buildBuilding, fetchCastle, rearrangeBuildings } from '../api/castleApi';

// Shared UI/game state, updated through one reducer.
//   page           which header page is showing
//   view           sidebar view: 'menu' or a category id ('defense' | 'resource' | 'special')
//   selectedSlotId castle tile the player clicked (or null)
//   rearranging    true while the Rearrange mode is on
//   picks          slot ids chosen in Rearrange mode: [first] or [first, second]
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
  picks: [],
  knowledge: INITIAL_KNOWLEDGE,
  castle: null,
  castleStatus: 'loading',
  castleError: '',
  building: false,
};

/**
 * Rearrange picking rules. Core slots (Keep, Housing) cannot be picked. The first pick must hold a
 * building. The second pick must be in the same category (a building to swap with, or an empty
 * slot to move into). Clicking the first pick again clears it; a pick from another category restarts.
 */
function nextPicks(state, slotId) {
  const slots = state.castle.slots;
  const slot = slots.find((s) => s.id === slotId);
  if (!slot || slot.category === 'core') return state.picks;
  const first = slots.find((s) => s.id === state.picks[0]);

  if (!first) return slot.building ? [slotId] : [];
  if (slotId === first.id) return [];
  if (slot.category !== first.category) return slot.building ? [slotId] : state.picks;
  return [first.id, slotId];
}

/** Reducer: every state change in the app is one of these actions. */
function gameReducer(state, action) {
  switch (action.type) {
    case 'NAVIGATE':
      // Changing page resets the castle UI.
      return { ...state, page: action.page, view: 'menu', selectedSlotId: null, rearranging: false, picks: [] };
    case 'OPEN_CATEGORY':
      return { ...state, view: action.category };
    case 'BACK_TO_MENU':
      return { ...state, view: 'menu' };
    case 'SELECT_SLOT':
      // Clicking the selected tile again deselects it.
      return { ...state, selectedSlotId: state.selectedSlotId === action.slotId ? null : action.slotId };
    case 'CLEAR_SELECTION':
      return { ...state, selectedSlotId: null, castleError: '' };
    case 'TOGGLE_REARRANGE':
      // Entering or leaving the mode clears any tile selection and picks.
      return { ...state, rearranging: !state.rearranging, selectedSlotId: null, picks: [], castleError: '' };
    case 'PICK_SLOT':
      return { ...state, picks: nextPicks(state, action.slotId), castleError: '' };
    case 'REARRANGE_DONE':
      return { ...state, building: false, castle: action.castle, rearranging: false, picks: [], castleError: '' };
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

/** Provides { state, dispatch, loadCastle, build, rearrange } to the whole app. */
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

  /** Builds `code` in `slotId`. The backend charges the account; we show what it returns. */
  const build = useCallback(
    async (slotId, code) => {
      dispatch({ type: 'BUILD_STARTED' });
      try {
        const castle = await buildBuilding(slotId, code);
        dispatch({ type: 'BUILD_DONE', castle });
        updateMaterials(castle.materials);
      } catch (err) {
        dispatch({ type: 'BUILD_FAILED', message: err.message || 'Could not build.' });
      }
    },
    [updateMaterials]
  );

  /** Swaps (or moves) the two picked slots. Free; the backend returns the new castle. */
  const rearrange = useCallback(async (fromSlotId, toSlotId) => {
    dispatch({ type: 'BUILD_STARTED' });
    try {
      const castle = await rearrangeBuildings(fromSlotId, toSlotId);
      dispatch({ type: 'REARRANGE_DONE', castle });
    } catch (err) {
      dispatch({ type: 'BUILD_FAILED', message: err.message || 'Could not rearrange.' });
    }
  }, []);

  return (
    <GameContext.Provider value={{ state, dispatch, loadCastle, build, rearrange }}>{children}</GameContext.Provider>
  );
}

/** Hook to read game state and dispatch actions; must be used inside <GameProvider>. */
export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}
