// Adresy logowania: /api/auth
import { Router } from 'express';
import { login } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { loginSchema } from '../validators/authSchemas.js';

const router = Router();

router.post('/login', validate(loginSchema), login);

export default router;
