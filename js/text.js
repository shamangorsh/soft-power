// Finds the right words. All texts are in text-en.js and text-ru.js: one file for each language.
import en from './text-en.js';
import ru from './text-ru.js';
const WORDS = { en, ru };
let lang = 'en';
export const setLang = x => { lang = WORDS[x] ? x : 'en'; };
export const language = () => lang;
export function t(key, ...values) {
  const word = WORDS[lang][key] ?? en[key];
  if (word === undefined) { console.warn('No text for', key); return key; }
  return typeof word === 'function' ? word(...values) : word;
}
export const num = (n, digits = 2) => (n === null || n === undefined ? '–' : new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: digits }).format(n));
export const exName = (id, own) => own?.name ?? WORDS[lang].exercises[id]?.[0] ?? en.exercises[id]?.[0] ?? id;
export const exTips = (id, own) => own?.tips ?? WORDS[lang].exercises[id]?.slice(1) ?? [];
