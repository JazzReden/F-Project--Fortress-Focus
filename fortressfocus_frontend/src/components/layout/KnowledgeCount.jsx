import React from 'react';
import Icon from './Icon';

/** Pill showing the player's knowledge points. */
export default function KnowledgeCount({ count }) {
  return (
    <div className="pill">
      <Icon name="dot" size={8} />
      <span>{count} Knowledge</span>
    </div>
  );
}
