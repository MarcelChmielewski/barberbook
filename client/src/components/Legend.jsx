// Legenda kolorów pod kalendarzem.
function Legend() {
  return (
    <ul className="legend" aria-label="Legenda kolorów">
      <li className="legend__item">
        <span className="legend__swatch legend__swatch--free" />
        Wolny termin – kliknij, aby zarezerwować
      </li>
      <li className="legend__item">
        <span className="legend__swatch legend__swatch--booked" />
        Zajęty lub niedostępny
      </li>
    </ul>
  );
}

export default Legend;
