import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { distanceKm, shopsNear, offersFor, compareBasket, rupees, whatsappLink } from '../js/pricing.js';

const load = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const here = { lat: 27.7, lon: 85.3 };
const shop = (id, dLat, prices) => ({ id, lat: 27.7 + dLat, lon: 85.3, prices });
const A = shop('a', 0.001, { x: 100, y: 50 });
const B = shop('b', 0.002, { x: 90 });
const C = shop('c', 0.010, { x: 90, y: 70 });
const FAR = shop('far', 0.5, { x: 1, y: 1 });

test('distance is about 111 km per degree of latitude', () => {
  assert.ok(Math.abs(distanceKm(here, { lat: 28.7, lon: 85.3 }) - 111.2) < 0.5);
});
test('far shops are left out and the rest are nearest first', () => {
  assert.deepEqual(shopsNear([C, FAR, A, B], here, 4).map(s => s.id), ['a', 'b', 'c']);
});
test('offers are cheapest first, nearer shop wins a tie, non-stockists excluded', () => {
  const near = shopsNear([C, A, B], here, 4);
  assert.deepEqual(offersFor('x', near).map(o => o.shop.id), ['b', 'c', 'a']);
  assert.deepEqual(offersFor('y', near).map(o => o.shop.id), ['a', 'c']);
});
test('a cheap total with missing drinks never beats a complete basket', () => {
  const r = compareBasket({ x: 2, y: 1 }, shopsNear([A, B, C], here, 4));
  assert.deepEqual(r.map(x => [x.shop.id, x.total]), [['a', 250], ['c', 250], ['b', 180]]);
  assert.deepEqual(r[2].missing, ['y']);
});
test('empty basket and unstocked basket give no results', () => {
  assert.deepEqual(compareBasket({}, [A]), []);
  assert.deepEqual(compareBasket({ z: 1 }, [A]), []);
});
test('formats', () => {
  assert.equal(rupees(123456), 'Rs 1,23,456');
  assert.equal(whatsappLink('', 'hi'), null);
  assert.equal(whatsappLink('+977 98-0000 0000', 'a b'), 'https://wa.me/9779800000000?text=a%20b');
});
test('data files agree with each other', () => {
  const drinks = load('drinks'), places = new Set(load('places').map(p => p.id)), ids = new Set(drinks.map(d => d.id));
  for (const d of drinks) if (d.photo) assert.ok(existsSync(new URL(`../img/drinks/${d.id}.webp`, import.meta.url)), `photo for ${d.id}`);
  const shops = load('shops');
  assert.equal(new Set(shops.map(s => s.id)).size, shops.length);
  for (const s of shops) {
    assert.ok(places.has(s.place), s.id);
    for (const [k, v] of Object.entries(s.prices)) assert.ok(ids.has(k) && Number.isFinite(v) && v > 0, `${s.id} ${k}`);
  }
});
