import * as THREE from 'three';
import {loadModel} from '/star-sdk/v1/model3d.js';
import {sfx} from './sfx.js';

// Zombie enemies: rigged, animated library model. Crawlers rush, brutes are big
// and slow, spitters keep their distance and lob glowing bolts.
const MODEL_URL = 'https://vtelpopqybfytrgzkomj.supabase.co/storage/v1/object/public/game-assets/public/library/cc0/quaternius-zombie-apocalypse/zombie-basic-b7584be3.glb';
const FACE = 0;   // extra yaw applied to the model if it doesn't face +Z
const TYPES = {
  crawler: {height: 1.5, anim: 'Run', speed: 5, reach: 1.2, dmg: 10, cd: .8, score: 10, r: .5, hp: 2},
  brute: {height: 2.6, anim: 'Walk', speed: 2.3, reach: 2.0, dmg: 22, cd: 1.3, score: 40, r: 1.0, hp: 6},
  spitter: {height: 1.8, anim: 'Walk', speed: 2.6, ranged: true, keep: 8, shootCd: 2.3, score: 25, r: .6, hp: 3},
};
const boltGeo = new THREE.SphereGeometry(.22, 8, 8);
const boltMat = new THREE.MeshBasicMaterial({color: 0xd58bff});
const hitMat = new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false});

export function createZombies({scene, renderer, R, eye, player, solidAt, pushOut, fx, events}) {
  const list = [], corpses = [], bolts = [];

  function setAnim(e) {
    if (!e.model) return;
    const name = e.attackT > 0 ? 'Punch' : (e.cfg.ranged ? 'Walk' : e.cfg.anim);
    if (name !== e.anim) { e.model.play(name); e.anim = name; }
  }

  function spawn(type) {
    const cfg = TYPES[type];
    const a = Math.random() * Math.PI * 2, rad = R - 3;
    const g = new THREE.Group();
    const hit = new THREE.Mesh(new THREE.SphereGeometry(cfg.r, 8, 6), hitMat);
    hit.position.y = cfg.height * .55; g.add(hit);
    g.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
    g.scale.setScalar(.01); scene.add(g);
    const e = {cfg, g, hit, model: null, anim: '', hp: cfg.hp, cd: .5, attackT: 0, spawn: 0,
      shootCd: 1.2 + Math.random(), dead: false};
    hit.userData.enemy = e;
    list.push(e);
    if (Math.random() < .15) sfx('sfx.groan');
    loadModel(MODEL_URL, {renderer, height: cfg.height, ground: true}).then(m => {
      if (e.dead) return;
      e.model = m; m.scene.rotation.y = FACE; g.add(m.scene); setAnim(e);
    }).catch(err => console.warn('zombie model failed to load', err));
    return e;
  }

  function bolt(from, to) {
    const dir = to.sub(from).normalize();
    const m = new THREE.Mesh(boltGeo, boltMat);
    m.position.copy(from); scene.add(m);
    bolts.push({m, v: dir.multiplyScalar(11), life: 3});
    sfx('sfx.bolt');
  }

  function kill(e) {
    const i = list.indexOf(e);
    if (i < 0) return;
    list.splice(i, 1); e.dead = true;
    fx.burst(e.g.position.clone().setY(e.cfg.height * .5), 0x9dff4a, e.cfg.height > 2 ? 40 : 22, 10);
    sfx('sfx.kill');
    if (e.model) { e.model.play('Death'); e.anim = 'Death'; }
    corpses.push({g: e.g, model: e.model, t: 1.6});
    events.kill(e);
  }

  function damage(e, p) {
    if (e.dead) return;
    e.hp -= 1;
    fx.burst(p, 0x9dff4a, 6, 5);
    sfx('sfx.hit');
    if (e.hp <= 0) kill(e);
  }

  function update(dt, wave) {
    const P = player;
    for (let i = corpses.length - 1; i >= 0; i--) {
      const c = corpses[i];
      c.t -= dt; c.model?.update(dt); c.g.position.y -= dt * .3;
      if (c.t <= 0) { scene.remove(c.g); corpses.splice(i, 1); }
    }
    for (const e of list) {
      const c = e.cfg;
      e.spawn = Math.min(1, e.spawn + dt * 2.2);
      e.g.scale.setScalar(Math.max(.01, 1 - Math.pow(1 - e.spawn, 3)));
      e.cd = Math.max(0, e.cd - dt); e.attackT = Math.max(0, e.attackT - dt);
      e.model?.update(dt);
      const dx = P.pos.x - e.g.position.x, dz = P.pos.z - e.g.position.z, d = Math.hypot(dx, dz) || 1;
      const ux = dx / d, uz = dz / d;
      e.g.rotation.y = Math.atan2(ux, uz);
      setAnim(e);
      if (e.spawn < 1) continue;
      const sp = c.speed * (1 + (wave - 1) * .04);
      let mv = 1;
      if (c.ranged) { if (d < c.keep - 1) mv = -1; else if (d < c.keep + 1) mv = 0; }
      e.g.position.x += ux * sp * mv * dt; e.g.position.z += uz * sp * mv * dt;
      pushOut(e.g.position, c.r);
      if (c.ranged) {
        e.shootCd -= dt;
        if (e.shootCd <= 0 && d < 28) {
          e.shootCd = c.shootCd; e.attackT = .5;
          bolt(e.g.position.clone().setY(c.height * .7), new THREE.Vector3(P.pos.x, P.pos.y + eye - .3, P.pos.z));
        }
      } else if (d < c.reach && e.cd <= 0) {
        e.cd = c.cd; e.attackT = .6; sfx('sfx.bite'); events.hurt(c.dmg);
      }
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i], p = b.m.position;
      p.addScaledVector(b.v, dt); b.life -= dt;
      let dead = b.life <= 0 || p.y < 0 || Math.hypot(p.x, p.z) > R + 2 || solidAt(p.x, p.z);
      if (!dead && Math.hypot(p.x - P.pos.x, p.y - (P.pos.y + eye - .3), p.z - P.pos.z) < .6) {
        events.hurt(10); dead = true;
      }
      if (dead) { fx.burst(p.clone(), 0xd58bff, 6, 4); scene.remove(b.m); bolts.splice(i, 1); }
    }
  }

  function clear() {
    for (const e of list) { e.dead = true; scene.remove(e.g); }
    for (const c of corpses) scene.remove(c.g);
    for (const b of bolts) scene.remove(b.m);
    list.length = corpses.length = bolts.length = 0;
  }

  const targets = () => list.map(e => e.hit);
  return {list, spawn, damage, update, clear, targets};
}
