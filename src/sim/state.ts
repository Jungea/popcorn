import { CONFIG } from '../config';

export type Hand =
  | { kind: 'none' }
  | { kind: 'corn'; count: number }
  | { kind: 'popcorn'; count: number };

// stored: 가열기에 완성돼 쌓여 있는 팝콘 수. 가열 중에도 쌓여 있을 수 있다.
export interface Heater {
  stored: number;
  cooking: { corn: number; remaining: number; total: number } | null;
}

export interface Stalk {
  id: number;
  corn: number;
}

export interface Levels {
  pocket: number;
  heat: number;
  price: number;
}

export interface GameState {
  money: number;
  levels: Levels;
  stalks: Stalk[];
  hand: Hand;
  heater: Heater;
}

export function createState(): GameState {
  return {
    money: 0,
    levels: { pocket: 0, heat: 0, price: 0 },
    stalks: Array.from({ length: CONFIG.field.stalkCount }, (_, id) => ({
      id,
      corn: CONFIG.field.cornPerStalk,
    })),
    hand: { kind: 'none' },
    heater: { stored: 0, cooking: null },
  };
}

export function pocketCapacity(s: GameState): number {
  return CONFIG.pocket.baseSlots + s.levels.pocket * CONFIG.upgrades.pocket.addSlots;
}

export function heatSeconds(s: GameState): number {
  return CONFIG.heater.baseSeconds * Math.pow(CONFIG.upgrades.heat.timeMultiplier, s.levels.heat);
}

export function popcornPrice(s: GameState): number {
  return CONFIG.sell.pricePerPopcorn * Math.pow(CONFIG.upgrades.price.priceMultiplier, s.levels.price);
}

export function remainingCorn(s: GameState): number {
  return s.stalks.reduce((sum, st) => sum + st.corn, 0);
}
