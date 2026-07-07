// 10 Arenen mit Trophäen-Schwellen und eigenen visuellen Themes (Eigendesigns)
export const ARENAS = [
  { id: 1,  name: "Wiesen-Arena",   minTrophies: 0,    theme: { groundA: 0x79c24d, groundB: 0x8ace5c, path: "rgba(160,130,80,0.16)", water: 0x2f7ec4, bed: 0x1d4e7d, foam: 0xdff3ff, sky: ["#2a3a8c", "#6a6ac8", "#d88a9c", "#ffb36a", "#ffd9a0"], fog: 0xe8a880, hills: 0x5d9c48, leaf: 0x2f7a2f } },
  { id: 2,  name: "Wüsten-Arena",   minTrophies: 60,   theme: { groundA: 0xd8b36a, groundB: 0xe0c078, path: "rgba(120,90,50,0.22)",  water: 0x3f9fd2, bed: 0x2a6e94, foam: 0xeaf8ff, sky: ["#4a3a8c", "#c86a4a", "#e8944a", "#ffc06a", "#ffe0a0"], fog: 0xe8b070, hills: 0xc8a25a, leaf: 0x7a9e3a } },
  { id: 3,  name: "Dschungel-Arena",minTrophies: 140,  theme: { groundA: 0x3f8f3a, groundB: 0x4da045, path: "rgba(90,70,40,0.25)",   water: 0x2f9e8e, bed: 0x1a5e52, foam: 0xc8f8e8, sky: ["#1a4a5c", "#2f7a6e", "#6aa88a", "#c8d88a", "#e8e8a0"], fog: 0xa8c890, hills: 0x2f6e2a, leaf: 0x1f5a1f } },
  { id: 4,  name: "Frost-Arena",    minTrophies: 240,  theme: { groundA: 0xdfe8f0, groundB: 0xcfdce8, path: "rgba(120,150,180,0.2)", water: 0x9dd8f0, bed: 0x5a8ab0, foam: 0xffffff, sky: ["#2a4a7c", "#5a8ac8", "#9dc8e8", "#cfe8f5", "#e8f4ff"], fog: 0xc8dcf0, hills: 0xb8ccd8, leaf: 0x4a7a6a } },
  { id: 5,  name: "Sumpf-Arena",    minTrophies: 360,  theme: { groundA: 0x5a6e3a, groundB: 0x66794a, path: "rgba(60,50,30,0.3)",    water: 0x4a6e4a, bed: 0x2a4a2a, foam: 0x9ab86a, sky: ["#2a3a2c", "#4a5a3c", "#7a8a5a", "#a8a86a", "#c8b878"], fog: 0x8a9a6a, hills: 0x4a5a30, leaf: 0x3a4a24 } },
  { id: 6,  name: "Vulkan-Arena",   minTrophies: 500,  theme: { groundA: 0x4a3a38, groundB: 0x554341, path: "rgba(255,120,40,0.14)", water: 0xff6a20, bed: 0x8a2a08, foam: 0xffd070, sky: ["#1a0a1c", "#4a1a1c", "#8a2a1c", "#c85a2a", "#ff9a4a"], fog: 0xaa5a3a, hills: 0x3a2a28, leaf: 0x5a3a2a } },
  { id: 7,  name: "Kristall-Arena", minTrophies: 660,  theme: { groundA: 0x8a7fc8, groundB: 0x9a8fd4, path: "rgba(220,200,255,0.2)", water: 0x7ee9ff, bed: 0x3a6a9c, foam: 0xffffff, sky: ["#2a1a5c", "#5a3a9c", "#8a6ac8", "#c89ae8", "#e8c8ff"], fog: 0xb8a0e0, hills: 0x6a5aa8, leaf: 0x8a7ac8 } },
  { id: 8,  name: "Nacht-Arena",    minTrophies: 840,  theme: { groundA: 0x2f4a3a, groundB: 0x3a5a46, path: "rgba(140,180,255,0.12)",water: 0x1a3a6e, bed: 0x0a1a3e, foam: 0x7ee9ff, sky: ["#0a0a2c", "#1a1a4c", "#2a2a6c", "#3a3a8c", "#5a4aac"], fog: 0x3a3a6c, hills: 0x1f3a2a, leaf: 0x1a2f1f } },
  { id: 9,  name: "Himmels-Arena",  minTrophies: 1040, theme: { groundA: 0x8ad07a, groundB: 0x9ae08a, path: "rgba(255,255,255,0.25)",water: 0x9dd8ff, bed: 0x5a9ad0, foam: 0xffffff, sky: ["#3a8ad5", "#6ab8e8", "#9dd8f5", "#cfe8fa", "#ffffff"], fog: 0xd8ecfa, hills: 0x7ac06a, leaf: 0x4a9a3a } },
  { id: 10, name: "Königs-Arena",   minTrophies: 1300, theme: { groundA: 0xb8a24a, groundB: 0xc8b25a, path: "rgba(120,60,30,0.2)",   water: 0x4a8cff, bed: 0x2a4a9c, foam: 0xffe8a0, sky: ["#4a2a8c", "#8a4aac", "#c86a8c", "#ffb36a", "#ffe8a0"], fog: 0xe8c880, hills: 0x9a8a3a, leaf: 0x6a7a2a } },
];

export function arenaForTrophies(t) {
  let best = ARENAS[0];
  for (const a of ARENAS) if (t >= a.minTrophies) best = a;
  return best;
}
export const nextArena = current => ARENAS.find(a => a.minTrophies > current.minTrophies) || null;
