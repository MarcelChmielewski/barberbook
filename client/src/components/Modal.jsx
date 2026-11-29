import { useEffect } from 'react';

// Okienko wyświetlane nad stroną. Zamyka się przyciskiem ×, klawiszem Esc
// albo kliknięciem w przyciemnione tło.
function Modal({ title, onClose, children }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal" onClick={onClose}>
      <div
        className="modal__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <h2 id="modal-title" className="modal__title">{title}</h2>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Zamknij">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default Modal;
