
const { WebSocketServer } = require('ws');
const prisma = require('../config/prisma');

const matchClients = new Map();

function initializeWebSocket(server) {
  const wss = new WebSocketServer({ server });

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, 'http://localhost');

    const matchId = url.searchParams.get('matchId');
    const lastSeq = Number(url.searchParams.get('lastSeq') || 0);

    if (!matchId || !Number.isInteger(lastSeq) || lastSeq < 0) {
      ws.close(1008, 'Invalid connection parameters');
      return;
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      ws.close(1008, 'Match not found');
      return;
    }

    const client = {
      ws,
      replaying: true,
      pending: []
    };

    if (!matchClients.has(matchId)) {
      matchClients.set(matchId, new Set());
    }

    matchClients.get(matchId).add(client);

    ws.on('close', () => {
      matchClients.get(matchId)?.delete(client);
    });

    try {
      // Send missed deliveries before live deliveries.
      const missedBalls = await prisma.ball.findMany({
        where: {
          matchId,
          seq: { gt: lastSeq }
        },
        orderBy: { seq: 'asc' }
      });

      for (const ball of missedBalls) {
        if (ws.readyState === ws.OPEN) {
          ws.send(JSON.stringify({
            type: 'BALL',
            data: ball
          }));
        }
      }

      // Deliver live balls received during replay.
      client.replaying = false;

      client.pending.sort((a, b) => a.seq - b.seq);

      for (const ball of client.pending) {
        if (ws.readyState === ws.OPEN) {
          ws.send(JSON.stringify({
            type: 'BALL',
            data: ball
          }));
        }
      }

      client.pending = [];

    } catch (error) {
      console.error('WebSocket replay error:', error.message);
      ws.close(1011, 'Replay failed');
    }
  });

  console.log('WebSocket server initialized');
}

function broadcastBall(ball) {
  const clients = matchClients.get(ball.matchId);

  if (!clients) return;

  for (const client of clients) {
    if (client.ws.readyState !== client.ws.OPEN) continue;

    if (client.replaying) {
      client.pending.push(ball);
    } else {
      client.ws.send(JSON.stringify({
        type: 'BALL',
        data: ball
      }));
    }
  }
}

module.exports = {
  initializeWebSocket,
  broadcastBall
};
