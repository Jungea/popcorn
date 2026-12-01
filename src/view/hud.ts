import {
  GameState,
  Levels,
  heatSeconds,
  pocketCapacity,
  popcornPrice,
  remainingCorn,
} from '../sim/state';
import { upgradeCost } from '../sim/actions';

const num = (n: number) => String(Math.round(n * 10) / 10);

const UPGRADES: { key: keyof Levels; name: string }[] = [
  { key: 'pocket', name: '주머니 칸 +2' },
  { key: 'heat', name: '가열 시간 -20%' },
  { key: 'price', name: '판매 가격 x1.5' },
];

export interface Hud {
  update(state: GameState, inStore: boolean): void;
  toast(msg: string): void;
}

export function createHud(onBuy: (key: keyof Levels) => void): Hud {
  const stats = document.getElementById('stats')!;
  const banner = document.getElementById('banner')!;
  const toastEl = document.getElementById('toast')!;
  const panel = document.getElementById('upgrades')!;

  const title = document.createElement('h4');
  title.textContent = '업그레이드';
  panel.appendChild(title);
  const buttons = UPGRADES.map(({ key }) => {
    const b = document.createElement('button');
    b.addEventListener('click', () => onBuy(key));
    panel.appendChild(b);
    return b;
  });

  let toastTimer = 0;

  return {
    update(s, inStore) {
      const cap = pocketCapacity(s);
      const handText =
        s.hand.kind === 'none'
          ? `비어 있음 0/${cap}`
          : `${s.hand.kind === 'corn' ? '옥수수' : '팝콘'} ${s.hand.count}/${cap}`;
      const parts: string[] = [];
      if (s.heater.cooking) parts.push(`가열 중 ${Math.max(0, s.heater.cooking.remaining).toFixed(1)}초`);
      if (s.heater.stored > 0) parts.push(`완성 팝콘 ${s.heater.stored}개 (클릭해서 꺼내기)`);
      const heaterText = parts.length > 0 ? parts.join(' · ') : '비어 있음';

      stats.innerHTML =
        `돈: <b>${num(s.money)}원</b><br>` +
        `주머니: ${handText}<br>` +
        `남은 옥수수: <b>${remainingCorn(s)}</b><br>` +
        `가열기: ${heaterText}<br>` +
        `팝콘 1개 = ${num(popcornPrice(s))}원 · 가열 ${num(heatSeconds(s))}초`;

      banner.style.display = remainingCorn(s) === 0 ? 'block' : 'none';

      panel.style.display = inStore ? 'block' : 'none';
      UPGRADES.forEach(({ key, name }, i) => {
        const cost = upgradeCost(s, key);
        buttons[i].textContent = `${name} (Lv.${s.levels[key]}) — ${cost}원`;
        buttons[i].disabled = s.money < cost;
      });
    },
    toast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 1800);
    },
  };
}
