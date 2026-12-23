// Diffusion sampling with the exact denoiser. For a finite training set the best possible denoiser has a closed
// form: a softmax-weighted average of the training points. No network, no approximation of the score.
import { rng } from "../../skills/vitrine/kit/random.js";

export const STEPS = 60;

// variance-preserving cosine schedule: x_t = a * x_0 + s * noise, a^2 + s^2 = 1. u runs from 1 (noise) to 0 (data).
export function schedule(u) {
  const a = Math.cos(Math.min(u, 0.995) * Math.PI / 2);
  return { a, s: Math.sqrt(1 - a * a) };
}

// noise level before step i: the steps get finer towards the end, so the last one starts almost clean
export const time = i => (1 - i / STEPS) ** 1.6;

export function denoise(px, py, pz, data, a, s) {
  const n = data.length / 3, k = 1 / (2 * Math.max(s * s, 1e-6));
  let best = Infinity;
  const d = denoise.buf && denoise.buf.length >= n ? denoise.buf : (denoise.buf = new Float64Array(n));
  for (let i = 0; i < n; i++) {
    const dx = px - a * data[3 * i], dy = py - a * data[3 * i + 1], dz = pz - a * data[3 * i + 2];
    d[i] = (dx * dx + dy * dy + dz * dz) * k;
    if (d[i] < best) best = d[i];
  }
  let W = 0, x = 0, y = 0, z = 0;
  for (let i = 0; i < n; i++) {
    const e = d[i] - best;
    if (e > 30) continue;
    const w = Math.exp(-e);
    W += w; x += w * data[3 * i]; y += w * data[3 * i + 1]; z += w * data[3 * i + 2];
  }
  return [x / W, y / W, z / W];
}

// one deterministic DDIM step for every particle
export function ddim(x, data, u0, u1) {
  const out = new Float32Array(x.length);
  ddimRange(x, out, data, u0, u1, 0, x.length / 3);
  return out;
}

// the same step for particles from..to only, so a page can spread the work over several frames
export function ddimRange(x, out, data, u0, u1, from, to) {
  const p = schedule(u0), q = schedule(u1);
  for (let i = 3 * from; i < 3 * to; i += 3) {
    const h = denoise(x[i], x[i + 1], x[i + 2], data, p.a, p.s);
    for (let j = 0; j < 3; j++) out[i + j] = q.a * h[j] + q.s * (x[i + j] - p.a * h[j]) / p.s;
  }
}

export function noise(n, seed = 7) {
  const r = rng(seed), x = new Float32Array(3 * n);
  for (let i = 0; i < x.length; i++) x[i] = r.normal();
  return x;
}

const curves = {
  knot(t) { const a = 2 * Math.PI * t, r = 1 + 0.42 * Math.cos(3 * a); return [r * Math.cos(2 * a), r * Math.sin(2 * a), 0.5 * Math.sin(3 * a)]; },
  // the implicit heart surface, found by bisection along evenly spread directions
  heart(t) { const y = 1 - 2 * t, g = 2399.963 * t * 0.7, q = Math.sqrt(1 - y * y), d = [q * Math.cos(g), y, q * Math.sin(g)];
    const f = k => { const [X, Y, Z] = d.map(c => c * k), a = X * X + Y * Y + 2.25 * Z * Z - 1; return a ** 3 - X * X * Y ** 3 - 0.1125 * Z * Z * Y ** 3; };
    let lo = 0, hi = 2; for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; if (f(k) < 0) lo = k; else hi = k; }
    return d.map((c, i) => c * lo * 1.32 - (i === 1 ? 0.08 : 0)); },
  box(t, v, r) { const e = r.int(12), s = 2 * t - 1, i = e & 1 ? 1 : -1, j = e & 2 ? 1 : -1, ax = Math.floor(e / 4), p = [s, i, j];
    return [p[ax], p[(ax + 1) % 3], p[(ax + 2) % 3]]; },
};
export const shapes = Object.keys(curves);

export function dataset(shape, n = 1300, seed = 3) {
  const r = rng(seed), d = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    const p = curves[shape]((i + r()) / n, 2 * r() - 1, r);
    for (let j = 0; j < 3; j++) d[3 * i + j] = p[j] + 0.02 * r.normal();
  }
  return d;
}
