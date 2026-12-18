import { ApiError } from '../utils/ApiError.js';

/**
 * Formats Zod issues into { field, message } entries.
 * @param {import('zod').ZodError} zodError
 */
const formatZodIssues = (zodError) =>
  zodError.issues.map((issue) => ({
    field: issue.path.join('.') || 'request',
    message: issue.message,
  }));

/**
 * Express middleware that validates req.body, req.params, and/or req.query with Zod schemas.
 * @param {{ body?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny }} schemas
 */
export const validate = (schemas) => (req, _res, next) => {
  const errors = [];

  if (schemas.params) {
    const result = schemas.params.safeParse(req.params);
    if (!result.success) {
      errors.push(...formatZodIssues(result.error));
    } else {
      req.params = result.data;
    }
  }

  if (schemas.query) {
    const result = schemas.query.safeParse(req.query);
    if (!result.success) {
      errors.push(...formatZodIssues(result.error));
    } else {
      req.query = result.data;
    }
  }

  if (schemas.body) {
    const result = schemas.body.safeParse(req.body);
    if (!result.success) {
      errors.push(...formatZodIssues(result.error));
    } else {
      req.body = result.data;
    }
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }

  return next();
};
