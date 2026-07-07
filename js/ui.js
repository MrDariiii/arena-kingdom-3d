// Kampf-HUD: Kartenhand, Elixierbar, Timer, Kronen, Toasts, Emotes
import { RIVER_Y, RIVER_HALF, W, H } from "./constants.js";
import { CARDS } from "./cards.js";
import { save } from "./saveSystem.js";
import { G } from "./gameState.js";
import { playCard } from "./units.js";
import { validZone } from "./combat.js";
import { flipView } from "./viewstate.js";
import { netSend, NET } from "./net.js";
import { sfx } from "./audio.js";
import { EMOTES, CHEST_INFO } from "./progression.js";
import { RARITIES } from "./cards.js";
import { getPortrait } from "./render/portraits.js";
import { t } from "./i18n.js";

export function cardArtHtml(cardId, cls = "cardArt") {
  const art = getPortrait(cardId);
  return art ? `<img class="${cls}" src="${art}" draggable="false">` : `<div class="emoji">${CARDS[cardId].icon}</div>`;
}

const $ = id => document.getElementById(id);

export function renderHand() {
  const el = $("handRow");
  el.innerHTML = "";
  G.hand.forEach(id => {
    const c = CARDS[id], lvl = save.cards[id].level, evo = save.cards[id].evo;
    const div = document.createElement("div");
    div.className = "card rar-" + c.rarity + (G.selectedCard === id ? " selected" : "") + (evo ? " evo" : "");
    div.dataset.id = id;
    div.innerHTML = `<div class="cost">${c.cost}</div>${cardArtHtml(id)}<div class="name">${c.name}</div><div class="clvl">${evo ? "⭐ EVO" : "Lvl " + lvl}</div>`;
    div.addEventListener("pointerdown", e => {
      e.preventDefault();
      if (!G.battleRunning || G.pendingPlay) return;
      const myElixir = G.mode === "guest" ? G.guestElixirSmooth : G.elixir[G.mySide];
      if (myElixir < c.cost) return;
      G.selectedCard = G.selectedCard === id ? null : id;
      renderHand();
      sfx.select();
    });
    el.appendChild(div);
  });
  if (G.nextCard) {
    const c = CARDS[G.nextCard];
    const div = document.createElement("div");
    div.className = "card";
    div.id = "nextCard";
    div.innerHTML = `<div class="cost">${c.cost}</div>${cardArtHtml(G.nextCard)}<div class="name">${t("battle.next")}</div>`;
    el.appendChild(div);
  }
}

export function onArenaTap(viewX, viewY) {
  if (!G.battleRunning || !G.selectedCard || G.pendingPlay) return;
  if (!isFinite(viewX) || !isFinite(viewY)) return;
  const card = CARDS[G.selectedCard];
  if (viewX < 14 || viewX > W - 14 || viewY < 14 || viewY > H - 14) return;
  if (card.type === "troop" && viewY < RIVER_Y + RIVER_HALF) { showToast(t("toast.ownhalf")); return; }
  const simX = flipView() ? W - viewX : viewX;
  const simY = flipView() ? H - viewY : viewY;

  if (G.mode === "guest") {
    if (G.guestElixirSmooth < card.cost) return;
    G.pendingPlay = G.selectedCard;
    netSend({ t: "play", c: G.selectedCard, x: Math.round(simX), y: Math.round(simY) });
  } else {
    if (!validZone("player", card, simX, simY)) return;
    if (playCard("player", G.selectedCard, simX, simY)) {
      G.selectedCard = null;
      renderHand();
    }
  }
}

let toastT = null;
export function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.style.opacity = 0; }, 1400);
}

export function showEmote(e, mine) {
  const arena = $("arena");
  const d = document.createElement("div");
  d.className = "emoteFloat";
  d.textContent = e;
  d.style.top = mine ? "62%" : "12%";
  arena.appendChild(d);
  setTimeout(() => d.remove(), 2300);
  sfx.emote();
}

export function wireEmotes() {
  const btn = document.getElementById("btnEmote");
  const panel = document.getElementById("emotePanel");
  btn.addEventListener("click", () => {
    if (panel.classList.contains("hidden")) { renderEmotePanel(); panel.classList.remove("hidden"); }
    else panel.classList.add("hidden");
  });
}

function renderEmotePanel() {
  const panel = document.getElementById("emotePanel");
  panel.innerHTML = "";
  EMOTES.filter(em => save.emotesOwned.includes(em.id)).forEach(em => {
    const b = document.createElement("button");
    b.className = "emoteBtn";
    b.textContent = em.e;
    b.title = em.name;
    b.addEventListener("click", () => {
      panel.classList.add("hidden");
      if (!G.battleActive) return;
      showEmote(em.e, true);
      if (G.mode === "host" || G.mode === "guest") netSend({ t: "emote", e: em.e });
      else if (Math.random() < 0.4) setTimeout(() => showEmote(["👍", "😂", "😡", "🐉🔥"][Math.floor(Math.random() * 4)], false), 900);
    });
    panel.appendChild(b);
  });
  void NET;
}

export function updateBattleHud(vs) {
  const t = Math.max(0, Math.ceil(vs.time));
  const timerEl = $("hudTimer");
  timerEl.textContent = (vs.ot ? "+" : "") + Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  timerEl.style.color = (vs.time <= 30 || vs.ot) ? "#ff6b6b" : "#ffd54a";
  $("hudMyCrowns").textContent = vs.myCrowns;
  $("hudTheirCrowns").textContent = vs.theirCrowns;
  $("hudMyName").textContent = G.names.mine;
  $("hudTheirName").textContent = G.names.theirs;
  $("hud2x").style.display = vs.dbl && G.battleRunning ? "block" : "none";
  $("elixirNum").textContent = Math.floor(vs.myElixir);
  $("elixirFill").style.width = (vs.myElixir * 10) + "%";
  document.querySelectorAll("#handRow .card[data-id]").forEach(div => {
    const c = CARDS[div.dataset.id];
    div.classList.toggle("unaffordable", vs.myElixir < c.cost || !!G.pendingPlay);
  });
}

export function showEndOverlay(result, info, rewards, isAiMode) {
  $("endTitle").textContent = t("end." + result);
  $("endInfo").textContent = info || "";
  $("btnAgain").textContent = t("end.again");
  $("btnTour").textContent = t("end.totour");
  $("btnEndMenu").textContent = t("end.menu");
  let html = `${t("end.reward")}: +${rewards.gold} 🪙` +
    rewards.cards.map(c => `<br>+${c.n}× ${c.icon} ${c.name}`).join("");
  if (rewards.gems) html += `<br>+${rewards.gems} 💎 ${t("end.crownbonus")}`;
  if (rewards.xp) html += `<br>+${rewards.xp} ${t("end.passxp")}` + (rewards.tiersUp ? ` · 🎖️ ${rewards.tiersUp} ${t("end.tierup")}` : "");
  if (typeof rewards.trophyDelta === "number") {
    const d = rewards.trophyDelta;
    html += `<br>🏆 ${d >= 0 ? "+" : ""}${d} ${t("end.trophies")} (${save.trophies})`;
  }
  if (rewards.arenaUp) {
    html += `<br><span style="color:#ffd54a;font-weight:bold">${t("end.newarena")}: ${rewards.arenaUp.name}!</span>`;
  }
  if (rewards.chest) {
    const info2 = CHEST_INFO[rewards.chest];
    const rar = RARITIES[info2.rarity];
    html += `<br><span style="color:${rar.color};font-weight:bold">${info2.icon} ${t("chest." + rewards.chest)} ${t("end.found")} (${t("rar." + info2.rarity)})</span><br><span style="font-size:12px">${t("end.toshop")}</span>`;
  }
  $("endRewards").innerHTML = html;
  $("btnAgain").style.display = (isAiMode && !G.tourBattle) ? "inline-block" : "none";
  $("btnTour").style.display = G.tourBattle ? "inline-block" : "none";
  $("endOverlay").classList.remove("hidden");
}

export function hideEndOverlay() {
  $("endOverlay").classList.add("hidden");
}
