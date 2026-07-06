// Partikelsystem: gepoolte Points-Wolken (additiv) + Rauch-Sprites
import * as THREE from "../vendor/three.module.js";
import { blobTexture } from "./sprites.js";

class PointPool {
  constructor(scene, count, size, tex) {
    this.count = count;
    this.parts = [];
    for (let i = 0; i < count; i++) this.parts.push({ life: 0, max: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, grav: 0 });
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(count * 3);
    this.col = new Float32Array(count * 3);
    this.pos.fill(-999);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(this.geo, new THREE.PointsMaterial({
      size, map: tex, vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    }));
    this.points.frustumCulled = false;
    this.next = 0;
    scene.add(this.points);
  }
  spawn(x, y, z, opts) {
    const p = this.parts[this.next];
    this.next = (this.next + 1) % this.count;
    p.x = x; p.y = y; p.z = z;
    const sp = opts.speed || 2;
    p.vx = (Math.random() - 0.5) * sp + (opts.vx || 0);
    p.vy = Math.random() * sp * (opts.up || 1) + (opts.vy || 0);
    p.vz = (Math.random() - 0.5) * sp + (opts.vz || 0);
    p.life = p.max = opts.life || 0.6;
    p.grav = opts.grav || 0;
    p.r = opts.r; p.g = opts.g; p.b = opts.b;
  }
  update(dt) {
    for (let i = 0; i < this.count; i++) {
      const p = this.parts[i];
      if (p.life <= 0) { this.pos[i * 3 + 1] = -999; continue; }
      p.life -= dt;
      p.vy -= p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.05 && p.grav) { p.y = 0.05; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; }
      const f = Math.max(0, p.life / p.max);
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.col[i * 3] = p.r * f; this.col[i * 3 + 1] = p.g * f; this.col[i * 3 + 2] = p.b * f;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

let small = null, big = null, smokes = [], scene_ = null;

export function initParticles(scene) {
  scene_ = scene;
  const tex = blobTexture();
  small = new PointPool(scene, 260, 0.5, tex);
  big = new PointPool(scene, 120, 1.4, tex);
  // Rauch: einzelne Sprites mit eigener Deckkraft
  const smokeTex = blobTexture("rgba(120,120,120,0.85)", "rgba(120,120,120,0)");
  smokes = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }));
    sp.userData = { life: 0, max: 1, vy: 1 };
    scene.add(sp);
    smokes.push(sp);
  }
}
let smokeNext = 0;
export function smoke(x, y, z, scale = 1) {
  const sp = smokes[smokeNext];
  smokeNext = (smokeNext + 1) % smokes.length;
  sp.position.set(x, y, z);
  sp.scale.set(1.2 * scale, 1.2 * scale, 1);
  sp.userData.life = sp.userData.max = 1.1;
  sp.userData.vy = 1.4 + Math.random();
  sp.userData.grow = 1.6 * scale;
}

export const particles = {
  explosion(x, z, scale = 1) {
    for (let i = 0; i < 16 * scale; i++) big.spawn(x, 0.6, z, { speed: 6 * scale, up: 1.4, life: 0.55, grav: 6, r: 1, g: 0.55, b: 0.15 });
    for (let i = 0; i < 12 * scale; i++) small.spawn(x, 0.5, z, { speed: 9 * scale, up: 1.2, life: 0.4, grav: 4, r: 1, g: 0.85, b: 0.3 });
    smoke(x, 1.2, z, scale);
  },
  hit(x, z, kind) {
    const colors = {
      arrow: [0.9, 0.8, 0.5], bolt: [1, 1, 0.7], fire: [1, 0.5, 0.1],
      magic: [0.75, 0.4, 1], frost: [0.5, 0.85, 1], bomb: [1, 0.6, 0.2],
    };
    const [r, g, b] = colors[kind] || colors.bolt;
    for (let i = 0; i < 6; i++) small.spawn(x, 0.8, z, { speed: 4, life: 0.3, grav: 3, r, g, b });
  },
  dust(x, z) {
    for (let i = 0; i < 8; i++) small.spawn(x, 0.15, z, { speed: 3, up: 0.6, life: 0.5, grav: 1.5, r: 0.75, g: 0.65, b: 0.45 });
  },
  death(x, z) {
    for (let i = 0; i < 9; i++) small.spawn(x, 0.7, z, { speed: 3, up: 1, life: 0.5, grav: 2, r: 0.85, g: 0.85, b: 0.9 });
  },
  trail(x, y, z, kind) {
    const colors = { fire: [1, 0.5, 0.12], magic: [0.7, 0.35, 1], frost: [0.5, 0.85, 1] };
    const c = colors[kind];
    if (!c) return;
    small.spawn(x, y, z, { speed: 0.6, up: 0.4, life: 0.3, r: c[0], g: c[1], b: c[2] });
  },
  sparksRain(x, z, r) {
    for (let i = 0; i < 5; i++) {
      small.spawn(x + (Math.random() - 0.5) * r * 2, 6 + Math.random() * 3, z + (Math.random() - 0.5) * r * 2,
        { speed: 0.5, vy: -11, up: 0, life: 0.5, r: 0.9, g: 0.75, b: 0.4 });
    }
  },
  lightningFlash(x, z) {
    for (let i = 0; i < 14; i++) small.spawn(x, 0.3 + Math.random() * 5, z, { speed: 2.5, life: 0.25, r: 1, g: 1, b: 0.9 });
  },
  evoSparkle(x, z) {
    for (let i = 0; i < 3; i++) small.spawn(x + (Math.random() - 0.5) * 1.4, 0.3, z + (Math.random() - 0.5) * 1.4,
      { speed: 0.8, up: 2.2, life: 0.7, r: 1, g: 0.85, b: 0.3 });
  },
  update(dt) {
    if (!small) return;
    small.update(dt);
    big.update(dt);
    for (const sp of smokes) {
      const u = sp.userData;
      if (u.life <= 0) { sp.material.opacity = 0; continue; }
      u.life -= dt;
      sp.position.y += u.vy * dt;
      const s = sp.scale.x + (u.grow || 1) * dt;
      sp.scale.set(s, s, 1);
      sp.material.opacity = Math.max(0, (u.life / u.max) * 0.55);
    }
  },
};
