// On every page: the age and country gate, and anything that shows the visitor’s country.
import { COUNTRIES, CODES } from './data.js';
import { allowed, countryName, guessCountry, inSentence } from './store.js';

const root = document.documentElement, $ = (s, e = document) => e.querySelector(s);
const memory = {};
export const saved = {
  get: k => { try { return localStorage.getItem('lr-' + k) ?? memory[k] ?? null; } catch { return memory[k] ?? null; } },
  set: (k, v) => { memory[k] = v; try { localStorage.setItem('lr-' + k, v); } catch { /* private window: kept for this page only */ } },
};

const sorted = CODES.map(c => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1], 'en'));
export function fillCountries(select, value) {
  if (!select.options.length) select.innerHTML = '<option value="">Choose a country</option>' + sorted.map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
  select.options[0].hidden = select.options[0].disabled = Boolean(value); // “Choose a country” is no answer once there is one
  select.value = value ?? '';
}

export const country = () => saved.get('country');
const confirmed = () => ({ age: saved.get('age'), legal: saved.get('legal') });
const listeners = new Set();
let shown = null; // the country this page was last drawn for
/** Runs now if the visitor is already in, and again each time the country changes. */
export function onCountry(fn) { listeners.add(fn); if (root.classList.contains('in')) fn(country()); }
function show(code) {
  shown = code;
  for (const el of document.querySelectorAll('[data-country]')) el.textContent = el.dataset.country === 'the' ? inSentence(code) : countryName(code);
  listeners.forEach(fn => fn(code));
}

const form = $('#gate-form'), pick = $('#gate-country'), yes = $('#gate-yes'), no = $('#gate-no'), title = $('#gate-title'), say = $('#gate-say'), label = $('#gate-label'), site = $('#site');
const words = { title: title.textContent, say: say.textContent, label: label.textContent, yes: yes.textContent };
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; }; // screen readers read out each change here
let from = null; // where somebody was when they asked for another country. Null for a visitor who isn’t in yet.

function ask() {
  const code = pick.value, rule = COUNTRIES[code];
  put(title, from ? 'Where should it land?' : words.title);
  put(say, from ? 'The age for alcohol changes from country to country, so we ask again when it’s higher.' : words.say);
  label.textContent = from ? 'Country' : words.label;
  pick.hidden = label.hidden = no.hidden = yes.hidden = yes.disabled = false; // the page is built with it off, until there is a list to choose from
  no.textContent = from ? `Back to ${inSentence(from.code)}` : 'I’m not'; no.onclick = from ? () => enter(from.code, { back: true }) : tooYoung;
  yes.textContent = from && allowed(confirmed(), code, rule) ? `Find raksi for ${inSentence(code)}` : rule?.age ? `I’m ${rule.age} or older` : code ? `I’m old enough to buy alcohol ${from ? 'there' : 'here'}` : words.yes;
  if (rule?.closed) {
    put(title, `We’re closed in ${inSentence(code)}`);
    put(say, 'Selling alcohol is banned or tightly limited there, so there is nothing we can show you. If you picked the wrong country, change it below.');
    yes.hidden = true; no.hidden = !from;
  }
}
function tooYoung() {
  const age = COUNTRIES[pick.value]?.age;
  put(title, age ? `Come back when you’re ${age}` : 'Come back when you’re old enough');
  put(say, 'You can close this page now.');
  pick.hidden = label.hidden = yes.hidden = true;
  no.textContent = 'I pressed the wrong button'; no.onclick = ask;
}
/** `at` is the button somebody pressed, and `then` is what they were on their way to when we had to ask. */
function openGate(code, { move = true, at = document.activeElement, then } = {}) {
  from = move && root.classList.contains('in') ? { code: country(), y: scrollY, at, then } : null; // on loading a page nobody is in yet, whatever an old visit saved
  root.classList.remove('in', 'first'); site.inert = true;
  fillCountries(pick, code); ask();
  if (move) { scrollTo(0, 0); title.focus(); }
}
function enter(code, { first, back } = {}) {
  root.classList.add('in'); if (first) root.classList.add('first');
  site.inert = false;
  if (!back || code !== shown) show(code); // backing out draws nothing again: the page and the button pressed stay as they were
  if (from) { // back to the same place on the page, with the keyboard where it was
    const { y, at, then } = from; from = null;
    scrollTo({ top: y, behavior: 'instant' });
    if (then && !back) return then();
    if (at?.isConnected && at !== document.body) return at.focus({ preventScroll: true });
    const shelf = $('.shelf'); // the button was in the shelf, and the shelf has been drawn again
    if (shelf && at !== document.body) { shelf.scrollIntoView({ behavior: 'instant' }); $('h2', shelf).focus({ preventScroll: true }); } else site.focus({ preventScroll: true });
  } else if (first) {
    site.focus({ preventScroll: true }); // so the keyboard starts at the top of the page, not in a gate that has gone
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView(); // the part a link asked for
  }
}

/**
 * Changes country from anywhere on the site. If the new country has a higher age it asks again, unless `gate` is off,
 * and runs `then` once the answer is in.
 */
export function setCountry(code, gate = true, then) {
  if (!code) return false;
  if (!allowed(confirmed(), code, COUNTRIES[code])) { if (gate) openGate(code, { then }); return false; }
  saved.set('country', code); show(code); return true;
}

pick.addEventListener('change', ask);
form.addEventListener('submit', e => {
  e.preventDefault();
  if (!pick.value) { put(say, 'Choose a country first, so we know the right age.'); pick.focus(); return; }
  const rule = COUNTRIES[pick.value];
  if (rule?.closed) return;
  saved.set('country', pick.value);
  if (rule?.age) saved.set('age', Math.max(rule.age, Number(saved.get('age')) || 0)); else saved.set('legal', pick.value);
  enter(pick.value, { first: !from });
});
addEventListener('keydown', e => { if (e.key === 'Escape' && from) enter(from.code, { back: true }); });
document.addEventListener('click', e => { const at = e.target.closest('[data-change]'); if (at) openGate(country(), { at }); });

/** The country may have changed on another page or in another tab since this page was drawn. */
function sync() {
  const code = country();
  if (!allowed(confirmed(), code, COUNTRIES[code])) return;
  if (from) { from.code = code; ask(); } // the question is open, so its way back leads to the new country
  else if (root.classList.contains('in') && code !== shown) show(code);
}
// The Back button brings a page back as it was left, or loads it again. Then the browser puts the lists and boxes back and
// tells nobody, so each script that reads one looks at it again on `pageshow`.
addEventListener('pageshow', e => { if (e.persisted) sync(); else if (!root.classList.contains('in') && !pick.hidden) ask(); });
addEventListener('storage', sync);

const menu = $('#menu');
$('#menu-open').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', e => { if (e.target.closest('a,#menu-close')) menu.close(); });

const here = country();
if (allowed(confirmed(), here, COUNTRIES[here])) enter(here);
else {
  openGate(here, { move: false });
  if (!here) import('./zones.js').then(({ ZONES }) => {
    const code = guessCountry(ZONES, Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language);
    if (!pick.value && CODES.includes(code)) { pick.value = code; if (!pick.hidden) ask(); } // hidden once somebody has said they’re too young
  }).catch(() => {});
}
