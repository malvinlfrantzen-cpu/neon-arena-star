import * as THREE from 'three';

// Particle bursts, expanding rings and hitscan tracers.
const PGEO = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const matCache = new Map();
const matFor = col => {
  let m = matCache.get(col);
  if (!m) { m = new THREE.MeshBasicMaterial({color: col}); matCache.set(col, m); }
  return m;
};

export function createFx(scene) {
  const parts = [], rings = [], tracers = [];

  function burst(pos, col, n = 16, sp = 8) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(PGEO, matFor(col));
      m.position.copy(pos); scene.add(m);
      const v = new THREE.Vector3(Math.random() - .5, Math.random() * .8, Math.random() - .5)
        .normalize().multiplyScalar(sp * (.3 + Math.random()));
      parts.push({m, v, life: .5 + Math.random() * .5});
    }
    const rg = new THREE.Mesh(new THREE.RingGeometry(.2, .4, 24),
      new THREE.MeshBasicMaterial({color: col, side: THREE.DoubleSide, transparent: true}));
    rg.rotation.x = -Math.PI / 2; rg.position.set(pos.x, .1, pos.z); scene.add(rg);
    rings.push({m: rg, t: 0});
  }

  function tracer(a, b) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]),
      new THREE.LineBasicMaterial({color: 0x66ffff, transparent: true, opacity: .9}));
    scene.add(line); tracers.push({m: line, life: .07});
  }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt; p.v.y -= 15 * dt; p.m.position.addScaledVector(p.v, dt);
      if (p.m.position.y < .06) { p.m.position.y = .06; p.v.y *= -.4; }
      p.m.scale.setScalar(Math.max(p.life, 0) * 2);
      if (p.life <= 0) { scene.remove(p.m); parts.splice(i, 1); }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.t += dt * 2.5;
      r.m.scale.setScalar(1 + r.t * 8); r.m.material.opacity = 1 - r.t;
      if (r.t >= 1) { scene.remove(r.m); rings.splice(i, 1); }
    }
    for (let i = tracers.length - 1; i >= 0; i--) {
      const t = tracers[i]; t.life -= dt;
      if (t.life <= 0) { scene.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); tracers.splice(i, 1); }
    }
  }

  function clear() {
    for (const p of parts) scene.remove(p.m);
    for (const r of rings) scene.remove(r.m);
    for (const t of tracers) scene.remove(t.m);
    parts.length = rings.length = tracers.length = 0;
  }

  return {burst, tracer, update, clear};
}
