
import { useState } from 'react';

function Auth() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loggedIn, setLoggedIn] = useState(
    Boolean(localStorage.getItem('token'))
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    try {
      const response = await fetch(
        `http://localhost:5000/api/auth/${mode}`,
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
        throw new Error(data.message || data.error || 'Authentication failed');
      }

      localStorage.setItem('token', data.token);
      setLoggedIn(true);
      setMessage('Login successful!');

      window.location.reload();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const logout = () => {
  localStorage.removeItem('token');
  window.location.reload();
};

  if (loggedIn) {
    return (
      <section>
        <h2>Account</h2>
        <p>You are logged in.</p>
        <button onClick={logout}>Logout</button>
      </section>
    );
  }

  return (
    <section>
      <h2>{mode === 'login' ? 'Fan Login' : 'Create Fan Account'}</h2>

      <form onSubmit={handleSubmit}>
        {mode === 'signup' && (
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password (minimum 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />

        <button type="submit">
          {mode === 'login' ? 'Login' : 'Sign Up'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login');
          setMessage('');
        }}
      >
        {mode === 'login'
          ? 'Create an account'
          : 'Already have an account? Login'}
      </button>

      {message && <p>{message}</p>}
    </section>
  );
}

export default Auth;
