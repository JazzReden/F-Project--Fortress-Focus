import React from 'react';
import AuthLayout from '../components/auth/AuthLayout';
import AuthArt from '../components/auth/AuthArt';
import RegisterForm from '../components/auth/RegisterForm';
import LinkButton from '../components/auth/LinkButton';

/** Register page: register form with a star placeholder. onSwitch opens the login page. */
export default function RegisterPage({ onSwitch }) {
  return (
    <AuthLayout
      topLink={
        <span className="auth-pill">
          Already an adventurer? <LinkButton onClick={onSwitch}>Log in</LinkButton>
        </span>
      }
      art={<AuthArt variant="star" caption="Grow both the Castle and Academics" />}
    >
      <RegisterForm onSwitch={onSwitch} />
    </AuthLayout>
  );
}
