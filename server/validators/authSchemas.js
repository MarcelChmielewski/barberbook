import { z } from 'zod';

export const loginSchema = z.object({
  login: z.string({ error: 'Podaj login.' }).trim().min(1, 'Podaj login.').max(100),
  password: z.string({ error: 'Podaj hasło.' }).min(1, 'Podaj hasło.').max(200),
});
