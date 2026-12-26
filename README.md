
# Krikbuzz Live 🏏

A real-time cricket web application built using React, Node.js, Express, PostgreSQL and WebSockets.

Krikbuzz Live brings fans closer to the action through live score updates, ball-by-ball commentary, match predictions, interactive fan chat and AI-powered match assistance.

## Features

### 🏏 Live Match
- Real-time cricket scoreboard.
- Ball-by-ball delivery feed.
- Automatic cricket match simulation.
- Live updates using WebSockets.
- Reconnection with missed-ball recovery.
- Automatic innings progression and match reset.

### 🔐 Authentication
- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based authorization for admin routes.

### 🎯 Match Predictions
- Predict runs scored in the next over.
- Prediction buckets: 0–5, 6–10 and 11+.
- Prediction scoring system.
- Live leaderboard.

### 💬 Fan Chat
- Real-time match discussion.
- Chat message history.
- Message rate limiting.
- AI-powered message moderation.

### 🤖 AI Features
- Ball-by-ball AI commentary.
- Ask the Match assistant.
- Match-data-based answers.
- Refusal when requested information is unavailable.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcryptjs |
| Real-time communication | Native WebSocket (ws) |
| AI integration | Google Gemini API |
| Additional dependency | Redis (installed; Pub/Sub integration pending) |

## Project Structure

```text
krikbuzz-live/
│
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── simulator/
│   │   ├── websocket/
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/priy-cpu/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder using the following variables:

```env
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/krikbuzz_live?schema=public"
PORT=5000
JWT_SECRET="your_secure_jwt_secret"
GEMINI_API_KEY="your_gemini_api_key"
```

Update the database connection string with your PostgreSQL credentials.

Run database migrations and generate Prisma Client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Start the backend:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL provided by Vite.

## API Endpoints

All match endpoints use the base path `/api/matches`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/admin/test` | Verify admin access |
| GET | `/:matchId/scoreboard` | Get live scoreboard |
| GET | `/:matchId/balls` | Get ball-by-ball feed |
| GET | `/:matchId/predictions/over` | Get current prediction over |
| POST | `/:matchId/predictions` | Submit a prediction |
| GET | `/:matchId/leaderboard` | Get leaderboard |
| GET | `/:matchId/chat` | Get recent chat messages |
| POST | `/:matchId/chat` | Send a chat message |
| POST | `/:matchId/ask` | Ask the Match assistant |

Prediction submission and chat messaging require JWT authentication. The admin test endpoint requires JWT authentication and the ADMIN role.

## WebSocket

Krikbuzz Live uses native WebSockets for real-time communication.

Local connection:

```text
ws://localhost:5000/?matchId=demo&lastSeq=0
```

Supported events include:

- `BALL` – New ball delivery.
- `COMMENTARY` – AI commentary update.
- `CHAT_MESSAGE` – New fan chat message.
- `MATCH_RESET` – Match reset notification.

The WebSocket server supports missed-ball recovery using sequence numbers.

## Demo Match

The application uses a simulated cricket match with the match ID:

```text
demo
```

The simulator generates deliveries automatically for demonstrating the live cricket experience.

## Environment Variables

Never commit real `.env` files, passwords, JWT secrets or API keys to GitHub.

Use `.env.example` to document the required environment variables without including actual credentials.

## Development Status

Krikbuzz Live is under active development.

Core functionality implemented includes authentication, live match simulation, scoreboard updates, WebSocket communication, predictions, fan chat, moderation and AI-powered match assistance.

Final end-to-end testing and production deployment are in progress.

## Future Enhancements

- Redis Pub/Sub for multi-instance WebSocket scaling.
- AI-generated innings summaries.
- Wicket push notifications.
- PWA support and offline scorecards.
- Voice-based Ask the Match.

## Author

**Priyanka Gulhane**

GitHub: [priy-cpu](https://github.com/priy-cpu)

---

Built with React, Node.js and PostgreSQL.
