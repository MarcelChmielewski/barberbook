import Modal from './Modal.jsx';

// Okienko "Czy na pewno?" z dwoma przyciskami.
function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel, isBusy }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="confirm-dialog__body">{children}</div>
      <div className="confirm-dialog__actions">
        <button type="button" className="button button--secondary" onClick={onCancel} disabled={isBusy}>
          Nie, wróć
        </button>
        <button type="button" className="button button--danger" onClick={onConfirm} disabled={isBusy}>
          {isBusy ? 'Chwileczkę…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
