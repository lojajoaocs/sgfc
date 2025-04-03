import React from 'react';
import { FaTimes, FaDownload, FaExternalLinkAlt } from 'react-icons/fa';

export default function ComprovanteModal({ isOpen, onClose, imageUrl, isLoading }) {
  if (!isOpen) return null;

  // Handle image download using Fetch API
  const handleDownload = async () => {
    try {
      // Fetch the image as a blob
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      
      // Create a blob URL
      const blobUrl = URL.createObjectURL(blob);
      
      // Create a link element
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `comprovante_${new Date().getTime()}.jpg`;
      
      // Append to document, click, and remove
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl); // Free up memory
      }, 100);
    } catch (error) {
      console.error('Error downloading image:', error);
      alert('Erro ao baixar o comprovante. Tente abrir em nova aba e salvar manualmente.');
    }
  };

  // Handle opening image in new tab
  const handleOpenInNewTab = () => {
    window.open(imageUrl, '_blank');
  };

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-4xl p-4 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">Visualizar Comprovante</h3>
          <div className="flex gap-2">
            <button
              onClick={handleOpenInNewTab}
              className="btn btn-sm btn-outline"
              title="Abrir em nova aba"
              disabled={isLoading || !imageUrl}
            >
              <FaExternalLinkAlt size={14} />
            </button>
            <button
              onClick={handleDownload}
              className="btn btn-sm btn-outline"
              title="Baixar comprovante"
              disabled={isLoading || !imageUrl}
            >
              <FaDownload size={14} />
            </button>
            <button
              onClick={onClose}
              className="btn btn-sm btn-circle btn-ghost"
              title="Fechar"
            >
              <FaTimes size={14} />
            </button>
          </div>
        </div>
        
        <div className="flex justify-center items-center bg-base-200 rounded-lg p-2 overflow-auto max-h-[70vh]">
          {isLoading ? (
            <div className="text-center p-8">
              <span className="loading loading-spinner loading-md"></span>
              <p className="mt-2">Carregando comprovante...</p>
            </div>
          ) : imageUrl ? (
            <img 
              src={imageUrl} 
              alt="Comprovante" 
              className="max-w-full object-contain"
              style={{ maxHeight: 'calc(70vh - 4rem)' }}
            />
          ) : (
            <div className="text-center p-8">
              <p>Nenhuma imagem disponível</p>
            </div>
          )}
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  );
}
