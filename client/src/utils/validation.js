// Walidacja formularza rezerwacji po stronie przeglądarki.
// To tylko wygoda dla użytkownika – serwer i tak sprawdzi dane jeszcze raz (etap 3).

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Polski numer: 9 cyfr, opcjonalnie +48 na początku, dozwolone spacje i myślniki.
const PHONE_PATTERN = /^(\+48)?[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{3}$/;

export const NOTE_MAX_LENGTH = 300;

// Zwraca obiekt z błędami, np. { email: 'Podaj poprawny adres e-mail.' }.
// Pusty obiekt oznacza, że wszystko jest w porządku.
export function validateBookingForm(values) {
  const errors = {};

  if (values.firstName.trim().length < 2) {
    errors.firstName = 'Podaj imię (co najmniej 2 znaki).';
  }
  if (values.lastName.trim().length < 2) {
    errors.lastName = 'Podaj nazwisko (co najmniej 2 znaki).';
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Podaj poprawny adres e-mail.';
  }
  if (!PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = 'Podaj poprawny numer telefonu (9 cyfr, np. 600 123 456).';
  }
  if (values.note.length > NOTE_MAX_LENGTH) {
    errors.note = `Notatka może mieć maksymalnie ${NOTE_MAX_LENGTH} znaków.`;
  }

  return errors;
}
