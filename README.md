<h1 align="center">Vitrine</h1>

<p align="center"><b>See how AI works, in glass.</b><br>Interactive 3D exhibits where the algorithm is really running, and the agent skill that builds them.</p>

<p align="center"><a href="https://glassboxlab.github.io/vitrine/"><b>Open the gallery</b></a> · <a href="#make-your-own">Make your own</a> · <a href="README_CN.md">简体中文</a></p>

<p align="center"><a href="https://glassboxlab.github.io/vitrine/"><img src="docs/img/hero.gif" width="100%" alt="Four glass cases: noise turning into a heart, three optimizers rolling down a surface, an attention head learning which drawer to open, and tokens filling eight expert tanks"></a></p>

> **Preview.** We are still testing and polishing. If something looks wrong or runs slowly, please [open an issue](https://github.com/glassboxlab/vitrine/issues) with your browser and device.

## The gallery

| Exhibit | What to look for | What is computed |
| --- | --- | --- |
| [**Diffusion: noise walks home**](https://glassboxlab.github.io/vitrine/diffusion.html) | 2,400 random dots become a heart, a knot or a box. | The exact best denoiser and DDIM steps. No network. |
| [**Three optimizers, one hill**](https://glassboxlab.github.io/vitrine/descent.html) | SGD and Adam stop in the shallow valley. Momentum rolls over the ridge into the deeper one. | The published update rules on an exact gradient. |
| [**Attention learns to look things up**](https://glassboxlab.github.io/vitrine/attention.html) | Press Train. The light goes from six drawers to one. | An attention head trained live in the page. |
| [**Mixture of experts: who gets the work?**](https://glassboxlab.github.io/vitrine/moe.html) | A random gate swamps some experts and starves others. Balancing levels them. | Top-k routing with per-expert bias balancing. |

Every page has a "What is real here" note that says what is simplified. The maths lives in small files without any graphics code ([`exhibits/*/math.js`](exhibits)), and the [tests](test/math.test.mjs) check it against finite differences, closed forms and known behaviour.

Each exhibit is one HTML file in English and Chinese. Download it, double-click it, use it offline in class.

## Make your own

Vitrine is an agent skill for Claude Code, Codex, Cursor and other agents that read `SKILL.md`.

```bash
npx skills add glassboxlab/vitrine
```

Then ask:

> Use vitrine to show how a hash table handles collisions.

> Use vitrine to show why a deep network's gradients vanish, and what residual connections change.

The skill makes the agent name the one surprise worth seeing, write and test the maths first, and only then build the case. It comes with a small three.js kit (glass, light, beams, labels, controls), a build script that packs everything into one file, and a capture script that films an exhibit for a talk or a post.

## Run it here

```bash
git clone https://github.com/glassboxlab/vitrine && cd vitrine
npm install
npm test
npm run build    # writes docs/*.html
```

## Add an exhibit

Pull requests are welcome. An exhibit needs one clear surprise, a `math.js` with a test, and an honest "What is real here" note. Ideas nobody has built yet: KV cache, speculative decoding, LoRA, backpropagation, RoPE, tokenization, k-means, the Fourier transform.

## License

MIT. Uses [three.js](https://threejs.org) (MIT).
