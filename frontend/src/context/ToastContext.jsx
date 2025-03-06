import { createContext, useCallback, useContext, useState } from 'react';
import ShowToast from '../components/ShowToast';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState({ show: false });

  const showToast = useCallback((message, type, duration) => {
    setToast({ message, type, duration, show: true });
  }, []);

  const hideToast = useCallback(() => {
    setToast({ show: false });
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast.show && (
        <ShowToast
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          show={toast.show}
          onClose={hideToast}
        />
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);