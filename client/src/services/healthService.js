import api from './api';

/**
 * Fetches the backend API and MongoDB connection health status.
 */
export async function fetchHealthStatus() {
  const response = await api.get('/health');
  return response.data;
}
