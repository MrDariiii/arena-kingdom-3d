// Gelände: Grasboden mit Schachbrett-Muster, Deko (Steine, Grasbüschel, Blumen),
// Hügelring am Rand – Deko per InstancedMesh für gute Performance
import * as THREE from "../vendor/three.module.js";
import { W, H, WS, RIVER_Y, RIVER_HALF, BRIDGES, BRIDGE_HALF } from "../constants.js";
import { seededRandom } from "../helper.js";

const AW = W * WS, AH = H * WS; // Arena-Weltgröße

const hex = c => "#" + c.toString(16).padStart(6, "0");
let groundCanvas = null, groundTex = null;

function drawGround(theme) {
  const c = groundCanvas.getContext("2d");
  c.clearRect(0, 0, 256, 360);
  c.fillStyle = hex(theme.groundA); c.fillRect(0, 0, 256, 180);
  c.fillStyle = hex(theme.groundB); c.fillRect(0, 180, 256, 180);
  // Schachbrett
  c.fillStyle = "rgba(0,0,0,0.05)";
  for (let y = 0; y < 360; y += 24)
    for (let x = (y / 24 % 2) * 24; x < 256; x += 48)
      c.fillRect(x, y, 24, 24);
  // Boden-Variation: dunkle Flecken (funktioniert auf jeder Palette)
  const rnd = seededRandom(7);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(0,0,0,${(0.05 + rnd() * 0.07).toFixed(3)})`;
    c.beginPath();
    c.ellipse(rnd() * 256, rnd() * 360, 4 + rnd() * 14, 3 + rnd() * 8, rnd() * 3, 0, Math.PI * 2);
    c.fill();
  }
  // Ausgetretene Lane-Pfade zu den Brücken
  c.fillStyle = theme.path;
  for (const bx of [64, 192]) c.fillRect(bx - 14, 0, 28, 360);
  // Spielfeld-Einfassung (Steinrahmen)
  c.strokeStyle = "rgba(220,215,200,0.5)";
  c.lineWidth = 5;
  c.strokeRect(3, 3, 250, 354);
  // Kronen-Embleme in beiden Feldhälften (Eigendesign)
  for (const ey of [95, 265]) {
    c.strokeStyle = "rgba(255,213,74,0.55)";
    c.lineWidth = 3;
    c.beginPath(); c.arc(128, ey, 34, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(128, ey, 27, 0, Math.PI * 2); c.stroke();
    // Krone: Basis + drei Zacken + Punkte
    c.fillStyle = "rgba(255,213,74,0.5)";
    c.fillRect(112, ey + 2, 32, 9);
    c.beginPath();
    c.moveTo(112, ey + 2); c.lineTo(112, ey - 14); c.lineTo(120, ey - 2);
    c.lineTo(128, ey - 18); c.lineTo(136, ey - 2); c.lineTo(144, ey - 14);
    c.lineTo(144, ey + 2); c.closePath(); c.fill();
    for (const px of [112, 128, 144]) { c.beginPath(); c.arc(px, ey - 16, 2.5, 0, Math.PI * 2); c.fill(); }
  }
  if (groundTex) groundTex.needsUpdate = true;
}

function grassTexture(theme) {
  groundCanvas = document.createElement("canvas");
  groundCanvas.width = 256; groundCanvas.height = 360;
  groundTex = new THREE.CanvasTexture(groundCanvas);
  drawGround(theme);
  return groundTex;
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

export function buildTerrain(scene, theme) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(AW, AH),
    new THREE.MeshLambertMaterial({ map: grassTexture(theme) })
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
  const tuftMat = new THREE.MeshLambertMaterial({ color: theme.leaf });
  const tufts = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.14, 0.5, 4),
    tuftMat, 110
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
  const hillMat = new THREE.MeshLambertMaterial({ color: theme.hills });
  for (let k = 0; k < 14; k++) {
    const ang = (k / 14) * Math.PI * 2;
    const rr = 42 + rnd() * 14;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(6 + rnd() * 7, 4 + rnd() * 6, 7), hillMat);
    hill.position.set(Math.cos(ang) * rr, -0.5, Math.sin(ang) * rr * 0.9);
    scene.add(hill);
  }
  // Bäume auf den Hügeln
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6d4a2a });
  const leafMat = new THREE.MeshLambertMaterial({ color: theme.leaf });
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

  // ---- Kolosseum: Steinmauern mit Bannern rund um das Feld ----
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x8d8677 });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xcfc9b8 });
  const wallH = 2.3, off = 2.2;
  const banners = [];
  function wallRun(cx, cz, len, horizontal, bannerColor) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? len : 1.1, wallH, horizontal ? 1.1 : len), wallMat);
    seg.position.set(cx, wallH / 2 - 0.1, cz);
    seg.castShadow = true;
    scene.add(seg);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? len : 1.3, 0.28, horizontal ? 1.3 : len), trimMat);
    trim.position.set(cx, wallH - 0.05, cz);
    scene.add(trim);
    // Banner an der Innenseite
    const n = Math.max(1, Math.floor(len / 7));
    for (let b = 0; b < n; b++) {
      const t = (b + 0.5) / n - 0.5;
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 1.7),
        new THREE.MeshLambertMaterial({ color: bannerColor, side: THREE.DoubleSide })
      );
      if (horizontal) {
        banner.position.set(cx + t * len, wallH - 0.85, cz - Math.sign(cz) * 0.62);
        banner.rotation.y = cz > 0 ? Math.PI : 0;
      } else {
        banner.position.set(cx - Math.sign(cx) * 0.62, wallH - 0.85, cz + t * len);
        banner.rotation.y = cx > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      scene.add(banner);
      banners.push(banner);
    }
  }
  const hw = AW / 2 + off, hh = AH / 2 + off;
  wallRun(0, -hh, AW + off * 2 - 3, true, 0xe05555);       // Nordmauer (Gegner-Rot)
  wallRun(0, hh, AW + off * 2 - 3, true, 0x4a8cff);        // Südmauer (Spieler-Blau)
  wallRun(-hw, -AH / 4 - 0.5, AH / 2 - 2, false, 0xe05555);
  wallRun(-hw, AH / 4 + 0.5, AH / 2 - 2, false, 0x4a8cff);
  wallRun(hw, -AH / 4 - 0.5, AH / 2 - 2, false, 0xe05555);
  wallRun(hw, AH / 4 + 0.5, AH / 2 - 2, false, 0x4a8cff);

  // ---- Fackeln an den vier Ecken (flackernde Flammen) ----
  const flames = [];
  for (const [fx, fz] of [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 6), trunkMat);
    pole.position.set(fx, 1.8, fz);
    scene.add(pole);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.25, 0.4, 8), new THREE.MeshLambertMaterial({ color: 0x5a5248 }));
    bowl.position.set(fx, 3.7, fz);
    scene.add(bowl);
    const flameMat = new THREE.MeshLambertMaterial({ color: 0xff8c20 });
    flameMat.emissive = new THREE.Color(0xff6a00);
    flameMat.emissiveIntensity = 1;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 7), flameMat);
    flame.position.set(fx, 4.35, fz);
    scene.add(flame);
    flames.push(flame);
  }

  return {
    update(dt) {
      void dt;
      const t = performance.now() / 1000;
      flames.forEach((f, i) => {
        const s = 0.85 + Math.sin(t * 11 + i * 2.1) * 0.18 + Math.sin(t * 23 + i) * 0.08;
        f.scale.set(s, 0.8 + s * 0.35, s);
      });
      banners.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.6 + i) * 0.06; });
    },
    retheme(theme2) {
      drawGround(theme2);
      hillMat.color.setHex(theme2.hills);
      leafMat.color.setHex(theme2.leaf);
      tuftMat.color.setHex(theme2.leaf);
    },
  };
}
