// The rules of the shop: who can send which raksi where, how strong it is, who may see it.
// No page code in here, so `node --test` can check it.

/** One raksi’s offers for one country. Certain delivery first, then the maker’s own shop, then price. */
export function offersIn(raksi, country) {
  return raksi.offers
    .filter(o => o.to.includes(country) || o.maybe?.includes(country))
    .map(o => ({ ...o, sure: o.to.includes(country) }))
    .sort((a, b) => b.sure - a.sure || !!b.maker - !!a.maker || a.price - b.price);
}

/** Splits the range into what a country can order, what might get there, and what can’t. */
export function reach(range, country) {
  const sure = [], maybe = [], no = [];
  for (const raksi of range) {
    const offers = offersIn(raksi, country);
    (offers.length ? (offers[0].sure ? sure : maybe) : no).push({ raksi, offers });
  }
  return { sure, maybe, no };
}

/**
 * Raksi is graded by how often the cold water on top of the still was changed, and fewer waters mean
 * stronger raksi. Sources give a strength for three, five and eight waters only (see /about/), so those
 * are the ones a bottle is compared with. `abv` for the other steps just picks the nearest bottle.
 */
export const WATERS = [
  { n: 1, abv: 52, say: 'One water. This is the strongest raksi, and there’s the least of it.' },
  { n: 2, abv: 46, say: 'Two waters. Still fierce.' },
  { n: 3, abv: 40, known: true, say: 'Three waters, 40 to 50% by the town of Halesi’s standard. Strong raksi, given in sips to a guest of honour.' },
  { n: 4, abv: 34, say: 'Four waters. More to share now, and gentler.' },
  { n: 5, abv: 28.5, known: true, say: 'Five waters, about 28.5% in a draft government report. This is the raksi that welcomes people to the house.' },
  { n: 6, abv: 24, say: 'Six waters. Every change makes more raksi, and weaker.' },
  { n: 7, abv: 21, say: 'Seven waters. This one is for a long feast.' },
  { n: 8, abv: 18.5, known: true, say: 'Eight waters, 17 to 20% in the same report.' },
  { n: 9, abv: 16, say: 'Nine waters, the last and the weakest. The pot has almost nothing left to give.' },
];
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const inWords = n => WORDS[n] ?? String(n);

const closest = (list, abv) => list.reduce((a, b) => Math.abs(b.abv - abv) < Math.abs(a.abv - abv) ? b : a);

/** Three, five or eight: the number of waters whose documented strength is closest to a bottle’s. */
export const watersFor = abv => closest(WATERS.filter(w => w.known), abv).n;

/**
 * Which raksi in a list is nearest to the strength somebody chose at the still, whether that one is `stronger`
 * or `weaker` (or null for about the same), and how to say so. The nearest can be a long way off, so it gives the number.
 */
export function nearest(list, waters) {
  const want = WATERS[waters - 1]?.abv, known = list.filter(x => x.raksi.abv);
  if (!want || !known.length) return null;
  const { id, abv } = closest(known.map(x => x.raksi), want), its = watersFor(abv);
  const mine = `your ${inWords(waters)} ${waters === 1 ? 'water' : 'waters'}`;
  if (its === waters) return { id, off: null, say: `About as strong as ${mine}` };
  return its < waters ? { id, off: 'stronger', say: `Stronger than ${mine}: this one is ${abv}%` } : { id, off: 'weaker', say: `Not as strong as ${mine}: this one is ${abv}%` };
}

/** 27 GBP is "£27". 40 USD is "$40" for a reader in the United States and "US$40" for everybody else. */
export function money(amount, currency, country = 'GB') {
  const digits = Number.isInteger(amount) ? 0 : 2, locale = currency === 'GBP' ? 'en-GB' : 'en-' + country; // always £, never “GBP”
  if (currency === 'NPR') return 'Rs ' + amount.toLocaleString('en-IN');
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits })
    .format(amount).replace(/\u00a0/g, ' ');
}

/** "2026-10" is "October 2026". */
export const month = ym => new Date(ym + '-15T12:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const THE = new Set('AE AX BQ BS CC CD CF CG CK DO FK FO GB GM IM KM KY MH MP MV NL PH PN SB TC TF UM US VG VI'.split(' '));
const names = new Intl.DisplayNames(['en'], { type: 'region' });
const SHORT = { HK: 'Hong Kong', MO: 'Macao', MM: 'Myanmar', PS: 'Palestine', CD: 'Democratic Republic of the Congo', CG: 'Republic of the Congo', CV: 'Cape Verde', FK: 'Falkland Islands' };
export const countryName = code => SHORT[code] ?? names.of(code);
/** "the United Kingdom", "Japan": the name as it reads inside a sentence. */
export const inSentence = code => (THE.has(code) ? 'the ' : '') + countryName(code);

/** Best guess from the device’s clock, so nobody’s address is looked up. */
export function guessCountry(zones, timeZone, language = '') {
  for (const [code, list] of Object.entries(zones)) if (list.includes(timeZone)) return code;
  return language.split('-').find(p => /^[A-Z]{2}$/.test(p)) ?? null;
}

/** "4:45 am" in a time zone, at a given moment. The space doesn’t break. */
export function clock(date, timeZone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hourCycle: 'h23', timeZone })
    .formatToParts(date).map(x => [x.type, x.value]));
  return `${+p.hour % 12 || 12}:${p.minute}\u00a0${+p.hour < 12 ? 'am' : 'pm'}`;
}

/**
 * Whether somebody may see the site in a country. `age` is the highest age they have confirmed.
 * Where we don’t know the legal age they confirm it country by country, and `legal` is the last one.
 */
export function allowed({ age, legal }, code, rule) {
  if (!code || rule?.closed) return false;
  return rule?.age ? Number(age) >= rule.age : legal === code || Number(age) >= 21;
}

/** A link that starts a message to LocalRaksi, or null while no number or address is set in data/config.json. */
export function contactLink({ whatsapp, email }, text) {
  const digits = String(whatsapp || '').replace(/\D/g, '');
  if (digits) return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  return email ? `mailto:${email}?subject=${encodeURIComponent('Raksi')}&body=${encodeURIComponent(text)}` : null;
}
