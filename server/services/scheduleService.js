// Logika godzin pracy: jakie terminy istnieją i czy dana godzina jest poprawnym terminem.
// Wszystkie obliczenia robimy w strefie Europe/Warsaw (biblioteka Luxon), żeby wynik
// nie zależał od tego, w jakiej strefie czasowej działa komputer z serwerem.
import { DateTime } from 'luxon';
import { SCHEDULE } from '../config/schedule.js';

const { timeZone, openingHour, closingHour, visitDurationMinutes, workingDays } = SCHEDULE;

const FIRST_START_MINUTE = openingHour * 60;
const LAST_START_MINUTE = closingHour * 60 - visitDurationMinutes;

// Luxon numeruje dni 1–7 (pon.–niedz.), a my w konfiguracji 0–6 (niedz.–sob.).
function isWorkingDay(dateTime) {
  return workingDays.includes(dateTime.weekday % 7);
}

function toWarsaw(date) {
  return DateTime.fromJSDate(date, { zone: timeZone });
}

export function getVisitEnd(start) {
  return toWarsaw(start).plus({ minutes: visitDurationMinutes }).toJSDate();
}

// Zwraca listę początków wszystkich terminów (Date) z przedziału [from, to).
export function generateSlotStarts(from, to) {
  const rangeStart = toWarsaw(from);
  const rangeEnd = toWarsaw(to);
  const starts = [];

  for (let day = rangeStart.startOf('day'); day < rangeEnd; day = day.plus({ days: 1 })) {
    if (!isWorkingDay(day)) continue;

    for (let minute = FIRST_START_MINUTE; minute <= LAST_START_MINUTE; minute += visitDurationMinutes) {
      const start = day.set({ hour: Math.floor(minute / 60), minute: minute % 60 });
      if (start >= rangeStart && start < rangeEnd) {
        starts.push(start.toJSDate());
      }
    }
  }

  return starts;
}

// Czy podana data to początek prawdziwego terminu (dzień pracy, pełna godzina wizyty, w godzinach otwarcia)?
export function isValidSlotStart(date) {
  const start = toWarsaw(date);
  const minuteOfDay = start.hour * 60 + start.minute;

  return (
    isWorkingDay(start) &&
    start.second === 0 &&
    start.millisecond === 0 &&
    minuteOfDay >= FIRST_START_MINUTE &&
    minuteOfDay <= LAST_START_MINUTE &&
    (minuteOfDay - FIRST_START_MINUTE) % visitDurationMinutes === 0
  );
}

// Zamienia dzień "RRRR-MM-DD" na początek tego dnia w Warszawie (np. do filtrowania listy).
export function startOfDay(dateString) {
  return DateTime.fromISO(dateString, { zone: timeZone }).startOf('day').toJSDate();
}

// Początek NASTĘPNEGO dnia – przydaje się jako koniec zakresu "do tego dnia włącznie".
export function startOfNextDay(dateString) {
  return DateTime.fromISO(dateString, { zone: timeZone }).plus({ days: 1 }).startOf('day').toJSDate();
}

export function isInPast(date) {
  return date.getTime() <= Date.now();
}
