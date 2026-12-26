
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import './DashboardFeatures.css';
import { API_URL, WS_URL } from '../config';

const CHAT_API_URL = `${API_URL}/api/matches/demo/chat`;
const CHAT_WS_URL = `${WS_URL}/?matchId=demo&lastSeq=0&chatOnly=true`;

function Chat() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Connecting...');
  const [sending, setSending] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadMessages() {
      try {
        const response = await axios.get(CHAT_API_URL);
        if (active) setMessages(response.data);
      } catch {
        if (active) setError('Unable to load chat history.');
      }
    }

    loadMessages();

    const socket = new WebSocket(CHAT_WS_URL);
    socketRef.current = socket;

    socket.onopen = () => {
      if (active) setStatus('Connected');
    };

    socket.onmessage = (event) => {
      let eventData;

      try {
        eventData = JSON.parse(event.data);
      } catch {
        return;
      }

      if (eventData.type === 'CHAT_MESSAGE') {
        setMessages(previous => {
          if (previous.some(message => message.id === eventData.data.id)) {
            return previous;
          }

          return [...previous, eventData.data].slice(-50);
        });
      }
    };

    socket.onclose = () => {
      if (active) setStatus('Disconnected');
    };

    socket.onerror = () => {
      if (active) setStatus('Connection error');
    };

    return () => {
      active = false;
      socket.close();
    };
  }, []);

  async function handleSend(event) {
    event.preventDefault();

    const messageText = text.trim();

    if (!messageText || sending) return;

    const token = localStorage.getItem('token');

    if (!token) {
      setError('Please log in to send messages.');
      return;
    }

    setSending(true);
    setError('');

    try {
      const response = await axios.post(
        CHAT_API_URL,
        { text: messageText },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessages(previous => {
        if (previous.some(message => message.id === response.data.id)) {
          return previous;
        }

        return [...previous, response.data].slice(-50);
      });

      setText('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to send message.'
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="feature-section chat-section">
      <div className="feature-heading chat-heading">
        <div>
          <span className="feature-label">CRICKET COMMUNITY</span>
          <h2>💬 Live Fan Chat</h2>
          <p>Share your thoughts with other cricket fans.</p>
        </div>

        <span className={`chat-status ${status === 'Connected' ? 'connected' : ''}`}>
          <span className="chat-status-dot"></span>
          {status}
        </span>
      </div>

      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="chat-empty">
            <span>🏏</span>
            <p>No messages yet.</p>
            <small>Be the first to start the conversation!</small>
          </div>
        )}

        {messages.map(message => (
          <article className="chat-message" key={message.id}>
            <div className="chat-message-top">
              <strong>{message.user?.name || 'Fan'}</strong>
              <small>
                {new Date(message.createdAt).toLocaleTimeString()}
              </small>
            </div>
            <p>{message.text}</p>
          </article>
        ))}
      </div>

      {error && (
        <p className="feature-error" role="alert">
          {error}
        </p>
      )}

      <form className="feature-form" onSubmit={handleSend}>
        <input
          type="text"
          value={text}
          onChange={event => setText(event.target.value)}
          placeholder="Share your match thoughts..."
          maxLength={500}
          aria-label="Chat message"
        />

        <button
          type="submit"
          className="feature-primary-button"
          disabled={sending || !text.trim()}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>

      <p className="feature-helper">Keep it friendly. Maximum 500 characters.</p>
    </section>
  );
}

export default Chat;
