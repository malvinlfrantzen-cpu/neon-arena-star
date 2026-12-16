import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createPowerups, POWER_TYPES} from './powerups.js';
import {createArena, R} from './arena.js';
import {createFx} from './fx.js';
import {createGun} from './gun.js';
import {createZombies} from './zombies.js';
import {sfx} from './sfx.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches;
const EYE = 1.6;              // eye height
const GRAVITY = 24, JUMP_V = 8.5, MOVE_SPEED = 6.5;
const SENS = 0.0022;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- renderer / scene ----------
const root = $('game-root');
const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
root.appendChild(renderer.domElement);
const canvas = renderer.domElement;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060d);
scene.fog = new THREE.FogExp2(0x05060d, 0.022);
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
camera.rotation.order = 'YXZ';
scene.add(camera);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.7, 0.5, 0.4));
composer.addPass(new OutputPass());
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x4466aa, 0x110022, 0.6));
const sun = new THREE.DirectionalLight(0xaaccff, 1.0);
sun.position.set(15, 30, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -35, right: 35, top: 35, bottom: -35, far: 90});
scene.add(sun);
const pLight = new THREE.PointLight(0x00ffff, 25, 16);
scene.add(pLight);

// ---------- world ----------
const arena = createArena(scene);
const fx = createFx(scene);
const PU = createPowerups(scene, arena.solidAt, R);
const P = {pos: new THREE.Vector3(0, 0, 16), vel: new THREE.Vector3(), vy: 0, onGround: true,
  yaw: 0, pitch: 0, hp: 100, cool: 0, hurtFlash: 0, bobT: 0};
let state = 'menu', score = 0, wave = 1, combo = 0, comboT = 0, shake = 0;
const gun = createGun(camera);
const Z = createZombies({scene, renderer, R, eye: EYE, player: P, solidAt: arena.solidAt,
  pushOut: arena.pushOut, fx, events: {hurt: n => hurt(n), kill: onKill}});

// ---------- input ----------
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const mouse = {down: false};
const touch = {moveX: 0, moveY: 0, moveId: null, ox: 0, oy: 0, lookId: null, lx: 0, ly: 0, fire: false, jump: false};
const locked = () => document.pointerLockElement === canvas;
function look(dx, dy) {
  P.yaw -= dx * SENS;
  P.pitch = clamp(P.pitch - dy * SENS, -1.3, 1.3);
}
function lockPointer() {
  if (isTouch) return;
  const p = canvas.requestPointerLock?.();
  p?.catch?.(() => {});
}
canvas.addEventListener('mousedown', e => {
  if (e.button !== 0 || state !== 'play') return;
  mouse.down = true;
  if (!locked()) lockPointer();
});
addEventListener('mouseup', () => { mouse.down = false; });
addEventListener('mousemove', e => {
  if (state === 'play' && (locked() || mouse.down)) look(e.movementX, e.movementY);
});
document.addEventListener('pointerlockchange', () => {
  if (!locked() && state === 'play' && !isTouch) {
    state = 'paused';
    mouse.down = false;
    showMenu('PAUSED', 'Click resume to get back into the arena.', 'RESUME');
  }
});
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' || state !== 'play') return;
  if (e.clientX < innerWidth * .5 && touch.moveId === null) {
    touch.moveId = e.pointerId; touch.ox = e.clientX; touch.oy = e.clientY;
  } else if (touch.lookId === null) {
    touch.lookId = e.pointerId; touch.lx = e.clientX; touch.ly = e.clientY;
  }
});
addEventListener('pointermove', e => {
  if (e.pointerType !== 'touch') return;
  if (e.pointerId === touch.moveId) {
    const dx = e.clientX - touch.ox, dy = e.clientY - touch.oy, l = Math.hypot(dx, dy) || 1, k = Math.min(l / 50, 1);
    touch.moveX = dx / l * k; touch.moveY = dy / l * k;
  } else if (e.pointerId === touch.lookId) {
    look(e.clientX - touch.lx, e.clientY - touch.ly);
    touch.lx = e.clientX; touch.ly = e.clientY;
  }
});
const endTouch = e => {
  if (e.pointerId === touch.moveId) { touch.moveId = null; touch.moveX = touch.moveY = 0; }
  if (e.pointerId === touch.lookId) touch.lookId = null;
};
addEventListener('pointerup', endTouch);
addEventListener('pointercancel', endTouch);
const fireBtn = $('fire'), jumpBtn = $('jump');
if (isTouch) { fireBtn.classList.remove('hidden'); jumpBtn.classList.remove('hidden'); }
for (const [el, key] of [[fireBtn, 'fire'], [jumpBtn, 'jump']]) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); touch[key] = true; });
  const off = () => { touch[key] = false; };
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('pointerleave', off);
}

// ---------- game flow ----------
function showMenu(title, msg, btn) {
  $('title').textContent = title; $('msg').textContent = msg;
  $('start').textContent = btn; $('menu').style.display = 'flex';
}
function hideMenu() { $('menu').style.display = 'none'; }
function gameOver() {
  state = 'over';
  sfx('sfx.gameOver');
  document.exitPointerLock?.();
  showMenu('GAME OVER', `Overrun at wave ${wave} · Score ${score}`, 'RETRY');
}
function hurt(n) {
  if (state !== 'play') return;
  if (PU.buffs.shield > 0) {
    fx.burst(new THREE.Vector3(P.pos.x, P.pos.y + .8, P.pos.z), POWER_TYPES.shield.col, 10, 5);
    return;
  }
  P.hp -= n; shake = Math.max(shake, .5); P.hurtFlash = 1;
  sfx('sfx.hurt');
  fx.burst(new THREE.Vector3(P.pos.x, P.pos.y + .3, P.pos.z), 0xff3355, 14, 6);
  if (P.hp <= 0) gameOver();
}
function reset() {
  Z.clear(); fx.clear(); PU.clear();
  Object.assign(P, {hp: 100, yaw: 0, pitch: 0, vy: 0, onGround: true, cool: 0, hurtFlash: 0});
  P.pos.set(0, 0, 16); P.vel.set(0, 0, 0);
  score = 0; wave = 1; combo = 0; comboT = 0; shake = 0;
  intermission = 0; startWave(); state = 'play'; hideMenu();
}
$('start').addEventListener('click', () => {
  if (state === 'paused') { state = 'play'; hideMenu(); lockPointer(); return; }
  reset(); lockPointer();
});

// ---------- shooting ----------
const ray = new THREE.Raycaster();
ray.far = 120;
function shoot() {
  P.cool = PU.buffs.rapid > 0 ? .06 : .14;
  gun.fire(); sfx('sfx.plasma');
  camera.updateMatrixWorld(true);
  const muzzle = gun.muzzleWorld();
  const offs = PU.buffs.triple > 0 ? [-.05, 0, .05] : [0];
  for (const ox of offs) {
    ray.setFromCamera({x: ox + (Math.random() - .5) * .02, y: (Math.random() - .5) * .02}, camera);
    const hits = ray.intersectObjects(Z.targets(), false);
    let end = ray.ray.at(60, new THREE.Vector3());
    if (hits.length) {
      end = hits[0].point.clone();
      Z.damage(hits[0].object.userData.enemy, end);
    }
    fx.tracer(muzzle, end);
  }
  shake = Math.max(shake, .04);
}

// ---------- kills, pickups, waves ----------
function onKill(e) {
  if (Math.random() < .14) PU.spawn(e.g.position.x, e.g.position.z);
  shake = Math.max(shake, .2 + (e.cfg.height > 2 ? .6 : .15));
  combo++; comboT = 2.5;
  score += e.cfg.score * Math.min(combo, 10);
}
function onPick(type) {
  const def = POWER_TYPES[type];
  if (type === 'heal') P.hp = Math.min(100, P.hp + 35);
  else PU.buffs[type] = def.dur;
  sfx('sfx.pickup');
  banner(def.name + (type === 'heal' ? ' +35 HP' : ' ACTIVE'), 1.5);
  fx.burst(new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z), def.col, 24, 9);
}
let toSpawn = 0, spawnT = 0, intermission = 0, bannerT = 0;
function banner(text, sec) { $('banner').textContent = text; bannerT = sec; }
function startWave() {
  toSpawn = 4 + wave * 3; spawnT = 1;
  banner('WAVE ' + wave, 2); sfx('sfx.waveStart');
}
function updateWaves(dt) {
  if (intermission > 0) { intermission -= dt; if (intermission <= 0) startWave(); return; }
  if (toSpawn > 0) {
    spawnT -= dt;
    if (spawnT <= 0) {
      const r = Math.random();
      Z.spawn(wave >= 3 && r < .25 ? 'brute' : wave >= 2 && r < .5 ? 'spitter' : 'crawler');
      toSpawn--; spawnT = Math.max(.4, 1.3 - wave * .07);
    }
  } else if (Z.list.length === 0) {
    wave++; P.hp = Math.min(100, P.hp + 15); intermission = 3;
    PU.spawnRandom();
    banner('WAVE CLEARED · +15 HP', 2.5); sfx('sfx.waveClear');
  }
}

// ---------- update ----------
function update(dt, t) {
  // movement relative to look direction
  const fx0 = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.moveX;
  let mz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + touch.moveY;
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const wx = rx * mx + fx0 * -mz, wz = rz * mx + fz * -mz;
  const k = P.onGround ? 12 : 3;
  P.vel.x += (wx * MOVE_SPEED - P.vel.x) * Math.min(1, dt * k);
  P.vel.z += (wz * MOVE_SPEED - P.vel.z) * Math.min(1, dt * k);
  // jump + gravity
  if ((keys.Space || touch.jump) && P.onGround) { P.vy = JUMP_V; P.onGround = false; sfx('sfx.jump'); }
  P.vy -= GRAVITY * dt;
  P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; P.pos.y += P.vy * dt;
  if (P.pos.y <= 0) { P.pos.y = 0; P.vy = 0; P.onGround = true; }
  arena.pushOut(P.pos, .4);
  // fire
  P.cool -= dt;
  if ((mouse.down || touch.fire) && P.cool <= 0) shoot();
  // world
  updateWaves(dt);
  Z.update(dt, wave);
  PU.tickBuffs(dt);
  PU.update(dt, t, P.pos, onPick);
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
}
function effects(dt) {
  fx.update(dt);
  P.hurtFlash = Math.max(0, P.hurtFlash - dt * 2.5);
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').textContent = ''; }
}
function placeCamera(dt) {
  const speed = Math.hypot(P.vel.x, P.vel.z);
  P.bobT += dt * speed * 1.6;
  const bob = P.onGround ? Math.sin(P.bobT) * .035 * Math.min(1, speed / MOVE_SPEED) : 0;
  const s = shake;
  camera.position.set(P.pos.x + (Math.random() - .5) * s * .5,
    P.pos.y + EYE + bob + (Math.random() - .5) * s * .5,
    P.pos.z + (Math.random() - .5) * s * .5);
  camera.rotation.set(P.pitch, P.yaw, 0);
  gun.update(dt, bob);
  pLight.position.set(P.pos.x, 2.5, P.pos.z);
}
function hud() {
  $('score').textContent = score;
  $('wlabel').textContent = 'WAVE ' + wave;
  $('wsub').textContent = intermission > 0
    ? 'NEXT WAVE IN ' + Math.ceil(intermission)
    : 'ZOMBIES LEFT ' + (toSpawn + Z.list.length);
  $('hp').style.width = Math.max(0, P.hp) + '%';
  $('flash').style.opacity = P.hurtFlash * .6;
  $('combo').textContent = combo >= 3 ? `x${Math.min(combo, 10)} COMBO` : '';
  const active = [];
  for (const k of ['rapid', 'shield', 'triple']) {
    if (PU.buffs[k] > 0) active.push(`${POWER_TYPES[k].name} ${PU.buffs[k].toFixed(1)}s`);
  }
  $('buffs').textContent = active.join(' · ');
}

// ---------- loop ----------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  const t = clock.elapsedTime;
  if (state === 'play') update(dt, t);
  else P.yaw += dt * .08; // slow idle pan behind menus
  effects(dt);
  shake = Math.max(0, shake - dt * 2.5);
  placeCamera(dt);
  arena.ring.material.color.setHSL((t * .05) % 1, 1, .4);
  hud();
  composer.render();
}
showMenu('NEON ARENA', 'Zombies are rising from the dark. Hold the line.', 'START');
frame();
