// NPC：行人 + 车流
import * as THREE from '../vendor/three.module.min.js';
import { clamp, rand, randInt } from './config.js';

function pedestrianMesh() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(rand(0.05, 0.12), 0.45, rand(0.5, 0.7)), roughness: 0.7 });
  const shirt = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.45, rand(0.3, 0.55)), roughness: 0.8 });
  const pants = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.3, 0.28), roughness: 0.85 });
  const body = new THREE.Group();
  g.add(body);
  const legGeo = new THREE.BoxGeometry(0.16, 0.78, 0.15);
  const legs = [];
  for (const x of [-0.1, 0.1]) {
    const p = new THREE.Group(); p.position.set(x, 0.78, 0);
    const leg = new THREE.Mesh(legGeo, pants); leg.position.y = -0.39; leg.castShadow = true; p.add(leg);
    body.add(p); legs.push(p);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.24), shirt); torso.position.y = 1.06; torso.castShadow = true; body.add(torso);
  for (const x of [-0.29, 0.29]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.12), shirt); a.position.set(x, 1.28, 0); a.castShadow = true; body.add(a);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skin); head.position.y = 1.5; head.castShadow = true; body.add(head);
  return { group: g, legs };
}

class Pedestrian {
  constructor(solidRects) {
    const m = pedestrianMesh();
    this.group = m.group; this.legs = m.legs;
    this.pos = this._spawn(solidRects);
    this.target = this._newTarget(solidRects);
    this.speed = rand(1.1, 1.8);
    this.anim = Math.random() * 10;
    this.group.position.set(this.pos.x, 0, this.pos.z);
  }
  _spawn(solidRects) {
    for (let i = 0; i < 40; i++) {
      const p = new THREE.Vector3(rand(-120, 120), 0, rand(-120, 120));
      if (!this._inSolid(p, solidRects)) return p;
    }
    return new THREE.Vector3(0, 0, 0);
  }
  _inSolid(p, solidRects) {
    for (const r of solidRects) if (p.x > r.minX - 0.4 && p.x < r.maxX + 0.4 && p.z > r.minZ - 0.4 && p.z < r.maxZ + 0.4) return true;
    return false;
  }
  _newTarget(solidRects) {
    for (let i = 0; i < 30; i++) {
      const t = new THREE.Vector3(rand(-120, 120), 0, rand(-120, 120));
      if (this.pos.distanceTo(t) > 8 && !this._inSolid(t, solidRects)) return t;
    }
    return new THREE.Vector3(rand(-20, 20), 0, rand(-20, 20));
  }
  update(dt, solidRects) {
    const d = new THREE.Vector3(this.target.x - this.pos.x, 0, this.target.z - this.pos.z);
    const dist = d.length();
    if (dist < 0.8) { this.target = this._newTarget(solidRects); return; }
    d.normalize();
    this.pos.x += d.x * this.speed * dt;
    this.pos.z += d.z * this.speed * dt;
    // 碰撞
    for (const r of solidRects) {
      const nx = clamp(this.pos.x, r.minX, r.maxX), nz = clamp(this.pos.z, r.minZ, r.maxZ);
      const dx = this.pos.x - nx, dz = this.pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 0.16) { const dd = Math.sqrt(d2) || 0.001; this.pos.x += (dx / dd) * (0.4 - dd); this.pos.z += (dz / dd) * (0.4 - dd); this.target = this._newTarget(solidRects); }
    }
    const yaw = Math.atan2(d.x, d.z);
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = yaw;
    this.anim += dt * 6;
    this.legs[0].rotation.x = Math.sin(this.anim) * 0.5;
    this.legs[1].rotation.x = -Math.sin(this.anim) * 0.5;
  }
}

function trafficCarMesh(color) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.3, clearcoat: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x11141c, metalness: 0.9, roughness: 0.1 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 4.0), paint); body.position.y = 0.7; body.castShadow = true; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 2.1), glass); cabin.position.y = 1.15; cabin.castShadow = true; g.add(cabin);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x151516, roughness: 0.95 });
  for (const x of [-0.72, 0.72]) for (const z of [-1.3, 1.3]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 12), tireMat);
    w.rotation.z = Math.PI / 2; w.position.set(x, 0.32, z); w.castShadow = true; g.add(w);
  }
  const hl = new THREE.MeshStandardMaterial({ color: 0xfff8e0, emissive: 0xfff2c8, emissiveIntensity: 0.6 });
  for (const x of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.05), hl); l.position.set(x, 0.7, 2.0); g.add(l); }
  return g;
}

const DIRS = { '+x': { v: new THREE.Vector3(1, 0, 0), yaw: Math.PI / 2 }, '-x': { v: new THREE.Vector3(-1, 0, 0), yaw: -Math.PI / 2 }, '+z': { v: new THREE.Vector3(0, 0, 1), yaw: 0 }, '-z': { v: new THREE.Vector3(0, 0, -1), yaw: Math.PI } };

class TrafficCar {
  constructor(verticalXs, horizontalZs) {
    this.vxs = verticalXs; this.hzs = horizontalZs;
    this.speed = rand(7, 12);
    this.lane = Math.random() < 0.5 ? -2.2 : 2.2;
    this.color = new THREE.Color().setHSL(Math.random(), 0.5, rand(0.3, 0.6));
    this.group = trafficCarMesh(this.color);
    this._lastCross = null;
    this.respawn();
  }
  respawn() {
    const d = ['+x', '-x', '+z', '-z'][randInt(0, 3)];
    this.dir = d;
    this._lastCross = null;
    const fixed = (d === '+x' || d === '-x') ? this.hzs[randInt(0, this.hzs.length - 1)] : this.vxs[randInt(0, this.vxs.length - 1)];
    if (d === '+x' || d === '-x') { this.pos = new THREE.Vector3(rand(-140, 140), 0, fixed + this.lane); }
    else { this.pos = new THREE.Vector3(fixed + this.lane, 0, rand(-140, 140)); }
  }
  update(dt) {
    const v = DIRS[this.dir].v;
    this.pos.x += v.x * this.speed * dt;
    this.pos.z += v.z * this.speed * dt;
    // 交叉口：每个路口只决策一次，50% 转向
    let coord = undefined;
    if (this.dir === '+x' || this.dir === '-x') {
      coord = this.vxs.find((x) => Math.abs(this.pos.x - x) < 1.4);
    } else {
      coord = this.hzs.find((z) => Math.abs(this.pos.z - z) < 1.4);
    }
    if (coord !== undefined && coord !== this._lastCross) {
      this._lastCross = coord;
      if (Math.random() < 0.5) this._turn(coord);
    }
    // 出界重刷
    if (Math.abs(this.pos.x) > 150 || Math.abs(this.pos.z) > 150) { this.respawn(); return; }
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = DIRS[this.dir].yaw;
  }
  _turn(coord) {
    const prev = this.dir;
    const opp = { '+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z' }[prev];
    let nd = ['+x', '-x', '+z', '-z'][randInt(0, 3)];
    if (nd === opp) nd = prev; // 避免掉头
    this.dir = nd;
    const prevHoriz = prev === '+x' || prev === '-x';
    const nextHoriz = nd === '+x' || nd === '-x';
    if (nextHoriz !== prevHoriz) {
      if (nextHoriz) this.pos.z = coord + this.lane;  // 转到水平路 z=coord
      else this.pos.x = coord + this.lane;            // 转到竖直路 x=coord
    }
    this._lastCross = null;
  }
}

export class NpcManager {
  constructor(scene, solidRects, verticalXs, horizontalZs) {
    this.peds = [];
    this.cars = [];
    for (let i = 0; i < 12; i++) { const p = new Pedestrian(solidRects); scene.add(p.group); this.peds.push(p); }
    for (let i = 0; i < 9; i++) { const c = new TrafficCar(verticalXs, horizontalZs); scene.add(c.group); this.cars.push(c); }
  }
  update(dt, solidRects) {
    for (const p of this.peds) p.update(dt, solidRects);
    for (const c of this.cars) c.update(dt);
  }
}
