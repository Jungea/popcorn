// config.ts의 숫자를 읽어 업그레이드.md를 새로 쓴다. 실행: npm run docs
// 업그레이드 항목(이름, 효과 설명)을 추가하거나 바꾸면 아래 ITEMS도 같이 고친다.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/config';

const U = CONFIG.upgrades;
const P = CONFIG.pocket;
const H = CONFIG.heater;
const S = CONFIG.sell;
const LEVELS = 5;

const cost = (u: { baseCost: number; costGrowth: number }, level: number) =>
  Math.round(u.baseCost * Math.pow(u.costGrowth, level));
const n = (x: number) => String(Math.round(x * 100) / 100);

interface Item {
  key: string;
  name: string;
  effect: string;
  u: { baseCost: number; costGrowth: number };
  valueHeader: string;
  value: (level: number) => string;
}

const ITEMS: Item[] = [
  {
    key: 'pocket',
    name: '주머니 칸',
    effect: `칸 수 +${U.pocket.addSlots}`,
    u: U.pocket,
    valueHeader: '주머니 칸 수',
    value: (l) => `${P.baseSlots + l * U.pocket.addSlots}칸`,
  },
  {
    key: 'heat',
    name: '가열 속도',
    effect: `가열 시간 ×${U.heat.timeMultiplier} (−${n((1 - U.heat.timeMultiplier) * 100)}%)`,
    u: U.heat,
    valueHeader: '가열 시간',
    value: (l) => `${n(H.baseSeconds * Math.pow(U.heat.timeMultiplier, l))}초`,
  },
  {
    key: 'price',
    name: '판매 가격',
    effect: `팝콘 단가 ×${U.price.priceMultiplier}`,
    u: U.price,
    valueHeader: '팝콘 1개 가격',
    value: (l) => `${n(S.pricePerPopcorn * Math.pow(U.price.priceMultiplier, l))}원`,
  },
];

const lines: string[] = [];
lines.push('# 업그레이드');
lines.push('');
lines.push('> 이 파일은 `npm run docs`로 `src/config.ts`에서 자동 생성된다. 직접 고치지 말고 config.ts의 숫자를 바꾼 뒤 다시 생성한다.');
lines.push('');
lines.push('## 항목');
lines.push('');
lines.push('| 이름 | 효과 | 시작 가격 | 가격 상승률 | config 키 |');
lines.push('| --- | --- | --- | --- | --- |');
for (const it of ITEMS) {
  lines.push(`| ${it.name} | ${it.effect} | ${it.u.baseCost}원 | ×${it.u.costGrowth} | \`upgrades.${it.key}\` |`);
}
lines.push('');
lines.push('## 가격 공식');
lines.push('');
lines.push('`가격 = round(시작 가격 × 가격 상승률 ^ 현재 레벨)` — 살 때마다 레벨이 1 오르고 가격이 오른다.');
lines.push('');
for (const it of ITEMS) {
  lines.push(`## ${it.name} — 레벨별 표`);
  lines.push('');
  lines.push(`| 구매 후 레벨 | 그 레벨을 사는 가격 | ${it.valueHeader} |`);
  lines.push('| --- | --- | --- |');
  lines.push(`| 0 (시작) | - | ${it.value(0)} |`);
  for (let l = 1; l <= LEVELS; l++) {
    lines.push(`| ${l} | ${cost(it.u, l - 1)}원 | ${it.value(l)} |`);
  }
  lines.push('');
}

const out = fileURLToPath(new URL('../업그레이드.md', import.meta.url));
writeFileSync(out, lines.join('\n'), 'utf8');
console.log('written:', out);
