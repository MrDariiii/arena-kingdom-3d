// Effekte: Projektil-Meshes (typisiert), Zauber-Visualisierungen, Explosions-Schockwellen
import * as THREE from "../vendor/three.module.js";
import { WS, simToWorldX, simToWorldZ } from "../constants.js";
import { particles } from "./particles.js";
import { sfx } from "../audio.js";

const mat = (c, emissive) => {
  const m = new THREE.MeshLambertMaterial({ color: c });
  if (emissive) { m.emissive = new THREE.Color(c); m.emissiveIntensity = 0.7; }
  return m;
};

function makeProjMesh(kind) {
  switch (kind) {
    case "arrow": {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 5), mat(0x8a6234));
      shaft.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 5), mat(0xb9bec6));
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.4;
      g.add(shaft, tip);
      return g;
    }
    case "fire": return new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), mat(0xff7726, true));
    case "magic": return new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(0xb060ff, true));
    case "frost": return new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(0x9de8ff, true));
    case "bomb": return new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat(0x2a2a30));
    default: return new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xfff0b0, true));
  }
}

export function createEffectsView(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // Projektil-Pools nach Art
  const pools = {};
  function getProj(kind, i) {
    if (!pools[kind]) pools[kind] = [];
    const pool = pools[kind];
    while (pool.length <= i) {
      const m = makeProjMesh(kind);
      m.visible = false;
      group.add(m);
      pool.push(m);
    }
    return pool[i];
  }

  // Zauber-Ringe + Meteor + Blitz
  const ringPool = [];
  function getRing(i) {
    while (ringPool.length <= i) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1, 32),
        new THREE.MeshBasicMaterial({ color: 0xff5722, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })
      );
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      group.add(m);
      ringPool.push(m);
    }
    return ringPool[i];
  }
  const meteor = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mat(0xff7726, true));
  meteor.visible = false;
  group.add(meteor);
  const boltMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 9, 6), mat(0xfff8c0, true));
  boltMesh.visible = false;
  group.add(boltMesh);

  // Einmal-Trigger-Erkennung für Booms (Host & Gast identisch)
  const seenBooms = new Map();
  let prevProj = [];

  return {
    sync(vs, dt) {
      const now = performance.now();

      // ---- Projektile ----
      const counts = {};
      for (const kind in pools) pools[kind].forEach(m => m.visible = false);
      const currentPos = [];
      for (const p of vs.projectiles) {
        const i = counts[p.kind] = (counts[p.kind] || 0) + 1;
        const m = getProj(p.kind, i - 1);
        const wx = simToWorldX(p.x), wz = simToWorldZ(p.y);
        // Ausrichtung anhand der letzten Position dieses Meshes
        if (m.visible !== true && m.userData.lx !== undefined) { /* neu sichtbar */ }
        if (m.userData.lx !== undefined) {
          const dx = wx - m.userData.lx, dz = wz - m.userData.lz;
          if (Math.abs(dx) + Math.abs(dz) > 0.001) m.rotation.y = Math.atan2(dx, dz);
        }
        m.position.set(wx, 1.4, wz);
        m.userData.lx = wx; m.userData.lz = wz;
        m.visible = true;
        particles.trail(wx, 1.4, wz, p.kind);
        currentPos.push({ x: wx, z: wz, kind: p.kind });
      }
      // Verschwundene Projektile -> Einschlag-Funken
      for (const pp of prevProj) {
        const stillThere = currentPos.some(c => c.kind === pp.kind && Math.hypot(c.x - pp.x, c.z - pp.z) < 2.2);
        if (!stillThere) particles.hit(pp.x, pp.z, pp.kind);
      }
      prevProj = currentPos;

      // ---- Zauber & Booms ----
      ringPool.forEach(m => m.visible = false);
      meteor.visible = false;
      boltMesh.visible = false;
      let ringI = 0;
      for (const e of vs.effects) {
        const wx = simToWorldX(e.x), wz = simToWorldZ(e.y);
        const wr = e.r * WS;
        if (e.kind === "spell") {
          const ring = getRing(ringI++);
          ring.visible = true;
          ring.position.set(wx, 0.1, wz);
          ring.scale.set(wr, wr, 1);
          ring.material.color.setHex(e.spell === "blitz" ? 0xfff060 : e.spell === "pfeilregen" ? 0xd0e860 : 0xff5722);
          ring.material.opacity = 0.5 + 0.35 * Math.sin(now / 90);
          if (e.spell === "feuerball") {
            meteor.visible = true;
            meteor.position.set(wx, Math.max(0.6, e.t * 22), wz);
            particles.trail(meteor.position.x, meteor.position.y, meteor.position.z, "fire");
          } else if (e.spell === "pfeilregen") {
            particles.sparksRain(wx, wz, wr);
          } else if (e.spell === "blitz" && e.t < 0.2) {
            boltMesh.visible = true;
            boltMesh.position.set(wx, 4.5, wz);
            particles.lightningFlash(wx, wz);
          }
        } else if (e.kind === "boom") {
          const ring = getRing(ringI++);
          ring.visible = true;
          ring.position.set(wx, 0.12, wz);
          const grow = Math.max(0.15, 1.3 - e.t * 2);
          ring.scale.set(wr * grow, wr * grow, 1);
          ring.material.color.setHex(0xffa030);
          ring.material.opacity = Math.max(0, Math.min(1, e.t * 2.2));
          // Einmalige Partikel-Explosion pro Boom
          const key = Math.round(e.x) + ":" + Math.round(e.y);
          if (!seenBooms.has(key) || now - seenBooms.get(key) > 700) {
            seenBooms.set(key, now);
            particles.explosion(wx, wz, Math.min(1.6, wr / 3));
          }
        }
      }
      if (seenBooms.size > 60) {
        for (const [k, v] of seenBooms) if (now - v > 3000) seenBooms.delete(k);
      }
    },
    clear() {
      prevProj = [];
      seenBooms.clear();
      for (const kind in pools) pools[kind].forEach(m => m.visible = false);
      ringPool.forEach(m => m.visible = false);
      meteor.visible = false;
      boltMesh.visible = false;
      void sfx;
    },
  };
}
