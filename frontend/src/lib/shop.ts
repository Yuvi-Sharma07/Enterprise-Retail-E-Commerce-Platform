import { API_BASE_URL } from '../services/api';

/** Product images are served by the backend (/images/products/...); absolute URLs pass through. */
export function resolveImage(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
  return url;
}

export type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'name';

export const SORT_OPTIONS: { key: SortKey; label: string; sortBy: string; direction: 'ASC' | 'DESC' }[] = [
  { key: 'newest', label: 'Newest', sortBy: 'id', direction: 'DESC' },
  { key: 'price-asc', label: 'Price: low to high', sortBy: 'price', direction: 'ASC' },
  { key: 'price-desc', label: 'Price: high to low', sortBy: 'price', direction: 'DESC' },
  { key: 'name', label: 'Name', sortBy: 'name', direction: 'ASC' },
];

const SYNONYMS: [RegExp, string][] = [
  [/\b(earbuds?|earphones?|buds)\b/, 'earbuds'],
  [/\b(headphones?|headset)\b/, 'headphones'],
  [/\b(smart ?watch(es)?|watch(es)?)\b/, 'smartwatch'],
  [/\b(laptops?|notebooks?)\b/, 'laptop'],
  [/\b(keyboards?)\b/, 'keyboard'],
  [/\b(shoes?|sneakers?|trainers?|runners?)\b/, 'sneaker'],
  [/\b(hoodies?|sweatshirts?|jumpers?)\b/, 'hoodie'],
  [/\b(jackets?|coats?)\b/, 'jacket'],
  [/\b(jeans|denim)\b/, 'denim'],
  [/\b(t-?shirts?|tees?)\b/, 'tee'],
  [/\b(backpacks?|bags?)\b/, 'backpack'],
  [/\b(bottles?|flasks?)\b/, 'bottle'],
  [/\b(dumbbells?|weights?)\b/, 'dumbbell'],
  [/\b(yoga|mats?)\b/, 'yoga'],
  [/\b(blenders?|smoothies?)\b/, 'blender'],
  [/\b(mixers?|baking)\b/, 'mixer'],
  [/\b(mugs?|cups?)\b/, 'cup'],
  [/\b(knives|knife)\b/, 'knife'],
  [/\b(lamps?|lights?)\b/, 'lamp'],
  [/\b(sofas?|couch(es)?)\b/, 'sofa'],
  [/\b(chairs?|stools?)\b/, 'chair'],
];

/**
 * Turns a natural-language search like "running shoes under 150" into a keyword
 * and an optional maximum price. Plain keywords pass through unchanged.
 */
export function parseSearch(text: string): { query: string; maxPrice?: number } {
  const raw = text.trim();
  if (!raw) return { query: '' };
  const lower = raw.toLowerCase();

  let maxPrice: number | undefined;
  const price = lower.match(/(?:under|below|less than|max|<)\s*[$₹€£]?\s*(\d+(?:\.\d+)?)/);
  if (price) maxPrice = Number(price[1]);

  // Short queries are treated as plain keywords.
  if (raw.split(/\s+/).length <= 2 && !price) return { query: raw };

  for (const [pattern, keyword] of SYNONYMS) {
    if (pattern.test(lower)) {
      // "chair" also matches "stool"; keep the more specific word the shopper typed.
      if (keyword === 'chair' && /\bstools?\b/.test(lower)) return { query: 'stool', maxPrice };
      return { query: keyword, maxPrice };
    }
  }

  const stop = new Set(['find', 'show', 'me', 'i', 'want', 'need', 'a', 'an', 'the', 'some', 'for', 'with', 'good', 'best', 'cheap', 'under', 'below', 'less', 'than', 'max', 'please']);
  const words = lower.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w && !stop.has(w));
  return { query: words.slice(-1)[0] || '', maxPrice };
}

export const ORDER_STEPS = ['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'] as const;

export function orderBadge(status: string): string {
  switch (status) {
    case 'DELIVERED':
    case 'COMPLETED':
      return 'badge-success';
    case 'CANCELLED':
    case 'REFUNDED':
    case 'RETURNED':
      return 'badge-danger';
    case 'SHIPPED':
      return 'badge-info';
    case 'PENDING':
      return 'badge-warning';
    default:
      return 'badge-neutral';
  }
}

export function titleCase(status: string): string {
  return status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ');
}

export function formatDate(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
