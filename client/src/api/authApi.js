// Logowanie i wylogowanie administratora.
import { request } from './httpClient.js';
import { clearToken, saveToken } from '../auth/tokenStorage.js';

// POST /api/auth/login – przy sukcesie zapisuje token JWT w przeglądarce.
export async function login(loginName, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ login: loginName, password }),
  });
  saveToken(data.token);
}

// Wylogowanie = usunięcie tokenu. Serwer nic nie pamięta o sesjach (API jest bezstanowe).
export function logout() {
  clearToken();
}
