import test from 'node:test';
import assert from 'node:assert/strict';
import { WATERS, allowed, clock, contactLink, countryName, guessCountry, inSentence, inWords, money, month, nearest, offersIn, reach, watersFor } from '../js/store.js';
import { ZONES } from '../js/zones.js';

const offer = (seller, to, price, more = {}) => ({ seller, to, price, currency: 'GBP', ...more });
const A = { id: 'a', abv: 40, offers: [offer('Cheap', ['GB'], 20), offer('Maker', ['GB'], 27, { maker: true }), offer('Far', ['US'], 9, { maybe: ['GB'] })] };
const B = { id: 'b', abv: 28, offers: [offer('Abroad', ['AU'], 30, { maybe: ['JP'] })] };
const C = { id: 'c', abv: null, offers: [offer('Local', ['US'], 30)] };

test('the maker’s own shop comes first, then the cheapest, and unsure delivery comes last', () => {
  assert.deepEqual(offersIn(A, 'GB').map(o => [o.seller, o.sure]), [['Maker', true], ['Cheap', true], ['Far', false]]);
  assert.deepEqual(offersIn(A, 'FR'), []);
});
test('a country sees what reaches it, what might, and what can’t', () => {
  const ids = c => Object.fromEntries(Object.entries(reach([A, B, C], c)).map(([k, v]) => [k, v.map(x => x.raksi.id).join('')]));
  assert.deepEqual(ids('US'), { sure: 'ac', maybe: '', no: 'b' });
  assert.deepEqual(ids('JP'), { sure: '', maybe: 'b', no: 'ac' });
  assert.deepEqual(ids('CA'), { sure: '', maybe: '', no: 'abc' });
});
test('a bottle is only ever compared with a number of waters that has a source', () => {
  assert.deepEqual([48.5, 43, 40, 38, 28, 17].map(watersFor), [3, 3, 3, 3, 5, 8]);
});
test('the raksi nearest to the chosen strength is marked, with its strength when it’s a long way off', () => {
  const list = [A, B, C].map(raksi => ({ raksi, offers: [] }));
  assert.deepEqual(nearest(list, 3), { id: 'a', off: null, say: 'About as strong as your three waters' });
  assert.deepEqual(nearest(list, 1), { id: 'a', off: 'weaker', say: 'Not as strong as your one water: this one is 40%' });
  assert.deepEqual(nearest(list, 9), { id: 'b', off: 'stronger', say: 'Stronger than your nine waters: this one is 28%' });
  assert.equal(nearest(list, 0), null);
  assert.equal(nearest([{ raksi: C }], 3), null);
});
test('each change of water makes weaker raksi', () => {
  WATERS.forEach((w, i) => { assert.equal(w.n, i + 1); if (i) assert.ok(w.abv < WATERS[i - 1].abv); });
});
test('prices read the way people in each country write them', () => {
  assert.equal(money(27, 'GBP', 'GB'), '£27');
  assert.equal(money(26.95, 'GBP', 'AU'), '£26.95');
  assert.equal(money(40, 'USD', 'US'), '$40');
  assert.equal(money(40, 'USD', 'GB'), 'US$40');
  assert.equal(money(79.99, 'AUD', 'AU'), '$79.99');
  assert.equal(money(79.99, 'AUD', 'GB'), 'A$79.99');
  assert.equal(money(2000, 'NPR', 'NP'), 'Rs 2,000');
  assert.match(money(2640, 'JPY', 'JP'), /^[¥￥]2,640$/);
});
test('times, months, numbers and country names', () => {
  const noonUtc = new Date('2026-12-26T12:00Z');
  assert.equal(clock(noonUtc, 'Asia/Kathmandu'), '5:45\u00a0pm');
  assert.equal(clock(new Date('2026-12-26T00:05Z'), 'UTC'), '12:05\u00a0am');
  assert.equal(month('2026-10'), 'October 2026');
  assert.deepEqual([1, 8, 12, 38].map(inWords), ['one', 'eight', 'twelve', '38']);
  assert.deepEqual(['GB', 'JP', 'NL', 'HK', 'CV'].map(inSentence), ['the United Kingdom', 'Japan', 'the Netherlands', 'Hong Kong', 'Cape Verde']);
  assert.deepEqual(['CG', 'CD', 'BQ', 'FK', 'VA'].map(inSentence), ['the Republic of the Congo', 'the Democratic Republic of the Congo', 'the Caribbean Netherlands', 'the Falkland Islands', 'Vatican City']);
  assert.equal(countryName('US'), 'United States');
});
test('the country is guessed from the clock first, then the language', () => {
  assert.equal(guessCountry(ZONES, 'Asia/Kathmandu', 'en-GB'), 'NP');
  assert.equal(guessCountry(ZONES, 'Australia/Sydney', 'en-US'), 'AU');
  assert.equal(guessCountry(ZONES, 'Nowhere/Here', 'en-CA'), 'CA');
  assert.equal(guessCountry(ZONES, 'Nowhere/Here', 'ne'), null);
});
test('nobody gets in under the age for their country, or where alcohol is banned', () => {
  const us = { age: 21 }, gb = { age: 18 }, closed = { closed: true };
  assert.equal(allowed({ age: '18' }, 'GB', gb), true);
  assert.equal(allowed({ age: '18' }, 'US', us), false);
  assert.equal(allowed({ age: '21' }, 'GB', gb), true);
  assert.equal(allowed({ age: '21' }, 'SA', closed), false);
  assert.equal(allowed({ age: null, legal: null }, 'GB', gb), false);
  assert.equal(allowed({ age: '18', legal: 'BR' }, 'BR', undefined), true);   // no age on file: confirmed for this country
  assert.equal(allowed({ age: '18', legal: 'BR' }, 'PE', undefined), false);
  assert.equal(allowed({ age: '21' }, null, undefined), false);
});
test('there is a link to us only once we have a number or an address', () => {
  assert.equal(contactLink({ whatsapp: '', email: '' }, 'hi'), null);
  assert.equal(contactLink({ whatsapp: '+977 980-0000000' }, 'a & b'), 'https://wa.me/9779800000000?text=a%20%26%20b');
  assert.equal(contactLink({ email: 'x@example.com' }, 'hi'), 'mailto:x@example.com?subject=Raksi&body=hi');
});
