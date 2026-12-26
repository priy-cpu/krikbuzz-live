
import { useEffect, useRef, useState } from 'react';

function BallFeed() {
  const [balls, setBalls] = useState([]);
  const [commentaries, setCommentaries] = useState({});
  const [connection, setConnection] = useState('Connecting...');

  const lastSeqRef = useRef(0);

  useEffect(() => {
    let socket;
    let reconnectTimer;
    let reconnectAttempts = 0;
    let stopped = false;

    function connect() {
      if (stopped) return;

      setConnection('Connecting...');

      socket = new WebSocket(
        `ws://localhost:5000/?matchId=demo&lastSeq=${lastSeqRef.current}`
      );

      socket.onopen = () => {
        reconnectAttempts = 0;
        setConnection('Live');
      };

      socket.onmessage = (event) => {
        let message;

        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }

        // A new demo match has started.
        if (message.type === 'MATCH_RESET') {
          lastSeqRef.current = 0;
          setBalls([]);
          setCommentaries({});
          return;
        }

        // Receive live or missed cricket balls.
        if (message.type === 'BALL') {
          const ball = message.data;

          if (!ball || typeof ball.seq !== 'number') return;

          // Ignore duplicate or older deliveries.
          if (ball.seq <= lastSeqRef.current) return;

          lastSeqRef.current = ball.seq;

          setBalls((previous) =>
            [ball, ...previous].slice(0, 30)
          );
        }

        // Receive AI-generated commentary.
        if (message.type === 'COMMENTARY') {
          setCommentaries((previous) => ({
            ...previous,
            [message.data.ballId]: message.data.text
          }));
        }
      };

      socket.onerror = () => {
        setConnection('Connection error');
      };

      socket.onclose = () => {
        if (stopped) return;

        setConnection('Reconnecting...');

        const delay = Math.min(
          1000 * 2 ** reconnectAttempts,
          10000
        );

        reconnectAttempts++;

        reconnectTimer = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.close();
      }
    };
  }, []);

  return (
    <section>
      <h2>Ball-by-ball commentary</h2>

      <p>Connection: {connection}</p>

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
