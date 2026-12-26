// Days and hours in Saigon (UTC+7, no summer time). A day is always a text like "2026-12-24".
const HOUR = 3600000;
const DAY = 24 * HOUR;
export const ZONE = 7;

export const dayOf = ms => new Date(ms + ZONE * HOUR).toISOString().slice(0, 10);
export const today = () => dayOf(Date.now());
const ms = day => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day, n) => new Date(ms(day) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
export const weekday = day => new Date(ms(day)).getUTCDay();             // 0 = Sunday
export const monday = day => addDays(day, -((weekday(day) + 6) % 7));
export const addMonths = (month, n) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
export const isDay = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !Number.isNaN(ms(x));
export const showDay = (day, lang, how = { day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { ...how, timeZone: 'UTC' }).format(ms(day));
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
