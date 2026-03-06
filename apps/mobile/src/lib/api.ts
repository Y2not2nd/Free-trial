import { supabase } from './supabase';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Not authenticated');
  }
  return {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
    'x-source': 'mobile',
  };
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || `Request failed: ${res.status}`);
  }
  return json;
}

export const api = {
  // Trials
  getTrials: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any>('GET', `/api/trials${qs}`);
  },
  getTrial: (id: string) => request<any>('GET', `/api/trials/${id}`),
  createTrial: (data: any) => request<any>('POST', '/api/trials', data),
  updateTrial: (id: string, data: any) => request<any>('PATCH', `/api/trials/${id}`, data),
  deleteTrial: (id: string) => request<void>('DELETE', `/api/trials/${id}`),

  // User
  getProfile: () => request<any>('GET', '/api/user/me'),
  updateProfile: (data: any) => request<any>('PATCH', '/api/user/me', data),
  register: (data?: any) => request<any>('POST', '/api/user/register', data || {}),

  // Services
  searchServices: (search: string) => request<any>('GET', `/api/services?search=${encodeURIComponent(search)}`),
  lookupService: (domain: string) => request<any>('GET', `/api/services/lookup?domain=${encodeURIComponent(domain)}`),
};
