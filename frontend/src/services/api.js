const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.DEV ? 'http://localhost/todolist/api' : '/api');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({
    success: false,
    message: 'Respuesta inválida del servidor.',
  }));

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || 'No se pudo completar la acción.');
  }

  return payload.data ?? payload;
}

export const api = {
  me() {
    return request('/auth/me');
  },
  login(data) {
    return request('/auth/login', { method: 'POST', body: JSON.stringify(data) });
  },
  register(data) {
    return request('/auth/register', { method: 'POST', body: JSON.stringify(data) });
  },
  updateProfile(data) {
    return request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) });
  },
  logout() {
    return request('/auth/logout', { method: 'POST' });
  },
  getTodos({ date, status = 'all', priority = 'all', carryPending = false }) {
    const params = new URLSearchParams({ date, status, priority });
    if (carryPending) {
      params.set('carry_pending', '1');
    }

    return request(`/todos?${params.toString()}`);
  },
  getCalendar({ month }) {
    const params = new URLSearchParams({ month });
    return request(`/calendar?${params.toString()}`);
  },
  createTodo(data) {
    return request('/todos', { method: 'POST', body: JSON.stringify(data) });
  },
  updateTodo(id, data) {
    return request(`/todos/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteTodo(id) {
    return request(`/todos/${id}`, { method: 'DELETE' });
  },
  completeTodo(id) {
    return request(`/todos/${id}/complete`, { method: 'PATCH' });
  },
  createSubtask(data) {
    return request('/subtasks', { method: 'POST', body: JSON.stringify(data) });
  },
  updateSubtask(id, data) {
    return request(`/subtasks/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteSubtask(id) {
    return request(`/subtasks/${id}`, { method: 'DELETE' });
  },
  toggleSubtask(id) {
    return request(`/subtasks/${id}/toggle`, { method: 'PATCH' });
  },
  moveSubtask(id, sortOrder) {
    return request(`/subtasks/${id}/move`, {
      method: 'PATCH',
      body: JSON.stringify({ sort_order: sortOrder }),
    });
  },
};
