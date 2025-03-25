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
      <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
          <FaExclamationTriangle className="text-warning" />
          {title}
        </h3>
        <p className="py-4">{message}</p>
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onClose}
            className="btn btn-outline"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`btn ${confirmButtonClass}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
