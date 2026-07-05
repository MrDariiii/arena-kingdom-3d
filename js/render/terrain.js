// Gelände: Grasboden mit Schachbrett-Muster, Deko (Steine, Grasbüschel, Blumen),
// Hügelring am Rand – Deko per InstancedMesh für gute Performance
import * as THREE from "../vendor/three.module.js";
import { W, H, WS, RIVER_Y, RIVER_HALF, BRIDGES, BRIDGE_HALF } from "../constants.js";
import { seededRandom } from "../helper.js";

const AW = W * WS, AH = H * WS; // Arena-Weltgröße

function grassTexture() {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 360;
  const c = cv.getContext("2d");
  c.fillStyle = "#79c24d"; c.fillRect(0, 0, 256, 180);
  c.fillStyle = "#8ace5c"; c.fillRect(0, 180, 256, 180);
  // Schachbrett
  c.fillStyle = "rgba(0,0,0,0.05)";
  for (let y = 0; y < 360; y += 24)
    for (let x = (y / 24 % 2) * 24; x < 256; x += 48)
      c.fillRect(x, y, 24, 24);
  // Boden-Variation: Flecken
  const rnd = seededRandom(7);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(${40 + rnd() * 40 | 0},${100 + rnd() * 60 | 0},30,0.12)`;
    c.beginPath();
    c.ellipse(rnd() * 256, rnd() * 360, 4 + rnd() * 14, 3 + rnd() * 8, rnd() * 3, 0, Math.PI * 2);
    c.fill();
  }
  // Ausgetretene Lane-Pfade zu den Brücken
  c.fillStyle = "rgba(160,130,80,0.16)";
  for (const bx of [64, 192]) c.fillRect(bx - 14, 0, 28, 360);
  const tex = new THREE.CanvasTexture(cv);
  return tex;
}

function scatter(rnd, count, fn) {
  let placed = 0, guard = 0;
  while (placed < count && guard++ < count * 30) {
    const sx = 25 + rnd() * (W - 50), sy = 25 + rnd() * (H - 50);
    // Lanes, Brücken und Turmplätze freihalten
    if (Math.abs(sy - RIVER_Y) < RIVER_HALF + 20) continue;
    if (BRIDGES.some(b => Math.abs(sx - b) < BRIDGE_HALF + 26)) continue;
    if (Math.abs(sx - W / 2) < 60 && (sy < 110 || sy > H - 110)) continue;
    fn((sx - W / 2) * WS, (sy - H / 2) * WS);
    placed++;
  }
}

export function buildTerrain(scene) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(AW, AH),
    new THREE.MeshLambertMaterial({ map: grassTexture() })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Sockel unter der Arena
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(AW + 3, 1.6, AH + 3),
    new THREE.MeshLambertMaterial({ color: 0x6b5136 })
  );
  base.position.y = -0.82;
  scene.add(base);

  const rnd = seededRandom(42);
  const dummy = new THREE.Object3D();

  // Steine
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.28, 0),
    new THREE.MeshLambertMaterial({ color: 0x9b968c }), 40
  );
  let i = 0;
  scatter(rnd, 40, (x, z) => {
    dummy.position.set(x, 0.12, z);
    dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    const s = 0.5 + rnd() * 1.3;
    dummy.scale.set(s, s * 0.7, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(i++, dummy.matrix);
  });
  rocks.castShadow = true;
  scene.add(rocks);

  // Grasbüschel
  const tufts = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.14, 0.5, 4),
    new THREE.MeshLambertMaterial({ color: 0x4f9e33 }), 110
  );
  i = 0;
  scatter(rnd, 110, (x, z) => {
    dummy.position.set(x, 0.24, z);
    dummy.rotation.set(0, rnd() * 3, (rnd() - 0.5) * 0.3);
    const s = 0.6 + rnd() * 0.9;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    tufts.setMatrixAt(i++, dummy.matrix);
  });
  scene.add(tufts);

  // Blumen
  const flowers = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.09, 5, 4),
    new THREE.MeshLambertMaterial({ color: 0xffe066 }), 45
  );
  i = 0;
  scatter(rnd, 45, (x, z) => {
    dummy.position.set(x, 0.12, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    flowers.setMatrixAt(i++, dummy.matrix);
  });
  scene.add(flowers);

  // Hügelring außerhalb der Arena
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x5d9c48 });
  for (let k = 0; k < 14; k++) {
    const ang = (k / 14) * Math.PI * 2;
    const rr = 42 + rnd() * 14;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(6 + rnd() * 7, 4 + rnd() * 6, 7), hillMat);
    hill.position.set(Math.cos(ang) * rr, -0.5, Math.sin(ang) * rr * 0.9);
    scene.add(hill);
  }
  // Bäume auf den Hügeln
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6d4a2a });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x2f7a2f });
  for (let k = 0; k < 10; k++) {
    const ang = (k / 10) * Math.PI * 2 + 0.3;
    const rr = 36 + rnd() * 10;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 6), trunkMat);
    trunk.position.y = 1.1;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 7), leafMat);
    crown.position.y = 3.4;
    tree.add(trunk, crown);
    tree.position.set(Math.cos(ang) * rr, 0, Math.sin(ang) * rr * 0.9);
    scene.add(tree);
  }
}
