// Kartendatenbank: 16 eigene Einheiten & Zauber
// model: Schlüssel für die 3D-Charakterfabrik, projKind: Projektil-Optik
// rarity: haeufig | selten | episch | legendaer
export const RARITIES = {
  haeufig:   { name: "Häufig",    color: "#9fb2bd", weight: 100 },
  selten:    { name: "Selten",    color: "#ff9d3c", weight: 40 },
  episch:    { name: "Episch",    color: "#c05cff", weight: 12 },
  legendaer: { name: "Legendär",  color: "#ffd54a", weight: 3 },
};

export const CARDS = {
  ritter:      { name:"Ritter",        icon:"🗡️", rarity:"haeufig",   cost:3, type:"troop", count:1, hp:660,  dmg:79,  rate:1.1, range:24,  speed:60,  flying:false, hitsAir:false, radius:15, model:"knight" },
  schuetze:    { name:"Schützin",      icon:"🏹", rarity:"haeufig",   cost:3, type:"troop", count:2, hp:125,  dmg:42,  rate:1.0, range:150, speed:60,  flying:false, hitsAir:true,  radius:11, model:"archer", projKind:"arrow" },
  koloss:      { name:"Koloss",        icon:"🗿", rarity:"episch",    cost:5, type:"troop", count:1, hp:2100, dmg:120, rate:1.5, range:26,  speed:38,  flying:false, hitsAir:false, radius:21, buildingsOnly:true, model:"colossus" },
  kobolde:     { name:"Kobold-Bande",  icon:"👺", rarity:"haeufig",   cost:2, type:"troop", count:3, hp:80,   dmg:50,  rate:0.9, range:20,  speed:95,  flying:false, hitsAir:false, radius:9,  model:"goblin" },
  drache:      { name:"Drache",        icon:"🐉", rarity:"legendaer", cost:4, type:"troop", count:1, hp:500,  dmg:65,  rate:1.2, range:110, speed:68,  flying:true,  hitsAir:true,  radius:15, splash:28, model:"dragon", projKind:"fire" },
  reiter:      { name:"Lanzenreiter",  icon:"🐎", rarity:"selten",    cost:4, type:"troop", count:1, hp:800,  dmg:105, rate:1.4, range:24,  speed:105, flying:false, hitsAir:false, radius:16, buildingsOnly:true, model:"horseman" },
  magier:      { name:"Magier",        icon:"🧙", rarity:"episch",    cost:5, type:"troop", count:1, hp:340,  dmg:90,  rate:1.4, range:140, speed:60,  flying:false, hitsAir:true,  radius:13, splash:34, model:"wizard", projKind:"magic" },
  berserker:   { name:"Berserkerin",   icon:"🪓", rarity:"selten",    cost:4, type:"troop", count:1, hp:900,  dmg:95,  rate:1.2, range:24,  speed:75,  flying:false, hitsAir:false, radius:15, splash:30, model:"berserker" },
  golem:       { name:"Steingolem",    icon:"🪨", rarity:"legendaer", cost:7, type:"troop", count:1, hp:3500, dmg:150, rate:1.7, range:28,  speed:32,  flying:false, hitsAir:false, radius:24, buildingsOnly:true, model:"golem" },
  frost:       { name:"Frostmagierin", icon:"❄️", rarity:"selten",    cost:3, type:"troop", count:1, hp:280,  dmg:45,  rate:1.3, range:130, speed:60,  flying:false, hitsAir:true,  radius:12, splash:26, slowOnHit:true, model:"frostwitch", projKind:"frost" },
  fledermaeuse:{ name:"Fledermäuse",   icon:"🦇", rarity:"haeufig",   cost:3, type:"troop", count:3, hp:90,   dmg:45,  rate:0.9, range:20,  speed:110, flying:true,  hitsAir:true,  radius:9,  model:"bat" },
  bomber:      { name:"Bombenwerfer",  icon:"💣", rarity:"haeufig",   cost:3, type:"troop", count:1, hp:260,  dmg:85,  rate:1.5, range:120, speed:60,  flying:false, hitsAir:false, radius:12, splash:36, model:"bomber", projKind:"bomb" },
  jaegerin:    { name:"Jägerin",       icon:"🎯", rarity:"selten",    cost:3, type:"troop", count:1, hp:150,  dmg:60,  rate:1.3, range:190, speed:55,  flying:false, hitsAir:true,  radius:11, model:"huntress", projKind:"arrow" },
  feuerball:   { name:"Feuerball",     icon:"🔥", rarity:"selten",    cost:4, type:"spell", dmg:290, spellRadius:65 },
  blitz:       { name:"Blitzschlag",   icon:"⚡", rarity:"episch",    cost:6, type:"spell", dmg:420, spellRadius:50 },
  pfeilregen:  { name:"Pfeilregen",    icon:"🎇", rarity:"haeufig",   cost:3, type:"spell", dmg:115, spellRadius:90 },
};

export const ALL_CARDS = Object.keys(CARDS);
export const DEFAULT_DECK = ["ritter", "schuetze", "kobolde", "drache", "reiter", "magier", "feuerball", "berserker"];
