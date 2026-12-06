// 统一输入：键盘/鼠标（桌面） + 触控摇杆/按钮（手机）
import { clamp } from './config.js';

const $ = (id) => document.getElementById(id);

export class Input {
  constructor() {
    this.keys = new Set();
    this.moveX = 0; this.moveY = 0;   // 行走：横向 / 纵向
    this.gas = 0; this.brake = 0;      // 驾驶：油门 / 刹车
    this.steer = 0;                    // 驾驶：转向
    this.run = false;
    this.interact = false;             // 边沿触发
    this.camDX = 0; this.camDY = 0;    // 视野拖动

    // 触控状态
    this._joyX = 0; this._joyY = 0;
    this._joyActive = false; this._joyId = null;
    this._gasDown = false; this._brakeDown = false; this._runDown = false;
    this._lookActive = false; this._lookId = null; this._lastX = 0; this._lastY = 0;

    this._bindKeyboard();
    this._bindPointer();
    this._bindButtons();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const c = e.code;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF', 'KeyR'].includes(c)) {
        e.preventDefault();
      }
      this.keys.add(c);
      if (!e.repeat && (c === 'KeyE' || c === 'KeyF')) this.interact = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  _axis() {
    let ax = 0, ay = 0;
    const k = this.keys;
    if (k.has('KeyA') || k.has('ArrowLeft')) ax -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) ax += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) ay += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) ay -= 1;
    return { ax, ay };
  }

  _bindPointer() {
    // 视野拖动（在非控件区域按住拖动）
    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.ctrl')) return;
      this._lookActive = true;
      this._lookId = e.pointerId;
      this._lastX = e.clientX; this._lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (this._lookActive && e.pointerId === this._lookId) {
        this.camDX += (e.clientX - this._lastX) * 0.005;
        this.camDY += (e.clientY - this._lastY) * 0.004;
        this._lastX = e.clientX; this._lastY = e.clientY;
      }
    });
    const endLook = (e) => { if (e.pointerId === this._lookId) this._lookActive = false; };
    window.addEventListener('pointerup', endLook);
    window.addEventListener('pointercancel', endLook);

    // 摇杆
    const joy = $('joy'), knob = $('joyKnob');
    if (joy) {
      const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
      const updateJoy = (e) => {
        const r = joy.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const rad = r.width / 2;
        let dx = e.clientX - cx, dy = e.clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > rad) { dx *= rad / d; dy *= rad / d; }
        setKnob(dx, dy);
        this._joyX = dx / rad;
        this._joyY = -dy / rad;
      };
      const resetJoy = () => { this._joyX = 0; this._joyY = 0; setKnob(0, 0); };
      joy.addEventListener('pointerdown', (e) => {
        this._joyActive = true; this._joyId = e.pointerId;
        joy.setPointerCapture(e.pointerId);
        updateJoy(e);
      });
      joy.addEventListener('pointermove', (e) => { if (this._joyActive && e.pointerId === this._joyId) updateJoy(e); });
      joy.addEventListener('pointerup', (e) => { if (e.pointerId === this._joyId) { this._joyActive = false; resetJoy(); } });
      joy.addEventListener('pointercancel', (e) => { if (e.pointerId === this._joyId) { this._joyActive = false; resetJoy(); } });
    }
  }

  _bindButtons() {
    const bindHold = (id, on, off) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); on(); });
      el.addEventListener('pointerup', (e) => { e.preventDefault(); off(); });
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
    };
    bindHold('btn-gas', () => { this._gasDown = true; }, () => { this._gasDown = false; });
    bindHold('btn-brake', () => { this._brakeDown = true; }, () => { this._brakeDown = false; });
    bindHold('btn-run', () => { this._runDown = true; }, () => { this._runDown = false; });
    const enter = $('btn-enter');
    if (enter) enter.addEventListener('pointerdown', (e) => { e.preventDefault(); this.interact = true; });
  }

  // 每帧调用，把底层输入合并成统一状态
  update() {
    const { ax, ay } = this._axis();
    // 键盘
    let kx = ax, ky = ay;
    let kGas = Math.max(0, ay), kBrake = Math.max(0, -ay), kSteer = ax, kRun = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    // 触控（优先，覆盖键盘）
    let jx = this._joyX, jy = this._joyY;
    const usingTouch = this._joyActive || this._gasDown || this._brakeDown;
    if (usingTouch) { kx = jx; ky = jy; kGas = 0; kBrake = 0; kSteer = jx; }

    this.moveX = kx;
    this.moveY = ky;
    this.gas = Math.max(kGas, this._gasDown ? 1 : 0);
    this.brake = Math.max(kBrake, this._brakeDown ? 1 : 0);
    this.steer = clamp(kSteer, -1, 1);
    this.run = kRun || this._runDown;
  }

  consumeInteract() { const v = this.interact; this.interact = false; return v; }
  consumeCamDelta() { const v = { x: this.camDX, y: this.camDY }; this.camDX = 0; this.camDY = 0; return v; }
}
