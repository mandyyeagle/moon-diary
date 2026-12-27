import './events.js';

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// регистрация service worker для pwa
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        console.log('Муун: Service Worker зарегистрирован', registration);
      })
      .catch((error) => {
        console.error('Муун: ошибка регистрации Service Worker', error);
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
