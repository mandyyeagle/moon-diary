import AstroBackground from './AstroBackground';
import { getAstroDay } from '../data/astroCalendar';

import React, { useMemo, useState } from 'react';
import { MoonPhase, EclipticGeoMoon } from 'astronomy-engine';

const MONTHS = [
  'январь', 'февраль', 'март', 'апрель',
  'май', 'июнь', 'июль', 'август',
  'сентябрь', 'октябрь', 'ноябрь', 'декабрь',
];

const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

// Дни чистой воды: повторяются ежегодно.
const WATER_DAYS = new Set([
  '1-14', '2-13', '3-9', '4-6', '5-2', '5-29',
  '6-26', '7-20', '7-21', '7-22', '8-18',
  '9-15', '10-11', '11-8', '11-22',
]);

// Дни Крещения Господня: ежегодно 18 и 19 января.
const BAPTISM_DAYS = new Set(['0-18', '0-19']);

function isWaterDay(date) {
  return WATER_DAYS.has(`${date.getMonth()}-${date.getDate()}`);
}

function isBaptismDay(date) {
  return BAPTISM_DAYS.has(`${date.getMonth()}-${date.getDate()}`);
}

function getMoonData(date) {
  const stored = getAstroDay(date);
  if (stored) return stored;
  const angle = ((MoonPhase(date) % 360) + 360) % 360;
  const illumination = (1 - Math.cos(angle * Math.PI / 180)) / 2;

  let phaseName = 'растущая луна';

  if (illumination < 0.04) {
    phaseName = 'новолуние';
  } else if (illumination > 0.96) {
    phaseName = 'полнолуние';
  } else if (angle < 90) {
    phaseName = 'растущий серп';
  } else if (angle < 180) {
    phaseName = 'первая четверть';
  } else if (angle < 270) {
    phaseName = 'убывающая луна';
  } else {
    phaseName = 'последняя четверть';
  }

  return {
    angle,
    illumination,
    phaseName,
    waxing: angle < 180,
  };
}

function getDailyHint(moon) {
  if (moon.phaseName === 'новолуние') {
    return {
      title: 'время для новых намерений',
      text: 'Подумай, чего тебе хочется в ближайшее время. Выбери одну важную цель и запиши первый небольшой шаг к ней.',
      action: 'Составь список из трёх желаний или планов.',
    };
  }

  if (moon.phaseName === 'растущий серп') {
    return {
      title: 'начни с малого',
      text: 'Хороший повод попробовать что-то новое, вернуться к интересной идее или сделать первый шаг к задуманному.',
      action: 'Выдели 20 минут на дело, которое давно откладывала.',
    };
  }

  if (moon.phaseName === 'первая четверть') {
    return {
      title: 'время действовать',
      text: 'Сосредоточься на том, что уже начала. Разбей большую задачу на несколько понятных этапов и выбери ближайший.',
      action: 'Закрой одну задачу из своего списка.',
    };
  }

  if (moon.phaseName === 'полнолуние') {
    return {
      title: 'остановись и оцени путь',
      text: 'Посмотри, что уже получилось, какие идеи оказались полезными и чему ты научилась. Не забывай замечать собственные достижения.',
      action: 'Запиши три вещи, которыми можешь гордиться.',
    };
  }

  if (moon.phaseName === 'убывающая луна') {
    return {
      title: 'разгрузи пространство',
      text: 'Подходящий повод разобрать накопившиеся дела, навести порядок дома или в мыслях и отказаться от того, что больше не нужно.',
      action: 'Выбери одну небольшую зону для уборки или завершения дел.',
    };
  }

  return {
    title: 'заверши начатое',
    text: 'Пересмотри свои планы, освободи место для нового и не пытайся успеть всё сразу. Иногда полезно сделать паузу.',
    action: 'Отложи одну необязательную задачу и удели время себе.',
  };
}


// Астрологическая символика календаря на 2027–2028 годы.
// Положение Луны рассчитывается астрономически на местный полдень выбранной даты;
// трактовки — мягкие ориентиры для планирования, а не предсказания событий.
const ZODIAC_GUIDANCE = [
  { name: 'Овен', title: 'день инициативы', category: 'действие', color: '#ff8b79', text: 'Хороший момент, чтобы выбрать одну задачу и перейти от размышлений к первому конкретному шагу. Действуй смело, но не торопи людей и события.', action: 'Сделай один небольшой шаг к цели и заранее определи, что будет считаться результатом.' },
  { name: 'Телец', title: 'день устойчивости', category: 'ресурсы', color: '#a9cf91', text: 'Полезно обратить внимание на деньги, комфорт и то, что даёт ощущение опоры. Не обязательно менять всё сразу — иногда лучший ход заключается в укреплении уже созданного.', action: 'Проверь одну практическую вещь: бюджет, покупку, запас продуктов или домашний план.' },
  { name: 'Близнецы', title: 'день общения и идей', category: 'общение', color: '#f1d27b', text: 'День подходит для обмена информацией, обучения и коротких переговоров. Собирай факты, задавай вопросы и не принимай каждую новую идею за готовый план.', action: 'Запиши важные вопросы и уточни один момент, который пока остаётся неясным.' },
  { name: 'Рак', title: 'день заботы о себе', category: 'забота', color: '#8fc8e8', text: 'Можно замедлиться и прислушаться к своим потребностям, уделить внимание дому и близким. Старайся отличать реальную необходимость от чувства, что ты обязана всё решить за всех.', action: 'Запланируй небольшой перерыв и одно действие, которое сделает дом или день комфортнее.' },
  { name: 'Лев', title: 'день творчества', category: 'самовыражение', color: '#efb86e', text: 'Подходящее время для самовыражения, презентации идей и занятий, которые возвращают интерес. Покажи результат, но оставь место для обратной связи.', action: 'Поделись одной идеей или доведи до видимого результата небольшой творческий проект.' },
  { name: 'Дева', title: 'день порядка', category: 'порядок', color: '#b7c58d', text: 'В фокусе детали, здоровье привычек и организация дел. Разложи сложное на понятные шаги, но не требуй от себя идеального исполнения.', action: 'Выбери одну небольшую задачу, которую можно завершить за 20–30 минут.' },
  { name: 'Весы', title: 'день отношений', category: 'отношения', color: '#e9a6c5', relationship: true, text: 'В центре внимания — диалог, взаимность и договорённости. Хорошо спокойно обсудить ожидания и услышать другую сторону; не соглашайся только ради внешнего мира.', action: 'Напиши близкому человеку или обсуди один вопрос, в котором важно найти баланс.' },
  { name: 'Скорпион', title: 'день глубины', category: 'внутренний фокус', color: '#b69bd7', text: 'Полезно разобраться в том, что давно требует внимания, и отделить факты от догадок. Не торопись с выводами и бережно относись к личным границам.', action: 'Запиши, что ты точно знаешь, что предполагаешь и что стоит уточнить.' },
  { name: 'Стрелец', title: 'день расширения горизонтов', category: 'развитие', color: '#e9a36e', text: 'Хороший повод учиться, планировать поездки и смотреть на задачу шире. Вдохновение особенно полезно, когда у него есть реалистичный следующий шаг.', action: 'Найди один источник знаний или составь черновой план того, что давно интересно.' },
  { name: 'Козерог', title: 'день целей и структуры', category: 'карьера', color: '#a8b5c9', text: 'Внимание может естественно переключиться на ответственность, долгосрочные цели и рабочие процессы. Сосредоточься на приоритетах и не перегружай расписание.', action: 'Определи главную задачу и проверь, какие ресурсы и сроки для неё действительно нужны.' },
  { name: 'Водолей', title: 'день новых решений', category: 'идеи', color: '#82cbd0', text: 'Полезно посмотреть на привычную ситуацию под другим углом, обсудить нестандартное решение или попробовать новый инструмент. Проверяй идеи небольшими экспериментами.', action: 'Придумай альтернативный способ решить одну задачу и оцени его на маленьком тесте.' },
  { name: 'Рыбы', title: 'день восстановления', category: 'восстановление', color: '#b4a9e8', text: 'Можно уделить больше внимания отдыху, воображению и эмоциональному состоянию. Если планы расплываются, вернись к простым ориентирам и не принимай важные решения только на эмоциях.', action: 'Оставь в расписании свободное окно и выбери спокойное занятие для восстановления.' },
];

const PHASE_GUIDANCE = {
  'новолуние': 'Фаза новолуния символически подходит для паузы, оценки намерений и выбора направления. Не требуй от себя мгновенного результата.',
  'растущий серп': 'Растущая Луна напоминает о постепенном развитии: небольшие последовательные действия сейчас полезнее резкого рывка.',
  'первая четверть': 'Период первой четверти можно использовать как точку проверки планов: что работает, где возникло препятствие и что можно скорректировать?',
  'полнолуние': 'Полнолуние — повод заметить результаты и эмоции, но не делать поспешных выводов. Дай себе время всё спокойно оценить.',
  'убывающая луна': 'На убывающей Луне удобно символически освобождать место: завершать, упрощать и пересматривать то, что перестало быть актуальным.',
  'последняя четверть': 'Последняя четверть подходит для ревизии и расстановки приоритетов. Оставь только то, что действительно важно на следующем этапе.',
};

function getAstroDailyHint(date, moon) {
  const stored = getAstroDay(date);
  if (stored) return stored;
  if (date.getFullYear() !== 2027 && date.getFullYear() !== 2028) return getDailyHint(moon);
  const localNoon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const longitude = ((EclipticGeoMoon(localNoon).lon % 360) + 360) % 360;
  const signIndex = Math.floor(longitude / 30) % 12;
  const sign = ZODIAC_GUIDANCE[signIndex];
  return {
    ...sign,
    title: sign.title,
    text: `${sign.text} ${PHASE_GUIDANCE[moon.phaseName] || ''}`,
    action: sign.action,
  };
}

function MoonVisual({ date, size = 34, highlighted = false }) {
  const moon = getMoonData(date);
  const fraction = moon.illumination;

  const ellipseX = moon.waxing
    ? 100 - 50 * fraction
    : 50 * fraction;

  const id = `moon-${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="shrink-0"
      style={{
        filter: highlighted
          ? 'drop-shadow(0 0 9px rgba(255, 176, 75, .85))'
          : 'drop-shadow(0 0 4px rgba(225, 235, 255, .3))',
      }}
    >
      <defs>
        <clipPath id={id}>
          <circle cx="50" cy="50" r="48" />
        </clipPath>

        <radialGradient id={`${id}-light`} cx="35%" cy="28%">
          <stop offset="0%" stopColor={highlighted ? "#fff4c2" : "#ffffff"} />
          <stop offset="55%" stopColor={highlighted ? "#ffc66f" : "#f1f3ff"} />
          <stop offset="100%" stopColor={highlighted ? "#e98a36" : "#cbd5ed"} />
        </radialGradient>

        <radialGradient id={`${id}-dark`} cx="35%" cy="30%">
          <stop offset="0%" stopColor="#34405e" />
          <stop offset="100%" stopColor="#111a30" />
        </radialGradient>
      </defs>

      <g clipPath={`url(#${id})`}>
        <circle cx="50" cy="50" r="48" fill={`url(#${id}-dark)`} />

        <ellipse
          cx={ellipseX}
          cy="50"
          rx="50"
          ry="50"
          fill={`url(#${id}-light)`}
          opacity={fraction < 0.015 ? 0 : 1}
        />

        <circle
          cx="32"
          cy="28"
          r="7"
          fill="#ffffff"
          opacity=".12"
        />

        <circle
          cx="67"
          cy="67"
          r="11"
          fill="#8c9bc8"
          opacity=".12"
        />
      </g>

      <circle
        cx="50"
        cy="50"
        r="48"
        fill="none"
        stroke={highlighted ? '#f5b45d' : '#e1e8f7'}
        strokeWidth={highlighted ? '2' : '1.2'}
        opacity=".65"
      />
    </svg>
  );
}

function formatDate(date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export default function CalendarScreen() {
  const [displayMonth, setDisplayMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(() => new Date());

  const today = new Date();

  const year = displayMonth.getFullYear();
  const month = displayMonth.getMonth();

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const offset = (firstDay.getDay() + 6) % 7;

    return [
      ...Array(offset).fill(null),
      ...Array.from({ length: daysInMonth }, (_, index) => {
        return new Date(year, month, index + 1);
      }),
    ];
  }, [year, month]);

  const selectedMoon = getMoonData(selectedDate);
  const selectedWaterDay = isWaterDay(selectedDate);
  const selectedBaptismDay = isBaptismDay(selectedDate);
  const dailyHint = selectedBaptismDay
    ? {
        title: 'сегодня набираем крещенскую воду 💧',
        text: '18 января — в крещенский сочельник, а 19 января — в праздник Крещения Господня в храмах совершается великое освящение воды.',
        action: null,
      }
    : selectedWaterDay
      ? {
          title: 'сегодня день чистой воды 💧',
          text: 'по народной традиции, в эти сутки вода очищается, как крещенская. Лучшее время, чтобы набрать её, — с 18:00 до полуночи 🌙',
          action: null,
        }
      : getAstroDailyHint(selectedDate, selectedMoon);

  const changeMonth = (step) => {
    setDisplayMonth(new Date(year, month + step, 1));
  };

  const isSameDay = (a, b) => {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  };

  const isToday = (date) => isSameDay(date, today);

  return (
    <div
      className="h-full w-full overflow-y-auto px-4 pt-28 pb-32 text-white"
      style={{
        fontFamily: 'Gilroy, sans-serif',
        scrollbarWidth: 'none',
      }}
    >
      <div className="mx-auto w-full max-w-[520px]">

        {/* Заголовок и переключение месяца */}
        <div className="mb-5 flex items-center justify-between">
          <button
            onClick={() => changeMonth(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-xl text-white/80 active:scale-95"
            aria-label="предыдущий месяц"
          >
            ‹
          </button>

          <div className="text-center">
            <div className="text-[22px] font-medium capitalize tracking-wide">
              {MONTHS[month]}
            </div>
            <div className="mt-0.5 text-[12px] text-white/50">
              {year}
            </div>
          </div>

          <button
            onClick={() => changeMonth(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-xl text-white/80 active:scale-95"
            aria-label="следующий месяц"
          >
            ›
          </button>
        </div>

        {/* Календарная панель */}
        <div
          className="rounded-[30px] border border-white/20 p-3 shadow-[0_0_35px_rgba(115,130,255,0.12)]"
          style={{
            background: 'rgba(20, 27, 49, 0.58)',
            backdropFilter: 'blur(22px)',
            WebkitBackdropFilter: 'blur(22px)',
          }}
        >
          {/* Дни недели */}
          <div className="mb-3 grid grid-cols-7">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 text-center text-[11px] uppercase tracking-wide text-white/45"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Сетка лун */}
          <div className="grid grid-cols-7 gap-y-2">
            {calendarDays.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} />;
              }

              const selected = isSameDay(date, selectedDate);
              const currentDay = isToday(date);
              const waterDay = isWaterDay(date);
              const baptismDay = isBaptismDay(date);
              const dayHint = getAstroDailyHint(date, getMoonData(date));
              const showAstroMarker = (!!getAstroDay(date) || year === 2027 || year === 2028) && !waterDay && !baptismDay;

              return (
                <button
                  key={date.toISOString()}
                  onClick={() => setSelectedDate(date)}
                  className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all active:scale-95"
                  style={{
                    background: selected
                      ? 'rgba(133, 119, 255, 0.23)'
                      : 'transparent',
                    border: selected
                      ? '1px solid rgba(183, 166, 255, 0.9)'
                      : '1px solid transparent',
                    boxShadow: selected
                      ? '0 0 15px rgba(137, 119, 255, 0.2)'
                      : 'none',
                  }}
                >
                  <MoonVisual
                    date={date}
                    size={30}
                    highlighted={selected || currentDay}
                  />

                  <span
                    className="text-[11px] leading-none"
                    style={{
                      color: selected
                        ? '#ffffff'
                        : waterDay
                          ? '#a8ddfb'
                          : currentDay
                            ? '#c6b5ff'
                            : 'rgba(255,255,255,.72)',
                      fontWeight: selected || currentDay || waterDay || baptismDay ? 600 : 400,
                    }}
                  >
                    {date.getDate()}
                  </span>

                  {waterDay || baptismDay ? (
                    <span
                      className="text-[9px] leading-none"
                      style={{
                        color: '#a8ddfb',
                        filter: 'drop-shadow(0 0 4px rgba(125, 205, 255, .75))',
                      }}
                      aria-label={baptismDay ? "день Крещения Господня" : "день чистой воды"}
                    >
                      💧
                    </span>
                  ) : showAstroMarker ? (
                    dayHint.relationship ? (
                      <span className="text-[10px] leading-none" style={{ color: dayHint.color, textShadow: `0 0 5px ${dayHint.color}88` }} aria-label="день отношений">♥</span>
                    ) : (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: dayHint.color, boxShadow: `0 0 5px ${dayHint.color}88` }}
                        aria-label={`тема дня: ${dayHint.category}`}
                      />
                    )
                  ) : currentDay ? (
                    <span className="h-1 w-1 rounded-full bg-violet-300" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Информация и подсказка выбранного дня */}
        <div
          className="mt-5 rounded-[26px] border border-white/20 p-5"
          style={{
            background: 'rgba(25, 32, 55, 0.62)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          <div className="mb-4 flex items-center gap-4">
            <MoonVisual
              date={selectedDate}
              size={62}
              highlighted
            />

            <div className="min-w-0">
              <div className="text-[18px] font-medium capitalize">
                {formatDate(selectedDate)}
              </div>

              <div className="mt-1 text-[13px] text-violet-200">
                {selectedMoon.phaseName}
              </div>

              <div className="mt-1 text-[11px] text-white/45">
                Освещённость: {Math.round(selectedMoon.illumination * 100)}%
              </div>
              {(!!getAstroDay(selectedDate) || selectedDate.getFullYear() === 2027 || selectedDate.getFullYear() === 2028) && !selectedWaterDay && !selectedBaptismDay && (
                <div className="mt-1 text-[11px]" style={{ color: dailyHint.color || '#c6b5ff' }}>
                  {dailyHint.name} · {dailyHint.category}
                </div>
              )}
            </div>
          </div>

          <div className="h-px bg-white/10" />

          <div className="mt-4 text-[14px] font-medium text-white/90" style={{ color: dailyHint.color }}>
            {dailyHint.title}
          </div>

          <p className="mt-2 text-[13px] leading-relaxed text-white/70">
            {dailyHint.text}
          </p>

          {dailyHint.action && (
            <div className="mt-4 rounded-2xl border border-violet-300/15 bg-violet-300/[0.07] p-3">
              <div className="text-[11px] uppercase tracking-wide text-violet-200/70">
                идея на день
              </div>

              <p className="mt-1 text-[13px] leading-relaxed text-white/80">
                {dailyHint.action}
              </p>
            </div>
          )}
        </div>

        {selectedMoon?.lunarDay && (
          <details
            key={selectedDate.toDateString()}
            className="mt-4 rounded-[26px] border border-white/20 p-5"
            style={{
              background: 'rgba(25, 32, 55, 0.62)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
            }}
          >
            <summary className="cursor-pointer text-[14px] font-medium text-violet-200">
              Астрологический фон дня
            </summary>
            <AstroBackground day={selectedMoon} />
          </details>
        )}

        {/* Возврат к сегодняшнему дню */}
        <button
          onClick={() => {
            const now = new Date();
            setDisplayMonth(new Date(now.getFullYear(), now.getMonth(), 1));
            setSelectedDate(now);
          }}
          className="mt-4 w-full rounded-full border border-white/15 bg-white/5 py-3 text-[13px] text-white/70 transition-colors active:bg-white/10"
        >
          вернуться к сегодня
        </button>
      </div>
    </div>
  );
}
