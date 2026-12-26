
import { useState } from 'react';
import './Auth.css';
import { API_URL } from '../config';

function Auth() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [loggedIn, setLoggedIn] = useState(
    Boolean(localStorage.getItem('token'))
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/${mode}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...(mode === 'signup' && { name }),
            email,
            password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Authentication failed'
        );
      }

      localStorage.setItem('token', data.token);
      setLoggedIn(true);
      window.location.reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    window.location.reload();
  };

  if (loggedIn) {
    return (
      <section className="auth-card auth-logged-in">
        <div className="auth-account-icon">✓</div>

        <div className="auth-account-info">
          <h2>Welcome, Fan!</h2>
          <p>You are logged in and ready for live cricket.</p>
        </div>

        <button className="auth-logout-button" onClick={logout}>
          Logout
        </button>
      </section>
    );
  }

  return (
    <section className="auth-card">
      <div className="auth-heading">
        <div>
          <span className="auth-label">KRIKBUZZ LIVE ACCOUNT</span>
          <h2>
            {mode === 'login' ? 'Welcome Back' : 'Join the Fans'}
          </h2>
          <p>
            {mode === 'login'
              ? 'Login to predict, chat and follow every ball.'
              : 'Create your account and experience live cricket.'}
          </p>
        </div>

        <div className="auth-icon">🏏</div>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {mode === 'signup' && (
          <div className="auth-field">
            <label htmlFor="fan-name">Full Name</label>
            <input
              id="fan-name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        )}

        <div className="auth-field">
          <label htmlFor="fan-email">Email Address</label>
          <input
            id="fan-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="fan-password">Password</label>
          <input
            id="fan-password"
            type="password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </div>

        <button
          className="auth-submit-button"
          type="submit"
          disabled={loading}
        >
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Login to Your Account'
              : 'Create Account'}
        </button>
      </form>

      {message && (
        <p className="auth-message" role="alert">
          {message}
        </p>
      )}

      <div className="auth-switch">
        {mode === 'login'
          ? "Don't have an account?"
          : 'Already have an account?'}

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setMessage('');
          }}
        >
          {mode === 'login' ? 'Sign Up' : 'Login'}
        </button>
      </div>
    </section>
  );
}

export default Auth;
