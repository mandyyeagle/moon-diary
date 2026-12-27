import calendar from './astroCalendar.json';
export function getAstroDay(date) { const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; return calendar[key]; }
