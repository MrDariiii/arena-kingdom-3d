// Beleuchtung: Umgebungslicht + Sonne mit Schattenwurf
import * as THREE from "../vendor/three.module.js";

export function setupLighting(scene) {
  scene.add(new THREE.AmbientLight(0xbfd4ff, 0.65));
  const hemi = new THREE.HemisphereLight(0x9ec9ff, 0x3a5a2a, 0.35);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff2cc, 0.95);
  sun.position.set(18, 40, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 120;
  sun.shadow.bias = -0.002;
  scene.add(sun);
  scene.add(sun.target);
  return { sun, hemi };
}
