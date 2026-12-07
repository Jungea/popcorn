import * as THREE from 'three';
import { CONFIG } from '../config';
import { GameState, GroundCorn, Hand } from '../sim/state';
import { addLabel } from './scene';

export type PickKind = 'stalk' | 'heater' | 'sell' | 'box' | 'ground';
export interface PickData {
  kind: PickKind;
  id: number;
}

const mat = (color: number) => new THREE.MeshLambertMaterial({ color });
const YELLOW = mat(0xffd54f);
const GREEN = mat(0x558b2f);
const WHITE = mat(0xffffff);

const cornBodyGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12);
const cornHuskGeo = new THREE.ConeGeometry(0.2, 0.35, 12);
const sphereGeos = new Map<number, THREE.SphereGeometry>();
function sphereGeo(radius: number): THREE.SphereGeometry {
  let g = sphereGeos.get(radius);
  if (!g) {
    g = new THREE.SphereGeometry(radius, 8, 8);
    sphereGeos.set(radius, g);
  }
  return g;
}

// 옥수수: 노란 원기둥 + 초록 덮개(원뿔)
export function makeCorn(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(cornBodyGeo, YELLOW);
  body.position.y = 0.3;
  const husk = new THREE.Mesh(cornHuskGeo, GREEN);
  husk.rotation.x = Math.PI;
  husk.position.y = 0.1;
  g.add(body, husk);
  g.scale.setScalar(scale);
  return g;
}

// 팝콘 더미: 흰 구 여러 개. count는 알 수. 많으면 cap개까지만 그린다.
export function makePopcornPile(count: number, baseY: number, scale = 1, perLayer = 6, cap = 40): THREE.Group {
  const g = new THREE.Group();
  const shown = Math.min(count, cap);
  const geo = sphereGeo(0.14 * scale);
  for (let i = 0; i < shown; i++) {
    const m = new THREE.Mesh(geo, WHITE);
    const angle = i * 2.4;
    const r = 0.12 * scale * Math.sqrt(i % perLayer);
    m.position.set(Math.cos(angle) * r, baseY + Math.floor(i / perLayer) * 0.13 * scale, Math.sin(angle) * r);
    g.add(m);
  }
  return g;
}

// 종이컵: 하나. 팝콘 알이 담긴다.
export function makeCup(kernels: number): THREE.Group {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.5, 14), mat(0xe53935));
  cup.position.y = 0.25;
  g.add(cup, makePopcornPile(kernels, 0.55, 1, 8));
  return g;
}

function hitBox(w: number, h: number, d: number, y: number): THREE.Mesh {
  // 클릭하기 쉽도록 보이지 않는 큰 상자
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.position.y = y;
  return m;
}

// ---- 옥수수대 ----

export interface StalkView {
  group: THREE.Group;
  trunk: THREE.Mesh;
  corns: THREE.Group[];
}

export function createStalks(scene: THREE.Scene, state: GameState): StalkView[] {
  const { columns, rows, spacing } = CONFIG.field;
  return state.stalks.map((st, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const group = new THREE.Group();
    group.position.set(
      CONFIG.layout.field.centerX + (col - (columns - 1) / 2) * spacing,
      0,
      (row - (rows - 1) / 2) * spacing,
    );
    group.userData = { kind: 'stalk', id: st.id } satisfies PickData;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.4, 8), mat(0x558b2f));
    trunk.position.y = 1.2;
    group.add(trunk, hitBox(1.4, 2.6, 1.4, 1.3));

    const corns: THREE.Group[] = [];
    for (let c = 0; c < CONFIG.field.cornPerStalk; c++) {
      const corn = makeCorn(1.3);
      const angle = (c / CONFIG.field.cornPerStalk) * Math.PI * 2;
      corn.position.set(Math.cos(angle) * 0.3, 1.0 + c * 0.35, Math.sin(angle) * 0.3);
      group.add(corn);
      corns.push(corn);
    }
    scene.add(group);
    return { group, trunk, corns };
  });
}

export function updateStalks(views: StalkView[], state: GameState): void {
  views.forEach((v, i) => {
    const left = state.stalks[i].corn;
    v.corns.forEach((c, k) => (c.visible = k < left));
    // 다 따면 뿌리만 남는다: 낮고 갈색
    const depleted = left === 0;
    v.trunk.scale.y = depleted ? 0.12 : 1;
    v.trunk.position.y = depleted ? 0.15 : 1.2;
    (v.trunk.material as THREE.MeshLambertMaterial).color.setHex(depleted ? 0x5d4037 : 0x558b2f);
  });
}

// ---- 가열기 ----

export interface HeaterView {
  group: THREE.Group;
  body: THREE.Mesh;
  bar: THREE.Mesh;
  pile: THREE.Group;
  pileCount: number;
}

export function createHeater(scene: THREE.Scene): HeaterView {
  const group = new THREE.Group();
  group.position.set(CONFIG.layout.heaterPos.x, 0, CONFIG.layout.heaterPos.z);
  group.userData = { kind: 'heater', id: 0 } satisfies PickData;

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 2), new THREE.MeshLambertMaterial({ color: 0x607d8b }));
  body.position.y = 0.7;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.3, 16), mat(0x37474f));
  lid.position.y = 1.55;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.15), mat(0xff9800));
  bar.position.set(0, 2.2, 0);
  const pile = new THREE.Group();
  pile.position.y = 1.7;
  group.add(body, lid, bar, pile);
  addLabel(group, '가열기', 3.1);
  scene.add(group);
  return { group, body, bar, pile, pileCount: -1 };
}

export function updateHeater(v: HeaterView, state: GameState, time: number): void {
  const h = state.heater;
  const m = v.body.material as THREE.MeshLambertMaterial;
  if (h.status === 'cooking') {
    const progress = 1 - h.remaining / h.total;
    v.bar.visible = true;
    v.bar.scale.x = Math.max(progress, 0.001);
    v.bar.position.x = -0.9 * (1 - progress);
    m.color.setHex(0xff7043);
    v.group.position.y = Math.sin(time * 30) * 0.02; // 가열 중 살짝 떨림
  } else {
    v.bar.visible = false;
    m.color.setHex(h.status === 'done' ? 0xfff176 : 0x607d8b); // 완성되면 노랗게
    v.group.position.y = 0;
  }
  const count = h.status === 'done' ? h.kernels : 0;
  if (count !== v.pileCount) {
    v.pileCount = count;
    v.pile.clear();
    if (count > 0) v.pile.add(makePopcornPile(count, 0, 1.4, 12, 40));
  }
}

// ---- 팝콘 박스 ----

export interface BoxView {
  group: THREE.Group;
  pile: THREE.Group;
  shown: number;
}

export function createPopcornBox(scene: THREE.Scene): BoxView {
  const group = new THREE.Group();
  group.position.set(CONFIG.layout.boxPos.x, 0, CONFIG.layout.boxPos.z);
  group.userData = { kind: 'box', id: 0 } satisfies PickData;

  const wood = mat(0xc8a165);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.8), wood);
  floor.position.y = 0.05;
  const front = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.1), wood);
  front.position.set(0, 0.4, 0.85);
  const back = front.clone();
  back.position.z = -0.85;
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 1.6), wood);
  left.position.set(-0.85, 0.4, 0);
  const right = left.clone();
  right.position.x = 0.85;
  const pile = new THREE.Group();
  pile.position.y = 0.15;
  group.add(floor, front, back, left, right, pile, hitBox(2, 1.2, 2, 0.6));
  addLabel(group, '팝콘 박스', 2.0);
  scene.add(group);
  return { group, pile, shown: -1 };
}

export function updatePopcornBox(v: BoxView, kernels: number): void {
  const shown = Math.min(kernels, 40);
  if (shown === v.shown) return;
  v.shown = shown;
  v.pile.clear();
  if (shown > 0) v.pile.add(makePopcornPile(shown, 0.1, 1.5, 14, 40));
}

// ---- 판매대 ----

export function createSellStand(scene: THREE.Scene): THREE.Group {
  const group = new THREE.Group();
  group.position.set(CONFIG.layout.sellPos.x, 0, CONFIG.layout.sellPos.z);
  group.userData = { kind: 'sell', id: 0 } satisfies PickData;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 1.4), mat(0xa1887f));
  counter.position.y = 0.5;
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 1.6), mat(0xe53935));
  top.position.y = 1.08;
  group.add(counter, top);
  addLabel(group, '판매대', 2.2);
  scene.add(group);
  return group;
}

// ---- 바닥에 버린 옥수수 ----

export interface GroundView {
  group: THREE.Group;
  pile: THREE.Group;
  count: number;
}

export function syncGround(scene: THREE.Scene, views: Map<number, GroundView>, ground: GroundCorn[]): void {
  const alive = new Set(ground.map((g) => g.id));
  for (const [id, v] of views) {
    if (!alive.has(id)) {
      scene.remove(v.group);
      views.delete(id);
    }
  }
  for (const g of ground) {
    let v = views.get(g.id);
    if (!v) {
      const group = new THREE.Group();
      group.position.set(g.x, 0, g.z);
      group.userData = { kind: 'ground', id: g.id } satisfies PickData;
      const pile = new THREE.Group();
      group.add(pile, hitBox(1.3, 0.8, 1.3, 0.4));
      scene.add(group);
      v = { group, pile, count: -1 };
      views.set(g.id, v);
    }
    if (v.count !== g.count) {
      v.count = g.count;
      v.pile.clear();
      // 눕혀 놓은 옥수수. 한 줄에 5개씩 쌓고 최대 10개까지만 그린다.
      const shown = Math.min(g.count, 10);
      for (let i = 0; i < shown; i++) {
        const c = makeCorn(1);
        c.rotation.z = Math.PI / 2;
        c.position.set(0.3, 0.17 + Math.floor(i / 5) * 0.3, ((i % 5) - 2) * 0.24);
        v.pile.add(c);
      }
    }
  }
}

// ---- 플레이어 ----

export interface PlayerView {
  group: THREE.Group;
  hand: THREE.Group;
  fist: THREE.Mesh;
  handKey: string;
}

const FIST_RADIUS = 0.18;

export function createPlayer(scene: THREE.Scene): PlayerView {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.2, 14), mat(0x1e88e5));
  body.position.y = 0.6;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), mat(0xffcc80));
  head.position.y = 1.5;
  // 손: 옥수수를 드는 그릇. 단계가 오르면 커진다.
  // 캐릭터는 +Z 방향을 바라보며 이동하므로, 로컬 +Z가 곧 진행 방향이다.
  const fist = new THREE.Mesh(new THREE.SphereGeometry(FIST_RADIUS, 12, 12), mat(0xffcc80));
  fist.position.set(0, CONFIG.player.holdHeight - 0.2, CONFIG.player.holdForward);
  const hand = new THREE.Group();
  hand.position.set(0, CONFIG.player.holdHeight, CONFIG.player.holdForward);
  group.add(body, head, fist, hand);
  scene.add(group);
  return { group, hand, fist, handKey: '' };
}

export function updatePlayerHand(v: PlayerView, hand: Hand, tier: number): void {
  const held = hand.kind === 'corn' ? hand.count : hand.kind === 'popcorn' ? hand.kernels : 0;
  const key = `${hand.kind}:${held}:${tier}`;
  if (key === v.handKey) return;
  v.handKey = key;

  const radius = FIST_RADIUS + 0.1 * tier;
  v.fist.scale.setScalar(radius / FIST_RADIUS);
  v.hand.position.y = CONFIG.player.holdHeight - 0.2 + radius * 0.9;

  v.hand.clear();
  if (hand.kind === 'corn') {
    // 한 줄에 5개씩 쌓는다
    const perRow = 5;
    for (let i = 0; i < hand.count; i++) {
      const inRow = Math.min(hand.count - Math.floor(i / perRow) * perRow, perRow);
      const c = makeCorn(0.7);
      c.position.set(((i % perRow) - (inRow - 1) / 2) * 0.35, Math.floor(i / perRow) * 0.45, 0);
      v.hand.add(c);
    }
  } else if (hand.kind === 'popcorn') {
    v.hand.add(makeCup(hand.kernels));
  }
}
