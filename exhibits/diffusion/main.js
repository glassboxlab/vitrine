import { room, glassBox, pool, PALETTE, INK, THREE } from "../../skills/vitrine/kit/glass.js";
import { page, params } from "../../skills/vitrine/kit/shell.js";
import { STEPS, time, schedule, noise, dataset, ddimRange } from "./math.js";

const N = 2400, S = 1.02, C = 1.95;
const ui = page({
  title: { en: "Diffusion: noise walks home", zh: "扩散模型：噪声自己走回家" },
  idea: { en: "2,400 random dots. At every step each dot asks: which training points could I have come from? Then it moves a little that way.", zh: "2400 个随机点。每走一步，每个点都问自己：我最可能是哪个训练点加噪声变来的？然后朝那边挪一点。" },
  truth: { en: "This uses the exact best denoiser, which has a closed form when the training set is finite, and real DDIM steps. The catch: a perfect denoiser can only give back its training points. Image models make new pictures because their network is not perfect.", zh: "这里用的是精确的最优去噪器（训练集有限时有解析公式）和真实的 DDIM 步骤。有意思的是：完美的去噪器只会还原训练数据，图像模型能画出新图，正是因为网络并不完美。" },
});
const r = room(ui.stage, { eye: [4.2, 3.2, 13], look: [0, 1.75, 0] }), { scene } = r;
const glass = glassBox(4.1, 3.7, 3.5, PALETTE.violet, { glow: 0.15, fill: 0.02 }); glass.position.y = 1.86; scene.add(glass);
const light = pool(4.1, 3.5, PALETTE.violet, 0.3, 1.5); light.position.y = 0.01; scene.add(light);
const dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.036, 1), new THREE.MeshStandardMaterial({ roughness: 0.4 }), N);
dots.castShadow = true; dots.frustumCulled = false; scene.add(dots);
const ghost = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: INK, size: 0.022, transparent: true, opacity: 0.4 }));
ghost.visible = false; scene.add(ghost);

let part = null, shape = params.get("shape") || "heart", data, frames, at = 0, playing = true, seed = 7, hold = 0;
const m = new THREE.Matrix4(), c = new THREE.Color(), cA = new THREE.Color(PALETTE.violet), cB = new THREE.Color(PALETTE.coral), cC = new THREE.Color(PALETTE.amber);
const place = (x, i, o) => [x[3 * i] * S, C + x[3 * i + 1] * S, x[3 * i + 2] * S];
function load() {
  data = dataset(shape); frames = [noise(N, seed)]; part = null;
  ghost.geometry.dispose(); ghost.geometry = new THREE.BufferGeometry();
  ghost.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(data.length).map((_, i) => data[i] * S + (i % 3 === 1 ? C : 0)), 3));
  at = 0; hold = 0.7;
}
// computes frames ahead of the playhead, for at most `ms` per call, so the page never freezes
function work(ms) {
  const stop = performance.now() + ms;
  while (frames.length <= STEPS && performance.now() < stop) {
    const i = frames.length - 1;
    part ??= { out: new Float32Array(3 * N), done: 0 };
    const to = Math.min(N, part.done + 100);
    ddimRange(frames[i], part.out, data, time(i), time(i + 1), part.done, to);
    part.done = to;
    if (to === N) { frames.push(part.out); part = null; }
  }
}
function draw() {
  const last = frames.length - 1, seen = Math.min(at, last), k = Math.min(Math.floor(seen), Math.max(last - 1, 0)), w = seen - k;
  const a = frames[k], b = frames[Math.min(k + 1, last)], end = frames.length > STEPS ? frames[STEPS] : b;
  for (let i = 0; i < N; i++) {
    const p = place(a, i), q = place(b, i);
    m.makeTranslation(...p.map((v, j) => v + (q[j] - v) * w)); dots.setMatrixAt(i, m);
    c.copy(cA).lerp(end[3 * i + 1] > 0 ? cC : cB, Math.min(1, (seen / STEPS) ** 1.5 * 1.15)); dots.setColorAt(i, c);
  }
  dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
  const u = time(seen); bar.value = at; sig(`${Math.round(schedule(u).s ** 2 * 100)}%`);
}
ui.choice({ label: { en: "Training shape", zh: "训练数据的形状" }, value: shape, options: [["heart", { en: "Heart", zh: "爱心" }], ["knot", { en: "Knot", zh: "绳结" }], ["box", { en: "Box", zh: "盒子" }]], onPick: v => { shape = v; load(); resume(true); } });
const bar = ui.slider({ label: { en: "Denoising step", zh: "去噪步数" }, min: 0, max: STEPS, step: 0.1, value: 0, format: v => `${Math.round(v)} / ${STEPS}`, onInput: v => { at = v; resume(false); draw(); } });
const play = ui.button({ label: { en: "Pause", zh: "暂停" }, primary: true, onClick: () => { if (at >= STEPS) at = 0; resume(!playing); } });
const resume = v => { playing = v; play.set(v ? { en: "Pause", zh: "暂停" } : { en: "Play", zh: "播放" }); };
ui.button({ label: { en: "New noise", zh: "换一批噪声" }, onClick: () => { seed++; load(); resume(true); } });
const see = ui.button({ label: { en: "Show training points", zh: "显示训练点" }, onClick: () => { ghost.visible = !ghost.visible; see.set(ghost.visible ? { en: "Hide training points", zh: "隐藏训练点" } : { en: "Show training points", zh: "显示训练点" }); } });
const sig = ui.readout({ en: "Noise left", zh: "剩余噪声" });
ui.readout({ en: "Training points", zh: "训练点数量" })("1,300");
load();
if (params.has("at")) { at = +params.get("at"); work(Infinity); resume(false); }
draw();
r.frame(dt => {
  const behind = at > frames.length - 1;
  work(7);
  if (!playing) { if (behind) draw(); return; }
  if (hold > 0) { hold -= dt; if (at >= STEPS && hold <= 0) { at = 0; hold = 0.6; } draw(); return; }
  at = Math.min(STEPS, frames.length - 1, at + dt * 13); draw();
  if (at >= STEPS) hold = 3;
});
