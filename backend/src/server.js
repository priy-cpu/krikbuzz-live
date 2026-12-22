const { startSimulator } = require('./simulator/ballSimulator');
const express = require('express');
const cors = require('cors');
const matchRoutes = require('./routes/matchRoutes');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/matches', matchRoutes);


// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Krikbuzz Live API running on port ${PORT}`);
  startSimulator();
});