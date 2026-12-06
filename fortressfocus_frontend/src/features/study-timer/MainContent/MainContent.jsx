// Combines the subject management panel on the left with the static Tome panel on the right.
import React from 'react';
import SubjectForm from './SubjectForm/SubjectForm';
import SubjectList from './SubjectList/SubjectList';
import Tome from './Tome';

export default function MainContent({
  subjects,
  selectedSubjectId,
  editingId,
  errorMessage,
  onAdd,
  onSelect,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  disabled,
}) {
  return (
    <div className="st-main-grid">
      <section className="st-panel" aria-label="Study subjects">
        <span className="st-corner st-corner--tl" />
        <span className="st-corner st-corner--tr" />
        <span className="st-corner st-corner--bl" />
        <span className="st-corner st-corner--br" />

        <div>
          <p className="st-eyebrow">Study Hall</p>
          <h1 className="st-heading">Choose a Subject</h1>
        </div>

        <SubjectForm onAdd={onAdd} disabled={disabled} />

        {errorMessage && (
          <p className="st-error" role="alert">
            {errorMessage}
          </p>
        )}

        <SubjectList
          subjects={subjects}
          selectedSubjectId={selectedSubjectId}
          editingId={editingId}
          onSelect={onSelect}
          onEdit={onEdit}
          onSave={onSave}
          onCancel={onCancel}
          onDelete={onDelete}
          disabled={disabled}
        />
      </section>

      <Tome />
    </div>
  );
}
