// Meta-Progression: Kronen-Pass, Truhen, Emotes, Juwelen, Evolutionen
import { save, persist } from "./saveSystem.js";
import { ALL_CARDS, CARDS, RARITIES } from "./cards.js";
import { MAX_LEVEL } from "./constants.js";
import { grantSkin } from "./skins.js";
import { shuffle } from "./helper.js";

// Gewichteter Kartenzug nach Seltenheit (Häufig 100 / Selten 40 / Episch 12 / Legendär 3)
export function weightedCards(n, pool) {
  const src = (pool || ALL_CARDS).slice();
  const out = [];
  while (out.length < n && src.length) {
    const total = src.reduce((a, id) => a + RARITIES[CARDS[id].rarity].weight, 0);
    let r = Math.random() * total;
    let picked = src[0];
    for (const id of src) {
      r -= RARITIES[CARDS[id].rarity].weight;
      if (r <= 0) { picked = id; break; }
    }
    out.push(picked);
    src.splice(src.indexOf(picked), 1);
  }
  return out;
}

// ---------- Kronen-Pass ----------
export const PASS_XP_PER_TIER = 40;
export const PASS_TIERS = [
  { type: "gold",  v: 100,               label: "100 🪙" },
  { type: "gems",  v: 10,                label: "10 💎" },
  { type: "chest", v: "wood",            label: "Holztruhe 🪵" },
  { type: "emote", v: "drachenfeuer",    label: "Emote 🐉🔥" },
  { type: "gold",  v: 150,               label: "150 🪙" },
  { type: "skin",  v: "ritter-gold",     label: "Skin Goldritter 🗡️✨" },
  { type: "gems",  v: 15,                label: "15 💎" },
  { type: "cards", v: 10,                label: "10 Kartenkopien 🃏" },
  { type: "chest", v: "gold",            label: "Goldtruhe 🧰" },
  { type: "emote", v: "zauber",          label: "Emote 🧙✨" },
  { type: "gold",  v: 200,               label: "200 🪙" },
  { type: "skin",  v: "drache-frost",    label: "Skin Frostdrache 🐉❄️" },
  { type: "gems",  v: 20,                label: "20 💎" },
  { type: "chest", v: "gold",            label: "Goldtruhe 🧰" },
  { type: "emote", v: "golemflex",       label: "Emote 🪨💪" },
  { type: "gold",  v: 300,               label: "300 🪙" },
  { type: "skin",  v: "magier-sterne",   label: "Skin Sternenmagier 🧙🌟" },
  { type: "gems",  v: 25,                label: "25 💎" },
  { type: "chest", v: "magic",           label: "Magietruhe ✨" },
  { type: "final", v: 50,                label: "50 💎 + Emote 👑🔥" },
];

export const passTierReached = () => Math.min(PASS_TIERS.length, Math.floor(save.passXp / PASS_XP_PER_TIER));

export function addPassXp(xp) {
  const before = passTierReached();
  save.passXp += xp;
  persist();
  return passTierReached() - before; // Anzahl neu erreichter Stufen
}

export function claimTier(index) {
  if (index >= passTierReached() || save.passClaimed.includes(index)) return null;
  const t = PASS_TIERS[index];
  save.passClaimed.push(index);
  const out = { label: t.label };
  if (t.type === "gold") save.gold += t.v;
  else if (t.type === "gems") save.gems += t.v;
  else if (t.type === "chest") save.chests.push(t.v);
  else if (t.type === "emote") grantEmote(t.v);
  else if (t.type === "skin") grantSkin(t.v);
  else if (t.type === "cards") {
    const id = ALL_CARDS[Math.floor(Math.random() * ALL_CARDS.length)];
    save.cards[id].copies += t.v;
    out.label = `${t.v}× ${CARDS[id].icon} ${CARDS[id].name}`;
  } else if (t.type === "final") { save.gems += t.v; grantEmote("krone"); }
  persist();
  return out;
}

// ---------- Emotes ----------
export const EMOTES = [
  { id: "thumbs",       e: "👍",   name: "Daumen hoch",   base: true },
  { id: "lol",          e: "😂",   name: "Lachen",        base: true },
  { id: "cry",          e: "😭",   name: "Weinen",        base: true },
  { id: "angry",        e: "😡",   name: "Wut",           base: true },
  { id: "drachenfeuer", e: "🐉🔥", name: "Drachenfeuer",  cost: 10 },
  { id: "ritterflex",   e: "🗡️😤", name: "Ritter-Stolz",  cost: 10 },
  { id: "zauber",       e: "🧙✨", name: "Magie-Funken",  cost: 10 },
  { id: "golemflex",    e: "🪨💪", name: "Golem-Kraft",   cost: 10 },
  { id: "koboldlache",  e: "👺🤣", name: "Kobold-Lache",  cost: 10 },
  { id: "volltreffer",  e: "🏹🎯", name: "Volltreffer",   cost: 10 },
  { id: "frostgrins",   e: "❄️😏", name: "Frost-Grinsen", cost: 10 },
  { id: "galopp",       e: "🐎💨", name: "Galopp",        cost: 10 },
  { id: "krone",        e: "👑🔥", name: "Flammenkrone",  passOnly: true },
];
export const emoteById = id => EMOTES.find(x => x.id === id) || null;
export const ownsEmote = id => save.emotesOwned.includes(id);
export function grantEmote(id) { if (!ownsEmote(id)) { save.emotesOwned.push(id); persist(); } }
export function buyEmote(id) {
  const em = emoteById(id);
  if (!em || em.base || em.passOnly || ownsEmote(id) || save.gems < em.cost) return false;
  save.gems -= em.cost;
  save.emotesOwned.push(id);
  persist();
  return true;
}

// ---------- Truhen (mit Seltenheits-Stufen) ----------
export const CHEST_INFO = {
  wood:   { name: "Holztruhe",       icon: "🪵", buyCost: 0,  rarity: "haeufig" },
  gold:   { name: "Goldtruhe",       icon: "🧰", buyCost: 30, rarity: "selten" },
  magic:  { name: "Magietruhe",      icon: "✨", buyCost: 0,  rarity: "episch" },
  legend: { name: "Legendäre Truhe", icon: "🌟", buyCost: 0,  rarity: "legendaer" },
};
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Nach JEDEM Sieg: garantierte Truhe – bessere Chancen in höheren Arenen
// Arena 1:  3% Legendär / 12% Magie / 28% Gold / 57% Holz
// Arena 10: 10% Legendär / 25% Magie / 35% Gold / 30% Holz
export function rollWinChest(arenaId = 1) {
  const t = (Math.min(10, Math.max(1, arenaId)) - 1) / 9;
  const pLegend = 0.03 + t * 0.07;
  const pMagic = 0.12 + t * 0.13;
  const pGold = 0.28 + t * 0.07;
  const r = Math.random();
  if (r < pLegend) return "legend";
  if (r < pLegend + pMagic) return "magic";
  if (r < pLegend + pMagic + pGold) return "gold";
  return "wood";
}

// ---------- Trophäen & Arena-Aufstieg ----------
// Sieg +10, Niederlage -5 (nie unter 0), Unentschieden +2
export function changeTrophies(result) {
  const delta = result === "win" ? 10 : result === "loss" ? -5 : 2;
  save.trophies = Math.max(0, save.trophies + delta);
  save.peakTrophies = Math.max(save.peakTrophies, save.trophies);
  persist();
  return delta;
}

// ---------- Tägliche Quests ----------
export const QUEST_DEFS = [
  { id: "win2",    name: "Gewinne 2 Kämpfe",   type: "win",    target: 2, gold: 60, xp: 20 },
  { id: "play4",   name: "Spiele 4 Kämpfe",    type: "play",   target: 4, gold: 40, xp: 20 },
  { id: "crowns5", name: "Sammle 5 Kronen",    type: "crowns", target: 5, gold: 80, xp: 20 },
  { id: "chest1",  name: "Öffne 1 Truhe",      type: "chest",  target: 1, gold: 50, xp: 20 },
];

export function refreshQuests() {
  const today = new Date().toISOString().slice(0, 10);
  if (save.questDate !== today || save.quests.length !== QUEST_DEFS.length) {
    save.questDate = today;
    save.quests = QUEST_DEFS.map(q => ({ id: q.id, p: 0, claimed: false }));
    persist();
  }
}

export function questEvent(type, n = 1) {
  refreshQuests();
  let changed = false;
  for (const q of save.quests) {
    const def = QUEST_DEFS.find(d => d.id === q.id);
    if (def && def.type === type && !q.claimed && q.p < def.target) {
      q.p = Math.min(def.target, q.p + n);
      changed = true;
    }
  }
  if (changed) persist();
}

export function claimQuest(id) {
  refreshQuests();
  const q = save.quests.find(x => x.id === id);
  const def = QUEST_DEFS.find(d => d.id === id);
  if (!q || !def || q.claimed || q.p < def.target) return false;
  q.claimed = true;
  save.gold += def.gold;
  addPassXp(def.xp);
  persist();
  return true;
}

export function rollChest(type) {
  const out = { gold: 0, gems: 0, cards: [] };
  const pickCards = (n, copies, pool) => weightedCards(n, pool).forEach(id => out.cards.push({ id, n: copies }));
  if (type === "wood") {
    out.gold = rnd(20, 50);
    pickCards(1, 3);
    if (Math.random() < 0.2) out.gems = rnd(2, 5);
  } else if (type === "gold") {
    out.gold = rnd(60, 120);
    pickCards(2, 4);
    out.gems = rnd(5, 10);
  } else if (type === "magic") {
    out.gold = rnd(150, 250);
    pickCards(3, 5);
    out.gems = rnd(15, 25);
  } else {
    // Legendäre Truhe: garantiert epische/legendäre Karten
    out.gold = rnd(300, 500);
    out.gems = rnd(30, 50);
    const topPool = ALL_CARDS.filter(id => CARDS[id].rarity === "episch" || CARDS[id].rarity === "legendaer");
    shuffle(topPool).slice(0, 3).forEach(id => out.cards.push({ id, n: 8 }));
  }
  return out;
}

export function openChest(index) {
  const type = save.chests[index];
  if (!type) return null;
  save.chests.splice(index, 1);
  const c = rollChest(type);
  save.gold += c.gold;
  save.gems += c.gems;
  c.cards.forEach(k => save.cards[k.id].copies += k.n);
  persist();
  questEvent("chest");
  return { type, ...c };
}

export function buyChest(type) {
  const info = CHEST_INFO[type];
  if (!info || !info.buyCost || save.gems < info.buyCost) return false;
  save.gems -= info.buyCost;
  save.chests.push(type);
  persist();
  return true;
}

// ---------- Evolutionen ----------
export const EVO_GOLD = 2000, EVO_GEMS = 50;
export function canEvolve(id) {
  return save.cards[id].level >= MAX_LEVEL && !save.cards[id].evo &&
         save.gold >= EVO_GOLD && save.gems >= EVO_GEMS;
}
export function evolve(id) {
  if (!canEvolve(id)) return false;
  save.gold -= EVO_GOLD;
  save.gems -= EVO_GEMS;
  save.cards[id].evo = true;
  persist();
  return true;
}
