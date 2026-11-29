// Model rezerwacji – opisuje, jak wygląda jeden dokument w kolekcji "bookings" w MongoDB.
import mongoose from 'mongoose';

export const BOOKING_STATUS = {
  CONFIRMED: 'potwierdzona',
  CANCELLED: 'anulowana',
};

const bookingSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    status: {
      type: String,
      enum: Object.values(BOOKING_STATUS),
      default: BOOKING_STATUS.CONFIRMED,
    },
  },
  {
    // Mongoose sam dopisze pola createdAt (utworzenie) i updatedAt (modyfikacja).
    timestamps: true,
  },
);

// Unikalny indeks: w bazie nie może być dwóch POTWIERDZONYCH rezerwacji o tej samej godzinie.
// Anulowane rezerwacje nie blokują terminu (dzięki partialFilterExpression).
// To ostatnia linia obrony, gdy dwie osoby klikną "Zarezerwuj" w tej samej chwili.
bookingSchema.index(
  { start: 1 },
  { unique: true, partialFilterExpression: { status: BOOKING_STATUS.CONFIRMED } },
);

// Indeksy przyspieszające listę w panelu admina (filtr po statusie i dacie, szukanie po nazwisku).
bookingSchema.index({ status: 1, start: 1 });
bookingSchema.index({ lastName: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
