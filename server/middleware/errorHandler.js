import { HttpError } from '../utils/HttpError.js';

// Każdy adres, którego nie obsługuje żadna trasa: 404.
export function notFound(req, res) {
  res.status(404).json({ message: 'Nie znaleziono takiego adresu.' });
}

// Wspólna obsługa błędów – Express trafia tu, gdy gdziekolwiek wcześniej poleci błąd.
// (Express rozpoznaje ten middleware po 4 parametrach, dlatego "next" musi tu być.)
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message, ...error.details });
  }

  // Niepoprawny JSON w treści zapytania
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Treść zapytania nie jest poprawnym JSON-em.' });
  }

  // Za duża treść zapytania (limit 10 kB w app.js)
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Przesłane dane są za duże.' });
  }

  // Nieprawidłowy identyfikator MongoDB (np. /api/bookings/abc)
  if (error.name === 'CastError') {
    return res.status(404).json({ message: 'Nie znaleziono rezerwacji.' });
  }

  // Dane odrzucone przez schemat Mongoose (ostatnia linia obrony po walidacji Zod)
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: 'Przesłane dane są niepoprawne.' });
  }

  // Brak połączenia z bazą danych (np. chwilowy problem z siecią lub Atlasem)
  if (['MongooseServerSelectionError', 'MongoNetworkError', 'MongoServerSelectionError'].includes(error.name)) {
    console.error('Problem z bazą danych:', error.message);
    return res.status(503).json({ message: 'Baza danych jest chwilowo niedostępna. Spróbuj ponownie za chwilę.' });
  }

  console.error(error);
  res.status(500).json({ message: 'Wystąpił błąd serwera. Spróbuj ponownie za chwilę.' });
}
