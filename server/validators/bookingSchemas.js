// Reguły walidacji danych przychodzących do API (biblioteka Zod).
// Serwer NIGDY nie ufa danym z przeglądarki – sprawdza je zawsze sam.
import { z } from 'zod';
import { BOOKING_STATUS } from '../models/Booking.js';

const MAX_RANGE_DAYS = 62; // GET /api/slots: najwyżej ok. 2 miesiące naraz
const MAX_PAGE_SIZE = 50;

// Polski numer: 9 cyfr, opcjonalnie +48 na początku, dozwolone spacje i myślniki.
const PHONE_PATTERN = /^(\+48)?[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{3}$/;

function requiredText(fieldName, min, max) {
  return z
    .string({ error: `Pole „${fieldName}” jest wymagane.` })
    .trim()
    .min(min, `Pole „${fieldName}” musi mieć co najmniej ${min} znaki.`)
    .max(max, `Pole „${fieldName}” może mieć maksymalnie ${max} znaków.`);
}

// Pola rezerwacji – wspólne dla tworzenia i edycji.
const bookingFields = {
  firstName: requiredText('Imię', 2, 50),
  lastName: requiredText('Nazwisko', 2, 50),
  email: z
    .string({ error: 'Pole „E-mail” jest wymagane.' })
    .trim()
    .toLowerCase()
    .pipe(z.email('Podaj poprawny adres e-mail.')),
  phone: z
    .string({ error: 'Pole „Telefon” jest wymagane.' })
    .trim()
    .regex(PHONE_PATTERN, 'Podaj poprawny numer telefonu (9 cyfr, np. 600 123 456).'),
  start: z.coerce.date({ error: 'Podaj poprawną datę i godzinę wizyty.' }),
  note: z.string().trim().max(300, 'Notatka może mieć maksymalnie 300 znaków.'),
};

// POST /api/bookings – wszystkie pola wymagane, poza notatką.
export const createBookingSchema = z.object({
  ...bookingFields,
  note: bookingFields.note.optional().default(''),
});

// PUT /api/bookings/:id – każde pole opcjonalne (zmieniamy tylko to, co przyszło),
// ale musi przyjść przynajmniej jedno.
export const updateBookingSchema = z
  .object(bookingFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Nie podano żadnych zmian.',
    path: ['general'],
  });

// GET /api/bookings – filtry, sortowanie i stronicowanie listy dla administratora.
export const listBookingsQuerySchema = z.object({
  dateFrom: z.iso.date('Data „od” musi mieć format RRRR-MM-DD.').optional(),
  dateTo: z.iso.date('Data „do” musi mieć format RRRR-MM-DD.').optional(),
  status: z.enum(Object.values(BOOKING_STATUS), 'Nieznany status rezerwacji.').optional(),
  lastName: z.string().trim().max(50).optional(),
  sortBy: z.enum(['start', 'lastName', 'status', 'createdAt'], 'Nie można sortować po tym polu.').default('start'),
  sortOrder: z.enum(['asc', 'desc'], 'Kierunek sortowania to asc albo desc.').default('asc'),
  page: z.coerce.number().int().min(1, 'Numer strony musi być ≥ 1.').default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE, `Na jednej stronie może być najwyżej ${MAX_PAGE_SIZE} rezerwacji.`)
    .default(10),
});

export const slotsQuerySchema = z
  .object({
    from: z.coerce.date({ error: 'Parametr „from” musi być poprawną datą.' }),
    to: z.coerce.date({ error: 'Parametr „to” musi być poprawną datą.' }),
  })
  .refine(({ from, to }) => to > from, {
    message: 'Data „to” musi być późniejsza niż „from”.',
    path: ['to'],
  })
  .refine(({ from, to }) => to - from <= MAX_RANGE_DAYS * 24 * 60 * 60 * 1000, {
    message: `Zakres dat może obejmować najwyżej ${MAX_RANGE_DAYS} dni.`,
    path: ['to'],
  });
