# Project Rules for AI Assistants
- Stack: Node 20+, Express, Mongoose, React 18 + Vite, Zod, Jest, Vitest.
- Architecture: routes -> controllers -> services -> models. No business logic in controllers.
- All money is stored as integer paise. Never use floats for money.
- Throw ApiError(status, message); never send error responses manually.
- Wrap async controllers with asyncHandler.
- Validate every request body/params/query with a Zod schema in validators/.
- Write a unit test for every new service function.
- Use ES modules, async/await, no var, no console.log in committed code.
