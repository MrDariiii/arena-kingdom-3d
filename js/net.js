// Online-Duell per WebRTC (Peer-to-Peer, ohne Server) + Snapshot-Protokoll
import { PROJ_KINDS } from "./constants.js";
import { CARDS } from "./cards.js";
import { save } from "./saveSystem.js";
import { G, startBattle, finishFromNet, finishBattle } from "./gameState.js";
import { playCard, cycleHand } from "./units.js";
import { validZone } from "./combat.js";
import { stateIndex } from "./unitStates.js";
import { sfx } from "./audio.js";

export const NET = { pc: null, dc: null, role: null, open: false };
const RTC_CONF = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
export const encodeSDP = o => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
export const decodeSDP = s => JSON.parse(decodeURIComponent(escape(atob(s.trim()))));

// UI-Callbacks (von menus.js gesetzt)
export const netUi = { status: () => {}, onEmote: () => {} };

function iceDone(pc) {
  return new Promise(res => {
    if (pc.iceGatheringState === "complete") return res();
    const t = setTimeout(res, 4000);
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") { clearTimeout(t); res(); }
    });
  });
}

export function netSend(obj) {
  if (NET.dc && NET.dc.readyState === "open") {
    try { NET.dc.send(JSON.stringify(obj)); } catch (e) {}
  }
}

export function closeNet() {
  try { if (NET.dc) NET.dc.close(); } catch (e) {}
  try { if (NET.pc) NET.pc.close(); } catch (e) {}
  NET.pc = NET.dc = NET.role = null; NET.open = false; G.peerInfo = null;
}

function wireChannel() {
  NET.dc.onopen = () => {
    NET.open = true;
    netUi.status("✅ Verbunden!");
    const levels = {}, evos = {}, skins = {};
    save.deck.forEach(id => {
      levels[id] = save.cards[id].level;
      if (save.cards[id].evo) evos[id] = 1;
      if (save.skinSel[id]) skins[id] = save.skinSel[id];
    });
    netSend({ t: "hello", deck: save.deck, levels, evos, skins, name: save.name });
  };
  NET.dc.onmessage = e => { try { handleNet(JSON.parse(e.data)); } catch (err) {} };
  NET.dc.onclose = () => handleDisconnect();
  NET.dc.onerror = () => handleDisconnect();
}

function handleDisconnect() {
  if (!NET.open) return;
  NET.open = false;
  if (G.battleActive && (G.mode === "host" || G.mode === "guest") && !G.battleEnded) {
    G.hooks.showToast("Gegner hat verlassen!");
    finishBattle("win", "Der Gegner hat die Verbindung getrennt.");
  } else {
    netUi.status("❌ Verbindung getrennt.");
  }
}

export async function createHostOffer() {
  closeNet();
  NET.role = "host";
  NET.pc = new RTCPeerConnection(RTC_CONF);
  NET.dc = NET.pc.createDataChannel("game");
  wireChannel();
  await NET.pc.setLocalDescription(await NET.pc.createOffer());
  await iceDone(NET.pc);
  return encodeSDP(NET.pc.localDescription);
}
export async function acceptAnswer(code) {
  if (!NET.pc || NET.role !== "host") throw new Error("Kein Einladungscode erstellt");
  await NET.pc.setRemoteDescription(decodeSDP(code));
}
export async function joinWithOffer(code) {
  closeNet();
  NET.role = "guest";
  NET.pc = new RTCPeerConnection(RTC_CONF);
  NET.pc.ondatachannel = e => { NET.dc = e.channel; wireChannel(); };
  await NET.pc.setRemoteDescription(decodeSDP(code));
  await NET.pc.setLocalDescription(await NET.pc.createAnswer());
  await iceDone(NET.pc);
  return encodeSDP(NET.pc.localDescription);
}

export function handleNet(msg) {
  switch (msg.t) {
    case "hello":
      G.peerInfo = {
        deck: msg.deck, levels: msg.levels || {},
        evos: msg.evos || {}, skins: msg.skins || {},
        name: (msg.name || "Gegner").slice(0, 16),
      };
      if (NET.role === "host" && !G.battleActive) {
        netSend({ t: "start" });
        startBattle("host");
      }
      break;
    case "start":
      if (NET.role === "guest" && !G.battleActive) startBattle("guest");
      break;
    case "play": {
      if (G.mode !== "host" || !G.battleRunning) { netSend({ t: "no", c: msg.c }); break; }
      const c = CARDS[msg.c];
      const x = +msg.x, y = +msg.y;
      const ok = !!c && isFinite(x) && isFinite(y) && validZone("enemy", c, x, y) && playCard("enemy", msg.c, x, y);
      netSend({ t: ok ? "ok" : "no", c: msg.c });
      break;
    }
    case "ok":
      if (G.mode === "guest" && G.pendingPlay === msg.c) {
        cycleHand(msg.c);
        G.pendingPlay = null; G.selectedCard = null;
        G.hooks.onHandChanged && G.hooks.onHandChanged();
        sfx.place();
      }
      break;
    case "no":
      if (G.mode === "guest" && G.pendingPlay === msg.c) G.pendingPlay = null;
      break;
    case "snap": if (G.mode === "guest") G.lastSnap = msg; break;
    case "end": if (G.mode === "guest") finishFromNet(msg); break;
    case "emote": netUi.onEmote(msg.e); break;
    case "leave":
      if (G.battleActive && !G.battleEnded) {
        G.hooks.showToast("Gegner hat aufgegeben!");
        finishBattle("win", "Der Gegner hat aufgegeben.");
      }
      break;
  }
}

// Host -> Gast: kompletter Spielzustand (~15x pro Sekunde)
export function sendSnap() {
  netSend({
    t: "snap",
    time: Math.max(0, G.timeLeft), ot: G.inOvertime ? 1 : 0,
    mc: G.crowns.player, ec: G.crowns.enemy,
    e2: G.elixir.enemy,
    units: G.units.map(u => ({
      i: u.uid, c: u.cardId, s: u.side === "player" ? 0 : 1,
      x: Math.round(u.x), y: Math.round(u.y),
      h: Math.round(u.hp), m: u.maxHp,
      f: Math.round(u.face * 100), st: stateIndex(u.state),
      d: u.deploy > 0 ? 1 : 0, sl: u.slow > 0 ? 1 : 0,
      ev: u.evo ? 1 : 0, sk: u.skin || 0,
    })),
    tw: G.towers.map(t => ({ h: Math.round(t.hp), m: t.maxHp, a: t.active ? 1 : 0 })),
    pr: G.projectiles.map(p => [Math.round(p.x), Math.round(p.y), Math.max(0, PROJ_KINDS.indexOf(p.kind))]),
    ef: G.effects.filter(e => e.kind !== "text").map(e => ({ k: e.kind === "boom" ? 1 : 0, s: e.spell, x: e.x, y: e.y, r: e.r, t: e.t })),
  });
}
