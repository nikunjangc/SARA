# LocalRaksi

The site at https://www.localraksi.com. It tells the story of raksi, shows which bottles can be sent to the visitor’s country, and links to the shops that sell them. `/kathmandu/` compares drink prices at shops around Kathmandu Valley.

LocalRaksi doesn’t take payment or send alcohol. Every buy button opens a maker’s own shop or a licensed shop.

It is plain HTML, CSS and JavaScript with nothing to install. GitHub Pages serves this folder as it is, so a change on `master` is live in about a minute.

## Change something

1. Edit a file from the table.
2. Rebuild the pages:

   ```bash
   node tools/build.mjs
   ```

3. Check them:

   ```bash
   node --test
   ```

| What | Where |
| --- | --- |
| Raksi, prices, where each one is delivered, stories, sources | `data/raksi.json` |
| Your WhatsApp number or email. Either one turns on “Ask us about raksi in …”, and the number also turns on shop and brand sign-ups | `data/config.json` |
| Legal age for each country, and the countries where the site stays closed | `data/countries.json` |
| Delivery and import rules, with their sources | `data/rules.json` |
| Makers and their clocks in the story | `data/makers.json` |
| Kathmandu shops, drinks and localities | `data/shops.json`, `data/drinks.json`, `data/places.json` |
| Words on the home page | `src/home.mjs` |
| Words on the other pages | `src/pages.mjs` |
| Header, footer and age question | `src/layout.mjs` |
| Colours and layout | `css/site.css`, `css/kathmandu.css` (no rebuild needed) |

Don’t edit the `index.html` files, `js/data.js`, `js/rules.js` or `sitemap.xml`. The build writes them.

### Change a price

In `data/raksi.json`, find the shop under `offers`, change `price`, and set `seen` to the month you saw it, such as `"2027-01"`. The site always shows that month next to the price.

`to` lists the countries the shop surely delivers to. `maybe` lists the ones it names on a list we couldn’t confirm for this bottle, and the button then says “Check delivery at” instead of “Buy from”. Read the law of a country and add it to `data/rules.json` before you list it. The lowest price is always shown first.

Two more fields are shown next to the button when they are there. `limit` is where the shop doesn’t deliver, or what we couldn’t find out, such as whether it’s in stock. It’s shown on the delivery page too. `note` is anything else a buyer needs to know, such as which of four bottles to choose.

### Add or remove a raksi

Copy an entry in `data/raksi.json`, give it a new `id`, and rebuild. To take one off the site, delete its entry and rebuild: its page and its place in the sitemap go too.

### Add a real Kathmandu shop

Every shop in `data/shops.json` is a sample for now. Copy one, set `"sample": false`, and fill in its name, `place`, `lat`, `lon`, `whatsapp` (such as `"97798XXXXXXXX"`) and prices in rupees. Delete the sample shops near it. The notice about samples goes away in a locality once no sample shop is left nearby.

## Look at it on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Pictures, letters and logo

- `img/story/` and `img/bowls/` were made with an image generator, except the mountains (`img/story/peaks-wide*.webp`), which are [a photograph by Prakash Aryal](https://www.pexels.com/photo/snow-capped-mountain-during-golden-hour-3142916/) from Pexels with a small moon painted out. The About page says so, and it should keep saying so.
- The drinks on the Kathmandu page are from Pexels: [beer](https://www.pexels.com/photo/17904113/), [whisky](https://www.pexels.com/photo/17533225/), [rum](https://www.pexels.com/photo/17419470/), [vodka](https://www.pexels.com/photo/10482146/), [wine](https://www.pexels.com/photo/40887887/). They are darkened so that they fade into the page. The [Pexels licence](https://www.pexels.com/license/) allows commercial use.
- Use a maker’s bottle photo only with the maker’s written permission.
- The letters are Gotu and Mukta by Ek Type, under the SIL Open Font License (`fonts/*-OFL.txt`).
- The logo is in `design/logo/`, as drawings that scale to any size: `logo.svg` for most uses, `logo-wide.svg` for a narrow strip such as the header, `logo-tall.svg` for a tall space, and `icon.svg` or `icon-small.svg` where only one letter fits.
