// 全局配置与共享常量
export const CFG = {
  blockSize: 44,        // 街区（建筑区）边长
  roadWidth: 14,        // 道路宽度
  sidewalk: 3,          // 街区边缘人行道进深
  blocksPerSide: 5,     // 5 x 5 街区
  pitch: 44 + 14,       // 街区 + 道路周期 = 58
  cityHalf: 0,          // 城市半宽（下方计算）
  fogNear: 90,
  fogFar: 520,
  camDistWalk: 6.6,
  camDistCar: 11.5,
  camHeightWalk: 3.4,
  camHeightCar: 4.6,
};
CFG.cityHalf = (CFG.blocksPerSide * CFG.pitch - CFG.roadWidth) / 2 + CFG.roadWidth;

export function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function rand(a, b) { return a + Math.random() * (b - a); }
export function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
export function damp(a, b, lambda, dt) { return lerp(a, b, 1 - Math.exp(-lambda * dt)); }
