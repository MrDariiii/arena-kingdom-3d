// Zentraler Spielzustand + Kampf-Lebenszyklus
// Entkopplung über G.hooks (werden von main.js / net.js gesetzt), um Import-Zyklen zu vermeiden.
import { MATCH_TIME, TOWER_DEFS, levelMult } from "./constants.js";
import { CARDS, ALL_CARDS } from "./cards.js";
import { save, persist, avgLevel } from "./saveSystem.js";
import { shuffle } from "./helper.js";
import { sfx, startMusic, stopMusic } from "./audio.js";

export const G = {
  mode: "ai",              // 'ai' | 'host' | 'guest'
  mySide: "player",
  battleActive: false, battleRunning: false, battleEnded: false,
  units: [], towers: [], effects: [], projectiles: [],
  elixir: { player: 5, enemy: 5 },
  crowns: { player: 0, enemy: 0 },
  timeLeft: MATCH_TIME, inOvertime: false,
  hand: [], queue: [], nextCard: null, selectedCard: null, pendingPlay: null,
  aiHand: [], aiQueue: [], aiThink: 3, aiLevel: 1,
  uidCounter: 1, snapTimer: 0, lastSnap: null, guestElixirSmooth: 5,
  lastSim: 0,
  names: { mine: "Du", theirs: "Gegner" },
  peerInfo: null,          // { deck, levels, name }
  hooks: {
    netSend: () => {},
    onBattleStart: () => {},
    onBattleEnd: () => {},
    showToast: () => {},
    sendSnap: () => {},
  },
};

export function levelFor(side, cardId) {
  if (side === G.mySide || (G.mode !== "guest" && side === "player")) return save.cards[cardId].level;
  if (G.mode === "host") return (G.peerInfo && G.peerInfo.levels[cardId]) || 1;
  return G.aiLevel;
}

export function makeTower(def, mult) {
  const king = def.kind === "king";
  const hp = Math.round((king ? 2600 : 1500) * mult);
  return {
    ...def, isTower: true, flying: false,
    hp, maxHp: hp,
    dmg: Math.round((king ? 80 : 60) * mult),
    rate: king ? 1.0 : 0.8,
    range: king ? 150 : 160,
    radius: king ? 34 : 26,
    cd: 0, active: !king, hitsAir: true, tgt: null,
  };
}

export function startBattle(mode) {
  G.mode = mode;
  G.mySide = mode === "guest" ? "enemy" : "player";
  G.battleActive = true; G.battleRunning = true; G.battleEnded = false;
  G.units = []; G.effects = []; G.projectiles = [];
  G.elixir = { player: 5, enemy: 5 };
  G.crowns = { player: 0, enemy: 0 };
  G.timeLeft = MATCH_TIME; G.inOvertime = false;
  G.selectedCard = null; G.pendingPlay = null;
  G.uidCounter = 1; G.snapTimer = 0; G.lastSnap = null; G.guestElixirSmooth = 5;
  G.aiThink = 2.5;
  G.lastSim = performance.now();
  G.names.mine = save.name;
  G.names.theirs = mode === "ai" ? "KI-König" : (G.peerInfo && G.peerInfo.name) || "Gegner";

  const myMult = levelMult(avgLevel(save.deck));
  let theirMult = myMult;
  if (mode === "host" && G.peerInfo) theirMult = levelMult(avgLevel(G.peerInfo.deck, G.peerInfo.levels));
  G.aiLevel = Math.round(avgLevel(save.deck));

  G.towers = TOWER_DEFS.map(def => makeTower(def, def.side === "player" ? myMult : theirMult));

  G.queue = shuffle([...save.deck]);
  G.hand = G.queue.splice(0, 4);
  G.nextCard = G.queue[0];

  if (mode === "ai") {
    G.aiQueue = shuffle([...ALL_CARDS]).slice(0, 8);
    G.aiHand = G.aiQueue.splice(0, 4);
  }
  startMusic();
  G.hooks.onBattleStart(mode);
}

export function hostFinish() {
  if (G.battleEnded) return;
  if (G.mode === "host") {
    G.hooks.sendSnap();
    G.hooks.netSend({ t: "end", mc: G.crowns.player, ec: G.crowns.enemy });
  }
  const other = G.mySide === "player" ? "enemy" : "player";
  const mine = G.crowns[G.mySide], theirs = G.crowns[other];
  finishBattle(mine > theirs ? "win" : mine < theirs ? "loss" : "draw", `Endstand: ${mine} : ${theirs} Kronen`);
}

export function finishFromNet(msg) {
  if (G.battleEnded) return;
  const mine = msg.ec, theirs = msg.mc; // Gast spielt die 'enemy'-Seite
  G.crowns.player = msg.mc; G.crowns.enemy = msg.ec;
  finishBattle(mine > theirs ? "win" : mine < theirs ? "loss" : "draw", `Endstand: ${mine} : ${theirs} Kronen`);
}

export function finishBattle(result, info) {
  if (G.battleEnded) return;
  G.battleEnded = true; G.battleRunning = false;
  stopMusic();
  const rewards = grantRewards(result);
  if (result === "win") sfx.victory();
  else if (result === "loss") sfx.defeat();
  G.hooks.onBattleEnd(result, info, rewards);
}

export function grantRewards(result) {
  const goldMap = { win: 60, draw: 25, loss: 15 };
  const cardMap = { win: [3, 4], draw: [2, 2], loss: [1, 2] };
  const gold = goldMap[result];
  const [nCards, nCopies] = cardMap[result];
  const picked = shuffle([...ALL_CARDS]).slice(0, nCards);
  const cards = picked.map(id => { save.cards[id].copies += nCopies; return { id, n: nCopies, name: CARDS[id].name, icon: CARDS[id].icon }; });
  save.gold += gold;
  persist();
  return { gold, cards };
}

export function stopBattle() {
  G.battleActive = false; G.battleRunning = false; G.battleEnded = true;
  stopMusic();
}
