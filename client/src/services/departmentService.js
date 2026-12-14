import api from './api';

export async function fetchDepartments({ activeOnly = false } = {}) {
  const response = await api.get('/departments', {
    params: activeOnly ? { activeOnly: 'true' } : undefined,
  });
  return response.data;
}

export async function createDepartment(payload) {
  const response = await api.post('/departments', payload);
  return response.data;
}

export async function seedDefaultDepartments() {
  const response = await api.post('/departments/seed');
  return response.data;
}

export async function updateDepartment(id, payload) {
  const response = await api.patch(`/departments/${id}`, payload);
  return response.data;
}

export async function deleteDepartment(id) {
  const response = await api.delete(`/departments/${id}`);
  return response.data;
}
