// Adresy dotyczące rezerwacji: /api/bookings
import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  listBookings,
  updateBooking,
} from '../controllers/bookingsController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validate } from '../middleware/validate.js';
import {
  createBookingSchema,
  listBookingsQuerySchema,
  updateBookingSchema,
} from '../validators/bookingSchemas.js';

const router = Router();

// Dla każdego (klient rezerwuje wizytę)
router.post('/', validate(createBookingSchema), createBooking);

// Tylko dla administratora – requireAdmin sprawdza token JWT przed resztą
router.get('/', requireAdmin, validate(listBookingsQuerySchema, 'query'), listBookings);
router.put('/:id', requireAdmin, validate(updateBookingSchema), updateBooking);
router.delete('/:id', requireAdmin, cancelBooking);

export default router;
