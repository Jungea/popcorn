import { CONFIG } from '../config';
import { GameState, Levels, heatSeconds, pocketCapacity, popcornPrice } from './state';

// 모든 행동은 실패 이유(문자열)를 돌려주고, 성공하면 null을 돌려준다.
export type Result = string | null;

export function harvest(s: GameState, stalkId: number): Result {
  const stalk = s.stalks.find((st) => st.id === stalkId);
  if (!stalk || stalk.corn <= 0) return '이 옥수수대에는 옥수수가 없다';
  if (s.hand.kind === 'popcorn') return '팝콘을 들고 있어서 옥수수를 못 든다';
  const have = s.hand.kind === 'corn' ? s.hand.count : 0;
  if (have >= pocketCapacity(s)) return '주머니가 가득 찼다';
  stalk.corn -= 1;
  s.hand = { kind: 'corn', count: have + 1 };
  return null;
}

export function loadHeater(s: GameState): Result {
  if (s.heater.cooking) return '가열 중이다';
  if (s.hand.kind !== 'corn') return '올릴 옥수수가 없다';
  const total = heatSeconds(s);
  // 쌓여 있는 팝콘(stored)은 그대로 두고 새 가열을 시작한다
  s.heater.cooking = { corn: s.hand.count, remaining: total, total };
  s.hand = { kind: 'none' };
  return null;
}

export function collectPopcorn(s: GameState): Result {
  if (s.heater.stored <= 0) return '꺼낼 팝콘이 없다';
  if (s.hand.kind !== 'none') return '주머니를 먼저 비워야 한다';
  // 쌓인 팝콘은 주머니 칸 수를 넘어도 한 컵에 담긴다
  s.hand = { kind: 'popcorn', count: s.heater.stored };
  s.heater.stored = 0;
  return null;
}

// 가열기 클릭: 옥수수를 들고 있고 가열 중이 아니면 올리고, 아니면 쌓인 팝콘을 꺼낸다.
export function useHeater(s: GameState): Result {
  if (s.hand.kind === 'corn' && !s.heater.cooking) return loadHeater(s);
  if (s.heater.stored > 0) return collectPopcorn(s);
  return loadHeater(s);
}

export function sell(s: GameState): Result {
  if (s.hand.kind !== 'popcorn') return '팔 팝콘이 없다';
  s.money += s.hand.count * popcornPrice(s);
  s.hand = { kind: 'none' };
  return null;
}

export function upgradeCost(s: GameState, key: keyof Levels): number {
  const u = CONFIG.upgrades[key];
  return Math.round(u.baseCost * Math.pow(u.costGrowth, s.levels[key]));
}

export function buyUpgrade(s: GameState, key: keyof Levels): Result {
  const cost = upgradeCost(s, key);
  if (s.money < cost) return '돈이 모자라다';
  s.money -= cost;
  s.levels[key] += 1;
  return null;
}
