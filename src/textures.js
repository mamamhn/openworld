// 程序化生成画布纹理（无需外部图片资源）
import * as THREE from '../vendor/three.module.min.js';

function canvasTex(canvas, opts = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = opts.anisotropy ?? 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
  t.needsUpdate = true;
  return t;
}

function asphaltNoise(g, w, h, n) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, y = Math.random() * h, s = Math.random() * 2.4;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.05)';
    g.fillRect(x, y, s, s);
  }
}

// 道路纹理：vertical=false 为水平路（车道线沿 x），true 为竖直路（沿 y）
export function roadTexture(vertical = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3b3e42';
  g.fillRect(0, 0, 256, 256);
  asphaltNoise(g, 256, 256, 1400);
  g.fillStyle = '#e9e3d2';
  if (!vertical) {
    // 中央虚线（单个 dash，两端留缝无缝平铺）
    g.fillRect(10, 125, 105, 7);
    g.fillStyle = '#d9d3c2';
    g.fillRect(0, 4, 256, 5);
    g.fillRect(0, 247, 256, 5);
  } else {
    g.fillRect(125, 10, 7, 105);
    g.fillStyle = '#d9d3c2';
    g.fillRect(4, 0, 5, 256);
    g.fillRect(247, 0, 5, 256);
  }
  return canvasTex(c);
}

export function sidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#b7b2a6';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(88,84,76,0.5)';
  g.lineWidth = 1;
  for (let y = 0; y <= 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  for (let x = 0; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  return canvasTex(c);
}

export function groundTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6e7b50';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = (70 + Math.random() * 40) | 0;
    const gr = (92 + Math.random() * 40) | 0;
    const b = (52 + Math.random() * 30) | 0;
    g.fillStyle = `rgba(${r},${gr},${b},0.5)`;
    g.fillRect(x, y, 2, 2);
  }
  return canvasTex(c);
}

// 建筑立面：窗户网格（部分亮灯）
export function facadeTexture({ base = '#8f8b84', floors = 10, cols = 5, lit = 0.35 } = {}) {
  const w = 256, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  // 立面竖向轻微明暗变化
  for (let x = 0; x < w; x += 8) {
    g.fillStyle = 'rgba(255,255,255,0.018)';
    g.fillRect(x, 0, 4, h);
  }
  const colW = w / cols, rowH = h / floors;
  for (let f = 0; f < floors; f++) {
    for (let k = 0; k < cols; k++) {
      const x = k * colW + colW * 0.12;
      const y = f * rowH + rowH * 0.20;
      const ww = colW * 0.76, hh = rowH * 0.62;
      if (Math.random() < lit) {
        const warm = (205 + Math.random() * 35) | 0;
        g.fillStyle = `rgb(${warm},${warm - 35},${warm - 100})`;
      } else {
        g.fillStyle = `rgba(28,38,58,${0.5 + Math.random() * 0.32})`;
      }
      g.fillRect(x, y, ww, hh);
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 1.5;
      g.strokeRect(x, y, ww, hh);
    }
  }
  return canvasTex(c);
}

export function roofTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#575a5e';
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 320; i++) {
    g.fillStyle = 'rgba(0,0,0,0.14)';
    g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
  }
  return canvasTex(c);
}
