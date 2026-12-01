import React from 'react';
import { useGame } from '../../context/GameContext';
import BuildMenu from './BuildMenu';
import CategoryView from './CategoryView';
import BuildSlotPanel from './BuildSlotPanel';
import BuildingPanel from './BuildingPanel';
import RearrangePanel from './RearrangePanel';
import StoredBuildingPanel from './StoredBuildingPanel';
import SidebarFooter from './SidebarFooter';

/** Right column: panel for the selected tile, else the placed-buildings menu or a category view; footer always shown. */
export default function Sidebar() {
  const { state } = useGame();
  const isMenu = state.view === 'menu';
  const selectedSlot = state.castle?.slots.find((s) => s.id === state.selectedSlotId);

  const selectedStored = state.castle?.stored.find((b) => b.storedId === state.selectedStoredId);

  // A selected tile wins: empty tile -> build panel, placed building -> its panel.
  let body;
  if (!state.castle) body = <p className="sidebar__note">Loading your castle...</p>;
  else if (state.rearranging) body = <RearrangePanel />;
  else if (selectedStored) body = <StoredBuildingPanel stored={selectedStored} />;
  else if (selectedSlot && !selectedSlot.building && selectedSlot.canBuild) body = <BuildSlotPanel slot={selectedSlot} />;
  else if (selectedSlot?.building) body = <BuildingPanel building={selectedSlot.building} />;
  else if (isMenu) body = <BuildMenu />;
  else body = <CategoryView categoryId={state.view} />;

  return (
    <aside className="sidebar">
      <div className="sidebar__body">{body}</div>
      <SidebarFooter categoryId={isMenu ? null : state.view} />
    </aside>
  );
}
