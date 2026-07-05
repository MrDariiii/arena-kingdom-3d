// Leichte Physik: Einheiten schieben sich gegenseitig auseinander,
// damit sie nicht ineinander stehen (Boden und Luft getrennt).
import { W, H } from "./constants.js";

export function separateUnits(units, dt) {
  const n = units.length;
  for (let i = 0; i < n; i++) {
    const a = units[i];
    if (a.hp <= 0) continue;
    for (let j = i + 1; j < n; j++) {
      const b = units[j];
      if (b.hp <= 0 || a.flying !== b.flying) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.radius + b.radius;
      if (d > 0.001 && d < min) {
        const push = (min - d) * 0.5 * Math.min(1, dt * 10);
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
    a.x = Math.min(W - 14, Math.max(14, a.x));
    a.y = Math.min(H - 14, Math.max(14, a.y));
  }
}
