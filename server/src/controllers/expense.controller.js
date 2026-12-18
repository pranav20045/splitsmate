import {
  createExpense,
  deleteExpense,
  listGroupExpenses,
  updateExpense,
} from '../services/expense.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  const expense = await createExpense({
    group: req.group,
    userId: req.user._id,
    payload: req.body,
  });
  res.status(201).json({ success: true, data: { expense } });
});

export const list = asyncHandler(async (req, res) => {
  const { paidBy, page, limit } = req.query;
  const result = await listGroupExpenses({
    groupId: req.group._id,
    paidBy: paidBy || undefined,
    page,
    limit,
  });
  res.status(200).json({ success: true, data: result });
});

export const update = asyncHandler(async (req, res) => {
  const expense = await updateExpense({
    expenseId: req.params.expenseId,
    userId: req.user._id,
    payload: req.body,
  });
  res.status(200).json({ success: true, data: { expense } });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteExpense({
    expenseId: req.params.expenseId,
    userId: req.user._id,
  });
  res.status(200).json({ success: true, data: { message: 'Expense deleted' } });
});
