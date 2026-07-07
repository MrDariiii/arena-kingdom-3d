// Umgebung: Himmelskuppel mit Farbverlauf, treibende Wolken, Nebel
import * as THREE from "../vendor/three.module.js";

let skyCanvas = null, skyTex = null;

function drawSky(colors) {
  const c = skyCanvas.getContext("2d");
  const grd = c.createLinearGradient(0, 0, 0, 256);
  const stops = [0, 0.42, 0.68, 0.85, 1];
  colors.forEach((col, i) => grd.addColorStop(stops[i], col));
  c.fillStyle = grd;
  c.fillRect(0, 0, 32, 256);
  if (skyTex) skyTex.needsUpdate = true;
}

function skyTexture(theme) {
  skyCanvas = document.createElement("canvas");
  skyCanvas.width = 32; skyCanvas.height = 256;
  skyTex = new THREE.CanvasTexture(skyCanvas);
  drawSky(theme.sky);
  return skyTex;
}

function cloudTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d");
  for (const [x, y, r] of [[40, 70, 26], [64, 60, 30], [90, 72, 24], [64, 78, 28]]) {
    const g = c.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  return new THREE.CanvasTexture(cv);
}

export function setupEnvironment(scene, theme) {
  scene.fog = new THREE.Fog(theme.fog, 90, 260);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(240, 16, 12),
    new THREE.MeshBasicMaterial({ map: skyTexture(theme), side: THREE.BackSide, fog: false })
  );
  scene.add(sky);

  const clouds = [];
  const cTex = cloudTexture();
  for (let i = 0; i < 7; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cTex, transparent: true, opacity: 0.75, depthWrite: false, fog: false }));
    const s = 20 + Math.random() * 26;
    sp.scale.set(s, s * 0.5, 1);
    sp.position.set((Math.random() - 0.5) * 180, 40 + Math.random() * 25, (Math.random() - 0.5) * 180);
    sp.userData.speed = 0.4 + Math.random() * 0.7;
    scene.add(sp);
    clouds.push(sp);
  }

  return {
    update(dt) {
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 110) c.position.x = -110;
      }
    },
    retheme(theme2) {
      drawSky(theme2.sky);
      scene.fog.color.setHex(theme2.fog);
    },
  };
}
