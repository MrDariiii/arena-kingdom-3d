// Isometrische Kamera mit Zoom (Mausrad/Pinch), Schwenken (Ziehen) und Tap-Erkennung
import * as THREE from "../vendor/three.module.js";
import { W, H, WS } from "../constants.js";

const ARENA_HW = (W / 2) * WS, ARENA_HH = (H / 2) * WS;

export function createCameraRig(dom, onTap) {
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 500);
  const rig = {
    camera,
    dir: new THREE.Vector3(0, 45, 40).normalize(),
    baseDist: 70,
    zoom: 1,
    pan: new THREE.Vector2(0, 0),
    target: new THREE.Vector3(0, 0, 1.5),
    raycaster: new THREE.Raycaster(),
    groundPlane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  };

  function cornersVisible(cam) {
    const pts = [[-ARENA_HW, 0, -ARENA_HH], [ARENA_HW, 0, -ARENA_HH], [-ARENA_HW, 0, ARENA_HH], [ARENA_HW, 0, ARENA_HH]];
    return pts.every(p => {
      const v = new THREE.Vector3(p[0], p[1], p[2]).project(cam);
      return Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.96;
    });
  }

  rig.frame = function (aspect) {
    camera.aspect = aspect;
    for (let d = 35; d <= 220; d += 1.5) {
      camera.position.copy(rig.target).addScaledVector(rig.dir, d);
      camera.lookAt(rig.target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      if (cornersVisible(camera)) { rig.baseDist = d; break; }
    }
  };

  rig.update = function (dt) {
    const look = new THREE.Vector3(rig.target.x + rig.pan.x, 0, rig.target.z + rig.pan.y);
    const desired = look.clone().addScaledVector(rig.dir, rig.baseDist * rig.zoom);
    const k = 1 - Math.exp(-8 * Math.max(0.001, dt));
    camera.position.lerp(desired, k);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  };

  rig.raycastGround = function (clientX, clientY) {
    const rect = dom.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const nx = (clientX - rect.left) / rect.width * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height * 2 - 1);
    rig.raycaster.setFromCamera({ x: nx, y: ny }, camera);
    const hit = new THREE.Vector3();
    return rig.raycaster.ray.intersectPlane(rig.groundPlane, hit) ? hit : null;
  };

  // ---- Eingabe: Tap / Schwenken / Zoom ----
  const pointers = new Map();
  let moved = false, downPos = null, pinchDist = 0;

  dom.addEventListener("pointerdown", e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { moved = false; downPos = { x: e.clientX, y: e.clientY, t: performance.now() }; }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  dom.addEventListener("pointermove", e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1 && downPos) {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 10) moved = true;
      if (moved) {
        const rect = dom.getBoundingClientRect();
        const worldPerPx = 2 * rig.baseDist * rig.zoom * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, rect.height);
        rig.pan.x = clampPan(rig.pan.x - dx * worldPerPx, 10);
        rig.pan.y = clampPan(rig.pan.y - dy * worldPerPx, 12);
      }
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const nd = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) rig.zoom = clampZoom(rig.zoom * pinchDist / nd);
      pinchDist = nd;
      moved = true;
    }
  });
  const endPointer = e => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0 && downPos && !moved && performance.now() - downPos.t < 600) {
      const hit = rig.raycastGround(e.clientX, e.clientY);
      if (hit) onTap(hit.x, hit.z);
    }
    if (pointers.size === 0) downPos = null;
  };
  dom.addEventListener("pointerup", endPointer);
  dom.addEventListener("pointercancel", endPointer);
  dom.addEventListener("wheel", e => {
    e.preventDefault();
    rig.zoom = clampZoom(rig.zoom * Math.exp(e.deltaY * 0.0011));
  }, { passive: false });

  const clampZoom = z => Math.min(1.5, Math.max(0.55, z));
  const clampPan = (v, lim) => Math.min(lim, Math.max(-lim, v));

  rig.resetView = function () { rig.zoom = 1; rig.pan.set(0, 0); };
  return rig;
}
