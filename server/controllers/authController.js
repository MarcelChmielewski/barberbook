import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/HttpError.js';

const DEFAULT_TOKEN_LIFETIME = '8h';

// Hash "zastępczy" (losowego, nieznanego nikomu hasła) – porównujemy z nim hasło, gdy login
// jest zły, żeby odpowiedź trwała tyle samo czasu (nie zdradzamy, czy login istnieje).
const DUMMY_HASH = '$2b$12$xrKNuuBkuDb8jcqiNjE5IOgjY.HU9I7qNMrcAbRO9DGIPb1v9OdsK';

// POST /api/auth/login – sprawdza login i hasło, a jeśli są dobre, zwraca token JWT.
export async function login(req, res) {
  const { login: givenLogin, password } = req.validated;
  const { ADMIN_LOGIN, ADMIN_PASSWORD_HASH, JWT_SECRET, JWT_EXPIRES_IN } = process.env;

  const loginMatches = givenLogin === ADMIN_LOGIN;
  const passwordMatches = await bcrypt.compare(password, loginMatches ? ADMIN_PASSWORD_HASH : DUMMY_HASH);

  if (!loginMatches || !passwordMatches) {
    throw new HttpError(401, 'Nieprawidłowy login lub hasło.');
  }

  const expiresIn = JWT_EXPIRES_IN || DEFAULT_TOKEN_LIFETIME;
  const token = jwt.sign({ sub: ADMIN_LOGIN, role: 'admin' }, JWT_SECRET, { expiresIn });

  res.json({ token, expiresIn });
}
