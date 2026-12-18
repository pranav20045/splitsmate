# Implementation Plan: SplitMate (Shared Expense Tracker)

A MERN application for roommates, hostel mates, and trip groups to record shared expenses, see who owes whom, and settle up.

---

## 1. Problem Statement

People sharing a flat, hostel, or trip pay for things from their own pockets (rent, groceries, WiFi, cab rides). Tracking this in chats or notebooks causes confusion and awkward money conversations. 

**SplitMate** lets a group record expenses, splits them automatically, shows live balances, and suggests the minimum number of payments needed to settle everything.

**Why this project fits the task:**
- Real, relatable problem with clear user workflows
- Non-trivial backend logic (balance calculation, debt simplification) that is genuinely testable
- Touches every layer: auth, relational-style data in MongoDB, validation, error handling, protected routes
- Small enough to finish and polish, large enough to show structure

---

## 2. Scope

### In scope (MVP)
1. Register / login (JWT)
2. Create a group and add members (by email of registered users)
3. Add an expense: description, amount, paid by, split type, participants
4. Split types: **Equal** and **Exact amounts**
5. View group balances ("A owes B ₹X")
6. Simplified settlement suggestions (minimum transactions)
7. Record a settlement payment
8. Edit / delete an expense (only the creator)
9. Expense list with basic filtering by member

### Out of scope (document as known limitations)
- Percentage / share-based splits
- Multi-currency
- Receipt uploads
- Email invites for non-registered users
- Real payment integration
- Offline mode

---

## 3. Tech Stack

| Layer | Choice |
|---|---|
| Database | MongoDB (Atlas or local) + Mongoose |
| Backend | Node.js 20+, Express.js |
| Frontend | React 18 + Vite, React Router, Axios |
| State | React Context + hooks (keep it simple) |
| Styling | Tailwind CSS (or plain CSS modules) |
| Auth | JWT + bcrypt |
| Validation | Zod (backend and frontend form checks) |
| Testing | Jest + Supertest + mongodb-memory-server (backend), Vitest + React Testing Library (frontend) |
| Tooling | ESLint, Prettier, dotenv, nodemon |

**Money rule:** store all amounts as **integers in paise** (₹10.50 = 1050). This avoids floating-point bugs. Convert only at the UI edge.

---

## 4. Project Structure

```
splitmate/
├── README.md
├── IMPLEMENTATION_PLAN.md
├── AI_USAGE_LOG.md
├── AGENTS.md                  # context file for AI tools (see section 13)
├── .gitignore
├── server/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js          # entry: connect DB, start app
│       ├── app.js             # express app, middleware, routes
│       ├── config/
│       │   ├── db.js
│       │   └── env.js
│       ├── models/
│       │   ├── User.js
│       │   ├── Group.js
│       │   ├── Expense.js
│       │   └── Settlement.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── group.controller.js
│       │   ├── expense.controller.js
│       │   └── settlement.controller.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   ├── group.routes.js
│       │   ├── expense.routes.js
│       │   └── settlement.routes.js
│       ├── services/
│       │   ├── balance.service.js     # core logic, pure functions
│       │   └── split.service.js       # equal/exact split calculation
│       ├── middleware/
│       │   ├── auth.js                # verify JWT
│       │   ├── validate.js            # Zod wrapper
│       │   ├── groupMember.js         # ensure user belongs to group
│       │   └── errorHandler.js
│       ├── validators/
│       │   ├── auth.schema.js
│       │   ├── group.schema.js
│       │   └── expense.schema.js
│       ├── utils/
│       │   ├── ApiError.js
│       │   └── asyncHandler.js
│       └── tests/
│           ├── unit/balance.service.test.js
│           ├── unit/split.service.test.js
│           └── integration/
│               ├── auth.test.js
│               ├── group.test.js
│               └── expense.test.js
└── client/
    ├── package.json
    ├── .env.example
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/                # axios instance + per-resource functions
        ├── context/AuthContext.jsx
        ├── hooks/              # useGroups, useExpenses, useBalances
        ├── components/         # Navbar, ExpenseForm, ExpenseList, BalanceCard, ...
        ├── pages/              # Login, Register, Dashboard, GroupDetail
        ├── routes/ProtectedRoute.jsx
        ├── utils/money.js      # paise <-> rupees formatting
        └── tests/
```

**Architecture rules**
- Routes → controllers → services → models. Controllers stay thin; business logic lives in `services/`.
- `balance.service.js` and `split.service.js` are **pure functions** (no DB calls), so they are easy to unit-test.
- All errors flow through `ApiError` and the central `errorHandler`.

---

## 5. Data Models

### User
```js
{ name: String (required, 2-50),
  email: String (required, unique, lowercase),
  passwordHash: String (required, select: false),
  createdAt, updatedAt }
```

### Group
```js
{ name: String (required, 2-60),
  members: [{ type: ObjectId, ref: 'User' }],   // includes creator
  createdBy: ObjectId (ref User),
  createdAt, updatedAt }
```
Index: `members`.

### Expense
```js
{ group: ObjectId (ref Group, required, indexed),
  description: String (required, max 100),
  amount: Number (integer paise, > 0),
  paidBy: ObjectId (ref User, must be group member),
  splitType: 'equal' | 'exact',
  splits: [{ user: ObjectId, share: Number }],  // sum(share) === amount
  createdBy: ObjectId,
  date: Date (default now),
  createdAt, updatedAt }
```
Index: `{ group: 1, date: -1 }`.

### Settlement
```js
{ group: ObjectId, from: ObjectId, to: ObjectId,
  amount: Number (integer paise, > 0), note: String, createdAt }
```

---

## 6. API Design

Base URL: `/api`. All routes except auth require `Authorization: Bearer <token>`.

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/auth/register` | name, email, password → user + token |
| POST | `/auth/login` | email, password → user + token |
| GET | `/auth/me` | current user |

### Groups
| Method | Route | Description |
|---|---|---|
| POST | `/groups` | create group |
| GET | `/groups` | groups of current user |
| GET | `/groups/:id` | group detail with populated members |
| POST | `/groups/:id/members` | add member by email |
| DELETE | `/groups/:id` | creator only; delete group and its expenses |

### Expenses
| Method | Route | Description |
|---|---|---|
| POST | `/groups/:id/expenses` | add expense |
| GET | `/groups/:id/expenses?paidBy=&page=&limit=` | list, newest first |
| PUT | `/expenses/:expenseId` | creator only |
| DELETE | `/expenses/:expenseId` | creator only |

### Balances & Settlements
| Method | Route | Description |
|---|---|---|
| GET | `/groups/:id/balances` | net balance per member + suggested payments |
| POST | `/groups/:id/settlements` | record a payment |
| GET | `/groups/:id/settlements` | settlement history |

### Standard response shapes
```json
// success
{ "success": true, "data": { ... } }

// error
{ "success": false, "message": "Validation failed",
  "errors": [{ "field": "amount", "message": "Must be greater than 0" }] }
```

Status codes: 200, 201, 400 (validation), 401 (no/invalid token), 403 (not a member / not owner), 404, 409 (duplicate email), 500.

---

## 7. Core Logic

### Equal split
`share = floor(amount / n)`; distribute the remainder paise one by one to the first participants so `sum(shares) === amount`.

Example: ₹100.00 among 3 → 3334, 3333, 3333 paise.

### Exact split
Validate `sum(shares) === amount` exactly; otherwise return 400.

### Net balance per member
```
net[user] = (total paid by user) 
          - (total of user's shares across expenses)
          + (settlements paid by user)
          - (settlements received by user)
```
Positive = others owe them. Negative = they owe others. Sum of all nets must be **0** (add this as an assertion/test).

### Debt simplification (greedy)
1. Split members into creditors (net > 0) and debtors (net < 0).
2. Sort both by magnitude, descending.
3. Repeatedly match the largest debtor with the largest creditor, transferring `min(|debt|, credit)`.
4. Continue until all are zero.

Produces at most `n - 1` payments.

---

## 8. Validation & Error Handling

**Backend (Zod schemas in `validators/`)**
- Email format, password min 8 chars
- Amount: positive integer
- `paidBy` and all split participants must be members of the group
- Exact splits must sum to the amount
- Valid ObjectId on all `:id` params
- Settlement `from !== to`

**Error handling**
- `asyncHandler` wraps controllers so rejections reach `errorHandler`
- Mongoose errors mapped: `ValidationError` → 400, duplicate key (11000) → 409, `CastError` → 400
- JWT errors → 401
- Unknown routes → 404 JSON
- Never leak stack traces in production

**Frontend**
- Inline field errors from the `errors` array
- Global toast for network / 500 errors
- Axios interceptor: on 401, clear token and redirect to login
- Loading and empty states on every list

---

## 9. Frontend Pages & Workflows

| Page | Purpose |
|---|---|
| `/register`, `/login` | Auth forms |
| `/` Dashboard | List groups, "Create group" modal |
| `/groups/:id` | Tabs: **Expenses**, **Balances**, **Settle up**, **Members** |

**Primary user workflow**
1. Register → login
2. Create group "Flat 402" → add roommates by email
3. Add expense "Groceries ₹1,200, paid by Aman, split equally among all"
4. Open Balances tab → see "Riya owes Aman ₹400"
5. Riya clicks "Settle" → records ₹400 payment → balances update to zero

---

## 10. Build Phases

Work in this order. Commit after each phase with a clear message.

**Phase 1: Setup**
- Initialise repo, `server/` and `client/`, ESLint + Prettier, `.env.example`, `.gitignore`
- Connect to MongoDB, health-check route `/api/health`

**Phase 2: Auth**
- User model, register/login/me, auth middleware, error handler
- Integration tests for auth

**Phase 3: Groups**
- Group model and endpoints, `groupMember` middleware
- Integration tests

**Phase 4: Expenses and split logic**
- `split.service.js` with unit tests **first**
- Expense endpoints, edit/delete permissions

**Phase 5: Balances and settlements**
- `balance.service.js` with unit tests **first** (including the sum-to-zero check)
- Balance and settlement endpoints

**Phase 6: Frontend foundation**
- Vite setup, router, AuthContext, axios instance, ProtectedRoute
- Login / Register pages

**Phase 7: Frontend features**
- Dashboard, GroupDetail with tabs, ExpenseForm (equal/exact toggle), BalanceCard, SettleUp

**Phase 8: Polish**
- Loading/empty/error states, responsive layout, money formatting
- Manual end-to-end walkthrough, fix bugs

**Phase 9: Documentation**
- README (setup, env vars, API summary, screenshots)
- Finalise `AI_USAGE_LOG.md` and known limitations

---

## 11. Testing Plan

### Unit tests (highest value)
- Equal split: divisible, non-divisible, single participant
- Exact split: valid sum, invalid sum
- Balances: single expense, multiple expenses, with settlements, nets sum to 0
- Simplification: 2 people, 3 people chain, already settled

### Integration tests (Supertest + mongodb-memory-server)
- Register duplicate email → 409
- Login wrong password → 401
- Access group without membership → 403
- Create expense with a non-member participant → 400
- Exact split not summing to amount → 400
- Edit expense as non-creator → 403
- Full flow: add expenses → balances → settle → balances zero

### Frontend tests (a few key ones)
- ExpenseForm shows validation errors
- Money formatter converts paise to ₹ correctly
- ProtectedRoute redirects when unauthenticated

### Manual test checklist
- [ ] Register, login, logout, refresh keeps session
- [ ] Create group, add member, reject unknown email
- [ ] Add equal and exact expense
- [ ] Edit and delete own expense; cannot touch others'
- [ ] Balances correct after each action
- [ ] Settlement zeroes the balance
- [ ] API errors show friendly messages in the UI

---

## 12. Known Limitations (to document in README)

- Only equal and exact splits supported
- Members must already be registered
- Single currency (INR)
- No password reset or email verification
- JWT stored in localStorage (XSS risk; httpOnly cookies are a future improvement)
- No pagination on settlements or members
- Debt simplification is greedy (good in practice, not guaranteed globally optimal)
- No real-time updates; the user must refresh to see others' changes

---

## 13. Using Code0 (AI Tool) Effectively

### Files that help AI tools work better

Create these early. They give Code0 persistent context so its output matches your architecture.

| File | Purpose |
|---|---|
| `AGENTS.md` (or the context file Code0 supports; check its docs) | Project rules for the AI: stack, folder structure, naming, money-in-paise rule, error handling pattern, "never put logic in controllers" |
| `IMPLEMENTATION_PLAN.md` | This file; paste or reference it so the AI knows the overall design |
| `docs/API.md` | Endpoint contract; keeps frontend and backend generation consistent |
| `.env.example` | Shows required config without secrets |
| `.eslintrc` + `.prettierrc` | The AI's code will follow your formatting automatically |
| `AI_USAGE_LOG.md` | Your required documentation (template below) |
| `README.md` | Setup steps; also helps AI understand how to run the project |

### Suggested `AGENTS.md` content
```markdown
# Project Rules for AI Assistants
- Stack: Node 20, Express, Mongoose, React 18 + Vite, Zod, Jest.
- Architecture: routes -> controllers -> services -> models. No business logic in controllers.
- All money is stored as integer paise. Never use floats for money.
- Throw ApiError(status, message); never send error responses manually.
- Wrap async controllers with asyncHandler.
- Validate every request body with a Zod schema in validators/.
- Write a unit test for every new service function.
- Use ES modules, async/await, no var, no console.log in committed code.
```

### Prompting tips
- Give one focused task per prompt ("Write `split.service.js` with equal and exact splits, integer paise, remainder distributed to first participants").
- Ask for tests together with the code.
- Paste the exact error and the relevant file when debugging.
- Review every diff before accepting it.

---

## 14. AI Usage Log (`AI_USAGE_LOG.md` template)

Record 3-5 real activities as you go. Don't write these at the end from memory. Below are suggested activities and what to verify.

### Activity 1: Scaffolding project structure and config
- **Prompt/Task:**
- **How Code0 helped:**
- **What I verified independently:** server boots, folder layout matches plan, env loading works
- **Outcome / changes I made:**

### Activity 2: Split and balance service logic
- **Prompt/Task:**
- **How Code0 helped:**
- **What I verified independently:** hand-calculated 3 scenarios, remainder-paise case, nets sum to 0
- **Outcome / changes I made:**

### Activity 3: Express API + Zod validation + error handling
- **Prompt/Task:**
- **How Code0 helped:**
- **What I verified independently:** tested each endpoint with Postman/Thunder Client, checked status codes and the error shape
- **Outcome / changes I made:**

### Activity 4: Debugging a real bug
- **Bug observed:**
- **How Code0 helped:**
- **What I verified independently:** reproduced before the fix, added a regression test, confirmed after
- **Outcome / changes I made:**

### Activity 5: React ExpenseForm / refactor / test generation
- **Prompt/Task:**
- **How Code0 helped:**
- **What I verified independently:** manual UI testing, edge cases, reviewed code for unnecessary complexity
- **Outcome / changes I made:**

> Be honest: note where Code0's output was wrong or needed fixing. That shows real verification and is valued more than a log of perfect results.

---

## 15. Definition of Done

- [ ] All MVP features work end to end
- [ ] Unit tests for split and balance services pass
- [ ] Integration tests for auth, groups, expenses pass
- [ ] No unhandled promise rejections; errors return consistent JSON
- [ ] README with setup instructions, env vars, and screenshots
- [ ] `AI_USAGE_LOG.md` with 3-5 activities completed
- [ ] Known limitations documented
- [ ] Clean git history with meaningful commits
- [ ] No secrets committed

---

## 16. Quick Start Commands

```bash
# Server
mkdir splitmate && cd splitmate
mkdir server client
cd server && npm init -y
npm i express mongoose bcryptjs jsonwebtoken zod cors dotenv helmet morgan
npm i -D nodemon jest supertest mongodb-memory-server eslint prettier

# Client
cd ../client
npm create vite@latest . -- --template react
npm i axios react-router-dom
npm i -D vitest @testing-library/react @testing-library/jest-dom
```
