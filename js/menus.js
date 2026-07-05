// Menü-Screens: Hauptmenü, Deck-Editor, Online-Verbindung, Einstellungen
import { UP_COPIES, UP_GOLD, MAX_LEVEL } from "./constants.js";
import { CARDS, ALL_CARDS } from "./cards.js";
import { save, persist, avgLevel } from "./saveSystem.js";
import { G, startBattle, stopBattle, finishBattle } from "./gameState.js";
import { createHostOffer, acceptAnswer, joinWithOffer, closeNet, netUi, netSend } from "./net.js";
import { sfx, applySettings } from "./audio.js";
import { showEmote, showToast, hideEndOverlay } from "./ui.js";

const $ = id => document.getElementById(id);

export function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "screen-" + id));
  if (id === "menu") {
    $("menuGold").textContent = save.gold;
    $("nameInput").value = save.name;
    updateSoundButtons();
  }
  if (id === "deck") renderDeckScreen();
  if (id === "battle") setTimeout(() => G.hooks.onResize && G.hooks.onResize(), 0);
}

function updateSoundButtons() {
  $("btnMusic").textContent = save.settings.music ? "🎵 Musik: AN" : "🎵 Musik: AUS";
  $("btnSfx").textContent = save.settings.sfx ? "🔊 Sound: AN" : "🔊 Sound: AUS";
}

// ---------- Deck-Editor ----------
let deckSelection = null;
export function renderDeckScreen() {
  $("deckGold").textContent = save.gold;
  const slots = $("deckSlots");
  slots.innerHTML = "";
  save.deck.forEach((id, idx) => {
    const c = CARDS[id], st = save.cards[id];
    const d = document.createElement("div");
    d.className = "ctile";
    d.innerHTML = `<div class="cost">${c.cost}</div><div class="emoji">${c.icon}</div><div class="name">${c.name}</div><div class="lvl">Lvl ${st.level}</div>`;
    d.addEventListener("click", () => {
      if (deckSelection && !save.deck.includes(deckSelection)) {
        save.deck[idx] = deckSelection;
        deckSelection = null;
        persist(); renderDeckScreen(); sfx.ui();
      }
    });
    slots.appendChild(d);
  });
  const avg = (save.deck.reduce((a, id) => a + CARDS[id].cost, 0) / 8).toFixed(1);
  $("avgElixir").textContent = `Ø Elixierkosten: ${avg}  ·  Ø Level: ${avgLevel(save.deck).toFixed(1)}`;

  const coll = $("collection");
  coll.innerHTML = "";
  ALL_CARDS.forEach(id => {
    const c = CARDS[id], st = save.cards[id];
    const inDeck = save.deck.includes(id);
    const d = document.createElement("div");
    d.className = "ctile" + (deckSelection === id ? " selected" : "") + (inDeck ? " inDeck" : "");
    const canUp = st.level < MAX_LEVEL;
    const need = canUp ? UP_COPIES[st.level] : 0, cost = canUp ? UP_GOLD[st.level] : 0;
    const affordable = canUp && st.copies >= need && save.gold >= cost;
    d.innerHTML =
      `<div class="cost">${c.cost}</div><div class="emoji">${c.icon}</div><div class="name">${c.name}</div>` +
      `<div class="lvl">Lvl ${st.level}${canUp ? ` · ${st.copies}/${need}` : " · MAX"}</div>` +
      (canUp ? `<button class="upBtn" ${affordable ? "" : "disabled"}>⬆ ${cost} 🪙</button>` : "");
    d.addEventListener("click", () => {
      if (inDeck) { showDeckHint("Ist schon im Deck"); return; }
      deckSelection = deckSelection === id ? null : id;
      renderDeckScreen();
    });
    const up = d.querySelector(".upBtn");
    if (up) up.addEventListener("click", e => {
      e.stopPropagation();
      if (!affordable) return;
      st.copies -= need; save.gold -= cost; st.level++;
      persist(); renderDeckScreen(); sfx.victory();
    });
    coll.appendChild(d);
  });
}
let deckHintT = null;
function showDeckHint(msg) {
  const el = $("avgElixir");
  el.textContent = "⚠ " + msg;
  clearTimeout(deckHintT);
  deckHintT = setTimeout(renderDeckScreen, 1200);
}

// ---------- Verkabelung aller Menüs ----------
export function wireMenus() {
  document.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => { closeNet(); showScreen("menu"); }));
  $("btnDeck").addEventListener("click", () => showScreen("deck"));
  $("btnOnline").addEventListener("click", () => showScreen("online"));
  $("btnBattleAI").addEventListener("click", () => startBattle("ai"));

  $("nameInput").addEventListener("change", () => {
    save.name = ($("nameInput").value.trim() || "Spieler").slice(0, 16);
    $("nameInput").value = save.name;
    persist();
  });
  $("btnMusic").addEventListener("click", () => { save.settings.music = !save.settings.music; persist(); applySettings(); updateSoundButtons(); });
  $("btnSfx").addEventListener("click", () => { save.settings.sfx = !save.settings.sfx; persist(); applySettings(); updateSoundButtons(); sfx.ui(); });

  // Online-Screen
  netUi.status = msg => { $("netStatus").textContent = msg; };
  netUi.onEmote = e => showEmote(e, false);

  $("btnCreate").addEventListener("click", async () => {
    try {
      netUi.status("Erstelle Code…");
      $("offerOut").value = await createHostOffer();
      netUi.status("Code an Freund schicken, dann seinen Antwortcode einfügen.");
    } catch (e) { netUi.status("Fehler: " + e.message); }
  });
  $("btnAccept").addEventListener("click", async () => {
    try {
      const code = $("answerIn").value;
      if (!code.trim()) { netUi.status("Bitte Antwortcode einfügen."); return; }
      await acceptAnswer(code);
      netUi.status("Verbinde… (kann ein paar Sekunden dauern)");
    } catch (e) { netUi.status("Ungültiger Antwortcode."); }
  });
  $("btnJoin").addEventListener("click", async () => {
    try {
      const code = $("offerIn").value;
      if (!code.trim()) { netUi.status("Bitte Einladungscode einfügen."); return; }
      netUi.status("Erstelle Antwortcode…");
      $("answerOut").value = await joinWithOffer(code);
      netUi.status("Antwortcode zurückschicken – der Kampf startet automatisch!");
    } catch (e) { netUi.status("Ungültiger Einladungscode."); }
  });
  const copyBtn = (btnId, srcId) => {
    $(btnId).addEventListener("click", async () => {
      const ta = $(srcId);
      ta.select();
      try { await navigator.clipboard.writeText(ta.value); netUi.status("📋 Kopiert!"); }
      catch (e) { try { document.execCommand("copy"); netUi.status("📋 Kopiert!"); } catch (e2) {} }
    });
  };
  copyBtn("btnCopyOffer", "offerOut");
  copyBtn("btnCopyAnswer", "answerOut");

  // Kampf verlassen / Spielende-Buttons
  $("btnLeave").addEventListener("click", () => {
    if (G.battleEnded) { leaveBattle(); return; }
    showToast("Aufgegeben!");
    if (G.mode === "host" || G.mode === "guest") netSend({ t: "leave" });
    finishBattle("loss", "Du hast aufgegeben.");
  });
  $("btnEndMenu").addEventListener("click", leaveBattle);
  $("btnAgain").addEventListener("click", () => { if (G.mode === "ai") { hideEndOverlay(); startBattle("ai"); } });
}

export function leaveBattle() {
  if (!G.battleActive) { showScreen("menu"); return; }
  if (!G.battleEnded && (G.mode === "host" || G.mode === "guest")) netSend({ t: "leave" });
  stopBattle();
  closeNet();
  hideEndOverlay();
  showScreen("menu");
}
