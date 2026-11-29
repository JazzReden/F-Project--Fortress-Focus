import React from 'react';
import { useGame } from '../../context/GameContext';
import BuildMenu from './BuildMenu';
import CategoryView from './CategoryView';
import SidebarFooter from './SidebarFooter';

/** Right column: switches between the build menu and a category view, footer always shown. */
export default function Sidebar() {
  const { state } = useGame();
  const isMenu = state.view === 'menu';

  return (
    <aside className="sidebar">
      <div className="sidebar__body">{isMenu ? <BuildMenu /> : <CategoryView categoryId={state.view} />}</div>
      <SidebarFooter categoryId={isMenu ? null : state.view} />
    </aside>
  );
}
