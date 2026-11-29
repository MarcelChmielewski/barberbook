// Ustawienia salonu – JEDYNE miejsce, w którym zmieniasz godziny pracy i długość wizyty.
// Korzysta z niego serwer (sprawdzanie terminów) i front-end (wygląd kalendarza).
export const SCHEDULE = {
  timeZone: 'Europe/Warsaw',
  visitDurationMinutes: 60,
  openingHour: 9, // pierwsza wizyta o 9:00
  closingHour: 17, // salon zamyka się o 17:00, więc ostatnia wizyta zaczyna się o 16:00
  workingDays: [1, 2, 3, 4, 5, 6], // 0 = niedziela, 1 = poniedziałek, ..., 6 = sobota
};
