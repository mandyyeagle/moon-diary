
import React, { useState } from 'react';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

export default function PushNotifications() {
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const enableNotifications = async () => {
    try {
      setStatus('loading');
      setMessage('');

      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error(
          'этот браузер не поддерживает push-уведомления'
        );
      }

      const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        throw new Error('не найден публичный VAPID-ключ');
      }

      const permission = await Notification.requestPermission();

      if (permission !== 'granted') {
        setStatus('idle');
        setMessage(
          permission === 'denied'
            ? 'разрешение отключено в настройках браузера'
            : 'разреши уведомления, чтобы получать совет дня'
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone ||
        'Europe/Amsterdam';

      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subscription,
          timezone,
          reminderTime: '11:11',
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || 'не удалось сохранить подписку'
        );
      }

      setStatus('success');
      setMessage('готово! будем присылать совет дня в 11:11 🌙');
    } catch (error) {
      console.error('Ошибка подписки на уведомления:', error);
      setStatus('idle');
      setMessage(error.message || 'не удалось подключить уведомления');
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 my-5 px-2">
      <button
        type="button"
        onClick={enableNotifications}
        disabled={status === 'loading' || status === 'success'}
        className="rounded-full px-5 py-3 text-sm text-white border border-white/30 backdrop-blur-md transition-all disabled:opacity-70"
        style={{
          background: 'rgba(85,124,255,0.22)',
          boxShadow: '0 0 18px rgba(85,124,255,0.15)',
        }}
      >
        {status === 'loading'
          ? 'подключаем...'
          : status === 'success'
            ? 'уведомления подключены ✓'
            : '🌙 включить совет дня в 11:11'}
      </button>

      {message && (
        <p className="text-center text-xs text-white/75 max-w-[280px]">
          {message}
        </p>
      )}
    </div>
  );
}
