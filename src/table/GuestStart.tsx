import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { buildPassport, simulateOrders } from '../../shared/imports.ts';
import { allergensFor } from '../../shared/match.ts';
import { RESTAURANT } from '../../shared/menu.ts';
import type { Allergen, DietChoice, Passport } from '../../shared/types.ts';
import { loginGuest } from '../lib/account.ts';
import { buzz } from '../lib/feedback.ts';
import { Bao } from '../ui/Bao.tsx';
import { Emoji, type EmojiName } from '../ui/Emoji.tsx';
import { Chip, Screen } from '../ui/bits.tsx';
import BlurText from '../ui/reactbits/BlurText.tsx';

/** Four ready-made tastes, so a judge scanning the QR is at the table in two taps. Sample data. */
const PRESETS: { emoji: EmojiName; title: string; line: string; seed: string; diet: DietChoice; heat: number }[] = [
  { emoji: 'hot_pepper', title: 'Bring the heat', line: 'Spicy, smoky, non-veg', seed: 'arjun-3', diet: 'Non-veg', heat: 3 },
  { emoji: 'butter', title: 'Comfort food', line: 'Creamy, mild, veg', seed: 'naomi', diet: 'Veg', heat: 1 },
  { emoji: 'lemon', title: 'Fresh and tangy', line: 'Zingy, light, veg', seed: 'tang-9', diet: 'Veg', heat: 2 },
  { emoji: 'shortcake', title: 'Sweet tooth', line: 'Desserts first, anything goes', seed: 'sweet-4', diet: 'Non-veg', heat: 1 },
];

const ALLERGENS: Allergen[] = ['nuts', 'peanuts', 'shellfish', 'dairy', 'gluten', 'egg', 'soy'];

export function GuestStart({ code, onFull, onPick }: { code: string; onFull: () => void; onPick: (p: Passport) => void }) {
  const reduce = useReducedMotion();
  const [name, setName] = useState('');
  // Optional food rules. They always win over the vibe: a vibe is a taste, not a diet.
  const [diet, setDiet] = useState<'Veg' | 'Jain' | null>(null);
  const [allergies, setAllergies] = useState<Allergen[]>([]);
  const pick = (i: number) => {
    const pr = PRESETS[i];
    const p: Passport = buildPassport({ name: name.trim() || 'Guest', orders: simulateOrders(pr.seed, ['Zomato', 'Swiggy']), diet: diet ?? pr.diet, allergies, heatMax: pr.heat, sources: [] });
    buzz('success');
    loginGuest(p);
    onPick(p);
  };
  return (
    <Screen>
      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <Bao mood="happy" size={110} />
        <div className="eyebrow">Table {code} · {RESTAURANT.name}</div>
        <h1 className="font-display text-[30px] leading-[1.02]"><BlurText text="Join the table" animateBy="words" trigger="load" className="justify-center" /></h1>
        <p className="text-[17px] font-semibold text-sub">What's your vibe tonight?</p>
      </div>
      <label className="mt-5 block">
        <span className="mb-1.5 block text-[14px] font-semibold">Your first name <span className="font-normal text-sub">(optional)</span></span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="given-name" placeholder="Guest" className="h-13 h-[52px] w-full rounded-2xl border border-line bg-card px-4 text-[17px] outline-none focus:border-forest" />
      </label>
      <div className="mt-4" role="group" aria-label="Food rules, optional">
        <span className="mb-1.5 block text-[14px] font-semibold">Any food rules? <span className="font-normal text-sub">(optional)</span></span>
        <div className="flex flex-wrap gap-2">
          {(['Veg', 'Jain'] as const).map((d) => <Chip key={d} active={diet === d} tone="forest" onClick={() => { const next = diet === d ? null : d; setDiet(next); setAllergies((xs) => xs.filter((x) => allergensFor(next ?? 'Non-veg', ALLERGENS).includes(x))); }}>{d}</Chip>)}
          {allergensFor(diet ?? 'Non-veg', ALLERGENS).map((a) => <Chip key={a} active={allergies.includes(a)} tone="chilli" onClick={() => setAllergies(allergies.includes(a) ? allergies.filter((x) => x !== a) : [...allergies, a])}>No {a}</Chip>)}
        </div>
      </div>
      <p className="mt-4 text-[14px] font-semibold">Pick a vibe to join</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {PRESETS.map((p, i) => (
          <motion.button key={p.title} type="button" onClick={() => pick(i)} whileTap={{ scale: 0.96 }} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className="flex flex-col items-start gap-2 rounded-[24px] border-2 border-line bg-card p-4 text-left shadow-[0_6px_0_#3A2E25] hover:border-forest active:translate-y-1 active:shadow-[0_2px_0_#3A2E25]">
            <Emoji name={p.emoji} size={64} />
            <span className="font-display text-[21px] leading-[1.05]">{p.title}</span>
            <span className="text-[12px] font-semibold text-sub">{diet ? p.line.replace(/non-veg/i, diet.toLowerCase()) : p.line}</span>
          </motion.button>
        ))}
      </div>
      <button type="button" onClick={onFull} className="mt-5 min-h-11 w-full text-[15px] font-semibold text-forest underline underline-offset-4">Build my real passport</button>
      <p className="mt-1 text-center text-[12px] text-sub">Sample tastes</p>
    </Screen>
  );
}
