import React from 'react';
import Logo from '../layout/Logo';
import ThemeToggle from '../layout/ThemeToggle';

/** Shared frame for login and register: top bar, form column (children) and art column. */
export default function AuthLayout({ topLink, art, children }) {
  return (
    <div className="auth-page">
      <div className="auth-shell">
        <div className="auth-topbar">
          <Logo />
          <div className="auth-topbar__right">
            {topLink}
            <ThemeToggle />
          </div>
        </div>

        <div className="auth-body">
          <div className="auth-main">{children}</div>
          <aside className="auth-art">{art}</aside>
        </div>
      </div>
    </div>
  );
}
