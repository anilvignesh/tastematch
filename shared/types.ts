/** The six taste axes every dish and every passport is described on, each 0 to 1. */
export const AXES = ['spicy', 'sweet', 'umami', 'tangy', 'smoky', 'creamy'] as const;
export type Axis = (typeof AXES)[number];
export type Taste = Record<Axis, number>;

export type Course = 'Starters' | 'Mains' | 'Breads' | 'Rice' | 'Desserts' | 'Drinks';
export type Diet = 'veg' | 'egg' | 'nonveg';
export type Allergen = 'dairy' | 'gluten' | 'nuts' | 'peanuts' | 'shellfish' | 'egg' | 'soy';
export type DietChoice = 'Veg' | 'Egg' | 'Non-veg' | 'Jain';

export interface Dish {
  id: number;
  name: string;
  course: Course;
  desc: string;
  price: number;
  diet: Diet;
  jain: boolean;
  allergens: Allergen[];
  /** 0 none … 3 hot */
  heat: 0 | 1 | 2 | 3;
  taste: Taste;
  /** What it smells like, strongest first, and how strong (1 to 3). */
  aroma: string[];
  aromaStrength: 1 | 2 | 3;
  serves: number;
  prep: number;
  /** What diners say (sample data). */
  rating: number;
  reorder: number;
  tags: string[];
  reviews: string[];
  /** Illustration: bowl colour, sauce colour, garnish colour, plate style. */
  art: { sauce: string; garnish: string; style: 'bowl' | 'plate' | 'glass' | 'bread' | 'skewer' };
}

/** A person's food passport: their taste DNA plus the rules that always apply to them. */
export interface Passport {
  name: string;
  diet: DietChoice;
  allergies: Allergen[];
  /** Highest heat they enjoy, 0 to 3. */
  heatMax: number;
  dna: Taste;
  cuisines: { name: string; share: number }[];
  /** How adventurous, 0 to 100. */
  explorer: number;
  persona: string;
  /** Dish names they order most, from their imports. */
  favourites: string[];
  sources: string[];
  orders: number;
}
