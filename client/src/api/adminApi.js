// Zapytania panelu administratora – wszystkie wymagają tokenu (auth: true).
import { request } from './httpClient.js';

// GET /api/bookings – lista z filtrami, sortowaniem i stronicowaniem.
// Puste filtry pomijamy, żeby nie wysyłać np. "status=".
export async function getBookings(query) {
  const params = new URLSearchParams(
    Object.entries(query).filter(([, value]) => value !== '' && value !== null && value !== undefined),
  );
  return request(`/bookings?${params}`, { auth: true });
}

// PUT /api/bookings/:id – zapis zmian (termin, dane klienta, notatka).
export async function updateBooking(id, changes) {
  return request(`/bookings/${id}`, { method: 'PUT', body: JSON.stringify(changes), auth: true });
}

// DELETE /api/bookings/:id – anulowanie rezerwacji (serwer zmienia status, nie usuwa danych).
export async function cancelBooking(id) {
  return request(`/bookings/${id}`, { method: 'DELETE', auth: true });
}
