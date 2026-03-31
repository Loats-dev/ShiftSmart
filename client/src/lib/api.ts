import { getToken } from './auth'

const BASE_URL = 'http://localhost:3001/api'

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || 'Request failed')
  }

  return res.json() as Promise<T>
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string, role?: string) =>
    request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, role }),
    }),

  // Users
  getUsers: () => request<any[]>('/users'),

  // Shifts
  getShifts: (week?: string) =>
    request<any[]>(`/shifts${week ? `?week=${week}` : ''}`),

  createShift: (data: {
    employeeId: number
    date: string
    startTime: string
    endTime: string
    position?: string
  }) => request<any>('/shifts', { method: 'POST', body: JSON.stringify(data) }),

  deleteShift: (id: number) =>
    request<any>(`/shifts/${id}`, { method: 'DELETE' }),

  // Availability
  getAvailability: (userId: number) =>
    request<any[]>(`/availability/${userId}`),

  setAvailability: (slots: Array<{ dayOfWeek: number; startTime: string; endTime: string }>) =>
    request<any[]>('/availability', { method: 'PUT', body: JSON.stringify(slots) }),

  // Swaps
  getSwaps: () => request<any[]>('/swaps'),

  requestSwap: (targetId: number, shiftId: number) =>
    request<any>('/swaps', { method: 'POST', body: JSON.stringify({ targetId, shiftId }) }),

  updateSwap: (id: number, status: 'approved' | 'denied') =>
    request<any>(`/swaps/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
}
