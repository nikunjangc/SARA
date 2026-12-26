// The HTML for raksi on the shelf. The build and the browser both use it, so there is one version of a row.
import { money, month, watersFor, inWords, inSentence } from './store.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Links named by the site they lead to: "gov.uk, royalmail.com, gov.uk (2)". */
export const sources = urls => {
  const n = {};
  return urls.map(u => {
    const host = new URL(u).hostname.replace(/^www\./, '');
    n[host] = (n[host] ?? 0) + 1;
    return `<a href="${esc(u)}" rel="noopener">${esc(host)}${n[host] > 1 ? ` (${n[host]})` : ''}</a>`;
  }).join(', ');
};

/** Ash lines: one for each water, the way they are drawn on the pot. */
export const ash = n => `<svg class="marks" viewBox="0 0 ${n * 11 + 3} 30" width="${n * 11 + 3}" height="30" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<path d="M${5 + i * 11 + (i * 7 % 3) - 1} ${3 + (i * 5 % 4)}L${4 + i * 11 + (i * 3 % 4) - 1} ${27 - (i * 3 % 3)}"/>`).join('')}</svg>`;

export const strength = r => r.abv
  ? `<p class="strength">${ash(watersFor(r.abv))}<span>${r.abv}%, about as strong as ${inWords(watersFor(r.abv))}-water raksi</span></p>`
  : `<p class="strength"><span>The maker doesn’t print the strength on its page</span></p>`;

/** What “three-water raksi” means. Many people reach a bottle without reading the story. */
export const waters = 'Raksi made at home is named for how often the cold water on the still was changed. Fewer waters make it stronger.';
export const key = `<p class="key">${waters} The marks show which one each bottle comes closest to. The bowls are our own pictures, not the bottles.</p>`;

/** A `limit` is where a shop doesn’t deliver, or what we couldn’t find out. A `note` is anything else a buyer needs. */
export const buy = (r, o, country) => `<a class="btn" href="${esc(o.url)}" rel="noopener">${o.sure ? 'Buy from' : 'Check delivery at'} ${esc(o.seller)}, ${money(o.price, o.currency, country)}</a>
<p class="fine">${o.sure ? '' : `${esc(o.seller)} lists ${esc(inSentence(country))} among the places it delivers to. Enter your address there to check, and to see the cost before you pay. Duty and tax can come on top, so <a href="/delivery/">read the rules</a> first. `}${esc([o.limit, o.note, ''].filter(x => x != null).join(' '))}Price seen in ${month(o.seen)}. The shop sets the final one.</p>`;

export const bowl = (r, lazy = true) => `<img src="/img/bowls/${r.bowl}.webp" srcset="/img/bowls/${r.bowl}-s.webp 560w, /img/bowls/${r.bowl}.webp 1000w" sizes="(max-width:760px) 92vw, 42vw" width="1000" height="1000" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">`;

const small = r => `<img src="/img/bowls/${r.bowl}-s.webp" width="560" height="560" alt="" loading="lazy" decoding="async">`;

/**
 * One raksi on the shelf. `pick` marks the one nearest to what somebody chose at the still.
 * Without a country it is the copy inside the page. js/shop.js draws that again at once, so it doesn’t ask for a picture.
 */
export const row = ({ raksi: r, offers }, country, pick) => `<li class="raksi" id="r-${r.id}">
<div class="bowl" style="view-transition-name:bowl-${r.id}">${country ? bowl(r) : ''}</div>
<div class="said">
${pick?.id === r.id ? `<p class="note" data-off="${pick.off ?? ''}">${pick.say}</p>` : ''}<h3><a href="/raksi/${r.id}/">${esc(r.name)}</a></h3>
<p class="from">${esc(r.line)}</p>
${strength(r)}
${offers.length ? buy(r, offers[0], country) : ''}
<p class="more"><a href="/raksi/${r.id}/">Who makes it, and where it’s sold</a></p>
</div>
</li>`;

/** For a country whose law we haven’t read: the shop that sends spirits to the most places, if it sells one of these raksi. */
export const elsewhere = (range, name = r => `<a href="/raksi/${r.id}/">${esc(r.name)}</a>`) => {
  const raksi = range.find(r => r.offers.some(o => o.maybe)), shop = raksi?.offers.find(o => o.maybe);
  return shop ? `${esc(shop.seller)} sells ${name(raksi)} and says it sends spirits to many countries, so you can <a href="${esc(shop.url)}" rel="noopener">try your address there</a>.` : '';
};

/** Raksi that can’t reach this country: a small bowl, its name and where it is sold. */
export const others = (range, title) => `<div class="others"><h3>${title}</h3><ul style="--n:${range.length}">${range.map(r => `<li><a href="/raksi/${r.id}/">${small(r)}<b>${esc(r.name)}</b> <span>${esc(r.reaches)}</span></a></li>`).join('')}</ul></div>`;
