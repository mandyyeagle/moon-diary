
import React, { useMemo, useState } from 'react';
import { MoonPhase } from 'astronomy-engine';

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
      : getDailyHint(selectedMoon);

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
            </div>
          </div>

          <div className="h-px bg-white/10" />

          <div className="mt-4 text-[14px] font-medium text-white/90">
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
