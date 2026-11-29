// Prosty endpoint do sprawdzenia, czy serwer żyje: GET /api/health
import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Serwer BarberBook działa' });
});

export default router;
