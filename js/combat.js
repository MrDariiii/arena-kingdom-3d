// Kampfsystem: Zielsuche, Schaden, Turmlogik und Haupt-Update der Simulation
import { AGGRO, RIVER_Y, ELIXIR_RATE, OVERTIME } from "./constants.js";
import { dist } from "./helper.js";
import { G, hostFinish } from "./gameState.js";
import { moveUnit } from "./movement.js";
import { separateUnits } from "./collision.js";
import { updateProjectiles, spawnProjectile, hitApi } from "./projectiles.js";
import { aiUpdate } from "./ai.js";
import { sfx, setMusicOvertime } from "./audio.js";
import { S } from "./unitStates.js";
import { t } from "./i18n.js";

export function livingTargets(side) {
  const es = side === "player" ? "enemy" : "player";
  return [
    ...G.units.filter(u => u.side === es && u.hp > 0),
    ...G.towers.filter(t => t.side === es && t.hp > 0),
  ];
}

export function canAttack(att, tgt) {
  if (tgt.flying && !att.hitsAir) return false;
  if (att.buildingsOnly && !tgt.isTower) return false;
  return true;
}

export function findTarget(u) {
  let best = null, bestD = Infinity;
  for (const t of livingTargets(u.side)) {
    if (!canAttack(u, t)) continue;
    const d = dist(u, t);
    if (d < bestD && (t.isTower || d <= AGGRO)) { bestD = d; best = t; }
  }
  return best;
}

export function dealDamage(att, tgt, dmg) {
  tgt.hp -= dmg;
  if (att && att.slowOnHit && !tgt.isTower) tgt.slow = 2;
  if (tgt.isTower && tgt.kind === "king") tgt.active = true;
  if (tgt.isTower && tgt.hp <= 0) onTowerDown(tgt);
}

function onTowerDown(t) {
  t.hp = 0;
  G.effects.push({ kind: "boom", x: t.x, y: t.y, r: 60, t: 0.6 });
  sfx.towerDown();
  G.towers.forEach(k => { if (k.side === t.side && k.kind === "king") k.active = true; });
  if (t.side === "enemy") G.crowns.player += (t.kind === "king" ? 3 - G.crowns.player : 1);
  else G.crowns.enemy += (t.kind === "king" ? 3 - G.crowns.enemy : 1);
  if (G.mode === "host") G.hooks.sendSnap();
  if (t.kind === "king" || G.inOvertime) hostFinish();
}

// Treffer-Logik für Projektile registrieren (projectiles.js kennt combat.js nicht)
hitApi.splashTargets = p => {
  const fakeAtt = { side: p.side, dmg: p.dmg, hitsAir: true, buildingsOnly: false, slowOnHit: p.slowOnHit, splash: p.splash };
  livingTargets(p.side)
    .filter(v => dist(p.tgt, v) <= p.splash + (v.radius || 10))
    .forEach(v => dealDamage(fakeAtt, v, p.dmg));
};
hitApi.singleTarget = p => {
  const fakeAtt = { side: p.side, dmg: p.dmg, hitsAir: true, buildingsOnly: false, slowOnHit: p.slowOnHit, splash: 0 };
  dealDamage(fakeAtt, p.tgt, p.dmg);
};

export function applyHit(att, tgt) {
  if (att.splash) {
    livingTargets(att.side)
      .filter(v => canAttack(att, v) && dist(tgt, v) <= att.splash + (v.radius || 10))
      .forEach(v => dealDamage(att, v, att.dmg));
  } else dealDamage(att, tgt, att.dmg);
}

// Haupt-Update: läuft nur bei Host & KI-Modus (Gast erhält Snapshots)
export function update(dt) {
  if (!G.battleRunning) return;
  const dbl = G.timeLeft <= 60 || G.inOvertime;
  const gain = ELIXIR_RATE * dt * (dbl ? 2 : 1);
  G.elixir.player = Math.min(10, G.elixir.player + gain);
  G.elixir.enemy = Math.min(10, G.elixir.enemy + gain);

  G.timeLeft -= dt;
  if (G.timeLeft <= 0) {
    if (!G.inOvertime) {
      if (G.crowns.player !== G.crowns.enemy) { hostFinish(); return; }
      G.inOvertime = true; G.timeLeft = OVERTIME;
      G.hooks.showToast(t("toast.overtime"));
      sfx.overtime();
      setMusicOvertime(true);
    } else { hostFinish(); return; }
  }

  if (G.mode === "ai") aiUpdate(dt);

  for (const u of G.units) {
    if (u.hp <= 0) continue;
    u.cd -= dt;
    if (u.slow > 0) u.slow -= dt;
    if (u.attackT > 0) u.attackT -= dt;
    if (u.deploy > 0) { u.deploy -= dt; u.state = S.SPAWN; continue; }

    if (!u.tgt || u.tgt.hp <= 0 || (!u.tgt.isTower && dist(u, u.tgt) > AGGRO * 1.4)) u.tgt = findTarget(u);
    if (!u.tgt) { u.state = S.IDLE; continue; }

    const d = dist(u, u.tgt) - (u.tgt.radius || 12);
    if (d <= u.range) {
      u.state = S.ATTACK;
      u.face = Math.atan2(u.tgt.y - u.y, u.tgt.x - u.x);
      if (u.cd <= 0) {
        u.cd = u.rate;
        u.attackT = 0.3;
        if (u.range > 40) {
          spawnProjectile(u, u.tgt);
          if (u.projKind === "magic" || u.projKind === "frost") sfx.shootMagic();
          else sfx.shootArrow();
        } else {
          applyHit(u, u.tgt);
          sfx.melee();
        }
      }
    } else {
      u.state = S.MOVE;
      moveUnit(u, dt);
    }
  }

  separateUnits(G.units, dt);
  updateProjectiles(dt);

  for (const t of G.towers) {
    if (t.hp <= 0 || !t.active) continue;
    t.cd -= dt;
    if (!t.tgt || t.tgt.hp <= 0 || dist(t, t.tgt) > t.range) {
      t.tgt = G.units.filter(u => u.side !== t.side && u.hp > 0 && dist(t, u) <= t.range)
                     .sort((a, b) => dist(t, a) - dist(t, b))[0] || null;
    }
    if (t.tgt && t.cd <= 0) {
      t.cd = t.rate;
      spawnProjectile(t, t.tgt, "bolt");
    }
  }

  for (const e of G.effects) {
    e.t -= dt;
    if (e.kind === "spellTarget" && e.t <= 0 && !e.fired) {
      e.fired = true;
      livingTargets(e.side)
        .filter(v => dist(e, v) <= e.r + (v.radius || 10))
        .forEach(v => dealDamage(null, v, v.isTower ? Math.round(e.dmg * 0.4) : e.dmg));
      G.effects.push({ kind: "boom", x: e.x, y: e.y, r: e.r, t: 0.4 });
      if (e.spell === "blitz") sfx.lightning(); else sfx.explosion();
    }
  }
  G.effects = G.effects.filter(e => e.t > 0);
  G.units = G.units.filter(u => u.hp > 0);

  if (G.mode === "host") {
    G.snapTimer += dt;
    if (G.snapTimer >= 0.066) { G.snapTimer = 0; G.hooks.sendSnap(); }
  }
}

// Verlassen-Zone prüfen (auch für Gast-Anfragen beim Host)
export function validZone(side, card, x, y) {
  if (x < 14 || x > 540 - 14 || y < 14 || y > 760 - 14) return false;
  if (card.type === "spell") return true;
  return side === "player" ? y >= RIVER_Y + 22 : y <= RIVER_Y - 22;
}
