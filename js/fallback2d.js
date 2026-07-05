// 2D-Notfall-Renderer: springt ein, wenn WebGL nicht verfügbar ist
import { W, H, RIVER_Y, RIVER_HALF, BRIDGES, BRIDGE_HALF } from "./constants.js";
import { CARDS } from "./cards.js";

let cvs = null, ctx = null;

export function init2D(container, onTapSim) {
  if (cvs) return;
  cvs = document.createElement("canvas");
  cvs.width = W; cvs.height = H;
  container.appendChild(cvs);
  ctx = cvs.getContext("2d");
  cvs.addEventListener("pointerdown", e => {
    const r = cvs.getBoundingClientRect();
    if (!r.width || !r.height) return;
    onTapSim((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H);
  });
  resize2D(container);
}

export function resize2D(container) {
  if (!cvs || !container.clientWidth || !container.clientHeight) return;
  const scale = Math.min(container.clientWidth / W, container.clientHeight / H);
  cvs.style.width = (W * scale) + "px";
  cvs.style.height = (H * scale) + "px";
  cvs.style.margin = "0 auto";
  cvs.style.display = "block";
}

export function draw2D(vs, showPlacement) {
  if (!ctx) return;
  const c = ctx;
  c.fillStyle = "#7ec850"; c.fillRect(0, 0, W, RIVER_Y);
  c.fillStyle = "#8fd45f"; c.fillRect(0, RIVER_Y, W, H - RIVER_Y);
  c.fillStyle = "#3f8fd2"; c.fillRect(0, RIVER_Y - RIVER_HALF, W, RIVER_HALF * 2);
  c.fillStyle = "#b98a4a";
  for (const b of BRIDGES) c.fillRect(b - BRIDGE_HALF, RIVER_Y - RIVER_HALF - 4, BRIDGE_HALF * 2, RIVER_HALF * 2 + 8);
  if (showPlacement) { c.fillStyle = "#ffffff2e"; c.fillRect(0, RIVER_Y + RIVER_HALF, W, H - RIVER_Y - RIVER_HALF); }

  for (const t of vs.towers) {
    if (!t.alive) { c.font = "34px serif"; c.textAlign = "center"; c.fillText("💥", t.x, t.y + 10); continue; }
    c.fillStyle = t.mine ? "#3f6fd2" : "#c94444";
    c.beginPath(); c.arc(t.x, t.y, t.radius, 0, Math.PI * 2); c.fill();
    c.font = (t.kind === "king" ? 34 : 26) + "px serif"; c.textAlign = "center";
    c.fillText(t.kind === "king" ? (t.active ? "🤴" : "😴") : "🏰", t.x, t.y + 10);
    bar(t.x, t.y - t.radius - 12, 50, t.ratio, t.mine);
  }
  for (const u of vs.units) {
    c.save();
    if (u.deploy) c.globalAlpha = 0.55;
    c.strokeStyle = u.slow ? "#7ee9ff" : (u.mine ? "#3f6fd2" : "#c94444");
    c.lineWidth = 3;
    c.beginPath(); c.arc(u.x, u.y, u.radius + 3, 0, Math.PI * 2); c.stroke();
    c.font = (u.radius * 2) + "px serif"; c.textAlign = "center";
    c.fillText(CARDS[u.card] ? CARDS[u.card].icon : "❓", u.x, u.y + u.radius * 0.7 - (u.flying ? 8 : 0));
    c.restore();
    bar(u.x, u.y - u.radius - 12, 30, u.ratio, u.mine);
  }
  c.fillStyle = "#ffe08a";
  for (const p of vs.projectiles) { c.beginPath(); c.arc(p.x, p.y, 4, 0, Math.PI * 2); c.fill(); }
  for (const e of vs.effects) {
    if (e.kind === "spell") {
      c.strokeStyle = "#ff5722"; c.lineWidth = 3; c.setLineDash([8, 6]);
      c.beginPath(); c.arc(e.x, e.y, e.r, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    } else {
      c.fillStyle = `rgba(255,140,0,${Math.max(0, Math.min(1, e.t * 1.4))})`;
      c.beginPath(); c.arc(e.x, e.y, e.r * (1.3 - Math.max(0, e.t)), 0, Math.PI * 2); c.fill();
    }
  }
  function bar(x, y, w, ratio, mine) {
    ratio = Math.max(0, Math.min(1, ratio));
    if (ratio >= 1) return;
    c.fillStyle = "#000a"; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 7);
    c.fillStyle = mine ? "#4a8cff" : "#e05555";
    c.fillRect(x - w / 2, y, w * ratio, 5);
  }
}

export function has2D() { return !!cvs; }
