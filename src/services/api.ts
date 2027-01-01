import type { User } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401 && getToken()) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    throw new Error('Session expired. Please sign in again.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}

// Auth
export async function signup(name: string, email: string, password: string) {
  const res = await fetch(`${API_BASE}/users/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  return handleResponse<{ success: boolean; message: string; data: any; token: string }>(res);
}

export async function signin(email: string, password: string) {
  const res = await fetch(`${API_BASE}/users/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<{ success: boolean; message: string; data: any; token: string }>(res);
}

export async function signinAsGuest() {
  const res = await fetch(`${API_BASE}/users/guest`, { method: 'POST' });
  return handleResponse<{ success: boolean; message: string; data: User; token: string }>(res);
}

// User
export async function getUserProfile(id: string) {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    headers: authHeaders(),
  });
  return handleResponse<{ success: boolean; data: any }>(res);
}

export async function updateUserProfile(
  id: string,
  payload: { name?: string; email?: string }
) {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleResponse<{ success: boolean; message: string; data: any }>(res);
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  const res = await fetch(`${API_BASE}/users/change-password`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleResponse<{ success: boolean; message: string }>(res);
}

// Expenses
export async function getExpenses() {
  const res = await fetch(`${API_BASE}/expenses`, {
    headers: authHeaders(),
  });
  return handleResponse<{ success: boolean; data: any[] }>(res);
}

export async function addExpense(expense: {
  title: string;
  amount: number;
  currency: string;
  notes?: string;
  expenseDate: string;
  tagId?: string;
}) {
  const res = await fetch(`${API_BASE}/expenses`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(expense),
  });
  return handleResponse<{ success: boolean; data: any }>(res);
}

export async function updateExpense(
  id: string,
  expense: Partial<{
    title: string;
    amount: number;
    currency: string;
    notes: string;
    expenseDate: string;
    tagId: string;
  }>
) {
  const res = await fetch(`${API_BASE}/expenses/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(expense),
  });
  return handleResponse<{ success: boolean; data: any }>(res);
}

export async function deleteExpense(id: string) {
  const res = await fetch(`${API_BASE}/expenses/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleResponse<{ success: boolean; message: string }>(res);
}

// Tags
export async function getTags() {
  const res = await fetch(`${API_BASE}/tags`, {
    headers: authHeaders(),
  });
  return handleResponse<{ success: boolean; data: any[] }>(res);
}

// Chatbot
interface ChatStreamEvent {
  type: 'chunk' | 'done' | 'error';
  delta?: string;
  timestamp?: string;
  message?: string;
}

/**
 * Sends a chat message and streams the reply (newline-delimited JSON).
 * Calls onChunk for each piece of text; resolves with the reply's timestamp.
 */
export async function streamChatMessage(
  message: string,
  conversationHistory: { role: string; content: string }[],
  onChunk: (delta: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch(`${API_BASE}/chatbot/chat/stream`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ message, conversationHistory }),
    signal,
  });
  if (!res.ok || !res.body) {
    await handleResponse(res);
    throw new Error('Failed to get response');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line) as ChatStreamEvent;
      if (event.type === 'chunk' && event.delta) onChunk(event.delta);
      else if (event.type === 'done') return event.timestamp ?? new Date().toISOString();
      else if (event.type === 'error') throw new Error(event.message || 'Failed to get response');
    }
  }
  throw new Error('Connection closed before the reply finished');
}
