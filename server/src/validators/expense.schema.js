import { z } from 'zod';
import { objectIdRegex } from './group.schema.js';

const objectIdField = (label) => z.string().regex(objectIdRegex, `Invalid ${label}`);

const participantEntrySchema = z.object({
  user: objectIdField('participant user ID'),
  value: z
    .number({ invalid_type_error: 'Participant value must be an integer' })
    .int('Participant value must be an integer')
    .optional(),
});

const legacySplitEntrySchema = z.object({
  user: objectIdField('split user ID'),
  share: z
    .number({ invalid_type_error: 'Share must be a number' })
    .int('Share must be an integer in paise')
    .nonnegative('Share cannot be negative'),
});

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
    splitType: z.enum(['equal', 'exact', 'percentage', 'shares'], {
      errorMap: () => ({ message: 'Split type must be equal, exact, percentage, or shares' }),
    }),
    participants: z
      .array(z.union([objectIdField('participant user ID'), participantEntrySchema]))
      .optional(),
    splits: z.array(legacySplitEntrySchema).optional(),
    date: z.coerce.date().optional(),
  })
  .superRefine((data, ctx) => {
    const entries = data.participants;

    if (data.splitType === 'exact' && (!entries || entries.length === 0) && data.splits?.length) {
      const seen = new Set();
      let total = 0;
      for (const s of data.splits) {
        if (seen.has(s.user)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['splits'],
            message: 'Duplicate participants are not allowed',
          });
          return;
        }
        seen.add(s.user);
        total += s.share;
      }
      if (total !== data.amount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['splits'],
          message: 'Exact splits must sum to the total amount',
        });
      }
      return;
    }

    if (!entries || entries.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['participants'],
        message: 'At least one participant is required',
      });
      return;
    }

    const seen = new Set();
    for (const entry of entries) {
      const userId = typeof entry === 'string' ? entry : entry.user;
      if (seen.has(userId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['participants'],
          message: 'Duplicate participants are not allowed',
        });
        return;
      }
      seen.add(userId);
    }

    if (data.splitType === 'equal') {
      return;
    }

    const objectEntries = entries.map((entry) =>
      typeof entry === 'string' ? { user: entry, value: undefined } : entry
    );

    if (data.splitType === 'exact') {
      let total = 0;
      for (const entry of objectEntries) {
        if (!Number.isInteger(entry.value) || entry.value < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['participants'],
            message: 'Each exact split value must be a non-negative integer in paise',
          });
          return;
        }
        total += entry.value;
      }
      if (total !== data.amount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['participants'],
          message: 'Exact splits must sum to the total amount',
        });
      }
    } else if (data.splitType === 'percentage') {
      let totalBps = 0;
      for (const entry of objectEntries) {
        if (!Number.isInteger(entry.value) || entry.value < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['participants'],
            message: 'Each percentage value must be a non-negative integer in basis points',
          });
          return;
        }
        totalBps += entry.value;
      }
      if (totalBps !== 10000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['participants'],
          message: 'Percentage splits must sum to 10000 basis points (100%)',
        });
      }
    } else if (data.splitType === 'shares') {
      for (const entry of objectEntries) {
        if (!Number.isInteger(entry.value) || entry.value <= 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['participants'],
            message: 'Each share weight must be a positive integer',
          });
          return;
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
