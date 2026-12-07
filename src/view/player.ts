import * as THREE from 'three';
import { CONFIG } from '../config';
import { WORLD } from './world';

/** 밭과 가게 바깥으로 나가지 못하게 좌표를 제한한다 */
export function clampToWorld<T extends { x: number; z: number }>(p: T): T {
  p.x = THREE.MathUtils.clamp(p.x, WORLD.minX, WORLD.maxX);
  p.z = THREE.MathUtils.clamp(p.z, WORLD.minZ, WORLD.maxZ);
  return p;
}

export class PlayerController {
  target: THREE.Vector3 | null = null;
  private readonly baseForward: THREE.Vector3;

  constructor(readonly group: THREE.Group) {
    // 화면 위쪽 = 카메라가 바라보는 방향(바닥에 투영)
    const o = CONFIG.camera.offset;
    this.baseForward = new THREE.Vector3(-o.x, 0, -o.z).normalize();
  }

  /** cameraAngle: 카메라가 시작 각도에서 Y축으로 돈 각도(라디안) */
  update(dt: number, keys: Set<string>, cameraAngle: number): void {
    const forward = this.baseForward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraAngle);
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const dir = new THREE.Vector3();
    if (keys.has('KeyW') || keys.has('ArrowUp')) dir.add(forward);
    if (keys.has('KeyS') || keys.has('ArrowDown')) dir.sub(forward);
    if (keys.has('KeyD') || keys.has('ArrowRight')) dir.add(right);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) dir.sub(right);

    if (dir.lengthSq() > 0) {
      this.target = null; // 키 입력이 클릭 이동을 덮어쓴다
    } else if (this.target) {
      const to = this.target.clone().sub(this.group.position);
      to.y = 0;
      if (to.length() < 0.1) this.target = null;
      else dir.copy(to);
    }

    if (dir.lengthSq() === 0) return;
    dir.normalize();
    const step = CONFIG.player.speed * dt;
    if (this.target) {
      const dist = this.target.distanceTo(this.group.position);
      this.group.position.addScaledVector(dir, Math.min(step, dist));
    } else {
      this.group.position.addScaledVector(dir, step);
    }
    // 목표 방향으로 순간 이동하지 않고, 가까운 쪽으로 일정 속도로 돈다
    const targetYaw = Math.atan2(dir.x, dir.z);
    let diff = targetYaw - this.group.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // -π ~ π로 정리
    const maxTurn = CONFIG.player.turnSpeed * dt;
    this.group.rotation.y += THREE.MathUtils.clamp(diff, -maxTurn, maxTurn);

    clampToWorld(this.group.position);
  }

  inStore(): boolean {
    return this.group.position.x > CONFIG.layout.storeBoundaryX;
  }
}
