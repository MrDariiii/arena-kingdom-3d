// Spielfeld-Konstanten (Simulationskoordinaten) und Welt-Skalierung
export const W = 540;
export const H = 760;
export const RIVER_Y = H / 2;
export const RIVER_HALF = 22;
export const BRIDGES = [135, 405];
export const BRIDGE_HALF = 34;
export const MATCH_TIME = 180;
export const OVERTIME = 60;
export const ELIXIR_RATE = 1 / 2.8;
export const AGGRO = 190;

// Welt-Skalierung: Arena ist in Weltkoordinaten ~40 x 56 Einheiten groß
export const WS = 40 / W;
export const simToWorldX = x => (x - W / 2) * WS;
export const simToWorldZ = y => (y - H / 2) * WS;
export const worldToSimX = wx => wx / WS + W / 2;
export const worldToSimY = wz => wz / WS + H / 2;

export const TOWER_DEFS = [
  { side: "enemy",  kind: "guard", x: BRIDGES[0], y: 130 },
  { side: "enemy",  kind: "guard", x: BRIDGES[1], y: 130 },
  { side: "enemy",  kind: "king",  x: W / 2,      y: 58 },
  { side: "player", kind: "guard", x: BRIDGES[0], y: H - 130 },
  { side: "player", kind: "guard", x: BRIDGES[1], y: H - 130 },
  { side: "player", kind: "king",  x: W / 2,      y: H - 58 },
];

// Upgrade-Tabellen: Index = aktuelles Level -> nächstes Level (Level 1-7)
export const UP_COPIES = [0, 10, 20, 35, 50, 80, 120];
export const UP_GOLD = [0, 100, 250, 600, 1500, 3000, 6000];
export const MAX_LEVEL = 7;
export const levelMult = l => 1 + 0.10 * (l - 1);

// Projektil-Arten (Index wird im Netzwerk-Snapshot übertragen)
export const PROJ_KINDS = ["bolt", "arrow", "fire", "magic", "frost", "bomb"];

// Team-Farben
export const COLOR_MINE = 0x4a8cff;
export const COLOR_THEIRS = 0xe05555;
