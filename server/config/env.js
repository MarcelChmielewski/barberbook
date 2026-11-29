// Sprawdza przy starcie, czy w pliku .env są wszystkie potrzebne zmienne.
// Lepiej od razu zobaczyć czytelny błąd niż dziwne zachowanie w trakcie działania.
const REQUIRED_VARIABLES = ['MONGODB_URI', 'JWT_SECRET', 'ADMIN_LOGIN', 'ADMIN_PASSWORD_HASH'];

export function assertRequiredEnv() {
  const missing = REQUIRED_VARIABLES.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(
      `Brak zmiennych w pliku server/.env: ${missing.join(', ')}. ` +
        'Zobacz .env.example (konto administratora utworzysz poleceniem: npm run setup-admin).',
    );
  }
}
