import { CONFIG } from '../config';
import {
  GameState,
  Levels,
  cornPrice,
  cupCapacity,
  handCapacity,
  handName,
  harvestedCorn,
  heatSeconds,
  isEnded,
  remainingCorn,
  soldCorn,
  totalCorn,
} from '../sim/state';
import { isMaxed, upgradeCost } from '../sim/actions';

const num = (n: number) => String(Math.round(n * 10) / 10);
const num2 = (n: number) => String(Math.round(n * 100) / 100);

const UPGRADES: { key: keyof Levels; label: (s: GameState) => string }[] = [
  {
    key: 'hand',
    label: (s) => {
      const next = CONFIG.hands[s.levels.hand + 1];
      return next ? `${next.name}으로 키우기 (${next.capacity}개)` : `${handName(s)} — 최대`;
    },
  },
  { key: 'heat', label: (s) => `가열 시간 -20% (Lv.${s.levels.heat})` },
  { key: 'price', label: (s) => `판매 가격 x1.5 (Lv.${s.levels.price})` },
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
      const cap = handCapacity(s);
      let handText = `${handName(s)}: 비어 있음 0/${cap}`;
      if (s.hand.kind === 'corn') handText = `${handName(s)}: 옥수수 ${s.hand.count}/${cap}`;
      if (s.hand.kind === 'popcorn') {
        handText = `${CONFIG.cup.name}: 팝콘 ${s.hand.kernels}/${cupCapacity()}알`;
      }

      let heaterText = `비어 있음 (최대 ${CONFIG.heater.capacity}개)`;
      if (s.heater.status === 'cooking') {
        heaterText = `옥수수 ${s.heater.corn}개 가열 중 ${Math.max(0, s.heater.remaining).toFixed(1)}초`;
      }
      if (s.heater.status === 'done') heaterText = `완성! 팝콘 ${s.heater.kernels}알 (클릭하면 박스로)`;

      const total = totalCorn();
      stats.innerHTML =
        `돈: <b>${num(s.money)}원</b><br>` +
        `수확 옥수수: <b>${harvestedCorn(s)}</b> / ${total} (남은 ${remainingCorn(s)})<br>` +
        `판매 옥수수: <b>${num2(soldCorn(s))}</b> / ${total}<br>` +
        `들고 있는 것 — ${handText}<br>` +
        `가열기: ${heaterText}<br>` +
        `팝콘 박스: ${s.box}알<br>` +
        `옥수수 1개분 = ${num(cornPrice(s))}원 · 가열 ${num(heatSeconds(s))}초<br>` +
        `<small>G 버리기 · Q/E 회전 · 우클릭 드래그 화면 이동 · Space 중앙</small>`;

      if (isEnded(s)) {
        banner.textContent = '엔딩! 옥수수를 전부 팔았다';
        banner.style.display = 'block';
      } else if (remainingCorn(s) === 0) {
        banner.textContent = '다 땄다';
        banner.style.display = 'block';
      } else {
        banner.style.display = 'none';
      }

      panel.style.display = inStore ? 'block' : 'none';
      UPGRADES.forEach(({ key, label }, i) => {
        const maxed = isMaxed(s, key);
        const cost = upgradeCost(s, key);
        buttons[i].textContent = maxed ? label(s) : `${label(s)} — ${cost}원`;
        buttons[i].disabled = maxed || s.money < cost;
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
