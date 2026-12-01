import * as THREE from 'three';
import { CONFIG } from '../config';
import { GameState, Hand } from '../sim/state';
import { addLabel } from './scene';

export type PickKind = 'stalk' | 'heater' | 'sell';
export interface PickData {
  kind: PickKind;
  id: number;
}

const mat = (color: number) => new THREE.MeshLambertMaterial({ color });
const YELLOW = mat(0xffd54f);
const GREEN = mat(0x558b2f);
const WHITE = mat(0xffffff);

// 옥수수: 노란 원기둥 + 초록 덮개(원뿔)
export function makeCorn(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12), YELLOW);
  body.position.y = 0.3;
  const husk = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.35, 12), GREEN);
  husk.rotation.x = Math.PI;
  husk.position.y = 0.1;
  g.add(body, husk);
  g.scale.setScalar(scale);
  return g;
}

// 팝콘 더미: 흰 구 여러 개
export function makePopcornPile(count: number, baseY: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const shown = Math.min(count, 20);
  const geo = new THREE.SphereGeometry(0.14 * scale, 8, 8);
  for (let i = 0; i < shown; i++) {
    const m = new THREE.Mesh(geo, WHITE);
    const angle = i * 2.4;
    const r = 0.12 * scale * Math.sqrt(i % 6);
    m.position.set(Math.cos(angle) * r, baseY + Math.floor(i / 6) * 0.14 * scale, Math.sin(angle) * r);
    g.add(m);
  }
  return g;
}

// 종이컵: 하나. 팝콘이 담긴다.
export function makeCup(popcorn: number): THREE.Group {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.5, 14), mat(0xe53935));
  cup.position.y = 0.25;
  g.add(cup, makePopcornPile(popcorn, 0.55));
  return g;
}

export interface StalkView {
  group: THREE.Group;
  trunk: THREE.Mesh;
  corns: THREE.Group[];
}

export function createStalks(scene: THREE.Scene, state: GameState): StalkView[] {
  const { columns, spacing } = CONFIG.field;
  const rows = Math.ceil(state.stalks.length / columns);
  return state.stalks.map((st, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const group = new THREE.Group();
    group.position.set(
      CONFIG.layout.fieldCenterX + (col - (columns - 1) / 2) * spacing,
      0,
      (row - (rows - 1) / 2) * spacing,
    );
    group.userData = { kind: 'stalk', id: st.id } satisfies PickData;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.4, 8), mat(0x558b2f));
    trunk.position.y = 1.2;
    group.add(trunk);

    // 클릭하기 쉽도록 보이지 않는 큰 상자
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.6, 1.4),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.y = 1.3;
    group.add(hit);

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
  if (h.cooking) {
    const progress = 1 - h.cooking.remaining / h.cooking.total;
    v.bar.visible = true;
    v.bar.scale.x = Math.max(progress, 0.001);
    v.bar.position.x = -0.9 * (1 - progress);
    m.color.setHex(0xff7043);
    v.group.position.y = Math.sin(time * 30) * 0.02; // 가열 중 살짝 떨림
  } else {
    v.bar.visible = false;
    m.color.setHex(0x607d8b);
    v.group.position.y = 0;
  }
  const count = h.stored;
  if (count !== v.pileCount) {
    v.pileCount = count;
    v.pile.clear();
    if (count > 0) v.pile.add(makePopcornPile(count, 0, 1.4));
  }
}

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

export interface PlayerView {
  group: THREE.Group;
  hand: THREE.Group;
  handKey: string;
}

export function createPlayer(scene: THREE.Scene): PlayerView {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.2, 14), mat(0x1e88e5));
  body.position.y = 0.6;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), mat(0xffcc80));
  head.position.y = 1.5;
  const hand = new THREE.Group();
  // 캐릭터는 +Z 방향을 바라보며 이동하므로, 로컬 +Z가 곧 진행 방향이다
  hand.position.set(0, CONFIG.player.holdHeight, CONFIG.player.holdForward);
  group.add(body, head, hand);
  scene.add(group);
  return { group, hand, handKey: '' };
}

export function updatePlayerHand(v: PlayerView, hand: Hand): void {
  const key = `${hand.kind}:${'count' in hand ? hand.count : 0}`;
  if (key === v.handKey) return;
  v.handKey = key;
  v.hand.clear();
  if (hand.kind === 'corn') {
    for (let i = 0; i < hand.count; i++) {
      const c = makeCorn(0.7);
      c.position.set((i - (hand.count - 1) / 2) * 0.35, 0, 0);
      v.hand.add(c);
    }
  } else if (hand.kind === 'popcorn') {
    v.hand.add(makeCup(hand.count));
  }
}
