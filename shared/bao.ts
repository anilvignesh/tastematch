import { canEat, match } from './match.ts';
import type { Axis, Course, Dish, Passport } from './types.ts';
import { AXES } from './types.ts';

/** What Bao understood from a spoken or typed wish. Every field is optional. */
export interface Wish {
  veg?: boolean;
  maxHeat?: number;
  minHeat?: number;
  want: Axis[];
  avoid: Axis[];
  maxPrice?: number;
  course?: Course;
  light?: boolean;
  chips: string[];
}

const WORDS: [RegExp, Axis][] = [
  [/spic|hot|fiery|chilli|chili|masala|kick/, 'spicy'], [/sweet|dessert|sugar/, 'sweet'], [/savou?ry|umami|rich|meaty|hearty/, 'umami'],
  [/tang|sour|zing|lemony|citrus|fresh/, 'tangy'], [/smok|grill|tandoor|char|bbq|barbecue/, 'smoky'], [/cream|butter|milky|silky|comfort|mild gravy/, 'creamy'],
];
const COURSES: [RegExp, Course][] = [
  [/starter|snack|appeti|small plate|nibble/, 'Starters'], [/main|curry|gravy/, 'Mains'], [/rice|biryani|pulao/, 'Rice'],
  [/bread|naan|roti|paratha/, 'Breads'], [/dessert|sweet dish|after/, 'Desserts'], [/drink|cooler|lassi|cocktail|beverage|sip/, 'Drinks'],
];
const AXIS_CHIP: Record<Axis, string> = { spicy: 'Spicy', sweet: 'Sweet', umami: 'Savoury', tangy: 'Tangy', smoky: 'Smoky', creamy: 'Creamy' };

/** Turns "something creamy, not too spicy, veg under 300" into filters. Pure and forgiving: unknown words are ignored. */
export function parseWish(text: string): Wish {
  const s = ` ${text.toLowerCase().replace(/[^a-z0-9₹ ]+/g, ' ')} `;
  const w: Wish = { want: [], avoid: [], chips: [] };
  if (/\b(veg|vegetarian|no meat|paneer)\b/.test(s) && !/non ?veg/.test(s)) w.veg = true;
  const negSpicy = /(not|no|less|without|isn t|nothing) (too |very |that |so )?(spic|hot)|\bmild\b/.test(s);
  if (negSpicy) w.maxHeat = 1;
  else if (/(very|really|super|extra) (spic|hot)|fire/.test(s)) w.minHeat = 2;
  for (const [re, axis] of WORDS) {
    const neg = new RegExp(`(not|no|less|without|nothing) (too |very |that |so )?\\w*(${re.source})`).test(s);
    if (neg) w.avoid.push(axis);
    else if (re.test(s) && !(axis === 'spicy' && negSpicy)) w.want.push(axis);
  }
  const price = s.match(/(under|below|less than|within|max|upto|up to) ₹? ?(\d{2,4})/);
  if (price) w.maxPrice = Number(price[2]);
  for (const [re, c] of COURSES) if (re.test(s)) { w.course = c; break; }
  if (/\b(light|healthy|not heavy|small)\b/.test(s)) w.light = true;
  if (w.veg) w.chips.push('Veg');
  if (w.maxHeat !== undefined) w.chips.push('Not spicy');
  if (w.minHeat !== undefined) w.chips.push('Extra spicy');
  w.chips.push(...w.want.filter((a) => !(a === 'spicy' && w.minHeat)).map((a) => AXIS_CHIP[a]));
  w.chips.push(...w.avoid.filter((a) => a !== 'spicy').map((a) => `Not ${AXIS_CHIP[a].toLowerCase()}`));
  if (w.course) w.chips.push(w.course);
  if (w.light) w.chips.push('Light');
  if (w.maxPrice) w.chips.push(`Under ₹${w.maxPrice}`);
  return w;
}

export const isEmptyWish = (w: Wish) => w.chips.length === 0;

/** Dishes ranked for a wish, inside the person's own diet and allergy rules. */
export function rankForWish(p: Passport, w: Wish, menu: Dish[]): { dish: Dish; score: number; why: string }[] {
  return menu
    .filter((d) => canEat(p, d))
    .filter((d) => (w.veg ? d.diet === 'veg' : true))
    .filter((d) => (w.maxHeat !== undefined ? d.heat <= w.maxHeat : true))
    .filter((d) => (w.minHeat !== undefined ? d.heat >= w.minHeat : true))
    .filter((d) => (w.maxPrice ? d.price <= w.maxPrice : true))
    .filter((d) => (w.course ? d.course === w.course : !['Breads', 'Rice', 'Drinks'].includes(d.course) && (d.course !== 'Desserts' || w.want.includes('sweet'))))
    .filter((d) => (w.light ? d.tags.includes('Light') || d.taste.creamy < 0.5 : true))
    .map((d) => {
      const wishFit = w.want.length ? w.want.reduce((s, a) => s + d.taste[a], 0) / w.want.length : 0.5;
      const avoidHit = w.avoid.length ? w.avoid.reduce((s, a) => s + d.taste[a], 0) / w.avoid.length : 0;
      const score = Math.round(Math.max(5, Math.min(99, 0.55 * wishFit * 100 + 0.45 * match(p, d) - avoidHit * 40)));
      const strong = AXES.filter((a) => w.want.includes(a) && d.taste[a] >= 0.5).map((a) => AXIS_CHIP[a].toLowerCase());
      const why = strong.length ? `${cap(strong.join(' and '))}, as you asked` : w.maxPrice ? `Fits your ₹${w.maxPrice} budget` : 'Matches your passport';
      return { dish: d, score, why };
    })
    .sort((a, b) => b.score - a.score || a.dish.price - b.dish.price);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
