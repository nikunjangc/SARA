// The shelf: what the visitor’s country can order, and what to do when it can’t.
import { CONTACT, RANGE, RULED } from './data.js';
import { contactLink, inSentence, inWords, nearest, offersIn, reach } from './store.js';
import { buy, key, others, row } from './shelf.js';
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
  if (title) title.textContent = sure.length ? `${cap(inWords(sure.length))} bottled raksi you can order in ${where}` : maybe.length ? `${cap(inWords(maybe.length))} bottled raksi that might reach ${where}` : `Nobody we found sends raksi to ${where}`;
  const pick = nearest(can, Number(saved.get('waters')));
  const rows = can.map(x => row(x, code, pick)).join('');
  // The page of all raksi has no title here, and explains the marks at the top.
  list.innerHTML = (rows ? `${title ? key : ''}<ul>${rows}</ul>` : `<div class="empty"><p>None of the makers and shops we found delivers to ${where}. Sending it to family or friends somewhere else? <button class="link" type="button" data-change>Choose their country</button> and we’ll show what reaches them.</p>
<p>${RULED.includes(code) ? `<a href="/delivery/">See what the law allows in ${where}</a>` : `We haven’t checked the law in ${where} yet.`}</p>${ask('raksi', where)}</div>`)
    + (no.length ? others(no.map(x => x.raksi), rows ? 'Sold elsewhere' : 'Where raksi is sold today') : '');
}

function product(code) {
  const r = RANGE.find(x => x.id === offers.dataset.raksi), o = offersIn(r, code), where = inSentence(code);
  const some = RANGE.some(x => offersIn(x, code).length);
  offers.innerHTML = o.length ? buy(r, o[0], code)
    : `<p><strong>We found nobody who sends this to ${where}.</strong> It’s sold in ${r.reaches.replace(/^(The|Most) /, m => m.toLowerCase())}.</p>
<p><a href="/raksi/">${some ? `See what reaches ${where}` : 'See all the raksi we found'}</a></p>${ask(r.name, where)}`;
}

if (list) { onCountry(shelf); addEventListener('lr-waters', () => shelf(saved.get('country'))); }
if (offers) onCountry(product);
