
import { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';
import BallFeed from './components/BallFeed';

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
        setError('Unable to load the live scoreboard.');
      } finally {
        setLoading(false);
      }
    };

    fetchScoreboard();
    const interval = setInterval(fetchScoreboard, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      <p>Live Cricket Score</p>

      {loading && <p>Loading scoreboard...</p>}
      {error && <p>{error}</p>}

      {scoreboard && (
        <section>
          <h2>Demo Match</h2>
          <h1>
            {scoreboard.runs}/{scoreboard.wickets}
          </h1>
          <p>Overs: {scoreboard.overs}</p>
          <p>Run Rate: {scoreboard.runRate}</p>
          <p>Innings: {scoreboard.innings}</p>
          <p>Status: {scoreboard.status}</p>
        </section>
      )}
      <BallFeed />
    </main>
  );
}

export default App;
