// 主入口：渲染器、场景、相机、主循环、上下车与相机逻辑
import * as THREE from '../vendor/three.module.min.js';
import { CFG, clamp, damp } from './config.js';
import { buildCity, buildEnvironment } from './city.js';
import { Car } from './car.js';
import { Character } from './character.js';
import { NpcManager } from './npc.js';
import { Missions } from './missions.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { AudioEngine } from './audio.js';

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  if (window.__showErr) window.__showErr('⚠ 无法创建 WebGL 渲染器：浏览器可能禁用了硬件加速或 WebGL。请在浏览器设置里开启「硬件加速」，或改用 Chrome / Edge 打开。');
  throw e;
}
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.useLegacyLights = true;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 2000);

const env = buildEnvironment(renderer, scene);
const world = buildCity(scene);
const solidRects = world.solidRects;
const verticalXs = world.verticalXs;
const horizontalZs = world.horizontalZs;

// 玩家与车
const CAR_SPAWN = new THREE.Vector3(0, 0, 33);
const PLAYER_SPAWN = new THREE.Vector3(0, 0, 26);
const car = new Car(CAR_SPAWN, Math.PI / 2, 0x9c1f2e);
const player = new Character(PLAYER_SPAWN, 0);
scene.add(car.group);
scene.add(player.root);

const npcs = new NpcManager(scene, solidRects, verticalXs, horizontalZs);
const missions = new Missions(scene, verticalXs, horizontalZs);
const input = new Input();
const ui = new UI(verticalXs, horizontalZs);
const audio = new AudioEngine();

let mode = 'walk'; // 'walk' | 'drive'
ui.setMode(mode);
ui.setMission(missions.current.text);

// 相机状态
let camYaw = 0, camPitch = 0.18, camYawOff = 0, camPitchOff = 0;
let camDist = CFG.camDistWalk, camHeight = CFG.camHeightWalk;
const camPos = PLAYER_SPAWN.clone().add(new THREE.Vector3(0, 4, -8));

// 音频首次手势解锁
window.addEventListener('pointerdown', () => audio.ensure(), { once: false });
window.addEventListener('keydown', () => audio.ensure(), { once: false });

function handleInteract() {
  if (!input.consumeInteract()) return;
  if (mode === 'walk') {
    const d = new THREE.Vector3(car.pos.x - player.pos.x, 0, car.pos.z - player.pos.z).length();
    if (d < 4) {
      mode = 'drive';
      player.root.visible = false;
      missions.onEnterCar();
      ui.setMode(mode);
      audio.ensure();
    }
  } else {
    mode = 'walk';
    const right = new THREE.Vector3(Math.cos(car.yaw), 0, -Math.sin(car.yaw));
    player.pos.set(car.pos.x + right.x * 2.6, 0, car.pos.z + right.z * 2.6);
    player.yaw = car.yaw + Math.PI / 2;
    player.root.visible = true;
    player.root.position.set(player.pos.x, 0, player.pos.z);
    missions.onExitCar();
    ui.setMode(mode);
  }
}

function updateCamera(targetPos, targetHeading, dt) {
  const look = input.consumeCamDelta();
  camYawOff += look.x;
  camPitchOff = clamp(camPitchOff + look.y, -0.5, 0.9);

  const targetDist = mode === 'drive' ? CFG.camDistCar : CFG.camDistWalk;
  const targetHeight = mode === 'drive' ? CFG.camHeightCar : CFG.camHeightWalk;
  camDist = damp(camDist, targetDist, 4, dt);
  camHeight = damp(camHeight, targetHeight, 4, dt);
  const basePitch = mode === 'drive' ? 0.1 : 0.16;

  // 平滑目标朝向
  const targetYaw = targetHeading + camYawOff;
  let dy = targetYaw - camYaw;
  while (dy > Math.PI) dy -= Math.PI * 2;
  while (dy < -Math.PI) dy += Math.PI * 2;
  camYaw += dy * (1 - Math.exp(-7 * dt));
  camPitch = damp(camPitch, basePitch + camPitchOff, 7, dt);

  const des = new THREE.Vector3(
    targetPos.x - Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    targetPos.y + camHeight + Math.sin(camPitch) * camDist,
    targetPos.z - Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  camPos.lerp(des, 1 - Math.exp(-9 * dt));
  camera.position.copy(camPos);
  camera.lookAt(targetPos.x, targetPos.y + 1.1, targetPos.z);
}

function getCamForward() {
  return new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
}
function getCamRight() {
  return new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
}

let prev = performance.now();
let frames = 0;
let lastPixel = '';
function loop(now) {
  requestAnimationFrame(loop);
  let dt = (now - prev) / 1000;
  prev = now;
  dt = clamp(dt, 0.0001, 0.05);

  input.update();
  handleInteract();

  let focusPos, heading, speedKmh = 0;
  if (mode === 'walk') {
    const f = getCamForward(), r = getCamRight();
    const move = new THREE.Vector3().addScaledVector(f, input.moveY).addScaledVector(r, input.moveX);
    if (move.lengthSq() > 1) move.normalize();
    const spd = input.run ? 6.6 : 3.2;
    player.update(dt, move, spd, solidRects);
    focusPos = player.pos;
    heading = player.heading;
    audio.setEngine(0, false);
  } else {
    car.update(dt, input, solidRects);
    focusPos = car.pos;
    heading = car.heading;
    speedKmh = Math.abs(car.speed) * 3.6;
    audio.setEngine(Math.min(1, Math.abs(car.speed) / 34), Math.abs(car.speed) > 0.5);
  }

  npcs.update(dt, solidRects);
  missions.update(focusPos, mode, dt);
  env.updateShadows(focusPos);
  updateCamera(focusPos, heading, dt);

  // HUD
  ui.setMission(missions.current.text);
  ui.setMarkerVisible(missions.marker.visible);
  document.getElementById('speed').textContent = Math.round(speedKmh) + ' km/h';
  ui.draw(player.pos, car.pos, missions.markerPosition, true);

  renderer.render(scene, camera);

  frames++;
  if (frames % 20 === 0) {
    try {
      const gl = renderer.getContext();
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const rd = (x, y) => { const p = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return p[0] + ',' + p[1] + ',' + p[2]; };
      const cx = Math.floor(w / 2);
      lastPixel = ' 上' + rd(cx, Math.floor(h * 0.85)) + ' 中' + rd(cx, Math.floor(h * 0.5)) + ' 下' + rd(cx, Math.floor(h * 0.15));
    } catch (e) { lastPixel = ' readErr'; }
  }
  const info = renderer.info.render;
  const dbg = document.getElementById('debug');
  if (dbg) dbg.textContent = '帧' + frames + ' W' + (renderer.capabilities.isWebGL2 ? '2' : '1') + ' ' + mode + ' calls' + info.calls + ' tri' + info.triangles + lastPixel;
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(loop);
