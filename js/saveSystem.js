// Persistenter Spielstand (localStorage)
import { CARDS, ALL_CARDS, DEFAULT_DECK } from "./cards.js";
import { MAX_LEVEL } from "./constants.js";

const KEY = "arenaKingdom3DSave";
export let save = null;

export function loadSave() {
  try { save = JSON.parse(localStorage.getItem(KEY)); } catch (e) { save = null; }
  if (!save || typeof save !== "object") save = {};
  if (typeof save.gold !== "number") save.gold = 100;
  if (typeof save.name !== "string" || !save.name.trim()) save.name = "Spieler";
  if (!save.settings || typeof save.settings !== "object") save.settings = {};
  if (typeof save.settings.music !== "boolean") save.settings.music = true;
  if (typeof save.settings.sfx !== "boolean") save.settings.sfx = true;
  if (typeof save.settings.lang !== "string") save.settings.lang = "";
  if (!Array.isArray(save.deck) || save.deck.length !== 8 || save.deck.some(id => !CARDS[id])) save.deck = [...DEFAULT_DECK];
  if (!save.cards || typeof save.cards !== "object") save.cards = {};
  for (const id of ALL_CARDS) {
    if (!save.cards[id]) save.cards[id] = { level: 1, copies: 0 };
    save.cards[id].level = Math.max(1, Math.min(MAX_LEVEL, save.cards[id].level | 0 || 1));
    save.cards[id].copies = Math.max(0, save.cards[id].copies | 0);
    save.cards[id].evo = !!save.cards[id].evo;
  }
  // Migration: Meta-Progression (Kronen-Pass, Juwelen, Truhen, Skins, Emotes)
  if (typeof save.gems !== "number") save.gems = 20;
  if (typeof save.passXp !== "number") save.passXp = 0;
  if (!Array.isArray(save.passClaimed)) save.passClaimed = [];
  if (!Array.isArray(save.chests)) save.chests = [];
  if (!Array.isArray(save.skinsOwned)) save.skinsOwned = [];
  if (!save.skinSel || typeof save.skinSel !== "object") save.skinSel = {};
  if (!Array.isArray(save.emotesOwned)) save.emotesOwned = ["thumbs", "lol", "cry", "angry"];
  // Migration: Trophäen, Arenen, tägliche Quests
  if (typeof save.trophies !== "number") save.trophies = 0;
  if (typeof save.peakTrophies !== "number") save.peakTrophies = save.trophies;
  if (typeof save.questDate !== "string") save.questDate = "";
  if (!Array.isArray(save.quests)) save.quests = [];
  // Alten Spielstand von "Arena Clash 3D" übernehmen, falls vorhanden
  try {
    const old = JSON.parse(localStorage.getItem("arenaClash2Save"));
    if (old && !localStorage.getItem(KEY)) {
      if (typeof old.gold === "number") save.gold = old.gold;
      if (Array.isArray(old.deck) && old.deck.length === 8 && old.deck.every(id => CARDS[id])) save.deck = old.deck;
      if (old.cards) for (const id of ALL_CARDS) if (old.cards[id]) save.cards[id] = { level: old.cards[id].level || 1, copies: old.cards[id].copies || 0 };
    }
  } catch (e) {}
  persist();
  return save;
}

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
}

export function avgLevel(deckIds, levels) {
  const arr = deckIds.map(id => (levels ? (levels[id] || 1) : save.cards[id].level));
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}
