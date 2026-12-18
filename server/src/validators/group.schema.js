import { z } from 'zod';

export const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const groupIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid group ID'),
  }),
};

export const createGroupSchema = {
  body: z.object({
    name: z
      .string({ required_error: 'Group name is required' })
      .trim()
      .min(2, 'Group name must be at least 2 characters')
      .max(60, 'Group name must be at most 60 characters'),
  }),
};

export const addMemberSchema = {
  params: groupIdParamSchema.params,
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Invalid email format'),
  }),
};
