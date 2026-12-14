import api from './api';

export async function registerCitizen({ name, email, password }) {
  const response = await api.post('/auth/register', {
    name,
    email,
    password,
  });
  return response.data;
}

export async function loginUser({ email, password }) {
  const response = await api.post('/auth/login', {
    email,
    password,
  });
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

export async function logoutUser() {
  const response = await api.post('/auth/logout');
  return response.data;
}

export async function checkAdminAccess() {
  const response = await api.get('/auth/admin-check');
  return response.data;
}
