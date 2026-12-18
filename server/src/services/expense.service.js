import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import { ApiError } from '../utils/ApiError.js';
import { buildSplits } from './split.service.js';

const assertGroupMembers = (group, userIds, fieldName) => {
  const memberSet = new Set(group.members.map((m) => m.toString()));
  for (const uid of userIds) {
    if (!memberSet.has(uid.toString())) {
      throw new ApiError(400, 'All participants and payer must be members of the group', [
        { field: fieldName, message: 'User is not a member of this group' },
      ]);
    }
  }
};

const populateExpense = (query) =>
  query
    .populate('paidBy', 'name email')
    .populate('createdBy', 'name email')
    .populate('splits.user', 'name email');

/**
 * Creates a new expense in a group after validating membership and splits.
 */
export const createExpense = async ({ group, userId, payload }) => {
  const { description, amount, paidBy, splitType, participants, splits, date } = payload;

  assertGroupMembers(group, [paidBy], 'paidBy');

  const computedSplits = buildSplits({ amount, splitType, participants, splits });
  assertGroupMembers(
    group,
    computedSplits.map((s) => s.user),
    splitType === 'equal' ? 'participants' : 'splits'
  );

  const expense = await Expense.create({
    group: group._id,
    description,
    amount,
    paidBy,
    splitType,
    splits: computedSplits,
    createdBy: userId,
    date: date || new Date(),
  });

  return populateExpense(Expense.findById(expense._id));
};

/**
 * Lists expenses for a group with optional paidBy filter and pagination.
 */
export const listGroupExpenses = async ({ groupId, paidBy, page = 1, limit = 20 }) => {
  const filter = { group: groupId };
  if (paidBy) {
    filter.paidBy = paidBy;
  }

  const skip = (page - 1) * limit;
  const [expenses, total] = await Promise.all([
    populateExpense(Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit)),
    Expense.countDocuments(filter),
  ]);

  return {
    expenses,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

/**
 * Updates an expense (creator only).
 */
export const updateExpense = async ({ expenseId, userId, payload }) => {
  const expense = await Expense.findById(expenseId);
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  if (expense.createdBy.toString() !== userId.toString()) {
    throw new ApiError(403, 'Only the expense creator can edit this expense');
  }

  const group = await Group.findById(expense.group);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const { description, amount, paidBy, splitType, participants, splits, date } = payload;

  assertGroupMembers(group, [paidBy], 'paidBy');
  const computedSplits = buildSplits({ amount, splitType, participants, splits });
  assertGroupMembers(
    group,
    computedSplits.map((s) => s.user),
    splitType === 'equal' ? 'participants' : 'splits'
  );

  expense.description = description;
  expense.amount = amount;
  expense.paidBy = paidBy;
  expense.splitType = splitType;
  expense.splits = computedSplits;
  if (date) {
    expense.date = date;
  }

  await expense.save();
  return populateExpense(Expense.findById(expense._id));
};

/**
 * Deletes an expense (creator only).
 */
export const deleteExpense = async ({ expenseId, userId }) => {
  const expense = await Expense.findById(expenseId);
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  if (expense.createdBy.toString() !== userId.toString()) {
    throw new ApiError(403, 'Only the expense creator can delete this expense');
  }

  await Expense.deleteOne({ _id: expense._id });
};
