/**
 * Bitmaps del bug glitch, dibujados por código sobre una grilla de 20×20.
 * Cada cuadro es una lista de 20 filas; cada carácter es un color de PALETTE o '.' (vacío).
 * El diseño y las variantes se exploraron en .impeccable/mascot-options/bug-glitch.html.
 */

export const W = 20;

/** Mismos valores que los tokens del sitio (canvas necesita colores resueltos, no var()). */
export const PALETTE: Record<string, string> = {
  k: '#152a32', // ink
  p: '#fffcee', // paper
  g: '#00d47f', // green
  l: '#91ff00', // lime
  v: '#c9b5ff', // lilac
};

export type Frame = readonly string[];
/** [cuadro, milisegundos, efectos CSS separados por espacio] */
export type Step = readonly [Frame, number, string?];

type Grid = string[][];
type Point = readonly [number, number];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

const blank = (): Grid => Array.from({ length: W }, () => Array<string>(W).fill('.'));
const set = (g: Grid, x: number, y: number, ch: string) => {
  if (x >= 0 && x < W && y >= 0 && y < W) g[y][x] = ch;
};
const rect = (g: Grid, x: number, y: number, w: number, h: number, ch: string) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(g, x + i, y + j, ch);
};
const pts = (g: Grid, list: readonly Point[], ch: string) => list.forEach(([x, y]) => set(g, x, y, ch));
const mirror = (list: readonly Point[]): Point[] => list.map(([x, y]) => [W - 1 - x, y] as const);
const toFrame = (g: Grid): Frame => g.map((r) => r.join(''));

/* ---- cuerpo: escarabajo de 16 px de ancho, patitas abajo ---- */
type Legs = 'stand' | 'stepA' | 'stepB';
const LEGS: Record<Legs, Point[]> = {
  stand: [[5, 17], [4, 18], [8, 17], [8, 18], [11, 17], [11, 18], [14, 17], [15, 18]],
  // Caminata: las patas de afuera y las de adentro se alternan entre abiertas y recogidas
  stepA: [[5, 17], [4, 18], [8, 17], [9, 18], [11, 17], [12, 18], [14, 17], [14, 18]],
  stepB: [[5, 17], [5, 18], [8, 17], [7, 18], [11, 17], [10, 18], [14, 17], [15, 18]],
};
function body(g: Grid, legs: Legs = 'stand') {
  rect(g, 7, 4, 6, 1, 'k');
  rect(g, 5, 5, 10, 1, 'k');
  rect(g, 4, 6, 12, 1, 'k');
  rect(g, 3, 7, 14, 1, 'k');
  rect(g, 2, 8, 16, 6, 'k');
  rect(g, 3, 14, 14, 1, 'k');
  rect(g, 4, 15, 12, 1, 'k');
  rect(g, 6, 16, 8, 1, 'k');
  pts(g, LEGS[legs], 'k');
}

/* ---- antenas: se dibuja el lado izquierdo y el derecho es su espejo ---- */
type AntennaPose = 'up' | 'droop' | 'in' | 'out';
type AntennaMode = AntennaPose | 'left' | 'right';
const ANT: Record<AntennaPose, { stalk: Point[]; bulb: Point }> = {
  up: { stalk: [[8, 3], [7, 2], [6, 1]], bulb: [4, 0] },
  droop: { stalk: [[7, 3], [6, 3], [5, 4]], bulb: [3, 4] },
  in: { stalk: [[8, 3], [8, 2], [8, 1]], bulb: [8, 0] },
  out: { stalk: [[7, 3], [6, 2], [5, 2]], bulb: [3, 1] },
};
function antennae(g: Grid, mode: AntennaMode, bulb: string) {
  const poses: [AntennaPose, AntennaPose] =
    mode === 'right' ? ['in', 'out'] : mode === 'left' ? ['out', 'in'] : [mode, mode];
  poses.forEach((pose, side) => {
    const a = ANT[pose];
    pts(g, side === 0 ? a.stalk : mirror(a.stalk), 'k');
    rect(g, side === 0 ? a.bulb[0] : W - 2 - a.bulb[0], a.bulb[1], 2, 2, bulb);
  });
}

/* ---- ojos de 4×4 con pupila de 2×2 ---- */
type EyeMode = 'open' | 'up' | 'down' | 'left' | 'right' | 'upright' | 'downleft' | 'blink' | 'happy' | 'x';
const PUPIL: Partial<Record<EyeMode, Point>> = {
  open: [1, 1], up: [1, 0], down: [1, 2], left: [0, 1], right: [2, 1], upright: [2, 0], downleft: [0, 2],
};
function eyes(g: Grid, mode: EyeMode) {
  for (const [ex, ey] of [[5, 7], [11, 7]] as const) {
    if (mode === 'blink') {
      rect(g, ex, ey + 2, 4, 1, 'p');
      continue;
    }
    if (mode === 'happy') {
      pts(g, [[ex + 1, ey + 1], [ex + 2, ey + 1], [ex, ey + 2], [ex + 3, ey + 2]], 'p');
      continue;
    }
    if (mode === 'x') {
      const ox = ex === 5 ? ex + 1 : ex;
      pts(g, [[ox, ey + 1], [ox + 2, ey + 1], [ox + 1, ey + 2], [ox, ey + 3], [ox + 2, ey + 3]], 'p');
      continue;
    }
    rect(g, ex, ey, 4, 4, 'p');
    const [dx, dy] = PUPIL[mode] ?? [1, 1];
    rect(g, ex + dx, ey + dy, 2, 2, 'k');
  }
}

type MouthMode = 'none' | 'small' | 'open' | 'o' | 'smile' | 'wavy';
function mouth(g: Grid, mode: MouthMode) {
  const y = 12;
  if (mode === 'small') rect(g, 9, y, 2, 1, 'v');
  if (mode === 'open') {
    rect(g, 8, y, 4, 1, 'v');
    rect(g, 9, y + 1, 2, 1, 'v');
  }
  if (mode === 'o') rect(g, 9, y, 2, 2, 'v');
  if (mode === 'smile') {
    pts(g, [[7, y], [12, y]], 'v');
    rect(g, 8, y + 1, 4, 1, 'v');
  }
  if (mode === 'wavy') pts(g, [[7, y + 1], [8, y], [9, y + 1], [10, y], [11, y + 1], [12, y]], 'v');
}

/* ---- extras ---- */
const zzz = (step: number) => (g: Grid) => {
  if (step > 3) return;
  const x = 16;
  const y = 4 - step;
  pts(g, [[x, y], [x + 1, y], [x + 2, y], [x + 3, y], [x + 2, y + 1], [x + 1, y + 2], [x, y + 3], [x + 1, y + 3], [x + 2, y + 3], [x + 3, y + 3]], 'p');
};
const sparkles = (step: number) => (g: Grid) => {
  const plus = (x: number, y: number, c: string) => pts(g, [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], c);
  if (step === 0) {
    set(g, 1, 6, 'l');
    set(g, 18, 5, 'l');
  }
  if (step === 1) {
    plus(1, 5, 'l');
    plus(18, 4, 'l');
    set(g, 2, 1, 'p');
  }
  if (step === 2) {
    plus(1, 4, 'p');
    plus(18, 3, 'l');
    plus(2, 1, 'l');
    set(g, 17, 0, 'p');
  }
};

interface BugOptions {
  eye?: EyeMode;
  mo?: MouthMode;
  ant?: AntennaMode;
  bulb?: string;
  legs?: Legs;
  extra?: (g: Grid) => void;
}
function bug({ eye = 'open', mo = 'none', ant = 'up', bulb = 'l', legs, extra }: BugOptions = {}): Frame {
  const g = blank();
  body(g, legs);
  antennae(g, ant, bulb);
  eyes(g, eye);
  mouth(g, mo);
  extra?.(g);
  return toFrame(g);
}

/* ---- glitch: franjas corridas con separación de color (lila de un lado, verde del otro) ---- */
type Band = readonly [number, number, number];
const shift = (r: string, d: number) => (d >= 0 ? '.'.repeat(d) + r.slice(0, W - d) : r.slice(-d) + '.'.repeat(-d));
export function glitch(src: Frame, bands: readonly Band[], { split = 2, keepRest = true, scan = false } = {}): Frame {
  const g = blank();
  src.forEach((r, y) => {
    const band = bands.find(([y0, y1]) => y >= y0 && y <= y1);
    if (!band) {
      if (keepRest) [...r].forEach((ch, x) => set(g, x, y, ch));
      return;
    }
    const dx = band[2];
    [...shift(r, dx - split)].forEach((ch, x) => ch !== '.' && set(g, x, y, 'v'));
    [...shift(r, dx + split)].forEach((ch, x) => ch !== '.' && set(g, x, y, 'g'));
    [...shift(r, dx)].forEach((ch, x) => ch !== '.' && set(g, x, y, ch));
  });
  if (scan) {
    const y = Math.floor(rand(4, 16));
    for (let x = 0; x < W; x++) if (g[y][x] === '.' && Math.random() < 0.5) g[y][x] = 'l';
  }
  return toFrame(g);
}
function randomBands(n: number): Band[] {
  return Array.from({ length: n }, () => {
    const y0 = Math.floor(rand(0, 17));
    return [y0, y0 + Math.floor(rand(1, 5)), pick([-3, -2, 2, 3])] as const;
  });
}

/* ---- cuadros fijos ---- */
export const F = {
  empty: toFrame(blank()),
  base: bug(),
  blink: bug({ eye: 'blink' }),
  lookL: bug({ eye: 'left', ant: 'left' }),
  lookR: bug({ eye: 'right', ant: 'right' }),
  crouch: bug({ eye: 'happy' }),
  air: bug({ eye: 'up', ant: 'droop' }),
  land: bug({ eye: 'blink', ant: 'droop' }),
  happy: bug({ eye: 'happy', mo: 'smile' }),
  happyR: bug({ eye: 'happy', mo: 'smile', ant: 'right' }),
  happyL: bug({ eye: 'happy', mo: 'smile', ant: 'left' }),
  think1: bug({ eye: 'up', bulb: 'l' }),
  think2: bug({ eye: 'upright', bulb: 'p' }),
  listen1: bug({ eye: 'down' }),
  listen2: bug({ eye: 'downleft', ant: 'right' }),
  error: bug({ eye: 'x', mo: 'wavy', ant: 'droop', bulb: 'v' }),
  sad: bug({ eye: 'down', mo: 'small', ant: 'droop' }),
} as const;
const TALK = (['none', 'small', 'open', 'small', 'o', 'small'] as const).map((mo) => bug({ mo }));
const SLEEP = [0, 1, 2, 3, 4].map((s) => bug({ eye: 'blink', ant: 'droop', bulb: 'g', extra: zzz(s) }));
const DONE = [0, 1, 2].map((s) => bug({ eye: 'happy', mo: 'smile', ant: s === 1 ? 'droop' : 'up', extra: sparkles(s) }));
/** Caminando hacia un lado: mira y apunta las antenas hacia donde va. */
const walkFrames = (dir: 'left' | 'right') =>
  (['stepA', 'stand', 'stepB', 'stand'] as const).map((legs) => bug({ eye: dir, ant: dir, legs }));
const WALK = { left: walkFrames('left'), right: walkFrames('right') };
const walk = (dir: 'left' | 'right') => (): Step[] => WALK[dir].map((f, i): Step => [f, 130, i % 2 ? undefined : 'bob']);

/* ---- secuencias: se arman en cada uso, así los glitches nunca se repiten iguales ---- */
export const SEQ = {
  jump: (): Step[] => [[F.crouch, 120, 'squash'], [F.air, 420, 'jump'], [F.land, 140, 'land'], [F.base, 120]],
  glitch: (): Step[] => {
    const n = Math.floor(rand(3, 6));
    const out: Step[] = [];
    for (let i = 0; i < n; i++) {
      const frame = glitch(F.base, randomBands(Math.floor(rand(1, 4))), { split: pick([2, 3]), scan: Math.random() < 0.4 });
      out.push([frame, Math.floor(rand(50, 90)), i === 0 ? 'jolt flash' : 'flash']);
    }
    out.push([F.base, 100]);
    return out;
  },
  look: (): Step[] => [[F.lookL, 500], [F.base, 160], [F.lookR, 500], [F.base, 120]],
  blink: (): Step[] => [[F.blink, 120], [F.base, 80]],
  appear: (): Step[] => [
    [F.empty, 300],
    ...[3, 5, 7, 9].map((n): Step => [glitch(F.base, randomBands(n), { split: 3, keepRest: false }), 80, 'flash']),
    [glitch(F.base, randomBands(2)), 80, 'jolt flash'],
    [F.happy, 460, 'hop'],
    [F.base, 200],
  ],
  /** Entrada al chat: se teletransporta desde arriba, cae en franjas de glitch, aterriza y mira el lugar. */
  enter: (): Step[] => [
    [F.empty, 220],
    // cae en tres saltos fijos (fall1→fall3), siempre con el glitch encima
    ...[9, 6, 4].map((n, i): Step => [glitch(F.air, randomBands(n), { split: 3, keepRest: false, scan: true }), 90, `fall${i + 1} flash`]),
    [glitch(F.air, randomBands(2), { split: 2 }), 90, 'flash'],
    [F.land, 150, 'land'],
    [F.crouch, 110, 'squash'],
    [DONE[1], 420, 'hop'],
    [DONE[2], 240],
    [F.lookL, 420],
    [F.base, 120],
    [F.lookR, 420],
    [F.happy, 420],
    [F.base, 160],
  ],
  walkLeft: walk('left'),
  walkRight: walk('right'),
  hoverIn: (): Step[] => [[F.happy, 460, 'hop']],
  hoverLoop: (): Step[] => [[F.happyR, 240], [F.happyL, 240]],
  thinking: (): Step[] => [
    [glitch(F.think1, randomBands(2), { split: 3, scan: true }), 80, 'jolt flash'],
    [F.think1, 180],
    [F.think2, 180],
    [glitch(F.think2, randomBands(1)), 70, 'flash'],
    [F.think1, 180],
    [F.think2, 220],
  ],
  talking: (): Step[] => {
    const out: Step[] = TALK.map((t): Step => [t, 140]);
    if (Math.random() < 0.35) out.splice(3, 0, [glitch(TALK[2], randomBands(1)), 70, 'flash']);
    return out;
  },
  listening: (): Step[] => [[F.listen1, 700], [F.listen2, 500, 'nod'], [F.listen1, 600], [F.blink, 120], [F.listen1, 400]],
  done: (): Step[] => [[DONE[0], 120, 'squash'], [DONE[1], 420, 'jump'], [DONE[2], 160, 'land'], [DONE[2], 400], [F.happy, 500]],
  error: (): Step[] => {
    const out: Step[] = [];
    for (let i = 0; i < 5; i++) {
      out.push([glitch(F.error, randomBands(3), { split: 3, scan: true }), 70, i === 0 ? 'jolt flash' : 'flash']);
    }
    out.push([F.error, 1000, 'shake'], [F.sad, 1400]);
    return out;
  },
  sleep: (): Step[] => [[SLEEP[0], 600, 'breathe'], [SLEEP[1], 600], [SLEEP[2], 600], [SLEEP[3], 600], [SLEEP[4], 700]],
};

/** Cuadro fijo por estado cuando el usuario pide menos movimiento. */
export const STILL = {
  idle: F.base,
  appear: F.base,
  enter: F.base,
  walkLeft: F.lookL,
  walkRight: F.lookR,
  hover: F.happy,
  listening: F.listen1,
  thinking: F.think1,
  talking: TALK[2],
  done: F.happy,
  error: F.sad,
  sleep: SLEEP[4],
} as const;
