import { useState } from 'react';
import FormField from '../FormField.jsx';
import { NOTE_MAX_LENGTH, validateBookingForm } from '../../utils/validation.js';
import { toDateInputValue, toTimeValue } from '../../utils/formatDate.js';
import { getSlotStartTimes } from '../../utils/schedule.js';

const SLOT_TIMES = getSlotStartTimes();

function toFormValues(booking) {
  return {
    firstName: booking.firstName,
    lastName: booking.lastName,
    email: booking.email,
    phone: booking.phone,
    note: booking.note ?? '',
    date: toDateInputValue(booking.start),
    time: toTimeValue(booking.start),
  };
}

// Formularz edycji rezerwacji w panelu administratora (termin, dane klienta, notatka).
function EditBookingForm({ booking, onSubmit, onCancel, isSubmitting, serverError }) {
  const [values, setValues] = useState(() => toFormValues(booking));
  const [clientErrors, setClientErrors] = useState({});
  const errors = { ...serverError?.fields, ...clientErrors };

  // Jeśli rezerwacja jest o nietypowej godzinie (np. ze starszych danych), też ją pokażmy na liście.
  const timeOptions = SLOT_TIMES.includes(values.time) ? SLOT_TIMES : [values.time, ...SLOT_TIMES];

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateBookingForm(values);
    if (!values.date) validationErrors.start = 'Wybierz dzień wizyty.';

    setClientErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const { date, time, ...personalData } = values;
    // Data + godzina w czasie lokalnym (Polska) → format ISO dla serwera.
    const start = new Date(`${date}T${time}`).toISOString();
    onSubmit({ ...personalData, start });
  }

  return (
    <form className="booking-form" onSubmit={handleSubmit} noValidate>
      {serverError && <p className="alert alert--error" role="alert">{serverError.message}</p>}

      <div className="booking-form__row">
        <FormField id="edit-date" label="Dzień *" error={errors.start}>
          <input id="edit-date" name="date" type="date" value={values.date} onChange={handleChange} />
        </FormField>
        <FormField id="edit-time" label="Godzina *">
          <select id="edit-time" name="time" value={values.time} onChange={handleChange}>
            {timeOptions.map((time) => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="booking-form__row">
        <FormField id="edit-firstName" label="Imię *" error={errors.firstName}>
          <input id="edit-firstName" name="firstName" value={values.firstName} onChange={handleChange} />
        </FormField>
        <FormField id="edit-lastName" label="Nazwisko *" error={errors.lastName}>
          <input id="edit-lastName" name="lastName" value={values.lastName} onChange={handleChange} />
        </FormField>
      </div>

      <div className="booking-form__row">
        <FormField id="edit-email" label="E-mail *" error={errors.email}>
          <input id="edit-email" name="email" type="email" value={values.email} onChange={handleChange} />
        </FormField>
        <FormField id="edit-phone" label="Telefon *" error={errors.phone}>
          <input id="edit-phone" name="phone" type="tel" value={values.phone} onChange={handleChange} />
        </FormField>
      </div>

      <FormField id="edit-note" label="Notatka" error={errors.note}>
        <textarea id="edit-note" name="note" rows="3" maxLength={NOTE_MAX_LENGTH}
          placeholder="np. strzyżenie + broda" value={values.note} onChange={handleChange} />
      </FormField>

      <div className="booking-form__actions">
        <button type="button" className="button button--secondary" onClick={onCancel}>Anuluj zmiany</button>
        <button type="submit" className="button button--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie…' : 'Zapisz zmiany'}
        </button>
      </div>
    </form>
  );
}

export default EditBookingForm;
