import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const rnd = ((a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(7);
const R = (a, b) => a + (b - a) * rnd();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const isTouch = matchMedia('(pointer: coarse)').matches;

// ---------- Escena base ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const LITE = params.has('lite');
renderer.setPixelRatio(LITE ? 1 : Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = !LITE;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.7;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b18);
scene.fog = new THREE.FogExp2(0x0d1430, 0.022);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 160);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

scene.add(new THREE.HemisphereLight(0x8a9bd8, 0x1c2438, 1.5));
const moon = new THREE.DirectionalLight(0xb5c5ff, 2.0);
moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
Object.assign(moon.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
moon.shadow.bias = -0.0004;
scene.add(moon, moon.target);

const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const groundTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#1e3226'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${20 + rnd() * 30},${40 + rnd() * 40},${30 + rnd() * 25},.55)`; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2 + rnd() * 3); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(45, 45); t.colorSpace = THREE.SRGBColorSpace; return t; })();

// ---------- Mundo ----------
const obstacles = []; // {x,z,r}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const ARENA = { x: 0, z: -30, r: 14 };
const arenaFloor = new THREE.Mesh(new THREE.CircleGeometry(ARENA.r, 48), new THREE.MeshStandardMaterial({ color: 0x2a2d3c, roughness: 0.9 }));
arenaFloor.rotation.x = -Math.PI / 2; arenaFloor.position.set(ARENA.x, 0.02, ARENA.z); arenaFloor.receiveShadow = true; scene.add(arenaFloor);

const stoneGeo = new THREE.BoxGeometry(1, 0.12, 1), stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7085, roughness: 0.95 });
const stones = []; for (let z = 34; z > -17; z -= 1.15) for (let k = 0; k < 2; k++) stones.push([R(-1.7, 1.7), z + R(-.3, .3), R(0.6, 1.1)]);
for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; stones.push([ARENA.x + Math.cos(a) * ARENA.r, ARENA.z + Math.sin(a) * ARENA.r, 1.5]); }
const stoneI = new THREE.InstancedMesh(stoneGeo, stoneMat, stones.length); stoneI.receiveShadow = true;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
stones.forEach((s, i) => { M4.compose(V3.set(s[0], 0.06, s[1]), Q.setFromEuler(new THREE.Euler(0, R(0, 3), 0)), S3.set(s[2], 1, s[2] * R(0.8, 1.2))); stoneI.setMatrixAt(i, M4); stoneI.setColorAt(i, new THREE.Color().setHSL(0.62, 0.12, R(0.2, 0.36))); });
scene.add(stoneI);

// Pinos por niveles
const treeSpots = [];
for (let i = 0; i < 520 && treeSpots.length < 230; i++) {
  const x = R(-58, 58), z = R(-62, 42);
  if (Math.abs(x) < 5 && z > -18) continue;
  if (Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 2.5) continue;
  if (Math.hypot(x, z - 28) < 6) continue;
  treeSpots.push([x, z, R(0.8, 1.6)]); obstacles.push({ x, z, r: 0.55 * R(0.8, 1.6) + 0.3 });
}
const trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0x3b2a1e }), treeSpots.length);
const coneMats = [0x0e3526, 0x10402d, 0x134a33].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }));
const coneI = [0, 1, 2].map((l) => new THREE.InstancedMesh(new THREE.ConeGeometry(1.7 - l * 0.4, 2.1, 7), coneMats[l], treeSpots.length));
[trunkI, ...coneI].forEach((m) => { m.castShadow = true; scene.add(m); });
treeSpots.forEach((t, i) => { const [x, z, s] = t; const rot = new THREE.Euler(0, R(0, 6), 0);
  M4.compose(V3.set(x, 0.75 * s, z), Q.setFromEuler(rot), S3.set(s, s, s)); trunkI.setMatrixAt(i, M4);
  coneI.forEach((m, l) => { M4.compose(V3.set(x, (1.9 + l * 1.15) * s, z), Q.setFromEuler(rot), S3.set(s, s, s)); m.setMatrixAt(i, M4); }); });

// Ruinas
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x585d73, roughness: 0.95, flatShading: true });
const pillarPos = [[-5, 14], [5, 6], [-6, -8], [6, -12], [-16, -22], [16, -22], [-16, -38], [16, -38], [0, -44.5], [-9, -15], [9, -15]];
pillarPos.forEach(([x, z]) => { const h = R(2.5, 5); const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 1.1), pillarMat); p.position.set(x, h / 2, z); p.rotation.set(R(-.05, .05), R(0, 3), R(-.06, .06)); p.castShadow = p.receiveShadow = true; scene.add(p); obstacles.push({ x, z, r: 0.9 }); });

// Fuego
const fires = [];
class Fire {
  constructor(x, z, light = true) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.22, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x2c2c34, roughness: 0.6, metalness: 0.5 }));
    base.position.set(x, 0.45, z); base.castShadow = true; scene.add(base); obstacles.push({ x, z, r: 0.45 });
    const n = 26; this.pos = new Float32Array(n * 3); this.sp = Array.from({ length: n }, () => R(0.7, 1.7));
    for (let i = 0; i < n; i++) this.reset(i, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color: 0xff8a1f, size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pts.position.set(x, 0.95, z); this.pts.frustumCulled = false; scene.add(this.pts);
    this.light = light ? new THREE.PointLight(0xff8a30, 2, 14, 1.6) : null; if (this.light) { this.light.position.set(x, 1.8, z); scene.add(this.light); }
    this.ph = rnd() * 9;
  }
  reset(i, init) { this.pos[i * 3] = R(-.22, .22); this.pos[i * 3 + 1] = init ? R(0, 1.4) : 0; this.pos[i * 3 + 2] = R(-.22, .22); }
  update(dt, t) { for (let i = 0; i < this.sp.length; i++) { this.pos[i * 3 + 1] += this.sp[i] * dt; this.pos[i * 3] += Math.sin(t * 3 + i) * 0.002; if (this.pos[i * 3 + 1] > 1.5) this.reset(i); } this.pts.geometry.attributes.position.needsUpdate = true; if (this.light) this.light.intensity = 1.8 + Math.sin(t * 13 + this.ph) * 0.35 + rnd() * 0.3; }
}
[[-8, -21], [8, -21], [-8, -39], [8, -39]].forEach(([x, z]) => fires.push(new Fire(x, z, true)));
[[-3, 27], [3, 27]].forEach(([x, z]) => fires.push(new Fire(x, z, false)));

// Portales
const portals = [];
class Portal {
  constructor(x, z, name) {
    this.name = name; this.x = x; this.z = z; this.g = new THREE.Group(); this.g.position.set(x, 1.6, z);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.14, 12, 40), new THREE.MeshStandardMaterial({ color: 0x6a1fd0, emissive: 0x9b5cff, emissiveIntensity: 1.6 }));
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(1.32, 32), new THREE.MeshBasicMaterial({ color: 0xb78cff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    const n = 40; this.pp = new Float32Array(n * 3); this.ph = Array.from({ length: n }, () => [R(0, 6.28), R(0.2, 1.3), R(0.5, 1.5)]);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3));
    this.pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex, color: 0xd9b3ff, size: 0.35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.pts.frustumCulled = false;
    this.light = new THREE.PointLight(0x9b5cff, 2.4, 12, 1.5); this.g.add(this.ring, this.disc, this.pts, this.light); scene.add(this.g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.2, 20), pillarMat); base.position.set(x, 0.1, z); scene.add(base);
  }
  update(t) { this.ring.rotation.z = t * 0.6; this.disc.rotation.z = -t * 1.2; this.ph.forEach((p, i) => { const a = p[0] + t * p[2]; this.pp[i * 3] = Math.cos(a) * p[1]; this.pp[i * 3 + 1] = Math.sin(a) * p[1]; this.pp[i * 3 + 2] = Math.sin(t * 2 + i) * 0.15; }); this.pts.geometry.attributes.position.needsUpdate = true; this.light.intensity = 2.2 + Math.sin(t * 5) * 0.5; }
}
portals.push(new Portal(9, 21, 'Portal de entrada'), new Portal(-10, -9, 'Portal de salida'));
portals[0].to = portals[1]; portals[1].to = portals[0];

// Lluvia
const RAIN_N = 1300, rainPos = new Float32Array(RAIN_N * 6), rainBase = [];
for (let i = 0; i < RAIN_N; i++) rainBase.push([R(-22, 22), R(0, 22), R(-22, 22)]);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fb6ff, transparent: true, opacity: 0.28 })); rain.frustumCulled = false; scene.add(rain);

// Cajas, cofre y corazones
const crates = [], hearts = [], debris = [];
const crateMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.85 }), crateGeo = new THREE.BoxGeometry(1, 1, 1);
[[-3, 22], [3.5, 17], [-2.5, 10], [4, 2], [-4, -3], [3, -11], [-13, -14], [14, -16], [-12, -45], [13, -44]].forEach(([x, z]) => {
  const m = new THREE.Mesh(crateGeo, crateMat); m.position.set(x, 0.5, z); m.rotation.y = R(0, 3); m.castShadow = m.receiveShadow = true; scene.add(m); crates.push({ m, x, z, alive: true });
});
const chest = { x: -6.5, z: 16, open: false, got: false };
{ const g = new THREE.Group(); g.position.set(chest.x, 0, chest.z); g.rotation.y = 0.5;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 }), gold = new THREE.MeshStandardMaterial({ color: 0xc8a042, metalness: 0.8, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.85), wood); base.position.y = 0.35;
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.7, -0.42); const lid = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 0.85), wood); lid.position.set(0, 0.15, 0.42);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.02, 0.9), gold); band.position.y = 0.5;
  lidPivot.add(lid); g.add(base, lidPivot, band); [base, lid].forEach((m) => (m.castShadow = true)); scene.add(g); chest.lid = lidPivot; obstacles.push({ x: chest.x, z: chest.z, r: 0.9 });
  chest.frag = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshStandardMaterial({ color: 0x66e0ff, emissive: 0x33c8ff, emissiveIntensity: 2 })); chest.frag.position.set(chest.x, 1.2, chest.z); chest.frag.visible = false; scene.add(chest.frag);
  chest.light = new THREE.PointLight(0x55d8ff, 0, 8, 1.6); chest.light.position.set(chest.x, 1.4, chest.z); scene.add(chest.light); }

// ---------- Estado ----------
const PARRY = 0.6;
const G = { state: 'loading', t: 0, frags: 0, time: 0 };
const P = { pos: new THREE.Vector3(0, 0, 30), vel: new THREE.Vector3(), rot: Math.PI, hp: 5, inv: 0, atk: 0, atkCd: 0, atkHit: false, dodge: 0, dodgeCd: 0, parry: 0, parryCd: 0, dir: new THREE.Vector3(0, 0, -1), tp: 0, bob: 0 };
const B = { pos: new THREE.Vector3(ARENA.x, 0, ARENA.z), rot: 0, hp: 100, state: 'sleep', t: 0, flash: 0, phase2: false, attackHit: false, aggro: false };
const cam = { yaw: 0, pitch: 0.35, dist: 7.5 };
let playerRig, bossRig, mixer, actions = {}, ianRoot, bossMats = [], ianMats = [];

const hudHearts = $('hearts');
function drawHearts() { hudHearts.textContent = '❤'.repeat(Math.max(0, P.hp)) + '🖤'.repeat(Math.max(0, 5 - P.hp)); }
function msg(t, ms = 1800) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; clearTimeout(msg.t); msg.t = setTimeout(() => (m.style.opacity = 0), ms); }
function fragHud() { $('frag').textContent = `✦ Fragmentos de Recuerdo: ${G.frags}/1`; }
drawHearts(); fragHud();

// ---------- Audio ----------
let AC = null, muted = false;
function sfx(f, t = 0.12, type = 'square', vol = 0.06, slide = 0) { if (!AC || muted) return; const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t); o.connect(g).connect(AC.destination); o.start(); o.stop(n + t); }
function startAudio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); o.type = 'sine'; o.frequency.value = 55; g.gain.value = 0.03; l.frequency.value = 0.12; lg.gain.value = 0.015; l.connect(lg).connect(g.gain); o.connect(g).connect(AC.destination); o.start(); l.start(); } catch (e) {} }

// ---------- Carga de modelos ----------
function prep(root, height, color, metal) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), s = height / size.y;
  const holder = new THREE.Group(); root.scale.multiplyScalar(s); root.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s); holder.add(root);
  const mats = []; root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: metal, emissive: 0x000000 }); o.material = m; mats.push(m); } });
  return { holder, mats };
}
const loader = new GLTFLoader(); const prog = [0, 0];
const setProg = () => { const p = (prog[0] + prog[1]) / 2; $('progf').style.width = Math.round(p * 100) + '%'; };
const loadGLB = (url, i) => new Promise((res, rej) => loader.load(url, res, (e) => { if (e.total) { prog[i] = e.loaded / e.total; setProg(); } }, rej));
Promise.all([loadGLB('models/ian.glb', 0), loadGLB('models/vigilante.glb', 1)]).then(([ian, vig]) => {
  // Ian (modelo estático, animación procedural)
  const a = prep(ian.scene, 1.85, 0xb4c2e8, 0.45); ianMats = a.mats;
  playerRig = new THREE.Group(); const yawG = new THREE.Group(), pivot = new THREE.Group(); pivot.position.y = 0.92; a.holder.position.y = -0.92; pivot.add(a.holder); yawG.add(pivot); playerRig.add(yawG); playerRig.yaw = yawG; playerRig.pivot = pivot; scene.add(playerRig);
  const swordG = new THREE.Group(); swordG.position.set(-0.86, 1.36, 0.12);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 1.3), new THREE.MeshStandardMaterial({ color: 0xdbe8ff, emissive: 0x6fa0ff, emissiveIntensity: 1.4, metalness: 0.8, roughness: 0.25 })); blade.position.z = 0.72;
  const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.07), new THREE.MeshStandardMaterial({ color: 0xc8a042, metalness: 0.8, roughness: 0.35 })); hilt.position.z = 0.06;
  swordG.add(blade, hilt); swordG.rotation.x = -0.35; a.holder.add(swordG); playerRig.sword = swordG;
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0x4a6bd8, emissive: 0x1a3a9a, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.35 }));
  shield.position.set(0.86, 1.3, 0.22); shield.rotation.z = Math.PI / 2; shield.rotation.y = 0.3; a.holder.add(shield); playerRig.shield = shield;
  // El Vigilante (malla con esqueleto + 3 animaciones)
  const b = prep(vig.scene, 3.0, 0x5a6190, 0.55); bossMats = b.mats; bossRig = new THREE.Group(); bossRig.add(b.holder); scene.add(bossRig);
  vig.animations.forEach((c) => c.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const v = tr.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } } }));
  mixer = new THREE.AnimationMixer(vig.scene);
  vig.animations.forEach((c) => (actions[c.name] = mixer.clipAction(c)));
  actions.death.setLoop(THREE.LoopOnce, 1); actions.death.clampWhenFinished = true; actions.attack.setLoop(THREE.LoopOnce, 1); actions.attack.clampWhenFinished = true;
  actions.run.play(); actions.run.paused = true; actions.run.time = 0.2; mixer.update(0);
  $('prog').style.display = 'none'; $('loadtxt').style.display = 'none'; $('go').style.display = 'inline-block'; G.state = 'ready';
  if (params.has('autostart')) beginGame();
}).catch((e) => { $('loadtxt').textContent = 'No se pudieron cargar los modelos: ' + e; });

// ---------- Entrada ----------
const keys = {}, pressed = new Set(); const touch = { x: 0, y: 0 }; let locked = false;
addEventListener('keydown', (e) => { if (e.repeat) return; keys[e.code] = true; pressed.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', (e) => (keys[e.code] = false));
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && G.state === 'playing' && !isTouch) setPause(true); });
addEventListener('mousemove', (e) => { if (locked && G.state === 'playing') { cam.yaw -= e.movementX * 0.0024; cam.pitch = clamp(cam.pitch + e.movementY * 0.0024, -0.15, 1.0); } });
canvas.addEventListener('mousedown', (e) => { if (G.state !== 'playing' || isTouch) return; if (!locked) { canvas.requestPointerLock?.(); return; } if (e.button === 0) pressed.add('Attack'); });
document.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); pressed.add({ attack: 'Attack', dodge: 'Space', parry: 'KeyQ', use: 'KeyE' }[b.dataset.a]); }));
if (isTouch) { $('touch').style.display = 'block'; const st = $('stick'), kn = $('knob'); let id = null;
  const mv = (e) => { const r = st.getBoundingClientRect(), dx = e.clientX - (r.left + 65), dy = e.clientY - (r.top + 65), d = Math.min(1, Math.hypot(dx, dy) / 55), a = Math.atan2(dy, dx); touch.x = Math.cos(a) * d; touch.y = Math.sin(a) * d; kn.style.transform = `translate(${touch.x * 40}px,${touch.y * 40}px)`; };
  st.addEventListener('pointerdown', (e) => { id = e.pointerId; st.setPointerCapture(id); mv(e); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); });
  const up = () => { id = null; touch.x = touch.y = 0; kn.style.transform = ''; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  let lx = null; canvas.addEventListener('pointerdown', (e) => (lx = [e.clientX, e.clientY])); canvas.addEventListener('pointermove', (e) => { if (lx && G.state === 'playing') { cam.yaw -= (e.clientX - lx[0]) * 0.006; cam.pitch = clamp(cam.pitch + (e.clientY - lx[1]) * 0.004, -0.15, 1.0); lx = [e.clientX, e.clientY]; } }); canvas.addEventListener('pointerup', () => (lx = null)); }
const pad = { prev: [] };
function gp() { const g = (navigator.getGamepads?.() || []).find((x) => x && x.connected); if (!g) return null; const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v); const out = { lx: dz(g.axes[0] || 0), ly: dz(g.axes[1] || 0), rx: dz(g.axes[2] || 0), ry: dz(g.axes[3] || 0) };
  [[2, 'Attack'], [0, 'Space'], [1, 'KeyQ'], [3, 'KeyE'], [9, 'Escape']].forEach(([i, k]) => { const d = g.buttons[i]?.pressed; if (d && !pad.prev[i]) pressed.add(k); pad.prev[i] = d; }); return out; }

function beginGame() { if (G.state !== 'ready') return; startAudio(); $('start').style.display = 'none'; G.state = 'playing'; if (!isTouch && !params.has('nolock')) canvas.requestPointerLock?.(); msg('Sigue el sendero de piedra hasta la arena…', 3500); }
$('go').addEventListener('click', beginGame);
const reload = () => location.reload();
$('restart1').addEventListener('click', reload); $('restart2').addEventListener('click', reload);
$('resume').addEventListener('click', () => setPause(false));
function setPause(p) { if (p && G.state === 'playing') { G.state = 'paused'; $('pause').style.display = 'flex'; document.exitPointerLock?.(); } else if (!p && G.state === 'paused') { G.state = 'playing'; $('pause').style.display = 'none'; if (!isTouch) canvas.requestPointerLock?.(); } }

// ---------- Efectos ----------
const fx = [];
function burst(pos, color, n = 10, spd = 3, life = 0.6, size = 0.12) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color, transparent: true })); m.position.copy(pos); scene.add(m); fx.push({ m, v: new THREE.Vector3(R(-1, 1), R(0.3, 1.4), R(-1, 1)).multiplyScalar(spd), life, max: life }); } }
const slash = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.3, 24, 1, -0.9, 1.8), new THREE.MeshBasicMaterial({ color: 0xcfe2ff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); slash.rotation.x = -Math.PI / 2; slash.visible = false; scene.add(slash);
const parryRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0x66aaff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); parryRing.visible = false; scene.add(parryRing);
const heartMat = new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0xff1744, emissiveIntensity: 1.2 });
function dropHeart(x, z) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), heartMat); m.position.set(x, 0.6, z); scene.add(m); hearts.push({ m, x, z }); }
function breakCrate(c) { if (!c.alive) return; c.alive = false; c.m.visible = false; burst(c.m.position.clone().setY(0.5), 0x9a6a3c, 12, 4, 0.8, 0.18); sfx(160, 0.18, 'sawtooth', 0.07, -80); if (rnd() < 0.4) dropHeart(c.x, c.z); }

// ---------- Daño ----------
function hurtPlayer(n = 1) {
  if (P.inv > 0 || G.state !== 'playing') return;
  P.hp -= n; P.inv = 1.2; drawHearts(); $('hurt').style.opacity = 1; setTimeout(() => ($('hurt').style.opacity = 0), 250); sfx(110, 0.3, 'sawtooth', 0.12, -60);
  const d = P.pos.clone().sub(B.pos).setY(0).normalize(); P.vel.addScaledVector(d, 9);
  if (P.hp <= 0) { G.state = 'dead'; document.exitPointerLock?.(); $('endt').textContent = 'Has caído…'; $('endp').textContent = 'La noche te reclama. Aprende los tiempos del Vigilante y vuelve a intentarlo.'; setTimeout(() => ($('end').style.display = 'flex'), 900); }
}
function damageBoss(n) {
  if (B.state === 'dead') return; B.hp = Math.max(0, B.hp - n); B.flash = 0.15; $('bossfill').style.width = B.hp + '%'; sfx(260, 0.1, 'square', 0.08, -120); burst(B.pos.clone().setY(1.7), 0xff6a4a, 8, 3.5, 0.5);
  if (!B.phase2 && B.hp <= 50) { B.phase2 = true; msg('¡El Vigilante se enfurece!', 2200); sfx(70, 0.8, 'sawtooth', 0.12, -20); }
  if (B.hp <= 0) { B.state = 'dead'; B.t = 0; actions.attack.stop(); actions.run.stop(); actions.death.reset().play(); msg('¡El Vigilante ha caído!', 3000); setTimeout(win, 3600); }
}
function win() { if (G.state !== 'playing') return; G.state = 'won'; document.exitPointerLock?.(); $('endt').textContent = '¡Victoria!'; $('endp').textContent = `Derrotaste a El Vigilante en ${Math.round(G.time)} s. Fragmentos de Recuerdo: ${G.frags}/1.`; $('end').style.display = 'flex'; }

// ---------- Actualización ----------
function collide(pos, r = 0.45) { for (const o of obstacles) { const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 0.001) { pos.x = o.x + (dx / d) * m; pos.z = o.z + (dz / d) * m; } } pos.x = clamp(pos.x, -58, 58); pos.z = clamp(pos.z, -62, 38); }
const bossDist = () => Math.hypot(P.pos.x - B.pos.x, P.pos.z - B.pos.z);

function updatePlayer(dt, g) {
  if (P.hp <= 0) return;
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.x + (g ? g.lx : 0);
  let mz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + touch.y + (g ? g.ly : 0);
  const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), dir = new THREE.Vector3(sy * mz + cy * mx, 0, cy * mz - sy * mx);
  const moving = dir.lengthSq() > 0.01;
  P.inv = Math.max(0, P.inv - dt); P.atkCd -= dt; P.dodgeCd -= dt; P.parryCd -= dt;
  const busy = P.atk > 0, speed = busy ? 1.8 : 5.8;
  // acciones
  if (pressed.has('Attack') || pressed.has('KeyJ')) { if (P.atkCd <= 0 && P.dodge <= 0) { P.atk = 0.38; P.atkCd = 0.5; P.atkHit = false; sfx(420, 0.12, 'triangle', 0.07, 220); const d = bossDist(); if (B.state !== 'dead' && d < 6.5) P.rot = Math.atan2(B.pos.x - P.pos.x, B.pos.z - P.pos.z); P.vel.set(Math.sin(P.rot) * 5, 0, Math.cos(P.rot) * 5); slash.visible = true; } }
  if (pressed.has('Space') && P.dodgeCd <= 0 && P.dodge <= 0) { P.dodge = 0.36; P.dodgeCd = 0.85; P.inv = Math.max(P.inv, 0.45); const dd = moving ? dir.clone().normalize() : new THREE.Vector3(Math.sin(P.rot), 0, Math.cos(P.rot)); P.dir.copy(dd); sfx(200, 0.2, 'sine', 0.06, 200); }
  if (pressed.has('KeyQ') && P.parryCd <= 0) { P.parry = PARRY; P.parryCd = 1.0; sfx(520, 0.1, 'sine', 0.06, 300); }
  // movimiento
  if (P.dodge > 0) { P.dodge -= dt; P.vel.copy(P.dir).multiplyScalar(14); }
  else if (moving) { P.vel.lerp(dir.clone().normalize().multiplyScalar(speed * Math.min(1, len)), 1 - Math.exp(-14 * dt)); if (!busy) P.rot += angDiff(P.rot, Math.atan2(dir.x, dir.z)) * (1 - Math.exp(-14 * dt)); }
  else P.vel.multiplyScalar(Math.exp(-12 * dt));
  P.pos.addScaledVector(P.vel, dt); collide(P.pos);
  // ataque: golpe a mitad de animación
  if (P.atk > 0) { P.atk -= dt; const prog = 1 - P.atk / 0.38;
    slash.position.set(P.pos.x + Math.sin(P.rot) * 0.4, 1.1, P.pos.z + Math.cos(P.rot) * 0.4); slash.rotation.z = P.rot - Math.PI / 2 + (prog - 0.5) * 1.2; slash.material.opacity = Math.sin(prog * Math.PI) * 0.8; if (P.atk <= 0) slash.visible = false;
    if (!P.atkHit && prog > 0.3) { P.atkHit = true;
      const fwd = new THREE.Vector3(Math.sin(P.rot), 0, Math.cos(P.rot));
      if (B.state !== 'dead' && bossDist() < 3.9) { const to = B.pos.clone().sub(P.pos).setY(0).normalize(); if (fwd.dot(to) > 0.25) damageBoss(rnd() < 0.15 ? 11 : 7); }
      crates.forEach((c) => { if (c.alive && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 2.7 && fwd.dot(new THREE.Vector3(c.x - P.pos.x, 0, c.z - P.pos.z).normalize()) > 0.2) breakCrate(c); }); } }
  // parry
  if (P.parry > 0) { P.parry -= dt; parryRing.visible = true; parryRing.position.set(P.pos.x + Math.sin(P.rot) * 0.9, 1.1, P.pos.z + Math.cos(P.rot) * 0.9); parryRing.rotation.y = P.rot; parryRing.scale.setScalar(1 + (PARRY - P.parry) * 1.2); parryRing.material.opacity = Math.max(0, P.parry / PARRY) * 0.9; if (P.parry <= 0) parryRing.visible = false; }
  // cajas por contacto, corazones, portales, cofre
  crates.forEach((c) => { if (c.alive && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 1.05) breakCrate(c); });
  for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; if (Math.hypot(h.x - P.pos.x, h.z - P.pos.z) < 1.2) { scene.remove(h.m); hearts.splice(i, 1); if (P.hp < 5) { P.hp++; drawHearts(); msg('+1 vida', 900); sfx(700, 0.2, 'sine', 0.07, 300); } } }
  P.tp -= dt; portals.forEach((p) => { if (P.tp <= 0 && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 1.5) { P.pos.set(p.to.x + 2.6, 0, p.to.z + 2.6); P.vel.set(0, 0, 0); P.tp = 2.5; cam.yaw = Math.atan2(-(p.to.x - P.pos.x), -(p.to.z - P.pos.z)) + Math.PI; sfx(300, 0.5, 'sine', 0.09, 500); burst(P.pos.clone().setY(1), 0xb78cff, 18, 4, 0.8); msg('Teletransporte', 1000); } });
  const dc = Math.hypot(chest.x - P.pos.x, chest.z - P.pos.z);
  if (!chest.open && dc < 2.6) msg_once('Pulsa E para abrir el cofre');
  if (pressed.has('KeyE') && !chest.open && dc < 2.6) { chest.open = true; chest.frag.visible = true; chest.light.intensity = 2; sfx(500, 0.4, 'sine', 0.08, 400); msg('El cofre se abre…', 1400); }
  if (chest.open && !chest.got && dc < 1.5) { chest.got = true; G.frags++; fragHud(); chest.frag.visible = false; chest.light.intensity = 0; sfx(880, 0.6, 'sine', 0.09, 600); msg('Fragmento de Recuerdo obtenido: “Ian recuerda por qué lucha.”', 3600); }
  // animación procedural de Ian
  const sp = Math.hypot(P.vel.x, P.vel.z); P.bob += dt * (6 + sp * 1.6);
  playerRig.position.copy(P.pos); playerRig.yaw.rotation.y = P.rot;
  const flip = P.dodge > 0 ? (1 - P.dodge / 0.36) * Math.PI * 2 : 0, swing = P.atk > 0 ? Math.sin((1 - P.atk / 0.38) * Math.PI) : 0;
  playerRig.pivot.rotation.set(flip + Math.min(0.25, sp * 0.03) + swing * 0.28, 0, Math.sin(P.bob) * 0.05 * Math.min(1, sp) + swing * -0.18);
  playerRig.pivot.position.y = 0.92 + Math.abs(Math.sin(P.bob)) * 0.07 * Math.min(1, sp / 3);
  playerRig.sword.rotation.set(-0.35 + swing * 0.5, P.atk > 0 ? (0.5 - (1 - P.atk / 0.38)) * 2.6 : 0, 0); playerRig.shield.material.emissiveIntensity = P.parry > 0 ? 2.5 : 0.6;
  const blink = P.inv > 0 && P.dodge <= 0 ? Math.floor(G.t * 20) % 2 === 0 : false; playerRig.visible = !blink;
}
let onceT = 0; function msg_once(t) { if (G.t - onceT > 3) { onceT = G.t; msg(t, 1600); } }

function updateBoss(dt) {
  if (!bossRig) return; const d = bossDist(); B.t += dt; mixer.update(B.state === 'stagger' ? 0 : dt);
  B.flash = Math.max(0, B.flash - dt);
  const tele = B.state === 'windup' ? 0.6 + Math.sin(B.t * 30) * 0.4 : 0; bossMats.forEach((m) => { m.emissive.setRGB(B.flash > 0 ? 0.7 : tele * 0.8, B.flash > 0 ? 0.15 : 0, 0); });
  const face = () => { B.rot += angDiff(B.rot, Math.atan2(P.pos.x - B.pos.x, P.pos.z - B.pos.z)) * (1 - Math.exp(-6 * dt)); };
  const sp = B.phase2 ? 4.4 : 3.5;
  switch (B.state) {
    case 'sleep': if (d < 20) { B.state = 'chase'; B.aggro = true; $('boss').style.display = 'block'; msg('El Vigilante despierta', 2200); sfx(60, 1.0, 'sawtooth', 0.12, -15); actions.run.paused = false; actions.run.play(); } break;
    case 'chase': face(); if (d > 3.2) { B.pos.x += Math.sin(B.rot) * sp * dt; B.pos.z += Math.cos(B.rot) * sp * dt; } else { B.state = 'windup'; B.t = 0; actions.run.paused = true; sfx(180, 0.5, 'sawtooth', 0.09, 160); msg_once('¡Prepara el parry (Q) o esquiva!'); } break;
    case 'windup': face(); if (B.t > (B.phase2 ? 0.55 : 0.8)) { B.state = 'attack'; B.t = 0; B.attackHit = false; actions.attack.reset().play(); actions.run.stop(); } break;
    case 'attack': if (!B.attackHit && B.t > 0.85) { B.attackHit = true; if (bossDist() < 4.6) { if (P.parry > 0) { B.state = 'stagger'; B.t = 0; sfx(900, 0.35, 'square', 0.1, -300); msg('¡PARRY!', 1200); burst(P.pos.clone().setY(1.2), 0x66aaff, 20, 5, 0.7); damageBoss(14); if (B.hp > 0) B.state = 'stagger'; } else hurtPlayer(1); } }
      if (B.state === 'attack' && B.t > 1.6) { B.state = 'recover'; B.t = 0; actions.run.paused = true; actions.attack.fadeOut(0.2); } break;
    case 'recover': if (B.t > 0.7) { B.state = 'chase'; actions.attack.stop(); actions.run.reset().play(); } break;
    case 'stagger': if (B.t > 2.2) { B.state = 'chase'; actions.attack.stop(); actions.run.reset().play(); } break;
  }
  collide(B.pos, 0.8); const ds = Math.hypot(B.pos.x - ARENA.x, B.pos.z - ARENA.z); if (ds > 30) { B.pos.x = ARENA.x + ((B.pos.x - ARENA.x) / ds) * 30; B.pos.z = ARENA.z + ((B.pos.z - ARENA.z) / ds) * 30; }
  bossRig.position.copy(B.pos); bossRig.rotation.y = B.rot;
}

function updateWorld(dt, t) {
  fires.forEach((f) => f.update(dt, t)); portals.forEach((p) => p.update(t));
  chest.lid.rotation.x += ((chest.open ? -1.25 : 0) - chest.lid.rotation.x) * (1 - Math.exp(-6 * dt)); chest.frag.rotation.y = t * 2; chest.frag.position.y = 1.2 + Math.sin(t * 3) * 0.1;
  hearts.forEach((h) => { h.m.position.y = 0.6 + Math.sin(t * 4) * 0.1; });
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.life -= dt; f.v.y -= 9 * dt; f.m.position.addScaledVector(f.v, dt); f.m.material.opacity = Math.max(0, f.life / f.max); if (f.life <= 0) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); fx.splice(i, 1); } }
  for (let i = 0; i < RAIN_N; i++) { const b = rainBase[i]; b[1] -= 24 * dt; if (b[1] < 0) b[1] += 22; rainPos.set([b[0], b[1], b[2], b[0] + 0.12, b[1] + 0.7, b[2] + 0.05], i * 6); }
  rainGeo.attributes.position.needsUpdate = true; rain.position.set(P.pos.x, 0, P.pos.z);
  moon.position.set(P.pos.x + 18, 30, P.pos.z + 12); moon.target.position.copy(P.pos);
}

function updateCamera(dt, g) {
  if (g) { cam.yaw -= g.rx * 2.4 * dt; cam.pitch = clamp(cam.pitch + g.ry * 1.6 * dt, -0.15, 1.0); }
  const t = P.pos.clone().setY(1.6), off = new THREE.Vector3(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist);
  const want = t.clone().add(off); want.y = Math.max(0.5, want.y); camera.position.lerp(want, 1 - Math.exp(-14 * dt)); camera.lookAt(t);
}

// ---------- Bucle ----------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05); G.t += dt;
  const g = gp();
  if (pressed.has('Escape')) setPause(G.state === 'playing');
  if (pressed.has('KeyM')) muted = !muted;
  if (pressed.has('KeyR') && (G.state === 'dead' || G.state === 'won' || G.state === 'paused')) reload();
  if (G.state === 'playing') { G.time += dt; updatePlayer(dt, g); updateBoss(dt); updateWorld(dt, G.t); updateCamera(dt, g); }
  else if (G.state === 'ready' || G.state === 'loading') { cam.yaw += dt * 0.15; if (playerRig) { playerRig.position.copy(P.pos); playerRig.yaw.rotation.y = P.rot; } updateWorld(dt, G.t); updateCamera(dt, null); }
  else if (G.state === 'dead' || G.state === 'won') { if (bossRig) updateBoss(dt); updateWorld(dt, G.t); }
  pressed.clear();
  renderer.render(scene, camera);
}
camera.position.set(0, 3, 38); frame();
window.__game = { G, P, B, cam, scene, crates, chest, portals, hearts, get boss() { return bossRig; }, get ian() { return playerRig; }, get ready() { return !!playerRig; } };
