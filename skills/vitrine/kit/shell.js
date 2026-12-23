// Page furniture around an exhibit: title, one-line idea, controls, readouts, language switch.
import "./shell.css";

const q = new URLSearchParams(location.search);
let saved; try { saved = localStorage.getItem("vitrine-lang"); } catch {}
let lang = q.get("lang") || saved || (navigator.language.startsWith("zh") ? "zh" : "en");
const bound = [];
export const T = s => (typeof s === "string" ? s : s[lang] ?? s.en);
const bind = fn => { bound.push(fn); fn(); };
const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent?.appendChild(e); return e; };

export function page({ title, idea, truth, home = "index.html" }) {
  const root = el("main", "case", document.body), stage = el("div", "stage", root), card = el("section", "card", root);
  if (q.has("bare")) root.classList.add("bare");
  const top = el("div", "top", card), back = el("a", "back", top), sw = el("button", "lang", top);
  back.href = home;
  sw.onclick = () => { lang = lang === "en" ? "zh" : "en"; try { localStorage.setItem("vitrine-lang", lang); } catch {} bound.forEach(f => f()); };
  const h = el("h1", "", card), p = el("p", "idea", card), box = el("div", "controls", card), out = el("dl", "out", card), t = el("details", "truth", card);
  const ts = el("summary", "", t), tp = el("p", "", t);
  bind(() => {
    document.documentElement.lang = lang;
    document.title = T(title) + " · Vitrine";
    back.textContent = "Vitrine"; sw.textContent = lang === "en" ? "中文" : "English";
    h.textContent = T(title); p.textContent = T(idea);
    ts.textContent = T({ en: "What is real here", zh: "哪些是真算的" }); tp.textContent = T(truth);
  });
  return { stage,
    slider({ label, min, max, step, value, format = String, onInput }) {
      const l = el("label", "ctl", box), s = el("span", "", l), o = el("output", "", l), i = el("input", "", l);
      Object.assign(i, { type: "range", min, max, step, value });
      const show = () => { o.textContent = format(+i.value); };
      i.oninput = () => { show(); onInput(+i.value); };
      bind(() => { s.textContent = T(label); show(); });
      return { get value() { return +i.value; }, set value(x) { i.value = x; show(); } };
    },
    choice({ label, options, value, onPick }) {
      const w = el("div", "ctl", box), s = el("span", "", w), g = el("div", "seg", w);
      const bs = options.map(([v, name]) => { const b = el("button", "", g); b.onclick = () => { set(v); onPick(v); }; bind(() => { b.textContent = T(name); }); return [v, b]; });
      const set = v => bs.forEach(([x, b]) => b.setAttribute("aria-pressed", x === v));
      set(value); bind(() => { s.textContent = T(label); });
      return { set };
    },
    button({ label, primary, onClick }) {
      let text = label;
      const b = el("button", "btn" + (primary ? " primary" : ""), box);
      b.onclick = onClick; bind(() => { b.textContent = T(text); });
      return { set: s => { text = s; b.textContent = T(s); } };
    },
    // A named number. Returns a setter that takes a string or {en, zh}.
    readout(label, color) {
      const d = el("div", "", out), k = el("dt", "", d), v = el("dd", "", d);
      let cur = "";
      if (color) k.style.setProperty("--dot", color), k.classList.add("dot");
      bind(() => { k.textContent = T(label); v.textContent = T(cur); });
      return s => { cur = s; const t = T(s); if (v.textContent !== t) v.textContent = t; };
    },
    onLang: bind,
  };
}
export const params = q;
