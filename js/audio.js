// Audio: komplett synthetisiert über WebAudio – keine externen Dateien nötig
import { save } from "./saveSystem.js";

let ctx = null, master = null, sfxGain = null, musicGain = null, noiseBuf = null;

function ensureCtx() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    const len = ctx.sampleRate * 1;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    applySettings();
    return true;
  } catch (e) { return false; }
}
export function applySettings() {
  if (!ctx) return;
  sfxGain.gain.value = save && save.settings.sfx ? 1 : 0;
  musicGain.gain.value = save && save.settings.music ? 0.16 : 0;
}

function tone(freq, dur, type = "square", vol = 0.05, dest = null, when = 0) {
  if (!ensureCtx()) return;
  const t0 = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(dest || sfxGain);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.15, filterFreq = 800, when = 0) {
  if (!ensureCtx()) return;
  const t0 = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(sfxGain);
  src.start(t0); src.stop(t0 + dur + 0.02);
}

// ---- Soundeffekte ----
export const sfx = {
  ui:        () => tone(880, 0.05, "sine", 0.03),
  place:     () => { tone(180, 0.12, "triangle", 0.09); noise(0.1, 0.06, 500); },
  shootArrow:() => noise(0.06, 0.05, 3000),
  shootMagic:() => tone(900, 0.1, "sine", 0.03),
  melee:     () => { tone(340, 0.05, "square", 0.03); noise(0.05, 0.05, 1200); },
  hit:       () => noise(0.07, 0.06, 900),
  explosion: () => { noise(0.45, 0.22, 350); tone(70, 0.4, "sine", 0.12); },
  frost:     () => tone(1400, 0.18, "sine", 0.03),
  lightning: () => { noise(0.2, 0.2, 5000); tone(120, 0.25, "sawtooth", 0.09); },
  towerDown: () => { noise(0.8, 0.28, 220); tone(55, 0.7, "sine", 0.15); },
  overtime:  () => { tone(300, 0.3, "triangle", 0.08); tone(360, 0.3, "triangle", 0.08, null, 0.3); },
  spellCast: () => tone(200, 0.15, "sawtooth", 0.05),
  emote:     () => tone(700, 0.06, "sine", 0.03),
  select:    () => tone(880, 0.04, "sine", 0.03),
  victory:   () => { tone(523, 0.15, "square", 0.06); tone(659, 0.15, "square", 0.06, null, 0.16); tone(784, 0.35, "square", 0.07, null, 0.32); },
  defeat:    () => { tone(300, 0.3, "sawtooth", 0.05); tone(200, 0.5, "sawtooth", 0.05, null, 0.3); },
};

// ---- Generative Hintergrundmusik (einfacher Sequenzer) ----
let musicTimer = null, step = 0, overtimeMode = false;
const BASS = [110, 87.3, 130.8, 98];              // A2 F2 C3 G2 – ein Ton pro Takt
const ARP = [220, 261.6, 329.6, 440, 329.6, 261.6, 329.6, 220]; // Achtel
export function startMusic() {
  if (!ensureCtx()) return;
  stopMusic();
  step = 0; overtimeMode = false;
  musicTimer = setInterval(() => {
    const bpm = overtimeMode ? 132 : 104;
    void bpm; // Tempo wird über Intervall-Neustart gesetzt
    const bar = Math.floor(step / 8) % 4;
    tone(ARP[step % 8], 0.14, "triangle", 0.5, musicGain);
    if (step % 8 === 0) tone(BASS[bar], 0.6, "sine", 0.9, musicGain);
    if (step % 4 === 2) noise(0.03, 0.02, 6000); // Hi-Hat-Tick
    step++;
  }, 170);
}
export function setMusicOvertime(on) {
  if (overtimeMode === on) return;
  overtimeMode = on;
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = setInterval(() => {
      const bar = Math.floor(step / 8) % 4;
      tone(ARP[step % 8], 0.12, "triangle", 0.55, musicGain);
      if (step % 8 === 0) tone(BASS[bar], 0.5, "sine", 0.95, musicGain);
      if (step % 4 === 2) noise(0.03, 0.025, 6000);
      step++;
    }, on ? 130 : 170);
  }
}
export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
