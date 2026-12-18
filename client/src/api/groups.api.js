import { apiClient } from './client.js';

export const listGroupsApi = async () => {
  const { data } = await apiClient.get('/groups');
  return data.data.groups;
};

export const createGroupApi = async (payload) => {
  const { data } = await apiClient.post('/groups', payload);
  return data.data.group;
};

export const getGroupApi = async (groupId) => {
  const { data } = await apiClient.get(`/groups/${groupId}`);
  return data.data.group;
};

export const addMemberApi = async (groupId, email) => {
  const { data } = await apiClient.post(`/groups/${groupId}/members`, { email });
  return data.data.group;
};

export const deleteGroupApi = async (groupId) => {
  const { data } = await apiClient.delete(`/groups/${groupId}`);
  return data.data;
};
