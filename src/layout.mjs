import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const WORDS = JSON.parse(read('./words.json'));
export const SITE = 'https://www.localraksi.com';
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** How many times wider than tall a word is, so that a long one can be made to fit. */
export const long = key => (WORDS[key].w / 1430).toFixed(2);

/**
 * A Nepali word hung from its line. In Devanagari every letter hangs from a stroke along the top;
 * here that stroke runs on to the right until it meets the falling raksi.
 */
export const word = (key, line = true) => {
  const w = WORDS[key];
  return `<svg class="word" lang="ne" viewBox="0 -1060 ${w.w} 1430" role="img" aria-label="${w.t}"><path d="${w.d}"/>${line ? `<rect x="${w.w - 60}" y="-702" width="40000" height="56"/>` : ''}</svg>`;
};

const drawn = (file, cls = '') => read(file).replace('<svg ', `<svg aria-hidden="true"${cls && ` class="${cls}"`} `).trim();
const logo = drawn('./logo.svg'), sign = drawn('./logo-tall.svg', 'sign');

/** `facts` is what search engines read about the page, in schema.org’s words. */
const head = ({ title, about, path, image = '/img/og.jpg', index = true, extra = '', facts }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="rating" content="adult">
<meta name="theme-color" content="#0b1019">
${index ? `<link rel="canonical" href="${SITE}${path}">` : '<meta name="robots" content="noindex">'}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon.svg" type="image/svg+xml">
<link rel="icon" href="/img/icon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="preload" href="/fonts/gotu.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/mukta-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<link rel="modulepreload" href="/js/store.js">
<link rel="modulepreload" href="/js/data.js">
<script>try{var s=localStorage;if(s['lr-country']&&(s['lr-age']||s['lr-legal']))document.documentElement.className='in'}catch(e){}</script>
${extra}${facts ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...facts }).replace(/</g, '\\u003c')}</script>\n` : ''}</head>`;

const NAV = [['/raksi/', 'Shop raksi'], ['/#story', "How it’s made"], ['/delivery/', 'Delivery'], ['/kathmandu/', 'In Kathmandu']];

const LINKS = [...NAV, ['/about/', 'About and sources']];

export const page = ({ path, body, main = '', scripts = [], ...meta }) => `${head({ path, ...meta })}
<body${main ? ` class="${main}"` : ''}>
<div id="site" tabindex="-1">
<a class="skip" href="#main">Skip to the page</a>
<header class="top">
<a class="logo" href="/" aria-label="LocalRaksi home">${logo}</a>
<nav aria-label="Main">${NAV.map(([href, t]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<button class="place" type="button" data-change><span class="sr">Showing raksi for </span><span data-country="name">Choose a country</span><span class="sr">. Change country</span></button>
<button class="menu-open" type="button" id="menu-open">Menu</button>
</header>
<dialog class="menu" id="menu" aria-label="Menu">
<button class="link" type="button" id="menu-close">Close</button>
<nav>${LINKS.map(([href, t]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</dialog>
<main id="main">
${body}
</main>
<footer>
<div class="foot">
${sign}
<p class="big">Drink less, and better. Never before driving, and never while pregnant.</p>
<nav aria-label="Footer">${LINKS.map(([href, t]) => `<a href="${href}">${t}</a>`).join('')}</nav>
<p class="law">LocalRaksi doesn’t sell or send alcohol. When you buy, the shop you choose is the seller. Payment, the age check and delivery are up to that shop. Brand names belong to their owners, and none of them pays us.</p>
</div>
</footer>
</div>
${gate}
<noscript><p class="noscript">LocalRaksi needs JavaScript to check your age. Turn it on and load the page again.</p></noscript>
<script type="module" src="/js/site.js"></script>
${scripts.map(s => `<script type="module" src="/js/${s}"></script>`).join('\n')}
</body>
</html>
`;

const gate = `<div class="gate" id="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
<form class="gate-in" id="gate-form" novalidate>
<div aria-live="polite" aria-atomic="true"><h2 id="gate-title" tabindex="-1">Before we pour</h2>
<p id="gate-say">Raksi is alcohol, and the age for it changes from country to country.</p></div>
<label for="gate-country" id="gate-label">Where are you?</label>
<select id="gate-country" autocomplete="country" aria-describedby="gate-say"></select>
<div class="row"><button class="btn" id="gate-yes" disabled>I’m old enough</button><button class="btn quiet" type="button" id="gate-no">I’m not</button></div>
<p class="fine">Your answer stays on this device.</p>
</form>
</div>`;
