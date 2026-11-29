import React from 'react';

/** Full-width gold submit button; disabled and relabeled while loading. */
export default function SubmitButton({ loading, loadingLabel = 'Please wait...', children }) {
  return (
    <button type="submit" className="btn-gold" disabled={loading}>
      {loading ? loadingLabel : children}
    </button>
  );
}
