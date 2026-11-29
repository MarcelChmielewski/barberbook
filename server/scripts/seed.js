// Skrypt "seed": czyści kolekcję rezerwacji i wypełnia ją przykładowymi danymi.
// Uruchomienie: npm run seed   (UWAGA: usuwa wszystkie istniejące rezerwacje!)
import { DateTime } from 'luxon';
import { connectToDatabase, disconnectFromDatabase } from '../config/db.js';
import { SCHEDULE } from '../config/schedule.js';
import { Booking, BOOKING_STATUS } from '../models/Booking.js';
import { generateSlotStarts, getVisitEnd } from '../services/scheduleService.js';

// Fikcyjni klienci (dane wymyślone, adresy w domenie example.com nie istnieją).
const SAMPLE_CLIENTS = [
  { firstName: 'Jan', lastName: 'Kowalski', phone: '600 100 200', note: 'strzyżenie + broda' },
  { firstName: 'Piotr', lastName: 'Nowak', phone: '601 222 333', note: '' },
  { firstName: 'Tomasz', lastName: 'Wiśniewski', phone: '602 333 444', note: 'tylko broda' },
  { firstName: 'Michał', lastName: 'Wójcik', phone: '603 444 555', note: '' },
  { firstName: 'Kamil', lastName: 'Kamiński', phone: '604 555 666', note: 'krótko po bokach' },
  { firstName: 'Adam', lastName: 'Lewandowski', phone: '605 666 777', note: '' },
  { firstName: 'Paweł', lastName: 'Zieliński', phone: '606 777 888', note: 'strzyżenie maszynką' },
  { firstName: 'Marek', lastName: 'Szymański', phone: '607 888 999', note: '' },
];

const DAYS_AHEAD = 14;
const BOOKINGS_COUNT = 20;
const CANCELLED_EVERY = 5; // co piąta rezerwacja będzie anulowana

function toEmail(client) {
  const plain = `${client.firstName}.${client.lastName}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l');
  return `${plain}@example.com`;
}

// Wybiera co któryś termin z najbliższych dni, żeby rezerwacje były "porozrzucane".
function pickSlotStarts() {
  const from = DateTime.now().setZone(SCHEDULE.timeZone).plus({ days: 1 }).startOf('day');
  const to = from.plus({ days: DAYS_AHEAD });
  const allStarts = generateSlotStarts(from.toJSDate(), to.toJSDate());
  const step = Math.max(1, Math.floor(allStarts.length / BOOKINGS_COUNT));
  return allStarts.filter((_, index) => index % step === 1).slice(0, BOOKINGS_COUNT);
}

async function seed() {
  await connectToDatabase();

  const { deletedCount } = await Booking.deleteMany({});
  console.log(`Usunięto ${deletedCount} starych rezerwacji.`);

  const bookings = pickSlotStarts().map((start, index) => {
    const client = SAMPLE_CLIENTS[index % SAMPLE_CLIENTS.length];
    const isCancelled = (index + 1) % CANCELLED_EVERY === 0;
    return {
      ...client,
      email: toEmail(client),
      start,
      end: getVisitEnd(start),
      status: isCancelled ? BOOKING_STATUS.CANCELLED : BOOKING_STATUS.CONFIRMED,
    };
  });

  await Booking.insertMany(bookings);
  const cancelled = bookings.filter((booking) => booking.status === BOOKING_STATUS.CANCELLED).length;
  console.log(`Dodano ${bookings.length} rezerwacji (w tym ${cancelled} anulowanych).`);
}

try {
  await seed();
} catch (error) {
  console.error('Seed nie powiódł się:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectFromDatabase();
}
