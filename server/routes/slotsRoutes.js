// Adresy dotyczące terminów: /api/slots
import { Router } from 'express';
import { getSlots } from '../controllers/slotsController.js';
import { validate } from '../middleware/validate.js';
import { slotsQuerySchema } from '../validators/bookingSchemas.js';

const router = Router();

router.get('/', validate(slotsQuerySchema, 'query'), getSlots);

export default router;
