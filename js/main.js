// Haupteinstieg: verbindet Simulation, Netzwerk, Renderer und UI
import { G, startBattle, tourBattleResult } from "./gameState.js";
import { loadSave, save } from "./saveSystem.js";
import { update } from "./combat.js";
import { buildViewState } from "./viewstate.js";
import { netSend, sendSnap, NET, handleNet } from "./net.js";
import { initScene, startBattleScene, syncScene, resizeScene, sceneReady, applyArenaTheme } from "./render/scene.js";
import { arenaForTrophies } from "./arenas.js";
import { init2D, draw2D, resize2D, has2D } from "./fallback2d.js";
import { renderHand, onArenaTap, showToast, updateBattleHud, showEndOverlay, wireEmotes } from "./ui.js";
import { wireMenus, showScreen } from "./menus.js";
import { CARDS } from "./cards.js";

let use3D = true;

function webglAvailable() {
  try {
    const cv = document.createElement("canvas");
    return !!(cv.getContext("webgl") || cv.getContext("experimental-webgl"));
  } catch (e) { return false; }
}

function initRenderer() {
  const arena = document.getElementById("arena");
  if (use3D) {
    try {
      initScene(arena, onArenaTap);
      return;
    } catch (e) {
      console.warn("3D-Renderer fehlgeschlagen, nutze 2D-Fallback:", e);
      use3D = false;
    }
  }
  init2D(arena, onArenaTap);
}

// ---- Hooks verdrahten (entkoppelt Module ohne Import-Zyklen) ----
G.hooks.netSend = netSend;
G.hooks.sendSnap = sendSnap;
G.hooks.showToast = showToast;
G.hooks.onHandChanged = renderHand;
G.hooks.onResize = () => { use3D ? resizeScene() : resize2D(document.getElementById("arena")); };
G.hooks.onBattleStart = () => {
  document.getElementById("endOverlay").classList.add("hidden");
  showScreen("battle");
  initRenderer();
  if (use3D && sceneReady()) {
    startBattleScene(buildViewState());
    applyArenaTheme(arenaForTrophies(save.trophies).theme);
  }
  renderHand();
};
G.hooks.onBattleEnd = (result, info, rewards) => {
  if (G.tourBattle && G.mode === "ai") tourBattleResult(result);
  showEndOverlay(result, info, rewards, G.mode === "ai");
};

// ---- Simulation über Web-Worker-Ticker (läuft auch im Hintergrund weiter) ----
let simInLoop = false;
try {
  const blob = new Blob(["setInterval(function(){postMessage(0)},50)"], { type: "text/javascript" });
  const ticker = new Worker(URL.createObjectURL(blob));
  ticker.onmessage = () => {
    if (!G.battleActive || !G.battleRunning || G.mode === "guest") { G.lastSim = performance.now(); return; }
    const now = performance.now();
    const dt = Math.min(0.1, (now - G.lastSim) / 1000);
    G.lastSim = now;
    if (dt > 0) update(dt);
  };
} catch (e) {
  simInLoop = true;
}

// ---- Render-Schleife ----
let lastFrame = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - lastFrame) / 1000) || 0.016;
  lastFrame = ts;
  if (!G.battleActive) return;
  if (simInLoop && G.battleRunning && G.mode !== "guest") update(dt);
  const vs = buildViewState();
  const showPlacement = G.battleRunning && !!G.selectedCard && CARDS[G.selectedCard] && CARDS[G.selectedCard].type === "troop";
  if (use3D && sceneReady()) {
    syncScene(vs, dt, {
      smooth: G.mode === "guest" ? 1 - Math.exp(-14 * dt) : 1,
      showPlacement,
    });
  } else if (has2D()) {
    draw2D(vs, showPlacement);
  }
  updateBattleHud(vs);
}

// ---- Start ----
loadSave();
const { initLang } = await import("./i18n.js");
initLang();
use3D = webglAvailable();
wireMenus();
// Karten-Porträts im Hintergrund erzeugen; UI auffrischen, sobald fertig
if (use3D) {
  import("./render/portraits.js").then(m => m.generatePortraits(() => {
    const active = document.querySelector(".screen.active");
    if (active) showScreen(active.id.replace("screen-", ""));
    if (G.battleActive) renderHand();
  })).catch(() => {});
}
wireEmotes();
showScreen("menu");
window.addEventListener("resize", () => G.hooks.onResize());
try { new ResizeObserver(() => G.hooks.onResize()).observe(document.getElementById("arena")); } catch (e) {}
requestAnimationFrame(frame);

// Debug-/Test-Zugang (wird von automatisierten Tests genutzt)
window.AK = { G, save, update, buildViewState, startBattle, NET, handleNet, CARDS, sceneReady, initRenderer, resizeScene };
import("./progression.js").then(m => { window.AK.prog = m; });
import("./skins.js").then(m => { window.AK.skins = m; });
import("./arenas.js").then(m => { window.AK.arenas = m; });
