import React from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirmação",
  message = "Tem certeza que deseja continuar?",
  cancelText = "Cancelar",
  confirmText = "Confirmar",
  confirmButtonClass = "btn-warning"
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60]">
      <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-sm p-3">
        <h3 className="text-sm font-medium flex items-center gap-1 mb-2">
          <FaExclamationTriangle size={14} className="text-warning" />
          {title}
        </h3>
        <p className="text-xs py-2">{message}</p>
        <div className="flex justify-end gap-1 mt-2">
          <button
            onClick={onClose}
            className="btn btn-outline btn-xs"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`btn btn-xs ${confirmButtonClass}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

