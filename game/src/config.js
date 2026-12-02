// Paper Starfall tuning: every size, speed, score value, and colour in one
// place. The playfield is a fixed 1280x720 logical stage; the renderer scales
// it to the window, so no rule depends on the screen size.

export const STAGE = { width: 1280, height: 720, hudHeight: 98 };
export const STEP_SECONDS = 1 / 60;

export const PLAYER = {
  radius: 19,
  speed: 430,
  startX: 640,
  startY: 612,
  invulnerableSeconds: 2,
  fireIntervalSeconds: 0.16,
  bulletSpeed: 780,
  bulletRadius: 5,
  grazeRadius: 46,
};

export const RUN = {
  startLives: 3,
  maxLives: 5,
  shardsForExtraLife: 14,
  comboWindowSeconds: 3.2,
  killsPerMultiplierStep: 5,
  maxMultiplier: 8,
  twinShotSeconds: 10,
  shieldSeconds: 8,
};

export const SCORE = {
  dart: 100,
  weaver: 150,
  bulwark: 300,
  splitter: 200,
  crown: 1500,
  graze: 25,
  shard: 50,
  waveClear: 250,
};

export const ENEMY = {
  dart: { radius: 25, hp: 1, speed: 132 },
  weaver: { radius: 25, hp: 2, speed: 118, sway: 150 },
  bulwark: { radius: 34, hp: 5, speed: 62 },
  splitter: { radius: 26, hp: 2, speed: 96 },
  crown: { radius: 62, hp: 42, speed: 34 },
  pelletSpeed: 235,
  pelletRadius: 7,
};

export const PALETTE = {
  backdrop: '#0b1026',
  backdropDeep: '#070a1c',
  star: '#8fa3ff',
  starBright: '#e8ecff',
  player: '#f4f7ff',
  playerTrim: '#2dd4bf',
  playerGlow: '#67e8f9',
  bullet: '#fde68a',
  dart: '#fb7185',
  dartEdge: '#fff1f2',
  weaver: '#22d3ee',
  weaverEdge: '#ecfeff',
  bulwark: '#f59e0b',
  bulwarkEdge: '#fffbeb',
  splitter: '#c084fc',
  splitterEdge: '#faf5ff',
  crown: '#facc15',
  crownEdge: '#fefce8',
  pellet: '#fda4af',
  shard: '#fde047',
  hudText: '#f8fafc',
  hudDim: '#a5b4fc',
  danger: '#fb7185',
  panel: '#111936',
  panelEdge: '#818cf8',
};

export const FONT = {
  hudScore: '700 44px system-ui, sans-serif',
  hudLabel: '700 19px system-ui, sans-serif',
  hudSmall: '600 17px system-ui, sans-serif',
  title: '800 74px system-ui, sans-serif',
  subtitle: '600 26px system-ui, sans-serif',
  body: '500 22px system-ui, sans-serif',
  banner: '800 54px system-ui, sans-serif',
  floater: '700 20px system-ui, sans-serif',
};
