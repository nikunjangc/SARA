// Writes the site’s pages from data/ and src/. Run `node tools/build.mjs` after changing either.
// `node tools/build.mjs --check` writes nothing and fails if a page is out of date.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { page, SITE } from '../src/layout.mjs';
import { home } from '../src/home.mjs';
import * as pages from '../src/pages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = f => JSON.parse(readFileSync(join(root, 'data', f + '.json'), 'utf8'));

export function build() {
  const range = json('raksi'), countries = json('countries'), makers = json('makers'), rules = json('rules'), config = json('config');
  const out = {};
  const add = (path, opts) => { out[path === '/404.html' ? '404.html' : path.slice(1) + 'index.html'] = page({ path, ...opts }); };

  add('/', {
    title: 'LocalRaksi: raksi, the spirit of Nepal, wherever you live',
    about: "How raksi is made in the hills of Nepal, and which bottles can be sent to your country. For adults of legal drinking age.",
    main: 'home', body: home(range), scripts: ['story.js', 'shop.js'],
    facts: { '@graph': [{ '@type': 'WebSite', name: 'LocalRaksi', url: SITE + '/' }, { '@type': 'Organization', name: 'LocalRaksi', url: SITE + '/', logo: SITE + '/img/icon-180.png' }] },
  });
  add('/raksi/', { title: 'All raksi you can buy, and where | LocalRaksi', about: 'Every bottled raksi and ayla we could find, who makes it, how strong it is, and which countries it can be sent to.', main: 'all', body: pages.all(range), scripts: ['shop.js'] });
  for (const r of range) add(`/raksi/${r.id}/`, {
    title: `${r.name}, ${r.place} | LocalRaksi`, about: `${r.line} ${r.abv ? r.abv + '%, ' : ''}${r.size}. Where to buy it and which countries it reaches.`,
    image: existsSync(join(root, 'img/og', r.id + '.jpg')) ? `/img/og/${r.id}.jpg` : undefined, body: pages.product(r, range), scripts: ['shop.js'],
    facts: { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'All raksi', item: SITE + '/raksi/' }, { '@type': 'ListItem', position: 2, name: r.name }] },
  });
  add('/delivery/', { title: 'Can raksi be sent to you? Rules by country | LocalRaksi', about: 'Legal age, online sale and import rules for spirits, country by country, with sources.', body: pages.delivery(rules), scripts: ['delivery.js'] });
  add('/kathmandu/', { title: 'Compare drink prices at shops in Kathmandu Valley | LocalRaksi', about: 'Compare beer, whisky, rum, vodka and wine prices across shops in your part of Kathmandu Valley.', body: pages.kathmandu, scripts: ['kathmandu.js'], extra: '<link rel="stylesheet" href="/css/kathmandu.css">\n' });
  add('/about/', { title: 'About LocalRaksi, our sources and pictures', about: 'What LocalRaksi does, where the facts come from, and how the pictures were made.', body: pages.about(range, config) });
  add('/404.html', { title: 'Page not found | LocalRaksi', about: 'This page does not exist.', index: false, body: pages.missing });

  const slim = range.map(({ story, sources, taste, tasteBy, ...r }) => r);
  out['js/data.js'] = `// Written by tools/build.mjs from data/. Change the files there, not this one.
export const RANGE = ${JSON.stringify(slim)};
export const MAKERS = ${JSON.stringify(makers)};
export const COUNTRIES = ${JSON.stringify(countries)};
export const CONTACT = ${JSON.stringify({ whatsapp: config.whatsapp, email: config.email })};
export const CODES = '${pages.CODES.join(' ')}'.split(' ');
export const RULED = '${rules.map(r => r.code).join(' ')}'.split(' ');
`;
  out['js/rules.js'] = `// Written by tools/build.mjs from data/rules.json. Change that file, not this one.
export const RULES = ${JSON.stringify(rules)};
`;
  const urls = Object.keys(out).filter(f => f.endsWith('index.html')).map(f => '/' + f.replace('index.html', ''));
  out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
  return out;
}

/** Pages of raksi that are no longer in data/raksi.json. Left alone, they would stay online. */
export const leftOver = out => readdirSync(join(root, 'raksi'), { withFileTypes: true })
  .filter(d => d.isDirectory()).map(d => `raksi/${d.name}/index.html`).filter(f => !out[f] && existsSync(join(root, f)));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'), out = build();
  let stale = 0;
  for (const file of leftOver(out)) {
    stale++;
    if (check) { console.log('left over:', file); continue; }
    rmSync(join(root, file)); try { rmdirSync(dirname(join(root, file))); } catch { /* something else is in the folder */ } console.log('removed', file);
  }
  for (const [file, text] of Object.entries(out)) {
    const to = join(root, file);
    if (existsSync(to) && readFileSync(to, 'utf8') === text) continue;
    stale++;
    if (check) { console.log('out of date:', file); continue; }
    mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text); console.log('wrote', file);
  }
  if (check && stale) process.exit(1);
}
