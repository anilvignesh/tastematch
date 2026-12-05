/** One studio photo per dish, in public/media/j. */
const DISHES = ['Paneer Tikka', 'Hara Bhara Kebab', 'Masala Peanut Chaat', 'Chilli Paneer', 'Dal Makhani', 'Palak Paneer', 'Jain Veg Kurma', 'Chole Masala', 'Jeera Rice', 'Veg Pulao', 'Laccha Paratha', 'Garlic Naan', 'Butter Naan', 'Tandoori Roti', 'Rasmalai', 'Mango Kulfi', 'Gulab Jamun', 'Fruit Chaat Sorbet', 'Masala Chaas', 'Mango Lassi', 'Kokum Cooler', 'Spicy Guava Margarita',
  'Tandoori Chicken', 'Amritsari Fish', 'Prawn Koliwada', 'Butter Chicken', 'Mutton Rogan Josh', 'Goan Prawn Curry', 'Egg Curry', 'Chicken Dum Biryani', 'Masala Whisky Sour'];
const slug = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, '-');

/** Photo per dish name. A dish not listed uses drawn art. */
export const PHOTOS: Record<string, string> = Object.fromEntries(DISHES.map((n) => [n, `/media/j/${slug(n)}.jpg`]));
