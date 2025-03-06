export default function UserDeleteModal({ isOpen, onClose, onConfirm, title = "Confirm Delete", message = "Are you sure you want to delete this item?" }) {
    if (!isOpen) return null;
  
    return (
      <div className="modal modal-open">
        <div className="modal-box">
          <h3 className="font-bold text-lg">{title}</h3>
          <p className="py-4">{message}</p>
          <div className="modal-action">
            <button onClick={onConfirm} className="btn btn-error">Delete</button>
            <button onClick={onClose} className="btn">Cancel</button>
          </div>
        </div>
        <div className="modal-backdrop bg-neutral/80" onClick={onClose}>
          <button className="cursor-default">close</button>
        </div>
      </div>
    );
  }