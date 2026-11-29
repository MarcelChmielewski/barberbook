// Konfiguracja aplikacji Express (bez uruchamiania portu).
// Trzymamy to osobno od index.js, żeby w etapie 7 testy mogły użyć aplikacji
// bez startowania prawdziwego serwera.
import express from 'express';
import healthRoutes from './routes/healthRoutes.js';
import slotsRoutes from './routes/slotsRoutes.js';
import bookingsRoutes from './routes/bookingsRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { requestLogger } from './middleware/requestLogger.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(requestLogger);
// Pozwala odczytywać dane JSON wysyłane w treści zapytań (np. z formularza).
app.use(express.json({ limit: '10kb' }));

app.use('/api/health', healthRoutes);
app.use('/api/slots', slotsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/auth', authRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
