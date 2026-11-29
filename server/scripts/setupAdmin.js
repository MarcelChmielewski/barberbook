// Skrypt tworzący konto administratora: npm run setup-admin
// Pyta o login i hasło, zapisuje w server/.env login i HASH hasła (bcrypt), a jeśli trzeba,
// także losowy klucz JWT_SECRET. Samo hasło nigdzie nie jest zapisywane.
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import bcrypt from 'bcryptjs';

const ENV_FILE = new URL('../.env', import.meta.url);
const MIN_PASSWORD_LENGTH = 8;
const BCRYPT_ROUNDS = 12; // im więcej, tym wolniej (a więc trudniej) łamać hasło

// Ustawia KLUCZ=wartość w treści pliku .env (podmienia istniejącą linię albo dopisuje nową).
function setEnvValue(content, key, value) {
  const line = `${key}='${value}'`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  if (pattern.test(content)) return content.replace(pattern, () => line);
  return `${content.trimEnd()}\n${line}\n`;
}

function hasEnvValue(content, key) {
  return new RegExp(`^${key}=.+$`, 'm').test(content);
}

async function askForCredentials() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const login = (await rl.question('Login administratora [admin]: ')).trim() || 'admin';
    const password = await rl.question(`Hasło (min. ${MIN_PASSWORD_LENGTH} znaków): `);
    const repeated = await rl.question('Powtórz hasło: ');

    if (password.length < MIN_PASSWORD_LENGTH) throw new Error('Hasło jest za krótkie.');
    if (password !== repeated) throw new Error('Hasła nie są takie same.');
    return { login, password };
  } finally {
    rl.close();
  }
}

async function setupAdmin() {
  const { login, password } = await askForCredentials();
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  let content = await readFile(ENV_FILE, 'utf8').catch(() => '');
  content = setEnvValue(content, 'ADMIN_LOGIN', login);
  content = setEnvValue(content, 'ADMIN_PASSWORD_HASH', passwordHash);
  if (!hasEnvValue(content, 'JWT_SECRET')) {
    content = setEnvValue(content, 'JWT_SECRET', randomBytes(48).toString('hex'));
  }
  if (!hasEnvValue(content, 'JWT_EXPIRES_IN')) {
    content = setEnvValue(content, 'JWT_EXPIRES_IN', '8h');
  }

  await writeFile(ENV_FILE, content, 'utf8');
  console.log(`\nGotowe! Konto "${login}" zapisane w server/.env. Uruchom ponownie serwer.`);
}

try {
  await setupAdmin();
} catch (error) {
  console.error(`\nNie zapisano zmian: ${error.message}`);
  process.exitCode = 1;
}
