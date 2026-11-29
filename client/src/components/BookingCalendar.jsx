import { useCallback, useEffect, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import plLocale from '@fullcalendar/react/locales/pl';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';

import { SCHEDULE } from '@config/schedule.js';
import { getSlots } from '../api/slotsApi.js';

const MOBILE_QUERY = '(max-width: 767px)';
const DESKTOP_VIEW = 'timeGridWeek';
const MOBILE_VIEW = 'timeGridDay';

const STATUS_TITLES = { free: 'Wolny', booked: 'Zajęty', past: 'Niedostępny' };

// Dni, w które salon jest zamknięty (np. niedziela) – kalendarz ich nie pokazuje.
const HIDDEN_DAYS = [0, 1, 2, 3, 4, 5, 6].filter((day) => !SCHEDULE.workingDays.includes(day));

// Dzień, od którego startuje kalendarz: dziś, a jeśli dziś salon jest zamknięty (np. niedziela) –
// najbliższy dzień pracy. Dzięki temu w niedzielę widok tygodnia pokazuje nadchodzący tydzień.
function getInitialDate() {
  const date = new Date();
  while (!SCHEDULE.workingDays.includes(date.getDay())) {
    date.setDate(date.getDate() + 1);
  }
  return date;
}

// Zamienia liczbę godzin/minut na zapis "09:00", którego oczekuje FullCalendar.
function toTime(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Zamienia termin z API na "wydarzenie" w formacie FullCalendar.
function slotToEvent(slot) {
  const isFree = slot.status === 'free';
  return {
    start: slot.start,
    end: slot.end,
    title: STATUS_TITLES[slot.status],
    className: isFree ? 'slot slot--free' : 'slot slot--booked',
    extendedProps: { status: slot.status },
  };
}

// Kalendarz z wolnymi (zielone) i zajętymi (szare) terminami.
// onFreeSlotClick – funkcja wywoływana po kliknięciu wolnego terminu.
// onLoadError – wywoływana z komunikatem błędu (albo null, gdy pobieranie się udało).
// reloadToken – gdy ta wartość się zmieni, kalendarz pobierze terminy od nowa.
function BookingCalendar({ onFreeSlotClick, onLoadError, reloadToken }) {
  const calendarRef = useRef(null);
  const isMobileAtStart = window.matchMedia(MOBILE_QUERY).matches;
  const [isLoading, setIsLoading] = useState(false); // FullCalendar sam mówi, kiedy pobiera dane

  // Trzymamy onLoadError w "ref", żeby funkcja loadEvents była zawsze ta sama.
  // (Gdyby zmieniała się przy każdym renderze, FullCalendar pobierałby terminy w kółko.)
  const onLoadErrorRef = useRef(onLoadError);
  useEffect(() => {
    onLoadErrorRef.current = onLoadError;
  }, [onLoadError]);

  // FullCalendar wywołuje tę funkcję za każdym razem, gdy zmienia się widoczny zakres dat.
  const loadEvents = useCallback(async (info) => {
    try {
      const slots = await getSlots(info.start, info.end);
      onLoadErrorRef.current?.(null);
      return slots.map(slotToEvent);
    } catch (error) {
      onLoadErrorRef.current?.(error.message);
      return [];
    }
  }, []);

  // Przełącza widok na "dzień", gdy ekran zrobi się wąski (np. obrót telefonu).
  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_QUERY);
    function handleChange(event) {
      calendarRef.current?.getApi().changeView(event.matches ? MOBILE_VIEW : DESKTOP_VIEW);
    }
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (reloadToken > 0) calendarRef.current?.getApi().refetchEvents();
  }, [reloadToken]);

  function handleEventClick(info) {
    if (info.event.extendedProps.status !== 'free') return;
    onFreeSlotClick({ start: info.event.start, end: info.event.end });
  }

  return (
    <div className={`booking-calendar ${isLoading ? 'booking-calendar--loading' : ''}`} aria-busy={isLoading}>
      {isLoading && <p className="booking-calendar__loading">Ładowanie terminów…</p>}
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, classicThemePlugin]}
        locale={plLocale}
        initialView={isMobileAtStart ? MOBILE_VIEW : DESKTOP_VIEW}
        initialDate={getInitialDate()}
        // W widokach dnia i tygodnia godzina jest już po lewej stronie – w bloku pokazujemy tylko status.
        views={{ timeGrid: { displayEventTime: false } }}
        headerToolbar={{
          start: 'prev,next today',
          center: 'title',
          end: 'timeGridDay,timeGridWeek,dayGridMonth',
        }}
        height="auto"
        hiddenDays={HIDDEN_DAYS}
        allDaySlot={false}
        slotMinTime={toTime(SCHEDULE.openingHour * 60)}
        slotMaxTime={toTime(SCHEDULE.closingHour * 60)}
        slotDuration={toTime(SCHEDULE.visitDurationMinutes)}
        eventDisplay="block"
        dayMaxEvents={3}
        navLinks
        nowIndicator
        events={loadEvents}
        loading={setIsLoading}
        eventClick={handleEventClick}
      />
    </div>
  );
}

export default BookingCalendar;
