// The shelf: what the visitor’s country can order, and what to do when it can’t.
import { CONTACT, RANGE } from './data.js';
import { contactLink, inSentence, inWords, nearest, offersIn, reach } from './store.js';
import { buy, other, row } from './shelf.js';
import { onCountry, saved } from './site.js';

const $ = s => document.querySelector(s), cap = s => s[0].toUpperCase() + s.slice(1);
const list = $('#shelf-list'), offers = $('#offers');

/** "Ask us to bring raksi to Canada", once there is a number or an address to send it to. */
const ask = (what, where) => {
  const link = contactLink(CONTACT, `Hello LocalRaksi, I’d like to buy ${what} in ${where}. Can you help?`);
  return link ? `<p><a class="btn quiet" href="${link}">Ask us about ${what} in ${where}</a></p>` : '';
};

function shelf(code) {
  const { sure, maybe, no } = reach(RANGE, code), can = [...sure, ...maybe], where = inSentence(code);
  const title = $('#shelf-title');
  if (title) title.textContent = sure.length ? `${cap(inWords(sure.length))} raksi ${sure.length > 1 ? 'reach' : 'reaches'} ${where}` : maybe.length ? `Raksi might reach ${where}` : `No raksi lands in ${where} yet`;
  const pick = nearest(can, Number(saved.get('waters')));
  const rows = can.map(x => row(x, code, x.raksi.id === pick?.id ? pick.say : '')).join('');
  list.innerHTML = (rows ? `<ul>${rows}</ul>` : `<div class="empty"><p>We looked for a maker or a shop that sends raksi to ${where} and didn’t find one. Sending it to family or friends somewhere else? <button class="link" type="button" data-change>Choose their country</button> and we’ll show what reaches them.</p>
<p><a href="/delivery/">See what the law allows in ${where}</a></p>${ask('raksi', where)}</div>`)
    + (no.length ? `<div class="others"><h3>${rows ? 'Sold elsewhere' : 'Where raksi is sold today'}</h3><ul style="--n:${no.length}">${no.map(other).join('')}</ul></div>` : '');
}

function product(code) {
  const r = RANGE.find(x => x.id === offers.dataset.raksi), o = offersIn(r, code), where = inSentence(code);
  offers.innerHTML = o.length ? buy(r, o[0], code)
    : `<p><strong>We found nobody who sends this to ${where}.</strong> It’s sold in ${r.reaches.replace(/^(The|Most) /, m => m.toLowerCase())}.</p>
<p><a href="/raksi/">See what reaches ${where}</a></p>${ask(r.name, where)}`;
}

if (list) { onCountry(shelf); addEventListener('lr-waters', () => shelf(saved.get('country'))); }
if (offers) onCountry(product);
