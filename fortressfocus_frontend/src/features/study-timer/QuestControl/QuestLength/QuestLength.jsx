// Displays the quest duration selector with minus and plus controls.
import React from 'react';
import { MAX_MINUTES, MIN_MINUTES } from '../../constants';
import Questbtn from './Questbtn';

export default function QuestLength({ minutes, onDecrease, onIncrease, disabled }) {
  return (
    <div className="st-length-group">
      <span className="st-eyebrow">Quest Length</span>
      <Questbtn
        label="-"
        ariaLabel="Decrease quest length"
        onClick={onDecrease}
        disabled={disabled || minutes <= MIN_MINUTES}
      />
      <span className="st-length-value" aria-live="polite">
        {minutes} min
      </span>
      <Questbtn
        label="+"
        ariaLabel="Increase quest length"
        onClick={onIncrease}
        disabled={disabled || minutes >= MAX_MINUTES}
      />
    </div>
  );
}
