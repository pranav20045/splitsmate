import { useCallback, useEffect, useState } from 'react';
import { listExpensesApi } from '../api/expenses.api.js';
import { getGroupApi } from '../api/groups.api.js';
import { getBalancesApi, listSettlementsApi } from '../api/settlements.api.js';

export const useGroupDetail = (groupId) => {
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [paidByFilter, setPaidByFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshAll = useCallback(
    async (filterPaidBy = paidByFilter) => {
      setLoading(true);
      setError('');
      try {
        const [groupData, expensesData, balancesData, settlementsData] = await Promise.all([
          getGroupApi(groupId),
          listExpensesApi(groupId, filterPaidBy ? { paidBy: filterPaidBy } : {}),
          getBalancesApi(groupId),
          listSettlementsApi(groupId),
        ]);
        setGroup(groupData);
        setExpenses(expensesData.expenses);
        setBalances(balancesData.balances);
        setSuggestions(balancesData.suggestions);
        setSettlements(settlementsData);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load group details');
      } finally {
        setLoading(false);
      }
    },
    [groupId, paidByFilter]
  );

  useEffect(() => {
    refreshAll(paidByFilter);
  }, [refreshAll, paidByFilter]);

  return {
    group,
    expenses,
    balances,
    suggestions,
    settlements,
    paidByFilter,
    setPaidByFilter,
    loading,
    error,
    refreshAll,
  };
};
