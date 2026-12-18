import { apiClient } from './client.js';

export const listExpensesApi = async (groupId, params = {}) => {
  const { data } = await apiClient.get(`/groups/${groupId}/expenses`, { params });
  return data.data;
};

export const createExpenseApi = async (groupId, payload) => {
  const { data } = await apiClient.post(`/groups/${groupId}/expenses`, payload);
  return data.data.expense;
};

export const updateExpenseApi = async (expenseId, payload) => {
  const { data } = await apiClient.put(`/expenses/${expenseId}`, payload);
  return data.data.expense;
};

export const deleteExpenseApi = async (expenseId) => {
  const { data } = await apiClient.delete(`/expenses/${expenseId}`);
  return data.data;
};
