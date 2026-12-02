import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../api/client';
import { validateRegister } from '../../utils/validation';
import TextField from './TextField';
import SubmitButton from './SubmitButton';
import LinkButton from './LinkButton';

const FIELDS = ['username', 'email', 'password'];

/** Register form. "Display name" is saved as the unique `username`. Signs in after success. */
export default function RegisterForm({ onSwitch }) {
  const { register } = useAuth();
  const [values, setValues] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  /** Returns a change handler for one field; also clears that field's error. */
  function handleChange(field) {
    return (e) => {
      setValues((prev) => ({ ...prev, [field]: e.target.value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      setFormError('');
    };
  }

  /** Validates, then registers. Server field errors (e.g. email taken) land under their field. */
  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateRegister(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await register({
        username: values.username.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldErrors = {};
        FIELDS.forEach((f) => {
          if (err.fieldErrors[f]) fieldErrors[f] = err.fieldErrors[f];
        });
        setErrors(fieldErrors);
        // Show the general message only when no field explains the problem.
        setFormError(Object.keys(fieldErrors).length > 0 ? '' : err.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  }

  return (
    <>
      <p className="auth-eyebrow">Resource Quest</p>
      <h1 className="auth-title">Begin Building Your Fortress</h1>
      <p className="auth-subtitle">
        Create an account to start earning knowledge, brewing focus potions, and defending your streak.
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Display name"
          type="text"
          name="username"
          autoComplete="username"
          placeholder="Your adventurer name"
          value={values.username}
          onChange={handleChange('username')}
          error={errors.username}
        />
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
          autoComplete="new-password"
          placeholder="••••••••••"
          value={values.password}
          onChange={handleChange('password')}
          error={errors.password}
        />
        <TextField
          label="Confirm password"
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="••••••••••"
          value={values.confirmPassword}
          onChange={handleChange('confirmPassword')}
          error={errors.confirmPassword}
        />

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <SubmitButton loading={submitting} loadingLabel="Creating...">
          Begin Quest
        </SubmitButton>
      </form>

      <p className="auth-switch">
        Already an adventurer? <LinkButton onClick={onSwitch}>Log in</LinkButton>
      </p>
    </>
  );
}
