// Wszystkie zapytania front-endu o terminy i rezerwacje są w tym jednym pliku.
import { request } from './httpClient.js';

// GET /api/slots – lista terminów: [{ start, end, status: 'free' | 'booked' | 'past' }]
export async function getSlots(from, to) {
  const params = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  const data = await request(`/slots?${params}`);
  return data.slots;
}

// POST /api/bookings – nowa rezerwacja. Przy błędzie rzuca ApiError (np. 409 – termin zajęty).
export async function createBooking(bookingData) {
  return request('/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });
}
