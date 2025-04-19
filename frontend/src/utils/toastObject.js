// Toast configuration objects for consistent styling across the application

// Standard error toast configuration
export const errorToastObject = {
    position: "top-right",
    autoClose: 5000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    progress: undefined,
    theme: "colored",
    style: {
      backgroundColor: "var(--color-error)",
      color: "white"
    }
  };
  
  // Success toast configuration
  export const successToastObject = {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    progress: undefined,
    theme: "colored",
    style: {
      backgroundColor: "var(--color-success)",
      color: "white"
    }
  };
  
  // Warning toast configuration
  export const warningToastObject = {
    position: "top-right",
    autoClose: 5000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    progress: undefined,
    theme: "colored",
    style: {
      backgroundColor: "var(--color-warning)",
      color: "black"
    }
  };
  
  // Info toast configuration
  export const infoToastObject = {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    progress: undefined,
    theme: "colored",
    style: {
      backgroundColor: "var(--color-info)",
      color: "white"
    }
  };
  
  // Configuration for confirmation toasts (with buttons)
  export const confirmToastObject = {
    position: "top-center",
    autoClose: false,
    hideProgressBar: true,
    closeOnClick: false,
    pauseOnHover: true,
    draggable: false,
    progress: undefined,
    theme: "light",
    style: {
      backgroundColor: "var(--color-base-100)",
      color: "var(--color-base-content)",
      border: "1px solid var(--color-base-300)",
      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      padding: "12px 16px",
      width: "320px",
      maxWidth: "90vw"
    },
    closeButton: true
  };
  
  // Loading toast configuration (for operations that take time)
  export const loadingToastObject = {
    position: "top-center",
    autoClose: false,
    hideProgressBar: true,
    closeOnClick: false,
    pauseOnHover: true,
    draggable: false,
    progress: undefined,
    theme: "light",
    style: {
      backgroundColor: "var(--color-base-100)",
      color: "var(--color-base-content)",
      border: "1px solid var(--color-base-300)",
      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      padding: "12px 16px"
    },
    closeButton: false
  };
  