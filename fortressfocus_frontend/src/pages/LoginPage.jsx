import React from 'react';
import AuthLayout from '../components/auth/AuthLayout';
import AuthArt from '../components/auth/AuthArt';
import LoginForm from '../components/auth/LoginForm';
import LinkButton from '../components/auth/LinkButton';

/** Login page: login form with a banner placeholder. onSwitch opens the register page. */
export default function LoginPage({ onSwitch }) {
  return (
    <AuthLayout
      topLink={
        <span className="auth-topbar__text">
          New here? <LinkButton onClick={onSwitch}>Create an account</LinkButton>
        </span>
      }
      art={<AuthArt variant="banner" caption="Your Banner awaits!" />}
    >
      <LoginForm onSwitch={onSwitch} />
    </AuthLayout>
  );
}
