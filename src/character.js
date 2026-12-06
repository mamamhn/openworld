// 玩家角色：低多边形人形 + 行走动画 + 碰撞
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp } from './config.js';

function buildCharacterMesh() {
  const root = new THREE.Group();

  const skin = new THREE.MeshStandardMaterial({ color: 0xd8a878, roughness: 0.7 });
  const shirt = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.55, 0.42), roughness: 0.8 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2e3a4a, roughness: 0.85 });
  const shoes = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.9 });

  const body = new THREE.Group();
  root.add(body);

  // 腿
  const legGeo = new THREE.BoxGeometry(0.18, 0.82, 0.16);
  const makeLeg = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.82, 0);
    const leg = new THREE.Mesh(legGeo, pants);
    leg.position.y = -0.41;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.28), shoes);
    shoe.position.set(0, -0.8, 0.03);
    pivot.add(shoe);
    body.add(pivot);
    return pivot;
  };
  const legL = makeLeg(-0.11);
  const legR = makeLeg(0.11);

  // 躯干
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.26), shirt);
  torso.position.y = 1.1;
  torso.castShadow = true;
  body.add(torso);

  // 手臂
  const armGeo = new THREE.BoxGeometry(0.13, 0.58, 0.13);
  const makeArm = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.36, 0);
    const arm = new THREE.Mesh(armGeo, shirt);
    arm.position.y = -0.29;
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), skin);
    hand.position.y = -0.6;
    pivot.add(hand);
    body.add(pivot);
    return pivot;
  };
  const armL = makeArm(-0.32);
  const armR = makeArm(0.32);

  // 头
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin);
  head.position.y = 1.56;
  head.castShadow = true;
  body.add(head);
  // 头发
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x2a1d12, roughness: 0.9 }));
  hair.position.y = 1.58;
  body.add(hair);

  return { root, legL, legR, armL, armR };
}

export class Character {
  constructor(pos, yaw) {
    this.pos = pos.clone();
    this.yaw = yaw;
    this.radius = 0.35;
    this.animTime = 0;
    this.moving = false;
    const m = buildCharacterMesh();
    this.root = m.root;
    this.legL = m.legL; this.legR = m.legR;
    this.armL = m.armL; this.armR = m.armR;
    this.root.position.copy(pos);
    this.root.rotation.y = yaw;
  }

  get heading() { return this.yaw; }

  update(dt, moveDir, speed, solidRects) {
    const moving = moveDir && moveDir.lengthSq() > 0.0001;
    this.moving = moving;
    if (moving) {
      const dir = moveDir.clone().normalize();
      this.pos.x += dir.x * speed * dt;
      this.pos.z += dir.z * speed * dt;
      const target = Math.atan2(dir.x, dir.z);
      // 最短角平滑
      let d = target - this.yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * (1 - Math.exp(-12 * dt));
      this.animTime += dt * (speed / 2.2);
    }

    this.resolveCollisions(solidRects);
    this.root.position.set(this.pos.x, 0, this.pos.z);
    this.root.rotation.y = this.yaw;

    // 摆动动画
    const swing = moving ? Math.sin(this.animTime * 2.4) * 0.55 : damp(Math.sin(this.animTime) * 0, 0, 10, dt);
    this.legL.rotation.x = moving ? Math.sin(this.animTime * 2.4) * 0.55 : 0;
    this.legR.rotation.x = moving ? -Math.sin(this.animTime * 2.4) * 0.55 : 0;
    this.armL.rotation.x = moving ? -Math.sin(this.animTime * 2.4) * 0.4 : 0;
    this.armR.rotation.x = moving ? Math.sin(this.animTime * 2.4) * 0.4 : 0;
  }

  resolveCollisions(solidRects) {
    for (const r of solidRects) {
      // 圆 vs AABB 最近点
      const nx = clamp(this.pos.x, r.minX, r.maxX);
      const nz = clamp(this.pos.z, r.minZ, r.maxZ);
      const dx = this.pos.x - nx, dz = this.pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < this.radius * this.radius) {
        const d = Math.sqrt(d2) || 0.0001;
        const push = this.radius - d;
        this.pos.x += (dx / d) * push;
        this.pos.z += (dz / d) * push;
      }
    }
    const lim = 150;
    this.pos.x = clamp(this.pos.x, -lim, lim);
    this.pos.z = clamp(this.pos.z, -lim, lim);
  }
}
