// Skin-Katalog: einzigartige Eigendesigns für die Charaktere
import { save, persist } from "./saveSystem.js";

export const SKINS = [
  { id: "ritter-gold",      card: "ritter",    name: "Königlicher Goldritter", icon: "🗡️✨", cost: 30, desc: "Goldene Rüstung mit rotem Helmbusch" },
  { id: "drache-frost",     card: "drache",    name: "Frostdrache",            icon: "🐉❄️", cost: 30, desc: "Eisblauer Drache mit Frost-Atem" },
  { id: "magier-sterne",    card: "magier",    name: "Sternenmagier",          icon: "🧙🌟", cost: 30, desc: "Nachtblaue Robe, goldene Magie" },
  { id: "reiter-schatten",  card: "reiter",    name: "Schattenreiter",         icon: "🐎🌑", cost: 30, desc: "Schwarzes Pferd, violette Rüstung" },
  { id: "golem-lava",       card: "golem",     name: "Lavagolem",              icon: "🪨🔥", cost: 40, desc: "Dunkler Fels mit Glut-Adern" },
  { id: "berserker-sturm",  card: "berserker", name: "Sturm-Berserkerin",      icon: "🪓⚡", cost: 30, desc: "Stahlblau mit weißblondem Haar" },
  { id: "kobolde-wald",     card: "kobolde",   name: "Waldkobolde",            icon: "👺🍃", cost: 20, desc: "Dunkelgrüne Wald-Tarnung" },
  { id: "schuetze-purpur",  card: "schuetze",  name: "Purpurschützin",         icon: "🏹💜", cost: 20, desc: "Violette Kapuze und Kleidung" },
];

export const skinById = id => SKINS.find(s => s.id === id) || null;
export const ownsSkin = id => save.skinsOwned.includes(id);

export function grantSkin(id) {
  if (!ownsSkin(id)) { save.skinsOwned.push(id); persist(); }
}

export function buySkin(id) {
  const s = skinById(id);
  if (!s || ownsSkin(id) || save.gems < s.cost) return false;
  save.gems -= s.cost;
  save.skinsOwned.push(id);
  persist();
  return true;
}

export function equipSkin(cardId, skinId) {
  if (skinId && !ownsSkin(skinId)) return false;
  if (skinId) save.skinSel[cardId] = skinId;
  else delete save.skinSel[cardId];
  persist();
  return true;
}

export const equippedSkin = cardId => save.skinSel[cardId] || null;
