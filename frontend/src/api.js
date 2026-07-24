const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function getToken() {
  return localStorage.getItem('token');
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
}

export function getLocalDate() {
  return new Date().toLocaleDateString('en-CA'); // returns YYYY-MM-DD in the browser's local timezone
}

export function signup(name, email, password) {
  return apiFetch('/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) });
}

export function login(email, password) {
  return apiFetch('/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function getMe() {
  return apiFetch('/me');
}



export function fetchTranscript(url) {
  return apiFetch('/transcript', { method: 'POST', body: JSON.stringify({ url }) });
}

export function previewSection(text, method, sectionId) {
  return apiFetch('/sections/preview', { method: 'POST', body: JSON.stringify({ text, method, sectionId }) });
}

export function createSection(tasks, topic, durationDays, difficulty) {
  return apiFetch('/sections', { method: 'POST', body: JSON.stringify({ tasks, topic, durationDays, difficulty }) });
}

export function mergeSection(sectionId, tasks, difficulty) {
  return apiFetch(`/sections/${sectionId}/merge`, { method: 'POST', body: JSON.stringify({ tasks, difficulty }) });
}

export function getSections() {
  return apiFetch('/sections');
}

export function getSection(sectionId) {
  return apiFetch(`/sections/${sectionId}`);
}

export function checkinTask(sectionId, taskId) {
  return apiFetch(`/sections/${sectionId}/checkin`, {
    method: 'POST',
    body: JSON.stringify({ taskId, today: getLocalDate() }),
  });
}

export function getStreak(sectionId) {
  return apiFetch(`/sections/${sectionId}/streak?today=${getLocalDate()}`);
}
export function markOnboardingComplete() {
  return apiFetch('/me/onboarding-complete', { method: 'POST' });
}
export { getToken };