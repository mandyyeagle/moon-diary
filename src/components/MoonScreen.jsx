import React, { useMemo, useRef, useState } from 'react';
import { getDailyCards } from '../data/dailyPrompts';

const topics = [
  { id: 'self_knowledge', icon: '🧘', title: 'самопознание' },
  { id: 'career', icon: '💼', title: 'карьера' },
  { id: 'marketing', icon: '📣', title: 'маркетинг' },
  { id: 'travel', icon: '✈️', title: 'путешествия' },
  { id: 'design', icon: '🎨', title: 'дизайн' },
  { id: 'plants', icon: '🌿', title: 'растения' },
  { id: 'beauty', icon: '🎀', title: 'красота' },
  { id: 'sport', icon: '💪', title: 'спорт' },
  { id: 'learning', icon: '📚', title: 'обучение' },
  { id: 'money', icon: '💰', title: 'финансы' },
  { id: 'home', icon: '🏡', title: 'дом' },
  { id: 'relationships', icon: '❤️', title: 'отношения' },
  { id: 'health', icon: '🩺', title: 'здоровье' },
  { id: 'cooking', icon: '🍽️', title: 'готовка' },
  { id: 'events', icon: '🎉', title: 'события' },
  { id: 'personal_growth', icon: '✨', title: 'личное развитие' },
];

const projects = {
  marketing: { href: '/marketing/', label: 'Marketing OS · тест', name: 'Открыть инструменты маркетолога' },
  career: { href: 'https://talent-hunter-woad.vercel.app/', label: 'найти работу', name: 'Talent Hunter AI' },
  self_knowledge: { href: 'https://tarot-muun.vercel.app/', label: 'вытянуть карту', name: 'Муун Таро' },
};

const CHARACTER_WIDTH = 140;
const CHARACTER_GAP = 4;

const CHARACTER_IMAGES = {
  travel: 'moon_travel.png',
  design: 'moon_design.png',
  cooking: 'moon_cooking.png',
  plants: 'moon_plants.png',
  self_knowledge: 'moon_self_knowledge.png',
  beauty: 'moon_beauty.png',
  sport: 'moon_sport.png',
  learning: 'moon_book.png',
  money: 'moon_money.png',
  home: 'moon_declutter.png',
  relationships: 'moon_relationships.png',
  health: 'moon_health.png',
  career: 'moon_career.png',
  events: 'moon_events.png',
  personal_growth: 'moon_inspiration.png',
};

function getCharacterImage(image, topicId) {
  const value = image || CHARACTER_IMAGES[topicId] || `moon_${topicId}.png`;

  // Accept either a filename or an already-prefixed public path.
  if (value.startsWith('/')) return value;
  if (value.startsWith('moon/characters/')) return `/${value}`;
  return `/moon/characters/${value}`;
}

function getPromptItems(card) {
  if (!card) return [];

  const promptList =
    card.prompts ||
    card.suggestions ||
    card.dailyPrompts ||
    card.items;

  if (Array.isArray(promptList) && promptList.length > 0) {
    return promptList;
  }

  return [card];
}

function getPromptTitle(prompt, index) {
  if (typeof prompt === 'string') return prompt;

  return (
    prompt?.title ||
    prompt?.label ||
    prompt?.text ||
    prompt?.prompt ||
    `подсказка ${index + 1}`
  );
}

function getPromptDescription(prompt) {
  if (typeof prompt === 'string') return '';

  const description =
    prompt?.text ||
    prompt?.description ||
    prompt?.prompt ||
    '';

  return description === getPromptTitle(prompt, 0) ? '' : description;
}

export default function MoonScreen({ onSelectTopic, active }) {
  const [activeCharacterIndex, setActiveCharacterIndex] = useState(0);
  const [question, setQuestion] = useState('');

  const carouselRef = useRef(null);
  const scrollLockRef = useRef(false);

  const dailyCards = useMemo(() => getDailyCards(), []);

  const cards = useMemo(
    () =>
      topics.map((topic) => {
        const dailyCard = Array.isArray(dailyCards)
          ? dailyCards.find((card) => card.id === topic.id)
          : null;

        return {
          ...topic,
          ...(dailyCard || {}),
          id: topic.id,
          topic: dailyCard?.topic || topic.title,
          image: getCharacterImage(dailyCard?.image, topic.id),
        };
      }),
    [dailyCards]
  );

  const activeCard = cards[activeCharacterIndex];

  const player = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const stopVoice = React.useCallback(() => {
    player.current?.pause();
    player.current = null;
    setPlaying(false);
    setVoiceError(false);
  }, []);
  React.useEffect(() => {
    window.addEventListener('pagehide', stopVoice);
    return () => {
      window.removeEventListener('pagehide', stopVoice);
      stopVoice();
    };
  }, [active, activeCharacterIndex, stopVoice]);
  const playVoice = (id) => {
    if (player.current) return stopVoice();
    const clip = { self_knowledge: 'tarot', marketing: 'marketing', career: 'career' }[id] || 'welcome';
    const sound = new Audio('/voice/' + clip + '.mp3');
    player.current = sound;
    setVoiceError(false);
    setPlaying(true);
    sound.onended = () => { if (player.current === sound) stopVoice(); };
    sound.play().catch(() => {
      if (player.current === sound) {
        stopVoice();
        setVoiceError(true);
      }
    });
  };

  const handleCarouselScroll = () => {
    if (!carouselRef.current || scrollLockRef.current) return;

    const width = carouselRef.current.clientWidth;
    if (!width) return;

    const index = Math.round(carouselRef.current.scrollLeft / width);
    const safeIndex = Math.max(0, Math.min(index, cards.length - 1));

    setActiveCharacterIndex((current) =>
      current === safeIndex ? current : safeIndex
    );
  };

  const goToCharacter = (index) => {
    if (!carouselRef.current) return;

    const safeIndex = Math.max(0, Math.min(index, cards.length - 1));
    const width = carouselRef.current.clientWidth;

    scrollLockRef.current = true;
    carouselRef.current.scrollTo({
      left: width * safeIndex,
      behavior: 'smooth',
    });

    setActiveCharacterIndex(safeIndex);

    window.setTimeout(() => {
      scrollLockRef.current = false;
    }, 500);
  };

  const handleCarouselTouch = (event) => {
    event.stopPropagation();
  };

  const openPromptChat = (card, prompt) => {
    if (!card || !prompt || !onSelectTopic) return;

    const promptTitle = getPromptTitle(prompt, 0);
    const promptText =
      typeof prompt === 'string'
        ? prompt
        : prompt?.text ||
          prompt?.description ||
          prompt?.prompt ||
          promptTitle;

    const agentPrompt =
      typeof prompt === 'object' && prompt?.agentPrompt
        ? prompt.agentPrompt
        : `Тема: ${card.topic || card.title}.
Подсказка дня: ${promptTitle}.
${promptText}

Продолжи со мной диалог по этой теме. Учитывай мои ответы, задавай уместные уточняющие вопросы и предлагай конкретные, выполнимые шаги.`;

    stopVoice();
    onSelectTopic({
      title: card.topic || card.title,
      displayText: prompt?.displayText || `Давай обсудим «${promptTitle}»`,
      agentPrompt,
    });
  };

  const handleQuestionSubmit = (event) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || !onSelectTopic) return;

    stopVoice();
    onSelectTopic({
      title: activeCard?.topic || activeCard?.title || 'общение',
      displayText: trimmedQuestion,
      agentPrompt: `Выбранная тема: ${activeCard?.topic || activeCard?.title || 'общение'}.
Мой вопрос: ${trimmedQuestion}

Ответь мне в диалоге как МУУН: бережно, конкретно и с учётом выбранной темы.`,
    });

    setQuestion('');
  };

  return (
    <div className="relative flex flex-col w-full h-full text-white overflow-hidden">

      {/* Единая прокручиваемая область: карусель, подсказки и все темы */}
      <div
        className="flex-1 overflow-y-auto overflow-x-hidden px-3"
        style={{
          paddingTop: '105px',
          paddingBottom: '105px',
          scrollbarWidth: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >

        {/* Карусель персонажей МУУН */}
        <div
          ref={carouselRef}
          className="flex w-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory"
          style={{
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-x',
            paddingTop: '28px',
          }}
          onScroll={handleCarouselScroll}
          onTouchStart={handleCarouselTouch}
          onTouchMove={handleCarouselTouch}
          onTouchEnd={handleCarouselTouch}
        >
          {cards.map((card) => (
            <div
              key={card.id}
              className="w-full shrink-0 snap-center"
            >
              <div className="group relative w-full text-left">
                <div
                  className="relative w-full min-h-[130px] rounded-[56px] transition-transform duration-300 group-hover:scale-[1.01] group-active:scale-[0.995]"
                  style={{ overflow: 'visible' }}
                >
                  <button
                    type="button"
                    aria-label={`открыть разговор с муун: ${card.topic}`}
                    onClick={() => openPromptChat(card, getPromptItems(card)[0])}
                    className="absolute inset-0 z-30 w-full cursor-pointer rounded-[56px] bg-transparent focus-visible:ring-2 focus-visible:ring-[#9db6ff]"
                  />
                  {/* Стеклянный фон карточки */}
                  <div
                    className="absolute inset-0 rounded-[56px] pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(110deg, rgba(10,25,48,0.82), rgba(31,68,105,0.48))',
                      border: '1px solid rgba(190,220,255,0.35)',
                      boxShadow: '0 0 25px rgba(48,110,190,0.12)',
                      backdropFilter: 'blur(14px)',
                      WebkitBackdropFilter: 'blur(14px)',
                    }}
                  />

                  {/* Подсказка появляется при наведении на всю карточку */}
                  <div
                    className="pointer-events-none absolute inset-0 z-[25] hidden items-end justify-end rounded-[56px] px-5 pb-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:flex"
                    style={{
                      background: 'linear-gradient(0deg, rgba(7,18,36,0.22), transparent 45%)',
                    }}
                  >
                  </div>

                  {/* Персонаж прикреплён к левой стороне карточки */}
                  <div
                    className="absolute left-0 bottom-0 z-20 pointer-events-none"
                    style={{
                      width: `${CHARACTER_WIDTH}px`,
                      height: '135px',
                    }}
                  >
                    <img
                      src={card.image}
                      alt={`муун — ${card.topic}`}
                      draggable="false"
                      loading={card.id === cards[activeCharacterIndex]?.id ? 'eager' : 'lazy'}
                      decoding="async"
                      onLoad={(event) => {
                        event.currentTarget.style.opacity = '1';
                        event.currentTarget.style.visibility = 'visible';
                      }}
                      onError={(event) => {
                        const img = event.currentTarget;
                        if (card.id === 'marketing' && img.getAttribute('src') === card.image) {
                          img.src = getCharacterImage(null, 'career');
                          return;
                        }
                        console.error(
                          'Не удалось загрузить изображение МУУН:',
                          event.currentTarget.currentSrc || event.currentTarget.src
                        );
                        event.currentTarget.style.opacity = '0';
                      }}
                      style={{
                        display: 'block',
                        position: 'absolute',
                        left: 0,
                        bottom: 0,
                        zIndex: 1,
                        width: `${CHARACTER_WIDTH}px`,
                        height: '135px',
                        maxWidth: 'none',
                        objectFit: 'contain',
                        objectPosition: 'left bottom',
                        opacity: 1,
                        visibility: 'visible',
                        pointerEvents: 'none',
                      }}
                    />
                  </div>

                  {/* Текст карточки */}
                  <div
                    className="relative flex flex-col min-w-0"
                    style={{
                      marginLeft: `${CHARACTER_WIDTH + CHARACTER_GAP}px`,
                      maxWidth: '720px',
                      minHeight: '130px',
                      padding: '16px 18px 12px 0',
                      gap: '4px',
                      fontFamily: 'Gilroy, sans-serif',
                    }}
                  >
                    <div
                      className="text-[15px] font-medium"
                      style={{ overflowWrap: 'break-word' }}
                    >
                      {card.title || card.topic}
                    </div>

                    <div
                      className="text-[13px] leading-[1.25] font-light text-white/90"
                      style={{ overflowWrap: 'break-word' }}
                    >
                      {card.text || card.description || card.subtitle || ''}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3">
                      <div
                        className="mt-2 text-[12px] font-medium text-white/75 transition-colors duration-300 group-hover:text-white"
                        style={{
                          fontFamily: 'Gilroy, sans-serif',
                          lineHeight: 1.3,
                          overflowWrap: 'break-word',
                        }}
                      >
                        {projects[card.id] ? 'обсудить с Муун' : 'нажми, чтобы обсудить с Муун'}
                      </div>
                      {projects[card.id] && (
                        <a
                          className="relative z-40 mt-1 inline-flex min-h-[40px] items-center gap-2 self-start rounded-full border border-white/30 bg-white/10 px-3 py-2 text-[13px] leading-tight hover:bg-white/20"
                          onClick={stopVoice}
                          href={projects[card.id].href}
                          aria-label={projects[card.id].label + ' — ' + projects[card.id].name + ' (в новой вкладке)'}
                          target="_blank"
                          rel="noopener noreferrer"
                          draggable={false}
                        >
                          {projects[card.id].label}
                          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 13L13 3M4 3H13V12"/></svg>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center mt-2">
          <button type="button" onClick={() => playVoice(activeCard.id)}
            className="rounded-full border border-white/25 bg-white/10 min-h-[40px] px-4 text-[13px]"
            aria-pressed={playing}>
            {playing ? 'Ⅱ остановить' : '▶ голос Муун'}
          </button>
          {voiceError && <span role="alert">Запись недоступна</span>}
        </div>

        {/* Индикаторы карусели */}
        <div className="flex items-center justify-center gap-[clamp(7px,2.8vw,12px)] mt-4">
          {cards.map((card, index) => (
            <button
              key={card.id}
              type="button"
              aria-label={`перейти к теме ${card.topic}`}
              onClick={() => goToCharacter(index)}
              className="rounded-full transition-all duration-300"
              style={{
                width: activeCharacterIndex === index ? '12px' : '7px',
                height: '7px',
                padding: 0,
                background:
                  activeCharacterIndex === index
                    ? '#557cff'
                    : 'rgba(190,210,255,0.35)',
                boxShadow:
                  activeCharacterIndex === index
                    ? '0 0 10px rgba(85,124,255,0.9)'
                    : 'none',
                border: 'none',
              }}
            />
          ))}
        </div>

        {/* Направления в порядке карусели */}
        <section
          className="mb-5"
          style={{ fontFamily: 'Gilroy, sans-serif' }}
        >
          <div className="text-[14px] font-medium mb-3 px-1">
            выбери направление
          </div>

          <div className="grid grid-cols-3 gap-2">
            {topics.map((topic, index) => {
              const isActive = activeCharacterIndex === index;

              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => goToCharacter(index)}
                  aria-pressed={isActive}
                  className="flex flex-col items-center justify-center gap-1 min-w-0 rounded-2xl px-1 py-3 transition-all duration-300"
                  style={{
                    minHeight: '66px',
                    background: isActive
                      ? 'rgba(85,124,255,0.28)'
                      : 'rgba(8,19,35,0.75)',
                    border: isActive
                      ? '1px solid rgba(150,175,255,0.95)'
                      : '1px solid rgba(190,220,255,0.25)',
                    boxShadow: isActive
                      ? '0 0 16px rgba(85,124,255,0.32)'
                      : 'none',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                  }}
                >
                  <span className="text-[19px] leading-none">
                    {topic.icon}
                  </span>
                  <span className="text-[10px] leading-[1.15] text-center break-words">
                    {topic.title}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Закреплённое поле вопроса — отправляет сообщение выбранной МУУН */}
      <div
        className="absolute bottom-0 left-0 w-full px-4 pt-4 z-40"
        style={{
          paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
          background:
            'linear-gradient(to top, rgba(5,12,25,0.92), rgba(5,12,25,0.35), transparent)',
        }}
      >
        <form
          onSubmit={handleQuestionSubmit}
          className="flex items-center w-full h-[48px] rounded-full px-4"
          style={{
            background: 'rgba(45,52,68,0.82)',
            border: '1px solid rgba(210,225,255,0.45)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            boxShadow: '0 0 15px rgba(0,0,0,0.2)',
          }}
        >
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="спросить у Муун..."
            className="flex-1 min-w-0 bg-transparent outline-none text-white text-[16px] placeholder:text-white/65"
            style={{ fontFamily: 'Gilroy, sans-serif' }}
          />

          <button
            type="submit"
            aria-label="отправить вопрос"
            disabled={!question.trim()}
            className="ml-2 flex items-center justify-center shrink-0"
            style={{
              width: '28px',
              height: '28px',
              color: question.trim()
                ? 'rgba(220,235,255,0.95)'
                : 'rgba(220,235,255,0.4)',
              background: 'transparent',
              border: 'none',
              cursor: question.trim() ? 'pointer' : 'default',
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 2 11 13" />
              <path d="m22 2-7 20-4-9-9-4Z" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
