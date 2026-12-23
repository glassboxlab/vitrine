import { room, glassBox, pool, beam, ball, solid, COLORS, PALETTE, INK, THREE } from "../../skills/vitrine/kit/glass.js";
import { page, params } from "../../skills/vitrine/kit/shell.js";
import { rng } from "../../skills/vitrine/kit/random.js";
import { init, weights, train, deal, SLOTS } from "./math.js";

const ABC = "ABCDEFGH";
const ui = page({
  title: { en: "Attention learns to look things up", zh: "注意力是怎么学会查东西的" },
  idea: { en: "Six drawers, each with a letter outside and a number inside. The head gets a letter and must fetch its number. At first it looks everywhere. Press Train.", zh: "六个抽屉，外面贴字母，里面放数字。给它一个字母，它要取出对应的数字。一开始它到处乱看。点「训练」看看。" },
  truth: { en: "This is one attention head with random starting weights, trained in this page by gradient descent. Beam width is the softmax weight. Nothing is scripted. It is far smaller than a head in a language model.", zh: "这是一个随机初始化的注意力头，就在这个页面里用梯度下降训练。光束粗细就是 softmax 权重，没有预先写好的动画。它比语言模型里的注意力头小得多。" },
});
const r = room(ui.stage, { eye: [1.6, 6, 14.5], look: [0, 1.1, 0.6] }), { scene } = r;
const X = i => (i - (SLOTS - 1) / 2) * 1.22, eyeAt = new THREE.Vector3(0, 1.0, 2.35);
const back = Array.from({ length: SLOTS }, (_, i) => {
  const g = glassBox(1, 2.1, 1, PALETTE.cobalt), p = pool(1, 1, PALETTE.cobalt, 0.3), b = beam(PALETTE.cobalt), pill = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), solid(PALETTE.cobalt, { transparent: true, opacity: 0.9 }));
  g.position.set(X(i), 1.06, -1); p.position.set(X(i), 0.01, -1); pill.position.set(X(i), 0.1, -1); pill.castShadow = true;
  scene.add(g, p, b, pill);
  return { g, p, b, pill, w: 0, letter: r.label([X(i), 2.55, -1], "", "big"), pct: r.label([X(i), -0.02, -0.12], "", "dim") };
});
const eye = glassBox(1.15, 1.15, 1.15, INK, { glow: 0.2 }); eye.position.set(0, 0.6, 2.9); scene.add(eye);
const ask = ball(0.3, INK); ask.position.set(0, 0.6, 2.9); scene.add(ask);
const pe = pool(1.15, 1.15, INK, 0.22); pe.position.set(0, 0.01, 2.9); scene.add(pe);
const askL = r.label([1.55, 0.5, 2.9], "");

let net = init(), rand = rng(9), keys = deal(rand), vals = keys.map((_, i) => (i * 7 + 3) % 10), slot = 3, training = false, temp = 1, avg = Math.log(SLOTS), acc = 0;
function restart() { net = init(); rand = rng(9); avg = Math.log(SLOTS); setTrain(false); }
function paint() {
  back.forEach((d, i) => { const c = COLORS[keys[i] % COLORS.length]; d.g.tint(c); d.pill.material.color.set(c); d.b.material.color.set(c); d.p.material.uniforms.c.value.set(c); d.letter.set(`${ABC[keys[i]]} <span style="color:#5b667c;font-weight:500">= ${vals[i]}</span>`); });
  const c = COLORS[keys[slot] % COLORS.length]; ask.material.color.set(c); eye.tint(c);
}
const btn = ui.button({ label: { en: "Train", zh: "训练" }, primary: true, onClick: () => setTrain(!training) });
const setTrain = v => { training = v; btn.set(v ? { en: "Pause training", zh: "暂停训练" } : { en: "Train", zh: "训练" }); };
ui.button({ label: { en: "Forget everything", zh: "全部忘掉" }, onClick: restart });
ui.button({ label: { en: "Shuffle drawers", zh: "打乱抽屉" }, onClick: () => { keys = deal(rand); vals = keys.map(() => rand.int(10)); slot = rand.int(SLOTS); paint(); } });
ui.slider({ label: { en: "Softmax temperature", zh: "Softmax 温度" }, min: 0.2, max: 4, step: 0.1, value: 1, format: v => v.toFixed(1), onInput: v => { temp = v; } });
const oStep = ui.readout({ en: "Training steps", zh: "训练步数" }), oLoss = ui.readout({ en: "Average loss", zh: "平均损失" }), oGuess = ui.readout({ en: "Weight on the right drawer", zh: "落在正确抽屉的权重" });
r.onPick(back.map(d => d.g), h => { slot = back.findIndex(d => d.g === h.object); paint(); });
if (params.has("at")) avg = train(net, rand, +params.get("at"));
paint();
const to = new THREE.Vector3(), snap = params.has("at");
r.frame((dt, t) => {
  if (training) { acc += dt * 60; while (acc >= 1) { avg = 0.98 * avg + 0.02 * train(net, rand, 1); acc--; } if (net.step >= 3000) setTrain(false); }
  const w = weights(net, keys, keys[slot], temp);
  back.forEach((d, i) => {
    d.w += (w[i] - d.w) * (snap ? 1 : Math.min(1, dt * 9));
    d.b.set(eyeAt, to.set(X(i), 1.0, -0.5), 0.012 + 0.16 * d.w, 0.18 + 0.7 * d.w);
    d.g.glow(d.w); d.p.strength(0.12 + 0.6 * d.w); d.pill.scale.y = 0.05 + 1.7 * d.w; d.pill.position.y = 0.06 + d.pill.scale.y / 2;
    d.pct.set(`${Math.round(d.w * 100)}%`);
  });
  ask.position.y = 0.6 + 0.04 * Math.sin(t * 2);
  oStep(net.step.toLocaleString("en")); oLoss(avg.toFixed(2)); oGuess(`${Math.round(w[slot] * 100)}%`);
  askL.set(({ en: "asking for ", zh: "正在找 " })[document.documentElement.lang] + ABC[keys[slot]]);
});
