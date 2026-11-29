import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../api/client';
import { validateLogin } from '../../utils/validation';
import TextField from './TextField';
import SubmitButton from './SubmitButton';
import LinkButton from './LinkButton';

/** Login form: heading, fields, remember me, submit. On success the auth gate swaps to the app. */
export default function LoginForm({ onSwitch }) {
  const { login } = useAuth();
  const [values, setValues] = useState({ email: '', password: '', rememberMe: true });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  /** Returns a change handler for one field; also clears that field's error. */
  function handleChange(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setValues((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      setFormError('');
    };
  }

  /** Validates, then signs in; shows the server message if it fails. */
  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateLogin(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
        rememberMe: values.rememberMe,
      });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <>
      <p className="auth-eyebrow">Welcome Back, Adventurer</p>
      <h1 className="auth-title">Return to Your Fortress</h1>
      <p className="auth-subtitle">Sign in to keep gathering knowledge and defend your streak.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={handleChange('email')}
          error={errors.email}
        />
        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••••"
          value={values.password}
          onChange={handleChange('password')}
          error={errors.password}
        />

        <div className="auth-row">
          <label className="checkbox">
            <input type="checkbox" checked={values.rememberMe} onChange={handleChange('rememberMe')} />
            <span>Remember me</span>
          </label>
          {/* Not wired: the backend has no password reset flow yet. */}
          <LinkButton muted>Forgot password?</LinkButton>
        </div>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <SubmitButton loading={submitting} loadingLabel="Entering...">
          Enter Fortress
        </SubmitButton>
      </form>

      <p className="auth-switch auth-switch--spaced">
        New adventurer? <LinkButton onClick={onSwitch}>Create an account</LinkButton>
      </p>
    </>
  );
}
