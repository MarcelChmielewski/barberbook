import { Booking, BOOKING_STATUS } from '../models/Booking.js';
import { generateSlotStarts, getVisitEnd, isInPast } from '../services/scheduleService.js';

// GET /api/slots?from=...&to=...
// Zwraca wszystkie terminy w zakresie ze statusem: free (wolny), booked (zajęty), past (minął).
// Celowo NIE zwraca żadnych danych osobowych klientów – tylko godziny.
export async function getSlots(req, res) {
  const { from, to } = req.validated;

  const bookings = await Booking.find({
    status: BOOKING_STATUS.CONFIRMED,
    start: { $gte: from, $lt: to },
  })
    .select('start')
    .lean();

  const bookedTimes = new Set(bookings.map((booking) => booking.start.getTime()));

  const slots = generateSlotStarts(from, to).map((start) => {
    let status = 'free';
    if (isInPast(start)) status = 'past';
    else if (bookedTimes.has(start.getTime())) status = 'booked';

    return { start: start.toISOString(), end: getVisitEnd(start).toISOString(), status };
  });

  res.json({ slots });
}
