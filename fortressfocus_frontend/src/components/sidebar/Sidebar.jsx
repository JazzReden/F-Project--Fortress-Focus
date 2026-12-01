import React from 'react';
import { useGame } from '../../context/GameContext';
import BuildMenu from './BuildMenu';
import CategoryView from './CategoryView';
import BuildSlotPanel from './BuildSlotPanel';
import SidebarFooter from './SidebarFooter';

/** Right column: build panel for a selected empty housing tile, else the build menu or a category view; footer always shown. */
export default function Sidebar() {
  const { state } = useGame();
  const isMenu = state.view === 'menu';
  const selectedSlot = state.castle?.slots.find((s) => s.id === state.selectedSlotId);
  const showBuildPanel = !!selectedSlot && !selectedSlot.building && selectedSlot.canBuild;

  return (
    <aside className="sidebar">
      <div className="sidebar__body">{showBuildPanel ? <BuildSlotPanel /> : isMenu ? <BuildMenu /> : <CategoryView categoryId={state.view} />}</div>
      <SidebarFooter categoryId={isMenu ? null : state.view} />
    </aside>
  );
}
