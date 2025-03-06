import { useEffect, useState } from 'react';
import { FiCheck, FiX, FiInfo, FiAlertTriangle } from 'react-icons/fi';

const ShowToast = ({ message, type, duration = 3000, show, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);

  const toastTypes = {
    success: {
      bgColor: 'bg-green-500',
      icon: <FiCheck className="w-5 h-5" />,
      textColor: 'text-white'
    },
    error: {
      bgColor: 'bg-red-500',
      icon: <FiX className="w-5 h-5" />,
      textColor: 'text-white'
    },
    warning: {
      bgColor: 'bg-yellow-500',
      icon: <FiAlertTriangle className="w-5 h-5" />,
      textColor: 'text-white'
    },
    info: {
      bgColor: 'bg-blue-500',
      icon: <FiInfo className="w-5 h-5" />,
      textColor: 'text-white'
    }
  };

  useEffect(() => {
    if (show) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [show, duration, onClose]);

  if (!isVisible) return null;

  const { bgColor, icon, textColor } = toastTypes[type] || toastTypes.info;

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
      <div className={`${bgColor} ${textColor} rounded-lg shadow-lg p-4 flex items-center space-x-2 min-w-[300px]`}>
        <span className="flex-shrink-0">{icon}</span>
        <p className="flex-1">{message}</p>
        <button 
          onClick={() => {
            setIsVisible(false);
            onClose();
          }}
          className="flex-shrink-0 hover:opacity-80"
        >
          <FiX className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default ShowToast;