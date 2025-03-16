import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom';
import './index.css'
import App from './App.jsx'
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from './services/react-query.js';
import { ToastProvider } from './context/ToastContext.jsx';

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
              <App />
              <ToastContainer />
        </QueryClientProvider>
      </BrowserRouter>
  </StrictMode>,
)
