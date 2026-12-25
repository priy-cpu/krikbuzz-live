
import { useEffect, useState } from 'react';

function Prediction() {
  const [over, setOver] = useState(null);
  const [bucket, setBucket] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [token] = useState(() => localStorage.getItem('token') || '');

  const fetchOver = async () => {
    const response = await fetch(
      'http://localhost:5000/api/matches/demo/predictions/over',
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Could not load prediction over');
    }

    setOver(data.over);
  };

  useEffect(() => {
    if (token) {
      fetchOver().catch(error => setMessage(error.message));
    }
  }, [token]);

  const submitPrediction = async () => {
    if (!bucket || over === null) {
      setMessage('Please select a prediction first.');
      return;
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/matches/demo/predictions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ bucket, over })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (
          response.status === 409 &&
          data.error?.includes('over has changed')
        ) {
          await fetchOver();
          setBucket('');
          setMessage('Over changed. Select your prediction again.');
          return;
        }

        throw new Error(data.error || 'Prediction failed');
      }

      setSubmitted(true);
      setMessage(`Prediction submitted successfully for over ${over}!`);

    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <section>
      <h2>🎯 Predict Next Over</h2>

      {!token && <p>Please log in to submit a prediction.</p>}

      {token && (
        <>
          <p>Upcoming over: {over ?? 'Loading...'}</p>

          {!submitted && (
            <>
              {['0-5', '6-10', '11+'].map(option => (
                <button
                  key={option}
                  onClick={() => setBucket(option)}
                  style={{
                    margin: '5px',
                    padding: '10px',
                    background: bucket === option ? '#16a34a' : '#333',
                    color: 'white'
                  }}
                >
                  {option} runs
                </button>
              ))}

              <br />

              <button
                onClick={submitPrediction}
                disabled={over === null || !bucket}
              >
                Submit Prediction
              </button>
            </>
          )}
        </>
      )}

      {message && <p>{message}</p>}
    </section>
  );
}

export default Prediction;
