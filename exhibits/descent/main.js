import { room, glassBox, pool, ball, PALETTE, THREE } from "../../skills/vitrine/kit/glass.js";
import { page, params } from "../../skills/vitrine/kit/shell.js";
import { loss, start, optimizers } from "./math.js";

const R = 2.7, S = 1.05, Y = v => 1.75 + v * 0.62, RUN = [["sgd", "SGD", PALETTE.cobalt], ["momentum", "Momentum", PALETTE.coral], ["adam", "Adam", PALETTE.jade]];
const ui = page({
  title: { en: "Three optimizers, one hill", zh: "三个优化器，同一座山" },
  idea: { en: "SGD, Momentum and Adam start at the same point and roll by their real update rules. Click the surface to drop them somewhere else.", zh: "SGD、Momentum、Adam 从同一点出发，按各自真实的更新公式往下走。点一下曲面，换个地方重新放。" },
  truth: { en: "The surface is a formula with an exact gradient. Every step is the published update rule. Only the height is scaled for display. Real networks have millions of dimensions, so who wins here does not say who wins there.", zh: "曲面是一个公式，梯度是精确求导。每一步都是论文里的更新公式，只有显示高度做了缩放。真实网络有上百万个维度，这里谁赢不代表那里谁赢。" },
});
const { scene, ...r } = room(ui.stage, { eye: [6.2, 8.8, 12.2], look: [0, 1.3, 0] });
const box = glassBox(2 * R * S + 0.3, 3.1, 2 * R * S + 0.3, "#7f93b8", { glow: 0, fill: 0.0 });
box.position.y = 1.56; scene.add(box);

// the glass sheet, with contour lines cut by the shader
const N = 150, geo = new THREE.PlaneGeometry(2 * R * S, 2 * R * S, N, N).rotateX(-Math.PI / 2), pos = geo.attributes.position, f = new Float32Array(pos.count);
for (let i = 0; i < pos.count; i++) { f[i] = loss(pos.getX(i) / S, pos.getZ(i) / S); pos.setY(i, Y(f[i])); }
geo.setAttribute("f", new THREE.BufferAttribute(f, 1)); geo.computeVertexNormals();
const sheet = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false,
  vertexShader: "attribute float f; varying float F; varying vec3 n,v; void main(){ F=f; n=normal; v=cameraPosition-position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `varying float F; varying vec3 n,v;
  void main(){ float h=clamp((F+1.55)/3.,0.,1.); vec3 c=mix(vec3(.12,.08,.72),mix(vec3(.0,.5,1.),mix(vec3(.5,.25,1.),vec3(1.,.3,.45),smoothstep(.62,1.,h)),smoothstep(.3,.7,h)),smoothstep(0.,.35,h));
  c=pow(c,vec3(1.6)); float k=F*9.,l=1.-smoothstep(.0,1.4,abs(fract(k-.5)-.5)/fwidth(k)); vec3 N=normalize(n); float s=abs(dot(N,normalize(v))),spec=pow(max(dot(reflect(-normalize(v),N),normalize(vec3(-.4,.8,.4))),0.),40.);
  gl_FragColor=vec4(mix(c,vec3(1.),spec*.7+(1.-s)*.15),mix(.5+.3*(1.-s),1.,l*.8)+spec*.3);
  #include <colorspace_fragment>
  }` }));
scene.add(sheet);
const glowPool = pool(5, 5, "#6a7dff", 0.22, 1.6); glowPool.position.y = 0.01; scene.add(glowPool);

const MAX = 1500, P = (s, up = 0.13) => new THREE.Vector3(s.x * S, Y(loss(s.x, s.y)) + up, s.y * S);
const runners = RUN.map(([key, name, color]) => {
  const b = ball(0.12, color), g = new THREE.BufferGeometry();
  scene.add(b);
  const trail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color })); scene.add(trail);
  return { key, color, b, trail, path: [], out: ui.readout(name, color) };
});
let lr = 10 ** -1.1, from = [-2.1, -2.4], playing = true, acc = 0, n = 0;
const steps = ui.readout({ en: "Steps", zh: "步数" });
const inside = s => Math.abs(s.x) < R && Math.abs(s.y) < R;
function redraw(a) {
  if (a.path.length < 2) { a.trail.visible = false; return; }
  a.trail.visible = true; a.trail.geometry.dispose();
  const every = Math.max(1, Math.floor(a.path.length / 160)), pts = a.path.filter((_, i) => i % every === 0 || i === a.path.length - 1);
  a.trail.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), Math.min(pts.length * 2, 320), 0.034, 8);
}
function reset() { n = 0; acc = 0; for (const a of runners) { a.s = start(...from); a.path = [P(a.s, 0.05)]; a.b.position.copy(P(a.s)); redraw(a); } show(); }
function show() { steps(String(n)); for (const a of runners) a.out(inside(a.s) ? loss(a.s.x, a.s.y).toFixed(3) : { en: "left the map", zh: "冲出地图" }); }
function step() {
  if (n >= MAX) return;
  n++;
  for (const a of runners) if (inside(a.s)) { a.s = optimizers[a.key](a.s, lr); if (!inside(a.s)) continue; const p = P(a.s, 0.05); if (p.distanceTo(a.path.at(-1)) > 0.02) { a.path.push(p); a.dirty = true; } }
}
ui.slider({ label: { en: "Learning rate", zh: "学习率" }, min: -3, max: -0.3, step: 0.05, value: Math.log10(lr), format: v => (10 ** v).toPrecision(2), onInput: v => { lr = 10 ** v; reset(); } });
const play = ui.button({ label: { en: "Pause", zh: "暂停" }, primary: true, onClick: () => { playing = !playing; play.set(playing ? { en: "Pause", zh: "暂停" } : { en: "Play", zh: "播放" }); } });
ui.button({ label: { en: "Start over", zh: "重来" }, onClick: reset });
r.onPick([sheet], h => { from = [h.point.x / S, h.point.z / S]; reset(); });
reset();
if (params.has("at")) { for (let i = 0; i < +params.get("at"); i++) step(); playing = false; play.set({ en: "Play", zh: "播放" }); }

r.frame((dt) => {
  if (playing) { acc += dt * 26; while (acc >= 1) { step(); acc--; } }
  for (const a of runners) { if (a.dirty) { redraw(a); a.dirty = false; } if (inside(a.s)) a.b.position.lerp(P(a.s), playing ? 0.5 : 1); }
  show();
});
