// Zentraler Spielzustand + Kampf-Lebenszyklus
// Entkopplung über G.hooks (werden von main.js / net.js gesetzt), um Import-Zyklen zu vermeiden.
import { MATCH_TIME, TOWER_DEFS, levelMult } from "./constants.js";
import { CARDS, ALL_CARDS } from "./cards.js";
import { save, persist, avgLevel } from "./saveSystem.js";
import { shuffle } from "./helper.js";
import { sfx, startMusic, stopMusic } from "./audio.js";
import { addPassXp, rollWinChest, weightedCards, changeTrophies, questEvent } from "./progression.js";
import { arenaForTrophies } from "./arenas.js";
import { t } from "./i18n.js";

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
  peerInfo: null,          // { deck, levels, name, skins, evos }
  tour: null,              // Turnier: { round, opponents[], done, result }
  tourBattle: false,       // aktueller Kampf gehört zum Turnier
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
  G.names.mine = save.name || t("name.you");
  G.names.theirs = mode === "ai" ? t("name.ai") : (G.peerInfo && G.peerInfo.name) || t("name.enemy");

  const myMult = levelMult(avgLevel(save.deck));
  let theirMult = myMult;
  if (mode === "host" && G.peerInfo) theirMult = levelMult(avgLevel(G.peerInfo.deck, G.peerInfo.levels));
  G.aiLevel = Math.round(avgLevel(save.deck));
  // Turnier: KI wird pro Runde stärker
  if (G.tourBattle && G.tour) {
    G.aiLevel = Math.min(5, G.aiLevel + G.tour.round + 1);
    theirMult = levelMult(G.aiLevel);
    G.names.theirs = G.tour.opponents[G.tour.round];
  }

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
  finishBattle(mine > theirs ? "win" : mine < theirs ? "loss" : "draw", `${t("end.score")}: ${mine} : ${theirs} ${t("end.crowns")}`);
}

export function finishFromNet(msg) {
  if (G.battleEnded) return;
  const mine = msg.ec, theirs = msg.mc; // Gast spielt die 'enemy'-Seite
  G.crowns.player = msg.mc; G.crowns.enemy = msg.ec;
  finishBattle(mine > theirs ? "win" : mine < theirs ? "loss" : "draw", `${t("end.score")}: ${mine} : ${theirs} ${t("end.crowns")}`);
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
  const arenaBefore = arenaForTrophies(save.trophies);

  // Gold skaliert mit der Arena (+10 % pro Arena-Stufe)
  const goldMap = { win: 60, draw: 25, loss: 15 };
  const cardMap = { win: [3, 4], draw: [2, 2], loss: [1, 2] };
  const gold = Math.round(goldMap[result] * (1 + 0.1 * (arenaBefore.id - 1)));
  const [nCards, nCopies] = cardMap[result];
  const picked = weightedCards(nCards);
  const cards = picked.map(id => { save.cards[id].copies += nCopies; return { id, n: nCopies, name: CARDS[id].name, icon: CARDS[id].icon }; });
  save.gold += gold;

  // Kronen-Pass-XP: Sieg 40 / Remis 20 / Niederlage 10, +10 je eigener Krone
  const myCrowns = G.crowns[G.mySide];
  const xp = ({ win: 40, draw: 20, loss: 10 })[result] + myCrowns * 10;
  const tiersUp = addPassXp(xp);

  // 3-Kronen-Sieg: Juwelen-Bonus
  let gems = 0;
  if (result === "win" && myCrowns >= 3) { gems = 5; save.gems += 5; }

  // Nach JEDEM Sieg: garantierte Truhe (bessere Chancen in höheren Arenen)
  let chest = null;
  if (result === "win") { chest = rollWinChest(arenaBefore.id); save.chests.push(chest); }

  // Trophäen & Arena-Aufstieg
  const trophyDelta = changeTrophies(result);
  const arenaAfter = arenaForTrophies(save.trophies);
  const arenaUp = arenaAfter.id > arenaBefore.id ? arenaAfter : null;

  // Tägliche Quests
  questEvent("play");
  if (result === "win") questEvent("win");
  if (myCrowns > 0) questEvent("crowns", myCrowns);

  persist();
  return { gold, cards, xp, tiersUp, gems, chest, trophyDelta, arenaUp };
}

// ---------- Turnier (Königspokal) ----------
const TOUR_NAMES = ["Ritter Rolf", "Lady Luna", "Golem-Gerd", "Drachen-Doro", "Blitz-Bodo", "Frost-Frieda", "König Konrad"];
export const TOUR_REWARDS = [
  { gold: 25, gems: 0 },                 // im Viertelfinale ausgeschieden
  { gold: 50, gems: 5 },                 // im Halbfinale ausgeschieden
  { gold: 100, gems: 10 },               // im Finale ausgeschieden
  { gold: 300, gems: 25, chest: "magic" } // Turniersieg
];

export function newTournament() {
  const opp = shuffle([...TOUR_NAMES]).slice(0, 3);
  G.tour = { round: 0, opponents: opp, done: false, result: null };
}

export function tourBattleResult(result) {
  if (!G.tour || G.tour.done) return;
  if (result === "win") {
    G.tour.round++;
    if (G.tour.round >= 3) {
      G.tour.done = true; G.tour.result = "champion";
      const r = TOUR_REWARDS[3];
      save.gold += r.gold; save.gems += r.gems;
      if (r.chest) save.chests.push(r.chest);
      persist();
    }
  } else {
    G.tour.done = true; G.tour.result = "out";
    const r = TOUR_REWARDS[G.tour.round];
    save.gold += r.gold; save.gems += r.gems;
    persist();
  }
}

export function stopBattle() {
  G.battleActive = false; G.battleRunning = false; G.battleEnded = true;
  stopMusic();
}
