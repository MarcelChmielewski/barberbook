// Przyciski stronicowania pod tabelą.
function Pagination({ pagination, onPageChange }) {
  const { page, totalPages, total } = pagination;

  return (
    <nav className="pagination" aria-label="Stronicowanie">
      <button type="button" className="button button--secondary button--small"
        onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
        ← Poprzednia
      </button>
      <span className="pagination__info">
        Strona {page} z {totalPages} · {total} rezerwacji
      </span>
      <button type="button" className="button button--secondary button--small"
        onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>
        Następna →
      </button>
    </nav>
  );
}

export default Pagination;
