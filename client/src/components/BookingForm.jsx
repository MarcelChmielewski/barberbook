import { useState } from 'react';
import FormField from './FormField.jsx';
import { validateBookingForm, NOTE_MAX_LENGTH } from '../utils/validation.js';

const EMPTY_FORM = { firstName: '', lastName: '', email: '', phone: '', note: '' };

// Formularz z danymi klienta. Po poprawnym wypełnieniu wywołuje onSubmit(dane).
// serverError – błąd zwrócony przez serwer: { message, fields: { pole: komunikat } }.
function BookingForm({ onSubmit, onCancel, isSubmitting, serverError }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [clientErrors, setClientErrors] = useState({});

  // Błędy z przeglądarki mają pierwszeństwo, a jeśli ich nie ma – pokazujemy te z serwera.
  const errors = { ...serverError?.fields, ...clientErrors };

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault(); // nie przeładowuj strony
    const validationErrors = validateBookingForm(values);
    setClientErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) {
      onSubmit(values);
    }
  }

  return (
    <form className="booking-form" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <p className="alert alert--error" role="alert">{serverError.message}</p>
      )}

      <div className="booking-form__row">
        <FormField id="firstName" label="Imię *" error={errors.firstName}>
          <input id="firstName" name="firstName" autoComplete="given-name"
            value={values.firstName} onChange={handleChange} />
        </FormField>
        <FormField id="lastName" label="Nazwisko *" error={errors.lastName}>
          <input id="lastName" name="lastName" autoComplete="family-name"
            value={values.lastName} onChange={handleChange} />
        </FormField>
      </div>

      <div className="booking-form__row">
        <FormField id="email" label="E-mail *" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email"
            value={values.email} onChange={handleChange} />
        </FormField>
        <FormField id="phone" label="Telefon *" error={errors.phone}>
          <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="600 123 456"
            value={values.phone} onChange={handleChange} />
        </FormField>
      </div>

      <FormField id="note" label="Notatka (opcjonalnie)" error={errors.note}>
        <textarea id="note" name="note" rows="3" maxLength={NOTE_MAX_LENGTH}
          placeholder="np. strzyżenie + broda" value={values.note} onChange={handleChange} />
      </FormField>

      <div className="booking-form__actions">
        <button type="button" className="button button--secondary" onClick={onCancel}>
          Anuluj
        </button>
        <button type="submit" className="button button--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie…' : 'Zarezerwuj'}
        </button>
      </div>
    </form>
  );
}

export default BookingForm;
