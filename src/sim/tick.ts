import { CONFIG } from '../config';
import { GameState } from './state';

export function tick(s: GameState, dt: number): void {
  const c = s.heater.cooking;
  if (!c) return;
  c.remaining -= dt;
  if (c.remaining <= 0) {
    s.heater.stored += c.corn * CONFIG.heater.popcornPerCorn;
    s.heater.cooking = null;
  }
}
