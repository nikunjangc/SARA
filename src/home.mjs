import { word } from './layout.mjs';
import { others } from '../js/shelf.js';

// the small and the large file of each wide picture, in pixels
const WIDE = { 'hero-wide': [1440, 2560], 'far-wide': [1440, 2560], 'millet-wide': [1300, 2400], 'ferment-wide': [1300, 2400], 'peaks-wide': [1300, 2400] };
const pic = (name, { tall, alt = '', lazy = true, cls = '' }) => `<picture>
${tall ? `<source media="(max-aspect-ratio:9/10)" srcset="/img/story/${tall}-s.webp 820w, /img/story/${tall}.webp 1300w" sizes="max(145vw,67svh)">` : ''}<img${cls ? ` class="${cls}"` : ''} src="/img/story/${name}.webp" srcset="/img/story/${name}-s.webp ${WIDE[name][0]}w, /img/story/${name}.webp ${WIDE[name][1]}w" sizes="115vw" alt="${alt}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">
</picture>`;

// The splash sits beside the picture, so that it can fall in front of it.
const still = `<img src="/img/story/still-tall.webp" srcset="/img/story/still-tall-s.webp 820w, /img/story/still-tall.webp 1400w" sizes="(max-aspect-ratio:9/10) 100vw, 68vh" alt="" loading="lazy" decoding="async">
<svg class="ash" id="ash" viewBox="0 0 1024 1536" aria-hidden="true"><filter id="dust" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".09 .05" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.6 2"/><feComposite in="d" operator="in"/></filter><g filter="url(#dust)"></g></svg></div><div class="splash" id="splash" aria-hidden="true"><i></i>`;

const chapters = [
  { key: 'kodo', world: 'millet', picture: pic('millet-wide', {}), gloss: 'kodo, finger millet',
    text: `<p>Raksi can start from rice, barley or maize. But many people will tell you the best begins with kodo, a millet cut on the hill terraces in late autumn.</p>` },
  { key: 'marcha', world: 'ferment', picture: pic('ferment-wide', {}), gloss: 'marcha, the starter',
    text: `<p>Pounded rice and wild plants, pressed into cakes and dried. Which plants? A 2001 survey in eastern Nepal counted 42, and many village makers keep their own mix secret. A little is crumbled over cooked millet, the jar is covered, and everyone waits. It can take days, or weeks.</p>` },
  { key: 'pani', world: 'still', picture: still, gloss: 'pani, water',
    text: `<p>Three pots stand over one fire, sealed with wet cloth. Steam climbs, meets a bowl of cold water, and falls back as raksi. When the water turns warm it is changed, and raksi is named for how many waters it took.</p>
<div class="waters" id="waters"><p class="count" id="count" aria-live="polite">Keep count in ash, the way one Rai woman in Khotang did. Where would you stop?</p>
<div class="row"><button class="btn" type="button" id="pour">Pour the first water</button><button class="btn quiet" type="button" id="stop" hidden>Stop here</button></div></div>` },
  { key: 'pardesh', world: 'peaks', picture: pic('peaks-wide', {}), gloss: 'pardesh, abroad',
    text: `<p>More than two million Nepalis live abroad, and raksi has followed them. Here’s the time where some of its makers are.</p>
<dl class="clocks" id="clocks"></dl>` },
];

/** Where the story is a plain page from the start: short windows, and less motion. js/story.js reads it from the page. */
const PLAIN = '(max-height:520px),(min-aspect-ratio:9/10) and (max-height:600px),(prefers-reduced-motion:reduce)';

export const home = range => `
<section class="open" id="open" aria-labelledby="title">
${pic('hero-wide', { tall: 'hero-tall', lazy: false, cls: 'aligned', alt: 'Before dawn in a dark hill kitchen, a brass jug tips forward.' })}
<div class="aligned pouring" aria-hidden="true"><i></i><b></b></div>
<div class="pour" aria-hidden="true"><i></i></div>
<div class="open-copy">
<h1 id="title">Nepal’s own spirit, wherever you’ve landed.</h1>
<p>Raksi is grain, fire and cold water. In Nepal it’s made at home, mostly by women. Now a few makers bottle it, and we’ll show you which ones reach you.</p>
<a class="btn" href="#shelf">See raksi for <span data-country="the">your country</span></a>
</div>
</section>

<section class="story" id="story" aria-label="How raksi is made" data-plain="${PLAIN}">
<script>{const s=document.getElementById('story');if(matchMedia(s.dataset.plain).matches)s.classList.add('flat')}</script>
<div class="stage">
<div class="pour" aria-hidden="true"><i></i></div>
${chapters.map(c => `<article class="chapter" data-for="${c.world}">
<div class="world">${c.picture}</div>
<div class="tell"><h2>${word(c.key)}<span class="sr">, ${c.key}</span></h2><div class="said"><p class="gloss">${c.gloss}</p>${c.text}</div></div>
</article>`).join('\n')}
</div>
</section>

<section class="land" id="land" aria-labelledby="land-title">
${pic('far-wide', { tall: 'far-tall', cls: 'aligned', alt: 'Evening in a snowy city. The last of the raksi lands in a bronze bowl by the window.' })}
<div class="pour" aria-hidden="true"><i></i></div>
<form class="land-copy" id="land-form">
<h2 id="land-title">Where should it land?</h2>
<p id="land-time"></p>
<label for="land-country">Country</label>
<select id="land-country" autocomplete="country"></select>
<button class="btn">See raksi for <span data-country="the">your country</span></button>
</form>
</section>

<section class="shelf" id="shelf" aria-labelledby="shelf-title">
<h2 id="shelf-title" tabindex="-1" aria-live="polite">Raksi you can order</h2>
<div id="shelf-list">${others(range, 'Where raksi is sold today')}</div>
</section>

<section class="stays" aria-labelledby="stays-title">
<div><h2 id="stays-title">For some raksi, you have to go to the hills</h2>
<p>In Halesi, in Khotang, the town has put its own label on a three-water millet raksi. Only local homestays may sell it, so nobody can post you a bottle. You go, you stay, and you carry one home.</p></div>
<div><h2>Already in Kathmandu?</h2>
<p>Compare what beer, whisky, rum, vodka and wine cost at shops around you, before you walk.</p>
<a class="btn quiet" href="/kathmandu/">Compare shop prices</a></div>
</section>`;
