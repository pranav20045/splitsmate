import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateNetBalances, simplifyDebts } from './balance.service.js';

/**
 * Computes net balances and simplified settlement suggestions for a group.
 */
export const getGroupBalances = async (group) => {
  await group.populate('members', 'name email');

  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: group._id }).lean(),
    Settlement.find({ group: group._id }).lean(),
  ]);

  const memberIds = group.members.map((m) => m._id.toString());
  const netMap = calculateNetBalances(memberIds, expenses, settlements);
  const rawSuggestions = simplifyDebts(netMap);

  const memberById = new Map(
    group.members.map((m) => [
      m._id.toString(),
      { _id: m._id, name: m.name, email: m.email },
    ])
  );

  const balances = group.members.map((m) => ({
    user: { _id: m._id, name: m.name, email: m.email },
    netBalance: netMap[m._id.toString()] ?? 0,
  }));

  const suggestions = rawSuggestions.map((s) => ({
    from: memberById.get(s.from) || { _id: s.from },
    to: memberById.get(s.to) || { _id: s.to },
    amount: s.amount,
  }));

  return { balances, suggestions };
};

/**
 * Records a settlement payment between two members of a group.
 */
export const createSettlement = async ({ group, payload }) => {
  const { from, to, amount, note } = payload;
  const memberSet = new Set(group.members.map((m) => m.toString()));

  if (!memberSet.has(from) || !memberSet.has(to)) {
    throw new ApiError(400, 'Both payer and recipient must be members of the group');
  }

  const settlement = await Settlement.create({
    group: group._id,
    from,
    to,
    amount,
    note: note || '',
  });

  return Settlement.findById(settlement._id)
    .populate('from', 'name email')
    .populate('to', 'name email');
};

/**
 * Lists settlement history for a group, newest first.
 */
export const listGroupSettlements = async (groupId) =>
  Settlement.find({ group: groupId })
    .populate('from', 'name email')
    .populate('to', 'name email')
    .sort({ createdAt: -1 });
