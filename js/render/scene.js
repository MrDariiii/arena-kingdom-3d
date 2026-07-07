// Szenen-Orchestrator: Renderer, Kamera, Umgebung, Arena, Einheiten, Effekte
import * as THREE from "../vendor/three.module.js";
import { W, H, WS, RIVER_Y, RIVER_HALF, worldToSimX, worldToSimY } from "../constants.js";
import { createCameraRig } from "./camera.js";
import { setupLighting } from "./lighting.js";
import { setupEnvironment } from "./environment.js";
import { buildTerrain } from "./terrain.js";
import { buildRiver } from "./river.js";
import { buildBridges } from "./bridges.js";
import { createTowersView } from "./towers.js";
import { createUnitsView } from "./unitsView.js";
import { createEffectsView } from "./effects.js";
import { initParticles, particles } from "./particles.js";
import { ARENAS } from "../arenas.js";

let R = null;

export function initScene(container, onTapSim) {
  if (R) { R.container = container; resizeScene(); return R; }

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const rig = createCameraRig(renderer.domElement, (wx, wz) => {
    onTapSim(worldToSimX(wx), worldToSimY(wz));
  });

  setupLighting(scene);
  const defaultTheme = ARENAS[0].theme;
  const env = setupEnvironment(scene, defaultTheme);
  const terrain = buildTerrain(scene, defaultTheme);
  const river = buildRiver(scene, defaultTheme);
  buildBridges(scene);
  initParticles(scene);

  const towersView = createTowersView(scene);
  const unitsView = createUnitsView(scene);
  const effectsView = createEffectsView(scene);

  // Platzierungs-Hinweis: eigene Hälfte (im View immer unten = +z)
  const halfH = (H / 2 - RIVER_HALF) * WS;
  const half = new THREE.Mesh(
    new THREE.PlaneGeometry(W * WS, halfH),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.13, depthWrite: false })
  );
  half.rotation.x = -Math.PI / 2;
  half.position.set(0, 0.09, (RIVER_HALF * WS + halfH) / 2 + (RIVER_HALF * WS) / 2);
  half.visible = false;
  scene.add(half);

  R = { renderer, scene, rig, env, terrain, river, towersView, unitsView, effectsView, half, container };
  resizeScene();
  return R;
}

export function startBattleScene(vs) {
  if (!R) return;
  R.towersView.rebuild(vs);
  R.unitsView.clear();
  R.effectsView.clear();
  R.rig.resetView();
}

export function syncScene(vs, dt, opts) {
  if (!R) return;
  R.env.update(dt);
  R.terrain.update(dt);
  R.river.update(dt);
  R.rig.update(dt);
  R.towersView.sync(vs, dt);
  R.unitsView.sync(vs, dt, opts.smooth);
  R.effectsView.sync(vs, dt);
  particles.update(dt);
  R.half.visible = !!opts.showPlacement;
  R.renderer.render(R.scene, R.rig.camera);
}

export function resizeScene() {
  if (!R || !R.container) return;
  const w = R.container.clientWidth, h = R.container.clientHeight;
  if (!w || !h) return;
  R.renderer.setSize(w, h);
  R.rig.frame(w / h);
}

export function sceneReady() { return !!R; }

// Arena-Theme anwenden (färbt Boden, Fluss, Himmel und Nebel um)
export function applyArenaTheme(theme) {
  if (!R || !theme) return;
  if (R.themeApplied === theme) return;
  R.themeApplied = theme;
  R.terrain.retheme(theme);
  R.river.retheme(theme);
  R.env.retheme(theme);
}
