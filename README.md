# 都市驰骋 · 开放世界（类 GTA 网页游戏原型）

用 Three.js 构建的 3D 开放世界风格网页游戏原型：程序化生成的偏写实城市、可驾驶车辆、可操控角色、NPC 行人与车流、简单任务链，手机与电脑浏览器均可玩。

## 试玩（公网）

- 临时公网链接（cloudflared 隧道，随时可能变）：见会话中给出的 `*.trycloudflare.com` 地址。
- 电脑：WASD/方向键移动，Shift 跑，E 上车/下车，鼠标拖动转视角。
- 手机：左下虚拟摇杆移动/转向，右侧按钮（油门/刹车/上车/跑）。

## 本地运行

```bash
cd openworld
python3 -m http.server 8787 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8787
```

## 公网隧道

```bash
cloudflared tunnel --url http://127.0.0.1:8787 --no-autoupdate
```

## 技术栈

- Three.js r160（本地 `vendor/three.module.min.js`，无 CDN 依赖）
- 程序化纹理（Canvas）：道路、人行道、建筑立面（亮窗）、屋顶、地面
- PBR 材质 + PMREM 环境反射 + 真实太阳光软阴影 + 大气雾 + 渐变天空
- 街机车辆物理 + AABB 碰撞、第三人称跟随相机、WebAudio 引擎声

## 目录

- `index.html` / `style.css` — 页面与手机触控 UI
- `src/main.js` — 渲染与主循环
- `src/city.js` — 城市生成、天空、光照
- `src/car.js` / `src/character.js` — 车辆与角色
- `src/npc.js` / `src/missions.js` / `src/ui.js` / `src/input.js` / `src/audio.js`
