// One attention head that learns a lookup: six drawers, each with a letter (key) and a number (value). Given a letter,
// return its number. Q and K start random and are trained with real gradients. Loss = -log(weight on the right drawer).
import { rng, softmax } from "../../skills/vitrine/kit/random.js";

export const LETTERS = 8, SLOTS = 6, DIM = 8;

export function init(seed = 5) {
  const r = rng(seed), m = () => Array.from({ length: LETTERS }, () => Array.from({ length: DIM }, () => 0.35 * r.normal()));
  return { Q: m(), K: m(), step: 0 };
}

export const scores = (net, keys, q) =>
  keys.map(k => net.Q[q].reduce((a, v, i) => a + v * net.K[k][i], 0) / Math.sqrt(DIM));
export const weights = (net, keys, q, temp = 1) => softmax(scores(net, keys, q).map(s => s / temp));

export function lossGrad(net, keys, slot) {
  const q = keys[slot], w = weights(net, keys, q), gQ = Array(DIM).fill(0), gK = keys.map(() => Array(DIM).fill(0));
  w.forEach((p, j) => {
    const d = (p - (j === slot ? 1 : 0)) / Math.sqrt(DIM);
    for (let i = 0; i < DIM; i++) { gQ[i] += d * net.K[keys[j]][i]; gK[j][i] += d * net.Q[q][i]; }
  });
  return { loss: -Math.log(w[slot]), gQ, gK };
}

export function deal(r) {                             // six different letters, in random order
  const a = Array.from({ length: LETTERS }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, SLOTS);
}

export function train(net, r, steps = 1, lr = 0.6) {
  let total = 0;
  for (let s = 0; s < steps; s++) {
    const keys = deal(r), slot = r.int(SLOTS), { loss, gQ, gK } = lossGrad(net, keys, slot);
    total += loss;
    for (let i = 0; i < DIM; i++) net.Q[keys[slot]][i] -= lr * gQ[i];
    keys.forEach((k, j) => { for (let i = 0; i < DIM; i++) net.K[k][i] -= lr * gK[j][i]; });
    net.step++;
  }
  return total / steps;
}
