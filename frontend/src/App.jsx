
import { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

import BallFeed from './components/BallFeed';
import Leaderboard from './components/Leaderboard';
import Prediction from './components/Prediction';
import Auth from './components/Auth';
import Chat from './components/Chat';
import AskMatch from './components/AskMatch';

function App() {
  const [scoreboard, setScoreboard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScoreboard = async () => {
      try {
        const response = await axios.get(
          'http://localhost:5000/api/matches/demo/scoreboard'
        );

        setScoreboard(response.data);
        setError('');
      } catch (err) {
        setError('Unable to load live scoreboard. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchScoreboard();

    const interval = setInterval(fetchScoreboard, 3000);

    return () => clearInterval(interval);
  }, []);

  const matchStatus = scoreboard?.status;

  return (
    <main className="app-container">

      {/* Header */}
      <header className="app-header">
        <div>
          <h1>KRIKBUZZ LIVE</h1>
          <p>Every ball. Every moment. Live.</p>
        </div>

        <div className={`live-indicator ${
          matchStatus === 'COMPLETED' ? 'match-ended' : ''
        }`}>
          <span className="live-dot"></span>
          {loading
            ? 'CONNECTING'
            : matchStatus === 'LIVE'
              ? 'LIVE MATCH'
              : matchStatus === 'COMPLETED'
                ? 'MATCH COMPLETED'
                : 'MATCH UNAVAILABLE'}
        </div>
      </header>

      {/* Authentication */}
      <section className="auth-section">
        <Auth />
      </section>

      {/* Scoreboard */}
      <section className="scoreboard-section">
        <div className="section-heading">
          <div>
            <span className="section-label">LIVE CRICKET</span>
            <h2>Match Centre</h2>
          </div>

          {scoreboard && (
            <span
              className={`match-status ${
                matchStatus === 'LIVE'
                  ? 'status-live'
                  : 'status-completed'
              }`}
            >
              {matchStatus}
            </span>
          )}
        </div>

        {loading && (
          <p className="state-message">
            Loading live scoreboard...
          </p>
        )}

        {error && (
          <p className="error-message">{error}</p>
        )}

        {scoreboard && (
          <div className="scoreboard-card">
            <div className="match-title">
              <span>DEMO MATCH</span>
              <span>INNINGS {scoreboard.innings}</span>
            </div>

            <div className="main-score">
              <h1>
                {scoreboard.runs}
                <span>/</span>
                {scoreboard.wickets}
              </h1>

              <p>OVERS {scoreboard.overs}</p>
            </div>

            <div className="score-details">
              <div>
                <span>RUN RATE</span>
                <strong>{scoreboard.runRate}</strong>
              </div>

              <div>
                <span>INNINGS</span>
                <strong>{scoreboard.innings}</strong>
              </div>

              <div>
                <span>STATUS</span>
                <strong>{matchStatus}</strong>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main content */}
      <div className="dashboard-grid">

        <div className="dashboard-main">
          <section className="dashboard-card">
            <BallFeed />
          </section>

          <section className="dashboard-card">
            <Prediction />
          </section>

          <section className="dashboard-card">
            <AskMatch />
          </section>
        </div>

        <aside className="dashboard-sidebar">
          <section className="dashboard-card">
            <Leaderboard />
          </section>

          <section className="dashboard-card">
            <Chat />
          </section>
        </aside>

      </div>

      {/* Footer */}
      <footer className="app-footer">
        <p>© 2026 Krikbuzz Live. Built for cricket fans.</p>
      </footer>

    </main>
  );
}

export default App;
