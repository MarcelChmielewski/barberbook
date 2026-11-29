import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import BookingCalendar from '../components/BookingCalendar.jsx';
import BookingForm from '../components/BookingForm.jsx';
import Legend from '../components/Legend.jsx';
import Modal from '../components/Modal.jsx';
import { createBooking } from '../api/slotsApi.js';
import { formatDateTime } from '../utils/formatDate.js';

// Strona klienta: kalendarz + formularz rezerwacji + komunikaty.
function HomePage() {
  const [selectedSlot, setSelectedSlot] = useState(null); // termin wybrany w kalendarzu
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null); // błędy pól zwrócone przez serwer
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }
  const [loadError, setLoadError] = useState(null); // problem z pobraniem terminów
  const [reloadToken, setReloadToken] = useState(0);

  const closeForm = useCallback(() => {
    setSelectedSlot(null);
    setFormError(null);
  }, []);

  const refreshCalendar = () => setReloadToken((token) => token + 1);

  function handleFreeSlotClick(slot) {
    setMessage(null);
    setFormError(null);
    setSelectedSlot(slot);
  }

  async function handleBookingSubmit(formValues) {
    setIsSubmitting(true);
    setFormError(null);
    try {
      // Wysyłamy tylko początek – koniec wizyty wylicza serwer.
      await createBooking({ ...formValues, start: selectedSlot.start.toISOString() });
      setMessage({
        type: 'success',
        text: `Dziękujemy, ${formValues.firstName}! Wizyta zarezerwowana na ${formatDateTime(selectedSlot.start)}.`,
      });
      closeForm();
    } catch (error) {
      if (error.fieldErrors) {
        // 400 z błędami konkretnych pól – zostawiamy formularz otwarty, żeby można było poprawić.
        setFormError({ message: error.message, fields: error.fieldErrors });
      } else {
        // np. 409 – ktoś właśnie zajął ten termin, albo brak połączenia z serwerem.
        setMessage({ type: 'error', text: error.message });
        closeForm();
      }
    } finally {
      setIsSubmitting(false);
      refreshCalendar(); // pobierz aktualny stan terminów z serwera
    }
  }

  return (
    <main className="app">
      <header className="app__header">
        <h1 className="app__title">BarberBook</h1>
        <p className="app__subtitle">Wybierz wolny termin w kalendarzu i zarezerwuj wizytę (60 minut).</p>
      </header>

      {loadError && (
        <div className="alert alert--error" role="alert">
          <span>Nie udało się pobrać terminów. {loadError}</span>
          <button type="button" className="button button--secondary" onClick={refreshCalendar}>
            Spróbuj ponownie
          </button>
        </div>
      )}

      {message && (
        <div className={`alert alert--${message.type}`} role="status">
          <span>{message.text}</span>
          <button type="button" className="alert__close" onClick={() => setMessage(null)} aria-label="Zamknij komunikat">
            ×
          </button>
        </div>
      )}

      <Legend />
      <BookingCalendar
        onFreeSlotClick={handleFreeSlotClick}
        onLoadError={setLoadError}
        reloadToken={reloadToken}
      />

      {selectedSlot && (
        <Modal title="Rezerwacja wizyty" onClose={closeForm}>
          <p className="booking-summary">
            Termin: <strong>{formatDateTime(selectedSlot.start)}</strong>
          </p>
          <BookingForm
            onSubmit={handleBookingSubmit}
            onCancel={closeForm}
            isSubmitting={isSubmitting}
            serverError={formError}
          />
        </Modal>
      )}

      <footer className="app__footer">
        <Link to="/admin">Panel administratora</Link>
      </footer>
    </main>
  );
}

export default HomePage;
