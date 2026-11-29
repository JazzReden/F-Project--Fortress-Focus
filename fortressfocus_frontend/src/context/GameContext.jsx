import React, { createContext, useContext, useReducer } from 'react';
import { INITIAL_KNOWLEDGE } from '../data/gameData';

// Shared UI/game state, updated through one reducer.
//   page           which header page is showing
//   view           sidebar view: 'menu' or a category id ('defense' | 'resource' | 'special')
//   selectedSlotId castle tile the player clicked (or null)
//   rearranging    true while the Rearrange mode is on
//   knowledge      knowledge points shown in the header

const GameContext = createContext(null);

const initialState = {
  page: 'castle',
  view: 'menu',
  selectedSlotId: null,
  rearranging: false,
  knowledge: INITIAL_KNOWLEDGE,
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
    default:
      return state;
  }
}

/** Provides { state, dispatch } to the whole app. */
export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  return <GameContext.Provider value={{ state, dispatch }}>{children}</GameContext.Provider>;
}

/** Hook to read game state and dispatch actions; must be used inside <GameProvider>. */
export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}
