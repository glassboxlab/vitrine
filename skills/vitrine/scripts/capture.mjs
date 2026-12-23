#!/usr/bin/env node
// Films an exhibit frame by frame. Needs playwright (with Chrome installed) and ffmpeg.
// node capture.mjs docs/moe.html out/moe.mp4 --seconds 6 --size 1280x720 [--fps 30] [--query "balance=1"] [--turn 20] [--click ".btn.primary@1.5"] [--ui]
// The output's extension picks the format: .mp4, .gif, .png or .jpg (last frame).
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [file, out, ...rest] = process.argv.slice(2);
if (!file || !out) { console.error("Usage: capture.mjs <page.html> <out.mp4|gif|png|jpg> [options]"); process.exit(1); }
const opt = (k, d) => { const i = rest.indexOf("--" + k); return i < 0 ? d : rest[i + 1]; };
const [width, height] = opt("size", "1280x720").split("x").map(Number), fps = +opt("fps", 30), still = /\.(png|jpe?g)$/.test(out);
const n = Math.max(1, Math.round(+opt("seconds", 6) * fps)), turn = (+opt("turn", 0) * Math.PI) / 180, [sel, when] = opt("click", "").split("@");
const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=" + (process.platform === "darwin" ? "metal" : "gl"), "--enable-gpu"] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: still ? 2 : 1 });
page.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
await page.goto(`${pathToFileURL(resolve(file))}?manual&lang=${opt("lang", "en")}${rest.includes("--ui") ? "" : "&bare"}&${opt("query", "")}`);
await page.waitForFunction(() => window.vitrine);
const tmp = mkdtempSync(join(tmpdir(), "vitrine-"));
for (let i = 0; i < n; i++) {
  if (sel && i === Math.round(+(when || 0) * fps)) await page.evaluate(s => document.querySelector(s).click(), sel);
  await page.evaluate(([dt, a]) => {
    const { camera, controls: { target: t }, step } = window.vitrine, x = camera.position.x - t.x, z = camera.position.z - t.z;
    camera.position.x = t.x + x * Math.cos(a) + z * Math.sin(a); camera.position.z = t.z - x * Math.sin(a) + z * Math.cos(a);
    step(dt);
  }, [1 / fps, turn / n]);
  if (!still || i === n - 1) await page.screenshot({ path: join(tmp, String(still ? 0 : i).padStart(5, "0") + ".png") });
}
await browser.close();
mkdirSync(dirname(resolve(out)), { recursive: true });
const enc = still ? [] : out.endsWith(".gif") ? ["-vf", "split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle"] : ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart"];
const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(fps), "-i", join(tmp, "%05d.png"), ...enc, out], { stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
if (r.status) process.exit(r.status || 1);
console.log(out);
