// Zustandsautomat der Einheiten (wird auch im Netzwerk-Snapshot als Index übertragen)
export const STATES = ["spawn", "idle", "search", "move", "attack", "hit", "death", "special"];
export const S = { SPAWN: "spawn", IDLE: "idle", SEARCH: "search", MOVE: "move", ATTACK: "attack", HIT: "hit", DEATH: "death", SPECIAL: "special" };
export const stateIndex = s => Math.max(0, STATES.indexOf(s));
export const stateFromIndex = i => STATES[i] || "idle";
