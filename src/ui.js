// HUD：任务文本、速度、小地图、按钮/模式切换
import { CFG } from './config.js';

export class UI {
  constructor(verticalXs, horizontalZs) {
    this.vxs = verticalXs; this.hzs = horizontalZs;
    this.canvas = document.getElementById('minimap');
    this.ctx = this.canvas.getContext('2d');
    this.scale = 0;
    this._size();
    window.addEventListener('resize', () => this._size());
  }

  _size() {
    const c = this.canvas;
    const s = 150;
    c.width = s; c.height = s;
    this.halfPx = s / 2;
    this.scale = s / (CFG.cityHalf * 2);
  }

  setMode(mode) {
    document.body.dataset.mode = mode;
    const enter = document.getElementById('btn-enter');
    if (enter) enter.textContent = mode === 'drive' ? '下车' : '上车';
    const speedEl = document.getElementById('speed');
    speedEl.style.display = mode === 'drive' ? '' : 'none';
  }

  setMission(text) {
    document.getElementById('mission').textContent = text;
  }

  draw(playerPos, carPos, markerPos, showCar) {
    const c = this.ctx, S = this.halfPx * 2, sc = this.scale, hp = this.halfPx;
    const X = (wx) => hp + wx * sc;
    const Y = (wz) => hp - wz * sc;
    c.clearRect(0, 0, S, S);
    c.fillStyle = 'rgba(10,13,20,0.72)';
    c.fillRect(0, 0, S, S);
    // 道路
    c.strokeStyle = 'rgba(150,158,168,0.55)';
    c.lineWidth = 2;
    for (const x of this.vxs) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), S); c.stroke(); }
    for (const z of this.hzs) { c.beginPath(); c.moveTo(0, Y(z)); c.lineTo(S, Y(z)); c.stroke(); }
    // 标记
    if (markerPos && this._markerVisible) {
      c.fillStyle = '#2eff6e';
      this._dot(X(markerPos.x), Y(markerPos.z), 5);
    }
    // 车
    if (showCar && carPos) {
      c.fillStyle = '#ff4b3e';
      this._dot(X(carPos.x), Y(carPos.z), 5);
    }
    // 玩家
    c.fillStyle = '#ffffff';
    this._dot(X(playerPos.x), Y(playerPos.z), 4);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(X(playerPos.x), Y(playerPos.z), 6, 0, Math.PI * 2); c.stroke();
  }

  setMarkerVisible(v) { this._markerVisible = v; }

  _dot(x, y, r) {
    this.ctx.beginPath(); this.ctx.arc(x, y, r, 0, Math.PI * 2); this.ctx.fill();
  }
}
