// Verwaltung der Einheiten-Meshes: Erzeugen, Bewegen, Sterben (mit Animation)
import * as THREE from "../vendor/three.module.js";
import { WS, simToWorldX, simToWorldZ, COLOR_MINE, COLOR_THEIRS } from "../constants.js";
import { buildUnitModel } from "./unitFactory.js";
import { animateUnit } from "./unitAnimations.js";
import { makeBar } from "./sprites.js";
import { particles } from "./particles.js";

const FLY_H = 2.6;

export function createUnitsView(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const meshes = new Map();   // uid -> { g, bar, ring }
  const dying = [];           // Sterbe-Animationen

  function makeEntry(view) {
    const g = new THREE.Group();
    const model = buildUnitModel(view.model, view.mine, view.skin, view.variant);
    g.add(model);

    const rig = model.userData.rig || { height: 2 };
    const r = view.radius * WS;

    // Team-Ring am Boden
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 1.05, r * 1.35, 20),
      new THREE.MeshBasicMaterial({ color: view.mine ? COLOR_MINE : COLOR_THEIRS, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);

    // Weicher Schatten-Blob (zusätzlich zum echten Schatten, für Flieger)
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.9, 14),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.05;
    g.add(blob);

    const bar = makeBar(Math.max(1.5, r * 2.4));
    bar.sprite.position.y = rig.height + (view.flying ? FLY_H : 0) + 0.55;
    g.add(bar.sprite);

    // Evolution: pulsierender Goldring + regelmäßige Goldfunken
    let evoRing = null;
    if (view.evo) {
      evoRing = new THREE.Mesh(
        new THREE.RingGeometry(r * 1.45, r * 1.7, 22),
        new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      evoRing.rotation.x = -Math.PI / 2;
      evoRing.position.y = 0.08;
      g.add(evoRing);
    }

    g.position.set(simToWorldX(view.x), 0, simToWorldZ(view.y));
    group.add(g);
    particles.dust(g.position.x, g.position.z);
    return { g, model, bar, ring, rig, evoRing, sparkleT: 0 };
  }

  return {
    group,
    sync(vs, dt, smooth) {
      const time = performance.now() / 1000;
      const seen = new Set();
      for (const v of vs.units) {
        seen.add(v.uid);
        let e = meshes.get(v.uid);
        if (!e) {
          e = makeEntry(v);
          meshes.set(v.uid, e);
        }
        const tx = simToWorldX(v.x), tz = simToWorldZ(v.y);
        const ty = v.flying ? FLY_H * 0.0 : 0; // Basis bleibt am Boden, Modell hebt ab
        if (smooth < 1) {
          e.g.position.x += (tx - e.g.position.x) * smooth;
          e.g.position.z += (tz - e.g.position.z) * smooth;
        } else {
          e.g.position.set(tx, ty, tz);
        }
        // Fliegende Modelle schweben
        e.model.position.y = v.flying ? FLY_H + Math.sin(time * 2 + v.uid) * 0.25 : 0;
        // Blickrichtung: Sim-Winkel -> Welt-Yaw
        e.model.rotation.y = Math.atan2(Math.cos(v.face), Math.sin(v.face));
        e.bar.set(v.ratio, v.mine);
        e.ring.material.color.setHex(v.slow ? 0x7ee9ff : (v.mine ? COLOR_MINE : COLOR_THEIRS));
        if (e.evoRing) {
          e.evoRing.material.opacity = 0.55 + Math.sin(time * 5 + v.uid) * 0.35;
          e.evoRing.rotation.z = time * 0.8;
          e.sparkleT -= dt;
          if (e.sparkleT <= 0) {
            e.sparkleT = 0.5 + Math.random() * 0.3;
            particles.evoSparkle(e.g.position.x, e.g.position.z);
          }
        }
        animateUnit(e.model, v, time);
      }
      // Verschwundene Einheiten -> Sterbe-Animation
      for (const [uid, e] of meshes) {
        if (!seen.has(uid)) {
          meshes.delete(uid);
          e.bar.sprite.visible = false;
          e.model.userData.dying = true;
          dying.push({ e, t: 0.55 });
          particles.death(e.g.position.x, e.g.position.z);
        }
      }
      for (let i = dying.length - 1; i >= 0; i--) {
        const d = dying[i];
        d.t -= dt;
        const f = Math.max(0, d.t / 0.55);
        d.e.model.rotation.x = (1 - f) * (Math.PI / 2);
        d.e.g.scale.setScalar(Math.max(0.01, f));
        d.e.g.position.y = -(1 - f) * 0.4;
        if (d.t <= 0) {
          group.remove(d.e.g);
          dying.splice(i, 1);
        }
      }
    },
    clear() {
      for (const [, e] of meshes) group.remove(e.g);
      meshes.clear();
      for (const d of dying) group.remove(d.e.g);
      dying.length = 0;
    },
  };
}
