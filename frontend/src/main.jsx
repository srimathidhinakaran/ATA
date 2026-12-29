import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3800,
            style: {
              background: '#0b1f3a',
              color: '#f8fafc',
              borderRadius: '12px',
              fontSize: '13px',
              padding: '12px 16px',
              boxShadow: '0 10px 25px rgba(11, 31, 58, 0.25)',
            },
            success: {
              iconTheme: { primary: '#14b8a6', secondary: '#0b1f3a' },
            },
            error: {
              iconTheme: { primary: '#f87171', secondary: '#0b1f3a' },
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
