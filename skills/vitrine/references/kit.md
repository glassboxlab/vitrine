# The kit

`kit/glass.js` (3D), `kit/shell.js` (page furniture), `kit/random.js` (seeded numbers).

```js
import { room, glassBox, pool, ball, beam, solid, ease, PALETTE, COLORS, INK, THREE } from "../../kit/glass.js";
import { page, params } from "../../kit/shell.js";
import { rng, softmax } from "../../kit/random.js";

const ui = page({ title: { en: "…", zh: "…" }, idea: { en: "…" }, truth: { en: "…" } });   // plain strings work too
const r = room(ui.stage, { eye: [6, 6, 12], look: [0, 1.5, 0] });

const box = glassBox(1, 2, 1, PALETTE.cobalt);     // width, height, depth, colour
box.position.set(0, 1.01, 0);                      // the floor is y = 0
const light = pool(1, 1, PALETTE.cobalt, 0.3);     // coloured light on the floor under it
light.position.y = 0.01;
r.scene.add(box, light);

const value = ui.readout("Loss");
ui.slider({ label: "Speed", min: 0, max: 1, step: 0.01, value: 0.5, format: v => v.toFixed(2), onInput: v => {} });
r.frame((dt, seconds) => { box.glow(0.5); value("0.12"); });
```

| Call | What it does |
| --- | --- |
| `room(el, { eye, look, zoom })` | Scene, camera, light, floor. Returns `scene`, `camera`, `label`, `onPick`, `frame`. |
| `r.label([x,y,z], html, cls)` | Text pinned to a point. `cls`: `big`, `dim`. Has `.set(html)` and a movable `.pos`. Never pass it untrusted text. |
| `r.onPick(meshes, hit => …)` | Click on a mesh. Ignores camera drags. |
| `glassBox(w,h,d,color)` | Clear box. `.glow(0..1)`, `.fill(0..1)`, `.tint(color)`. |
| `pool(w,d,color,strength,soft)` | Light on the floor. `.strength(x)`. |
| `beam(color)` | `.set(from, to, width, alpha)`; make width carry a number. |
| `ball(r,color)`, `solid(color)` | Solid things inside the glass. For hundreds, use `THREE.InstancedMesh`. |
| `ui.slider`, `ui.choice`, `ui.button`, `ui.readout` | Controls and live numbers. |
| `params` | URL parameters. Support `?at=N` to open at step N; it makes stills repeatable. |

`?lang=zh`, `?bare` (no text panel) and `?manual` (frames driven by `capture.mjs`) work on every page.
