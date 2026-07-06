// Karten ausspielen, Einheiten erzeugen, Hand-Rotation
import { W } from "./constants.js";
import { CARDS } from "./cards.js";
import { levelMult } from "./constants.js";
import { G, levelFor } from "./gameState.js";
import { save } from "./saveSystem.js";
import { sfx } from "./audio.js";
import { S } from "./unitStates.js";

// Evolution & Skin des Kartenbesitzers ermitteln (lokal / Gast via hello / KI)
function evoFor(side, cardId) {
  if (side === G.mySide || (G.mode !== "guest" && side === "player")) return !!save.cards[cardId].evo;
  if (G.mode === "host") return !!(G.peerInfo && G.peerInfo.evos && G.peerInfo.evos[cardId]);
  return false;
}
function skinFor(side, cardId) {
  if (side === G.mySide || (G.mode !== "guest" && side === "player")) return save.skinSel[cardId] || null;
  if (G.mode === "host") return (G.peerInfo && G.peerInfo.skins && G.peerInfo.skins[cardId]) || null;
  return null;
}

export function playCard(side, cardId, x, y) {
  const c = CARDS[cardId];
  if (!c || G.elixir[side] < c.cost) return false;
  G.elixir[side] -= c.cost;
  const evo = evoFor(side, cardId);
  const skin = skinFor(side, cardId);
  const mult = levelMult(levelFor(side, cardId)) * (evo ? 1.15 : 1);

  if (c.type === "spell") {
    G.effects.push({ kind: "spellTarget", spell: cardId, x, y, r: c.spellRadius, t: 0.55, side, dmg: Math.round(c.dmg * mult) });
    sfx.spellCast();
  } else {
    for (let i = 0; i < c.count; i++) {
      const off = c.count > 1 ? (i - (c.count - 1) / 2) * 26 : 0;
      G.units.push({
        uid: G.uidCounter++, cardId, side,
        x: Math.min(W - 20, Math.max(20, x + off)),
        y: Math.min(760 - 20, Math.max(20, y + (c.count > 2 && i === 1 ? -18 : 0))),
        hp: Math.round(c.hp * mult), maxHp: Math.round(c.hp * mult),
        dmg: Math.round(c.dmg * mult), rate: c.rate, range: c.range,
        speed: c.speed * (evo ? 1.05 : 1),
        evo, skin,
        flying: c.flying, hitsAir: c.hitsAir, radius: c.radius,
        splash: c.splash || 0, buildingsOnly: !!c.buildingsOnly, slowOnHit: !!c.slowOnHit,
        projKind: c.projKind || "bolt",
        cd: 0.4, deploy: 0.8, slow: 0, tgt: null,
        face: side === "player" ? -Math.PI / 2 : Math.PI / 2, // Blick Richtung Gegner
        state: S.SPAWN, attackT: 0,
      });
    }
    sfx.place();
  }

  if (side === "player" && G.mode !== "guest") cycleHand(cardId);
  else if (side === "enemy" && G.mode === "ai") {
    const idx = G.aiHand.indexOf(cardId);
    if (idx >= 0) { G.aiQueue.push(cardId); G.aiHand[idx] = G.aiQueue.shift(); }
  }
  return true;
}

export function cycleHand(cardId) {
  const idx = G.hand.indexOf(cardId);
  if (idx < 0) return;
  G.queue.push(cardId);
  G.hand[idx] = G.queue.shift();
  G.nextCard = G.queue[0];
}
