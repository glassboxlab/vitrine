#!/usr/bin/env node
// Turns each <src>/<name>/main.js into one self-contained <out>/<name>.html that opens with a double click.
// Usage: node build.mjs [src] [out]     Needs esbuild and three in node_modules.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [src = "exhibits", out = "docs"] = process.argv.slice(2);
const require = createRequire(join(process.cwd(), "package.json"));
const { build } = await import(pathToFileURL(require.resolve("esbuild")).href);
// Every page carries a copy of three.js, so every page also carries its full licence.
const notice = readFileSync(resolve("node_modules/three/LICENSE"), "utf8").trim();
if (!notice.includes("Permission is hereby granted") || notice.includes("--")) { console.error("Unexpected text in node_modules/three/LICENSE."); process.exit(1); }
mkdirSync(out, { recursive: true });
const names = readdirSync(src).filter(n => existsSync(join(src, n, "main.js")));
if (!names.length) { console.error(`No ${src}/<name>/main.js found.`); process.exit(1); }
for (const name of names) {
  const r = await build({ entryPoints: [join(src, name, "main.js")], bundle: true, minify: true, format: "esm", target: "es2022",
    write: false, outdir: "x", legalComments: "none", nodePaths: [resolve("node_modules")] });
  const js = r.outputFiles.find(f => f.path.endsWith(".js")).text.replaceAll("</script", "<\\/script");
  const css = r.outputFiles.find(f => f.path.endsWith(".css"))?.text ?? "";
  const html = `<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${name}</title>\n<!--\nThis page contains three.js, https://threejs.org, under this license:\n\n${notice}\n-->\n<style>${css}</style>\n<body>\n<script type="module">${js}</script>\n</body>\n</html>\n`;
  writeFileSync(join(out, name + ".html"), html);
  console.log(`${join(out, name)}.html  ${Math.round(html.length / 1024)} KB`);
}
