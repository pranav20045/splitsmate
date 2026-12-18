import { apiClient } from './client.js';

export const getBalancesApi = async (groupId) => {
  const { data } = await apiClient.get(`/groups/${groupId}/balances`);
  return data.data;
};

export const createSettlementApi = async (groupId, payload) => {
  const { data } = await apiClient.post(`/groups/${groupId}/settlements`, payload);
  return data.data.settlement;
};

export const listSettlementsApi = async (groupId) => {
  const { data } = await apiClient.get(`/groups/${groupId}/settlements`);
  return data.data.settlements;
};
