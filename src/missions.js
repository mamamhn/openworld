// 任务系统：标记点 + 简单任务链
import * as THREE from '../vendor/three.module.min.js';
import { rand } from './config.js';

function buildMarker() {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 80, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x22ff66, transparent: true, opacity: 0.22, depthWrite: false, fog: false })
  );
  beam.position.y = 40;
  g.add(beam);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.28, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x22ff66, fog: false })
  );
  ring.position.y = 1.3;
  g.add(ring);
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.6, 0.2, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
  );
  ring2.position.y = 1.3;
  g.add(ring2);
  g.visible = false;
  return { group: g, beam: beam.material, ring, ring2 };
}

export class Missions {
  constructor(scene, verticalXs, horizontalZs) {
    this.vxs = verticalXs; this.hzs = horizontalZs;
    const m = buildMarker();
    this.marker = m.group; this.beamMat = m.beam; this.ring = m.ring; this.ring2 = m.ring2;
    scene.add(this.marker);
    this.idx = 0;
    this.chain = [
      { kind: 'enter', color: 0x2eff6e, text: '找到并坐上你的车（靠近后点「上车」/ 按 E）' },
      { kind: 'drive', color: 0x2eff6e, text: '驾车前往绿色标记点' },
      { kind: 'drive', color: 0x2eff6e, text: '继续驾车前往下一个标记点' },
      { kind: 'walk', color: 0xffc533, text: '下车，步行到黄色标记点交付' },
    ];
    this.sandbox = { kind: 'sandbox', text: '自由驾驶：在城市里尽情驰骋吧' };
    this._setup();
  }

  get current() { return this.idx < this.chain.length ? this.chain[this.idx] : this.sandbox; }

  _setup() {
    const m = this.current;
    if (m.kind === 'sandbox') { this.marker.visible = false; return; }
    if (m.kind === 'enter') { this.marker.visible = false; return; }
    // 目标点
    let p;
    if (m.kind === 'drive') {
      if (Math.random() < 0.5) { p = { x: this.vxs[(Math.random() * this.vxs.length) | 0], z: rand(-130, 130) }; }
      else { p = { x: rand(-130, 130), z: this.hzs[(Math.random() * this.hzs.length) | 0] }; }
    } else {
      p = { x: rand(-110, 110), z: rand(-110, 110) };
    }
    this.target = new THREE.Vector3(p.x, 0, p.z);
    this.marker.position.set(this.target.x, 0, this.target.z);
    this.beamMat.color.setHex(m.color);
    this.ring.material.color.setHex(m.color);
    this.marker.visible = true;
  }

  get markerPosition() { return this.target; }

  onEnterCar() {
    const m = this.current;
    if (m.kind === 'enter') { this.idx++; this._setup(); }
  }
  onExitCar() { /* 预留 */ }

  advance() {
    this.idx++;
    this._setup();
  }

  update(playerPos, mode, dt) {
    const m = this.current;
    if (m.kind === 'drive' && mode === 'drive' && this.target) {
      if (new THREE.Vector3(playerPos.x, 0, playerPos.z).distanceTo(this.target) < 8) this.advance();
    } else if (m.kind === 'walk' && mode === 'walk' && this.target) {
      if (new THREE.Vector3(playerPos.x, 0, playerPos.z).distanceTo(this.target) < 3.5) this.advance();
    }
    this.ring.rotation.y += dt * 1.6;
    this.ring2.rotation.y -= dt * 2.1;
    const s = 1 + Math.sin(performance.now() * 0.003) * 0.12;
    this.marker.scale.setScalar(s);
  }
}
