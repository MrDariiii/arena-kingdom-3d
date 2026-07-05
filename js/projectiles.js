// Projektilsystem der Simulation
import { dist } from "./helper.js";
import { G } from "./gameState.js";

export function spawnProjectile(shooter, tgt, kindOverride) {
  G.projectiles.push({
    x: shooter.x, y: shooter.y, tgt,
    speed: shooter.isTower ? 380 : 320,
    dmg: shooter.dmg,
    splash: shooter.splash || 0,
    side: shooter.side,
    slowOnHit: !!shooter.slowOnHit,
    kind: kindOverride || shooter.projKind || "bolt",
  });
}

export function updateProjectiles(dt) {
  for (const p of G.projectiles) {
    if (p.done) continue;
    if (p.tgt.hp <= 0) { p.done = true; continue; }
    const dx = p.tgt.x - p.x, dy = p.tgt.y - p.y, d = Math.hypot(dx, dy);
    const step = p.speed * dt;
    if (d <= step + (p.tgt.radius || 10)) {
      p.done = true;
      applyProjectile(p);
    } else {
      p.x += dx / d * step;
      p.y += dy / d * step;
    }
  }
  G.projectiles = G.projectiles.filter(p => !p.done);
}

function applyProjectile(p) {
  // dealDamage wird hier importfrei über dynamische Bindung gelöst:
  // combat.js registriert die Funktion einmalig (vermeidet Import-Zyklus).
  const { splashTargets, singleTarget } = hitApi;
  if (p.splash) {
    splashTargets(p);
    G.effects.push({ kind: "boom", x: p.tgt.x, y: p.tgt.y, r: p.splash, t: 0.25 });
  } else singleTarget(p);
}

// Von combat.js gesetzt (nach Modul-Load), um zirkuläre Importe zu vermeiden
export const hitApi = { splashTargets: () => {}, singleTarget: () => {} };
