import * as THREE from 'three';

// Power-up pickups: glowing floating orbs on the arena floor.
// heal is instant; the rest are timed buffs stored in `buffs` (seconds left).
export const POWER_TYPES = {
  heal: {name: 'REPAIR KIT', col: 0x44ff88, dur: 0},
  rapid: {name: 'RAPID FIRE', col: 0xffdd33, dur: 8},
  shield: {name: 'SHIELD', col: 0x33aaff, dur: 6},
  triple: {name: 'TRIPLE SHOT', col: 0xff66ee, dur: 8},
};
const KEYS = Object.keys(POWER_TYPES);
const MAX_ON_FIELD = 3;
const GEO = {
  heal: new THREE.OctahedronGeometry(.3),
  rapid: new THREE.TetrahedronGeometry(.34),
  shield: new THREE.IcosahedronGeometry(.3),
  triple: new THREE.TorusGeometry(.22, .07, 8, 16),
};
const BEAM = new THREE.CylinderGeometry(.05, .05, 3, 6, 1, true);
const RING = new THREE.RingGeometry(.35, .5, 24);
const mats = {}, ringMats = {}, beamMats = {};
for (const k of KEYS) {
  const c = POWER_TYPES[k].col;
  mats[k] = new THREE.MeshBasicMaterial({color: c});
  ringMats[k] = new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false});
  beamMats[k] = new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: .25, depthWrite: false});
}

export function createPowerups(scene, solidAt, R) {
  const items = [];
  const buffs = {rapid: 0, shield: 0, triple: 0};

  function spawn(x, z, type) {
    if (items.length >= MAX_ON_FIELD) return null;
    type = type || KEYS[Math.floor(Math.random() * KEYS.length)];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(.01);
    const core = new THREE.Mesh(GEO[type], mats[type]);
    core.position.y = 1.1;
    const ring = new THREE.Mesh(RING, ringMats[type]);
    ring.rotation.x = -Math.PI / 2; ring.position.y = .05;
    const beam = new THREE.Mesh(BEAM, beamMats[type]);
    beam.position.y = 1.5;
    g.add(core, ring, beam);
    scene.add(g);
    const it = {type, g, core, ring, ph: Math.random() * 6, age: 0};
    items.push(it);
    return it;
  }

  function spawnRandom() {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * (R - 8);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!solidAt(x, z)) return spawn(x, z);
    }
    return null;
  }

  // onPick(type) is called when the player walks over an orb.
  function update(dt, t, pos, onPick) {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.age += dt;
      it.g.scale.setScalar(Math.max(.01, Math.min(1, it.age * 3)));
      it.core.rotation.y += dt * 2;
      it.core.position.y = 1.1 + Math.sin(t * 2.5 + it.ph) * .12;
      it.ring.scale.setScalar(1 + Math.sin(t * 4 + it.ph) * .15);
      if (pos.y < 2 && Math.hypot(pos.x - it.g.position.x, pos.z - it.g.position.z) < 1.3) {
        items.splice(i, 1); scene.remove(it.g);
        onPick(it.type);
      }
    }
  }

  function tickBuffs(dt) {
    for (const k in buffs) buffs[k] = Math.max(0, buffs[k] - dt);
  }

  function clear() {
    for (const it of items) scene.remove(it.g);
    items.length = 0;
    for (const k in buffs) buffs[k] = 0;
  }

  return {items, buffs, spawn, spawnRandom, update, tickBuffs, clear};
}
