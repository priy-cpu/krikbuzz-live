
import { useEffect, useState } from 'react';
import { API_URL } from '../config';

function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/matches/demo/leaderboard`
        );

        if (!response.ok) {
          throw new Error('Could not load leaderboard');
        }

        const data = await response.json();
        setPlayers(data);
        setError('');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section>
      <h2>🏆 Prediction Leaderboard</h2>

      {loading && <p>Loading leaderboard...</p>}
      {error && <p>{error}</p>}

      {!loading && !error && players.length === 0 && (
        <p>No predictions scored yet. Be the first to participate!</p>
      )}

      {players.length > 0 && (
        <ol>
          {players.map((player, index) => (
            <li key={player.userId}>
              <strong>#{index + 1} {player.name}</strong>
              {' — '}
              {player.points} points
              {' | '}
              {player.predictions} predictions
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default Leaderboard;
