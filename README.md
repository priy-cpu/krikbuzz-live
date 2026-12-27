# Krikbuzz Live 🏏

A real-time cricket web application built using React, Node.js, Express, PostgreSQL and WebSockets.

Krikbuzz Live brings cricket fans closer to the action through live score updates, ball-by-ball delivery feeds, match predictions, interactive fan chat and AI-powered match assistance.

## 🚀 Live Demo

- **Frontend:** https://krikbuzz-live-8zai.onrender.com
- **Backend API:** https://krikbuzz-live-api-f152.onrender.com
- **Health Check:** https://krikbuzz-live-api-f152.onrender.com/api/health

The application currently uses an automatically simulated demo match.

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
- Prediction locking and scoring system.
- Leaderboard with prediction points.

### 💬 Fan Chat
- Real-time match discussion.
- Chat message history.
- Message rate limiting (5 messages per 10 seconds).
- AI-powered message moderation.
- Local fallback moderation when Gemini is unavailable.

### 🤖 AI Features
- Ball-by-ball AI commentary.
- Ask the Match assistant.
- Answers based on available match data.
- Fallback handling when AI services are unavailable.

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
| Additional dependency | Redis (Pub/Sub integration planned) |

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
- Google Gemini API key (for AI features)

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

Create a `.env` file inside the backend folder:

```env
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5433/krikbuzz_live?schema=public"
PORT=5000
JWT_SECRET="your_secure_jwt_secret"
GEMINI_API_KEY="your_gemini_api_key"
```

Update the database connection string with your PostgreSQL credentials.

Generate Prisma Client and apply database migrations:

```bash
npx prisma generate
npx prisma migrate deploy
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
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000
VITE_WS_URL=ws://localhost:5000
```

Start the frontend:

```bash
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

## WebSocket Communication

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

The simulator automatically generates deliveries to demonstrate the live cricket experience.

## Environment Variables

Never commit real `.env` files, database passwords, JWT secrets or API keys to GitHub.

Use `.env.example` to document the required environment variables without including actual credentials.

## Deployment

The application is deployed using:

- **Frontend:** Render Static Site
- **Backend:** Render Web Service
- **Database:** Neon PostgreSQL

The frontend communicates with the deployed backend through HTTP APIs and secure WebSocket connections.

## Project Status

The core application has been implemented and deployed.

Verified functionality includes authentication and role protection, live scoreboard updates, ball-by-ball WebSocket delivery, prediction scoring, leaderboard updates and fan chat.

The chat moderation fallback has also been tested locally and in production.

Redis Pub/Sub integration and other planned enhancements remain future work.

## Future Enhancements

- Redis Pub/Sub for multi-instance WebSocket scaling.
- AI-generated innings summaries.
- Wicket push notifications.
- PWA support and offline scorecards.
- Voice-based Ask the Match.


## Application Preview

![Krikbuzz Live Dashboard](screenshots/krikbuzz-live-screenshot.png)
## Application Preview

### Live Dashboard
![Live Dashboard](screenshots/krikbuzz-live-screenshot.png)

### Ball-by-Ball Commentary
![Ball Feed](screenshots/ball-by-ball-commentry.PNG)

### Match Predictions
![Predictions](screenshots/prediction.PNG)

### Leaderboard
![Leaderboard](screenshots/leaderboard.PNG)

### Fan Chat
![Fan Chat](screenshots/live-fan-chat.PNG)

### Ask the Match
![Ask Questions](screenshots/ask-questions.PNG)

## Author

**Priyanka Gulhane**

GitHub: https://github.com/priy-cpu

---

Built with React, Node.js, Express and PostgreSQL. 🏏