import { FaExclamationTriangle } from 'react-icons/fa';

export default function DeleteModal({ isOpen, onClose, onConfirm, title = "Confirm Delete", message = "Are you sure you want to delete this item?" }) {
    if (!isOpen) return null;
  
    return (
      <div className="modal modal-open">
      <div className="modal-box max-w-sm p-4">
        <div className="flex items-center gap-3 mb-2">
          <FaExclamationTriangle className="text-error text-xl" />
          <h3 className="font-bold text-md">{title}</h3>
        </div>
        
        <p className="text-sm py-2">{message}</p>
        
        <div className="modal-action mt-3 flex justify-end gap-2">
          <button 
            onClick={onClose} 
            className="btn btn-sm btn-ghost"
          >
            Cancelar
          </button>
          <button 
            onClick={onConfirm} 
            className="btn btn-sm btn-error"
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