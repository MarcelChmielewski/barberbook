import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import BookingFilters from '../components/admin/BookingFilters.jsx';
import BookingsTable from '../components/admin/BookingsTable.jsx';
import EditBookingForm from '../components/admin/EditBookingForm.jsx';
import Pagination from '../components/admin/Pagination.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Modal from '../components/Modal.jsx';
import { cancelBooking, getBookings, updateBooking } from '../api/adminApi.js';
import { logout } from '../api/authApi.js';
import { formatDateTime, toDateInputValue } from '../utils/formatDate.js';

const PAGE_SIZE = 10;
const EMPTY_FILTERS = { dateFrom: '', dateTo: '', status: '', lastName: '' };
// Domyślnie pokazujemy rezerwacje od dziś (przeszłe można zobaczyć, czyszcząc filtr).
const DEFAULT_FILTERS = { ...EMPTY_FILTERS, dateFrom: toDateInputValue(new Date()) };

// Panel administratora: lista rezerwacji, filtry, sortowanie, edycja i anulowanie.
function AdminPage() {
  const navigate = useNavigate();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState({ sortBy: 'start', sortOrder: 'asc' });
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);

  // Wynik ostatniego pobrania listy. "key" mówi, dla jakich filtrów/strony był pobrany –
  // jeśli różni się od aktualnego, to znaczy, że właśnie trwa pobieranie nowych danych.
  const [result, setResult] = useState({ key: null, bookings: [], pagination: null });
  const [loadError, setLoadError] = useState(null);
  const [message, setMessage] = useState(null); // komunikat o udanej operacji

  const [editedBooking, setEditedBooking] = useState(null);
  const [editError, setEditError] = useState(null);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const query = useMemo(() => ({ ...filters, ...sort, page, limit: PAGE_SIZE }), [filters, sort, page]);
  const queryKey = `${JSON.stringify(query)}#${reloadToken}`;
  const isLoading = result.key !== queryKey;

  // Token odrzucony przez serwer (wygasł) → z powrotem na stronę logowania.
  const redirectToLogin = useCallback(
    (text) => navigate('/admin/login', { replace: true, state: { message: text } }),
    [navigate],
  );

  // Pobieranie listy za każdym razem, gdy zmienią się filtry, sortowanie albo strona.
  useEffect(() => {
    let isCurrent = true; // chroni przed nadpisaniem wyniku przez starsze, wolniejsze zapytanie

    getBookings(query)
      .then((data) => {
        if (!isCurrent) return;
        setResult({ key: queryKey, ...data });
        setLoadError(null);
      })
      .catch((error) => {
        if (!isCurrent) return;
        if (error.status === 401) return redirectToLogin(error.message);
        setResult((previous) => ({ ...previous, key: queryKey }));
        setLoadError(error.message);
      });

    return () => {
      isCurrent = false;
    };
  }, [query, queryKey, redirectToLogin]);

  const reload = () => setReloadToken((token) => token + 1);

  function handleApplyFilters(newFilters) {
    setFilters(newFilters);
    setPage(1);
  }

  // Kliknięcie tej samej kolumny odwraca kierunek, innej – sortuje rosnąco.
  function handleSortChange(column) {
    setSort((previous) => ({
      sortBy: column,
      sortOrder: previous.sortBy === column && previous.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
    setPage(1);
  }

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true, state: { message: 'Wylogowano.' } });
  }

  function openEdit(booking) {
    setMessage(null);
    setEditError(null);
    setEditedBooking(booking);
  }

  async function handleEditSubmit(changes) {
    setIsSaving(true);
    setEditError(null);
    try {
      await updateBooking(editedBooking._id, changes);
      setMessage(`Zapisano zmiany w rezerwacji: ${changes.firstName} ${changes.lastName}.`);
      setEditedBooking(null);
      reload();
    } catch (error) {
      if (error.status === 401) redirectToLogin(error.message);
      // np. 409 – nowy termin jest zajęty: formularz zostaje otwarty z komunikatem
      else setEditError({ message: error.message, fields: error.fieldErrors });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCancelConfirm() {
    setIsSaving(true);
    try {
      await cancelBooking(bookingToCancel._id);
      setMessage(`Anulowano rezerwację: ${bookingToCancel.firstName} ${bookingToCancel.lastName}.`);
      reload();
    } catch (error) {
      if (error.status === 401) return redirectToLogin(error.message);
      setLoadError(error.message);
    } finally {
      setIsSaving(false);
      setBookingToCancel(null);
    }
  }

  return (
    <main className="app app--wide">
      <header className="admin-header">
        <div>
          <h1 className="app__title">Panel administratora</h1>
          <Link to="/" className="admin-header__link">← Strona rezerwacji</Link>
        </div>
        <button type="button" className="button button--secondary" onClick={handleLogout}>
          Wyloguj
        </button>
      </header>

      {message && (
        <div className="alert alert--success" role="status">
          <span>{message}</span>
          <button type="button" className="alert__close" onClick={() => setMessage(null)} aria-label="Zamknij komunikat">×</button>
        </div>
      )}
      {loadError && <p className="alert alert--error" role="alert">{loadError}</p>}

      <BookingFilters initialFilters={DEFAULT_FILTERS} emptyFilters={EMPTY_FILTERS} onApply={handleApplyFilters} />

      <section className={`admin-list ${isLoading ? 'admin-list--loading' : ''}`} aria-busy={isLoading}>
        <BookingsTable
          bookings={result.bookings}
          sort={sort}
          onSortChange={handleSortChange}
          onSortSet={(newSort) => {
            setSort(newSort);
            setPage(1);
          }}
          onEdit={openEdit}
          onCancel={(booking) => {
            setMessage(null);
            setBookingToCancel(booking);
          }}
        />
        {result.pagination && <Pagination pagination={result.pagination} onPageChange={setPage} />}
      </section>

      {editedBooking && (
        <Modal title="Edycja rezerwacji" onClose={() => setEditedBooking(null)}>
          <EditBookingForm
            booking={editedBooking}
            onSubmit={handleEditSubmit}
            onCancel={() => setEditedBooking(null)}
            isSubmitting={isSaving}
            serverError={editError}
          />
        </Modal>
      )}

      {bookingToCancel && (
        <ConfirmDialog
          title="Czy na pewno?"
          confirmLabel="Tak, anuluj rezerwację"
          onConfirm={handleCancelConfirm}
          onCancel={() => setBookingToCancel(null)}
          isBusy={isSaving}
        >
          <p>
            Czy na pewno chcesz anulować rezerwację klienta{' '}
            <strong>{bookingToCancel.firstName} {bookingToCancel.lastName}</strong> na{' '}
            <strong>{formatDateTime(bookingToCancel.start)}</strong>?
          </p>
          <p>Termin znów będzie wolny dla innych klientów.</p>
        </ConfirmDialog>
      )}
    </main>
  );
}

export default AdminPage;
