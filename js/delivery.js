// Delivery page: the rules for one country, and which raksi reaches it.
import { CONTACT, COUNTRIES, RANGE } from './data.js';
import { RULES } from './rules.js';
import { elsewhere, sources } from './shelf.js';
import { contactLink, inSentence, inWords, reach } from './store.js';
import { country, fillCountries, onCountry, setCountry } from './site.js';

const pick = document.querySelector('#rule-country'), title = document.querySelector('#answer-title'), answer = document.querySelector('#answer');
const cap = s => s[0].toUpperCase() + s.slice(1), join = (names, word) => names.join(', ').replace(/, ([^,]+)$/, ` ${word} $1`);

/** Each raksi with the shops that send it there, and where they don’t. Raksi with the same shops and limits share a line. */
function lines(found) {
  const by = {};
  for (const { raksi, offers } of found) {
    const how = `, from ${join(offers.filter(o => o.sure === offers[0].sure).map(o => o.seller), 'or')}. ${offers[0].limit ?? ''}`;
    (by[how] ??= []).push(`<a href="/raksi/${raksi.id}/">${raksi.name}</a>`);
  }
  return `<ul>${Object.entries(by).map(([how, names]) => `<li>${join(names, 'and')}${how}</li>`).join('')}</ul>`;
}

function headline(code, where, { sure, maybe }) {
  if (COUNTRIES[code]?.closed) return `No, not to ${where}`;
  if (sure.length) return `${sure.every(x => x.offers[0].limit) ? 'Yes, with limits' : 'Yes'}. ${cap(inWords(sure.length))} bottled raksi can be ordered in ${where}`;
  return maybe.length ? `Perhaps. ${maybe[0].offers[0].seller} says it delivers to ${where}` : `We haven’t found a shop that can send raksi to ${where}`;
}

let drawn; // the country the answer is about
function show(code) {
  drawn = code; fillCountries(pick, code);
  const rule = RULES.find(r => r.code === code), found = reach(RANGE, code), { sure, maybe } = found, where = inSentence(code);
  const closed = COUNTRIES[code]?.closed, ask = !closed && !sure.length && contactLink(CONTACT, `Hello LocalRaksi, I’d like to buy raksi in ${where}. Can you help?`);
  title.textContent = headline(code, where, found);
  answer.innerHTML = `${sure.length ? lines(sure) : ''}
${maybe.length ? `${sure.length ? `<p>${cap(inWords(maybe.length))} more might reach ${where}:</p>` : ''}${lines(maybe)}<p>Enter your address there to check, and to see the cost before you pay.</p>` : ''}
${rule || closed || sure.length || maybe.length ? '' : `<p>${elsewhere(RANGE)}</p>`}
<dl>${rule ? `<div><dt>Age for spirits</dt><dd>${rule.ageText}</dd></div><div><dt>Delivery from a shop there</dt><dd>${rule.home}</dd></div><div><dt>Ordered from abroad</dt><dd>${rule.abroad}</dd></div>`
    : `<div><dt>The rules</dt><dd>${closed ? `Selling alcohol is banned or tightly limited in ${where}. Please don’t order raksi there, or send it to anyone there.` : `We haven’t checked the rules for ${where} yet. Ask its customs office before you order from abroad, and buy only from a licensed seller.`}</dd></div>`}</dl>
${rule ? `<p class="fine">Read it at the source: ${sources(rule.sources)}.</p>` : ''}
${ask ? `<p><a class="btn quiet" href="${ask}">Ask us about raksi in ${where}</a></p>` : ''}`;
}
onCountry(show);
addEventListener('pageshow', () => { if (pick.value && pick.value !== drawn) show(pick.value); }); // after the Back button
// Somebody may be asking for a friend, so a country with a higher age or a ban still gets its answer here.
pick.addEventListener('change', () => { if (pick.value && !setCountry(pick.value, false)) show(pick.value); });
// The raksi’s own page has to be about that country too, so its higher age is asked before the link opens.
answer.addEventListener('click', e => {
  const link = e.target.closest('a');
  if (link?.origin !== location.origin || pick.value === country() || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const go = () => location.assign(link.href);
  if (setCountry(pick.value, true, go)) go();
});
// All the rules are ten screens long on a phone, so they start folded there. A wide window has no button to open them.
const all = document.querySelector('#all-rules'), narrow = matchMedia('(max-width:900px)');
all.open = !narrow.matches;
narrow.addEventListener('change', () => { if (!narrow.matches) all.open = true; }); // turning a tablet back doesn’t fold them under a reader
