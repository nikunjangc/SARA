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
  ? `<p class="strength">${ash(watersFor(r.abv))}<span>${r.abv}%, about ${inWords(watersFor(r.abv))} waters</span></p>`
  : `<p class="strength"><span>The maker doesn’t print the strength on its page</span></p>`;

export const buy = (r, o, country) => `<a class="btn" href="${esc(o.url)}" rel="noopener">${o.sure ? 'Buy from' : 'Check delivery at'} ${esc(o.seller)}, ${money(o.price, o.currency, country)}</a>
<p class="fine">${o.sure ? '' : `${esc(o.seller)} lists ${esc(inSentence(country))} among the places it delivers to. Enter your address to see the cost before you pay. `}${esc(o.note ? o.note + ' ' : '')}Price seen in ${month(o.seen)}. The shop sets the final one.</p>`;

export const bowl = (r, lazy = true) => `<img src="/img/bowls/${r.bowl}.webp" srcset="/img/bowls/${r.bowl}-s.webp 560w, /img/bowls/${r.bowl}.webp 1000w" sizes="(max-width:760px) 92vw, 42vw" width="1000" height="1000" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">`;

/** One raksi on the shelf. */
export const row = ({ raksi: r, offers }, country, note = '') => `<li class="raksi" id="r-${r.id}">
<div class="bowl" style="view-transition-name:bowl-${r.id}">${bowl(r)}</div>
<div class="said">
${note ? `<p class="note">${note}</p>` : ''}<h3><a href="/raksi/${r.id}/">${esc(r.name)}</a></h3>
<p class="from">${esc(r.line)}</p>
${strength(r)}
${offers.length ? buy(r, offers[0], country) : ''}
</div>
</li>`;

/** A raksi that can’t reach this country: a small bowl, its name and where it is sold. */
export const other = ({ raksi: r }) => `<li><a href="/raksi/${r.id}/"><img src="/img/bowls/${r.bowl}-s.webp" width="560" height="560" alt="" loading="lazy" decoding="async"><b>${esc(r.name)}</b> <span>${esc(r.reaches)}</span></a></li>`;
