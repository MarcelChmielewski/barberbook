// Połączenie z bazą MongoDB (adres bierzemy z pliku .env).
import mongoose from 'mongoose';

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Brak zmiennej MONGODB_URI w pliku server/.env (zobacz .env.example).');
  }

  // Informacje o utracie i odzyskaniu połączenia (Mongoose sam próbuje połączyć się ponownie).
  mongoose.connection.on('disconnected', () => console.warn('⚠️  Utracono połączenie z bazą danych.'));
  mongoose.connection.on('reconnected', () => console.log('✅ Połączenie z bazą danych przywrócone.'));

  // Po 10 s bez odpowiedzi bazy zapytanie kończy się błędem (zamiast wisieć w nieskończoność).
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  // Upewnia się, że indeksy z modeli (np. unikalny indeks terminu) istnieją w bazie.
  await mongoose.connection.syncIndexes();
  console.log(`Połączono z bazą MongoDB: ${mongoose.connection.name}`);
}

export async function disconnectFromDatabase() {
  await mongoose.disconnect();
}
