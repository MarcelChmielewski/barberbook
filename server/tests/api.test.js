// Testy API (Jest + Supertest). Uruchomienie: npm test
// Testy używają OSOBNEJ bazy "barberbook_test" na tym samym klastrze Atlas,
// więc nie ruszają prawdziwych rezerwacji. Po testach baza testowa jest usuwana.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { DateTime } from 'luxon';

import app from '../app.js';
import { SCHEDULE } from '../config/schedule.js';
import { Booking } from '../models/Booking.js';

const TEST_DB_NAME = 'barberbook_test';
const ADMIN = { login: 'admin-testowy', password: 'haslo-testowe-123' };

// Najbliższy poniedziałek za co najmniej tydzień, 10:00 czasu warszawskiego – na pewno w przyszłości i w godzinach pracy.
const SLOT_START = DateTime.now()
  .setZone(SCHEDULE.timeZone)
  .plus({ weeks: 1 })
  .startOf('week')
  .set({ hour: 10 })
  .toUTC()
  .toISO();

const validBooking = {
  firstName: 'Jan',
  lastName: 'Testowy',
  email: 'jan.testowy@example.com',
  phone: '600 123 456',
  start: SLOT_START,
  note: 'strzyżenie + broda',
};

async function getAdminToken() {
  const response = await request(app).post('/api/auth/login').send(ADMIN);
  return response.body.token;
}

beforeAll(async () => {
  // Ustawienia tylko na czas testów: bez wysyłania e-maili i z testowym kontem admina.
  process.env.EMAIL_DISABLED = 'true';
  process.env.JWT_SECRET = 'sekret-tylko-do-testow';
  process.env.ADMIN_LOGIN = ADMIN.login;
  process.env.ADMIN_PASSWORD_HASH = await bcrypt.hash(ADMIN.password, 4);

  await mongoose.connect(process.env.MONGODB_URI, { dbName: TEST_DB_NAME });
  await Booking.syncIndexes(); // unikalny indeks musi istnieć, żeby test "409" miał sens
});

beforeEach(async () => {
  await Booking.deleteMany({}); // każdy test zaczyna od pustej kolekcji
});

afterAll(async () => {
  // Zabezpieczenie: usuwamy bazę tylko, jeśli to na pewno baza testowa.
  if (mongoose.connection.name === TEST_DB_NAME) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

describe('POST /api/bookings – rezerwacja', () => {
  test('poprawna rezerwacja → 201 i zapis w bazie', async () => {
    const response = await request(app).post('/api/bookings').send(validBooking);

    expect(response.status).toBe(201);
    expect(response.body.booking.status).toBe('potwierdzona');
    // Koniec wizyty wylicza serwer: start + 60 minut
    const end = new Date(response.body.booking.end).getTime();
    expect(end - new Date(SLOT_START).getTime()).toBe(SCHEDULE.visitDurationMinutes * 60 * 1000);
    expect(await Booking.countDocuments()).toBe(1);
  });

  test('termin już zajęty → 409', async () => {
    await request(app).post('/api/bookings').send(validBooking);
    const response = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking, email: 'ktos.inny@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/zajęty/);
  });

  test('dwie rezerwacje tego samego terminu w tej samej chwili → tylko jedna przechodzi', async () => {
    const [first, second] = await Promise.all([
      request(app).post('/api/bookings').send(validBooking),
      request(app).post('/api/bookings').send({ ...validBooking, email: 'drugi@example.com' }),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
    expect(await Booking.countDocuments()).toBe(1);
  });

  test('błędne dane → 400 z komunikatami dla pól', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking, email: 'to-nie-email', phone: '123' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toHaveProperty('email');
    expect(response.body.errors).toHaveProperty('phone');
  });

  test('niedziela (salon zamknięty) → 400', async () => {
    const sunday = DateTime.fromISO(SLOT_START).setZone(SCHEDULE.timeZone).set({ weekday: 7 }).toUTC().toISO();
    const response = await request(app).post('/api/bookings').send({ ...validBooking, start: sunday });

    expect(response.status).toBe(400);
  });

  test('termin w przeszłości → 400', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking, start: '2020-01-06T09:00:00.000Z' });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/przeszłości/);
  });
});

describe('GET /api/slots – wolne i zajęte terminy', () => {
  test('zajęty termin ma status "booked" i nie zawiera danych osobowych', async () => {
    await request(app).post('/api/bookings').send(validBooking);
    const from = DateTime.fromISO(SLOT_START).startOf('day').toUTC().toISO();
    const to = DateTime.fromISO(SLOT_START).endOf('day').toUTC().toISO();

    const response = await request(app).get('/api/slots').query({ from, to });

    expect(response.status).toBe(200);
    const slot = response.body.slots.find((s) => s.start === new Date(SLOT_START).toISOString());
    expect(slot.status).toBe('booked');
    expect(Object.keys(slot).sort()).toEqual(['end', 'start', 'status']);
  });
});

describe('Panel administratora – uwierzytelnianie JWT', () => {
  test('lista rezerwacji bez tokenu → 401', async () => {
    const response = await request(app).get('/api/bookings');
    expect(response.status).toBe(401);
  });

  test('lista rezerwacji z fałszywym tokenem → 401', async () => {
    const response = await request(app).get('/api/bookings').set('Authorization', 'Bearer abc.def.ghi');
    expect(response.status).toBe(401);
  });

  test('złe hasło przy logowaniu → 401', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ login: ADMIN.login, password: 'zle-haslo' });
    expect(response.status).toBe(401);
  });

  test('po zalogowaniu lista rezerwacji działa → 200', async () => {
    await request(app).post('/api/bookings').send(validBooking);
    const token = await getAdminToken();

    const response = await request(app).get('/api/bookings').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.pagination.total).toBe(1);
    expect(response.body.bookings[0].lastName).toBe('Testowy');
  });

  test('anulowanie zmienia status, a termin znów jest wolny', async () => {
    const created = await request(app).post('/api/bookings').send(validBooking);
    const token = await getAdminToken();

    const response = await request(app)
      .delete(`/api/bookings/${created.body.booking._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('anulowana');
    expect(await Booking.countDocuments()).toBe(1); // nie usunięto fizycznie

    const again = await request(app).post('/api/bookings').send(validBooking);
    expect(again.status).toBe(201);
  });
});
