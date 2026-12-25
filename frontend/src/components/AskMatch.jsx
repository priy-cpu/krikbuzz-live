import { useState } from 'react';
import axios from 'axios';

function AskMatch() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleAsk = async (e) => {
    e.preventDefault();

    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    setMessages((previous) => [
      ...previous,
      { type: 'user', text: userQuestion }
    ]);

    setQuestion('');
    setLoading(true);

    try {
      const response = await axios.post(
        'http://localhost:5000/api/matches/demo/ask',
        { question: userQuestion }
      );

      setMessages((previous) => [
        ...previous,
        { type: 'ai', text: response.data.answer }
      ]);
    } catch (error) {
      setMessages((previous) => [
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
    <section>
      <h2>🤖 Ask the Match</h2>
      <p>Ask questions about the live cricket match.</p>

      <div>
        {messages.map((message, index) => (
          <article key={index}>
            <strong>
              {message.type === 'user' ? 'You' : 'Krikbuzz AI'}
            </strong>
            <p>{message.text}</p>
          </article>
        ))}

        {loading && <p>AI is thinking...</p>}
      </div>

      <form onSubmit={handleAsk}>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What is the current score?"
          maxLength={300}
        />

        <button type="submit" disabled={loading || !question.trim()}>
          Ask
        </button>
      </form>
    </section>
  );
}

export default AskMatch;