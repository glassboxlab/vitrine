// The Vitrine look: edge-lit acrylic on a pale plinth. Clear faces, saturated glowing edges, coloured light on the floor.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export { THREE };

export const PALETTE = { cobalt: "#2454ff", coral: "#ff4f38", amber: "#ffab00", jade: "#00a878", violet: "#8b45f5", sky: "#14a9e8", rose: "#f0458c", lime: "#6fbf1f" };
export const INK = "#1c2333";
export const COLORS = Object.values(PALETTE);

// A room with camera, light and floor.
export function room(el, { eye = [6, 5, 8], look = [0, 1, 0], zoom = 1, floor = 0, size = 40 } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) {
    el.innerHTML = '<p class="nogl">This exhibit needs WebGL. Turn on hardware acceleration, or try another browser.<br>这个展品需要 WebGL。请打开浏览器的硬件加速，或换一个浏览器。</p>';
    throw e;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), bg = new THREE.Color("#e9edf2");
  scene.background = bg;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, enablePan: false, maxPolarAngle: 1.5, minDistance: 5, maxDistance: 30 });
  controls.target.set(...look);
  scene.add(new THREE.HemisphereLight("#ffffff", "#c6cfdb", 1.9));
  const sun = new THREE.DirectionalLight("#fff6e8", 1.7);
  sun.position.set(-5, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size * 2), new THREE.ShadowMaterial({ color: "#2a3550", opacity: 0.2 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = floor;
  ground.receiveShadow = true;
  scene.add(ground);

  const labels = [], v = new THREE.Vector3(), dir = new THREE.Vector3(...eye).sub(controls.target);
  let W = 1, H = 1, touched = false, onFrame = null;
  controls.addEventListener("start", () => { touched = true; });
  function resize() {
    W = el.clientWidth; H = el.clientHeight;
    renderer.setSize(W, H);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (!touched) camera.position.copy(dir).multiplyScalar((camera.aspect < 1.3 ? 1.3 / camera.aspect : 1) ** 0.85 / zoom).add(controls.target);
  }
  new ResizeObserver(resize).observe(el);
  resize();

  const api = { scene, camera, controls, renderer, el,
    frame(fn) { onFrame = fn; },                // fn(dt, seconds) runs before every drawn frame
    // An HTML label pinned to a 3D point: sharp text, any language.
    label(pos, text = "", cls = "") {
      const d = document.createElement("div");
      d.className = "tag " + cls;
      d.innerHTML = text;
      el.appendChild(d);
      const l = { el: d, pos: new THREE.Vector3(...pos), set: t => { if (d.innerHTML !== t) d.innerHTML = t; } };
      labels.push(l);
      return l;
    },
    // Calls fn(hit) when one of the meshes is clicked, not when the camera is dragged.
    onPick(meshes, fn) {
      const ray = new THREE.Raycaster(), p = new THREE.Vector2(), c = renderer.domElement;
      let down = [0, 0];
      const at = e => { const r = c.getBoundingClientRect(); p.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(p, camera); return ray.intersectObjects(meshes, false)[0]; };
      c.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
      c.addEventListener("pointerup", e => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) { const h = at(e); if (h) fn(h); } });
      c.addEventListener("pointermove", e => { if (!e.buttons) c.style.cursor = at(e) ? "pointer" : "grab"; });
    },
  };
  let last = performance.now(), clock = 0;
  const draw = dt => {
    clock += dt;
    onFrame?.(dt, clock);
    controls.update();
    renderer.render(scene, camera);
    for (const l of labels) {
      v.copy(l.pos).project(camera);
      l.el.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * W}px,${((1 - v.y) / 2) * H}px)`;
      l.el.style.visibility = v.z < 1 ? "visible" : "hidden";
    }
  };
  // ?manual hands the clock to capture.mjs, so films come out smooth however slow the machine is
  if (new URLSearchParams(location.search).has("manual")) window.vitrine = { step: draw, camera, controls };
  else renderer.setAnimationLoop(now => { draw(Math.min((now - last) / 1000, 0.05)); last = now; });
  return api;
}

const glassVS = `varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const glassFS = `uniform vec3 uColor; uniform vec3 uHalf; uniform float uGlow; uniform float uFill; varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 d = uHalf - abs(vP);                                   // distance to each pair of faces
  float lo = min(d.x, min(d.y, d.z)), hi = max(d.x, max(d.y, d.z)), mid = d.x + d.y + d.z - lo - hi;
  float w = fwidth(mid) + 1e-5, t = 0.022;
  float rim = 1. - smoothstep(t - w, t + w, mid);             // the lit edge
  float halo = exp(-mid * 9.) * .55;                          // light bleeding into the sheet
  float fr = pow(1. - abs(dot(normalize(vN), normalize(vV))), 3.);
  float sheen = smoothstep(.55, 1., fract((vP.x + vP.y * .7 + vP.z * .4) * .33 + .2)) * .07;
  vec3 c = mix(uColor, vec3(1.), fr * .45 + sheen * 3.);
  float a = clamp(uFill + sheen + fr * .28 + halo * (.55 + uGlow) + rim * (.72 + uGlow * .28), 0., 1.);
  gl_FragColor = vec4(mix(c, uColor * (1. + uGlow * .25), rim), a);
  #include <colorspace_fragment>
}`;

// A clear box with lit edges. glow 0..1 brightens it, fill 0..1 makes the faces more opaque.
export function glassBox(w, h, d, color, { glow = 0.3, fill = 0.07 } = {}) {
  const mat = new THREE.ShaderMaterial({ vertexShader: glassVS, fragmentShader: glassFS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uHalf: { value: new THREE.Vector3(w / 2, h / 2, d / 2) }, uGlow: { value: glow }, uFill: { value: fill } } });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.glow = x => { mat.uniforms.uGlow.value = x; };
  m.fill = x => { mat.uniforms.uFill.value = x; };
  m.tint = c => { mat.uniforms.uColor.value.set(c); };
  return m;
}

// Coloured light that a piece of acrylic throws on the floor.
export function pool(w, d, color, strength = 0.35, soft = 0.7) {
  const W = w + soft * 2, D = d + soft * 2;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { c: { value: new THREE.Color(color) }, s: { value: strength }, z: { value: new THREE.Vector4(W, D, w / 2, d / 2) }, f: { value: soft } },
    vertexShader: "varying vec2 q; uniform vec4 z; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying vec2 q; uniform vec4 z; uniform vec3 c; uniform float s,f; void main(){ float r = length(max(abs(q) - z.zw + f*.25, 0.)); float a = 1. - smoothstep(0., f, r); gl_FragColor = vec4(c, a*a*s);\n#include <colorspace_fragment>\n}" });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  m.strength = x => { mat.uniforms.s.value = x; };
  return m;
}

// Solid things that live inside the glass.
export const solid = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.05, ...opts });

export function ball(r, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), solid(color));
  m.castShadow = true;
  return m;
}

// A light beam between two points; set(a, b, width, alpha) moves it.
export function beam(color) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true), mat), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  m.set = (a, b, width, alpha = 1) => {
    d.subVectors(b, a);
    m.position.addVectors(a, b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(up, d.clone().normalize());
    m.scale.set(width, d.length(), width);
    mat.opacity = alpha;
    m.visible = alpha > 0.01;
  };
  return m;
}

export const ease = x => x * x * (3 - 2 * x);
