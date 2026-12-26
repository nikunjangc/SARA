// On every page: the age and country gate, and anything that shows the visitor’s country.
import { COUNTRIES, CODES } from './data.js';
import { allowed, countryName, guessCountry, inSentence } from './store.js';

const root = document.documentElement, $ = s => document.querySelector(s);
const memory = {};
export const saved = {
  get: k => { try { return localStorage.getItem('lr-' + k) ?? memory[k] ?? null; } catch { return memory[k] ?? null; } },
  set: (k, v) => { memory[k] = v; try { localStorage.setItem('lr-' + k, v); } catch { /* private window: kept for this page only */ } },
};

const sorted = CODES.map(c => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1], 'en'));
export function fillCountries(select, value) {
  if (!select.options.length) select.innerHTML = '<option value="">Choose a country</option>' + sorted.map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
  select.value = value ?? '';
}

export const country = () => saved.get('country');
const confirmed = () => ({ age: saved.get('age'), legal: saved.get('legal') });
const listeners = new Set();
/** Runs now if the visitor is already in, and again each time the country changes. */
export function onCountry(fn) { listeners.add(fn); if (root.classList.contains('in')) fn(country()); }
function show(code) {
  for (const el of document.querySelectorAll('[data-country]')) el.textContent = el.dataset.country === 'the' ? inSentence(code) : countryName(code);
  listeners.forEach(fn => fn(code));
}

const form = $('#gate-form'), pick = $('#gate-country'), yes = $('#gate-yes'), no = $('#gate-no'), title = $('#gate-title'), say = $('#gate-say'), site = $('#site');
const words = { title: title.textContent, say: say.textContent };

function ask() {
  const rule = COUNTRIES[pick.value];
  title.textContent = words.title; say.textContent = words.say;
  pick.hidden = false; form.querySelector('label').hidden = false; no.hidden = false; yes.hidden = false;
  no.textContent = "I’m not"; no.onclick = tooYoung;
  yes.textContent = rule?.age ? `I’m ${rule.age} or older` : "I’m old enough to buy alcohol here";
  if (rule?.closed) {
    title.textContent = `We’re closed in ${inSentence(pick.value)}`;
    say.textContent = 'Selling alcohol is banned or tightly limited there, so there is nothing we can show you. If you picked the wrong country, change it below.';
    yes.hidden = no.hidden = true;
  }
}
function tooYoung() {
  const age = COUNTRIES[pick.value]?.age;
  title.textContent = age ? `Come back when you’re ${age}` : "Come back when you’re old enough";
  say.textContent = 'You can close this page now.';
  pick.hidden = form.querySelector('label').hidden = yes.hidden = true;
  no.textContent = 'I pressed the wrong button'; no.onclick = ask;
}
function openGate(code, move = true) {
  root.classList.remove('in', 'first'); site.inert = true;
  fillCountries(pick, code); ask();
  if (move) { scrollTo(0, 0); title.focus(); }
}
function enter(code, first) {
  root.classList.add('in'); if (first) root.classList.add('first');
  site.inert = false; show(code);
  if (first) site.focus({ preventScroll: true }); // so the keyboard starts at the top of the page, not in a gate that has gone
}

/** Changes country from anywhere on the site. Asks again if the new country has a higher age, unless `gate` is off. */
export function setCountry(code, gate = true) {
  if (!code) return false;
  if (!allowed(confirmed(), code, COUNTRIES[code])) { if (gate) openGate(code); return false; }
  saved.set('country', code); show(code); return true;
}

pick.addEventListener('change', ask);
form.addEventListener('submit', e => {
  e.preventDefault();
  if (!pick.value) { say.textContent = 'Choose your country first, so we know the right age.'; pick.focus(); return; }
  const rule = COUNTRIES[pick.value];
  if (rule?.closed) return;
  saved.set('country', pick.value);
  if (rule?.age) saved.set('age', Math.max(rule.age, Number(saved.get('age')) || 0)); else saved.set('legal', pick.value);
  enter(pick.value, true);
});
document.addEventListener('click', e => { if (e.target.closest('[data-change]')) openGate(country()); });

const menu = $('#menu');
$('#menu-open').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', e => { if (e.target.closest('a,#menu-close')) menu.close(); });

const here = country();
if (allowed(confirmed(), here, COUNTRIES[here])) enter(here, false);
else {
  openGate(here, false);
  if (!here) import('./zones.js').then(({ ZONES }) => {
    const code = guessCountry(ZONES, Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language);
    if (!pick.value && CODES.includes(code)) { pick.value = code; ask(); }
  }).catch(() => {});
}
