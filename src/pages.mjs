import { word, long, esc } from './layout.mjs';
import { row, bowl, key, strength, sources, waters } from '../js/shelf.js';
import { contactLink, countryName, inSentence, inWords, money, month } from '../js/store.js';

/** Every country and territory with people in it, so nobody is missing from the picker. */
export const CODES = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');

/** Where the story’s facts come from. The about page links to each of them. */
const FROM = {
  book: 'https://nastlibrary.nast.org.np/elibrary/filestore/1/9/0_d5666a15fdb5bfd/190_f8d6b5e1ad6022d.pdf',
  uses: 'https://indigenousvoice.com/news/837',
  ash: 'https://elibrary.tucl.edu.np/JQ99OgQIizUxyjI9nB0on9OyLkqsGIf4/api/core/bitstreams/32695135-fb41-47cf-a82c-3613d2452471/content',
  booklet: 'https://giwmscdnone.gov.np/media/app/public/6/posts/1719565091_51.pdf',
  halesi: 'https://everestnewsnepal.com/%E0%A4%AE%E0%A5%87%E0%A4%AF%E0%A4%B0%E0%A4%95%E0%A5%8B-%E0%A4%95%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%AF%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%AE%E0%A5%88-%E0%A4%A4%E0%A4%BF%E0%A4%A8%E0%A4%AA%E0%A4%BE/',
  homestays: 'https://www.gorkhapatraonline.com/news/215050',
  survey: 'https://www.researchgate.net/publication/282441711_Nepalese_Homebrewed_Alcoholic_Beverages_Types_Ingredients_and_Ethanol_Concentration_from_a_Nation_Wide_Survey',
  census: 'https://censusresults.nsonepal.gov.np/files/result-folder/National%20Report_English.pdf',
};

const rings = '<div class="rings" aria-hidden="true"><i></i><i></i><i></i></div>';
/**
 * The top of an inside page: a Nepali word on its line, and the stream that falls from it.
 * The stream lands in `lands`: the name of a bowl, or 'shelf' for the first bowl of the list below.
 */
const top = (key, title, text, lands, gloss) => `<section class="head${lands ? ` to-${lands === 'shelf' ? 'shelf' : 'bowl'}` : ''}" style="--long:${long(key)}">
${lands && lands !== 'shelf' ? `<div class="bowl" aria-hidden="true">${bowl({ bowl: lands })}</div>
` : ''}<div class="hang">${word(key)}</div><div class="pour" aria-hidden="true"><i></i></div>${lands ? rings : ''}
<div class="said">${gloss ? `<p class="gloss">${gloss}</p>` : ''}<h1>${title}</h1>${text}</div>
</section>`;

export const all = range => `${top('raksi', 'All the raksi we could find', `<p>Raksi is made in kitchens across Nepal, and only a few makers bottle it. These are the ones we could trace to a maker and a shop: five makers abroad, and one in Nepal. We’ve left out the flavoured ones.</p><p>Some makers spell it rakshi. The Newar people call theirs ayla, or aaila.</p>${key}`, 'shelf')}
<section class="shelf" aria-labelledby="all-title">
<h2 class="sr" id="all-title" tabindex="-1">Every bottle</h2>
<div id="shelf-list"><ul>${range.map(r => row({ raksi: r, offers: [] }, null)).join('\n')}</ul></div>
</section>`;

export const product = (r, range) => {
  const i = range.indexOf(r), next = range[(i + 1) % range.length];
  return `<article class="product">
<div class="bowl" style="view-transition-name:bowl-${r.id}">${bowl(r, false)}</div>
<div class="pour" aria-hidden="true"><i></i></div>${rings}
<div class="said">
<h1>${esc(r.name)}</h1>
<p class="from">${esc(r.maker)}, ${esc(r.place)}</p>
${strength(r)}
<p class="lead">${esc(r.line)} ${esc(r.size)}.</p>
<div id="offers" data-raksi="${r.id}" aria-live="polite"></div>
${r.abv ? `<p class="fine">${waters} <a href="/#story">See how it’s made</a></p>
` : ''}</div>
</article>
<section class="facts">
<div><h2>Who makes it</h2><p>${esc(r.story)}</p></div>
${r.taste ? `<div><h2>How it tastes</h2><blockquote><p>${esc(r.taste)}</p></blockquote><p class="by">${esc(r.tasteBy)}</p></div>` : ''}
<div><h2>Where to buy it</h2><ul class="sellers">${r.offers.map(o => `<li><a href="${esc(o.url)}" rel="noopener">${esc(o.seller)}</a>, ${money(o.price, o.currency)} <span>Delivers in ${o.to.map(inSentence).join(', ')}. ${o.maybe ? `It also lists ${o.maybe.map(inSentence).join(', ').replace(/, ([^,]+)$/, ' and $1')}. ` : ''}${esc(o.limit ? o.limit + ' ' : '')}Price seen in ${month(o.seen)}.</span></li>`).join('')}</ul>
<p class="fine">${r.offers.length > 1 ? 'These are the shops' : 'This is the one shop'} we checked. Others may sell it too.</p>
<p class="fine">The bowl is a serving picture. It isn’t the bottle, and it isn’t from the maker. Facts come from ${sources(r.sources)}.</p></div>
</section>
<p class="next"><a href="/raksi/${next.id}/">Next raksi: ${esc(next.name)}</a> <a href="/raksi/">See all raksi</a></p>`;
};

export const delivery = rules => `${top('bato', 'Can raksi be sent to you?', `<p>Alcohol follows the law of the place it lands in. Choose a country to see what’s allowed there, and which raksi reaches it.</p>
<form id="rule-form"><label for="rule-country">Where is it going?</label><select id="rule-country" autocomplete="country"></select></form>`, 'glass', 'bato, the road')}
<section class="answer" aria-labelledby="answer-title"><h2 id="answer-title" aria-live="polite"></h2><div id="answer"></div></section>
<section class="rules" aria-labelledby="rules-title">
<h2 id="rules-title">The rules in ${rules.length} countries</h2>
<p>We gathered these in December 2026. Rules change, and this isn’t legal advice, so open the sources before you order.</p>
<details id="all-rules" open><summary>All ${rules.length} countries</summary>
<table>
<thead><tr><th scope="col">Country</th><th scope="col">Age for spirits</th><th scope="col">Delivery from a shop there</th><th scope="col">Ordered from abroad</th></tr></thead>
<tbody>${[...rules].sort((a, b) => countryName(a.code).localeCompare(countryName(b.code), 'en')).map(r => `<tr><th scope="row">${esc(countryName(r.code))}</th><td><b>Age:</b> ${esc(r.ageText)}</td><td><b>Shops there:</b> ${esc(r.home)}</td><td><b>From abroad:</b> ${esc(r.abroad)} <small>${sources(r.sources)}</small></td></tr>`).join('\n')}</tbody>
</table>
</details>
</section>`;

export const kathmandu = `${top('kathmandu', 'Know the price before you walk to the shop', `<p>Compare beer, whisky, rum, vodka and wine at shops around you in Kathmandu Valley.</p>
<label for="spot">Where are you?</label><select id="spot"></select>`)}
<section class="prices" id="prices" aria-labelledby="prices-title">
<h2 id="prices-title">Lowest prices near <span class="spot-name">you</span></h2>
<p class="sample" id="sample" hidden>These shops and prices are samples. Real ones will replace them as shops join.</p>
<div class="types" role="group" aria-label="Type of drink" id="types"></div>
<div class="tools">
<label>Find <input type="search" id="find" placeholder="Tuborg, rum, 750 ml"></label>
<label>Sort by <select id="sort"><option value="shelf">Our order</option><option value="price">Lowest price</option><option value="saving">Biggest saving</option></select></label>
</div>
<div id="drinks"></div>
<p class="none" id="none" role="status" hidden></p>
</section>
<section class="basket" id="basket" aria-labelledby="basket-title">
<div>
<h2 id="basket-title">One basket, every shop’s total</h2>
<p>Choose your locality on the map. We add up your whole basket at each shop within <span id="km">4</span> km, so you make one trip instead of three.</p>
<div id="map"></div>
</div>
<div class="bill"><div id="lines"></div><div id="totals"></div><p class="sr" id="basket-say" role="status"></p></div>
</section>
<section class="join" id="shops" aria-labelledby="shops-title">
<div>
<h2 id="shops-title">Run a shop? Let your neighbours see your prices.</h2>
<p>People nearby compare before they leave home. List your prices and they’ll know you have what they want, and what it costs.</p>
<ul><li>You set your own prices and change them when you like.</li><li>Orders go straight to your WhatsApp.</li><li>You need a valid licence to sell alcohol.</li></ul>
<h3>Breweries, distilleries and importers</h3>
<p>We want to work with the makers people already ask for, so shops can show the full range. Use the same form and choose “Brand”.</p>
</div>
<form id="join">
<fieldset><legend>I’m writing for a</legend><label class="pick"><input type="radio" name="kind" value="Shop" checked> Shop</label><label class="pick"><input type="radio" name="kind" value="Brand"> Brand</label></fieldset>
<label>Shop or brand name <input type="text" name="business" required autocomplete="organization"></label>
<label>Locality <select name="place" id="join-place" required></select></label>
<label>Your name <input type="text" name="person" required autocomplete="name"></label>
<label class="pick"><input type="checkbox" name="licence" required> We hold a valid licence to make or sell alcohol</label>
<button class="btn">Send on WhatsApp</button>
<p id="join-note" hidden>Sign-ups open soon.</p>
</form>
</section>
<a class="bar" id="bar" href="#basket" hidden></a>
<dialog id="detail" aria-labelledby="detail-name"></dialog>`;

export const about = (range, contact) => `${top('hami', 'About LocalRaksi', `<p>Nepal makes a spirit that most of the world has never tasted. We tell people what it is and how it’s made, and show them the makers and shops that sell it in bottles.</p>`, 'leaf', 'hami, we')}
<section class="prose">
<div><h2>What we do and don’t do</h2>
<p>We don’t sell or send alcohol. A buy button takes you to the shop that does. Payment, the age check and delivery are up to that shop.</p>
<p>No maker or shop on this site has paid us, asked to be listed or approved what we say.${write(contact)}</p>
<p>We list the ${inWords(range.length)} we could trace to a maker and a shop, and leave out the flavoured ones. We name a country only when a shop says it delivers there and we’ve read what the law says about ordering alcohol. We’d rather do that than promise to deliver everywhere.</p></div>
<div><h2>Where the facts come from</h2>
<p>The grain, marcha, the three pots and the waters come from <a href="${FROM.book}" rel="noopener">Traditional Foods of Nepal</a>, a book in the library of the Nepal Academy of Science and Technology. What each number of waters is for comes from one article in <a href="${FROM.uses}" rel="noopener">Indigenous Voice</a>, and the lines of ash from <a href="${FROM.ash}" rel="noopener">a Tribhuvan University thesis</a> about the Nachhiring Rai of Khotang.</p>
<p>Sources don’t agree on how strong raksi is. <a href="${FROM.booklet}" rel="noopener">A 2024 draft report</a> from Nepal’s industry ministry gives 28.5% for five waters and 17 to 20% for eight. <a href="${FROM.halesi}" rel="noopener">Halesi’s own standard</a> is 40 to 50% for three, and <a href="${FROM.homestays}" rel="noopener">only homestays there may sell it</a>. <a href="${FROM.survey}" rel="noopener">A national survey</a> found that half the home-distilled spirits it tested were 14% or weaker. So “about three waters” next to a bottle is a comparison, not a measurement. Only three, five and eight waters have a figure in our sources. For the others, we estimate which bottle comes closest.</p>
<p>Facts about each raksi come from its maker or the shop that sells it, and are linked on its page. Prices are the last ones we saw, with the month. Country rules are linked on the <a href="/delivery/">delivery page</a>. The number of Nepalis abroad is from <a href="${FROM.census}" rel="noopener">the 2021 census</a>.</p></div>
<div><h2>Where the pictures come from</h2>
<p>The kitchen, the millet, the jars, the still, the window and every bowl were made with an image generator. They show what raksi looks like, but no real place, maker or product. The bowls are ours, not the makers’ own pictures.</p>
<p>The mountains are real: <a href="https://www.pexels.com/photo/snow-capped-mountain-during-golden-hour-3142916/" rel="noopener">a photograph by Prakash Aryal</a>, from Pexels. We painted out a small moon. The photos on the Kathmandu page are also from Pexels, darkened to match. They show each type of drink, not the exact bottle.</p>
<p>The letters are Gotu and Mukta, both made by Ek Type and free to use. Our logo is drawn from Gotu.</p></div>
</section>`;

/** Somebody who makes a raksi can correct us, once data/config.json says where to write. */
const write = contact => {
  const link = contactLink(contact, 'Hello LocalRaksi, something on your site is wrong:');
  return link ? ` If you make one of these raksi and something here is wrong, <a href="${esc(link)}">write to us</a> and we’ll fix it.` : '';
};

export const missing = top('raksi', "This page isn’t here", '<p>It may have moved when we rebuilt the site.</p><p><a class="btn" href="/">Go to the start</a></p>', 'clear');
