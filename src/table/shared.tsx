import { buildPassport, simulateOrders } from '../../shared/imports.ts';
import type { MemberView } from '../../shared/protocol.ts';
import type { Passport } from '../../shared/types.ts';
import { PALETTE } from '../ui/Radar.tsx';

/** Demo friends so one phone can show a full table. Sample data, clearly labelled in the UI. */
export const DEMO_FRIENDS: Passport[] = [
  buildPassport({ name: 'Naomi', orders: simulateOrders('naomi', ['Zomato', 'Swiggy']), diet: 'Veg', allergies: ['nuts'], heatMax: 1, sources: ['Zomato', 'Swiggy'] }),
  buildPassport({ name: 'Arjun', orders: simulateOrders('arjun-3', ['Zomato', 'Swiggy']), diet: 'Non-veg', allergies: [], heatMax: 3, sources: ['Swiggy'] }),
  buildPassport({ name: 'Priya', orders: simulateOrders('priya-7', ['Zomato']), diet: 'Jain', allergies: [], heatMax: 1, sources: ['Zomato'] }),
  buildPassport({ name: 'Kabir', orders: simulateOrders('kabir-2', ['Swiggy', 'Gmail']), diet: 'Egg', allergies: ['shellfish'], heatMax: 2, sources: ['Swiggy', 'Gmail'] }),
];

export const colorOf = (members: MemberView[], id: string) => PALETTE[Math.max(0, members.findIndex((m) => m.id === id)) % PALETTE.length];

/** A member's passport, rebuilt from the table view, for scoring on this phone (Ask Bao). */
export const passportOf = (m: MemberView): Passport => ({
  name: m.id, diet: m.diet, allergies: m.allergies, heatMax: m.heatMax, dna: m.dna, explorer: m.explorer, persona: m.persona, favourites: m.favourites, cuisines: [], sources: [], orders: 0,
});

export function Avatar({ name, color, size = 40, dim = false }: { name: string; color: string; size?: number; dim?: boolean }) {
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full font-display font-semibold text-card" style={{ width: size, height: size, background: color, fontSize: size * 0.44, opacity: dim ? 0.5 : 1 }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
