
import { useCallback, useEffect, useState } from 'react';
import './DashboardFeatures.css';
import { API_URL } from '../config';

function Prediction() {
  const [over, setOver] = useState(null);
  const [bucket, setBucket] = useState('');
  const [message, setMessage] = useState('');
  const [submittedOver, setSubmittedOver] = useState(null);
  const [loading, setLoading] = useState(false);
  const [token] = useState(() => localStorage.getItem('token') || '');

  const fetchOver = useCallback(async () => {
    const response = await fetch(
      `${API_URL}/api/matches/demo/predictions/over`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Could not load prediction over');
    }

    setOver(previous => {
      if (previous !== data.over) {
        setBucket('');
        setSubmittedOver(null);
        setMessage('');
      }
      return data.over;
    });
  }, [token]);

  useEffect(() => {
    if (!token) return;

    fetchOver().catch(error => setMessage(error.message));

    const interval = setInterval(() => {
      fetchOver().catch(error => setMessage(error.message));
    }, 5000);

    return () => clearInterval(interval);
  }, [token, fetchOver]);

  const submitPrediction = async () => {
    if (!bucket || over === null || loading) return;

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(
        `${API_URL}/api/matches/demo/predictions`,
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
          (data.error || '').includes('over has changed')
        ) {
          await fetchOver();
          setMessage('The over changed. Please select your prediction again.');
          return;
        }

        throw new Error(data.error || data.message || 'Prediction failed');
      }

      setSubmittedOver(over);
      setMessage(`Your prediction for over ${over} was submitted successfully!`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const alreadySubmitted = submittedOver === over;

  return (
    <section className="feature-section prediction-section">
      <div className="feature-heading">
        <div>
          <span className="feature-label">FAN CHALLENGE</span>
          <h2>🎯 Predict Next Over</h2>
          <p>Predict how many runs will be scored in the next over.</p>
        </div>
      </div>

      {!token && (
        <div className="feature-notice">
          Please log in to submit a prediction.
        </div>
      )}

      {token && (
        <>
          <div className="prediction-over">
            <span>UPCOMING OVER</span>
            <strong>{over ?? 'Loading...'}</strong>
          </div>

          {alreadySubmitted ? (
            <div className="feature-success">
              <span>✓</span>
              Your prediction has been locked for this over.
            </div>
          ) : (
            <>
              <p className="prediction-question">How many runs will be scored?</p>

              <div className="prediction-options">
                {['0-5', '6-10', '11+'].map(option => (
                  <button
                    key={option}
                    type="button"
                    className={`prediction-option ${bucket === option ? 'selected' : ''}`}
                    aria-pressed={bucket === option}
                    onClick={() => setBucket(option)}
                    disabled={over === null || loading}
                  >
                    <strong>{option}</strong>
                    <span>runs</span>
                  </button>
                ))}
              </div>

              <button
                className="feature-primary-button"
                onClick={submitPrediction}
                disabled={over === null || !bucket || loading}
              >
                {loading ? 'Submitting...' : 'Submit Prediction'}
              </button>
            </>
          )}
        </>
      )}

      {message && (
        <p className="feature-message" role="status">
          {message}
        </p>
      )}
    </section>
  );
}

export default Prediction;
