/**
 * Computes net balance in integer paise for each member.
 * net[user] = (total paid by user) - (total of user's shares)
 *           + (settlements paid by user) - (settlements received by user)
 *
 * Positive = others owe them. Negative = they owe others.
 * Sum of all nets is guaranteed to be 0.
 *
 * @param {string[]} memberIds
 * @param {Array<{ amount: number, paidBy: any, splits: Array<{ user: any, share: number }> }>} expenses
 * @param {Array<{ from: any, to: any, amount: number }>} settlements
 * @returns {Record<string, number>} Map of userId -> net balance in integer paise
 */
export const calculateNetBalances = (memberIds, expenses = [], settlements = []) => {
  const balances = {};
  for (const id of memberIds) {
    balances[id.toString()] = 0;
  }

  for (const expense of expenses) {
    const payerId = (expense.paidBy?._id ?? expense.paidBy).toString();
    if (balances[payerId] === undefined) {
      balances[payerId] = 0;
    }
    balances[payerId] += expense.amount;

    for (const split of expense.splits) {
      const userId = (split.user?._id ?? split.user).toString();
      if (balances[userId] === undefined) {
        balances[userId] = 0;
      }
      balances[userId] -= split.share;
    }
  }

  for (const settlement of settlements) {
    const fromId = (settlement.from?._id ?? settlement.from).toString();
    const toId = (settlement.to?._id ?? settlement.to).toString();
    if (balances[fromId] === undefined) {
      balances[fromId] = 0;
    }
    if (balances[toId] === undefined) {
      balances[toId] = 0;
    }
    balances[fromId] += settlement.amount;
    balances[toId] -= settlement.amount;
  }

  return balances;
};

/**
 * Simplifies net balances into at most n - 1 suggested settlement payments
 * using a greedy largest-creditor / largest-debtor matching algorithm.
 *
 * @param {Record<string, number>} netBalances
 * @returns {Array<{ from: string, to: string, amount: number }>}
 */
export const simplifyDebts = (netBalances) => {
  const creditors = [];
  const debtors = [];

  for (const [userId, balance] of Object.entries(netBalances)) {
    if (balance > 0) {
      creditors.push({ userId, amount: balance });
    } else if (balance < 0) {
      debtors.push({ userId, amount: -balance });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));
  debtors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));

  const suggestions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0) {
      suggestions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: transfer,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return suggestions;
};
