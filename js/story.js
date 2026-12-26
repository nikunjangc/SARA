// The story on the home page: the world behind the stream follows the scroll, and the still can be worked.
import { WATERS, clock, inWords } from './store.js';
import { MAKERS } from './data.js';
import { onCountry, saved, setCountry, fillCountries } from './site.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/* ---------- scroll ---------- */
const flat = matchMedia('(max-height:520px),(prefers-reduced-motion:reduce)'); // the story is a plain page here, see css/site.css
const story = $('#story'), pourLine = $('.stage>.pour');
const chapters = $$('.chapter').map(el => ({ el, world: $('.world', el), imgs: $$('img', el), tell: $('.tell', el), word: $('h2', el), said: $('.said', el), zooms: el.dataset.for !== 'still' }));
const last = chapters.length - 1, still = chapters.findIndex(c => !c.zooms);
const step = () => (story.offsetHeight - innerHeight) / chapters.length;

function draw() {
  if (flat.matches) return;
  const box = story.getBoundingClientRect();
  if (box.top > innerHeight * 1.2 || box.bottom < -innerHeight * .2) return;
  const p = -box.top / step(); // 0 at the first chapter, 4 at the end
  chapters.forEach((c, i) => {
    const leave = i < last ? smooth((p - i - .82) / .14) : 0;
    const hang = i ? smooth((p - i - .02) / .22) : smooth((p + .16) / .24);
    c.world.style.opacity = i ? smooth((p - i + .1) / .3) : smooth((p + .42) / .4);
    if (c.zooms) for (const img of c.imgs) img.style.transform = `scale(${1 + .05 * Math.max(0, p - i + .2)})`;
    c.tell.style.opacity = hang > 0 ? 1 - leave : 0;
    c.tell.style.pointerEvents = hang > .9 && leave < .5 ? 'auto' : 'none';
    c.word.style.clipPath = `inset(-20% 0 ${100 - 100 * hang}% 0)`;
    c.said.style.opacity = i ? smooth((p - i - .16) / .14) : smooth((p - .02) / .12);
  });
  pourLine.style.opacity = 1 - smooth((p - still + .05) / .2) * (1 - smooth((p - still - .84) / .14));
}
let queued = false;
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); draw();
flat.addEventListener('change', () => {
  for (const c of chapters) for (const el of [c.world, ...c.imgs, c.tell, c.word, c.said]) el.removeAttribute('style');
  pourLine.removeAttribute('style'); draw();
});
// Somebody moving through the page with the keyboard gets the chapter that holds the button they reached.
story.addEventListener('focusin', e => {
  const i = chapters.findIndex(c => c.el.contains(e.target));
  if (flat.matches || i < 0) return;
  const top = scrollY + story.getBoundingClientRect().top, p = (scrollY - top) / step() - i;
  if (p < .3 || p > .8) scrollTo(0, top + step() * (i + .5));
});

/* ---------- the still ---------- */
const pour = $('#pour'), stop = $('#stop'), count = $('#count'), ash = $('#ash g'), splash = $('#splash');
let n = 0;
function mark(i) { // one hand-drawn line of ash on the pot
  const x = 406 + i * 25 + [0, 3, -2, 2, -3, 1, 3, -1, 2][i], y = 688 + Math.abs(i - 4) * -3 + [0, 4, -3, 2, 5, -2, 1, 3, -1][i];
  ash.insertAdjacentHTML('beforeend', `<path pathLength="1" d="M${x} ${y}q${[3, -2, 4, 2, -3, 3, -4, 2, -2][i]} 30 ${[-2, 2, 0, -3, 1, 2, -1, 3, 0][i]} ${58 + [0, 6, -4, 3, 7, -2, 4, 0, 5][i]}"/>`);
}
pour.addEventListener('click', () => {
  if (n === WATERS.length) { n = 0; ash.innerHTML = ''; }
  const w = WATERS[n]; mark(n); n++;
  splash.classList.remove('go'); void splash.offsetWidth; if (!calm.matches) splash.classList.add('go');
  count.textContent = w.say;
  stop.hidden = false;
  pour.textContent = n === WATERS.length ? 'Start again' : 'Change the water';
});
stop.addEventListener('click', () => {
  saved.set('waters', n);
  dispatchEvent(new Event('lr-waters')); // the shelf redraws at once, so the note can be looked for on the next line
  const it = `${inWords(n)[0].toUpperCase() + inWords(n).slice(1)} ${n === 1 ? 'water' : 'waters'} it is.`;
  count.textContent = $('#shelf .note') ? `${it} The raksi closest to that is marked on the shelf below.` : it;
  stop.hidden = true;
});

/* ---------- time ---------- */
const NEPAL = 'Asia/Kathmandu', clocks = $('#clocks'), landTime = $('#land-time');
function tell() {
  const now = new Date();
  clocks.innerHTML = MAKERS.map(m => `<div><dt>${m.place}</dt><dd>${clock(now, m.zone)}</dd></div>`).join('');
  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone, hills = clock(now, NEPAL), here = clock(now, mine);
  landTime.textContent = hills === here ? `It’s ${here}, in the hills and where you are.` : `It’s ${here} where you are, and ${hills} in the hills of Nepal.`;
}
tell(); setInterval(tell, 20000);

/* ---------- where should it land? ---------- */
const land = $('#land-form'), landPick = $('#land-country');
onCountry(code => { fillCountries(landPick, code); });
landPick.addEventListener('change', () => setCountry(landPick.value));
land.addEventListener('submit', e => {
  e.preventDefault();
  if (setCountry(landPick.value)) { $('#shelf').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); $('#shelf-title').focus({ preventScroll: true }); }
});
