
import { useEffect, useState } from 'react';

function BallFeed() {
  const [balls, setBalls] = useState([]);
  const [commentaries, setCommentaries] = useState({});
  const [connection, setConnection] = useState('Connecting...');

  useEffect(() => {
    const socket = new WebSocket(
      'ws://localhost:5000/?matchId=demo&lastSeq=0'
    );

    socket.onopen = () => setConnection('Live');

    socket.onclose = () => setConnection('Disconnected');

    socket.onerror = () => setConnection('Connection error');

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);

      // Receive live cricket balls
      if (message.type === 'BALL') {
        setBalls((previous) =>
          [message.data, ...previous].slice(0, 30)
        );
      }

      // Receive AI-generated commentary
      if (message.type === 'COMMENTARY') {
        setCommentaries((previous) => ({
          ...previous,
          [message.data.ballId]: message.data.text
        }));
      }
    };

    return () => socket.close();
  }, []);

  return (
    <section>
      <h2>Ball-by-ball commentary</h2>

      <p>
        Connection: {connection}
      </p>

      {balls.length === 0 && (
        <p>Waiting for deliveries...</p>
      )}

      {balls.map((ball) => (
        <article key={ball.id}>
          <strong>
            Over {ball.over}.{ball.ball}
          </strong>

          {' — '}

          {ball.wicket
            ? 'WICKET!'
            : `${ball.totalRuns} run${ball.totalRuns === 1 ? '' : 's'}`}

          <small> (Ball #{ball.seq})</small>

          <p>
            {commentaries[ball.id] ? (
              <>
                🤖 <strong>AI Commentary:</strong>{' '}
                {commentaries[ball.id]}
              </>
            ) : (
              <small>Generating AI commentary...</small>
            )}
          </p>
        </article>
      ))}
    </section>
  );
}

export default BallFeed;
