import React from 'react';
import Icon from './Icon';

/** Button that shows or hides the resource bar (coins, stone, wood). */
export default function ResourceToggle({ open, onToggle }) {
  return (
    <button
      type="button"
      className="btn btn--small"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={open ? 'Hide resources' : 'Show resources'}
    >
      <Icon name="chevron" size={12} />
      <span>{open ? 'Hide' : 'Resources'}</span>
    </button>
  );
}