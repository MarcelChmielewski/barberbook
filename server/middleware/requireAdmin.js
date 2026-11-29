// Middleware "tylko dla administratora": wpuszcza zapytanie dalej
// tylko wtedy, gdy ma nagłówek "Authorization: Bearer <token>" z ważnym tokenem JWT.
import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/HttpError.js';

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Brak tokenu. Zaloguj się jako administrator.');
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin') throw new Error('Zła rola');
    req.admin = { login: payload.sub };
    next();
  } catch {
    throw new HttpError(401, 'Sesja wygasła lub token jest nieprawidłowy. Zaloguj się ponownie.');
  }
}
