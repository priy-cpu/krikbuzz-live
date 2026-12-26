
const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

const WS_URL =
  import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

export { API_URL, WS_URL };
