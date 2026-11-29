// Funkcje zamieniające daty na czytelny polski zapis i na wartości pól formularza.

// np. "wtorek, 1 grudnia 2026, 10:00"
const longFormatter = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

// np. "wt., 01.12.2026, 10:00"
const shortFormatter = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const pad = (number) => String(number).padStart(2, '0');

export function formatDateTime(date) {
  return longFormatter.format(new Date(date));
}

export function formatShortDateTime(date) {
  return shortFormatter.format(new Date(date));
}

// Wartość dla <input type="date">, np. "2026-12-01" (czas lokalny).
export function toDateInputValue(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Godzina w formacie "HH:MM" (czas lokalny).
export function toTimeValue(date) {
  const d = new Date(date);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
