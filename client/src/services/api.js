const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getDashboard: () => request('/dashboard'),
  getTodaySummary: (date) =>
    request(`/summary/today${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  getCustomers: (search = '') =>
    request(`/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createCustomer: (payload) =>
    request('/customers', { method: 'POST', body: JSON.stringify(payload) }),
  getCustomer: (id) => request(`/customers/${id}`),
  getCustomerTransactions: (id) => request(`/customers/${id}/transactions`),
  getCustomerBalance: (id) => request(`/customers/${id}/balance`),
  getTransactions: (params = {}) => {
    const query = new URLSearchParams();
    if (params.type) query.set('type', params.type);
    if (params.date) query.set('date', params.date);
    if (params.customerId) query.set('customerId', params.customerId);
    if (params.limit) query.set('limit', params.limit);
    const qs = query.toString();
    return request(`/transactions${qs ? `?${qs}` : ''}`);
  },
  createTransaction: (payload) =>
    request('/transactions', { method: 'POST', body: JSON.stringify(payload) }),
  parseVoiceCommand: (payload) =>
    request('/voice/parse', { method: 'POST', body: JSON.stringify(payload) }),
  seedDemoData: (force = false) =>
    request('/dashboard/seed', { method: 'POST', body: JSON.stringify({ force }) }),
};
