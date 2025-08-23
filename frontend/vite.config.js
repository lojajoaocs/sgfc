import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
//import process from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
  server:{
    port: 3000
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1000, // Increase limit to 1MB
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Create separate chunks for large libraries
          if (id.includes('node_modules')) {
            // React ecosystem
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
              return 'vendor-react';
            }
            // Chart.js and related
            if (id.includes('chart.js') || id.includes('react-chartjs-2')) {
              return 'vendor-charts';
            }
            // PDF and export libraries
            if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('exceljs')) {
              return 'vendor-export';
            }
            // Icons
            if (id.includes('react-icons')) {
              return 'vendor-icons';
            }
            // HTTP and data libraries
            if (id.includes('axios') || id.includes('@tanstack/react-query')) {
              return 'vendor-http';
            }
            // Date and utility libraries
            if (id.includes('date-fns') || id.includes('jwt-decode') || id.includes('crypto-js')) {
              return 'vendor-utils';
            }
            // Toast and UI libraries
            if (id.includes('react-toastify') || id.includes('react-hot-toast')) {
              return 'vendor-toast';
            }
            // Everything else
            return 'vendor-misc';
          }
        }
      }
    }
  },
  base: '/'
})