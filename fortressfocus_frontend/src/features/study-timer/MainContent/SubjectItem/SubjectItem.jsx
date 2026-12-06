// Renders a single subject row with select, inline edit, save, cancel, and delete controls.
import React, { useState } from 'react';
import EditBtn from './EditBtn';
import DeleteBtn from './DeleteBtn';
import CheckBtn from './CheckBtn';
import CancelBtn from './CancelBtn';

export default function SubjectItem({
  subject,
  isSelected,
  isEditing,
  onSelect,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  disabled,
}) {
  const [draftName, setDraftName] = useState(subject.name);

  function startEditing() {
    setDraftName(subject.name);
    onEdit(subject.id);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSave(subject.id, draftName);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    }
  }

  return (
    <li className={`st-subject-item ${isSelected ? 'st-subject-item--selected' : ''}`}>
      {isEditing ? (
        <>
          <label htmlFor={`st-edit-${subject.id}`} className="st-sr-only">
            Edit subject name
          </label>
          <input
            id={`st-edit-${subject.id}`}
            type="text"
            className="st-input"
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            autoFocus
          />
          <div className="st-subject-actions">
            <CheckBtn onClick={() => onSave(subject.id, draftName)} disabled={disabled} />
            <CancelBtn onClick={onCancel} disabled={disabled} />
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            className="st-subject-select"
            onClick={() => onSelect(subject.id)}
            aria-pressed={isSelected}
          >
            {subject.name}
          </button>
          <div className="st-subject-actions">
            <EditBtn onClick={startEditing} disabled={disabled} />
            <DeleteBtn onClick={() => onDelete(subject.id)} disabled={disabled} />
          </div>
        </>
      )}
    </li>
  );
}
