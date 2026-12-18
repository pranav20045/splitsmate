# SplitMate — Shared Expense Tracker

A full-stack MERN application for roommates, hostel mates, and trip groups to record shared expenses, view live net balances, and settle debts with minimal transactions.

## Features

- **Authentication**: JWT + bcrypt registration, login, and persistent session (`/api/auth/*`).
- **Groups**: Create groups, add registered members by email, view group details, and delete groups (creator only).
- **Expenses**: Add, edit, and delete expenses (creator only) with **Equal** (remainder paise distributed fairly) and **Exact** split modes, plus filtering by member.
- **Balances & Debt Simplification**: Real-time net balance calculation in integer paise and greedy minimum-transaction settlement suggestions.
- **Settlements**: Record settlement payments and view settlement history.

## Tech Stack

- **Backend**: Node.js 20+, Express, MongoDB + Mongoose, Zod, JWT, bcryptjs
- **Frontend**: React 18, Vite, React Router, Axios, Lucide React
- **Testing**: Jest, Supertest, mongodb-memory-server (backend); Vitest, React Testing Library (frontend)

## Project Structure

```
.
├── AGENTS.md
├── IMPLEMENTATION_PLAN.md
├── AI_USAGE_LOG.md
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       ├── tests/
│       ├── utils/
│       └── validators/
└── client/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/
        ├── components/
        ├── context/
        ├── hooks/
        ├── pages/
        ├── routes/
        ├── tests/
        └── utils/
```

## Setup & Running Locally

### 1. Backend (`server/`)

```bash
cd server
cp .env.example .env
# Edit .env with your MongoDB URI and a strong JWT_SECRET
npm install
npm run dev
```

#### Environment Variables (`server/.env`)

| Variable | Description | Default |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Environment (`development` / `production` / `test`) | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/splitmate` |
| `JWT_SECRET` | Secret key for signing JWTs | — |
| `JWT_EXPIRES_IN` | Token expiration | `7d` |
| `CLIENT_URL` | Allowed CORS origin for frontend | `http://localhost:5173` |

### 2. Frontend (`client/`)

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

#### Environment Variables (`client/.env`)

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

## Running Tests

### Backend (Jest + Supertest + mongodb-memory-server)

```bash
cd server
npm test
```

### Frontend (Vitest + React Testing Library)

```bash
cd client
npm test
```

## API Summary

Base URL: `/api` (all routes except `/auth/register`, `/auth/login`, and `/health` require `Authorization: Bearer <token>`).

- `GET /api/health` — Health check
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login user
- `GET /api/auth/me` — Get current user
- `POST /api/groups` — Create group
- `GET /api/groups` — List user's groups
- `GET /api/groups/:id` — Get group details
- `POST /api/groups/:id/members` — Add member by email
- `DELETE /api/groups/:id` — Delete group (creator only)
- `POST /api/groups/:id/expenses` — Create expense
- `GET /api/groups/:id/expenses?paidBy=&page=&limit=` — List expenses
- `PUT /api/expenses/:expenseId` — Update expense (creator only)
- `DELETE /api/expenses/:expenseId` — Delete expense (creator only)
- `GET /api/groups/:id/balances` — Get net balances & simplified settlement suggestions
- `POST /api/groups/:id/settlements` — Record a settlement payment
- `GET /api/groups/:id/settlements` — List settlement history

## Known Limitations

- Only **equal** and **exact** splits are supported (no percentage or share-based splits).
- Group members must already be registered users.
- Single currency (INR, stored as integer paise).
- No password reset or email verification flows.
- JWT is stored in `localStorage` (httpOnly cookies are a future improvement).
- No pagination on settlements or members lists.
- Greedy debt simplification produces at most `n - 1` transactions but is not guaranteed globally optimal for all graph topologies.
- No real-time WebSocket updates; refresh to see changes made by other members.
