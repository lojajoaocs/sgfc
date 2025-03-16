import { toast } from 'react-toastify';

export const showToast = (message, type, duration) => {
  toast[type](message, {
    position: "top-center",
    autoClose: duration,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};