import { FaExclamationTriangle } from 'react-icons/fa';

export default function DeleteModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = "Confirm Delete", 
  message = "Are you sure you want to delete this item?" 
}) {
  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-xs p-2">
        <div className="flex items-center gap-1 mb-1">
          <FaExclamationTriangle className="text-error text-sm" />
          <h3 className="font-medium text-xs">{title}</h3>
        </div>
       
        <p className="text-xs py-1">{message}</p>
       
        <div className="modal-action mt-2 flex justify-end gap-1">
          <button
            onClick={onClose}
            className="btn btn-xs btn-ghost"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="btn btn-xs btn-error"
          >
            Apagar
          </button>
        </div>
      </div>
     
      <div className="modal-backdrop bg-neutral/80" onClick={onClose}>
        <button className="cursor-default">close</button>
      </div>
    </div>
  );
}
