// Bewegungslogik inkl. Fluss- & Brückenlogik
import { W, RIVER_Y, RIVER_HALF, BRIDGES, BRIDGE_HALF } from "./constants.js";

export function crossesRiver(u, ty) {
  return (u.y < RIVER_Y - RIVER_HALF && ty > RIVER_Y + RIVER_HALF) ||
         (u.y > RIVER_Y + RIVER_HALF && ty < RIVER_Y - RIVER_HALF);
}
export const onBridge = x => BRIDGES.some(b => Math.abs(x - b) <= BRIDGE_HALF);

export function moveUnit(u, dt) {
  const t = u.tgt;
  let dx = t.x - u.x, dy = t.y - u.y;
  if (!u.flying) {
    const inRiverZone = Math.abs(u.y - RIVER_Y) < RIVER_HALF + 8;
    if (crossesRiver(u, t.y) || (inRiverZone && !onBridge(u.x))) {
      const bx = Math.abs(u.x - BRIDGES[1]) < Math.abs(u.x - BRIDGES[0]) ? BRIDGES[1] : BRIDGES[0];
      if (Math.abs(u.x - bx) > 6 && !onBridge(u.x)) { dx = bx - u.x; dy = 0; }
    }
  }
  const len = Math.hypot(dx, dy) || 1;
  const sp = u.speed * (u.slow > 0 ? 0.6 : 1);
  u.face = Math.atan2(dy, dx);
  u.x = Math.min(W - 14, Math.max(14, u.x + dx / len * sp * dt));
  u.y = Math.min(760 - 14, Math.max(14, u.y + dy / len * sp * dt));
}
