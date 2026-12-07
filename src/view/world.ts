import { CONFIG } from '../config';

// 땅 전체(밭 + 가게 + 사이 길)의 바깥 경계. 캐릭터 이동과 화면 이동이 이 안에서만 된다.
const { field, store } = CONFIG.layout;
const depth = Math.max(field.halfDepth, store.halfDepth);

export const WORLD = {
  minX: field.centerX - field.halfWidth,
  maxX: store.centerX + store.halfWidth,
  minZ: -depth,
  maxZ: depth,
};
