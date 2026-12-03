// Wraps the Begin Quest button and displays a friendly error if no subject is selected.
import React from 'react';
import Beginbtn from './Beginbtn';

export default function BeginQuest({ onBegin, questError, disabled }) {
  return (
    <div className="st-begin-wrap">
      <Beginbtn onClick={onBegin} disabled={disabled} />
      {questError && (
        <p className="st-error" role="alert">
          {questError}
        </p>
      )}
    </div>
  );
}
