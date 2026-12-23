// Mixture-of-experts routing. Each token goes to the top-k experts by gate score. A random gate has favourites, so some
// experts are swamped. Bias balancing nudges a per-expert bias after every batch: down if overloaded, up if idle.
import { rng, softmax } from "../../skills/vitrine/kit/random.js";

export const EXPERTS = 8, DIM = 6, TOPICS = 5;

export function init(seed = 11) {
  const r = rng(seed), vec = k => Array.from({ length: DIM }, () => k * r.normal());
  return { gate: Array.from({ length: EXPERTS }, () => vec(1)), topics: Array.from({ length: TOPICS }, () => vec(1)),
    bias: Array(EXPERTS).fill(0), r };
}

export function token(net) {
  const topic = net.r.int(TOPICS);
  return { topic, x: net.topics[topic].map(v => v + 0.55 * net.r.normal()) };
}

export function route(net, x, k) {
  const s = net.gate.map((g, e) => g.reduce((a, v, i) => a + v * x[i], 0) + net.bias[e]);
  const top = s.map((v, e) => [v, e]).sort((a, b) => b[0] - a[0]).slice(0, k).map(p => p[1]);
  const w = softmax(top.map(e => s[e] - net.bias[e]));         // the bias chooses experts; it does not weight them
  return top.map((e, i) => ({ e, w: w[i] }));
}

export function balance(net, load, rate = 0.12) {
  const mean = load.reduce((a, b) => a + b, 0) / load.length;
  net.bias = net.bias.map((b, e) => b + rate * Math.sign(mean - load[e]));
}

export function batch(net, k, n = 64) {
  const load = Array(EXPERTS).fill(0), tokens = [];
  for (let i = 0; i < n; i++) { const t = token(net); t.to = route(net, t.x, k); t.to.forEach(p => load[p.e]++); tokens.push(t); }
  return { load, tokens };
}

// busiest expert relative to a perfectly even split: 1 is ideal
export function imbalance(load) {
  const total = load.reduce((a, b) => a + b, 0);
  return total ? (Math.max(...load) * load.length) / total : 1;
}
