// Türme: Steinzylinder mit Zinnen, Fenster, Team-Dach und Fahne; König mit Krone.
// Zerstörte Türme werden zu rauchenden Trümmerhaufen.
import * as THREE from "../vendor/three.module.js";
import { WS, simToWorldX, simToWorldZ, COLOR_MINE, COLOR_THEIRS } from "../constants.js";
import { makeBar } from "./sprites.js";
import { particles, smoke } from "./particles.js";

const mat = c => new THREE.MeshLambertMaterial({ color: c });

function buildTowerMesh(tv) {
  const king = tv.kind === "king";
  const team = tv.mine ? COLOR_MINE : COLOR_THEIRS;
  const r = tv.radius * WS;
  const h = king ? 5.6 : 4.2;
  const g = new THREE.Group();

  // Steinsockel + Turmkörper
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.5, 0.5, 12), mat(0x8a8578));
  basePlate.position.y = 0.25;
  basePlate.receiveShadow = true;
  g.add(basePlate);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 1.15, h, 12), mat(0xa39d8e));
  body.position.y = h / 2 + 0.4;
  body.castShadow = true;
  g.add(body);

  // Steinbänder
  for (const bandY of [0.32, 0.66]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * (1.16 - bandY * 0.16), r * (1.18 - bandY * 0.16), 0.16, 12), mat(0x8a8578));
    band.position.y = 0.4 + h * bandY;
    g.add(band);
  }
  // Fenster
  const winMat = new THREE.MeshLambertMaterial({ color: 0x2a2a35, emissive: new THREE.Color(0x000000) });
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.1), winMat);
  win.position.set(0, 0.4 + h * 0.55, r * 0.99);
  g.add(win);

  // Zinnenkranz
  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.02, 0.35, 12), mat(0x8a8578));
  crownRing.position.y = h + 0.55;
  g.add(crownRing);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.24), mat(0x9a9488));
    merlon.position.set(Math.cos(ang) * r * 1.02, h + 0.9, Math.sin(ang) * r * 1.02);
    merlon.rotation.y = -ang;
    g.add(merlon);
  }

  // Dach + Fahne
  const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 0.85, king ? 1.9 : 1.4, 10), mat(team));
  roof.position.y = h + 1.1 + (king ? 0.85 : 0.6);
  roof.castShadow = true;
  g.add(roof);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5), mat(0x6d4a2a));
  pole.position.y = h + 2.4 + (king ? 1.1 : 0.4);
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.5), new THREE.MeshBasicMaterial({ color: team, side: THREE.DoubleSide }));
  flag.position.set(0.45, h + 2.75 + (king ? 1.1 : 0.4), 0);
  g.add(flag);

  // Königskrone
  let crown = null;
  if (king) {
    crown = new THREE.Group();
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(r * 0.55, 0.1, 6, 14), mat(0xffd54a));
    ringM.rotation.x = Math.PI / 2;
    crown.add(ringM);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.35, 5), mat(0xffd54a));
      spike.position.set(Math.cos(ang) * r * 0.55, 0.22, Math.sin(ang) * r * 0.55);
      crown.add(spike);
    }
    crown.position.y = h + 1.1 + 1.9;
    g.add(crown);
  }

  // Trümmer (versteckt bis zur Zerstörung)
  const rubble = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r * (0.25 + Math.random() * 0.3), 0), mat(0x6f6a60));
    rock.position.set((Math.random() - 0.5) * r * 1.6, 0.25 + Math.random() * 0.5, (Math.random() - 0.5) * r * 1.6);
    rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    rubble.add(rock);
  }
  rubble.visible = false;
  g.add(rubble);

  const bar = makeBar(king ? 3.4 : 2.7);
  bar.sprite.position.y = h + (king ? 4.6 : 3.6);
  g.add(bar.sprite);

  g.position.set(simToWorldX(tv.x), 0, simToWorldZ(tv.y));
  g.userData = {
    parts: [basePlate, body, crownRing, roof, pole, flag, win, crown].filter(Boolean),
    allVisible: g.children.filter(c => c !== rubble && c !== bar.sprite),
    rubble, bar, winMat, flag, wasAlive: true, smokeT: 0, king,
  };
  return g;
}

export function createTowersView(scene) {
  const group = new THREE.Group();
  scene.add(group);
  let towers = [];

  return {
    rebuild(vs) {
      while (group.children.length) group.remove(group.children[0]);
      towers = vs.towers.map(tv => {
        const m = buildTowerMesh(tv);
        group.add(m);
        return m;
      });
    },
    sync(vs, dt) {
      const time = performance.now() / 1000;
      vs.towers.forEach((tv, i) => {
        const g = towers[i];
        if (!g) return;
        const u = g.userData;
        if (tv.alive) {
          u.bar.set(tv.ratio, tv.mine);
          // Königsturm-Fenster leuchtet, wenn aktiv
          if (u.king) u.winMat.emissive.setHex(tv.active ? 0xffa030 : 0x000000);
          u.flag.rotation.y = Math.sin(time * 2 + i) * 0.25;
        }
        if (!tv.alive && u.wasAlive) {
          u.wasAlive = false;
          u.allVisible.forEach(c => c.visible = false);
          u.rubble.visible = true;
          particles.explosion(g.position.x, g.position.z, 1.6);
        }
        if (!tv.alive) {
          u.smokeT -= dt;
          if (u.smokeT <= 0) {
            u.smokeT = 0.5 + Math.random() * 0.4;
            smoke(g.position.x + (Math.random() - 0.5), 0.8, g.position.z + (Math.random() - 0.5), 0.8);
          }
        }
      });
    },
  };
}
