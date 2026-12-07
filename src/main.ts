import * as THREE from 'three';
import { CONFIG } from './config';
import { createState } from './sim/state';
import { buyUpgrade, dropCorn, fillCup, harvest, pickupGround, sell, useHeater, Result } from './sim/actions';
import { tick } from './sim/tick';
import { createScene } from './view/scene';
import {
  GroundView,
  PickData,
  createHeater,
  createPlayer,
  createPopcornBox,
  createSellStand,
  createStalks,
  syncGround,
  updateHeater,
  updatePlayerHand,
  updatePopcornBox,
  updateStalks,
} from './view/entities';
import { PlayerController, clampToWorld } from './view/player';
import { createHud } from './view/hud';

const state = createState();
const bundle = createScene(document.body);
const stalks = createStalks(bundle.scene, state);
const heater = createHeater(bundle.scene);
const popcornBox = createPopcornBox(bundle.scene);
const sellStand = createSellStand(bundle.scene);
const groundViews = new Map<number, GroundView>();
const playerView = createPlayer(bundle.scene);
playerView.group.position.set(0, 0, 0);
const player = new PlayerController(playerView.group);

const hud = createHud((key) => report(buyUpgrade(state, key)));

function report(r: Result): void {
  if (r) hud.toast(r);
}

// ---- 입력 ----
const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyQ') bundle.rotate(1);
  if (e.code === 'KeyE') bundle.rotate(-1);
  if (e.code === CONFIG.camera.recenterKey) {
    e.preventDefault();
    bundle.recenter();
  }
  if (e.code === CONFIG.player.dropKey) {
    // 캐릭터가 바라보는 앞쪽 바닥에 내려놓는다
    const yaw = playerView.group.rotation.y;
    const p = playerView.group.position;
    const spot = clampToWorld({
      x: p.x + Math.sin(yaw) * CONFIG.player.dropDistance,
      z: p.z + Math.cos(yaw) * CONFIG.player.dropDistance,
    });
    report(dropCorn(state, spot.x, spot.z));
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

// 우클릭 드래그로 화면 이동 (좌클릭은 이동/상호작용 그대로)
const canvas = bundle.renderer.domElement;
let dragging = false;
let lastX = 0;
let lastY = 0;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 2) return;
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  bundle.dragPan(e.clientX - lastX, e.clientY - lastY);
  lastX = e.clientX;
  lastY = e.clientY;
});
const endDrag = () => (dragging = false);
canvas.addEventListener('pointerup', (e) => {
  if (e.button === 2) endDrag();
});
canvas.addEventListener('pointercancel', endDrag);

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function findPick(obj: THREE.Object3D | null): THREE.Object3D | null {
  while (obj) {
    if (obj.userData && (obj.userData as Partial<PickData>).kind) return obj;
    obj = obj.parent;
  }
  return null;
}

// 클릭할 수 있는 것들. 바닥 옥수수는 계속 바뀌므로 클릭할 때마다 모은다.
function pickables(): THREE.Object3D[] {
  return [
    ...stalks.map((s) => s.group),
    heater.group,
    popcornBox.group,
    sellStand,
    ...[...groundViews.values()].map((v) => v.group),
  ];
}

canvas.addEventListener('click', (e) => {
  const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, bundle.camera);

  const hit = raycaster.intersectObjects(pickables(), true)[0];
  const picked = hit ? findPick(hit.object) : null;
  if (picked) {
    const dx = picked.position.x - playerView.group.position.x;
    const dz = picked.position.z - playerView.group.position.z;
    if (Math.hypot(dx, dz) > CONFIG.player.interactRange) {
      hud.toast('가까이 가서 클릭하세요');
      player.target = new THREE.Vector3(picked.position.x, 0, picked.position.z);
      // 대상 바로 앞에서 멈추도록 방향을 되돌려 잡는다
      const back = new THREE.Vector3(-dx, 0, -dz).normalize().multiplyScalar(CONFIG.player.interactRange * 0.6);
      player.target.add(back);
      return;
    }
    const data = picked.userData as PickData;
    if (data.kind === 'stalk') report(harvest(state, data.id));
    else if (data.kind === 'sell') report(sell(state));
    else if (data.kind === 'heater') report(useHeater(state));
    else if (data.kind === 'box') report(fillCup(state));
    else if (data.kind === 'ground') report(pickupGround(state, data.id));
    return;
  }

  const point = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, point)) player.target = point;
});

// ---- 메인 루프 ----
const clock = new THREE.Clock();
function frame(): void {
  const dt = Math.min(clock.getDelta(), 0.1);
  bundle.update(dt);
  player.update(dt, keys, bundle.angle());
  tick(state, dt);

  updateStalks(stalks, state);
  updateHeater(heater, state, clock.elapsedTime);
  updatePopcornBox(popcornBox, state.box);
  syncGround(bundle.scene, groundViews, state.ground);
  updatePlayerHand(playerView, state.hand, state.levels.hand);
  hud.update(state, player.inStore());

  bundle.follow(playerView.group.position);
  bundle.render();
  requestAnimationFrame(frame);
}
frame();
