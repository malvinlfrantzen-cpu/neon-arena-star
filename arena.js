import * as THREE from 'three';

export const R = 30;          // arena radius

// Floor, neon ring, pillars with colliders, and a background skyline.
export function createArena(scene) {
  const solids = [];   // circular pillar colliders {x, z, r}
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 64),
    new THREE.MeshStandardMaterial({color: 0x0a1020, metalness: 0.8, roughness: 0.25}));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(R * 2, 40, 0x00ffff, 0x113355);
  grid.position.y = 0.02; grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.2, 8, 96), new THREE.MeshBasicMaterial({color: 0xff2bd6}));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; scene.add(ring);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 8, 64, 1, true),
    new THREE.MeshBasicMaterial({color: 0xff2bd6, transparent: true, opacity: 0.1, side: THREE.BackSide, depthWrite: false}));
  wall.position.y = 4; scene.add(wall);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.3, r = 13 + (i % 2) * 6, h = 4 + (i % 3) * 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.4),
      new THREE.MeshStandardMaterial({color: 0x151a33, metalness: 0.7, roughness: 0.3, emissive: 0x0a0030}));
    m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); m.castShadow = m.receiveShadow = true; scene.add(m);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 2.45),
      new THREE.MeshBasicMaterial({color: i % 2 ? 0x00ffff : 0xff2bd6}));
    strip.position.set(m.position.x, h - 0.4, m.position.z); scene.add(strip);
    solids.push({x: m.position.x, z: m.position.z, r: 1.2});
  }
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = R + 6 + Math.random() * 25, h = 6 + Math.random() * 30;
    const b = new THREE.Mesh(new THREE.BoxGeometry(3 + Math.random() * 4, h, 3 + Math.random() * 4),
      new THREE.MeshStandardMaterial({color: 0x0b0e1e, emissive: new THREE.Color().setHSL(Math.random() < .5 ? .5 : .85, 1, .12)}));
    b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); scene.add(b);
  }
  // push a circle of radius rad out of pillars and the arena wall
  function pushOut(p, rad) {
    for (const s of solids) {
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + rad;
      if (d < m && d > 1e-4) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; }
    }
    const d = Math.hypot(p.x, p.z), lim = R - rad;
    if (d > lim) { p.x *= lim / d; p.z *= lim / d; }
  }
  const solidAt = (x, z) => solids.some(s => Math.hypot(x - s.x, z - s.z) < s.r);
  return {ring, pushOut, solidAt};
}
