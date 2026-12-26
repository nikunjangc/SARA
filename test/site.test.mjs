// Checks the pages as they are published: nothing out of date, no dead link or missing picture, and data that makes sense.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build, leftOver } from '../tools/build.mjs';
import { CODES } from '../src/pages.mjs';
import { countryName } from '../js/store.js';

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8'), json = f => JSON.parse(read(`data/${f}.json`));
const files = build(), pages = Object.entries(files).filter(([f]) => f.endsWith('.html'));
const range = json('raksi'), rules = json('rules'), countries = json('countries');

test('the built files match data/ and src/ (if not, run node tools/build.mjs)', () => {
  for (const [file, text] of Object.entries(files)) assert.equal(existsSync(new URL(file, root)) && read(file), text, file);
  assert.deepEqual(leftOver(files), [], 'pages of raksi that were taken out');
});
test('every link, picture, script and style inside the site exists', () => {
  const used = new Set();
  for (const [, html] of pages) {
    for (const [, u] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) used.add(u);
    for (const [, set] of html.matchAll(/srcset="([^"]*)"/g)) for (const part of set.split(',')) used.add(part.trim().split(' ')[0]);
    for (const [, u] of html.matchAll(/og:image" content="https:\/\/www\.localraksi\.com([^"]*)"/g)) used.add(u);
  }
  for (const css of ['css/site.css', 'css/kathmandu.css']) for (const [, u] of read(css).matchAll(/url\((\/[^)]*)\)/g)) used.add(u);
  assert.ok(used.size > 60);
  for (const u of used) assert.ok(existsSync(new URL('.' + (u.endsWith('/') ? u + 'index.html' : u), root)), `${u} is missing`);
});
test('links to a part of a page point at something that is there', () => {
  for (const [file, html] of pages) for (const [, path, id] of html.matchAll(/href="(\/[^"#]*)?#([^"]+)"/g)) {
    const target = path ? files[path.slice(1) + 'index.html'] : html;
    assert.ok(target?.includes(`id="${id}"`), `${file} links to ${path ?? ''}#${id}`);
  }
});
test('ids are unique and every page has one main heading, a title and a description', () => {
  for (const [file, html] of pages) {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${file} repeats an id`);
    assert.equal(html.match(/<h1/g)?.length, 1, `${file} needs one h1`);
    assert.match(html, /<title>[^<]{10,70}<\/title>/, file);
    assert.match(html, /<meta name="description" content="[^"]{20,170}">/, file);
  }
});
test('each raksi has what its page needs, and real countries, prices and dates', () => {
  assert.equal(new Set(range.map(r => r.id)).size, range.length);
  for (const r of range) {
    for (const k of ['id', 'name', 'maker', 'place', 'line', 'reaches', 'story', 'size', 'bowl']) assert.ok(r[k], `${r.id} has no ${k}`);
    assert.ok(r.offers.length && r.sources.length, r.id);
    for (const o of r.offers) {
      assert.ok(o.price > 0 && /^[A-Z]{3}$/.test(o.currency) && /^20\d\d-(0[1-9]|1[0-2])$/.test(o.seen) && o.url.startsWith('https://'), `${r.id}: ${o.seller}`);
      for (const c of [...o.to, ...(o.maybe ?? [])]) assert.ok(CODES.includes(c) && rules.some(x => x.code === c), `${r.id}: read the law in ${c} first`);
      assert.ok(!o.maybe?.some(c => o.to.includes(c)), `${r.id}: ${o.seller} is both sure and unsure`);
      for (const c of o.maybe ?? []) assert.match(rules.find(x => x.code === c).abroad, /^(Allowed|We found no ban)/, `${c}: say first whether a bottle may be ordered from abroad`);
    }
  }
});
test('country rules have a source and name a real country once', () => {
  assert.equal(new Set(rules.map(r => r.code)).size, rules.length);
  for (const r of rules) {
    assert.ok(CODES.includes(r.code) && countryName(r.code) !== r.code, r.code);
    assert.ok(r.ageText && r.home && r.abroad && r.sources.length && r.sources.every(s => /^https?:\/\//.test(s)), r.code);
  }
  for (const [c, x] of Object.entries(countries)) assert.ok(CODES.includes(c) && (x.closed || x.age >= 16), c);
});
test('the text uses real apostrophes and no filler', () => {
  for (const [file, html] of pages) {
    const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, ' ');
    assert.doesNotMatch(text, /[A-Za-z]'[A-Za-z]/, `${file} has a straight apostrophe`);
    assert.doesNotMatch(text, /[Ll]orem ipsum|TODO|\bundefined\b|\[object|\bNaN\b/, file);
  }
});
