# SplitMate — Shared Expense Tracker

A full-stack MERN application for roommates, hostel mates, and trip groups to record shared expenses, split costs fairly among selected participants, view live net balances, and settle debts with minimal transactions.

---

## Features & Functionality

- **Authentication**: JWT + bcrypt registration, login, and persistent session (`/api/auth/*`).
- **Groups**: Create groups, add registered members by email, view group details, and delete groups (creator only).
- **Flexible Expense Splitting**:
  - **Equal**: Distributes remainder paise one-by-one to the first participants so shares always sum to the exact total.
  - **Exact**: Specify exact rupee/paise amounts per participant with live remaining/over indicators.
  - **Percentage**: Specify percentages up to 2 decimal places (stored as integer basis points, summing to `10000`) using the largest-remainder method.
  - **Shares**: Specify positive integer weights (e.g., `2:1:1`) using integer math and the largest-remainder method.
- **Selective Participants**: Split any expense among any chosen subset of group members (minimum 1); the payer does not have to be a participant.
- **Expense Management**: Add, edit, and delete expenses (creator only) and filter expenses by payer.
- **Balances & Debt Simplification**: Real-time net balance calculation in integer paise and greedy minimum-transaction settlement suggestions (at most `n - 1` payments).
- **Settlements**: Record settlement payments (with one-click prefill from suggested settlements) and view settlement history.

---

## Technologies Used

- **Backend**: Node.js 20+, Express.js, MongoDB + Mongoose, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Morgan
- **Frontend**: React 18, Vite, React Router DOM, Axios, Lucide React
- **Testing & Tooling**: Jest, Supertest, `mongodb-memory-server` (backend); Vitest, React Testing Library, `@testing-library/jest-dom`, jsdom (frontend); ESLint, Prettier, Nodemon

---

## Application Architecture

SplitMate follows a strict layered backend architecture and integer-only money design:

```text
Request ─▶ Routes (Express)
             │
             ├─▶ Middleware: protect (JWT) ─▶ validate (Zod) ─▶ requireGroupMember
             ▼
         Controllers (thin, wrapped in asyncHandler)
             │
             ▼
         Services (business logic & pure calculations)
             ├─▶ split.service.js   (pure functions: equal, exact, percentage, shares)
             ├─▶ balance.service.js (pure functions: net balances & greedy simplification)
             └─▶ auth / group / expense / settlement services
             │
             ▼
         Models (Mongoose: User, Group, Expense, Settlement)
```

### Key Design Decisions
- **Integer Paise Money Rule**: All monetary amounts are stored as **integers in paise** (`₹10.50 = 1050`). Percentages are stored as **integer basis points** (`50.00% = 5000`). Weighted splits (`percentage`, `shares`) use `BigInt` integer division and the **largest remainder method** so `sum(share) === amount` always holds without floating-point drift.
- **Centralized Error Handling**: Services and middleware throw `ApiError(statusCode, message, errors)`. `asyncHandler` forwards rejections to `errorHandler`, which normalizes Zod, Mongoose (`ValidationError`, `CastError`, duplicate key `11000`), and JWT errors into a consistent JSON response:
  ```json
  { "success": false, "message": "Validation failed", "errors": [{ "field": "participants", "message": "..." }] }
  ```

### Project Structure

```text
.
├── AGENTS.md                  # AI assistant rules & coding conventions
├── IMPLEMENTATION_PLAN.md     # Phased design & architecture plan
├── AI_USAGE_LOG.md            # Log of AI-assisted development activities
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/            # env.js, db.js
│       ├── controllers/       # thin Express controllers
│       ├── middleware/        # auth, validate, groupMember, errorHandler
│       ├── models/            # User, Group, Expense, Settlement
│       ├── routes/            # auth, group, expense, settlement routes
│       ├── services/          # pure split/balance logic + DB services
│       ├── tests/             # Jest unit & Supertest integration tests
│       ├── utils/             # ApiError, asyncHandler
│       └── validators/        # Zod schemas
└── client/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/               # Axios client & resource helpers
        ├── components/        # ExpenseForm, ExpenseList, BalanceCard, SettleUpTab, ...
        ├── context/           # AuthContext, ToastContext
        ├── hooks/             # useGroups, useGroupDetail
        ├── pages/             # Login, Register, Dashboard, GroupDetail
        ├── routes/            # ProtectedRoute
        ├── tests/             # Vitest + React Testing Library tests
        └── utils/             # money.js (paise <-> rupees & basis points)
```

---

## Setup & Installation Instructions

### Prerequisites
- Node.js 20+ and npm
- MongoDB (local instance or MongoDB Atlas connection string)

### 1. Clone the Repository
```bash
git clone <your-github-repo-url>
cd splitmate
```

### 2. Backend Setup (`server/`)
```bash
cd server
cp .env.example .env
# Edit .env with your MongoDB URI and a strong JWT_SECRET
npm install
```

#### Backend Environment Variables (`server/.env`)
| Variable | Description | Default |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Environment (`development` / `production` / `test`) | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/splitmate` |
| `JWT_SECRET` | Secret key for signing JWTs | — |
| `JWT_EXPIRES_IN` | Token expiration | `7d` |
| `CLIENT_URL` | Allowed CORS origin for frontend | `http://localhost:5173` |

### 3. Frontend Setup (`client/`)
```bash
cd ../client
cp .env.example .env
npm install
```

#### Frontend Environment Variables (`client/.env`)
| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

---

## Instructions to Run the Application

Open two terminals:

**Terminal 1 — Start the Backend API (`http://localhost:5000`)**
```bash
cd server
npm run dev
```

**Terminal 2 — Start the Frontend App (`http://localhost:5173`)**
```bash
cd client
npm run dev
```

### Running Tests & Linter
```bash
# Backend unit & integration tests (Jest + Supertest + mongodb-memory-server)
cd server
npm test
npm run lint

# Frontend unit & component tests (Vitest + React Testing Library) and build
cd client
npm test
npm run build
```

---

## Demonstration & Walkthrough

### Typical User Flow
1. **Register & Login**: Create accounts for group members (e.g., Aman, Riya, Kabir) via `/register` and sign in at `/login`.
2. **Create a Group & Add Members**: On the Dashboard (`/`), click **Create Group** (e.g., *"Flat 402"*), open the group, and add roommates by email in the **Members** tab.
3. **Add Expenses**: Click **Add Expense**, choose **Paid By**, select participants under **Split between** (using checkboxes, *Select all*, or *Clear*), and pick **Equal**, **Exact**, **Percentage**, or **Shares** with live remaining indicators.
4. **View Balances**: Open the **Balances** tab to see each member's net balance (`Gets back ₹...` / `Owes ₹...`) and minimal **Suggested Settlements**.
5. **Settle Up**: Click **Settle** on a suggested payment (or open the **Settle up** tab) to record a payment and zero out balances.

> *Tip: Add screenshots or a screen-recording link here before submitting (e.g., `![Dashboard](./docs/screenshots/dashboard.png)`).*

---

## AI Development Experience (Using Code0)

I used **Code0** as an AI coding assistant throughout the build of SplitMate. To keep generated code consistent with the project's architecture, I maintained [AGENTS.md](file:///d:/MERN_stack_project/AGENTS.md) (defining the stack, layered architecture, integer-paise rule, `ApiError` convention, and ESLint/ES-module rules) and [IMPLEMENTATION_PLAN.md](file:///d:/MERN_stack_project/IMPLEMENTATION_PLAN.md) as persistent context. Every generated module was reviewed and verified independently with unit tests, Supertest integration tests, and React Testing Library tests.

### Specific Tasks Where Code0 Was Used
1. **Project Scaffolding & Configuration**: Generated the `server/` and `client/` directory structure, `package.json` scripts, ESLint/Prettier configuration, and environment templates.
2. **Pure Split & Balance Services**: Implemented `split.service.js` (`equal`, `exact`, `percentage`, and `shares` using `BigInt` largest-remainder math) and `balance.service.js` (zero-sum net balance calculation and greedy debt simplification), along with Jest unit tests including a 100-iteration randomized `sum(share) === amount` invariant check.
3. **Express API, Zod Validators & Error Handling**: Built Mongoose schemas, Zod request validators in `server/src/validators/`, thin controllers wrapped in `asyncHandler`, and centralized `ApiError`/`errorHandler` mapping, verified with Supertest + `mongodb-memory-server` integration tests.
4. **React Frontend & Interactive ExpenseForm**: Built the `AuthContext`, Axios interceptors, `GroupDetail` tabs, and `ExpenseForm` with selective participant checkboxes, live remaining-amount/percentage indicators, and edit-mode prefill, verified with Vitest + React Testing Library.
5. **Documentation & Test Debugging**: Assisted in diagnosing `mongodb-memory-server` Jest hook timeouts and updating project documentation (`README.md` and `AI_USAGE_LOG.md`).

---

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
- `POST /api/groups/:id/expenses` — Create expense (`equal`, `exact`, `percentage`, `shares`)
- `GET /api/groups/:id/expenses?paidBy=&page=&limit=` — List expenses
- `PUT /api/expenses/:expenseId` — Update expense (creator only)
- `DELETE /api/expenses/:expenseId` — Delete expense (creator only)
- `GET /api/groups/:id/balances` — Get net balances & simplified settlement suggestions
- `POST /api/groups/:id/settlements` — Record a settlement payment
- `GET /api/groups/:id/settlements` — List settlement history

---

## Known Limitations

- Group members must already be registered users.
- Single currency (INR, stored as integer paise).
- No receipt uploads, password reset, or email verification flows.
- JWT is stored in `localStorage` (httpOnly cookies are a future improvement).
- No pagination on settlements or members lists.
- Greedy debt simplification produces at most `n - 1` transactions but is not guaranteed globally optimal for all graph topologies.
- No real-time WebSocket updates; refresh to see changes made by other members.
