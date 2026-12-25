import { useEffect, useState } from 'react';
import { api } from '../api';

function Login({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [registrationStep, setRegistrationStep] = useState('email');
  const [email, setEmail] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState('0');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const toggleMode = () => {
    setMode((current) => (current === 'login' ? 'register' : 'login'));
    setRegistrationStep('email');
    setRegistrationToken('');
    setFeedback('');
  };

  const run = async (action) => {
    setLoading(true);
    setFeedback('');
    try {
      await action();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    run(async () => {
      if (mode === 'login') {
        const user = await api.login(
          String(data.get('email')).trim(),
          String(data.get('password')),
        );
        await onAuthenticated(user);
        return;
      }

      if (registrationStep === 'email') {
        const nextEmail = String(data.get('email')).trim();
        await api.sendRegistrationCode(nextEmail);
        setEmail(nextEmail);
        setRegistrationStep('code');
        setFeedback('Verification code sent. Check the backend log in development mode.');
        return;
      }

      if (registrationStep === 'code') {
        const result = await api.verifyRegistrationCode(
          email,
          String(data.get('code')).trim(),
        );
        setRegistrationToken(result.registrationToken);
        setRegistrationStep('account');
        setFeedback('Email verified. Complete your account.');
        return;
      }

      if (data.get('password') !== data.get('passwordConfirmation')) {
        throw new Error('Passwords do not match.');
      }
      const user = await api.register(
        String(data.get('name')).trim(),
        String(data.get('password')),
        registrationToken,
        Number(role),
      );
      await onAuthenticated(user);
    });
  };

  const title =
    mode === 'login'
      ? 'Log In'
      : registrationStep === 'email'
        ? 'Create Account'
        : registrationStep === 'code'
          ? 'Verify Email'
          : 'Complete Account';

  return (
    <div className="login-overlay" onClick={onClose}>
      <section
        className="login-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="login-heading">
          <div>
            <span className="eyebrow">Marketplace Account</span>
            <h2 id="login-title">{title}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close login window">✕</button>
        </div>
        <form className="login-form" onSubmit={handleSubmit}>
          {mode === 'register' && registrationStep === 'account' && (
            <label>
              Name
              <input type="text" name="name" autoComplete="name" minLength="2" maxLength="50" required autoFocus />
            </label>
          )}
          {mode === 'register' && registrationStep === 'account' && (
            <label>
              Account Type
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="0">Buyer</option>
                <option value="1">Seller</option>
              </select>
            </label>
          )}
          {(mode === 'login' || registrationStep === 'email') && (
            <label>
              Email Address
              <input type="email" name="email" autoComplete="email" defaultValue={email} required autoFocus />
            </label>
          )}
          {mode === 'register' && registrationStep === 'code' && (
            <label>
              Six-digit Code
              <input type="text" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" required autoFocus />
            </label>
          )}
          {(mode === 'login' || registrationStep === 'account') && (
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength="8"
                maxLength="72"
                required
              />
            </label>
          )}
          {mode === 'register' && registrationStep === 'account' && (
            <label>
              Confirm Password
              <input type="password" name="passwordConfirmation" autoComplete="new-password" minLength="8" maxLength="72" required />
            </label>
          )}
          <button className="primary-button" type="submit" disabled={loading}>
            {loading
              ? 'Please wait…'
              : mode === 'login'
                ? 'Log In'
                : registrationStep === 'email'
                  ? 'Send Code'
                  : registrationStep === 'code'
                    ? 'Verify Code'
                    : 'Register'}
          </button>
        </form>
        <p className="login-note" role={feedback ? 'status' : undefined}>
          {feedback ||
            (mode === 'login'
              ? 'Log in to use your cart, place orders, and write reviews.'
              : `Step ${registrationStep === 'email' ? 1 : registrationStep === 'code' ? 2 : 3} of 3`)}
        </p>
        {mode === 'register' && registrationStep === 'code' && (
          <button
            className="login-switch"
            type="button"
            disabled={loading}
            onClick={() =>
              run(async () => {
                await api.sendRegistrationCode(email);
                setFeedback('A new verification code was sent.');
              })
            }
          >
            Resend code
          </button>
        )}
        <button className="login-switch" type="button" onClick={toggleMode}>
          {mode === 'register' ? 'Already have an account? Log in' : 'No account? Register'}
        </button>
      </section>
    </div>
  );
}

export default Login;
