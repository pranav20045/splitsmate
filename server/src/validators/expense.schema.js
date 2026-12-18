import { z } from 'zod';
import { objectIdRegex } from './group.schema.js';

const objectIdField = (label) => z.string().regex(objectIdRegex, `Invalid ${label}`);

const expenseBodySchema = z
  .object({
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(1, 'Description is required')
      .max(100, 'Description must be at most 100 characters'),
    amount: z
      .number({ required_error: 'Amount is required', invalid_type_error: 'Amount must be a number' })
      .int('Amount must be an integer in paise')
      .positive('Amount must be greater than 0'),
    paidBy: objectIdField('paidBy user ID'),
    splitType: z.enum(['equal', 'exact'], {
      errorMap: () => ({ message: 'Split type must be equal or exact' }),
    }),
    participants: z.array(objectIdField('participant user ID')).optional(),
    splits: z
      .array(
        z.object({
          user: objectIdField('split user ID'),
          share: z
            .number({ invalid_type_error: 'Share must be a number' })
            .int('Share must be an integer in paise')
            .nonnegative('Share cannot be negative'),
        })
      )
      .optional(),
    date: z.coerce.date().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.splitType === 'equal') {
      if (!data.participants || data.participants.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['participants'],
          message: 'At least one participant is required for equal split',
        });
      }
    } else if (data.splitType === 'exact') {
      if (!data.splits || data.splits.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['splits'],
          message: 'At least one split entry is required for exact split',
        });
      } else {
        const total = data.splits.reduce((sum, s) => sum + s.share, 0);
        if (total !== data.amount) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['splits'],
            message: 'Exact splits must sum to the total amount',
          });
        }
      }
    }
  });

export const createExpenseSchema = {
  params: z.object({
    id: objectIdField('group ID'),
  }),
  body: expenseBodySchema,
};

export const updateExpenseSchema = {
  params: z.object({
    expenseId: objectIdField('expense ID'),
  }),
  body: expenseBodySchema,
};

export const expenseIdParamSchema = {
  params: z.object({
    expenseId: objectIdField('expense ID'),
  }),
};

export const listExpensesQuerySchema = {
  params: z.object({
    id: objectIdField('group ID'),
  }),
  query: z.object({
    paidBy: objectIdField('paidBy user ID').optional().or(z.literal('')),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  }),
};

export const createSettlementSchema = {
  params: z.object({
    id: objectIdField('group ID'),
  }),
  body: z
    .object({
      from: objectIdField('from user ID'),
      to: objectIdField('to user ID'),
      amount: z
        .number({ required_error: 'Amount is required', invalid_type_error: 'Amount must be a number' })
        .int('Amount must be an integer in paise')
        .positive('Amount must be greater than 0'),
      note: z.string().trim().max(200, 'Note must be at most 200 characters').optional(),
    })
    .refine((data) => data.from !== data.to, {
      message: 'Payer and recipient must be different users',
      path: ['to'],
    }),
};
