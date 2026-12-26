// The story on the home page: the world behind the stream follows the scroll, and the still can be worked.
import { WATERS, clock, inSentence, inWords } from './store.js';
import { MAKERS } from './data.js';
import { onCountry, saved, setCountry, fillCountries } from './site.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)');
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/* ---------- scroll ---------- */
const story = $('#story'), pourLine = $('.stage>.pour'), plain = matchMedia(story.dataset.plain);
let flat = true; // whether the story is a plain page. settle() decides, and css/site.css has the .flat rules
const chapters = $$('.chapter').map(el => ({ el, world: $('.world', el), imgs: $$('img', el), tell: $('.tell', el), word: $('h2', el), said: $('.said', el), zooms: el.dataset.for !== 'still' }));
const last = chapters.length - 1, still = chapters.findIndex(c => !c.zooms);
const step = () => (story.offsetHeight - innerHeight) / chapters.length;

function draw() {
  if (flat) return;
  const box = story.getBoundingClientRect();
  if (box.top > innerHeight * 1.2 || box.bottom < -innerHeight * .2) return;
  const p = -box.top / step(); // 0 at the first chapter, 4 at the end
  story.style.setProperty('--enter', 1 - smooth(p / .2)); // the shade over the top edge of the first picture, until it fills the window
  chapters.forEach((c, i) => {
    const leave = i < last ? smooth((p - i - .82) / .14) : 0;
    const hang = i ? smooth((p - i - .02) / .22) : smooth((p + .16) / .24);
    c.world.style.opacity = i ? smooth((p - i + .1) / .3) : smooth((p + .75) / .45);
    if (c.zooms) for (const img of c.imgs) img.style.transform = `scale(${1 + .05 * Math.max(0, p - i + .2)})`;
    c.tell.style.opacity = hang > 0 ? 1 - leave : 0;
    c.tell.style.pointerEvents = hang > .9 && leave < .5 ? 'auto' : 'none';
    const line = smooth(hang / .5), drop = smooth((hang - .4) / .6); // the line runs across to the stream, then the word hangs down from it
    c.word.style.clipPath = `inset(${25 - 45 * drop}% ${100 - 100 * line}% ${71 - 71 * drop}% 0)`;
    c.said.style.opacity = i ? smooth((p - i - .16) / .14) : smooth((p - .02) / .12);
  });
  pourLine.style.opacity = 1 - smooth((p - still + .05) / .2) * (1 - smooth((p - still - .84) / .14));
}
let queued = false;
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
/** The scenes hold still only where every chapter’s words fit in the window. Enlarged text can need more room than any size we chose. */
function settle() {
  story.classList.remove('flat');
  flat = plain.matches || chapters.some(({ tell, said }) => tell.scrollHeight > tell.clientHeight + 1 || tell.offsetTop + said.offsetTop + said.offsetHeight > innerHeight - 16);
  story.classList.toggle('flat', flat);
  if (flat) for (const el of [pourLine, ...chapters.flatMap(c => [c.world, ...c.imgs, c.tell, c.word, c.said])]) el.removeAttribute('style');
  draw();
}
/** Where somebody is in the story: 2.5 is the middle of the third chapter. Null when they are looking at something else. */
function place() {
  const box = story.getBoundingClientRect(), middle = innerHeight / 2;
  if (box.top > middle || box.bottom < middle) return null;
  return flat ? chapters.findIndex(c => c.el.getBoundingClientRect().bottom > middle) + .5 : Math.min(last + .9, Math.max(0, -box.top / step()));
}
let width = innerWidth, seen = null;
addEventListener('scroll', () => { if (innerWidth === width) seen = place(); queue(); }, { passive: true });
addEventListener('resize', () => {
  if (touch.matches && innerWidth === width) return queue(); // only the address bar came or went, so the story stays as it is under the thumb
  width = innerWidth; settle();
  // Every scene has a new height now. Whoever turned their phone stays in the same chapter.
  if (seen !== null) scrollTo({ top: scrollY + (flat ? chapters[Math.floor(seen)].el.getBoundingClientRect().top : story.getBoundingClientRect().top + step() * seen), behavior: 'instant' });
});
calm.addEventListener('change', settle);
settle(); document.fonts.ready.then(settle);
// Somebody moving through the page with the keyboard gets the chapter that holds the button they reached.
story.addEventListener('focusin', e => {
  const i = chapters.findIndex(c => c.el.contains(e.target));
  if (flat || i < 0) return;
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
  chapters[still].el.classList.add('counting'); // on a phone the count takes the place of the explanation, so the marks can be seen
  splash.classList.remove('go'); void splash.offsetWidth; if (!calm.matches) splash.classList.add('go');
  count.textContent = w.say;
  stop.hidden = false;
  pour.textContent = n === WATERS.length ? 'Start again' : 'Change the water';
});
stop.addEventListener('click', () => {
  saved.set('waters', n);
  dispatchEvent(new Event('lr-waters')); // the shelf redraws at once, so the note can be looked for on the next line
  const it = `${inWords(n)[0].toUpperCase() + inWords(n).slice(1)} ${n === 1 ? 'water' : 'waters'} it is.`, note = $('#shelf .note'), off = note?.dataset.off;
  count.textContent = !note ? it : off ? `${it} The nearest bottle on the shelf below is ${off}, and it’s marked.` : `${it} A bottle about that strong is marked on the shelf below.`;
  pour.focus({ preventScroll: true }); stop.hidden = true;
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
// The list never asks for an age by itself: arrow keys run through it. The button does that.
const name = () => { if (landPick.value) $('[data-country]', land).textContent = inSentence(landPick.value); };
landPick.addEventListener('change', () => { if (landPick.value && !setCountry(landPick.value, false)) name(); });
addEventListener('pageshow', name); // after the Back button
const toShelf = () => { $('#shelf').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); $('#shelf-title').focus({ preventScroll: true }); };
land.addEventListener('submit', e => {
  e.preventDefault();
  if (!landPick.value) landPick.focus(); else if (setCountry(landPick.value, true, toShelf)) toShelf();
});
