
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/matches/demo/chat';
const WS_URL = 'ws://localhost:5000/?matchId=demo&lastSeq=0&chatOnly=true';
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
        const response = await axios.get(API_URL);
        if (active) setMessages(response.data);
      } catch {
        if (active) setError('Unable to load chat history.');
      }
    }

    loadMessages();

    const socket = new WebSocket(WS_URL);
    socketRef.current = socket;

    socket.onopen = () => setStatus('Connected');

    socket.onmessage = (event) => {
      const eventData = JSON.parse(event.data);

      if (eventData.type === 'CHAT_MESSAGE') {
        setMessages(previous => {
          if (previous.some(message => message.id === eventData.data.id)) {
            return previous;
          }
          return [...previous, eventData.data].slice(-50);
        });
      }
    };

    socket.onclose = () => setStatus('Disconnected');
    socket.onerror = () => setStatus('Connection error');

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
        API_URL,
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
    <section className="chat-section">
      <h2>Live Fan Chat</h2>
      <p>Connection: {status}</p>

      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 && (
          <p>No messages yet. Start the conversation!</p>
        )}

        {messages.map(message => (
          <div className="chat-message" key={message.id}>
            <strong>{message.user?.name || 'Fan'}</strong>
            <p>{message.text}</p>
            <small>
              {new Date(message.createdAt).toLocaleTimeString()}
            </small>
          </div>
        ))}
      </div>

      {error && <p role="alert">{error}</p>}

      <form onSubmit={handleSend}>
        <input
          type="text"
          value={text}
          onChange={event => setText(event.target.value)}
          placeholder="Share your match thoughts..."
          maxLength={500}
          aria-label="Chat message"
        />

        <button type="submit" disabled={sending || !text.trim()}>
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  );
}

export default Chat;
