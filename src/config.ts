// 게임의 모든 숫자 값은 이 파일 한 곳에서 바꾼다.
// 저장하면 Vite가 브라우저를 새로 고쳐 새 값으로 시작한다.
export const CONFIG = {
  field: {
    stalkCount: 6, // 옥수수대 개수
    cornPerStalk: 3, // 옥수수대 하나당 옥수수 수
    columns: 3, // 밭에 배치할 때 한 줄 개수
    spacing: 3, // 옥수수대 사이 간격
  },
  pocket: {
    baseSlots: 5, // 주머니 처음 칸 수
  },
  heater: {
    baseSeconds: 5, // 가열 시간(초)
    popcornPerCorn: 1, // 옥수수 1개당 팝콘 개수
  },
  sell: {
    pricePerPopcorn: 1, // 팝콘 1개분 가격(원)
  },
  upgrades: {
    pocket: { baseCost: 10, costGrowth: 1.5, addSlots: 2 }, // 칸 수 +2
    heat: { baseCost: 15, costGrowth: 1.5, timeMultiplier: 0.8 }, // 시간 -20%
    price: { baseCost: 20, costGrowth: 1.5, priceMultiplier: 1.5 }, // 가격 x1.5
  },
  player: {
    speed: 7, // 초당 이동 거리
    interactRange: 3, // 이 거리 안에서만 클릭 상호작용
    turnSpeed: 12.6, // 방향을 바꿀 때 도는 속도(초당 라디안, 약 720도)
    holdForward: 0.9, // 들고 있는 아이템이 진행 방향 앞쪽으로 떨어진 거리
    holdHeight: 1.1, // 들고 있는 아이템의 높이
  },
  layout: {
    fieldCenterX: -11, // 밭 중심 x
    storeCenterX: 11, // 가게 중심 x
    storeBoundaryX: 2, // x가 이 값보다 크면 가게 안
    zoneHalfWidth: 8, // 밭/가게 가로 절반 길이
    zoneHalfDepth: 7, // 밭/가게 세로 절반 길이
    heaterPos: { x: 9, z: -3 },
    sellPos: { x: 9, z: 3 },
  },
  camera: {
    viewSize: 14, // 클수록 멀리서 본다
    offset: { x: 14, y: 16, z: 14 }, // 시작 각도에서 캐릭터 기준 카메라 위치
    rotateStepDeg: 90, // Q/E 한 번에 도는 각도
    rotateSeconds: 0.25, // 한 단계 도는 데 걸리는 시간
    maxPan: 12, // 우클릭 드래그로 캐릭터에서 벗어날 수 있는 최대 거리
    recenterKey: 'Space', // 누르면 캐릭터가 다시 화면 가운데로 온다
  },
} as const;
