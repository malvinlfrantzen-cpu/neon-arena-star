import * as THREE from 'three';

// First-person futuristic plasma rifle, parented to the camera.
const MUZZLE = new THREE.Vector3(0, .02, -.56);
const HOME = new THREE.Vector3(.27, -.25, -.45);

export function createGun(camera) {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({color: 0x2a3140, metalness: .9, roughness: .28});
  const dark = new THREE.MeshStandardMaterial({color: 0x080b12, metalness: .6, roughness: .5});
  const cyan = new THREE.MeshBasicMaterial({color: 0x00f0ff});
  const magenta = new THREE.MeshBasicMaterial({color: 0xff2bd6});
  const add = (geo, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; group.add(m); return m;
  };
  add(new THREE.BoxGeometry(.11, .13, .42), metal, 0, 0, -.05);                 // receiver
  add(new THREE.BoxGeometry(.085, .04, .46), dark, 0, .085, -.04);              // top shroud
  add(new THREE.BoxGeometry(.008, .035, .4), cyan, .057, 0, -.05);              // side light strips
  add(new THREE.BoxGeometry(.008, .035, .4), cyan, -.057, 0, -.05);
  add(new THREE.CylinderGeometry(.024, .032, .3, 12), dark, 0, .02, -.36, Math.PI / 2); // barrel
  add(new THREE.TorusGeometry(.03, .008, 8, 16), cyan, 0, .02, -.52);           // muzzle ring
  add(new THREE.BoxGeometry(.03, .09, .22), magenta, .07, -.01, -.06);          // energy cell
  add(new THREE.BoxGeometry(.075, .2, .1), dark, 0, -.155, .1, .25);            // grip
  add(new THREE.BoxGeometry(.08, .12, .22), metal, 0, -.01, .3);                // stock
  add(new THREE.BoxGeometry(.03, .035, .08), dark, 0, .12, -.14);               // sight
  add(new THREE.BoxGeometry(.02, .008, .07), cyan, 0, .14, -.14);               // sight glow

  const flash = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2),
    new THREE.MeshBasicMaterial({color: 0x66ffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
  flash.position.copy(MUZZLE); flash.visible = false; group.add(flash);

  group.position.copy(HOME);
  group.scale.setScalar(1.15);
  camera.add(group);

  let kick = 0, flashT = 0;
  function fire() {
    kick = 1; flashT = .05; flash.visible = true;
    flash.rotation.z = Math.random() * Math.PI * 2;
  }
  function update(dt, bob) {
    kick = Math.max(0, kick - dt * 8);
    flashT -= dt; if (flashT <= 0) flash.visible = false;
    group.position.set(HOME.x, HOME.y + bob * .5, HOME.z + kick * .08);
    group.rotation.x = kick * .1;
  }
  const muzzleWorld = () => group.localToWorld(MUZZLE.clone());
  return {fire, update, muzzleWorld};
}
