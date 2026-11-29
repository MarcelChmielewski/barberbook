import { formatShortDateTime } from '../../utils/formatDate.js';

const COLUMNS = [
  { key: 'start', label: 'Termin', sortable: true },
  { key: 'lastName', label: 'Klient', sortable: true },
  { key: 'contact', label: 'Kontakt', sortable: false },
  { key: 'note', label: 'Notatka', sortable: false },
  { key: 'status', label: 'Status', sortable: true },
  { key: 'createdAt', label: 'Utworzono', sortable: true },
  { key: 'actions', label: 'Akcje', sortable: false },
];

// Nagłówek kolumny – jeśli kolumna jest sortowalna, to przycisk ze strzałką.
function ColumnHeader({ column, sort, onSortChange }) {
  if (!column.sortable) return <th scope="col">{column.label}</th>;

  const isActive = sort.sortBy === column.key;
  const arrow = isActive ? (sort.sortOrder === 'asc' ? '▲' : '▼') : '↕';
  const ariaSort = isActive ? (sort.sortOrder === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <th scope="col" aria-sort={ariaSort}>
      <button type="button" className={`table__sort ${isActive ? 'table__sort--active' : ''}`}
        onClick={() => onSortChange(column.key)}>
        {column.label} <span aria-hidden="true">{arrow}</span>
      </button>
    </th>
  );
}

// Opcje sortowania na telefonie (wartość = "pole:kierunek").
const MOBILE_SORT_OPTIONS = [
  ['start:asc', 'Termin – od najbliższego'],
  ['start:desc', 'Termin – od najdalszego'],
  ['lastName:asc', 'Nazwisko A–Z'],
  ['lastName:desc', 'Nazwisko Z–A'],
  ['status:asc', 'Status'],
  ['createdAt:desc', 'Najnowsze rezerwacje'],
];

// Lista rozwijana do sortowania – widoczna tylko na telefonie (CSS).
function MobileSortSelect({ sort, onSortSet }) {
  const value = `${sort.sortBy}:${sort.sortOrder}`;
  const options = MOBILE_SORT_OPTIONS.some(([key]) => key === value)
    ? MOBILE_SORT_OPTIONS
    : [[value, 'Własne sortowanie'], ...MOBILE_SORT_OPTIONS];

  function handleChange(event) {
    const [sortBy, sortOrder] = event.target.value.split(':');
    onSortSet({ sortBy, sortOrder });
  }

  return (
    <label className="admin-mobile-sort">
      Sortuj:
      <select value={value} onChange={handleChange}>
        {options.map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>
    </label>
  );
}

// Tabela rezerwacji w panelu administratora.
function BookingsTable({ bookings, sort, onSortChange, onSortSet, onEdit, onCancel }) {
  if (bookings.length === 0) {
    return <p className="table__empty">Brak rezerwacji spełniających wybrane kryteria.</p>;
  }

  return (
    <div className="table-wrapper">
      <MobileSortSelect sort={sort} onSortSet={onSortSet} />
      <table className="table">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <ColumnHeader key={column.key} column={column} sort={sort} onSortChange={onSortChange} />
            ))}
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'anulowana';
            return (
              <tr key={booking._id} className={isCancelled ? 'table__row--cancelled' : ''}>
                <td data-label="Termin">{formatShortDateTime(booking.start)}</td>
                <td data-label="Klient">{booking.lastName} {booking.firstName}</td>
                <td data-label="Kontakt">
                  <a href={`mailto:${booking.email}`}>{booking.email}</a>
                  <br />
                  <a href={`tel:${booking.phone.replace(/\s/g, '')}`}>{booking.phone}</a>
                </td>
                <td data-label="Notatka" className="table__note">{booking.note || '—'}</td>
                <td data-label="Status">
                  <span className={`badge badge--${isCancelled ? 'cancelled' : 'confirmed'}`}>{booking.status}</span>
                </td>
                <td data-label="Utworzono">{formatShortDateTime(booking.createdAt)}</td>
                <td data-label="Akcje" className="table__actions">
                  <button type="button" className="button button--small button--secondary"
                    onClick={() => onEdit(booking)} disabled={isCancelled}>
                    Edytuj
                  </button>
                  <button type="button" className="button button--small button--danger"
                    onClick={() => onCancel(booking)} disabled={isCancelled}>
                    Anuluj
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default BookingsTable;
