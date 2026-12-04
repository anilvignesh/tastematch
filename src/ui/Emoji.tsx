/** Microsoft Fluent Emoji 3D (MIT), served from /emoji. Decorative unless a label is given. */
export type EmojiName = 'hot_pepper' | 'fire' | 'lemon' | 'herb' | 'garlic' | 'butter' | 'glass_of_milk' | 'mango' | 'rose' | 'coconut' | 'onion' | 'salt' | 'shortcake' | 'steaming_bowl' | 'cherry_blossom' | 'leafy_green' | 'party_popper' | 'trophy' | 'sparkles' | 'fork_and_knife_with_plate' | 'chopsticks' | 'compass' | 'red_heart' | 'cooking' | 'bread' | 'tropical_drink' | 'bell' | 'crown' | 'grapes';

export function Emoji({ name, size = 24, label, className = '' }: { name: EmojiName; size?: number; label?: string; className?: string }) {
  return <img src={`/emoji/${name}_3d.png`} width={size} height={size} alt={label ?? ''} aria-hidden={label ? undefined : true} className={`inline-block shrink-0 select-none ${className}`} draggable={false} loading="lazy" />;
}

const AROMA: [RegExp, EmojiName][] = [
  [/charcoal|char|smok|tandoor|grill/, 'fire'], [/chilli|chili|pepper/, 'hot_pepper'], [/lemon|lime|kokum|citrus|amchur|tamarind/, 'lemon'],
  [/mint|coriander|curry leaf|herb|methi|fenugreek|spinach|bay|spring onion|green/, 'herb'], [/garlic/, 'garlic'], [/butter|ghee|cream|milk|dough/, 'butter'],
  [/mango|guava/, 'mango'], [/rose/, 'rose'], [/coconut/, 'coconut'], [/onion/, 'onion'], [/saffron|cardamom|clove|fennel|cumin|ajwain|carom|masala|spice|tea/, 'cherry_blossom'],
  [/sugar|syrup|sweet/, 'shortcake'], [/whisky|tequila|soy|mustard/, 'grapes'], [/salt|sea/, 'salt'],
];
export const aromaEmoji = (word: string): EmojiName => AROMA.find(([re]) => re.test(word.toLowerCase()))?.[1] ?? 'sparkles';

export const PERSONA_EMOJI: Record<string, EmojiName> = {
  'Fire Chaser': 'hot_pepper', 'Sweet Tooth': 'shortcake', 'Umami Hunter': 'steaming_bowl', 'Tang Seeker': 'lemon', 'Smoke Lover': 'fire', 'Creamy Comforter': 'butter',
};
export const personaEmoji = (p: string): EmojiName => PERSONA_EMOJI[p] ?? 'fork_and_knife_with_plate';
