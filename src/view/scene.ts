import * as THREE from 'three';
import { CONFIG } from '../config';

export interface SceneBundle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  /** Q/E: 1이면 반시계, -1이면 시계 방향으로 한 단계 돈다 */
  rotate(dir: 1 | -1): void;
  /** 회전 애니메이션 진행 */
  update(dt: number): void;
  /** 현재 카메라 각도(라디안). 이동 방향 계산에 쓴다 */
  angle(): number;
  /** 우클릭 드래그: 마우스가 움직인 픽셀만큼 화면을 끈다 */
  dragPan(dxPx: number, dyPx: number): void;
  /** 패닝을 없애고 캐릭터를 다시 가운데로 */
  recenter(): void;
  follow(target: THREE.Vector3): void;
  render(): void;
}

function makeLabel(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#222';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 50);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
  sprite.scale.set(3, 1.125, 1);
  return sprite;
}

export function addLabel(parent: THREE.Object3D, text: string, y: number): void {
  const label = makeLabel(text);
  label.position.y = y;
  parent.add(label);
}

function addGround(scene: THREE.Scene, centerX: number, color: number): void {
  const { zoneHalfWidth: w, zoneHalfDepth: d } = CONFIG.layout;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w * 2, 0.2, d * 2),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.position.set(centerX, -0.1, 0);
  scene.add(mesh);
}

export function createScene(container: HTMLElement): SceneBundle {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ad1e8);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.0);
  sun.position.set(8, 20, 6);
  scene.add(sun);

  // 바탕(잔디) + 밭 + 가게
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(60, 0.1, 30),
    new THREE.MeshLambertMaterial({ color: 0x7cb342 }),
  );
  base.position.y = -0.25;
  scene.add(base);
  addGround(scene, CONFIG.layout.fieldCenterX, 0x8d6e4b);
  addGround(scene, CONFIG.layout.storeCenterX, 0xd7ccc8);

  const fieldSign = new THREE.Object3D();
  fieldSign.position.set(CONFIG.layout.fieldCenterX, 0, -CONFIG.layout.zoneHalfDepth - 0.5);
  addLabel(fieldSign, '밭', 1.5);
  scene.add(fieldSign);
  const storeSign = new THREE.Object3D();
  storeSign.position.set(CONFIG.layout.storeCenterX, 0, -CONFIG.layout.zoneHalfDepth - 0.5);
  addLabel(storeSign, '가게', 1.5);
  scene.add(storeSign);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);

  function resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    const v = CONFIG.camera.viewSize;
    camera.left = -v * aspect;
    camera.right = v * aspect;
    camera.top = v;
    camera.bottom = -v;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', resize);
  resize();

  const { x, y, z } = CONFIG.camera.offset;
  const baseOffset = new THREE.Vector3(x, y, z);
  const offset = baseOffset.clone();
  const up = new THREE.Vector3(0, 1, 0);
  const step = THREE.MathUtils.degToRad(CONFIG.camera.rotateStepDeg);
  const maxSpeed = step / CONFIG.camera.rotateSeconds; // 초당 라디안
  let angle = 0;
  let targetAngle = 0;

  // 캐릭터 기준 카메라 초점의 어긋남(바닥 평면, 월드 좌표)
  const pan = new THREE.Vector3();
  const elevation = Math.atan2(y, Math.hypot(x, z)); // 카메라가 내려다보는 각
  const baseForward = new THREE.Vector3(-x, 0, -z).normalize();

  return {
    renderer,
    scene,
    camera,
    rotate(dir) {
      targetAngle += dir * step;
    },
    update(dt) {
      const diff = targetAngle - angle;
      const move = Math.min(Math.abs(diff), maxSpeed * dt);
      angle += Math.sign(diff) * move;
      offset.copy(baseOffset).applyAxisAngle(up, angle);
    },
    angle() {
      return angle;
    },
    dragPan(dxPx, dyPx) {
      // 직교 카메라: 화면 세로 1픽셀 = (2*viewSize / 창 높이) 월드 단위
      const perPx = (2 * CONFIG.camera.viewSize) / window.innerHeight;
      const forward = baseForward.clone().applyAxisAngle(up, angle);
      const right = new THREE.Vector3(-forward.z, 0, forward.x);
      // 잡은 지점이 마우스를 따라오도록 초점은 반대로 움직인다.
      // 세로는 비스듬히 보기 때문에 바닥에서는 1/sin(내려다보는 각)만큼 더 이동한다.
      pan.addScaledVector(right, -dxPx * perPx);
      pan.addScaledVector(forward, (dyPx * perPx) / Math.sin(elevation));
      if (pan.length() > CONFIG.camera.maxPan) pan.setLength(CONFIG.camera.maxPan);
    },
    recenter() {
      pan.set(0, 0, 0);
    },
    follow(target) {
      const focus = target.clone().add(pan);
      camera.position.copy(focus).add(offset);
      camera.lookAt(focus);
    },
    render() {
      renderer.render(scene, camera);
    },
  };
}
