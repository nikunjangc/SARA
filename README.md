# LocalRaksi

Compare drink prices at shops around Kathmandu Valley. Live address: https://www.localraksi.com

It's a plain HTML, CSS and JavaScript site with no build step. GitHub Pages serves this folder as it is.

## Change things

| What | Where |
| --- | --- |
| Your WhatsApp number (turns on shop and brand sign-ups) and the "nearby" distance | `data/config.json` |
| Shops, their location, WhatsApp number and prices | `data/shops.json` |
| Drinks | `data/drinks.json` (each `type` has a photo at `img/<type>.webp`) |
| Localities | `data/places.json` |

**Everything in `data/shops.json` is sample data.** To add a real shop, copy an entry, set `"sample": false`, and fill in its name, `place`, `lat`, `lon`, `whatsapp` (such as `"97798XXXXXXXX"`) and prices in rupees. Delete the sample shops near it. The preview notice disappears in a locality once no sample shops are left nearby.

## Run and test

```bash
python3 -m http.server 8000
```

```bash
node --test
```

## Photos

All from Pexels, free for commercial use under the [Pexels licence](https://www.pexels.com/license/). Cropped and resized.

| File | Source |
| --- | --- |
| `img/hero.webp`, `hero-tall.webp`, `og.jpg` | https://www.pexels.com/photo/34935558/ |
| `img/beer.webp` | https://www.pexels.com/photo/17904113/ |
| `img/whisky.webp` | https://www.pexels.com/photo/17533225/ |
| `img/rum.webp` | https://www.pexels.com/photo/7254905/ |
| `img/vodka.webp` | https://www.pexels.com/photo/38029697/ |
| `img/wine.webp` | https://www.pexels.com/photo/40887887/ |

Only add product photos you have permission to use, from the brand or a partner shop.

The typeface is Anek (SIL Open Font License, `fonts/OFL.txt`).
