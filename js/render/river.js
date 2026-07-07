// Fluss: animiertes Wasser (UV-Verschiebung), Transparenz, Schaumkanten, Glanzwellen
import * as THREE from "../vendor/three.module.js";
import { W, WS, RIVER_HALF } from "../constants.js";

const AW = W * WS;

const hex = c => "#" + c.toString(16).padStart(6, "0");
let waterCanvas = null, waterTex = null;

function drawWater(theme) {
  const c = waterCanvas.getContext("2d");
  c.fillStyle = hex(theme.water); c.fillRect(0, 0, 256, 64);
  // Wellenstreifen
  for (let i = 0; i < 22; i++) {
    const y = Math.random() * 64;
    c.strokeStyle = `rgba(255,255,255,${0.10 + Math.random() * 0.18})`;
    c.lineWidth = 1 + Math.random() * 2;
    c.beginPath();
    c.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + Math.sin(x / 24 + i) * 3);
    c.stroke();
  }
  // Helle Reflexionsflecken
  for (let i = 0; i < 14; i++) {
    c.fillStyle = "rgba(255,255,255,0.22)";
    c.beginPath();
    c.ellipse(Math.random() * 256, Math.random() * 64, 6 + Math.random() * 12, 2, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (waterTex) waterTex.needsUpdate = true;
}

function waterTexture(theme) {
  waterCanvas = document.createElement("canvas");
  waterCanvas.width = 256; waterCanvas.height = 64;
  waterTex = new THREE.CanvasTexture(waterCanvas);
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(3, 1);
  drawWater(theme);
  return waterTex;
}

export function buildRiver(scene, theme) {
  const tex = waterTexture(theme);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(AW, RIVER_HALF * 2 * WS),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0.88 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.06;
  scene.add(water);

  // Flussbett (dunkler, unter dem Wasser)
  const bedMat = new THREE.MeshLambertMaterial({ color: theme.bed });
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(AW, RIVER_HALF * 2 * WS + 0.6),
    bedMat
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.02;
  scene.add(bed);

  // Schaumkanten
  const foamMat = new THREE.MeshBasicMaterial({ color: theme.foam, transparent: true, opacity: 0.65 });
  for (const s of [-1, 1]) {
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(AW, 0.22), foamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(0, 0.08, s * RIVER_HALF * WS);
    scene.add(foam);
  }

  // Seerosenblätter und Steine im Wasser
  const pads = [];
  const padMat = new THREE.MeshLambertMaterial({ color: 0x3f9e4e });
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8a8578 });
  for (const [px, pr] of [[-14, 0.55], [-6.5, 0.4], [7.5, 0.5], [15, 0.38]]) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(pr, 10), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(px, 0.12, (Math.random() - 0.5) * 0.8);
    scene.add(pad);
    pads.push(pad);
  }
  for (const sx of [-17.5, 11.5]) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), stoneMat);
    stone.position.set(sx, 0.18, (Math.random() - 0.5) * 0.7);
    stone.scale.y = 0.6;
    scene.add(stone);
  }

  let t = 0;
  return {
    update(dt) {
      t += dt;
      tex.offset.x = (t * 0.045) % 1;
      water.material.opacity = 0.84 + Math.sin(t * 1.7) * 0.05;
      foamMat.opacity = 0.5 + Math.sin(t * 2.3) * 0.15;
      pads.forEach((p, i) => { p.position.y = 0.12 + Math.sin(t * 1.4 + i * 2) * 0.03; });
    },
    retheme(theme2) {
      drawWater(theme2);
      bedMat.color.setHex(theme2.bed);
      foamMat.color.setHex(theme2.foam);
    },
  };
}
