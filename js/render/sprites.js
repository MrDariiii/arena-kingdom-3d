// Sprite-Helfer: Lebensbalken und weiche Punkt-Texturen
import * as THREE from "../vendor/three.module.js";

export function blobTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const c = cv.getContext("2d");
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

export function makeBar(width) {
  const cv = document.createElement("canvas");
  cv.width = 64; cv.height = 12;
  const c = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(width, width * 12 / 64, 1);
  let last = null;
  return {
    sprite: sp,
    set(ratio, mine) {
      ratio = Math.max(0, Math.min(1, ratio));
      const key = Math.round(ratio * 64) + (mine ? "m" : "t");
      if (key === last) return;
      last = key;
      c.clearRect(0, 0, 64, 12);
      if (ratio < 1) {
        c.fillStyle = "rgba(0,0,0,0.75)";
        c.fillRect(0, 0, 64, 12);
        c.fillStyle = mine ? "#4a8cff" : "#e05555";
        c.fillRect(2, 2, 60 * ratio, 8);
      }
      tex.needsUpdate = true;
    },
  };
}
