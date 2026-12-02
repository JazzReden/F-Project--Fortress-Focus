// Form validation. Limits mirror the User entity (username <= 30, email <= 255).
// The server must validate again; this only gives instant feedback.

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns an error message for a bad email, or undefined if it is fine. */
export function validateEmail(email) {
  const value = (email || '').trim();
  if (!value) return 'Enter your email.';
  if (value.length > 255 || !EMAIL_PATTERN.test(value)) return 'Enter a valid email address.';
  return undefined;
}

/** Returns an error message for a bad display name, or undefined. */
export function validateUsername(username) {
  const value = (username || '').trim();
  if (!value) return 'Enter a display name.';
  if (value.length < USERNAME_MIN) return `Use at least ${USERNAME_MIN} characters.`;
  if (value.length > USERNAME_MAX) return `Use at most ${USERNAME_MAX} characters.`;
  return undefined;
}

/** Returns an error message for a bad new password, or undefined. */
export function validatePassword(password) {
  if (!password) return 'Enter a password.';
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  return undefined;
}

/** Validates the login form. Returns { field: message } for each problem (empty if valid). */
export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

/** Validates the register form. Returns { field: message } for each problem (empty if valid). */
export function validateRegister({ username, email, password, confirmPassword }) {
  const errors = {};
  const usernameError = validateUsername(username);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);
  if (usernameError) errors.username = usernameError;
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (!confirmPassword) errors.confirmPassword = 'Confirm your password.';
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}
