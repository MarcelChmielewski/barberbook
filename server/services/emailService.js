// Wysyłanie e-maili przez Nodemailer i testowe konto Ethereal.
// Ethereal to "udawana" skrzynka: wiadomości NIE trafiają do prawdziwych adresatów,
// tylko można je obejrzeć pod linkiem podglądu, który wypisujemy w konsoli.
import nodemailer from 'nodemailer';
import {
  bookingCancelledEmail,
  bookingChangedEmail,
  bookingConfirmedEmail,
} from './emailTemplates.js';

const DEFAULT_FROM = '"BarberBook" <rezerwacje@barberbook.test>';

let transporterPromise = null; // tworzymy połączenie raz i używamy go ponownie

async function createTransporter() {
  let { ETHEREAL_USER: user, ETHEREAL_PASS: pass } = process.env;

  if (!user || !pass) {
    // Brak konta w .env → zakładamy nowe, tymczasowe konto Ethereal.
    const account = await nodemailer.createTestAccount();
    ({ user, pass } = account);
    console.log(
      '📭 Utworzono testowe konto Ethereal. Aby zawsze używać tej samej skrzynki, dopisz do server/.env:\n' +
        `   ETHEREAL_USER=${user}\n   ETHEREAL_PASS=${pass}`,
    );
  }

  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: { user, pass },
  });
}

function getTransporter() {
  transporterPromise ??= createTransporter().catch((error) => {
    transporterPromise = null; // przy następnej próbie spróbujemy jeszcze raz
    throw error;
  });
  return transporterPromise;
}

// Przygotowuje połączenie od razu przy starcie serwera (nie blokuje startu, gdy się nie uda).
export function initEmail() {
  if (process.env.EMAIL_DISABLED === 'true') return;
  getTransporter().catch((error) => {
    console.warn(`⚠️  Nie udało się przygotować wysyłki e-maili: ${error.message}`);
  });
}

async function sendEmail({ to, subject, text, html }) {
  if (process.env.EMAIL_DISABLED === 'true') return null; // np. podczas testów automatycznych

  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || DEFAULT_FROM,
    to,
    subject,
    text,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  console.log(`📧 E-mail „${subject}” → ${to}\n   Podgląd: ${previewUrl}`);
  return previewUrl;
}

// Wysyła e-mail "w tle": rezerwacja jest już zapisana, więc problem z pocztą
// nie może jej zepsuć – najwyżej zapisujemy ostrzeżenie w konsoli.
function sendInBackground(email) {
  sendEmail(email).catch((error) => {
    console.warn(`⚠️  Nie wysłano e-maila „${email.subject}” do ${email.to}: ${error.message}`);
  });
}

export function sendBookingConfirmation(booking) {
  sendInBackground({ to: booking.email, ...bookingConfirmedEmail(booking) });
}

export function sendBookingChange(booking, previousStart) {
  sendInBackground({ to: booking.email, ...bookingChangedEmail(booking, previousStart) });
}

export function sendBookingCancellation(booking) {
  sendInBackground({ to: booking.email, ...bookingCancelledEmail(booking) });
}
