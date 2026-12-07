// 게임의 모든 숫자 값은 이 파일 한 곳에서 바꾼다.
// 저장하면 Vite가 브라우저를 새로 고쳐 새 값으로 시작한다.
export const CONFIG = {
  field: {
    columns: 6, // 옥수수대 열 수
    rows: 4, // 옥수수대 행 수 (옥수수대 개수 = 열 x 행)
    cornPerStalk: 3, // 옥수수대 하나당 옥수수 수
    spacing: 3.5, // 옥수수대 사이 간격
  },
  corn: {
    kernels: 4, // 옥수수 1개의 알 수. 팝콘 1개(알) = 옥수수의 1/알 수
  },
  // 옥수수를 드는 그릇 단계(항상 하나만 든다). 업그레이드로 한 단계씩 올라간다.
  // 바구니, 자루 같은 다음 단계는 나중에 한 줄씩 추가한다.
  hands: [
    { name: '손', capacity: 1 },
    { name: '큰손', capacity: 5 },
    { name: '더큰손', capacity: 10 },
  ],
  // 팝콘을 드는 그릇(알 단위). 봉지, 팝콘 통은 나중에.
  cup: {
    name: '종이컵',
    capacityKernels: 20,
  },
  heater: {
    baseSeconds: 5, // 가열 시간(초)
    capacity: 10, // 한 번에 올릴 수 있는 옥수수 개수
  },
  sell: {
    pricePerCorn: 1, // 옥수수 1개분(= 팝콘 알 수만큼 모은 양)의 가격(원)
  },
  upgrades: {
    hand: { baseCost: 10, costGrowth: 1.5 }, // 그릇을 한 단계 올림 (손 → 큰손 → 더큰손)
    heat: { baseCost: 15, costGrowth: 1.5, timeMultiplier: 0.8 }, // 시간 -20%
    price: { baseCost: 20, costGrowth: 1.5, priceMultiplier: 1.5 }, // 가격 x1.5
  },
  player: {
    speed: 7, // 초당 이동 거리
    interactRange: 3, // 이 거리 안에서만 클릭 상호작용
    turnSpeed: 12.6, // 방향을 바꿀 때 도는 속도(초당 라디안, 약 720도)
    holdForward: 0.9, // 들고 있는 아이템이 진행 방향 앞쪽으로 떨어진 거리
    holdHeight: 1.1, // 들고 있는 아이템의 높이
    dropKey: 'KeyG', // 들고 있는 옥수수를 바닥에 버리는 키
    dropDistance: 1.4, // 버린 옥수수가 놓이는 앞쪽 거리
  },
  layout: {
    // 땅(밭과 가게) 크기. 캐릭터 이동과 화면 이동은 이 영역 안에서만 된다.
    field: { centerX: -14, halfWidth: 11, halfDepth: 8 },
    store: { centerX: 11, halfWidth: 8, halfDepth: 7 },
    storeBoundaryX: 2, // x가 이 값보다 크면 가게 안
    heaterPos: { x: 9, z: -3 },
    boxPos: { x: 9, z: 0 }, // 팝콘 박스
    sellPos: { x: 9, z: 3 },
  },
  camera: {
    viewSize: 14, // 클수록 멀리서 본다
    offset: { x: 14, y: 16, z: 14 }, // 시작 각도에서 캐릭터 기준 카메라 위치
    rotateStepDeg: 90, // Q/E 한 번에 도는 각도
    rotateSeconds: 0.25, // 한 단계 도는 데 걸리는 시간
    recenterKey: 'Space', // 누르면 캐릭터가 다시 화면 가운데로 온다
  },
} as const;
