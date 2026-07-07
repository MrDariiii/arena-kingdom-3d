// Baut einen perspektiv-neutralen Render-Zustand.
// Für den Gast wird das Spielfeld gespiegelt, sodass die eigene Seite immer unten liegt.
import { W, H, MATCH_TIME, TOWER_DEFS, PROJ_KINDS } from "./constants.js";
import { CARDS } from "./cards.js";
import { G } from "./gameState.js";
import { stateFromIndex } from "./unitStates.js";

export const flipView = () => G.mode === "guest";
const vx = x => flipView() ? W - x : x;
const vy = y => flipView() ? H - y : y;
const vface = f => flipView() ? f + Math.PI : f;

export function buildViewState() {
  const other = G.mySide === "player" ? "enemy" : "player";
  if (G.mode === "guest") {
    const s = G.lastSnap;
    if (!s) return emptyView();
    G.guestElixirSmooth += (s.e2 - G.guestElixirSmooth) * 0.25;
    return {
      units: s.units.map(u => {
        const c = CARDS[u.c];
        return {
          uid: u.i, card: u.c, model: c ? c.model : "knight",
          variant: c ? c.variant : null,
          x: vx(u.x), y: vy(u.y), radius: c ? c.radius : 12,
          face: vface((u.f || 0) / 100),
          state: stateFromIndex(u.st),
          mine: (u.s === 1) === (G.mySide === "enemy"),
          ratio: u.m ? u.h / u.m : 1, flying: c ? c.flying : false,
          deploy: !!u.d, slow: !!u.sl,
          evo: !!u.ev, skin: u.sk || null,
        };
      }),
      towers: TOWER_DEFS.map((d, i) => ({
        kind: d.kind, x: vx(d.x), y: vy(d.y), radius: d.kind === "king" ? 34 : 26,
        mine: d.side === G.mySide,
        ratio: s.tw[i].m ? s.tw[i].h / s.tw[i].m : 0, alive: s.tw[i].h > 0, active: !!s.tw[i].a,
      })),
      projectiles: (s.pr || []).map(p => ({ x: vx(p[0]), y: vy(p[1]), kind: PROJ_KINDS[p[2]] || "bolt" })),
      effects: (s.ef || []).map(e => ({ kind: e.k ? "boom" : "spell", spell: e.s || "feuerball", x: vx(e.x), y: vy(e.y), r: e.r, t: e.t })),
      time: s.time, ot: !!s.ot,
      myCrowns: s.ec, theirCrowns: s.mc,
      myElixir: G.guestElixirSmooth, dbl: s.time <= 60 || !!s.ot,
    };
  }
  return {
    units: G.units.map(u => ({
      uid: u.uid, card: u.cardId, model: CARDS[u.cardId].model,
      variant: CARDS[u.cardId].variant || null,
      x: u.x, y: u.y, radius: u.radius,
      face: u.face, state: u.state,
      mine: u.side === G.mySide, ratio: u.hp / u.maxHp, flying: u.flying,
      deploy: u.deploy > 0, slow: u.slow > 0,
      evo: !!u.evo, skin: u.skin || null,
    })),
    towers: G.towers.map(t => ({
      kind: t.kind, x: t.x, y: t.y, radius: t.radius, mine: t.side === G.mySide,
      ratio: t.hp / t.maxHp, alive: t.hp > 0, active: t.active,
    })),
    projectiles: G.projectiles.map(p => ({ x: p.x, y: p.y, kind: p.kind })),
    effects: G.effects.map(e => ({ kind: e.kind === "boom" ? "boom" : "spell", spell: e.spell || "feuerball", x: e.x, y: e.y, r: e.r, t: e.t })),
    time: G.timeLeft, ot: G.inOvertime,
    myCrowns: G.crowns[G.mySide], theirCrowns: G.crowns[other],
    myElixir: G.elixir[G.mySide], dbl: G.timeLeft <= 60 || G.inOvertime,
  };
}

export function emptyView() {
  return {
    units: [],
    towers: TOWER_DEFS.map(d => ({
      kind: d.kind, x: vx(d.x), y: vy(d.y), radius: d.kind === "king" ? 34 : 26,
      mine: d.side === G.mySide, ratio: 1, alive: true, active: d.kind !== "king",
    })),
    projectiles: [], effects: [],
    time: MATCH_TIME, ot: false, myCrowns: 0, theirCrowns: 0, myElixir: 5, dbl: false,
  };
}
