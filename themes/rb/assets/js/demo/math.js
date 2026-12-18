/**
 * Numbers: activations, probabilities, vectors, and random numbers that come out the same on every
 * visit. Plain functions on numbers and arrays.
 */

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const lerp = (a, b, t) => a + (b - a) * t;

/** n evenly spaced numbers from a to b, both included. */
export const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? a : a + ((b - a) * i) / (n - 1)));

/** 0, 1, … n−1. */
export const range = (n) => Array.from({ length: n }, (_, i) => i);

// ─── Easing: how far along (0 to 1) a movement is when a share t of its time has passed ───

/** A CSS cubic-bezier(x1, y1, x2, y2), as a function of t. */
export const bezier = (x1, y1, x2, y2) => (t) => {
  if (t <= 0 || t >= 1) return clamp(t, 0, 1);
  const at = (a, b, s) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const s = (lo + hi) / 2; at(x1, x2, s) < t ? (lo = s) : (hi = s); }
  return at(y1, y2, (lo + hi) / 2);
};
/** Quick to leave, slow to settle: the easing of Kinema's animations. */
export const glide = bezier(0.5, 0, 0.1, 1);

// ─── Activations and their derivatives ─────────────────────────────────────────

export const sigmoid = (z) => 1 / (1 + Math.exp(-z));
export const dsigmoid = (z) => sigmoid(z) * (1 - sigmoid(z));
export const tanh = Math.tanh;
export const dtanh = (z) => 1 - Math.tanh(z) ** 2;
export const relu = (z) => Math.max(0, z);
export const drelu = (z) => (z > 0 ? 1 : 0);
export const leakyRelu = (z, a = 0.01) => (z > 0 ? z : a * z);
export const dleakyRelu = (z, a = 0.01) => (z > 0 ? 1 : a);
/** GELU, exactly: z·Φ(z). */
export const gelu = (z) => z * normalCdf(z);
export const dgelu = (z) => normalCdf(z) + z * normalPdf(z);

// ─── Probability ───────────────────────────────────────────────────────────────

/** The error function, to within 1.5e-7 (Abramowitz and Stegun 7.1.26). */
export function erf(x) {
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
/** Φ(z): the standard normal's cumulative probability. */
export const normalCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
/** φ(z): the standard normal's density. */
export const normalPdf = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

/** Probabilities from scores, computed stably. −Infinity scores (masked) get probability 0. */
export function softmax(z, temperature = 1) {
  const s = z.map((x) => x / temperature);
  const m = Math.max(...s.filter(Number.isFinite));
  const e = s.map((x) => (Number.isFinite(x) ? Math.exp(x - m) : 0));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / sum);
}

/** log Σ exp(z), without overflow. */
export function logSumExp(z) {
  const m = Math.max(...z);
  return m + Math.log(z.reduce((a, x) => a + Math.exp(x - m), 0));
}

/** Entropy of a distribution, in nats (log base e); pass Math.log2 as base for bits. */
export const entropy = (p, log = Math.log) => -p.reduce((a, x) => a + (x > 0 ? x * log(x) : 0), 0);

// ─── Vectors and matrices (arrays, and arrays of rows) ─────────────────────────

export const sum = (v) => v.reduce((a, b) => a + b, 0);
export const mean = (v) => sum(v) / v.length;
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const norm = (v) => Math.sqrt(dot(v, v));
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const scale = (v, k) => v.map((x) => x * k);
export const cosine = (a, b) => dot(a, b) / (norm(a) * norm(b) || 1);
export const matvec = (M, v) => M.map((row) => dot(row, v));
export const transpose = (M) => M[0].map((_, j) => M.map((row) => row[j]));
export const matmul = (A, B) => A.map((row) => transpose(B).map((col) => dot(row, col)));
export const argmax = (v) => v.reduce((best, x, i) => (x > v[best] ? i : best), 0);

// ─── Random numbers that repeat ────────────────────────────────────────────────

/**
 * A random number generator that gives the same sequence for the same seed, so a demo looks the
 * same on every visit: const rand = random(42); rand() → a number in [0, 1).
 */
export function random(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A standard normal sample, from a generator made by random(). */
export function gaussian(rand) {
  const u = Math.max(rand(), 1e-12), v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A number from a string, for seeding: random(hash('king')). */
export function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
