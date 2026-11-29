import { Booking, BOOKING_STATUS } from '../models/Booking.js';
import {
  getVisitEnd,
  isInPast,
  isValidSlotStart,
  startOfDay,
  startOfNextDay,
} from '../services/scheduleService.js';
import {
  sendBookingCancellation,
  sendBookingChange,
  sendBookingConfirmation,
} from '../services/emailService.js';
import { HttpError } from '../utils/HttpError.js';

const SLOT_TAKEN_MESSAGE = 'Ten termin jest już zajęty. Wybierz inną godzinę.';

// Kod błędu MongoDB oznaczający naruszenie unikalnego indeksu.
const DUPLICATE_KEY_ERROR = 11000;

// Sprawdza, czy termin można zarezerwować. Rzuca HttpError, jeśli nie.
// excludeId – przy edycji pomijamy samą edytowaną rezerwację.
async function assertSlotAvailable(start, excludeId = null) {
  if (!isValidSlotStart(start)) {
    throw new HttpError(400, 'Wybrana godzina jest poza godzinami pracy salonu.');
  }
  if (isInPast(start)) {
    throw new HttpError(400, 'Nie można zarezerwować terminu w przeszłości.');
  }

  const query = { start, status: BOOKING_STATUS.CONFIRMED };
  if (excludeId) query._id = { $ne: excludeId };

  if (await Booking.exists(query)) {
    throw new HttpError(409, SLOT_TAKEN_MESSAGE);
  }
}

// Zapis do bazy z obsługą sytuacji, gdy dwie osoby zajmą termin w tej samej chwili:
// sprawdzenie wyżej przeszło u obu, ale unikalny indeks w bazie wpuści tylko pierwszą.
async function saveWithSlotCheck(saveOperation) {
  try {
    return await saveOperation();
  } catch (error) {
    if (error.code === DUPLICATE_KEY_ERROR) throw new HttpError(409, SLOT_TAKEN_MESSAGE);
    throw error;
  }
}

async function findBookingOr404(id) {
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, 'Nie znaleziono rezerwacji.');
  return booking;
}

// Zabezpiecza tekst wpisany przez użytkownika przed użyciem w wyrażeniu regularnym.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// POST /api/bookings – nowa rezerwacja (dostępne dla każdego).
export async function createBooking(req, res) {
  const data = req.validated;
  await assertSlotAvailable(data.start);

  // Koniec wizyty liczy serwer – nie ufamy temu, co przyśle przeglądarka.
  const booking = await saveWithSlotCheck(() =>
    Booking.create({ ...data, end: getVisitEnd(data.start) }),
  );
  sendBookingConfirmation(booking);
  res.status(201).json({ message: 'Rezerwacja została potwierdzona.', booking });
}

// GET /api/bookings – lista dla administratora: filtry, sortowanie, stronicowanie.
export async function listBookings(req, res) {
  const { dateFrom, dateTo, status, lastName, sortBy, sortOrder, page, limit } = req.validated;

  const filter = {};
  if (status) filter.status = status;
  if (lastName) filter.lastName = { $regex: escapeRegex(lastName), $options: 'i' };
  if (dateFrom || dateTo) {
    filter.start = {};
    if (dateFrom) filter.start.$gte = startOfDay(dateFrom);
    if (dateTo) filter.start.$lt = startOfNextDay(dateTo);
  }

  const direction = sortOrder === 'desc' ? -1 : 1;
  // Drugi klucz sortowania sprawia, że kolejność jest zawsze taka sama (np. przy równych nazwiskach).
  const sort = sortBy === 'start' ? { start: direction } : { [sortBy]: direction, start: 1 };

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .collation({ locale: 'pl' }) // polska kolejność alfabetyczna (Ł po L, Ś po S itd.)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  res.json({
    bookings,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// PUT /api/bookings/:id – edycja przez administratora (termin, dane, notatka).
export async function updateBooking(req, res) {
  const changes = req.validated;
  const booking = await findBookingOr404(req.params.id);

  if (booking.status === BOOKING_STATUS.CANCELLED) {
    throw new HttpError(400, 'Nie można edytować anulowanej rezerwacji.');
  }

  const previousStart = booking.start;
  const startChanged = changes.start && changes.start.getTime() !== previousStart.getTime();
  if (startChanged) {
    await assertSlotAvailable(changes.start, booking._id);
    changes.end = getVisitEnd(changes.start);
  } else {
    delete changes.start;
  }

  booking.set(changes);
  // Czy coś naprawdę się zmieniło? (Zapis bez zmian nie powinien wysyłać e-maila.)
  const hasChanges = booking.isModified();
  await saveWithSlotCheck(() => booking.save());

  if (hasChanges) sendBookingChange(booking, startChanged ? previousStart : null);
  res.json({ message: 'Zmiany zostały zapisane.', booking });
}

// DELETE /api/bookings/:id – anulowanie (zmiana statusu, a NIE usunięcie z bazy).
export async function cancelBooking(req, res) {
  const booking = await findBookingOr404(req.params.id);

  if (booking.status === BOOKING_STATUS.CANCELLED) {
    throw new HttpError(400, 'Ta rezerwacja jest już anulowana.');
  }

  booking.status = BOOKING_STATUS.CANCELLED;
  await booking.save();
  sendBookingCancellation(booking);
  res.json({ message: 'Rezerwacja została anulowana.', booking });
}
