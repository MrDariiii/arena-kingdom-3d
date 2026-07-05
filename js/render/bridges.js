// Brücken: Holzplanken, Stützbalken und Seilpfosten
import * as THREE from "../vendor/three.module.js";
import { WS, W, BRIDGES, BRIDGE_HALF, RIVER_HALF } from "../constants.js";

export function buildBridges(scene) {
  const plankMat = new THREE.MeshLambertMaterial({ color: 0xb98a4a });
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x8a6234 });
  const ropeMat = new THREE.MeshLambertMaterial({ color: 0xd8c08a });

  const bw = BRIDGE_HALF * 2 * WS;          // Breite (x)
  const bl = (RIVER_HALF * 2 + 22) * WS;    // Länge (z, über den Fluss)

  for (const b of BRIDGES) {
    const g = new THREE.Group();
    const bx = (b - W / 2) * WS;

    // Planken (quer, mit Fugen)
    const nPlanks = 7;
    for (let i = 0; i < nPlanks; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.18, bl / nPlanks - 0.06), plankMat);
      plank.position.set(0, 0.42, -bl / 2 + (i + 0.5) * (bl / nPlanks));
      plank.castShadow = true;
      plank.receiveShadow = true;
      g.add(plank);
    }
    // Längs-Stützbalken
    for (const sx of [-bw / 2 + 0.25, bw / 2 - 0.25]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, bl + 0.4), darkWood);
      beam.position.set(sx, 0.2, 0);
      g.add(beam);
    }
    // Pfosten + Seile an beiden Enden
    for (const sz of [-bl / 2, bl / 2]) {
      for (const sx of [-bw / 2 + 0.2, bw / 2 - 0.2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 6), darkWood);
        post.position.set(sx, 0.95, sz);
        post.castShadow = true;
        g.add(post);
      }
    }
    for (const sx of [-bw / 2 + 0.2, bw / 2 - 0.2]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, bl, 5), ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(sx, 1.35, 0);
      g.add(rope);
    }

    g.position.set(bx, 0, 0);
    scene.add(g);
  }
}
