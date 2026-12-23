const http = require('http');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const matchRoutes = require('./routes/matchRoutes');
const { initializeWebSocket } = require('./websocket/socketServer');
const { startSimulator } = require('./simulator/ballSimulator');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/matches', matchRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

initializeWebSocket(server);

server.listen(PORT, () => {
  console.log(`Krikbuzz Live API running on port ${PORT}`);
  startSimulator();
});