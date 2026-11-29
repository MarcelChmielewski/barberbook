import { useState } from 'react';

// Pasek filtrów nad tabelą. Zmiany w polach są "robocze" – lista odświeża się
// dopiero po kliknięciu "Filtruj" (żeby nie wysyłać zapytania przy każdej literze).
function BookingFilters({ initialFilters, emptyFilters, onApply }) {
  const [draft, setDraft] = useState(initialFilters);

  function handleChange(event) {
    const { name, value } = event.target;
    setDraft((previous) => ({ ...previous, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApply(draft);
  }

  function handleClear() {
    setDraft(emptyFilters);
    onApply(emptyFilters);
  }

  return (
    <form className="filters" onSubmit={handleSubmit}>
      <label className="filters__field">
        Od dnia
        <input type="date" name="dateFrom" value={draft.dateFrom} onChange={handleChange} />
      </label>
      <label className="filters__field">
        Do dnia
        <input type="date" name="dateTo" value={draft.dateTo} onChange={handleChange} />
      </label>
      <label className="filters__field">
        Status
        <select name="status" value={draft.status} onChange={handleChange}>
          <option value="">wszystkie</option>
          <option value="potwierdzona">potwierdzona</option>
          <option value="anulowana">anulowana</option>
        </select>
      </label>
      <label className="filters__field">
        Nazwisko
        <input type="search" name="lastName" placeholder="np. Kowal" value={draft.lastName} onChange={handleChange} />
      </label>
      <div className="filters__actions">
        <button type="submit" className="button button--primary">Filtruj</button>
        <button type="button" className="button button--secondary" onClick={handleClear}>Wyczyść</button>
      </div>
    </form>
  );
}

export default BookingFilters;
