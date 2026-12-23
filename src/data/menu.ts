// Venue + menu data for the Al Nassr vs. Al Riyadh DEMO event.
//
// SAMPLE EVENT: neither club, the stadium nor its caterers have supplied any of
// this. The fixture is the published one; the menu, prices and fees are ours
// (see the notes below) and must be replaced before taking a real order.
//
// Earlier versions: URI vs. La Salle (Pam's Grill, zone map, live payments) is
// on branch `uri-soccer` / tag `uri-soccer-v1`; NYC Tech Week is `nyc-tech-week`.
//
// In production this would be fetched from Supabase (per-venue menu tables).
// The shape mirrors a denormalized API response so swapping the source is a
// one-file change.
import type { MenuItem, Restaurant, Seat, TintKey, Venue, Zone } from '../types'

export const VENUE: Venue = {
  home: { name: 'Al Nassr', logo: '/assets/al-nassr-logo.svg' },
  away: { name: 'Al Riyadh', logo: '/assets/al-riyadh-logo.png' },
  event: 'Saudi Pro League · Round 19',
  // Listed as 15:05 UTC (FotMob, Sofascore; checked 2026-12-22) = 18:05 in
  // Riyadh (UTC+3, no daylight saving). Re-check: the league moves kickoffs.
  date: 'Fri, Jan 15, 2027 · 6:05 PM Saudi time',
  place: 'Al-Awwal Park, Riyadh',
  seating: 'numbered',
}

/**
 * DEMO ONLY: the seat shown when the link has no seat in it, standing in for a
 * scanned QR code. Set to null for a real event so guests are asked instead.
 */
export const DEMO_SEAT: Seat | null = { section: 'G12', row: '10', seat: '19' }

// ── Money ────────────────────────────────────────────────────
export const CURRENCY: string = 'SAR'

// The payment function charges US DOLLARS and routes the food money to Pam's
// Grill, so live checkout is only allowed for USD events. Any other currency
// runs the demo checkout: no card is asked for and nothing is charged.
export const LIVE_PAYMENTS = CURRENCY === 'USD'

/** Placeholder fees. Saudi menu prices are shown with 15% VAT already in them. */
export const FEES = { serviceRate: 0.105, delivery: 7.5, taxRate: 0, taxNote: 'Prices include 15% VAT' }

export const money = (n: number): string => `${CURRENCY} ${n.toFixed(2)}`

// ── Zone map (not used by this event) ────────────────────────
// Kept for unnumbered venues: set VENUE.seating to 'zones' to bring the map
// (screens/ZonePicker.tsx) back. These are the URI Soccer Complex's zones.
export const ZONES: Zone[] = [
  { id: 'A0', label: 'Section A0', detail: 'South bleachers', kind: 'bleacher' },
  { id: 'A1', label: 'Section A1', detail: 'South bleachers', kind: 'bleacher' },
  { id: 'A2', label: 'Section A2', detail: 'South bleachers', kind: 'bleacher' },
  { id: 'A3', label: 'Section A3', detail: 'South bleachers', kind: 'bleacher' },
  { id: 'A4', label: 'Section A4', detail: 'South bleachers', kind: 'bleacher' },
  { id: 'B', label: 'Zone B', detail: 'North sideline', kind: 'standing' },
  { id: 'C', label: 'Zone C', detail: 'East end', kind: 'standing' },
  { id: 'D', label: 'Zone D', detail: 'West end', kind: 'standing' },
]

export const zoneById = (id: string | null): Zone | null => ZONES.find((z) => z.id === id) ?? null

/** The delivery destination written to `orders.seat` for a picked zone. */
export function seatForZone(z: Zone): Seat {
  return { section: z.id, row: '', seat: '', zone: z.id, label: z.label, detail: z.detail }
}

// ── The one restaurant ───────────────────────────────────────
export const RESTAURANT: Restaurant = {
  id: 'al-awwal-park-kitchen',
  name: 'Stadium Kitchen',
  loc: 'Main concourse',
  blurb: 'Al-Awwal Park · Sample menu',
  logo: '', // no logo → monogram
}

// soft tinted tiles behind each emoji (cohesive, brand-adjacent pastels)
export const TINTS: Record<TintKey, string> = {
  peach: 'linear-gradient(135deg,#FFE9D6,#FFD9BC)',
  butter: 'linear-gradient(135deg,#FFF3CF,#FFE8A8)',
  mint: 'linear-gradient(135deg,#D8F3E4,#BCEBD2)',
  sky: 'linear-gradient(135deg,#DCF1FA,#BFE4F4)',
  grape: 'linear-gradient(135deg,#E7E0FB,#D4C8F5)',
  rose: 'linear-gradient(135deg,#FFE1E6,#FFC9D3)',
  navy: 'linear-gradient(135deg,#0E3F5E,#072E48)',
  slate: 'linear-gradient(135deg,#E9EEF3,#D7E0E9)',
}

// SAMPLE MENU. No food menu or price list is published for Al-Awwal Park. The
// range follows what guides describe at Saudi grounds (shawarma, burgers,
// sambousek, kabsa, mutabbaq, Arabic coffee, soft drinks). Items, descriptions
// and SAR prices are estimates — replace with the caterer's own list.
export const SECTIONS = ['Shawarma & Wraps', 'Burgers', 'Saudi Favourites', 'Sides & Snacks', 'Sweets', 'Drinks'] as const

const item = (
  id: string,
  section: (typeof SECTIONS)[number],
  name: string,
  price: number,
  emoji: string,
  tint: TintKey,
  etaMin: number,
  desc: string,
  extra: Partial<MenuItem> = {},
): MenuItem => ({ id, section, name, price, emoji, tint, etaMin, desc, tag: null, options: null, addons: [], ...extra })

const choice = (label: string, names: string[]): Partial<MenuItem> => ({
  options: { label, required: true, choices: names.map((name) => ({ name, d: 0 })) },
})

export const MENU: MenuItem[] = [
  // ── Shawarma & Wraps
  item('sa-chicken-shawarma', 'Shawarma & Wraps', 'Chicken Shawarma', 18, '🌯', 'butter', 8,
    'Spiced chicken, garlic sauce and pickles in warm flatbread.', choice('Choose your spice', ['Regular', 'Spicy'])),
  item('sa-beef-shawarma', 'Shawarma & Wraps', 'Beef Shawarma', 20, '🌯', 'rose', 8,
    'Sliced beef, tahini, onion and parsley in warm flatbread.', choice('Choose your spice', ['Regular', 'Spicy'])),
  item('sa-shawarma-plate', 'Shawarma & Wraps', 'Chicken Shawarma Plate', 32, '🍽️', 'peach', 10,
    'Cut shawarma with fries, garlic sauce and pickles.'),
  item('sa-falafel-wrap', 'Shawarma & Wraps', 'Falafel Wrap', 15, '🧆', 'mint', 8,
    'Crisp falafel, salad and tahini in warm flatbread.'),
  // ── Burgers
  item('sa-beef-burger', 'Burgers', 'Classic Beef Burger', 28, '🍔', 'butter', 12,
    'Grilled beef patty with lettuce, tomato and house sauce.'),
  item('sa-cheeseburger', 'Burgers', 'Cheeseburger', 30, '🍔', 'butter', 12, 'Our beef burger with melted cheese.'),
  item('sa-chicken-burger', 'Burgers', 'Crispy Chicken Burger', 28, '🍗', 'peach', 12,
    'Crispy fried chicken with slaw and mayo.', choice('Choose your spice', ['Regular', 'Spicy'])),
  // ── Saudi Favourites
  item('sa-kabsa-box', 'Saudi Favourites', 'Chicken Kabsa Box', 35, '🍛', 'peach', 10,
    'Spiced long-grain rice with roast chicken, boxed for your seat.'),
  item('sa-beef-sambousek', 'Saudi Favourites', 'Beef Sambousek', 15, '🥟', 'butter', 7,
    'Three crisp pastries filled with spiced minced beef.'),
  item('sa-cheese-sambousek', 'Saudi Favourites', 'Cheese Sambousek', 14, '🥟', 'butter', 7,
    'Three crisp pastries filled with cheese.'),
  item('sa-mutabbaq', 'Saudi Favourites', 'Beef Mutabbaq', 22, '🫓', 'rose', 10,
    'Thin folded pastry stuffed with minced beef, egg and onion.'),
  // ── Sides & Snacks
  item('sa-fries', 'Sides & Snacks', 'Fries', 12, '🍟', 'butter', 7, 'Crispy golden fries.'),
  item('sa-popcorn', 'Sides & Snacks', 'Popcorn', 14, '🍿', 'sky', 4, 'Freshly popped, lightly salted.'),
  // ── Sweets
  item('sa-luqaimat', 'Sweets', 'Luqaimat', 18, '🍯', 'peach', 8, 'Hot golden dumplings with date syrup.'),
  item('sa-baklava', 'Sweets', 'Baklava', 18, '🍮', 'butter', 4, 'Layered pastry with nuts and syrup. Contains nuts.'),
  // ── Drinks
  item('sa-arabic-coffee', 'Drinks', 'Arabic Coffee', 10, '☕', 'butter', 4, 'Light-roast coffee with cardamom.'),
  item('sa-karak', 'Drinks', 'Karak Tea', 8, '🫖', 'peach', 4, 'Strong tea with milk and cardamom.'),
  item('sa-soft-drink', 'Drinks', 'Soft Drink', 8, '🥤', 'sky', 3, 'An ice-cold can.',
    choice('Choose your drink', ['Cola', 'Diet Cola', 'Lemon-Lime', 'Orange'])),
  item('sa-laban', 'Drinks', 'Laban', 6, '🥛', 'slate', 3, 'Chilled drinking yogurt.'),
  item('sa-water', 'Drinks', 'Water', 3, '💧', 'sky', 3, 'A chilled bottle of water.'),
]

export const ALLERGENS = ['Gluten Free', 'Nut Free', 'Dairy Free', 'Vegetarian', 'Vegan']

/** "~7–12 min" across the menu, for the restaurant header. */
export function etaRange(): string {
  const mins = MENU.map((m) => m.etaMin)
  return `~${Math.min(...mins)}–${Math.max(...mins)} min`
}

// ── Dietary tags (drives the dietary filter) ─────────────────
// CONSERVATIVE PLACEHOLDERS — only obvious cases are tagged, and nothing is
// tagged Nut Free. Confirm every tag with the caterer before real use.
const PLAIN_DRINK = ['Gluten Free', 'Dairy Free', 'Vegetarian', 'Vegan']
const DIET: Record<string, string[]> = {
  'sa-falafel-wrap': ['Vegetarian'],
  'sa-cheese-sambousek': ['Vegetarian'],
  'sa-fries': ['Vegetarian'],
  'sa-popcorn': ['Vegetarian'],
  'sa-luqaimat': ['Vegetarian'],
  'sa-baklava': ['Vegetarian'],
  'sa-karak': ['Vegetarian'],
  'sa-laban': ['Vegetarian'],
  'sa-arabic-coffee': PLAIN_DRINK,
  'sa-soft-drink': PLAIN_DRINK,
  'sa-water': PLAIN_DRINK,
}

export function dietFor(id: string): string[] {
  return DIET[id] ?? []
}
