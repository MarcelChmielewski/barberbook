// Wypisuje w konsoli każde zapytanie, np. "POST /api/bookings → 201 (35 ms)".
// Podczas testów (Jest ustawia NODE_ENV=test) nic nie wypisuje, żeby wynik testów był czytelny.
export function requestLogger(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();

  const startedAt = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - startedAt} ms)`);
  });
  next();
}
