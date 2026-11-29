import React, { useEffect, useState } from 'react';
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';

/** Chooses between the login and register pages while nobody is signed in. */
export default function AuthPage() {
  const [screen, setScreen] = useState('login'); // 'login' | 'register'

  // Keep the browser tab title in sync with the screen.
  useEffect(() => {
    document.title = `${screen === 'login' ? 'Log in' : 'Create account'} | Fortress Focus`;
  }, [screen]);

  return screen === 'login' ? (
    <LoginPage onSwitch={() => setScreen('register')} />
  ) : (
    <RegisterPage onSwitch={() => setScreen('login')} />
  );
}
