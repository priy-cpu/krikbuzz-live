# Krikbuzz Live — Architecture

## 1. System Architecture

![Krikbuzz Live System Architecture](screenshots/architecture-diagram.png)

This diagram shows the overall application architecture, including
the React frontend, Express backend, authentication, application
services, WebSocket server, PostgreSQL database and Gemini API.

## 2. Database ER Diagram

![Krikbuzz Live Database ER Diagram](screenshots/database-er-diagram.png)

The database contains six Prisma models:
User, Match, Ball, Prediction, ChatMessage and Commentary.

## 3. Live Delivery Sequence Diagram

![Krikbuzz Live Live Delivery Flow](screenshots/live-delivery-sequence.png)

This diagram illustrates how the cricket simulator generates a
delivery, the backend processes and stores it, and the WebSocket
server broadcasts updates to connected frontend clients.

## 4. Technology Stack

- Frontend: React and Vite
- Backend: Node.js and Express
- Database: Neon PostgreSQL
- ORM: Prisma
- Authentication: JWT and bcryptjs
- Real-time communication: WebSockets
- AI: Google Gemini API

## 5. Future Improvements

- Redis Pub/Sub for multi-instance WebSocket scaling.
- External live cricket data provider.
- Push notifications and PWA support.