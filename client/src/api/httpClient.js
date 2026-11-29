// Wspólna funkcja do wysyłania zapytań do serwera.
// Zamienia odpowiedzi z błędem na ApiError z czytelnym komunikatem po polsku.
import { clearToken, getToken } from '../auth/tokenStorage.js';

export class ApiError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message);
    this.status = status; // kod HTTP, np. 400, 401, 409 (0 = brak połączenia)
    this.fieldErrors = fieldErrors; // np. { email: 'Podaj poprawny adres e-mail.' }
  }
}

const CONNECTION_ERROR = 'Brak połączenia z serwerem. Sprawdź, czy serwer jest uruchomiony, i spróbuj ponownie.';

// auth: true – dołącz token administratora w nagłówku "Authorization: Bearer <token>".
export async function request(path, { auth = false, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`/api${path}`, { ...options, headers });
  } catch {
    throw new ApiError(CONNECTION_ERROR, 0);
  }

  // Odpowiedź może nie być JSON-em (np. gdy serwer w ogóle nie działa).
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (!data && response.status >= 500) throw new ApiError(CONNECTION_ERROR, response.status);
    // Serwer odrzucił token (wygasł albo jest zły) – usuwamy go, panel przekieruje do logowania.
    if (auth && response.status === 401) clearToken();
    const message = data?.message ?? `Nieoczekiwany błąd (kod ${response.status}).`;
    throw new ApiError(message, response.status, data?.errors ?? null);
  }

  return data;
}
