// Charakterfabrik: baut detaillierte Low-Poly-Figuren prozedural aus Geometrie.
// Jede Figur hat ein Rig (userData.rig) für die prozedurale Animation.
import * as THREE from "../vendor/three.module.js";
import { COLOR_MINE, COLOR_THEIRS } from "../constants.js";

const mat = c => new THREE.MeshLambertMaterial({ color: c });
const SKIN = 0xf0c8a0, GOBLIN_SKIN = 0x6faf4a, METAL = 0xb9bec6, DARKMETAL = 0x7a8088;
const WOOD = 0x8a6234, LEATHER = 0x9c7440;

function box(w, h, d, color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.castShadow = true;
  return m;
}
function cyl(rt, rb, h, color, seg = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  m.castShadow = true;
  return m;
}
function ball(r, color, seg = 8) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, 6), mat(color));
  m.castShadow = true;
  return m;
}
function cone(r, h, color, seg = 8) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color));
  m.castShadow = true;
  return m;
}

// ---------- Waffen ----------
function sword() {
  const g = new THREE.Group();
  const blade = box(0.09, 0.75, 0.03, METAL); blade.position.y = -0.55;
  const guard = box(0.26, 0.05, 0.06, 0xd8a832); guard.position.y = -0.16;
  const grip = cyl(0.04, 0.04, 0.2, 0x4a3520, 6); grip.position.y = -0.05;
  g.add(blade, guard, grip);
  return g;
}
function dagger() {
  const g = new THREE.Group();
  const blade = box(0.06, 0.34, 0.02, METAL); blade.position.y = -0.3;
  const grip = cyl(0.03, 0.03, 0.14, 0x4a3520, 6); grip.position.y = -0.08;
  g.add(blade, grip);
  return g;
}
function axe() {
  const g = new THREE.Group();
  const handle = cyl(0.045, 0.045, 0.9, WOOD, 6); handle.position.y = -0.4;
  const blade = box(0.06, 0.3, 0.42, DARKMETAL); blade.position.set(0, -0.72, 0.14);
  g.add(handle, blade);
  return g;
}
function bow() {
  const g = new THREE.Group();
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 6, 10, Math.PI), mat(WOOD));
  arc.castShadow = true;
  arc.rotation.z = Math.PI / 2;
  const string = box(0.012, 0.74, 0.012, 0xe8e0c8);
  g.add(arc, string);
  return g;
}
function crossbow() {
  const g = new THREE.Group();
  const stock = box(0.08, 0.08, 0.5, WOOD); stock.position.z = 0.1;
  const arms = box(0.5, 0.05, 0.06, DARKMETAL); arms.position.z = 0.3;
  g.add(stock, arms);
  return g;
}
function staff(orbColor) {
  const g = new THREE.Group();
  const rod = cyl(0.04, 0.05, 1.2, WOOD, 6); rod.position.y = -0.35;
  const orb = ball(0.13, orbColor, 8); orb.position.y = 0.35;
  orb.material.emissive = new THREE.Color(orbColor);
  orb.material.emissiveIntensity = 0.6;
  g.add(rod, orb);
  return g;
}
function lance() {
  const g = new THREE.Group();
  const rod = cyl(0.035, 0.055, 1.6, 0xd8cba8, 6); rod.rotation.x = Math.PI / 2; rod.position.z = 0.5;
  const tip = cone(0.07, 0.24, METAL, 6); tip.rotation.x = Math.PI / 2; tip.position.z = 1.35;
  g.add(rod, tip);
  return g;
}
function bombProp() {
  const g = new THREE.Group();
  const b = ball(0.17, 0x2a2a30, 8);
  const fuse = cyl(0.02, 0.02, 0.12, 0xc9a227, 5); fuse.position.y = 0.2;
  g.add(b, fuse);
  return g;
}
function shield(teamColor) {
  const g = new THREE.Group();
  const plate = cyl(0.26, 0.26, 0.06, teamColor, 12);
  plate.rotation.z = Math.PI / 2;
  const bossM = ball(0.07, 0xd8a832, 6); bossM.position.x = 0.05;
  g.add(plate, bossM);
  return g;
}

// ---------- Basis-Humanoid ----------
// opts: { s, skin, cloth, legs, teamColor, weapon, offhand, headgear, hair, robe }
function humanoid(opts) {
  const s = opts.s || 1;
  const g = new THREE.Group();
  const rig = { animType: "humanoid", s };

  const hipY = 0.92 * s;
  const torso = box(0.62 * s, 0.72 * s, 0.36 * s, opts.cloth);
  torso.position.y = hipY + 0.36 * s;
  g.add(torso);

  const head = ball(0.26 * s, opts.skin, 10);
  head.position.y = hipY + 0.72 * s + 0.3 * s;
  g.add(head);
  rig.head = head;

  if (opts.hair) {
    const hair = box(0.4 * s, 0.14 * s, 0.4 * s, opts.hair);
    hair.position.y = head.position.y + 0.2 * s;
    g.add(hair);
  }
  if (opts.headgear) {
    opts.headgear.position.y = head.position.y;
    opts.headgear.position.y += opts.headgearY || 0;
    g.add(opts.headgear);
  }

  // Arme (Drehpunkt an der Schulter)
  const mkArm = side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.4 * s, hipY + 0.62 * s, 0);
    const arm = box(0.16 * s, 0.6 * s, 0.16 * s, opts.skin);
    arm.position.y = -0.26 * s;
    pivot.add(arm);
    g.add(pivot);
    return pivot;
  };
  rig.rArm = mkArm(1);
  rig.lArm = mkArm(-1);

  if (opts.weapon) {
    opts.weapon.position.y = -0.55 * s;
    opts.weapon.scale.setScalar(s);
    rig.rArm.add(opts.weapon);
    rig.weapon = opts.weapon;
  }
  if (opts.offhand) {
    opts.offhand.position.y = -0.5 * s;
    opts.offhand.scale.setScalar(s);
    rig.lArm.add(opts.offhand);
  }

  // Beine oder Robe
  if (opts.robe) {
    const robe = cone(0.42 * s, 1.05 * s, opts.cloth, 8);
    robe.position.y = 0.52 * s;
    g.add(robe);
    rig.robe = robe;
  } else {
    const mkLeg = side => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.17 * s, hipY, 0);
      const leg = box(0.19 * s, 0.86 * s, 0.19 * s, opts.legs);
      leg.position.y = -0.43 * s;
      pivot.add(leg);
      g.add(pivot);
      return pivot;
    };
    rig.rLeg = mkLeg(1);
    rig.lLeg = mkLeg(-1);
  }

  rig.height = hipY + 1.1 * s;
  g.userData.rig = rig;
  return g;
}

// ---------- Spezialmodelle ----------
function dragonModel(team, pal) {
  const g = new THREE.Group();
  const rig = { animType: "dragon", s: 1 };
  const bodyColor = (pal && pal.body) || 0x3f9e4e;
  const bellyColor = (pal && pal.belly) || 0xd8e8b0;
  const snoutColor = (pal && pal.snout) || 0x2f7a3c;
  const wingColor = (pal && pal.wing) || team;
  const body = ball(0.55, bodyColor, 10);
  body.scale.set(1, 0.85, 1.25);
  body.position.y = 0.55;
  g.add(body);
  const belly = ball(0.42, bellyColor, 8);
  belly.scale.set(0.9, 0.7, 1);
  belly.position.set(0, 0.42, 0.18);
  g.add(belly);
  const head = ball(0.32, bodyColor, 8);
  head.position.set(0, 0.95, 0.62);
  g.add(head);
  const snout = box(0.24, 0.16, 0.3, snoutColor);
  snout.position.set(0, 0.88, 0.88);
  g.add(snout);
  for (const sx of [-1, 1]) {
    const eye = ball(0.06, 0xffe066, 6);
    eye.position.set(sx * 0.14, 1.02, 0.8);
    g.add(eye);
    const horn = cone(0.06, 0.2, 0xe8e0c8, 5);
    horn.position.set(sx * 0.16, 1.18, 0.5);
    g.add(horn);
    // Flügel mit Drehpunkt
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.4, 0.85, 0);
    const wing = box(1.0, 0.06, 0.6, wingColor);
    wing.position.x = sx * 0.55;
    pivot.add(wing);
    g.add(pivot);
    if (sx === 1) rig.rWing = pivot; else rig.lWing = pivot;
  }
  const tail = cone(0.14, 0.7, bodyColor, 6);
  tail.rotation.x = Math.PI / 2 + 0.5;
  tail.position.set(0, 0.5, -0.75);
  g.add(tail);
  rig.height = 1.5;
  rig.flap = 7;
  g.userData.rig = rig;
  return g;
}

function batModel() {
  const g = new THREE.Group();
  const rig = { animType: "dragon", s: 0.5 };
  const body = ball(0.22, 0x3a3050, 8);
  body.position.y = 0.3;
  g.add(body);
  for (const sx of [-1, 1]) {
    const ear = cone(0.06, 0.14, 0x3a3050, 4);
    ear.position.set(sx * 0.1, 0.52, 0);
    g.add(ear);
    const eye = ball(0.035, 0xff5050, 5);
    eye.position.set(sx * 0.08, 0.34, 0.18);
    g.add(eye);
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.16, 0.34, 0);
    const wing = box(0.5, 0.03, 0.3, 0x554a75);
    wing.position.x = sx * 0.28;
    pivot.add(wing);
    g.add(pivot);
    if (sx === 1) rig.rWing = pivot; else rig.lWing = pivot;
  }
  rig.height = 0.6;
  rig.flap = 16;
  g.userData.rig = rig;
  return g;
}

function stoneGiant(scale, rockColor, deco) {
  // deco: { eye, eyeGlow, patches } – Augenfarbe und Schmuck-Flecken (Moos/Lava)
  const mossy = !!(deco && deco.patches);
  const g = new THREE.Group();
  const rig = { animType: "giant", s: scale };
  const hipY = 0.85 * scale;
  const torso = box(0.95 * scale, 0.95 * scale, 0.6 * scale, rockColor);
  torso.position.y = hipY + 0.5 * scale;
  g.add(torso);
  // Schulter-Felsbrocken
  for (const sx of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 * scale, 0), mat(rockColor));
    sh.castShadow = true;
    sh.position.set(sx * 0.62 * scale, hipY + 0.9 * scale, 0);
    g.add(sh);
  }
  const head = box(0.42 * scale, 0.38 * scale, 0.4 * scale, rockColor);
  head.position.y = hipY + 1.15 * scale;
  g.add(head);
  const eyeCol = (deco && deco.eye) || 0xffd54a;
  const eyeGlow = (deco && deco.eyeGlow) || 0xffb300;
  for (const sx of [-1, 1]) {
    const eye = ball(0.05 * scale, eyeCol, 5);
    eye.material.emissive = new THREE.Color(eyeGlow);
    eye.material.emissiveIntensity = 0.8;
    eye.position.set(sx * 0.11 * scale, hipY + 1.17 * scale, 0.21 * scale);
    g.add(eye);
  }
  if (mossy) {
    for (const [mx, my, mz] of [[-0.3, 1.2, 0.28], [0.35, 0.9, 0.28], [0, 1.55, 0.15]]) {
      const patch = box(0.24 * scale, 0.08 * scale, 0.1 * scale, deco.patches);
      if (deco.patchGlow) {
        patch.material.emissive = new THREE.Color(deco.patches);
        patch.material.emissiveIntensity = 0.6;
      }
      patch.position.set(mx * scale, my * scale, mz * scale);
      g.add(patch);
    }
  }
  const mkArm = side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.62 * scale, hipY + 0.8 * scale, 0);
    const arm = box(0.28 * scale, 0.95 * scale, 0.28 * scale, rockColor);
    arm.position.y = -0.45 * scale;
    pivot.add(arm);
    const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 * scale, 0), mat(rockColor));
    fist.castShadow = true;
    fist.position.y = -0.95 * scale;
    pivot.add(fist);
    g.add(pivot);
    return pivot;
  };
  rig.rArm = mkArm(1);
  rig.lArm = mkArm(-1);
  const mkLeg = side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26 * scale, hipY, 0);
    const leg = box(0.32 * scale, 0.8 * scale, 0.32 * scale, rockColor);
    leg.position.y = -0.4 * scale;
    pivot.add(leg);
    g.add(pivot);
    return pivot;
  };
  rig.rLeg = mkLeg(1);
  rig.lLeg = mkLeg(-1);
  rig.height = hipY + 1.4 * scale;
  g.userData.rig = rig;
  return g;
}

function horsemanModel(team, pal) {
  const g = new THREE.Group();
  const rig = { animType: "horse", s: 1 };
  const horseColor = (pal && pal.horse) || 0x7a5230;
  const headColor = (pal && pal.head) || 0x6a4526;
  const maneColor = (pal && pal.mane) || 0x3a2a18;
  const riderCloth = (pal && pal.cloth) || team;
  const body = box(0.6, 0.55, 1.35, horseColor);
  body.position.y = 0.95;
  g.add(body);
  const neck = box(0.26, 0.55, 0.3, horseColor);
  neck.rotation.x = -0.5;
  neck.position.set(0, 1.35, 0.62);
  g.add(neck);
  const head = box(0.24, 0.24, 0.5, headColor);
  head.position.set(0, 1.62, 0.85);
  g.add(head);
  const mane = box(0.1, 0.4, 0.34, maneColor);
  mane.position.set(0, 1.5, 0.55);
  g.add(mane);
  const tail = cone(0.1, 0.5, maneColor, 5);
  tail.rotation.x = Math.PI / 2 + 2.6;
  tail.position.set(0, 0.95, -0.8);
  g.add(tail);
  rig.horseLegs = [];
  for (const [sx, sz] of [[-0.22, 0.5], [0.22, 0.5], [-0.22, -0.5], [0.22, -0.5]]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx, 0.7, sz);
    const leg = cyl(0.08, 0.07, 0.72, headColor, 5);
    leg.position.y = -0.34;
    pivot.add(leg);
    g.add(pivot);
    rig.horseLegs.push(pivot);
  }
  // Reiter
  const rider = humanoid({
    s: 0.62, skin: SKIN, cloth: riderCloth, legs: 0x4a3a5c, teamColor: team,
    headgear: (() => { const h = cyl(0.2, 0.2, 0.14, METAL, 8); return h; })(),
    headgearY: 0.12,
  });
  rider.position.set(0, 1.2, -0.1);
  g.add(rider);
  const riderRig = rider.userData.rig;
  const spear = lance();
  spear.position.set(0, -0.35, 0.1);
  riderRig.rArm.add(spear);
  riderRig.rArm.rotation.x = -0.4;
  rig.rArm = riderRig.rArm;
  rig.height = 2.6;
  g.userData.rig = rig;
  return g;
}

// ---------- Fabrik ----------
// skin: optionale Skin-ID (Eigendesigns) – ändert Palette & Akzente
// variant: optionale Elementar-Variante { color } – färbt das Modell stilisiert um
export function buildUnitModel(model, mine, skin, variant) {
  const g = buildBaseModel(model, mine, skin);
  if (variant && variant.color) applyVariantTint(g, variant.color);
  return g;
}

function applyVariantTint(g, colorHex) {
  const target = new THREE.Color(colorHex);
  g.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    if (o.material.emissive && o.material.emissiveIntensity > 0) {
      // Leuchtende Teile (Augen, Orbs) übernehmen die Elementfarbe komplett
      o.material.color.copy(target);
      o.material.emissive.copy(target);
    } else {
      o.material.color.lerp(target, 0.45);
    }
  });
}

function buildBaseModel(model, mine, skin) {
  const team = mine ? COLOR_MINE : COLOR_THEIRS;
  switch (model) {
    case "knight": {
      const gold = skin === "ritter-gold";
      const helm = new THREE.Group();
      const dome = cyl(0.24, 0.27, 0.22, gold ? 0xe8c34a : METAL, 10); helm.add(dome);
      const plume = cone(0.06, 0.24, gold ? 0xc4322e : team, 6); plume.position.y = 0.2; helm.add(plume);
      return humanoid({
        s: 1, skin: SKIN,
        cloth: gold ? 0xc4322e : team,
        legs: gold ? 0xb8952f : DARKMETAL,
        headgear: helm, headgearY: 0.14,
        weapon: sword(), offhand: shield(gold ? 0xe8c34a : team),
      });
    }
    case "archer": {
      const purple = skin === "schuetze-purpur";
      const hood = cone(0.28, 0.34, purple ? 0x7a3aa0 : team, 8);
      return humanoid({
        s: 0.9, skin: SKIN,
        cloth: purple ? 0x5a2a80 : LEATHER,
        legs: purple ? 0x3a1a55 : 0x5c4a30,
        headgear: hood, headgearY: 0.18, weapon: bow(),
      });
    }
    case "goblin":
      return (() => {
        const forest = skin === "kobolde-wald";
        const gskin = forest ? 0x4a7a34 : GOBLIN_SKIN;
        const gob = humanoid({
          s: 0.62, skin: gskin,
          cloth: forest ? 0x3a5c2a : 0x8a3a2a,
          legs: forest ? 0x2a421e : 0x5a4a2a,
          weapon: dagger(),
        });
        // Spitze Ohren
        const rig = gob.userData.rig;
        for (const sx of [-1, 1]) {
          const ear = cone(0.05, 0.16, gskin, 4);
          ear.rotation.z = sx * -1.2;
          ear.position.set(sx * 0.26, rig.head.position.y + 0.05, 0);
          gob.add(ear);
        }
        return gob;
      })();
    case "colossus": return stoneGiant(1.5, 0x9a9382, null);
    case "golem":
      if (skin === "golem-lava") {
        return stoneGiant(1.85, 0x3a3038, { eye: 0xff7020, eyeGlow: 0xff4400, patches: 0xff5a10, patchGlow: true });
      }
      return stoneGiant(1.85, 0x6f6f66, { eye: 0x9dffb0, eyeGlow: 0x40ff70, patches: 0x4f9e33 });
    case "dragon":
      if (skin === "drache-frost") {
        return dragonModel(team, { body: 0x6db8e8, belly: 0xe8f4ff, snout: 0x4a9ac8, wing: 0x9de8ff });
      }
      return dragonModel(team, null);
    case "bat": return batModel();
    case "horseman":
      if (skin === "reiter-schatten") {
        return horsemanModel(team, { horse: 0x2a2a35, head: 0x1e1e28, mane: 0x5a3aa0, cloth: 0x5a3aa0 });
      }
      return horsemanModel(team, null);
    case "wizard": {
      const stars = skin === "magier-sterne";
      const robeCol = stars ? 0x1a2a6e : 0x5a3aa0;
      const hat = cone(0.3, 0.5, robeCol, 8);
      const wiz = humanoid({ s: 1, skin: SKIN, cloth: robeCol, robe: true, headgear: hat, headgearY: 0.3, weapon: staff(stars ? 0xffd54a : 0xb060ff) });
      const beard = cone(0.14, 0.3, 0xe8e8e8, 6);
      beard.rotation.x = Math.PI;
      const rig = wiz.userData.rig;
      beard.position.set(0, rig.head.position.y - 0.22, 0.16);
      wiz.add(beard);
      if (stars) {
        // Goldene Hutkrempe als Sternen-Akzent
        const brim = cyl(0.32, 0.32, 0.05, 0xffd54a, 10);
        brim.position.set(0, rig.head.position.y + 0.08, 0);
        wiz.add(brim);
      }
      return wiz;
    }
    case "frostwitch": {
      const hat = cone(0.28, 0.46, 0x3a7bd5, 8);
      return humanoid({ s: 0.95, skin: 0xd8e8f5, cloth: 0x3a7bd5, robe: true, headgear: hat, headgearY: 0.28, weapon: staff(0x9de8ff) });
    }
    case "berserker": {
      const storm = skin === "berserker-sturm";
      return humanoid({
        s: 1.1, skin: SKIN,
        cloth: storm ? 0x3a6a9c : 0x8a3a2a,
        legs: storm ? 0x2a4a70 : LEATHER,
        hair: storm ? 0xe8e8f0 : 0xd86420,
        weapon: axe(),
      });
    }
    case "huntress": {
      const hood = cone(0.27, 0.32, 0x3a5c3a, 8);
      return humanoid({ s: 0.9, skin: SKIN, cloth: 0x3a5c3a, legs: 0x4a3a28, headgear: hood, headgearY: 0.18, weapon: crossbow() });
    }
    case "bomber":
      return humanoid({ s: 0.68, skin: GOBLIN_SKIN, cloth: 0x4a4a55, legs: 0x33333c, weapon: bombProp() });
    default:
      return humanoid({ s: 1, skin: SKIN, cloth: team, legs: DARKMETAL, weapon: sword() });
  }
}
