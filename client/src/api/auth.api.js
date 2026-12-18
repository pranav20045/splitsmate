import { apiClient } from './client.js';

export const registerApi = async (payload) => {
  const { data } = await apiClient.post('/auth/register', payload);
  return data.data;
};

export const loginApi = async (payload) => {
  const { data } = await apiClient.post('/auth/login', payload);
  return data.data;
};

export const getMeApi = async () => {
  const { data } = await apiClient.get('/auth/me');
  return data.data;
};
