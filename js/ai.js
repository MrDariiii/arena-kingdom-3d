// Gegner-KI: verteidigt gegen Pushes, greift die schwächste Lane an
import { RIVER_Y, BRIDGES } from "./constants.js";
import { CARDS } from "./cards.js";
import { G } from "./gameState.js";
import { playCard } from "./units.js";

export function aiUpdate(dt) {
  G.aiThink -= dt;
  if (G.aiThink > 0) return;
  G.aiThink = 1.2 + Math.random() * 1.6;

  const threats = G.units.filter(u => u.side === "player" && u.y < RIVER_Y);
  const affordable = G.aiHand.filter(id => CARDS[id].cost <= G.elixir.enemy);
  if (!affordable.length) return;

  if (threats.length) {
    const threat = threats.sort((a, b) => b.hp - a.hp)[0];
    const spells = affordable.filter(id => CARDS[id].type === "spell");
    if (spells.length && threats.length >= 2 && Math.random() < 0.6) {
      playCard("enemy", spells[0], threat.x, threat.y);
    } else {
      const troops = affordable.filter(id => CARDS[id].type === "troop" && !CARDS[id].buildingsOnly);
      const pool = troops.length ? troops : affordable;
      const pickId = pool[Math.floor(Math.random() * pool.length)];
      if (CARDS[pickId].type === "spell") playCard("enemy", pickId, threat.x, threat.y);
      else playCard("enemy", pickId, threat.x, Math.max(60, threat.y - 70));
    }
  } else if (G.elixir.enemy >= 6 || (G.elixir.enemy >= 4 && Math.random() < 0.4)) {
    const guards = G.towers.filter(t => t.side === "player" && t.kind === "guard" && t.hp > 0);
    let laneX = BRIDGES[Math.floor(Math.random() * 2)];
    if (guards.length) laneX = guards.sort((a, b) => a.hp - b.hp)[0].x;
    const troops = affordable.filter(id => CARDS[id].type === "troop");
    if (troops.length) {
      const tank = troops.find(id => CARDS[id].hp >= 800);
      const pickId = (tank && Math.random() < 0.6) ? tank : troops[Math.floor(Math.random() * troops.length)];
      playCard("enemy", pickId, laneX + (Math.random() * 40 - 20), 210 + Math.random() * 60);
    }
  }
}
