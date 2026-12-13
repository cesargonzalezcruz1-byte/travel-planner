// Spanish (Mexico) for the family: chosen per phone (More > Idioma, or Trip Setup), saved as tp.lang.
// The app is written in English; this translates what's on screen after it's drawn: exact phrases (ES below)
// and phrases with numbers or names in them (PAT below). Text people typed (activity names, notes) isn't in the
// lists, so it stays as written. Dates use Spanish day and month names (set in app.js).
import { ES, PAT } from "./i18n-es.js";

export const LANG = (() => { try { return localStorage.getItem("tp.lang") === "es" ? "es" : "en"; } catch (e) { return "en"; } })();
export function setLang(l) { try { localStorage.setItem("tp.lang", l === "es" ? "es" : "en"); } catch (e) { /* ignore */ } location.reload(); }

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE", "PRE"]);
const ATTRS = ["placeholder", "title", "aria-label"];
const miss = (window.__i18nMiss = new Set()), made = new Set();
const COLLECT = /[?&]collect\b/.test(location.search);

// one piece of text -> Spanish (or null when there's nothing to change)
export function tr(s) {
  if (!s) return null;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
  if (!core || !/[A-Za-z]/.test(core)) return null;
  if (made.has(core)) return null;   // already Spanish
  let out = ES[core];
  if (out === undefined && /^[A-Z][^,]*(, [A-Z][^,]*)*$/.test(core)) {   // country names ("United States, Mexico")
    const parts = core.split(", "), c = countries(); if (parts.every((x) => c[x])) out = parts.map((x) => c[x]).join(", ");
  }
  if (out === undefined && core.startsWith("· ")) { const r = tr(core.slice(2)); if (r !== null) out = "· " + r; }
  if (out === undefined && core.includes(" · ")) {   // "Day 7 of 30 · Tulum · Travellers": each piece on its own
    const parts = core.split(" · "), done = parts.map((x) => (x.trim() ? tr1(x) : x));
    if (done.some((x, k) => x !== parts[k])) out = done.join(" · ");
  } else if (out === undefined) {
    for (const [re, f] of PAT) { const x = core.match(re); if (x) { out = typeof f === "function" ? f(...x.slice(1)) : core.replace(re, f); break; } }
  }
  if (out === undefined || out === core) { if (COLLECT) miss.add(core); return null; }
  made.add(out.trim());
  return m[1] + out + m[3];
}
// a text, translated if we know it (for alerts, toasts, confirm boxes)
export const T = (s) => (LANG === "es" ? tr(String(s)) ?? s : s);

// English country name -> Spanish, from the browser's own list
let CC = null;
function countries() {
  if (CC) return CC; CC = {};
  try { const en = new Intl.DisplayNames(["en"], { type: "region" }), es = new Intl.DisplayNames(["es-MX"], { type: "region" }), A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (const a of A) for (const b of A) { const c = a + b, n = en.of(c); if (n && n !== c && !/Unknown/i.test(n)) CC[n] = es.of(c); } } catch (e) { /* ignore */ }
  return CC;
}
const tr1 = (x) => { const t = tr(x); return t === null ? x : t; };   // a piece: translated, or as it was

function walk(node) {
  if (node.nodeType === 3) {
    const p = node.parentNode; if (!p || SKIP.has(p.nodeName) || p.closest?.("[data-noi18n]")) return;
    const t = tr(node.nodeValue); if (t !== null) node.nodeValue = t; return;
  }
  if (node.nodeType !== 1 || /^(SCRIPT|STYLE|CODE|PRE)$/.test(node.nodeName) || node.closest("[data-noi18n]")) return;
  for (const a of ATTRS) if (node.hasAttribute(a)) { const t = tr(node.getAttribute(a)); if (t !== null) node.setAttribute(a, t); }
  if (node.nodeName === "INPUT" || node.nodeName === "TEXTAREA") return;
  for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
}

export function startI18n() {
  if (LANG !== "es") return;
  document.documentElement.lang = "es-MX";
  walk(document.body);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") walk(m.target);
      else if (m.type === "attributes") walk(m.target);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  if (COLLECT) window.__i18nList = () => [...miss].sort();
  const _alert = window.alert, _confirm = window.confirm, _prompt = window.prompt;
  window.alert = (s) => _alert(T(s)); window.confirm = (s) => _confirm(T(s)); window.prompt = (s, d) => _prompt(T(s), d);
}
