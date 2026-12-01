import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from './Icon';

/** Signs the player out and returns to the login page. */
export default function LogoutButton() {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);

  /** Runs the logout once; the auth gate swaps to the login page when it finishes. */
  async function handleClick() {
    setBusy(true);
    await logout();
  }

  return (
    <button type="button" className="btn btn--danger btn--small" onClick={handleClick} disabled={busy}>
      <Icon name="logout" size={12} />
      <span>Log-out</span>
    </button>
  );
}
