import test from "node:test";
import assert from "node:assert/strict";
import { rng, softmax } from "../skills/vitrine/kit/random.js";
import * as D from "../exhibits/descent/math.js";
import * as F from "../exhibits/diffusion/math.js";
import * as A from "../exhibits/attention/math.js";
import * as M from "../exhibits/moe/math.js";

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("softmax sums to 1 and survives large scores", () => {
  const p = softmax([1000, 999, -1000]);
  near(p.reduce((a, b) => a + b), 1, 1e-12); assert.ok(p[0] > p[1]);
});

test("descent: gradient matches finite differences", () => {
  const r = rng(1), h = 1e-5;
  for (let i = 0; i < 50; i++) {
    const x = 5 * r() - 2.5, y = 5 * r() - 2.5, [gx, gy] = D.grad(x, y);
    near(gx, (D.loss(x + h, y) - D.loss(x - h, y)) / (2 * h), 1e-6);
    near(gy, (D.loss(x, y + h) - D.loss(x, y - h)) / (2 * h), 1e-6);
  }
});

test("descent: every optimizer ends lower than it began, near a flat point", () => {
  for (const [name, step] of Object.entries(D.optimizers)) {
    let s = D.start(-0.4, 2.1); const f0 = D.loss(s.x, s.y);
    for (let i = 0; i < 3000; i++) s = step(s, 0.02);
    assert.ok(D.loss(s.x, s.y) < f0 - 0.5, name);
    assert.ok(Math.hypot(...D.grad(s.x, s.y)) < 1e-2, name);
  }
});

test("adam: the first step has length lr in each coordinate", () => {
  const s = D.optimizers.adam(D.start(0.3, -1.1), 0.05);
  near(Math.abs(s.x - 0.3), 0.05, 1e-6); near(Math.abs(s.y + 1.1), 0.05, 1e-6);
});

test("diffusion: the denoiser is the posterior mean", () => {
  const data = new Float32Array([1, 0, 0, -1, 0, 0]), { a, s } = F.schedule(0.5), x = 0.3;
  near(F.denoise(x, 0, 0, data, a, s)[0], Math.tanh(a * x / (s * s)), 1e-6);     // closed form for two points
});

test("diffusion: samples land on the training set, for every shape", () => {
  for (const shape of F.shapes) {
    const data = F.dataset(shape, 300); let x = F.noise(60);
    for (let i = 0; i < F.STEPS; i++) x = F.ddim(x, data, F.time(i), F.time(i + 1));
    for (let i = 0; i < x.length; i += 3) {
      let m = Infinity;
      for (let j = 0; j < data.length; j += 3) m = Math.min(m, Math.hypot(x[i] - data[j], x[i + 1] - data[j + 1], x[i + 2] - data[j + 2]));
      assert.ok(m < 0.01, `${shape} ${m}`);
    }
  }
});

test("diffusion: a step computed in pieces equals the whole step", () => {
  const data = F.dataset("knot", 200), x = F.noise(50), whole = F.ddim(x, data, 0.6, 0.5), out = new Float32Array(150);
  for (const [a, b] of [[0, 7], [7, 31], [31, 50]]) F.ddimRange(x, out, data, 0.6, 0.5, a, b);
  assert.deepEqual(out, whole);
});

test("moe: imbalance of an empty load is defined", () => assert.equal(M.imbalance([0, 0, 0]), 1));

test("attention: gradients match finite differences", () => {
  const net = A.init(), keys = [3, 1, 7, 0, 5, 2], slot = 2, h = 1e-5, { gQ, gK } = A.lossGrad(net, keys, slot);
  const num = (row, i) => { const v = row[i]; row[i] = v + h; const a = A.lossGrad(net, keys, slot).loss; row[i] = v - h; const b = A.lossGrad(net, keys, slot).loss; row[i] = v; return (a - b) / (2 * h); };
  for (let i = 0; i < A.DIM; i++) { near(gQ[i], num(net.Q[7], i), 1e-7); keys.forEach((k, j) => near(gK[j][i], num(net.K[k], i), 1e-7)); }
});

test("attention: starts near a guess and learns the lookup", () => {
  const net = A.init(), r = rng(9), acc = () => { const q = rng(4); let ok = 0; for (let i = 0; i < 300; i++) { const k = A.deal(q), s = q.int(A.SLOTS), w = A.weights(net, k, k[s]); ok += w[s] === Math.max(...w); } return ok / 300; };
  assert.ok(acc() < 0.6);
  A.train(net, r, 2000);
  assert.ok(acc() > 0.98, String(acc()));
});

test("moe: every token gets k different experts with weights that sum to 1", () => {
  const net = M.init();
  for (const k of [1, 2, 4]) for (const t of M.batch(net, k, 40).tokens) {
    assert.equal(new Set(t.to.map(p => p.e)).size, k); near(t.to.reduce((a, p) => a + p.w, 0), 1, 1e-12);
  }
});

test("moe: bias balancing evens out the load", () => {
  const avg = net => { const s = Array(M.EXPERTS).fill(0); for (let i = 0; i < 20; i++) M.batch(net, 2).load.forEach((v, e) => s[e] += v); return M.imbalance(s); };
  const net = M.init(), before = avg(net);
  for (let i = 0; i < 300; i++) M.balance(net, M.batch(net, 2).load);
  const after = avg(net);
  assert.ok(before > 1.7 && after < 1.35, `${before} -> ${after}`);
});
