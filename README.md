# LocalRaksi

Compare drink prices at shops around Kathmandu Valley. Live address: https://www.localraksi.com

It's a plain HTML, CSS and JavaScript site with no build step. GitHub Pages serves this folder as it is.

## Change things

| What | Where |
| --- | --- |
| Your WhatsApp number (turns on shop and brand sign-ups) and the "nearby" distance | `data/config.json` |
| Shops, their location, WhatsApp number and prices | `data/shops.json` |
| Drinks | `data/drinks.json`, with a picture at `img/<id>.webp` |
| Localities | `data/places.json` |

**Everything in `data/shops.json` is sample data.** To add a real shop, copy an entry, set `"sample": false`, and fill in its name, `place`, `lat`, `lon`, `whatsapp` (such as `"97798XXXXXXXX"`) and prices in rupees. Delete the sample shops near it. The preview notice disappears in a locality once no sample shops are left nearby.

## Run and test

```bash
python3 -m http.server 8000
```

```bash
node --test
```

## Artwork

`tools/render.py` makes the 3D pictures with Blender. The labels are original Dhaka-weave patterns, not brand packaging. The typeface is Anek (SIL Open Font License, `fonts/OFL.txt`).
