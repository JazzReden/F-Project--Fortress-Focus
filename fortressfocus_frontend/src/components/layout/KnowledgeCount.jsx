import React from 'react';
import Icon from './Icon';

/** Pill showing the player's knowledge points. */
export default function KnowledgeCount({ count }) {
  return (
    <div className="pill">
      <Icon name="knowledge" size={16} />
      <span>{count} Knowledge</span>
    </div>
  );
}
