import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import './index.css';

// One-time fresh start purge to clear all previous test accounts, cached sessions & data
const FRESH_START_KEY = 'cinema_fresh_start_v2';
try {
  if (!localStorage.getItem(FRESH_START_KEY)) {
    localStorage.removeItem('cinema_auth_user');
    localStorage.removeItem('cinema_accounts_registry_v1');
    localStorage.removeItem('cinesphere_storage_v1');
    localStorage.removeItem('cinema-storage');
    localStorage.removeItem('cinema_pending_otp_v1');
    localStorage.removeItem('cinema_pending_signup_v1');
    sessionStorage.clear();
    localStorage.setItem(FRESH_START_KEY, 'true');
  }
} catch (e) {
  console.warn('[Cinema] Initial storage check warning:', e);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
);
