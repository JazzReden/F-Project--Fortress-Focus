// Renders the list of subjects or an empty-state hint when none have been added yet.
import React from 'react';
import SubjectItem from '../SubjectItem/SubjectItem';

export default function SubjectList({
  subjects,
  selectedSubjectId,
  editingId,
  onSelect,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  disabled,
}) {
  if (subjects.length === 0) {
    return <p className="st-muted">No subjects yet. Add your first subject above to begin a quest.</p>;
  }

  return (
    <ul className="st-subject-list">
      {subjects.map((subject) => (
        <SubjectItem
          key={subject.id}
          subject={subject}
          isSelected={subject.id === selectedSubjectId}
          isEditing={subject.id === editingId}
          onSelect={onSelect}
          onEdit={onEdit}
          onSave={onSave}
          onCancel={onCancel}
          onDelete={onDelete}
          disabled={disabled}
        />
      ))}
    </ul>
  );
}
