import { shopsNear, offersFor, compareBasket, rupees, whatsappLink } from './pricing.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = {
  get(k, fallback) { try { return JSON.parse(localStorage.getItem('lr-' + k)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem('lr-' + k, JSON.stringify(v)); } catch { /* private browsing */ } },
};

/* ---- age check ---- */
const age = $('#age');
if (!document.documentElement.classList.contains('of-age')) age.showModal();
age.addEventListener('cancel', e => e.preventDefault());
age.addEventListener('close', () => { if (!document.documentElement.classList.contains('of-age')) age.showModal(); });
$('#age-yes').onclick = () => {
  try { localStorage.setItem('lr-age', 'ok'); } catch { /* asks again next visit */ }
  document.documentElement.classList.add('of-age'); age.close();
};
const refuse = no => { $('#age-ask').hidden = no; $('#age-stop').hidden = !no; };
$('#age-no').onclick = () => refuse(true);
$('#age-back').onclick = () => refuse(false);

/* ---- data ---- */
const TYPES = { nepali: 'Raksi and herbal', beer: 'Beer', whisky: 'Whisky', rum: 'Rum', vodka: 'Vodka', wine: 'Wine' };
const PHOTOS = {
  nepali: 'Hands pour raksi from a brass anti into small metal cups, beside a bottle of Raksi.',
  beer: 'A hand takes a cold green bottle from a fridge stocked with Tuborg and Carlsberg.',
  whisky: 'A tumbler of whisky on a wooden bar in low light.',
  rum: 'Dark spirit in a snifter against a black background.',
  vodka: 'Two hands holding a bottle of clear spirit and a small glass.',
  wine: 'Red wine splashing in a tall glass.',
};
const load = f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
let config, places, drinks, shops, near = [];

const state = { place: store.get('place', 'thamel'), type: 'all', find: '', sort: 'shelf', basket: store.get('basket', {}) };
const place = () => places.find(p => p.id === state.place);
const drink = id => drinks.find(d => d.id === id);
const count = () => Object.values(state.basket).reduce((a, b) => a + b, 0);
const km = n => n < 1 ? `${Math.max(100, Math.round(n * 10) * 100)} m away` : `${n.toFixed(1)} km away`;
const sized = (d, more) => [d.size, more].filter(Boolean).join(', ');
const bottles = n => `${n} ${n === 1 ? 'drink' : 'drinks'}`;

/* ---- shelf ---- */
const qtyControl = id => {
  const n = state.basket[id] || 0, name = esc(drink(id).name);
  return n
    ? `<div class="qty"><button data-step="-1" data-id="${id}" aria-label="Remove one ${name}">−</button><span>${n}</span><button data-step="1" data-id="${id}" aria-label="Add one more ${name}">+</button></div>`
    : `<button class="btn" data-step="1" data-id="${id}" aria-label="Add ${name} to basket">Add</button>`;
};

function renderShelf() {
  const words = state.find.toLowerCase().split(/\s+/).filter(Boolean);
  let list = drinks
    .filter(d => state.type === 'all' || d.type === state.type)
    .filter(d => words.every(w => `${d.name} ${d.type} ${d.size}`.toLowerCase().includes(w)))
    .map(d => { const offers = offersFor(d.id, near); return { d, offers, saving: offers.length ? offers.at(-1).price - offers[0].price : 0 }; });
  const stocked = list.filter(x => x.offers.length);
  if (state.sort === 'price') stocked.sort((a, b) => a.offers[0].price - b.offers[0].price);
  if (state.sort === 'saving') stocked.sort((a, b) => b.saving - a.saving);
  $('#drinks').innerHTML = Object.entries(TYPES).map(([type, name]) => {
    const rows = stocked.filter(x => x.d.type === type);
    if (!rows.length) return '';
    const tiles = rows.filter(x => x.d.photo), rest = rows.filter(x => !x.d.photo);
    const about = ({ d, offers, saving }) => `<button class="open" data-open="${d.id}" aria-label="Compare shops for ${esc(d.name)}"><b>${esc(d.name)}</b><small>${esc(sized(d, offers.length === 1 ? 'one shop' : `${offers.length} shops`))}${saving ? `. <em>Save up to ${rupees(saving)}</em>` : ''}</small></button>`;
    const buy = ({ d, offers }) => `<div class="price">${rupees(offers[0].price)}</div><div class="add" data-qty="${d.id}">${qtyControl(d.id)}</div>`;
    const title = `<h3 id="t-${type}">${name}</h3>`;
    return `<section class="kind-row${PHOTOS[type] ? '' : ' plain-row'}" aria-labelledby="t-${type}">
      ${PHOTOS[type] ? `<figure class="${type}"><img src="img/${type}.webp" alt="${esc(PHOTOS[type])}" loading="lazy"></figure>` : title}
      <div>${PHOTOS[type] ? title : ''}
        ${tiles.length ? `<ul class="tiles${tiles.length === 1 ? ' one' : ''}">${tiles.map(x => `<li class="drink tile"><img data-open="${x.d.id}" src="img/drinks/${x.d.id}.webp" alt="${esc(x.d.name)}" width="560" height="700" loading="lazy">${about(x)}${buy(x)}</li>`).join('')}</ul>` : ''}
        ${rest.length ? `<ul>${rest.map(x => `<li class="drink">${about(x)}${buy(x)}</li>`).join('')}</ul>` : ''}</div></section>`;
  }).join('');
  const none = $('#none'); none.hidden = stocked.length > 0;
  none.textContent = list.length ? `No shop near ${place().name} has that yet. Try another locality.` : 'No drink matches that. Try a brand, or a type such as rum.';
}

function renderDetail(id) {
  const d = drink(id), offers = offersFor(id, near), box = $('#detail');
  box.innerHTML = `<button class="close" aria-label="Close">×</button><div class="detail">
    <div class="pic"><img src="img/${d.photo ? `drinks/${id}` : d.type}.webp" alt=""></div>
    <div class="body"><h2 id="detail-name">${esc(d.name)}</h2>
      <p class="sub">${esc(sized({ size: TYPES[d.type] }, d.size))}. Prices near ${esc(place().name)}.</p>
      <ul class="offers" tabindex="0" aria-label="Shops, cheapest first">${offers.map(o => `<li><span>${esc(o.shop.name)}</span><b>${rupees(o.price)}</b><small>${km(o.shop.km)}</small></li>`).join('')}</ul>
      <div data-qty="${id}">${qtyControl(id)}</div></div></div>`;
  box.showModal();
}

/* ---- basket ---- */
function renderBasket() {
  const ids = Object.keys(state.basket), n = count();
  $('#nav-count').hidden = !n; $('#nav-count').textContent = n;
  const results = compareBasket(state.basket, near), full = results.filter(r => !r.missing.length);
  const bar = $('#bar'); bar.hidden = !n || basketSeen;
  if (n) bar.innerHTML = full.length ? `${bottles(n)}, <b>${rupees(full[0].total)}</b> at the cheapest shop. Compare shops` : `${bottles(n)} in your basket. Compare shops`;

  $('#lines').innerHTML = n ? `<h3>${bottles(n)}</h3>` + ids.map(id => `<div class="line">${drink(id).photo ? `<img src="img/drinks/${id}.webp" alt="">` : '<i></i>'}<div><b>${esc(drink(id).name)}</b><small>${esc(drink(id).size)}</small></div><div data-qty="${id}">${qtyControl(id)}</div></div>`).join('')
    : `<div class="hint"><h3>Your basket is empty</h3><p>Add a few bottles from the shelf and each shop's total shows up here.</p><a class="btn" href="#shelf">Choose drinks</a></div>`;
  if (!n) { $('#totals').innerHTML = ''; return; }

  const best = results[0];
  if (!best) { $('#totals').innerHTML = `<h3>No shop near ${esc(place().name)} has these</h3><p>Try another locality on the map.</p>`; return; }
  const row = (r, i) => `<div class="total${i ? '' : ' best'}"><div><b>${esc(r.shop.name)}</b><small>${km(r.shop.km)}${r.missing.length ? `. Doesn't have ${esc(r.missing.map(m => drink(m).name).join(', '))}` : ''}</small></div><div class="sum">${rupees(r.total)}</div></div>`;
  const text = `Hello, I'd like to order from ${best.shop.name}:\n` + ids.filter(id => !best.missing.includes(id)).map(id => `${state.basket[id]} x ${drink(id).name} ${drink(id).size}`.trim()).join('\n') + `\nTotal on LocalRaksi: ${rupees(best.total)}\nI am 21 or older.`;
  const link = whatsappLink(best.shop.whatsapp, text);
  const order = link ? `<div class="order"><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Order on WhatsApp</a></div>`
    : `<p class="order">${best.shop.sample ? 'This is a sample shop, so you can\'t order yet.' : 'This shop takes orders in person only.'}</p>`;
  const gap = full.length > 1 ? full.at(-1).total - full[0].total : 0;
  $('#totals').innerHTML = `<h3>${!full.length ? 'No single shop has everything. Closest match:' : gap ? `Save ${rupees(gap)} by picking the right shop` : 'Your total'}</h3>${row(best, 0)}${order}${results.slice(1, 6).map((r, i) => row(r, i + 1)).join('')}`;
}

function setQty(id, step, from) {
  const n = Math.min(99, (state.basket[id] || 0) + step);
  if (n > 0) state.basket[id] = n; else delete state.basket[id];
  store.set('basket', state.basket);
  const scope = from.closest('#detail, #drinks, #lines');
  document.querySelectorAll(`[data-qty="${CSS.escape(id)}"]`).forEach(el => { el.innerHTML = qtyControl(id); });
  renderBasket();
  const host = scope?.querySelector(`[data-qty="${CSS.escape(id)}"]`);   // keep keyboard focus where it was
  (host?.querySelector(`[data-step="${step}"]`) || host?.querySelector('button') || scope?.querySelector('a,button'))?.focus({ preventScroll: true });
}

/* ---- map: real coordinates, simplified roads and river ---- */
// Bhaktapur is far to the east, so everything beyond the ring road is squeezed in.
const X = lon => (Math.min(lon, 85.37) + Math.max(0, lon - 85.37) * .25 - 85.262) * 4900, Y = lat => (27.752 - lat) * 5540;
const path = pts => pts.map(([la, lo], i) => `${i ? 'L' : 'M'}${X(lo).toFixed(1)} ${Y(la).toFixed(1)}`).join('');
const RING = [[27.6934,85.2817],[27.7065,85.2822],[27.7180,85.2850],[27.7270,85.2985],[27.7355,85.3055],[27.7395,85.3200],[27.7400,85.3370],[27.7290,85.3450],[27.7173,85.3466],[27.7070,85.3500],[27.7000,85.3540],[27.6880,85.3510],[27.6780,85.3490],[27.6680,85.3385],[27.6587,85.3247],[27.6610,85.3130],[27.6670,85.3060],[27.6770,85.2990],[27.6847,85.2985],[27.6880,85.2900]];
const RIVER = [[27.7480,85.3760],[27.7290,85.3680],[27.7120,85.3520],[27.7100,85.3485],[27.7020,85.3480],[27.6930,85.3500],[27.6850,85.3430],[27.6820,85.3330],[27.6880,85.3230],[27.6910,85.3160],[27.6880,85.3060],[27.6800,85.2990],[27.6650,85.2950],[27.6500,85.2920]];
const LEFT = new Set(['thamel', 'jhamsikhel']);
const BELOW = new Set(['bhaktapur', 'kirtipur', 'balaju']);

function renderMap() {
  const p = place(), r = config.nearbyKm / 111.2 * 5540;
  $('#map').innerHTML = `<svg viewBox="-22 30 700 530"><g aria-hidden="true">
    <path class="road" d="${path(RING)}Z"/><path class="river" d="${path(RIVER)}"/>
    <circle class="reach" cx="${X(p.lon)}" cy="${Y(p.lat)}" r="${r}"/>
    <text class="cap" x="${X(85.3205)}" y="${Y(27.7300)}">Ring Road</text><text class="cap" x="${X(85.373)}" y="${Y(27.7360)}">Bagmati</text>
    ${near.map(s => `<circle class="shop" cx="${X(s.lon)}" cy="${Y(s.lat)}" r="5"/>`).join('')}</g>
    <g role="radiogroup" aria-label="Your locality">${places.map(q => {
      const on = q.id === p.id, left = LEFT.has(q.id), below = BELOW.has(q.id);
      return `<g class="pin" role="radio" tabindex="${on ? 0 : -1}" aria-checked="${on}" aria-label="${esc(q.name)}" data-place="${q.id}" transform="translate(${X(q.lon)} ${Y(q.lat)})"><circle class="hit" r="26"/><circle class="dot" r="8"/><text x="${below ? 0 : left ? -16 : 16}" y="${below ? 30 : 7}" text-anchor="${below ? 'middle' : left ? 'end' : 'start'}">${esc(q.name)}</text></g>`;
    }).join('')}</g></svg><p>Simplified map. Bhaktapur is farther east than it looks.</p>`;
}

function setPlace(id) {
  if (!places.some(p => p.id === id)) id = places[0].id;
  state.place = id; store.set('place', id);
  near = shopsNear(shops, place(), config.nearbyKm);
  document.querySelectorAll('.place-select').forEach(s => { s.value = id; });
  document.querySelectorAll('.place-name').forEach(s => { s.textContent = place().name; });
  $('.sample-note').hidden = !near.some(s => s.sample);
  renderShelf(); renderMap(); renderBasket();
}

/* ---- events ---- */
let basketSeen = false;
new IntersectionObserver(([e]) => { basketSeen = e.isIntersecting; $('#bar').hidden = basketSeen || !count(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('#basket'));

document.addEventListener('click', e => {
  const t = e.target.closest('[data-step],[data-open],[data-type],[data-place],.close'); 
  if (e.target === $('#detail')) return $('#detail').close();
  if (!t) return;
  if (t.dataset.step) setQty(t.dataset.id, +t.dataset.step, t);
  else if (t.dataset.open) renderDetail(t.dataset.open);
  else if (t.dataset.place) setPlace(t.dataset.place);
  else if (t.classList.contains('close')) $('#detail').close();
  else if (t.dataset.type) {
    state.type = t.dataset.type;
    document.querySelectorAll('[data-type]').forEach(b => b.setAttribute('aria-pressed', b === t));
    renderShelf();
  }
});
$('#map').addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const i = places.findIndex(p => p.id === state.place);
  setPlace(places[(i + step + places.length) % places.length].id);
  $('#map [aria-checked=true]').focus();
});
$('#find').addEventListener('input', e => { state.find = e.target.value; renderShelf(); });
$('#sort').addEventListener('change', e => { state.sort = e.target.value; renderShelf(); });
$('#place-hero').addEventListener('change', e => setPlace(e.target.value));
$('#hero-form').addEventListener('submit', e => { e.preventDefault(); $('#shelf').scrollIntoView(); });
$('#join').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const link = whatsappLink(config.whatsapp, `Hello LocalRaksi, we'd like to join.\n${f.get('kind')}: ${f.get('business')}\nLocality: ${f.get('place')}\nName: ${f.get('person')}\nWe hold a valid alcohol licence.`);
  if (link) window.open(link, '_blank', 'noopener');
});

/* ---- start ---- */
try {
  [config, places, drinks, shops] = await Promise.all(['config', 'places', 'drinks', 'shops'].map(load));
  for (const id of Object.keys(state.basket)) if (!drink(id)) delete state.basket[id];
  const names = [...places].sort((a, b) => a.name.localeCompare(b.name));
  $('#place-hero').innerHTML = names.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  $('.place-options').innerHTML = '<option value="">Choose one</option>' + names.map(p => `<option>${esc(p.name)}</option>`).join('') + '<option>Somewhere else in Nepal</option>';
  $('#types').innerHTML = Object.entries({ all: 'All', ...TYPES }).map(([k, v]) => `<button data-type="${k}" aria-pressed="${k === 'all'}">${v}</button>`).join('');
  $('#km').textContent = config.nearbyKm;
  if (!whatsappLink(config.whatsapp, '')) {
    $('#join .btn').disabled = true; $('#join-note').hidden = false;
    $('#join-note').textContent = 'Sign-ups open soon.';
  }
  setPlace(state.place);
} catch (err) {
  console.error(err);
  $('#none').hidden = false;
  $('#none').textContent = "Prices didn't load. Check your connection and reload the page.";
}
