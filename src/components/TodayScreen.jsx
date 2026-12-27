import {recordMuun} from '../events.js';
import { getAstroDay } from '../data/astroCalendar';

import React, { useState, useRef, useEffect } from 'react';
import PushNotifications from './PushNotifications';
import { motion } from 'framer-motion';
import {
  MoonPhase,
  SearchMoonPhase,
  MakeTime,
  EclipticGeoMoon,
} from 'astronomy-engine';
import { tipsData } from '../data/dailyTips';

export default function TodayScreen({
  initialPrompt,
  onPromptHandled,
  onCloseChat,
  overlayMode = false,
}) {
  const today = new Date();

  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState(null);

  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const speechUtteranceRef = useRef(null);
  const lastPromptRef = useRef(null);

  // Отслеживание высоты видимой области при открытии клавиатуры.
  useEffect(() => {
    const viewport = window.visualViewport;

    if (!viewport) return;

    const updateKeyboardInset = () => {
      const keyboardHeight = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop
      );

      setKeyboardInset(keyboardHeight);
    };

    updateKeyboardInset();

    viewport.addEventListener('resize', updateKeyboardInset);
    viewport.addEventListener('scroll', updateKeyboardInset);
    window.addEventListener('resize', updateKeyboardInset);

    return () => {
      viewport.removeEventListener('resize', updateKeyboardInset);
      viewport.removeEventListener('scroll', updateKeyboardInset);
      window.removeEventListener('resize', updateKeyboardInset);
    };
  }, []);

  // Прокрутка переписки к последнему сообщению.
  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'end',
      });
    }
  }, [messages, isTyping]);

  const formattedDate = today
    .toLocaleDateString('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    .toLowerCase();

  // Расчёт лунных данных.
  const astroData = (() => {
    try {
      const time = MakeTime(today);
      const phaseAngle = MoonPhase(today);

      const normalizedPhaseAngle =
        ((phaseAngle % 360) + 360) % 360;

      const phase =
        (1 - Math.cos(normalizedPhaseAngle * Math.PI / 180)) / 2;

      // Выбираем ближайшую из 8 фаз по углу лунной фазы.
      let phaseImage;

      if (normalizedPhaseAngle < 22.5 || normalizedPhaseAngle >= 337.5) {
        phaseImage = 'new';
      } else if (normalizedPhaseAngle < 67.5) {
        phaseImage = 'waxing_crescent';
      } else if (normalizedPhaseAngle < 112.5) {
        phaseImage = 'first_quarter';
      } else if (normalizedPhaseAngle < 157.5) {
        phaseImage = 'waxing_gibbous';
      } else if (normalizedPhaseAngle < 202.5) {
        phaseImage = 'full';
      } else if (normalizedPhaseAngle < 247.5) {
        phaseImage = 'waning_gibbous';
      } else if (normalizedPhaseAngle < 292.5) {
        phaseImage = 'last_quarter';
      } else {
        phaseImage = 'waning_crescent';
      }

      const isWaxing = normalizedPhaseAngle < 180;

      const prevNewMoon = SearchMoonPhase(
        0,
        time.AddDays(-30),
        30
      );

      const daysSinceNewMoon = time.tt - prevNewMoon.tt;
      const lunarDay = Math.floor(daysSinceNewMoon) + 1;

      const moonPos = EclipticGeoMoon(today);
      const lon = moonPos.lon;
      const zodiacIndex = Math.floor(lon / 30);

      const zodiacNamesRu = [
        'овен',
        'телец',
        'близнецы',
        'рак',
        'лев',
        'дева',
        'весы',
        'скорпион',
        'стрелец',
        'козерог',
        'водолей',
        'рыбы',
      ];

      const zodiacNamesImg = [
        'Aries',
        'Taurus',
        'Gemini',
        'Cancer',
        'Leo',
        'Virgo',
        'Libra',
        'Scorpio',
        'Sagittarius',
        'Capricorn',
        'Aquarius',
        'Pisces',
      ];

      return {
        phase,
        phaseImage,
        phaseText: isWaxing ? 'растущая' : 'убывающая',
        lunarDay,
        zodiacRu: zodiacNamesRu[zodiacIndex] || 'овен',
        zodiacImg: zodiacNamesImg[zodiacIndex] || 'Aries',
      };
    } catch (error) {
      console.error('Ошибка расчёта лунных данных:', error);

      return {
        phase: 0.5,
        phaseImage: 'full',
        phaseText: 'растущая',
        lunarDay: 15,
        zodiacRu: 'лев',
        zodiacImg: 'Leo',
      };
    }
  })();

  const dayIndex = today.getDate() - 1;

  const getTip = (category) =>
    tipsData[category][dayIndex % tipsData[category].length];

  // Дни чистой воды повторяются ежегодно.
  const WATER_DAYS = new Set([
    '1-14', '2-13', '3-9', '4-6', '5-2', '5-29',
    '6-26', '7-20', '7-21', '7-22', '8-18',
    '9-15', '10-11', '11-8', '11-22',
  ]);
  const BAPTISM_DAYS = new Set(['0-18', '0-19']);
  const isWaterDay = WATER_DAYS.has(`${today.getMonth()}-${today.getDate()}`);
  const isBaptismDay = BAPTISM_DAYS.has(`${today.getMonth()}-${today.getDate()}`);

  const currentAdvice = isBaptismDay
    ? 'сегодня набираем крещенскую воду 💧\n18 января — в крещенский сочельник, а 19 января — в праздник Крещения Господня в храмах совершается великое освящение воды.'
    : isWaterDay
      ? 'сегодня день чистой воды 💧\nпо народной традиции, в эти сутки вода очищается, как крещенская. Лучшее время, чтобы набрать её, — с 18:00 до полуночи 🌙'
      : (getAstroDay(today)?.text || tipsData.dailyAdvice[dayIndex % tipsData.dailyAdvice.length]);

  const cards = [
    getTip('health'),
    getTip('magic'),
    getTip('dreams'),
    getTip('beauty'),
    getTip('ritual'),
  ];

  // Озвучивание ответа МУУН средствами браузера.
  // Не требует отдельного API-ключа; доступные голоса зависят от устройства.
  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    speechUtteranceRef.current = null;
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  };

  const speakMessage = (text, messageId) => {
    if (!text || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const russianVoices = voices.filter((voice) => voice.lang?.toLowerCase().startsWith('ru'));
    const softFemaleVoice = russianVoices.find((voice) =>
      /female|жен|alena|alyona|milena|irina|julia|katya/i.test(voice.name)
    );

    utterance.lang = 'ru-RU';
    utterance.voice = softFemaleVoice || russianVoices[0] || null;
    utterance.rate = 0.94;
    utterance.pitch = 1.08;
    utterance.volume = 1;

    utterance.onstart = () => {
      recordMuun('listens');
      setIsSpeaking(true);
      setSpeakingMessageId(messageId);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      speechUtteranceRef.current = null;
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      speechUtteranceRef.current = null;
    };

    speechUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Отправка истории переписки в модель.
  const sendConversation = async (conversationMessages) => {
    try {
      const response = await fetch('/api/gigachat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`,
          messages: [
            ...conversationMessages.map((message) => ({
              role: message.role === 'ai' ? 'assistant' : 'user',
              content: message.agentPrompt ?? message.text,
            })),
          ],
        }),
      });

      if (!response.ok) throw new Error('Ошибка ответа Groq');
      const data = await response.json();
      const aiText = data.choices?.[0]?.message?.content ||
        'звезды сегодня молчат. попробуй спросить позже.';
      const messageId = `ai-${Date.now()}`;
      if (data.choices?.[0]?.message?.content) recordMuun('actions');
      setMessages([...conversationMessages, { role: 'ai', text: aiText, id: messageId }]);
      speakMessage(aiText, messageId);
    } catch (error) {
      console.error('Ошибка ИИ:', error);
      setMessages([...conversationMessages, {
        role: 'ai',
        text: 'произошла ошибка связи с луной. попробуй ещё раз немного позже.',
      }]);
    }
  };

  // Обычное текстовое сообщение.
  const handleSend = async (textToSend) => {
    const messageText = (textToSend?.displayText ?? textToSend ?? inputText).trim();
    if (!messageText || isTyping) return;

    setIsChatOpen(true);
    const newMessages = [...messages, { role: 'user', text: messageText, agentPrompt: textToSend?.agentPrompt }];
    setMessages(newMessages);
    setInputText('');
    setIsTyping(true);
    try {
      await sendConversation(newMessages);
    } finally {
      setIsTyping(false);
    }
  };

  // Голосовое: распознаём речь, но сохраняем аудио вместе с расшифровкой.
  const handleVoiceSend = async (audioBlob) => {
    if (!audioBlob || isTyping || isTranscribing) return;
    const audioUrl = URL.createObjectURL(audioBlob);
    setIsChatOpen(true);
    setIsTranscribing(true);
    setVoiceError('');

    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.onerror = reject;
        reader.readAsDataURL(audioBlob);
      });

      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64, mimeType: audioBlob.type || 'audio/webm' }),
      });
      const data = await response.json();
      if (!response.ok || !data.text?.trim()) {
        throw new Error(data.error || 'Не удалось распознать речь');
      }

      const newMessages = [...messages, {
        role: 'user',
        text: data.text.trim(),
        audioUrl,
      }];
      setMessages(newMessages);
      setIsTranscribing(false);
      setIsTyping(true);
      await sendConversation(newMessages);
    } catch (error) {
      URL.revokeObjectURL(audioUrl);
      console.error('Ошибка голосового сообщения:', error);
      setVoiceError(error.message || 'Не удалось обработать голосовое сообщение');
    } finally {
      setIsTranscribing(false);
      setIsTyping(false);
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setVoiceError('Запись голоса не поддерживается этим браузером');
      return;
    }
    try {
      setVoiceError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data?.size) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        mediaRecorderRef.current = null;
        if (blob.size) handleVoiceSend(blob);
      };
      recorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Ошибка доступа к микрофону:', error);
      setVoiceError('Разреши доступ к микрофону в настройках браузера');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    setIsRecording(false);
  };

  // Получение выбранной темы с экрана «муун».
  useEffect(() => {
    if (!initialPrompt) {
      lastPromptRef.current = null;
      return;
    }

    if (isTyping || isTranscribing || lastPromptRef.current === initialPrompt) return;

    lastPromptRef.current = initialPrompt;

    setIsChatOpen(true);
    handleSend(initialPrompt);

    if (onPromptHandled) {
      onPromptHandled();
    }
  }, [initialPrompt, isTyping, isTranscribing]);

  // Сворачивание чата без удаления истории.
  const handleCloseChat = () => {
    setIsChatOpen(false);

    if (onCloseChat) {
      onCloseChat();
    }
  };

  // Общая позиция нижнего поля с учётом клавиатуры.
  const keyboardAwareBottom = `${keyboardInset}px`;

  // В режиме overlay не показываем основной экран.
  if (overlayMode && !isChatOpen) {
    return null;
  }

  return (
    <div
      className={
        overlayMode
          ? 'fixed inset-0 z-[50] pointer-events-none'
          : 'relative flex flex-col w-full h-full overflow-hidden'
      }
      onTouchStart={
        overlayMode
          ? (event) => event.stopPropagation()
          : undefined
      }
      onTouchEnd={
        overlayMode
          ? (event) => event.stopPropagation()
          : undefined
      }
    >

      {/* Основной экран «сегодня» */}
      {!overlayMode && (
        <div
          className="flex-1 overflow-y-auto w-full px-4 pt-24 pb-32"
          onScroll={(event) =>
            setScrollTop(event.currentTarget.scrollTop)
          }
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          <div
            className="text-center mt-0 mb-0 text-white text-[20px]"
            style={{ fontFamily: 'Gilroy, sans-serif' }}
          >
            {formattedDate}
          </div>

          <motion.div
            className="origin-center"
            animate={{
              scale: Math.max(0.48, 1 - scrollTop / 430),
            }}
            transition={{
              duration: 0.16,
              ease: 'easeOut',
            }}
          >
            <img
              src={`/moon_phases/${astroData.phaseImage}.png`}
              alt={`фаза Луны: ${astroData.phaseImage}`}
              draggable="false"
              className="block mx-auto w-[min(72vw,360px)] h-auto object-contain select-none pointer-events-none"
            />
          </motion.div>

          <div className="flex items-center justify-center gap-3 mt-0 mb-2">
            <span className="text-3xl leading-none select-none">
              🌙
            </span>

            <svg
              width="48"
              height="12"
              viewBox="0 0 48 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M1 6H46M46 6L41 1M46 6L41 11"
                stroke="rgba(255,255,255,0.7)"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <img
              src={`/zodiac/${astroData.zodiacImg}.png`}
              alt="знак зодиака"
              className="w-8 h-8 object-contain rounded-md"
            />
          </div>

          <div
            className="text-center text-white text-[24px] font-medium mb-1"
            style={{ fontFamily: 'Gilroy, sans-serif' }}
          >
            {astroData.phaseText}, {astroData.zodiacRu},{' '}
            {astroData.lunarDay}-й день
          </div>

          <div className="text-center mb-6">
            <div
              className="text-[16px] text-gray-400 mb-1"
              style={{ fontFamily: 'Gilroy, sans-serif' }}
            >
              совет дня:
            </div>

            <div
              className="text-[16px] text-white/90"
              style={{ fontFamily: 'Gilroy, sans-serif', whiteSpace: 'pre-line' }}
            >
              {currentAdvice}
            </div>
          </div>
<PushNotifications />
          <div className="flex flex-col gap-3">
            {cards.map((card, index) => (
              <div
                key={index}
                onClick={() =>
                  handleSend(
                    `расскажи подробнее про: ${card.title} ${card.text}`
                  )
                }
                className="flex items-center bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-4 py-3 transition-all duration-300 ease-in-out hover:bg-white/20 cursor-pointer active:scale-95"
              >
                <span className="text-2xl mr-3">
                  {card.emoji}
                </span>

                <span
                  className="text-white text-[15px] lowercase"
                  style={{ fontFamily: 'Gilroy, sans-serif' }}
                >
                  {card.title} {card.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Затемнение и размытие фона */}
      {isChatOpen && (
        <div
          onClick={handleCloseChat}
          className={
            overlayMode
              ? 'fixed inset-0 z-40 bg-[#0a0f1c]/60 backdrop-blur-md transition-opacity duration-300 cursor-pointer pointer-events-auto'
              : 'absolute inset-0 z-40 bg-[#0a0f1c]/60 backdrop-blur-md transition-opacity duration-300 cursor-pointer'
          }
        />
      )}

      {/* Окно переписки */}
      {isChatOpen && (
        <div
          className={
            overlayMode
              ? 'fixed inset-x-0 top-[76px] z-[55] flex flex-col px-4 pointer-events-none'
              : 'absolute inset-x-0 top-[76px] z-[55] flex flex-col px-4 pointer-events-none'
          }
          style={{
            bottom: keyboardAwareBottom,
          }}
        >

          {/* Кнопка сворачивания */}
          <div className="flex justify-center py-2 shrink-0 pointer-events-auto">
            <button
              onClick={handleCloseChat}
              className="flex items-center gap-1 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-4 py-1 text-xs text-gray-300 hover:text-white hover:bg-white/20 transition-all"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
              свернуть
            </button>
          </div>

          {/* История переписки */}
          <div
            className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 py-2 pointer-events-auto overscroll-contain"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-2xl max-w-[85%] text-[14px] ${
                  msg.role === 'user'
                    ? 'bg-white/20 text-white self-end rounded-br-sm'
                    : 'bg-[#1a2235]/90 text-gray-200 self-start rounded-bl-sm border border-white/10 backdrop-blur-md'
                }`}
                style={{ fontFamily: 'Gilroy, sans-serif' }}
              >
                {msg.audioUrl && (
                  <div className="mb-3 min-w-[220px]">
                    <div className="text-[11px] uppercase tracking-wide text-white/60 mb-2">голосовое сообщение</div>
                    <audio controls preload="metadata" src={msg.audioUrl} className="w-full h-9" />
                    <div className="border-t border-white/15 mt-3 pt-2">
                      <div className="text-xs text-white/60 mb-1.5">расшифровка</div>
                      <div className="text-white/90">{msg.text}</div>
                    </div>
                  </div>
                )}
                {!msg.audioUrl && msg.role === 'ai' && (
                  <div className="min-w-[220px]">
                    <div className="flex items-center gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() =>
                          isSpeaking && speakingMessageId === (msg.id || `ai-${idx}`)
                            ? stopSpeaking()
                            : speakMessage(msg.text, msg.id || `ai-${idx}`)
                        }
                        className="inline-flex items-center gap-2 text-xs text-white/85 hover:text-white transition-colors"
                        aria-label={isSpeaking && speakingMessageId === (msg.id || `ai-${idx}`) ? 'Остановить озвучивание' : 'Прослушать ответ МУУН'}
                      >
                        <span className="text-base leading-none">
                          {isSpeaking && speakingMessageId === (msg.id || `ai-${idx}`) ? 'Ⅱ' : '▶'}
                        </span>
                        {isSpeaking && speakingMessageId === (msg.id || `ai-${idx}`) ? 'остановить' : 'прослушать ответ'}
                      </button>
                    </div>
                    <div className="border-t border-white/15 pt-2">
                      <div className="text-xs text-white/60 mb-1.5">расшифровка</div>
                      <div className="text-white/90">{msg.text}</div>
                    </div>
                  </div>
                )}
                {!msg.audioUrl && msg.role !== 'ai' && <div>{msg.text}</div>}
              </div>
            ))}

            {isTyping && (
              <div className="p-3 rounded-2xl bg-[#1a2235]/90 text-gray-400 self-start rounded-bl-sm border border-white/10 backdrop-blur-md text-[14px]">
                муун печатает...
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Поле отправки сообщения — поднимается над клавиатурой */}
          <div
            className="shrink-0 pt-3 pb-3 pointer-events-auto"
            style={{
              paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
            }}
          >
            {(isRecording || isTranscribing || voiceError) && (
              <div className="mb-2 px-4 text-xs text-white/75" role="status">
                {isRecording ? '● идёт запись… нажми квадрат, чтобы отправить' :
                  isTranscribing ? 'обрабатываю голосовое…' : voiceError}
              </div>
            )}
            <div className="relative">
              <input
                type="text"
                value={inputText}
                onChange={(event) =>
                  setInputText(event.target.value)
                }
                onKeyDown={(event) =>
                  event.key === 'Enter' && handleSend()
                }
                placeholder="спросить у муун..."
                className="w-full bg-white/10 backdrop-blur-xl border border-white/30 shadow-[0_4px_30px_rgba(0,0,0,0.1)] rounded-full py-3 px-5 pr-24 text-white placeholder-gray-300 focus:outline-none focus:border-white/60 focus:bg-white/15 transition-all"
                style={{ fontFamily: 'Gilroy, sans-serif' }}
              />

              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isTyping || isTranscribing}
                aria-label={isRecording ? 'Остановить запись' : 'Записать голосовое сообщение'}
                className={`absolute right-11 top-1/2 -translate-y-1/2 transition-colors ${isRecording ? 'text-rose-300 animate-pulse' : 'text-white/65 hover:text-white'} disabled:opacity-40`}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {isRecording ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 19v3M8 22h8" /></>}
                </svg>
              </button>
              <button
                type="button"
                onClick={() => handleSend()}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Поле ввода на основном экране в свёрнутом состоянии */}
      {!overlayMode && !isChatOpen && (
        <div
          className="absolute bottom-0 left-0 right-0 w-full p-4 bg-gradient-to-t from-[#0a0f1c] via-[#0a0f1c]/90 to-transparent z-50"
          style={{
            bottom: keyboardAwareBottom,
            paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          }}
        >
          <div className="relative">
            <input
              type="text"
              value={inputText}
              onChange={(event) =>
                setInputText(event.target.value)
              }
              onKeyDown={(event) =>
                event.key === 'Enter' && handleSend()
              }
              placeholder="спросить у муун..."
              className="w-full bg-white/10 backdrop-blur-xl border border-white/30 shadow-[0_4px_30px_rgba(0,0,0,0.1)] rounded-full py-3 px-5 pr-24 text-white placeholder-gray-300 focus:outline-none focus:border-white/60 focus:bg-white/15 transition-all"
              style={{ fontFamily: 'Gilroy, sans-serif' }}
            />

              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isTyping || isTranscribing}
                aria-label={isRecording ? 'Остановить запись' : 'Записать голосовое сообщение'}
                className={`absolute right-11 top-1/2 -translate-y-1/2 transition-colors ${isRecording ? 'text-rose-300 animate-pulse' : 'text-white/65 hover:text-white'} disabled:opacity-40`}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {isRecording ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 19v3M8 22h8" /></>}
                </svg>
              </button>
            <button
              onClick={() => handleSend()}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
