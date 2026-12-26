
import { useState } from 'react';
import axios from 'axios';
import './DashboardFeatures.css';
import { API_URL } from '../config';

function AskMatch() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleAsk = async (event) => {
    event.preventDefault();

    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    setMessages(previous => [
      ...previous,
      { type: 'user', text: userQuestion }
    ]);

    setQuestion('');
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/matches/demo/ask`,
        { question: userQuestion }
      );

      setMessages(previous => [
        ...previous,
        { type: 'ai', text: response.data.answer }
      ]);
    } catch (error) {
      setMessages(previous => [
        ...previous,
        {
          type: 'ai',
          text: error.response?.data?.message ||
            'Unable to get an answer. Please try again.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="feature-section ask-section">
      <div className="feature-heading">
        <div>
          <span className="feature-label">AI MATCH ASSISTANT</span>
          <h2>🤖 Ask the Match</h2>
          <p>Have a question about the live cricket match?</p>
        </div>
      </div>

      <div className="ask-messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="ask-empty">
            <span>💬</span>
            <p>Ask anything about the match.</p>
            <small>Example: What is the current score?</small>
          </div>
        )}

        {messages.map((message, index) => (
          <article
            key={index}
            className={`ask-message ${message.type === 'user' ? 'ask-user' : 'ask-ai'}`}
          >
            <strong>
              {message.type === 'user' ? 'You' : '🤖 Krikbuzz AI'}
            </strong>
            <p>{message.text}</p>
          </article>
        ))}

        {loading && (
          <div className="ask-thinking">
            <span className="thinking-dot"></span>
            Krikbuzz AI is thinking...
          </div>
        )}
      </div>

      <form className="feature-form" onSubmit={handleAsk}>
        <input
          type="text"
          value={question}
          onChange={event => setQuestion(event.target.value)}
          placeholder="Ask about the score, wickets, overs..."
          maxLength={300}
          aria-label="Ask a question about the match"
        />

        <button
          type="submit"
          className="feature-primary-button"
          disabled={loading || !question.trim()}
        >
          {loading ? 'Thinking...' : 'Ask'}
        </button>
      </form>

      <p className="feature-helper">Answers are based on stored match data.</p>
    </section>
  );
}

export default AskMatch;
