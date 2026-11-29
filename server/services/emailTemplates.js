// Treść e-maili: każda funkcja zwraca { subject, text, html }.
// "text" to wersja dla programów pocztowych bez HTML, "html" – ładniejsza wersja.
import { SCHEDULE } from '../config/schedule.js';

const SALON_NAME = 'BarberBook';
const APP_URL = () => process.env.APP_URL || 'http://localhost:5173';

const dateFormatter = new Intl.DateTimeFormat('pl-PL', {
  timeZone: SCHEDULE.timeZone,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatTerm(date) {
  return dateFormatter.format(new Date(date));
}

// Zabezpieczenie: dane wpisane przez klienta (np. imię, notatka) nie mogą "wstrzyknąć" HTML-a do e-maila.
function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Wspólny wygląd wszystkich wiadomości.
function layout(title, paragraphs) {
  const body = paragraphs.map((paragraph) => `<p style="margin:0 0 12px">${paragraph}</p>`).join('');
  return `
<div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;color:#1f1f1f">
  <h2 style="color:#b8860b;margin:0 0 16px">${SALON_NAME}</h2>
  <h3 style="margin:0 0 16px">${title}</h3>
  ${body}
  <p style="margin:24px 0 0;color:#6b6b6b;font-size:13px">Wiadomość wygenerowana automatycznie – prosimy na nią nie odpowiadać.</p>
</div>`;
}

function detailsHtml(booking) {
  const note = booking.note ? `<br>Notatka: ${escapeHtml(booking.note)}` : '';
  return `Termin: <strong>${formatTerm(booking.start)}</strong> (${SCHEDULE.visitDurationMinutes} min)${note}`;
}

function detailsText(booking) {
  const note = booking.note ? `\nNotatka: ${booking.note}` : '';
  return `Termin: ${formatTerm(booking.start)} (${SCHEDULE.visitDurationMinutes} min)${note}`;
}

export function bookingConfirmedEmail(booking) {
  const greeting = `Dzień dobry ${booking.firstName},`;
  return {
    subject: `Potwierdzenie rezerwacji – ${formatTerm(booking.start)}`,
    text: `${greeting}\n\ndziękujemy za rezerwację wizyty w ${SALON_NAME}.\n\n${detailsText(booking)}\n\nDo zobaczenia!`,
    html: layout('Rezerwacja potwierdzona ✔', [
      `Dzień dobry ${escapeHtml(booking.firstName)},`,
      `dziękujemy za rezerwację wizyty w ${SALON_NAME}.`,
      detailsHtml(booking),
      'Do zobaczenia!',
    ]),
  };
}

// previousStart – poprzedni termin (null, jeśli zmieniły się tylko dane albo notatka).
export function bookingChangedEmail(booking, previousStart) {
  const greeting = `Dzień dobry ${booking.firstName},`;
  const changeInfo = previousStart
    ? `termin Twojej wizyty został zmieniony (poprzednio: ${formatTerm(previousStart)}).`
    : 'dane Twojej rezerwacji zostały zaktualizowane.';

  return {
    subject: `Zmiana rezerwacji – ${formatTerm(booking.start)}`,
    text: `${greeting}\n\n${changeInfo}\n\nAktualne dane:\n${detailsText(booking)}\n\nW razie pytań prosimy o kontakt z salonem.`,
    html: layout('Rezerwacja zmieniona', [
      `Dzień dobry ${escapeHtml(booking.firstName)},`,
      escapeHtml(changeInfo),
      `Aktualne dane:<br>${detailsHtml(booking)}`,
      'W razie pytań prosimy o kontakt z salonem.',
    ]),
  };
}

export function bookingCancelledEmail(booking) {
  const greeting = `Dzień dobry ${booking.firstName},`;
  const cancelInfo = `Twoja wizyta zaplanowana na ${formatTerm(booking.start)} została anulowana.`;
  const rebookInfo = `Jeśli chcesz umówić się na inny termin, zapraszamy: ${APP_URL()}`;

  return {
    subject: `Anulowanie rezerwacji – ${formatTerm(booking.start)}`,
    text: `${greeting}\n\n${cancelInfo}\n\n${rebookInfo}`,
    html: layout('Rezerwacja anulowana', [
      `Dzień dobry ${escapeHtml(booking.firstName)},`,
      escapeHtml(cancelInfo),
      `Jeśli chcesz umówić się na inny termin, zapraszamy: <a href="${escapeHtml(APP_URL())}">${escapeHtml(APP_URL())}</a>`,
    ]),
  };
}
