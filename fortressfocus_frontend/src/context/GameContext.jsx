import React, { createContext, useCallback, useContext, useEffect, useReducer, useRef } from 'react';
import { INITIAL_KNOWLEDGE } from '../data/gameData';
import { useAuth } from './AuthContext';
import { buildBuilding, equipBuilding, fetchCastle, rearrangeBuildings, unequipBuilding, upgradeBuilding } from '../api/castleApi';

// Shared UI/game state, updated through one reducer.
//   page             which header page is showing
//   view             sidebar view: 'menu' or a category id ('defense' | 'resource' | 'special')
//   selectedSlotId   castle tile the player clicked (or null)
//   selectedStoredId unequipped building picked in the build menu (or null)
//   rearranging      true while the Rearrange mode is on
//   picks            slot ids chosen in Rearrange mode: [first] or [first, second]
//   knowledge        fallback knowledge points (the header normally uses the signed-in user's)
//   castle           the account's castle from the backend (slots, stored, options, production) or null
//   castleStatus     'loading' | 'ready' | 'error'
//   castleError      message to show when loading or building fails
//   building         true while a change request is in flight (disables buttons)
//   gains            recent production payouts shown as "+10 Wood" notices: [{ id, stone, wood }]
//   nextTickAt       time (ms) when the next production payout is due, or null when nothing produces

const GameContext = createContext(null);

const initialState = {
  page: 'castle',
  view: 'menu',
  selectedSlotId: null,
  selectedStoredId: null,
  rearranging: false,
  picks: [],
  knowledge: INITIAL_KNOWLEDGE,
  castle: null,
  castleStatus: 'loading',
  castleError: '',
  building: false,
  gains: [],
  nextTickAt: null,
};

let gainCounter = 0;

/** Stores a castle answer: remembers when the next payout is due and queues a notice if something was paid out. */
function withCastle(state, castle) {
  const p = castle.production;
  const gained = p && (p.gainedStone > 0 || p.gainedWood > 0);
  return {
    ...state,
    castle,
    nextTickAt: p && p.secondsToNext >= 0 ? Date.now() + p.secondsToNext * 1000 : null,
    gains: gained ? [...state.gains, { id: ++gainCounter, stone: p.gainedStone, wood: p.gainedWood }].slice(-4) : state.gains,
  };
}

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
      return { ...state, page: action.page, view: 'menu', selectedSlotId: null, selectedStoredId: null, rearranging: false, picks: [] };
    case 'OPEN_CATEGORY':
      return { ...state, view: action.category };
    case 'BACK_TO_MENU':
      return { ...state, view: 'menu' };
    case 'SELECT_SLOT':
      // Clicking the selected tile again deselects it.
      return { ...state, selectedStoredId: null, selectedSlotId: state.selectedSlotId === action.slotId ? null : action.slotId };
    case 'SELECT_STORED':
      return { ...state, selectedSlotId: null, castleError: '', selectedStoredId: state.selectedStoredId === action.storedId ? null : action.storedId };
    case 'CLEAR_SELECTION':
      return { ...state, selectedSlotId: null, selectedStoredId: null, castleError: '' };
    case 'TOGGLE_REARRANGE':
      // Entering or leaving the mode clears any tile selection and picks.
      return { ...state, rearranging: !state.rearranging, selectedSlotId: null, selectedStoredId: null, picks: [], castleError: '' };
    case 'PICK_SLOT':
      return { ...state, picks: nextPicks(state, action.slotId), castleError: '' };
    case 'CASTLE_LOADING':
      return { ...state, castleStatus: 'loading', castleError: '' };
    case 'CASTLE_LOADED':
      return { ...withCastle(state, action.castle), castleStatus: 'ready', castleError: '' };
    case 'CASTLE_REFRESHED':
      // Silent minute refresh: replaces the castle but keeps selections and messages as they are.
      return withCastle(state, action.castle);
    case 'RETRY_TICK':
      return { ...state, nextTickAt: Date.now() + 10000 };
    case 'CASTLE_FAILED':
      return { ...state, castleStatus: 'error', castleError: action.message };
    case 'BUILD_STARTED':
      return { ...state, building: true, castleError: '' };
    case 'BUILD_DONE':
      // New castle from the backend; close the build panel.
      return { ...withCastle(state, action.castle), building: false, selectedSlotId: null, selectedStoredId: null, castleError: '' };
    case 'UPGRADE_DONE':
      // Same as a refresh, but also ends the in-flight state; the selected building stays selected.
      return { ...withCastle(state, action.castle), building: false, castleError: '' };
    case 'REARRANGE_DONE':
      return { ...withCastle(state, action.castle), building: false, rearranging: false, picks: [], castleError: '' };
    case 'BUILD_FAILED':
      return { ...state, building: false, castleError: action.message };
    case 'GAIN_EXPIRED':
      return { ...state, gains: state.gains.slice(1) };
    default:
      return state;
  }
}

/** Provides { state, dispatch, loadCastle, build, rearrange, unequip, equip, upgrade } to the whole app. */
export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const { updateMaterials } = useAuth();
  const refreshing = useRef(false);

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

  // Production: when the next payout is due, ask the backend. It pays out every whole minute earned
  // (even after the tab was asleep) and returns the new balances. No clicking needed.
  useEffect(() => {
    if (!state.nextTickAt) return undefined;
    const wait = Math.max(500, state.nextTickAt - Date.now() + 800);
    const timer = setTimeout(async () => {
      if (refreshing.current) return;
      refreshing.current = true;
      try {
        const castle = await fetchCastle();
        dispatch({ type: 'CASTLE_REFRESHED', castle });
        updateMaterials(castle.materials);
      } catch {
        dispatch({ type: 'RETRY_TICK' }); // network hiccup: try again in 10 seconds
      } finally {
        refreshing.current = false;
      }
    }, wait);
    return () => clearTimeout(timer);
  }, [state.nextTickAt, updateMaterials]);

  // Payout notices disappear on their own after a few seconds.
  useEffect(() => {
    if (state.gains.length === 0) return undefined;
    const timer = setTimeout(() => dispatch({ type: 'GAIN_EXPIRED' }), 4000);
    return () => clearTimeout(timer);
  }, [state.gains]);

  /** Runs one change request; the backend answers with the new castle and balances. */
  const run = useCallback(
    async (request, doneType, failMessage) => {
      dispatch({ type: 'BUILD_STARTED' });
      try {
        const castle = await request();
        dispatch({ type: doneType, castle });
        updateMaterials(castle.materials);
      } catch (err) {
        dispatch({ type: 'BUILD_FAILED', message: err.message || failMessage });
      }
    },
    [updateMaterials]
  );

  /** Builds `code` in `slotId`. The backend charges the account. */
  const build = useCallback((slotId, code) => run(() => buildBuilding(slotId, code), 'BUILD_DONE', 'Could not build.'), [run]);

  /** Swaps (or moves) the two picked slots. Free. */
  const rearrange = useCallback((from, to) => run(() => rearrangeBuildings(from, to), 'REARRANGE_DONE', 'Could not rearrange.'), [run]);

  /** Upgrades the building in `slotId` one level; the panel stays open and shows the new level. */
  const upgrade = useCallback((slotId) => run(() => upgradeBuilding(slotId), 'UPGRADE_DONE', 'Could not upgrade.'), [run]);

  /** Takes a defense or resource building off the grid into storage. */
  const unequip = useCallback((slotId) => run(() => unequipBuilding(slotId), 'BUILD_DONE', 'Could not unequip.'), [run]);

  /** Places a stored building (empty slot of its category, or swap with `slotId`). */
  const equip = useCallback((storedId, slotId) => run(() => equipBuilding(storedId, slotId), 'BUILD_DONE', 'Could not place the building.'), [run]);

  return (
    <GameContext.Provider value={{ state, dispatch, loadCastle, build, rearrange, unequip, equip, upgrade }}>{children}</GameContext.Provider>
  );
}

/** Hook to read game state and dispatch actions; must be used inside <GameProvider>. */
export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}
