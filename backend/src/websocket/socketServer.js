
const { WebSocketServer } = require('ws');
const prisma = require('../config/prisma');

const matchClients = new Map();

function sendBall(ws, ball) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify({
      type: 'BALL',
      data: ball
    }));
  }
}

function initializeWebSocket(server) {
  const wss = new WebSocketServer({ server });

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, 'http://localhost');

    const matchId = url.searchParams.get('matchId');
    const lastSeq = Number(url.searchParams.get('lastSeq') || 0);

    if (!matchId || !Number.isSafeInteger(lastSeq) || lastSeq < 0) {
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
      const clients = matchClients.get(matchId);
      clients?.delete(client);

      if (clients?.size === 0) {
        matchClients.delete(matchId);
      }
    });

    try {
      let cursor = lastSeq;

      // Replay all missed balls in sequence order.
      while (ws.readyState === ws.OPEN) {
        const missedBalls = await prisma.ball.findMany({
          where: {
            matchId,
            seq: { gt: cursor }
          },
          orderBy: { seq: 'asc' },
          take: 500
        });

        if (missedBalls.length === 0) break;

        for (const ball of missedBalls) {
          sendBall(ws, ball);
          cursor = ball.seq;
        }
      }

      // Send balls that arrived during replay.
      client.pending.sort((a, b) => a.seq - b.seq);

      for (const ball of client.pending) {
        if (ball.seq > cursor) {
          sendBall(ws, ball);
          cursor = ball.seq;
        }
      }

      client.pending = [];
      client.replaying = false;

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
      sendBall(client.ws, ball);
    }
  }
}

module.exports = {
  initializeWebSocket,
  broadcastBall
};
