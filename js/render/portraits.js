// Karten-Porträts: rendert die eigenen 3D-Charaktermodelle zu Kartenbildern.
// Zauber bekommen handgezeichnete Canvas-Motive. Alles Eigendesign, keine externen Assets.
import * as THREE from "../vendor/three.module.js";
import { CARDS, ALL_CARDS } from "../cards.js";
import { SKINS } from "../skins.js";
import { buildUnitModel } from "./unitFactory.js";

const cache = new Map();
export const getPortrait = key => cache.get(key) || null;
let generated = false;
export const portraitsReady = () => generated;

// ---------- Zauber-Motive (2D-Canvas) ----------
function spellArt(id) {
  const cv = document.createElement("canvas");
  cv.width = 96; cv.height = 120;
  const c = cv.getContext("2d");
  if (id === "feuerball") {
    // Feuerball mit Schweif
    const g = c.createRadialGradient(48, 62, 4, 48, 62, 34);
    g.addColorStop(0, "#fff3b0"); g.addColorStop(0.45, "#ff9a2e"); g.addColorStop(1, "#c43a10");
    c.fillStyle = g;
    c.beginPath(); c.arc(48, 62, 32, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,140,40,0.55)";
    c.beginPath();
    c.moveTo(30, 40); c.quadraticCurveTo(10, 10, 26, 6);
    c.quadraticCurveTo(30, 26, 48, 32); c.closePath(); c.fill();
    c.fillStyle = "#ffe08a";
    c.beginPath(); c.arc(40, 54, 9, 0, Math.PI * 2); c.fill();
  } else if (id === "blitz") {
    // Blitzstrahl
    c.strokeStyle = "#ffe95e"; c.lineWidth = 3; c.fillStyle = "#fff7c0";
    c.beginPath();
    c.moveTo(56, 8); c.lineTo(34, 58); c.lineTo(50, 58);
    c.lineTo(38, 112); c.lineTo(70, 48); c.lineTo(52, 48); c.lineTo(66, 8);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,235,120,0.25)";
    c.beginPath(); c.arc(48, 60, 42, 0, Math.PI * 2); c.fill();
  } else {
    // Pfeilregen: drei fallende Pfeile
    for (const [x, y] of [[26, 18], [48, 8], [70, 22]]) {
      c.strokeStyle = "#b98a4a"; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 62); c.stroke();
      c.fillStyle = "#d5dbe0";
      c.beginPath(); c.moveTo(x, y + 78); c.lineTo(x - 7, y + 60); c.lineTo(x + 7, y + 60); c.closePath(); c.fill();
      c.fillStyle = "#e05555";
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y - 12); c.lineTo(x + 6, y - 12); c.closePath(); c.fill();
    }
  }
  return cv.toDataURL();
}

// ---------- 3D-Porträts ----------
// Asynchron in kleinen Häppchen, damit der Spielstart nicht blockiert.
// onDone wird gerufen, sobald alle Bilder fertig sind (UI frischt dann auf).
let generating = false;
export async function generatePortraits(onDone) {
  if (generated) { if (onDone) onDone(); return true; }
  if (generating) return false;
  generating = true;
  try {
    const W = 96, H = 120;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(1);
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const sun = new THREE.DirectionalLight(0xfff2cc, 0.75);
    sun.position.set(2, 4, 3);
    scene.add(sun);
    const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 100);

    const renderModel = (model, skinId, variant) => {
      const obj = buildUnitModel(model, true, skinId, variant || null);
      scene.add(obj);
      const box = new THREE.Box3().setFromObject(obj);
      const ctr = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const dist = Math.max(size.y, size.x, size.z) * 1.45 + 0.8;
      cam.position.set(ctr.x + dist * 0.45, ctr.y + dist * 0.35, ctr.z + dist * 0.95);
      cam.lookAt(ctr);
      cam.updateProjectionMatrix();
      renderer.render(scene, cam);
      const url = renderer.domElement.toDataURL();
      scene.remove(obj);
      return url;
    };

    // Zauber sofort (billig), Modelle häppchenweise mit Pausen für den Browser
    for (const id of ALL_CARDS) {
      if (CARDS[id].type === "spell") cache.set(id, spellArt(id));
    }
    const pause = () => new Promise(r => setTimeout(r, 0));
    for (const id of ALL_CARDS) {
      if (CARDS[id].type === "spell") continue;
      cache.set(id, renderModel(CARDS[id].model, null, CARDS[id].variant));
      await pause();
    }
    for (const s of SKINS) {
      cache.set("skin:" + s.id, renderModel(CARDS[s.card].model, s.id));
      await pause();
    }
    renderer.dispose();
    generated = true;
    if (onDone) onDone();
    return true;
  } catch (e) {
    return false; // Fallback: Emojis bleiben aktiv
  } finally {
    generating = false;
  }
}
