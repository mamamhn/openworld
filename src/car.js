// 玩家可驾驶车辆：程序化建模 + 街机物理 + 建筑碰撞
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp } from './config.js';

const R = 0.34; // 轮半径

function buildCarMesh(color) {
  const g = new THREE.Group();

  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.65, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.4, roughness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x11141c, metalness: 0.9, roughness: 0.08 });

  // 底盘
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.5, 4.2), paint);
  chassis.position.y = 0.72;
  chassis.castShadow = true;
  g.add(chassis);
  // 前后保险杠
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 0.24), dark);
  bumperF.position.set(0, 0.5, 2.08);
  bumperF.castShadow = true;
  g.add(bumperF);
  const bumperB = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.24), dark);
  bumperB.position.set(0, 0.52, -2.08);
  bumperB.castShadow = true;
  g.add(bumperB);
  // 车厢（玻璃座舱）
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.46, 2.35), glass);
  cabin.position.set(0, 1.2, -0.05);
  cabin.castShadow = true;
  g.add(cabin);
  // 引擎盖
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 1.0), paint);
  hood.position.set(0, 1.02, 1.45);
  hood.castShadow = true;
  g.add(hood);

  // 车灯
  const head = new THREE.MeshStandardMaterial({ color: 0xfff8e0, emissive: 0xfff2c8, emissiveIntensity: 0.8, roughness: 0.3 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x8a0f1c, emissive: 0xff2233, emissiveIntensity: 0.7, roughness: 0.3 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), head);
    hl.position.set(0.55 * sx, 0.72, 2.1);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.06), tail);
    tl.position.set(0.58 * sx, 0.8, -2.11);
    g.add(tl);
  }

  // 车轮
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x151516, roughness: 0.95 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.9, roughness: 0.25 });
  const wheels = [];
  const frontPivots = [];
  const wheelDefs = [
    { x: 0.82, z: 1.35, front: true },
    { x: -0.82, z: 1.35, front: true },
    { x: 0.82, z: -1.35, front: false },
    { x: -0.82, z: -1.35, front: false },
  ];
  for (const w of wheelDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(w.x, R, w.z);
    const spin = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.3, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spin.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.34, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    spin.add(rim);
    pivot.add(spin);
    g.add(pivot);
    const entry = { spin, pivot };
    wheels.push(entry);
    if (w.front) frontPivots.push(pivot);
  }

  return { group: g, wheels, frontPivots };
}

export class Car {
  constructor(pos, yaw, color) {
    this.pos = pos.clone();
    this.yaw = yaw;
    this.speed = 0;
    this.steerAngle = 0;
    const m = buildCarMesh(color);
    this.group = m.group;
    this.wheels = m.wheels;
    this.frontPivots = m.frontPivots;
    this.group.position.copy(pos);
    this.group.rotation.y = yaw;
  }

  get forward() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  get heading() { return this.yaw; }

  update(dt, input, solidRects) {
    const gas = input.gas, brake = input.brake, steer = input.steer;
    const accel = 15, brakeDecel = 30, maxSpeed = 34, maxReverse = 12, drag = 0.5;

    if (gas > 0) this.speed = Math.min(maxSpeed, this.speed + gas * accel * dt);
    if (brake > 0) {
      if (this.speed > 0.4) this.speed = Math.max(0, this.speed - brakeDecel * dt);
      else this.speed = Math.max(-maxReverse, this.speed - 11 * dt);
    }
    // 自然阻力
    if (gas === 0 && brake === 0) this.speed *= Math.max(0, 1 - drag * dt);

    // 转向（随速度增强，倒车时反向）
    const dir = this.speed >= 0 ? 1 : -1;
    const speedF = Math.min(1, Math.abs(this.speed) / 6 + 0.12);
    this.steerAngle = lerp(this.steerAngle, steer * 0.55, 1 - Math.exp(-8 * dt));
    this.yaw += this.steerAngle * 2.6 * speedF * dir * dt;

    // 位移
    const f = this.forward;
    this.pos.x += f.x * this.speed * dt;
    this.pos.z += f.z * this.speed * dt;

    this.resolveCollisions(solidRects);

    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = this.yaw;
    // 轮子滚动与转向
    const roll = this.speed * dt / R;
    for (const w of this.wheels) w.spin.rotation.x += roll;
    for (const p of this.frontPivots) p.rotation.y = this.steerAngle;
  }

  resolveCollisions(solidRects) {
    const hx = 0.98, hz = 2.2;
    for (const r of solidRects) {
      if (this.pos.x + hx <= r.minX || this.pos.x - hx >= r.maxX) continue;
      if (this.pos.z + hz <= r.minZ || this.pos.z - hz >= r.maxZ) continue;
      // 计算最小穿透轴
      const pushX1 = (this.pos.x + hx) - r.minX;
      const pushX2 = r.maxX - (this.pos.x - hx);
      const pushZ1 = (this.pos.z + hz) - r.minZ;
      const pushZ2 = r.maxZ - (this.pos.z - hz);
      const px = Math.min(pushX1, pushX2), pz = Math.min(pushZ1, pushZ2);
      if (px < pz) {
        this.pos.x += (pushX1 < pushX2 ? -px : px);
        this.speed *= 0.35;
      } else {
        this.pos.z += (pushZ1 < pushZ2 ? -pz : pz);
        this.speed *= 0.35;
      }
    }
    // 城市边界钳制
    const lim = 150;
    this.pos.x = clamp(this.pos.x, -lim, lim);
    this.pos.z = clamp(this.pos.z, -lim, lim);
  }
}
