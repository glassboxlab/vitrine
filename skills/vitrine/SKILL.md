---
name: vitrine
description: Build an interactive 3D glass exhibit that explains how something works by really computing it. Use when the user asks for a vitrine, a glass exhibit, or an interactive 3D explainer of an algorithm, an AI or machine-learning idea, a data structure, a piece of maths or a physical process. Produces one self-contained HTML file that opens offline, plus films and stills for posts.
license: MIT
---

# Vitrine

One idea, one glass case, one thing to notice. The case runs the real algorithm, and what moves is its actual state.

## Before any 3D

Write down three things and check them with the user only if the request leaves them open:

1. **The surprise.** The one thing a viewer should see happen. "Momentum rolls through the shallow valley that traps the other two." If you cannot write this sentence, choose a narrower idea.
2. **The dial.** One or two controls that make the surprise appear, vanish or break. Every other control is clutter.
3. **What is real.** What the page computes, what is simplified, and what a viewer might wrongly conclude. This becomes the "What is real here" text.

## Rules

- **Compute, never script.** Numbers on screen come from the running algorithm. If a real run does not show the surprise, change the idea or the setup. Never fake the motion.
- **Maths goes in `math.js`,** with no three.js and no DOM, so it can be tested. Test it against something independent: a closed form, finite differences, a brute-force answer, or a conserved quantity.
- **Search for the opening state.** Sweep starts, seeds or settings in a script and pick one where the surprise is clear and the case is stable. State the seed in code.
- **Say the limits.** A toy says it is a toy, on the page.

## Build one

1. In the project folder run `npm install three esbuild`. Copy this skill's `kit/` into it as `kit/`.
2. Write `exhibits/<name>/math.js` and a test. Run the test before drawing anything.
3. Write `exhibits/<name>/main.js` using the kit. Read [references/kit.md](references/kit.md) for the calls and [references/look.md](references/look.md) for the look.
4. `node <skill>/scripts/build.mjs exhibits docs` writes `docs/<name>.html`, one file that opens with a double click.
5. Look at it: `node <skill>/scripts/capture.mjs docs/<name>.html out/<name>.png --seconds 3 --ui` (needs `npm install playwright`, Chrome and ffmpeg). Check wide, then `--size 390x844`.
6. Fix what you see, then film it with `--turn 15` for a slow orbit.

## Check before handing over

- Someone who only watches for five seconds can say what happened.
- The main thing is the brightest thing. Nothing important hides behind a front pane.
- Labels do not overlap at 390 px wide. Text is readable without zooming.
- Dragging a dial to either end does not break the page. If the algorithm diverges, the page says so.
- The tests pass, and the "What is real here" text is true.
