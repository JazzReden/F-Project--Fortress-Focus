import React from 'react';
import MainContent from '../components/castle/MainContent';
import Sidebar from '../components/sidebar/Sidebar';

/** Castle page layout: castle on the left, sidebar on the right. */
export default function CastlePage() {
  return (
    <div className="castle-page">
      <MainContent />
      <Sidebar />
    </div>
  );
}
