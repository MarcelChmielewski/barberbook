// Punkt startowy serwera: sprawdza .env, łączy się z bazą, a potem uruchamia aplikację Express.
import app from './app.js';
import { connectToDatabase } from './config/db.js';
import { assertRequiredEnv } from './config/env.js';
import { initEmail } from './services/emailService.js';

const PORT = process.env.PORT || 5000;

// Ostatnia linia obrony: błąd, którego nikt nie złapał, zapisujemy w konsoli zamiast "cicho" go zgubić.
process.on('unhandledRejection', (reason) => {
  console.error('Nieobsłużony błąd:', reason);
});

try {
  assertRequiredEnv();
  await connectToDatabase();
  initEmail();
  const server = app.listen(PORT, () => {
    console.log(`Serwer BarberBook działa: http://localhost:${PORT}`);
  });
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} jest zajęty – czy serwer nie działa już w innym oknie?`);
    } else {
      console.error('Błąd serwera:', error.message);
    }
    process.exit(1);
  });
} catch (error) {
  console.error('Nie udało się uruchomić serwera:', error.message);
  process.exit(1);
}
