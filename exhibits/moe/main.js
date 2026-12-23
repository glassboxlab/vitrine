import { room, glassBox, pool, COLORS, PALETTE, INK, THREE, ease } from "../../skills/vitrine/kit/glass.js";
import { page, params } from "../../skills/vitrine/kit/shell.js";
import { init, token, route, balance, imbalance, EXPERTS } from "./math.js";

const ui = page({
  title: { en: "Mixture of experts: who gets the work?", zh: "混合专家模型：活都派给谁？" },
  idea: { en: "A gate sends each token to a few experts. Left alone, it has favourites: some experts drown while others sit idle. Turn balancing on and watch the tanks level out.", zh: "门控把每个 token 派给少数几个专家。不管它，它就会偏心：有的专家忙不过来，有的闲着。打开「负载均衡」，看水位慢慢拉平。" },
  truth: { en: "Every token is a random vector scored by a real gate; the top-k experts win. Balancing nudges one bias per expert up or down by load, the idea DeepSeek-V3 uses instead of an extra loss. One token in four is drawn. The experts themselves do no work here, and the gate is random, not trained.", zh: "每个 token 都是随机向量，由门控真实打分，取前 k 名。负载均衡会按忙闲微调每个专家的偏置，DeepSeek-V3 就用这个思路代替额外的损失项。画面只画出四分之一的 token。这里的专家不做实际计算，门控是随机的，没有训练过。" },
});
const r = room(ui.stage, { eye: [6.4, 6.6, 13], look: [0, 1.75, 0] }), { scene } = r;
const TOK = COLORS.slice(0, 5), pos = Array.from({ length: EXPERTS }, (_, i) => [((i % 4) - 1.5) * 1.75, 0, i < 4 ? -1.35 : 1.15]), H = 1.7;
const tanks = pos.map(([x, , z], i) => {
  const g = glassBox(1.25, H, 1.25, PALETTE.sky, { glow: 0.1 }), p = pool(1.25, 1.25, PALETTE.sky, 0.3), f = new THREE.Mesh(new THREE.BoxGeometry(1.13, 1, 1.13), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.72, roughness: 0.2 }));
  g.position.set(x, H / 2 + 0.01, z); p.position.set(x, 0.01, z); f.position.set(x, 0, z); scene.add(g, p, f);
  return { g, p, f, level: 0, label: r.label([x, H + 0.2, z], "") };
});
const gate = glassBox(1.5, 0.5, 1.5, INK, { glow: 0.25, fill: 0.12 }); gate.position.set(0, 3.9, 0); scene.add(gate);
const gl = r.label([0, 4.5, 0], "");
ui.onLang(() => gl.set(({ en: "gate", zh: "门控" })[document.documentElement.lang]));
const MAXT = 260, mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.095, 3), new THREE.MeshStandardMaterial({ roughness: 0.35 }), MAXT);
mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);

let net = init(), k = 2, on = false, flying = [], due = 0, recent = [], cur = Array(EXPERTS).fill(0), seen = 0, playing = true;
const WIN = 256, load = () => { const l = Array(EXPERTS).fill(0); recent.forEach(t => t.forEach(e => l[e]++)); return l; };
function emit(fly = true) {
  const t = token(net), to = route(net, t.x, k);
  recent.push(to.map(p => p.e)); if (recent.length > WIN) recent.shift();
  to.forEach(p => { cur[p.e]++; if (fly && flying.length < MAXT) flying.push({ e: p.e, c: TOK[t.topic], t: 0, w: p.w, j: [net.r() - 0.5, net.r() - 0.5] }); });
  if (++seen % 32 === 0) { if (on) balance(net, cur); cur = Array(EXPERTS).fill(0); }
}
const setBal = v => { on = v; if (!v) net.bias.fill(0); };
ui.choice({ label: { en: "Load balancing", zh: "负载均衡" }, value: false, options: [[false, { en: "Off", zh: "关" }], [true, { en: "On", zh: "开" }]], onPick: setBal });
ui.choice({ label: { en: "Experts per token", zh: "每个 token 派给几个专家" }, value: 2, options: [1, 2, 4].map(n => [n, String(n)]), onPick: v => { k = v; recent = []; for (let i = 0; i < 160; i++) emit(false); } });
const play = ui.button({ label: { en: "Pause", zh: "暂停" }, primary: true, onClick: () => { playing = !playing; play.set(playing ? { en: "Pause", zh: "暂停" } : { en: "Play", zh: "播放" }); } });
const oB = ui.readout({ en: "Busiest expert", zh: "最忙的专家" }), oI = ui.readout({ en: "Idlest expert", zh: "最闲的专家" }), oN = ui.readout({ en: "Tokens routed", zh: "已分配 token" });
for (let i = 0; i < 160; i++) emit(false);
if (params.get("balance")) { setBal(true); for (let i = 0; i < 12000; i++) emit(false); }
const m = new THREE.Matrix4(), c = new THREE.Color(), hot = new THREE.Color(PALETTE.coral), cool = new THREE.Color(PALETTE.sky), mid = new THREE.Color(PALETTE.jade), zero = new THREE.Matrix4().makeScale(0, 0, 0);
const times = x => ({ en: `${x.toFixed(1)}× a fair share`, zh: `平均值的 ${x.toFixed(1)} 倍` });
r.frame(dt => {
  if (playing) { due += dt * 160; while (due >= 1) { emit(seen % 4 === 0); due--; } flying.forEach(p => { p.t += dt / 0.95; }); flying = flying.filter(p => p.t < 1); }
  const l = load(), fair = l.reduce((a, b) => a + b, 0) / EXPERTS || 1;
  tanks.forEach((t, i) => {
    const share = l[i] / fair; t.level += (Math.min(share / 2.6, 1) - t.level) * Math.min(1, dt * 5);
    const h = Math.max(0.02, t.level * (H - 0.1)); t.f.scale.y = h; t.f.position.y = 0.05 + h / 2;
    c.copy(share > 1.6 ? hot : share < 0.6 ? cool : mid); c.copy(t.f.material.color.lerp(c, Math.min(1, dt * 4))); t.g.material.uniforms.uColor.value.copy(c); t.p.material.uniforms.c.value.copy(c);
    t.p.strength(0.1 + 0.45 * t.level); t.label.set(`${share.toFixed(1)}×`);
  });
  for (let i = 0; i < MAXT; i++) {
    const p = flying[i]; if (!p) { mesh.setMatrixAt(i, zero); continue; }
    const s = ease(p.t), [x, , z] = pos[p.e], y = 3.7 + (0.2 + tanks[p.e].level * H - 3.7) * p.t * p.t, size = 0.6 + 0.7 * p.w;
    m.makeScale(size, size, size).setPosition(p.j[0] * 0.8 + (x - p.j[0] * 0.2) * s, y, p.j[1] * 0.8 + (z - p.j[1] * 0.2) * s); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.set(p.c));
  }
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  oB(times(imbalance(l))); oI(times(Math.min(...l) / fair)); oN(seen.toLocaleString("en"));
});
