import { CONFIG } from '../config';

// 팝콘은 알 단위로 센다. 옥수수 1개 = CONFIG.corn.kernels알.
export type Hand =
  | { kind: 'none' }
  | { kind: 'corn'; count: number }
  | { kind: 'popcorn'; kernels: number };

export type Heater =
  | { status: 'idle' }
  | { status: 'cooking'; corn: number; remaining: number; total: number }
  | { status: 'done'; kernels: number };

export interface Stalk {
  id: number;
  corn: number;
}

// 바닥에 버려진 옥수수 더미
export interface GroundCorn {
  id: number;
  x: number;
  z: number;
  count: number;
}

export interface Levels {
  hand: number; // 옥수수를 드는 그릇 단계
  heat: number;
  price: number;
}

export interface GameState {
  money: number;
  levels: Levels;
  stalks: Stalk[];
  hand: Hand;
  heater: Heater;
  box: number; // 팝콘 박스에 모인 팝콘(알)
  soldKernels: number; // 지금까지 판 팝콘(알)
  ground: GroundCorn[];
  nextGroundId: number;
}

/** 옥수수대 개수 = 열 x 행 */
export function stalkCount(): number {
  return CONFIG.field.columns * CONFIG.field.rows;
}

export function createState(): GameState {
  return {
    money: 0,
    levels: { hand: 0, heat: 0, price: 0 },
    stalks: Array.from({ length: stalkCount() }, (_, id) => ({
      id,
      corn: CONFIG.field.cornPerStalk,
    })),
    hand: { kind: 'none' },
    heater: { status: 'idle' },
    box: 0,
    soldKernels: 0,
    ground: [],
    nextGroundId: 1,
  };
}

export function maxHandLevel(): number {
  return CONFIG.hands.length - 1;
}

function handTier(s: GameState): { name: string; capacity: number } {
  return CONFIG.hands[Math.min(s.levels.hand, maxHandLevel())];
}

/** 옥수수를 드는 그릇의 이름과 크기(옥수수 개수) */
export function handName(s: GameState): string {
  return handTier(s).name;
}
export function handCapacity(s: GameState): number {
  return handTier(s).capacity;
}

/** 종이컵 크기(알) */
export function cupCapacity(): number {
  return CONFIG.cup.capacityKernels;
}

export function heatSeconds(s: GameState): number {
  return CONFIG.heater.baseSeconds * Math.pow(CONFIG.upgrades.heat.timeMultiplier, s.levels.heat);
}

/** 옥수수 1개분(알 전부)을 팔 때 받는 돈 */
export function cornPrice(s: GameState): number {
  return CONFIG.sell.pricePerCorn * Math.pow(CONFIG.upgrades.price.priceMultiplier, s.levels.price);
}

export function totalCorn(): number {
  return stalkCount() * CONFIG.field.cornPerStalk;
}

/** 옥수수대에 아직 달려 있는 옥수수 */
export function remainingCorn(s: GameState): number {
  return s.stalks.reduce((sum, st) => sum + st.corn, 0);
}

/** 지금까지 옥수수대에서 딴 옥수수(버린 것, 가열한 것 포함) */
export function harvestedCorn(s: GameState): number {
  return totalCorn() - remainingCorn(s);
}

/** 판 팝콘을 옥수수 개수로 환산한 값 (알 / 옥수수 1개의 알 수) */
export function soldCorn(s: GameState): number {
  return s.soldKernels / CONFIG.corn.kernels;
}

/** 엔딩: 밭의 옥수수를 전부 팝콘으로 만들어 판매까지 마쳤다 */
export function isEnded(s: GameState): boolean {
  return s.soldKernels >= totalCorn() * CONFIG.corn.kernels;
}
