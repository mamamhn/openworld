// 程序化城市：地面、道路、街区、建筑、路灯、树木、天空、光照
import * as THREE from '../vendor/three.module.min.js';
import { CFG, rand, randInt } from './config.js';
import { roadTexture, sidewalkTexture, groundTexture, facadeTexture, roofTexture } from './textures.js';

const p = CFG.pitch;
const bs = CFG.blockSize;
const rw = CFG.roadWidth;
const n = CFG.blocksPerSide;
const half = CFG.cityHalf;

// 街区中心坐标：i 从 0..n-1 → -2p,-p,0,p,2p
function blockCenter(i) { return (i - (n - 1) / 2) * p; }

export function buildCity(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const solidRects = [];   // 建筑碰撞盒（2D AABB）

  // ---- 地面（草地）----
  const groundSize = half * 2 + 200;
  const groundTex = groundTexture();
  groundTex.repeat.set(groundSize / 16, groundSize / 16);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(groundSize, groundSize),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // ---- 街区人行道底板 ----
  const swTex = sidewalkTexture();
  const padMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.95, metalness: 0 });
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const cx = blockCenter(i), cz = blockCenter(j);
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(bs, bs), padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(cx, 0.02, cz);
      pad.receiveShadow = true;
      group.add(pad);
    }
  }

  // ---- 道路 ----
  const roadMatH = new THREE.MeshStandardMaterial({ map: roadTexture(false), roughness: 0.9, metalness: 0 });
  const roadMatV = new THREE.MeshStandardMaterial({ map: roadTexture(true), roughness: 0.9, metalness: 0 });
  const roadHalf = half; // 道路长度 = 城市跨度
  const verticalXs = [], horizontalZs = [];
  // 内部道路 + 两条外围道路
  for (let k = 0; k <= n - 2; k++) { verticalXs.push(blockCenter(k) + p / 2); horizontalZs.push(blockCenter(k) + p / 2); }
  verticalXs.push(blockCenter(0) - p / 2, blockCenter(n - 1) + p / 2);
  horizontalZs.push(blockCenter(0) - p / 2, blockCenter(n - 1) + p / 2);
  verticalXs.sort((a, b) => a - b);
  horizontalZs.sort((a, b) => a - b);

  for (const x of verticalXs) {
    const len = half * 2;
    const tex = roadMatV.map.clone();
    tex.repeat.set(1, len / rw);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rw, len), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.03, 0);
    m.receiveShadow = true;
    group.add(m);
  }
  for (const z of horizontalZs) {
    const len = half * 2;
    const tex = roadMatH.map.clone();
    tex.repeat.set(len / rw, 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, rw), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.03, z);
    m.receiveShadow = true;
    group.add(m);
  }

  // ---- 建筑 ----
  const buildHalf = bs / 2 - CFG.sidewalk; // 可建区半宽 ≈ 19
  const palette = ['#8f8b84', '#9a938a', '#7f7c74', '#a89f93', '#8a8580', '#9d958a', '#b0a89b', '#6f6d68'];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const cx = blockCenter(i), cz = blockCenter(j);
      const r = Math.random();
      if (r < 0.12) {
        // 公园：草地 + 树
        const parkTex = groundTexture();
        parkTex.repeat.set(2, 2);
        const park = new THREE.Mesh(new THREE.PlaneGeometry(bs - 1, bs - 1), new THREE.MeshStandardMaterial({ map: parkTex, roughness: 1 }));
        park.rotation.x = -Math.PI / 2;
        park.position.set(cx, 0.03, cz);
        park.receiveShadow = true;
        group.add(park);
        for (let t = 0; t < 5; t++) {
          const tx = cx + rand(-buildHalf + 2, buildHalf - 2), tz = cz + rand(-buildHalf + 2, buildHalf - 2);
          group.add(makeTree(new THREE.Vector3(tx, 0, tz)));
        }
        continue;
      }
      const base = palette[(Math.random() * palette.length) | 0];
      let layouts;
      if (r < 0.42) {
        // 高楼塔
        const s = rand(26, 34);
        layouts = [{ x: cx, z: cz, w: s, d: s, h: rand(24, 44) }];
      } else if (r < 0.80) {
        const s = rand(28, 34);
        layouts = [{ x: cx, z: cz, w: s, d: s, h: rand(10, 22) }];
      } else {
        // 2x2 分割
        const s = 15, off = 11;
        layouts = [
          { x: cx - off, z: cz - off, w: s, d: s, h: rand(8, 16) },
          { x: cx + off, z: cz - off, w: s, d: s, h: rand(8, 16) },
          { x: cx - off, z: cz + off, w: s, d: s, h: rand(8, 16) },
          { x: cx + off, z: cz + off, w: s, d: s, h: rand(8, 16) },
        ];
      }
      for (const L of layouts) {
        group.add(makeBuilding(L.x, L.z, L.w, L.d, L.h, base));
        solidRects.push({ minX: L.x - L.w / 2, maxX: L.x + L.w / 2, minZ: L.z - L.d / 2, maxZ: L.z + L.d / 2 });
      }
    }
  }

  // ---- 路灯 ----
  for (const x of verticalXs) {
    for (let z = -half + 20; z <= half - 20; z += p) {
      group.add(makeLamp(new THREE.Vector3(x + rw / 2 + 1.2, 0, z)));
    }
  }

  return { group, solidRects, verticalXs, horizontalZs };
}

function makeBuilding(x, z, w, d, h, base) {
  const g = new THREE.Group();
  const floors = Math.max(3, Math.min(16, Math.round(h / 3.1)));
  const sideMat = new THREE.MeshStandardMaterial({ map: facadeTexture({ base, floors, cols: 5, lit: 0.4 }), roughness: 0.82, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.9, metalness: 0 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]);
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  // 高塔加一个内收的上层，丰富轮廓
  if (h > 24) {
    const tw = w * 0.6, td = d * 0.6, th = rand(8, 14);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]);
    upper.position.set(rand(-w * 0.1, w * 0.1), h + th / 2, rand(-d * 0.1, d * 0.1));
    upper.castShadow = true;
    g.add(upper);
  }
  g.position.set(x, 0, z);
  return g;
}

function makeTree(pos) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4326, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.28 + Math.random() * 0.06, 0.5, 0.32 + Math.random() * 0.1), roughness: 1 });
  const h = rand(2.4, 3.6);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, h, 6), trunkMat);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);
  const fs = h * 0.55;
  const f1 = new THREE.Mesh(new THREE.SphereGeometry(fs, 8, 7), leafMat);
  f1.position.y = h + fs * 0.4;
  f1.castShadow = true;
  g.add(f1);
  const f2 = new THREE.Mesh(new THREE.SphereGeometry(fs * 0.72, 8, 7), leafMat);
  f2.position.set(fs * 0.4, h + fs * 0.15, fs * 0.15);
  f2.castShadow = true;
  g.add(f2);
  g.position.copy(pos);
  return g;
}

function makeLamp(pos) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.6, metalness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 8), poleMat);
  pole.position.y = 3.1;
  pole.castShadow = true;
  g.add(pole);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffe9b0, emissiveIntensity: 0.6, roughness: 0.4 }));
  head.position.y = 6.15;
  g.add(head);
  g.position.copy(pos);
  return g;
}

// ---- 天空 + 光照 ----
export function buildEnvironment(renderer, scene) {
  const sunDir = new THREE.Vector3(-0.5, 0.82, -0.4).normalize();
  const skyColor = new THREE.Color('#8ec2f0');
  scene.background = skyColor;
  scene.fog = new THREE.Fog(skyColor.clone(), CFG.fogNear, CFG.fogFar);

  // 光照：环境光兜底，保证物体一定可见
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x7a7667, 0.55));

  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -50;
  sun.shadow.camera.right = 50;
  sun.shadow.camera.top = 50;
  sun.shadow.camera.bottom = -50;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 320;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.position.copy(sunDir).multiplyScalar(150);
  sun.target.position.set(0, 0, 0);
  scene.add(sun);
  scene.add(sun.target);

  function updateShadows(focus) {
    sun.position.copy(focus).addScaledVector(sunDir, 150);
    sun.target.position.copy(focus);
    sun.target.updateMatrixWorld();
  }

  return { sun, sunDir, updateShadows };
}
