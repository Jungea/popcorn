import { CONFIG } from '../config';
import { GameState } from './state';

export function tick(s: GameState, dt: number): void {
  const h = s.heater;
  if (h.status !== 'cooking') return;
  h.remaining -= dt;
  if (h.remaining <= 0) {
    // 옥수수 1개 = n알. 완성되면 가열기 안에 그대로 있다가, 클릭하면 박스로 옮겨진다.
    s.heater = { status: 'done', kernels: h.corn * CONFIG.corn.kernels };
  }
}
