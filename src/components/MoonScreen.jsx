import React from 'react';

// Add optional portraits in public/muun. The artwork also works without photos.
const services = [
  {
    id: 'tarot',
    title: 'Муун Таро',
    text: 'Задай вопрос и вытяни карту. Я расскажу, что она значит и на что сегодня стоит обратить внимание.',
    action: 'Вытянуть карту',
    href: 'https://tarot-muun.vercel.app/',
    art: 'from-[#423557] via-[#201d36] to-[#101526]',
  },
  {
    id: 'work',
    title: 'Поиск работы',
    text: 'Расскажи, что ты умеешь и как хочешь работать. Я помогу найти вакансии, проекты и подработки под твои навыки.',
    action: 'Найти работу',
    href: 'https://talent-hunter-woad.vercel.app/',
    art: 'from-[#204559] via-[#15293f] to-[#101526]',
  },
];

function ServiceCard({ service }) {
  const { id, title, text, action, href, art } = service;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" draggable={false}
      aria-label={title + ' — ' + action + ' (в новой вкладке)'}
      className="group flex flex-col overflow-hidden rounded-[26px] border border-white/20 bg-[#0a1020]/75 backdrop-blur-md transition-colors hover:border-white/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
      <div aria-hidden="true" className={'relative isolate h-32 overflow-hidden bg-gradient-to-br sm:h-56 ' + art}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-24 w-24 sm:h-32 sm:w-32 items-center justify-center rounded-full border border-dotted border-sky-100/70 shadow-[0_0_26px_#8dbbff44,inset_0_0_22px_#8dbbff33]">
            <svg className="h-14 w-14 text-[#f3dfb8]" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              {id === 'tarot' ? <>
                <rect x="16" y="7" width="32" height="50" rx="4" />
                <path d="M32 17Q34 31 43 32Q34 33 32 47Q30 33 21 32Q30 31 32 17Z" />
              </> : <>
                <circle cx="27" cy="27" r="17" />
                <path d="M39 39L55 55M18 32L25 25L30 29L37 21" />
              </>}
            </svg>
          </div>
        </div>
        <div className="absolute inset-0 bg-cover bg-[center_30%]" style={{ backgroundImage: 'url(/muun/' + id + '.webp)' }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1020] via-transparent to-transparent" />
      </div>
      <div className="flex flex-1 flex-col items-start px-6 pb-6 pt-2">
        <h2 className="text-[26px] leading-tight">{title}</h2>
        <p className="mb-5 mt-3 text-[16px] leading-relaxed text-white/90">{text}</p>
        <span className="mt-auto inline-flex min-h-[44px] items-center gap-3 rounded-full border border-white/30 bg-white/10 px-5 text-sm group-hover:bg-white/20">
          {action} <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 13L13 3M4 3H13V12"/></svg>
        </span>
      </div>
    </a>
  );
}

export default function MoonScreen() {
  return (
    <section aria-label="Муун" className="h-full w-full overflow-y-auto overscroll-contain px-4 pb-16 pt-24"
      style={{ fontFamily: 'Gilroy, Manrope, sans-serif', touchAction: 'pan-y' }}>
      <div className="mx-auto grid max-w-md gap-5 md:max-w-4xl md:grid-cols-2">
        {services.map(service => <ServiceCard key={service.id} service={service} />)}
      </div>
    </section>
  );
}
