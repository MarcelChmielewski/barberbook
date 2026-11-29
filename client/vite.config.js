import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Folder z ustawieniami salonu (godziny pracy itp.) leży w server/config.
// Alias "@config" pozwala front-endowi czytać ten sam plik co serwer.
const configDir = fileURLToPath(new URL('../server/config', import.meta.url));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@config': configDir },
  },
  server: {
    // Pozwala Vite wczytywać pliki spoza folderu client (czyli z server/config).
    fs: { allow: ['..'] },
    // Każde zapytanie zaczynające się od /api Vite przekazuje do serwera Express.
    // Dzięki temu front-end i API są "pod jednym adresem" i nie trzeba konfigurować CORS.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
