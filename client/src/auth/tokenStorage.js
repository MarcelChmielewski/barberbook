// Przechowywanie tokenu JWT administratora w pamięci przeglądarki (localStorage).
// Token przetrwa odświeżenie strony, a wylogowanie po prostu go usuwa.
const TOKEN_KEY = 'barberbook_admin_token';

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Token JWT ma 3 części oddzielone kropkami. Środkowa (payload) zawiera m.in. "exp" – czas wygaśnięcia.
// Odczytujemy go tylko po to, żeby nie pokazywać panelu z przeterminowanym tokenem.
// Prawdziwe sprawdzenie (podpisu) i tak robi serwer przy każdym zapytaniu.
export function hasValidToken() {
  const token = getToken();
  if (!token) return false;

  try {
    const payloadBase64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(payloadBase64));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}
