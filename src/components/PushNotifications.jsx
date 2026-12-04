
import React, { useEffect, useState } from 'react';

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
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    setIsInstalled(standalone);

    const handleInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setMessage('муун теперь на твоём экране 🌙');
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const installApp = async () => {
    const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

    if (isInstalled) {
      setMessage('муун уже установлена 🌙');
      return;
    }

    if (isIOS) {
      setMessage('нажми «Поделиться» → «На экран Домой»');
      return;
    }

    if (!installPrompt) {
      setMessage('открой меню браузера и выбери «Установить приложение»');
      return;
    }

    try {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;

      if (result.outcome === 'accepted') {
        setMessage('установка муун началась 🌙');
      }

      setInstallPrompt(null);
    } catch (error) {
      console.error('Ошибка установки:', error);
      setMessage('не удалось начать установку');
    }
  };

  const enableNotifications = async () => {
    try {
      setStatus('loading');
      setMessage('');

      if (
        !('serviceWorker' in navigator) ||
        !('PushManager' in window) ||
        !('Notification' in window)
      ) {
        throw new Error('этот браузер не поддерживает push-уведомления');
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
        throw new Error(result.error || 'не удалось сохранить подписку');
      }

      setStatus('success');
      setMessage('совет дня будет приходить в 11:11 🌙');
    } catch (error) {
      console.error('Ошибка подписки на уведомления:', error);
      setStatus('idle');
      setMessage(error.message || 'не удалось подключить уведомления');
    }
  };

  return (
    <div className="w-full flex flex-col items-center gap-3 mb-8">
      <div className="flex flex-row flex-nowrap items-center justify-center gap-8 whitespace-nowrap">
        {!isInstalled && (
          <button
            type="button"
            onClick={installApp}
            className="inline-flex shrink-0 items-center gap-2 text-sm italic text-white/80 hover:text-white transition-colors"
          >
            <span className="text-lg not-italic">📲</span>
            <span>установить муун</span>
          </button>
        )}

        <button
          type="button"
          onClick={enableNotifications}
          disabled={status === 'loading' || status === 'success'}
          className="inline-flex shrink-0 items-center gap-2 text-sm italic text-white/80 hover:text-white transition-colors disabled:opacity-60"
        >
          <span className="text-lg not-italic">🌙</span>
          <span>
            {status === 'loading'
              ? 'подключаем...'
              : status === 'success'
                ? 'совет дня включён ✓'
                : 'включить совет дня'}
          </span>
        </button>
      </div>

      {message && (
        <p className="max-w-[300px] text-center text-xs italic text-white/65">
          {message}
        </p>
      )}
    </div>
  );
}
