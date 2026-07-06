// Meta-Progression: Kronen-Pass, Truhen, Emotes, Juwelen, Evolutionen
import { save, persist } from "./saveSystem.js";
import { ALL_CARDS, CARDS } from "./cards.js";
import { MAX_LEVEL } from "./constants.js";
import { grantSkin } from "./skins.js";
import { shuffle } from "./helper.js";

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

// ---------- Truhen ----------
export const CHEST_INFO = {
  wood:  { name: "Holztruhe",  icon: "🪵", buyCost: 0 },
  gold:  { name: "Goldtruhe",  icon: "🧰", buyCost: 30 },
  magic: { name: "Magietruhe", icon: "✨", buyCost: 0 },
};
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function rollChest(type) {
  const out = { gold: 0, gems: 0, cards: [] };
  const pickCards = (n, copies) => shuffle([...ALL_CARDS]).slice(0, n).forEach(id => out.cards.push({ id, n: copies }));
  if (type === "wood") {
    out.gold = rnd(20, 50);
    pickCards(1, 3);
    if (Math.random() < 0.2) out.gems = rnd(2, 5);
  } else if (type === "gold") {
    out.gold = rnd(60, 120);
    pickCards(2, 4);
    out.gems = rnd(5, 10);
  } else {
    out.gold = rnd(150, 250);
    pickCards(3, 5);
    out.gems = rnd(15, 25);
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
