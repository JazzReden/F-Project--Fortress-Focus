// Renders the input form for adding a new study subject.
import React, { useState } from 'react';
import AddBtn from './AddBtn';

export default function SubjectForm({ onAdd, disabled }) {
  const [name, setName] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const added = await onAdd(name);
    if (added) {
      setName('');
    }
  }

  return (
    <form className="st-subject-form" onSubmit={handleSubmit}>
      <label htmlFor="st-new-subject" className="st-sr-only">
        New subject name
      </label>
      <input
        id="st-new-subject"
        type="text"
        className="st-input"
        placeholder="Add a subject (e.g., Data Structures)"
        value={name}
        onChange={(event) => setName(event.target.value)}
        disabled={disabled}
      />
      <AddBtn disabled={disabled} />
    </form>
  );
}
