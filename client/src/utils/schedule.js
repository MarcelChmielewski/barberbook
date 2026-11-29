// Pomocnicze funkcje oparte na ustawieniach salonu (server/config/schedule.js).
import { SCHEDULE } from '@config/schedule.js';

// Godziny rozpoczęcia wszystkich wizyt w ciągu dnia, np. ["09:00", "10:00", ..., "16:00"].
export function getSlotStartTimes() {
  const { openingHour, closingHour, visitDurationMinutes } = SCHEDULE;
  const times = [];
  for (let minute = openingHour * 60; minute + visitDurationMinutes <= closingHour * 60; minute += visitDurationMinutes) {
    const hours = String(Math.floor(minute / 60)).padStart(2, '0');
    const minutes = String(minute % 60).padStart(2, '0');
    times.push(`${hours}:${minutes}`);
  }
  return times;
}
