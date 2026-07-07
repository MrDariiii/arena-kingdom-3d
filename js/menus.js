// Menü-Screens: Hauptmenü, Deck-Editor, Online-Verbindung, Einstellungen
import { UP_COPIES, UP_GOLD, MAX_LEVEL } from "./constants.js";
import { CARDS, ALL_CARDS } from "./cards.js";
import { save, persist, avgLevel } from "./saveSystem.js";
import { G, startBattle, stopBattle, finishBattle, newTournament, TOUR_REWARDS } from "./gameState.js";
import { createHostOffer, acceptAnswer, joinWithOffer, closeNet, netUi, netSend } from "./net.js";
import { sfx, applySettings } from "./audio.js";
import { showEmote, showToast, hideEndOverlay } from "./ui.js";
import { PASS_TIERS, PASS_XP_PER_TIER, passTierReached, claimTier, EMOTES, buyEmote, ownsEmote, CHEST_INFO, openChest, buyChest, EVO_GOLD, EVO_GEMS, canEvolve, evolve } from "./progression.js";
import { SKINS, ownsSkin, buySkin, equipSkin, equippedSkin } from "./skins.js";
import { RARITIES } from "./cards.js";
import { cardArtHtml } from "./ui.js";
import { getPortrait } from "./render/portraits.js";
import { ARENAS, arenaForTrophies } from "./arenas.js";
import { QUEST_DEFS, refreshQuests, claimQuest } from "./progression.js";
import { t, setLang, lang, LANGS, applyStatic } from "./i18n.js";

const $ = id => document.getElementById(id);

export function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "screen-" + id));
  if (id === "menu") {
    $("menuGold").textContent = save.gold;
    $("menuGems").textContent = save.gems;
    $("menuTrophies").textContent = save.trophies;
    $("menuArenaName").textContent = arenaForTrophies(save.trophies).name;
    $("nameInput").value = save.name;
    const reached = passTierReached();
    const claimable = PASS_TIERS.filter((t, i) => i < reached && !save.passClaimed.includes(i)).length;
    $("passBadge").style.display = claimable ? "inline-block" : "none";
    $("passBadge").textContent = claimable;
    updateSoundButtons();
    fillHeroRow();
  }
  if (id === "deck") renderDeckScreen();
  if (id === "pass") renderPassScreen();
  if (id === "shop") renderShopScreen();
  if (id === "tour") renderTourScreen();
  if (id === "arenas") renderArenaScreen();
  if (id === "battle") setTimeout(() => G.hooks.onResize && G.hooks.onResize(), 0);
}

function updateSoundButtons() {
  $("btnMusic").textContent = `${t("menu.music")}: ${save.settings.music ? t("menu.on") : t("menu.off")}`;
  $("btnSfx").textContent = `${t("menu.sound")}: ${save.settings.sfx ? t("menu.on") : t("menu.off")}`;
  $("langSel").value = lang;
}

// Helden-Reihe im Hauptmenü (aus den gerenderten Porträts)
function fillHeroRow() {
  const row = $("heroRow");
  if (row.children.length) return;
  const lineup = ["berserker", "drache_flamme", "ritter", "golem", "magier_schatten"];
  lineup.forEach((id, i) => {
    const art = getPortrait(id);
    if (!art) return;
    const img = document.createElement("img");
    img.src = art;
    img.draggable = false;
    if (i === 2) img.className = "big";
    row.appendChild(img);
  });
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
    d.className = "ctile rar-" + c.rarity + (st.evo ? " evo" : "");
    d.innerHTML = `<div class="cost">${c.cost}</div>${cardArtHtml(id)}<div class="name">${c.name}</div><div class="lvl">${st.evo ? "⭐ EVO" : "Lvl " + st.level}</div>`;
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
    d.className = "ctile rar-" + c.rarity + (deckSelection === id ? " selected" : "") + (inDeck ? " inDeck" : "");
    const canUp = st.level < MAX_LEVEL;
    const need = canUp ? UP_COPIES[st.level] : 0, cost = canUp ? UP_GOLD[st.level] : 0;
    const affordable = canUp && st.copies >= need && save.gold >= cost;
    if (st.evo) d.classList.add("evo");
    const rar = RARITIES[c.rarity];
    d.innerHTML =
      `<div class="cost">${c.cost}</div>${cardArtHtml(id)}<div class="name">${c.name}</div>` +
      `<div class="rarLabel" style="color:${rar.color}">${rar.name}</div>` +
      `<div class="lvl">${st.evo ? "⭐ EVO" : "Lvl " + st.level}${canUp ? ` · ${st.copies}/${need}` : st.evo ? "" : " · MAX"}</div>` +
      (canUp ? `<button class="upBtn" ${affordable ? "" : "disabled"}>⬆ ${cost} 🪙</button>`
        : !st.evo ? `<button class="upBtn evoBtn" ${canEvolve(id) ? "" : "disabled"}>⭐ EVO ${EVO_GOLD}🪙+${EVO_GEMS}💎</button>` : "");
    d.addEventListener("click", () => {
      if (inDeck) { showDeckHint("Ist schon im Deck"); return; }
      deckSelection = deckSelection === id ? null : id;
      renderDeckScreen();
    });
    const up = d.querySelector(".upBtn");
    if (up) up.addEventListener("click", e => {
      e.stopPropagation();
      if (up.classList.contains("evoBtn")) {
        if (evolve(id)) { sfx.victory(); renderDeckScreen(); }
        return;
      }
      if (!affordable) return;
      st.copies -= need; save.gold -= cost; st.level++;
      persist(); renderDeckScreen(); sfx.victory();
    });
    coll.appendChild(d);
  });
}
// ---------- Arenen-Übersicht ----------
const hexCol = c => "#" + c.toString(16).padStart(6, "0");
function renderArenaScreen() {
  $("arenaTrophies").textContent = save.trophies;
  const current = arenaForTrophies(save.trophies);
  const body = $("arenaList");
  body.innerHTML = "";
  ARENAS.forEach(a => {
    const unlocked = save.trophies >= a.minTrophies;
    const row = document.createElement("div");
    row.className = "tierRow" + (a.id === current.id ? " open" : unlocked ? "" : " claimed");
    const sw = `<span class="swatch" style="background:${hexCol(a.theme.groundA)}"></span>` +
               `<span class="swatch" style="background:${hexCol(a.theme.water)}"></span>` +
               `<span class="swatch" style="background:${a.theme.sky[3]}"></span>`;
    const state = a.id === current.id ? t("arenas.active") : unlocked ? t("arenas.free") : `🔒 ${a.minTrophies} 🏆`;
    row.innerHTML = `<div class="tierNum">${a.id}</div><div class="tierLabel"><b>${a.name}</b> ${sw}</div><div class="tierState">${state}</div>`;
    body.appendChild(row);
  });
}

// ---------- Kronen-Pass ----------
function renderPassScreen() {
  renderQuests();
  $("passGems").textContent = save.gems;
  const reached = passTierReached();
  const pct = Math.min(100, (save.passXp / (PASS_TIERS.length * PASS_XP_PER_TIER)) * 100);
  $("passProgress").style.width = pct + "%";
  $("passXpText").textContent = `${save.passXp} XP · Stufe ${reached} / ${PASS_TIERS.length}`;
  const list = $("passTiers");
  list.innerHTML = "";
  PASS_TIERS.forEach((t, i) => {
    const claimed = save.passClaimed.includes(i);
    const unlocked = i < reached;
    const row = document.createElement("div");
    row.className = "tierRow" + (claimed ? " claimed" : unlocked ? " open" : "");
    row.innerHTML = `<div class="tierNum">${i + 1}</div><div class="tierLabel">${t.label}</div>` +
      (claimed ? `<div class="tierState">✅</div>`
        : unlocked ? `<button class="netBtn tierClaim">Abholen</button>`
        : `<div class="tierState">🔒 ${(i + 1) * PASS_XP_PER_TIER} XP</div>`);
    const btn = row.querySelector(".tierClaim");
    if (btn) btn.addEventListener("click", () => {
      const got = claimTier(i);
      if (got) { sfx.victory(); showScreen("pass"); }
    });
    list.appendChild(row);
  });
}

// ---------- Juwelen-Laden ----------
function renderShopScreen() {
  $("shopGems").textContent = save.gems;
  $("shopGold").textContent = save.gold;

  // Truhen-Inventar + Kauf
  const inv = $("chestInv");
  inv.innerHTML = "";
  if (!save.chests.length) inv.innerHTML = `<div class="hint" style="margin:4px">Keine Truhen – gewinne Kämpfe oder kaufe eine!</div>`;
  save.chests.forEach((type, i) => {
    const info = CHEST_INFO[type];
    const b = document.createElement("button");
    b.className = "netBtn";
    b.textContent = `${info.icon} ${info.name} öffnen`;
    b.addEventListener("click", () => {
      const got = openChest(i);
      if (got) showChestResult(got);
    });
    inv.appendChild(b);
  });
  const buyBtn = document.createElement("button");
  buyBtn.className = "netBtn";
  buyBtn.textContent = `🧰 Goldtruhe kaufen (${CHEST_INFO.gold.buyCost} 💎)`;
  buyBtn.disabled = save.gems < CHEST_INFO.gold.buyCost;
  buyBtn.addEventListener("click", () => { if (buyChest("gold")) { sfx.ui(); renderShopScreen(); } });
  inv.appendChild(buyBtn);

  // Skins
  const sg = $("shopSkins");
  sg.innerHTML = "";
  SKINS.forEach(s => {
    const owned = ownsSkin(s.id);
    const equipped = equippedSkin(s.card) === s.id;
    const d = document.createElement("div");
    d.className = "ctile" + (equipped ? " selected" : "");
    const skinArt = getPortrait("skin:" + s.id);
    d.innerHTML = (skinArt ? `<img class="cardArt" src="${skinArt}" draggable="false">` : `<div class="emoji">${s.icon}</div>`) +
      `<div class="name">${s.name}</div><div class="lvl">${s.desc}</div>` +
      (owned
        ? `<button class="upBtn">${equipped ? "✅ Ausgerüstet" : "Ausrüsten"}</button>`
        : `<button class="upBtn" ${save.gems < s.cost ? "disabled" : ""}>💎 ${s.cost}</button>`);
    d.querySelector(".upBtn").addEventListener("click", () => {
      if (owned) { equipSkin(s.card, equipped ? null : s.id); sfx.ui(); }
      else if (buySkin(s.id)) { equipSkin(s.card, s.id); sfx.victory(); }
      renderShopScreen();
    });
    sg.appendChild(d);
  });

  // Emotes
  const eg = $("shopEmotes");
  eg.innerHTML = "";
  EMOTES.filter(em => !em.base).forEach(em => {
    const owned = ownsEmote(em.id);
    const d = document.createElement("div");
    d.className = "ctile";
    d.innerHTML = `<div class="emoji">${em.e}</div><div class="name">${em.name}</div>` +
      (owned ? `<div class="lvl">✅ Freigeschaltet</div>`
        : em.passOnly ? `<div class="lvl">🎖️ Pass Stufe 20</div>`
        : `<button class="upBtn" ${save.gems < em.cost ? "disabled" : ""}>💎 ${em.cost}</button>`);
    const btn = d.querySelector(".upBtn");
    if (btn) btn.addEventListener("click", () => { if (buyEmote(em.id)) { sfx.victory(); renderShopScreen(); } });
    eg.appendChild(d);
  });
}

function showChestResult(got) {
  const info = CHEST_INFO[got.type];
  $("chestTitle").textContent = `${info.icon} ${info.name} geöffnet!`;
  $("chestContent").innerHTML =
    `+${got.gold} 🪙` +
    (got.gems ? `<br>+${got.gems} 💎` : "") +
    got.cards.map(k => `<br>+${k.n}× ${CARDS[k.id].icon} ${CARDS[k.id].name}`).join("");
  $("chestOverlay").classList.remove("hidden");
  sfx.victory();
}

// ---------- Turnier (Königspokal) ----------
const ROUND_NAMES = () => [t("tour.r0"), t("tour.r1"), t("tour.r2")];
function renderTourScreen() {
  $("tourGems").textContent = save.gems;
  const body = $("tourBody");
  body.innerHTML = "";
  if (!G.tour) {
    body.innerHTML = `<div class="hint" style="text-align:center;font-size:14px;margin:20px">
      Besiege 3 immer stärkere Gegner in Folge und gewinne den Königspokal!<br><br>
      🏆 Turniersieg: ${TOUR_REWARDS[3].gold} 🪙 + ${TOUR_REWARDS[3].gems} 💎 + Magietruhe ✨</div>`;
    const b = document.createElement("button");
    b.className = "bigBtn";
    b.textContent = t("tour.start");
    b.addEventListener("click", () => { newTournament(); renderTourScreen(); });
    body.appendChild(b);
    return;
  }
  const tour = G.tour;
  const rounds = ROUND_NAMES();
  rounds.forEach((rn, i) => {
    const row = document.createElement("div");
    row.className = "tierRow" + (i < tour.round ? " claimed" : i === tour.round && !tour.done ? " open" : "");
    const state = i < tour.round ? t("tour.beaten") : (i === tour.round && !tour.done) ? t("tour.nextup") : tour.done ? "–" : "🔒";
    row.innerHTML = `<div class="tierNum">${i + 1}</div><div class="tierLabel">${rn}: <b>${tour.opponents[i]}</b></div><div class="tierState">${state}</div>`;
    body.appendChild(row);
  });
  if (tour.done) {
    const msg = document.createElement("div");
    msg.className = "hint";
    msg.style.cssText = "text-align:center;font-size:15px;color:#ffd54a;margin:14px";
    msg.innerHTML = tour.result === "champion"
      ? `<b>${t("tour.champion")}</b><br>+${TOUR_REWARDS[3].gold} 🪙 · +${TOUR_REWARDS[3].gems} 💎 · ${t("chest.magic")} ✨ ${t("end.toshop")}`
      : `${rounds[tour.round]} ✖<br>+${TOUR_REWARDS[tour.round].gold} 🪙` + (TOUR_REWARDS[tour.round].gems ? ` · +${TOUR_REWARDS[tour.round].gems} 💎` : "");
    body.appendChild(msg);
    const b = document.createElement("button");
    b.className = "bigBtn";
    b.textContent = t("tour.new");
    b.addEventListener("click", () => { newTournament(); renderTourScreen(); });
    body.appendChild(b);
  } else {
    const b = document.createElement("button");
    b.className = "bigBtn";
    b.textContent = `⚔️ ${rounds[tour.round]}: ${tour.opponents[tour.round]}`;
    b.addEventListener("click", () => { G.tourBattle = true; startBattle("ai"); });
    body.appendChild(b);
  }
}

// ---------- Tägliche Quests (im Pass-Screen) ----------
function renderQuests() {
  refreshQuests();
  const list = $("questList");
  list.innerHTML = "";
  QUEST_DEFS.forEach(def => {
    const q = save.quests.find(x => x.id === def.id);
    if (!q) return;
    const done = q.p >= def.target;
    const row = document.createElement("div");
    row.className = "tierRow" + (q.claimed ? " claimed" : done ? " open" : "");
    row.innerHTML = `<div class="tierLabel">${t("quest." + def.id)}<br><span style="font-size:11px;color:#b9a8ff">${q.p}/${def.target} · ${def.gold} 🪙 + ${def.xp} XP</span></div>` +
      (q.claimed ? `<div class="tierState">✅</div>`
        : done ? `<button class="netBtn questClaim">${t("pass.claim")}</button>`
        : `<div class="tierState">${q.p}/${def.target}</div>`);
    const btn = row.querySelector(".questClaim");
    if (btn) btn.addEventListener("click", () => { if (claimQuest(def.id)) { sfx.victory(); renderPassScreen(); } });
    list.appendChild(row);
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
  $("btnBattleAI").addEventListener("click", () => { G.tourBattle = false; startBattle("ai"); });
  $("btnPass").addEventListener("click", () => showScreen("pass"));
  $("btnShop").addEventListener("click", () => showScreen("shop"));
  $("btnArenas").addEventListener("click", () => showScreen("arenas"));
  $("btnTournament").addEventListener("click", () => showScreen("tour"));
  $("chestOk").addEventListener("click", () => { $("chestOverlay").classList.add("hidden"); renderShopScreen(); });
  $("btnTour").addEventListener("click", () => { hideEndOverlay(); G.battleActive = false; showScreen("tour"); });

  $("nameInput").addEventListener("change", () => {
    save.name = ($("nameInput").value.trim() || "Spieler").slice(0, 16);
    $("nameInput").value = save.name;
    persist();
  });
  $("btnMusic").addEventListener("click", () => { save.settings.music = !save.settings.music; persist(); applySettings(); updateSoundButtons(); });
  $("btnSfx").addEventListener("click", () => { save.settings.sfx = !save.settings.sfx; persist(); applySettings(); updateSoundButtons(); sfx.ui(); });

  // Sprachauswahl
  const sel = $("langSel");
  for (const [code, label] of Object.entries(LANGS)) {
    const opt = document.createElement("option");
    opt.value = code; opt.textContent = label;
    sel.appendChild(opt);
  }
  sel.addEventListener("change", () => { setLang(sel.value); showScreen("menu"); });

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
    showToast(t("toast.giveup"));
    if (G.mode === "host" || G.mode === "guest") netSend({ t: "leave" });
    finishBattle("loss", t("end.gaveup"));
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
