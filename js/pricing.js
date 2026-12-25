// Price comparison rules. No page code in here, so it can be tested with Node.

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Shops within maxKm of a place, nearest first, each with its distance. */
export function shopsNear(shops, place, maxKm) {
  return shops
    .map(s => ({ ...s, km: distanceKm(place, s) }))
    .filter(s => s.km <= maxKm)
    .sort((a, b) => a.km - b.km);
}

/** Who sells a drink, cheapest first. The nearer shop wins a tie. */
export function offersFor(drinkId, shops) {
  return shops
    .filter(s => s.prices[drinkId] > 0)
    .map(shop => ({ shop, price: shop.prices[drinkId] }))
    .sort((a, b) => a.price - b.price || a.shop.km - b.shop.km);
}

/**
 * Totals a basket ({drinkId: quantity}) at every shop.
 * Shops with everything come first, cheapest first; then shops missing the
 * fewest drinks. Shops with nothing from the basket are left out.
 */
export function compareBasket(basket, shops) {
  const lines = Object.entries(basket).filter(([, n]) => n > 0);
  return shops
    .map(shop => {
      const missing = lines.filter(([id]) => !(shop.prices[id] > 0)).map(([id]) => id);
      const total = lines.reduce((sum, [id, n]) => sum + (shop.prices[id] || 0) * n, 0);
      return { shop, total, missing };
    })
    .filter(r => r.missing.length < lines.length)
    .sort((a, b) => a.missing.length - b.missing.length || a.total - b.total || a.shop.km - b.shop.km);
}

export const rupees = n => 'Rs ' + n.toLocaleString('en-IN');

export function whatsappLink(number, text) {
  const digits = String(number || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : null;
}
