// One API surface for the app. With VITE_API_URL set (e.g. http://localhost:8000/api)
// it calls the Laravel backend; without it, it uses the in-browser demo API.
import { mockApi } from './mock.js';

const BASE = import.meta.env.VITE_API_URL;

async function http(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(json.message || `Request failed (${res.status})`);
    e.status = res.status; e.errors = json.errors;
    throw e;
  }
  return json;
}

const qs = params => {
  const p = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== '' && v !== null);
  return p.length ? `?${new URLSearchParams(p)}` : '';
};

const laravelApi = {
  specialties: () => http('/specialties'),
  doctors: params => http(`/doctors${qs(params)}`),
  doctor: id => http(`/doctors/${id}`),
  slots: (id, date) => http(`/doctors/${id}/slots${qs({ date })}`),
  book: data => http('/appointments', { method: 'POST', body: data }),
  lookup: (ref, email) => http(`/appointments/${encodeURIComponent(ref.trim())}${qs({ email: email.trim() })}`),
  cancel: (ref, email) => http(`/appointments/${encodeURIComponent(ref.trim())}/cancel`, { method: 'POST', body: { email: email.trim() } }),
  login: (email, password) => http('/admin/login', { method: 'POST', body: { email, password } }),
  logout: token => http('/admin/logout', { method: 'POST', token }),
  dashboard: (date, token) => http(`/admin/dashboard${qs({ date })}`, { token }),
  appointments: (params, token) => http(`/admin/appointments${qs(params)}`, { token }),
  updateStatus: (id, status, token) => http(`/admin/appointments/${id}`, { method: 'PATCH', body: { status }, token }),
};

export const api = BASE ? laravelApi : mockApi;
export const isDemo = !BASE;
