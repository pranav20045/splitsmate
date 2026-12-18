# AI Usage Log

## Activity 1: Project Scaffolding & Architecture Setup
- **Prompt/Task:** Initialize `server/` and `client/` structure, ESLint/Prettier config, `.env.example`, `.gitignore`, and `AGENTS.md` following `IMPLEMENTATION_PLAN.md`.
- **What was verified independently:** Confirmed `package.json` scripts, ES module setup (`"type": "module"`), and directory layout match the specification.

## Activity 2: Pure Split & Balance Services + Unit Tests
- **Prompt/Task:** Implement `split.service.js` and `balance.service.js` using integer paise arithmetic and greedy debt simplification, along with Jest unit tests.
- **What was verified independently:** Verified remainder-paise distribution (`10000 / 3 -> 3334, 3333, 3333`), zero-sum net balance invariant across expenses and settlements, and greedy simplification output.

## Activity 3: Express API, Zod Validation & Integration Tests
- **Prompt/Task:** Implement Mongoose models, Zod schemas in `validators/`, thin controllers wrapped in `asyncHandler`, `ApiError` + central `errorHandler`, and Supertest + `mongodb-memory-server` integration tests.
- **What was verified independently:** Verified status codes (200, 201, 400, 401, 403, 404, 409) and standardized `{ success, data/message/errors }` JSON shapes across auth, group, expense, and settlement flows.

## Activity 4: React 18 + Vite Frontend & Vitest Suite
- **Prompt/Task:** Build `AuthContext`, `ToastContext`, Axios interceptors, `ProtectedRoute`, `Dashboard`, `GroupDetail` (Expenses, Balances, Settle up, Members tabs), `ExpenseForm`, and Vitest unit/component tests.
- **What was verified independently:** Verified `money.js` formatting/conversion edge cases, `ExpenseForm` validation errors, `ProtectedRoute` redirect behavior, and Vite production build.
