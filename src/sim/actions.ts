import { CONFIG } from '../config';
import {
  GameState,
  Levels,
  cornPrice,
  cupCapacity,
  handCapacity,
  heatSeconds,
  maxHandLevel,
} from './state';

// 모든 행동은 실패 이유(문자열)를 돌려주고, 성공하면 null을 돌려준다.
export type Result = string | null;

// ---- 밭 ----

export function harvest(s: GameState, stalkId: number): Result {
  const stalk = s.stalks.find((st) => st.id === stalkId);
  if (!stalk || stalk.corn <= 0) return '이 옥수수대에는 옥수수가 없다';
  if (s.hand.kind === 'popcorn') return '팝콘을 들고 있어서 옥수수를 못 든다';
  const have = s.hand.kind === 'corn' ? s.hand.count : 0;
  if (have >= handCapacity(s)) return `더 들 수 없다 (${handCapacity(s)}개까지)`;
  stalk.corn -= 1;
  s.hand = { kind: 'corn', count: have + 1 };
  return null;
}

// ---- 바닥에 버리기와 줍기 ----

export function dropCorn(s: GameState, x: number, z: number): Result {
  if (s.hand.kind !== 'corn') return '버릴 옥수수가 없다';
  const near = s.ground.find((g) => Math.hypot(g.x - x, g.z - z) < 0.9);
  if (near) near.count += s.hand.count;
  else s.ground.push({ id: s.nextGroundId++, x, z, count: s.hand.count });
  s.hand = { kind: 'none' };
  return null;
}

export function pickupGround(s: GameState, groundId: number): Result {
  const pile = s.ground.find((g) => g.id === groundId);
  if (!pile) return '주울 옥수수가 없다';
  if (s.hand.kind === 'popcorn') return '팝콘을 들고 있어서 옥수수를 못 든다';
  const have = s.hand.kind === 'corn' ? s.hand.count : 0;
  const space = handCapacity(s) - have;
  if (space <= 0) return `더 들 수 없다 (${handCapacity(s)}개까지)`;
  const take = Math.min(space, pile.count);
  pile.count -= take;
  if (pile.count <= 0) s.ground = s.ground.filter((g) => g.id !== groundId);
  s.hand = { kind: 'corn', count: have + take };
  return null;
}

// ---- 가열기 ----

export function loadHeater(s: GameState): Result {
  if (s.heater.status === 'cooking') return '가열 중이다';
  if (s.heater.status === 'done') return '먼저 완성된 팝콘을 박스로 옮겨야 한다';
  if (s.hand.kind !== 'corn') return '올릴 옥수수가 없다';
  // 가열기에는 최대 개수가 있어서, 넘치는 옥수수는 손에 남는다
  const amount = Math.min(s.hand.count, CONFIG.heater.capacity);
  const total = heatSeconds(s);
  s.heater = { status: 'cooking', corn: amount, remaining: total, total };
  const left = s.hand.count - amount;
  s.hand = left > 0 ? { kind: 'corn', count: left } : { kind: 'none' };
  return null;
}

export function moveToBox(s: GameState): Result {
  if (s.heater.status !== 'done') return '박스로 옮길 팝콘이 없다';
  s.box += s.heater.kernels;
  s.heater = { status: 'idle' };
  return null;
}

// 가열기 클릭: 완성된 팝콘이 있으면 박스로 옮기고, 아니면 옥수수를 올린다.
export function useHeater(s: GameState): Result {
  if (s.heater.status === 'done') return moveToBox(s);
  return loadHeater(s);
}

// ---- 팝콘 박스와 판매 ----

// 박스 클릭: 종이컵 크기만큼 팝콘을 담는다. 이미 컵을 들고 있으면 빈 만큼 채운다.
export function fillCup(s: GameState): Result {
  if (s.hand.kind === 'corn') return '옥수수를 들고 있어서 컵을 못 든다';
  if (s.box <= 0) return '박스가 비어 있다';
  const have = s.hand.kind === 'popcorn' ? s.hand.kernels : 0;
  const space = cupCapacity() - have;
  if (space <= 0) return `${CONFIG.cup.name}이 가득 찼다`;
  const take = Math.min(space, s.box);
  s.box -= take;
  s.hand = { kind: 'popcorn', kernels: have + take };
  return null;
}

export function sell(s: GameState): Result {
  if (s.hand.kind !== 'popcorn') return '팔 팝콘이 없다';
  // 팝콘 1알 = 옥수수 1/n개
  s.money += (s.hand.kernels / CONFIG.corn.kernels) * cornPrice(s);
  s.soldKernels += s.hand.kernels;
  s.hand = { kind: 'none' };
  return null;
}

// ---- 업그레이드 ----

export function isMaxed(s: GameState, key: keyof Levels): boolean {
  return key === 'hand' && s.levels.hand >= maxHandLevel();
}

export function upgradeCost(s: GameState, key: keyof Levels): number {
  const u = CONFIG.upgrades[key];
  return Math.round(u.baseCost * Math.pow(u.costGrowth, s.levels[key]));
}

export function buyUpgrade(s: GameState, key: keyof Levels): Result {
  if (isMaxed(s, key)) return '이미 최대다';
  const cost = upgradeCost(s, key);
  if (s.money < cost) return '돈이 모자라다';
  s.money -= cost;
  s.levels[key] += 1;
  return null;
}
