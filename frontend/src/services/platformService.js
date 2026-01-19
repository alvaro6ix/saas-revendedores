import api from './api';

export const getPlatforms = async () => {
  const response = await api.get('/platforms');
  return response.data;
};

export const createPlatform = async (data) => {
  const response = await api.post('/platforms', data);
  return response.data;
};

export const deletePlatform = async (id) => {
  const response = await api.delete(`/platforms/${id}`);
  return response.data;
};