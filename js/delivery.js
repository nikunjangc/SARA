// Delivery page: the rules for one country, and which raksi reaches it.
import { CONTACT, RANGE } from './data.js';
import { RULES } from './rules.js';
import { sources } from './shelf.js';
import { contactLink, inSentence, inWords, reach } from './store.js';
import { fillCountries, onCountry, setCountry } from './site.js';

const pick = document.querySelector('#rule-country'), answer = document.querySelector('#answer');
const names = list => list.map(({ raksi }) => `<a href="/raksi/${raksi.id}/">${raksi.name}</a>`).join(', ');

function show(code) {
  fillCountries(pick, code);
  const rule = RULES.find(r => r.code === code), { sure, maybe } = reach(RANGE, code), where = inSentence(code);
  const ask = contactLink(CONTACT, `Hello LocalRaksi, I’d like to buy raksi in ${where}. Can you help?`);
  answer.innerHTML = `<h2>${sure.length ? `Yes, ${inWords(sure.length)} raksi ${sure.length > 1 ? 'reach' : 'reaches'} ${where}` : maybe.length ? `Perhaps. One shop lists ${where}` : `Nobody we found sends raksi to ${where}`}</h2>
${sure.length ? `<p>From a shop that delivers there: ${names(sure)}.</p>` : ''}
${maybe.length ? `<p>Ask the shop before you pay: ${names(maybe)}.</p>` : ''}
<dl>${rule ? `<div><dt>Age for spirits</dt><dd>${rule.ageText}</dd></div><div><dt>Delivery from a shop there</dt><dd>${rule.home}</dd></div><div><dt>Ordered from abroad</dt><dd>${rule.abroad}</dd></div>`
    : `<div><dt>The rules</dt><dd>We haven’t checked the rules for ${where} yet. Ask its customs office before you order from abroad, and buy only from a licensed seller.</dd></div>`}</dl>
${rule ? `<p class="fine">Read it at the source: ${sources(rule.sources)}.</p>` : ''}
${ask && !sure.length ? `<p><a class="btn quiet" href="${ask}">Ask us about raksi in ${where}</a></p>` : ''}`;
}
onCountry(show);
// Somebody may be asking for a friend, so a country with a higher age or a ban still gets its answer here.
pick.addEventListener('change', () => { if (pick.value && !setCountry(pick.value, false)) show(pick.value); });
if (matchMedia('(max-width:900px)').matches) document.querySelector('#all-rules').open = false; // ten screens long on a phone
