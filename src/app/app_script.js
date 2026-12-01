const DATA = __DATA__;
// Utopia comes first wherever the houses are listed, and is the default wherever one is needed
DATA.rental_houses.sort((a, b) => (b.id === "utopia") - (a.id === "utopia"));
const HOUSES = DATA.rental_houses;
const SECTIONS = DATA.sections;

/* ---------- when something breaks. The lists are written to this browser at every change, so an error never costs data:
   the page says so in a small note (with the way back to the start page, or a reload), and the error is kept for the
   Control room. Noise from the browser itself (a share that was cancelled, a resize warning) is let go. ---------- */
const LS_ERR = "accam-errors-v1", ERR_SKIP = /ResizeObserver loop|^Script error\.?$|AbortError|NotAllowedError|share (was )?cancel|The user aborted|Load failed|Failed to fetch|NetworkError/i;
let errLast = 0;
function errText(e) { try { const x = e && e.reason !== undefined ? e.reason : e; return String((x && (x.message || x.name)) || x || "").replace(/\s+/g, " ").slice(0, 200); } catch (_) { return ""; } }
function errNote(e, where) {
  const m = errText(e); if (!m || ERR_SKIP.test(m)) return;
  let view = ""; try { view = app.view || ""; } catch (_) {}
  const rec = { t: Date.now(), m, w: String(where || "").slice(0, 120), view, v: (typeof window !== "undefined" && window.AC_BUILD) || "" };
  try { const list = JSON.parse(localStorage.getItem(LS_ERR) || "[]"); list.push(rec); localStorage.setItem(LS_ERR, JSON.stringify(list.slice(-20))); } catch (_) {}
  try { stats.errs = (stats.errs || 0) + 1; stats.err = { t: rec.t, m, view }; statsDirty = true; } catch (_) {}   // counted for the Control room (once the counters exist)
  if (typeof console !== "undefined") console.error("[AC Cam List]", m, where || "");
  if (rec.t - errLast < 15000 || typeof document === "undefined" || !document.body || !document.createElement) return;   // one note at a time
  errLast = rec.t; errShow();
}
function errShow() {
  const old = document.getElementById("errNote"); if (old) old.remove();
  const n = document.createElement("div"); n.id = "errNote"; n.className = "err-note"; n.setAttribute("role", "alert");
  n.innerHTML = `<p><b>Something went wrong.</b> Your lists are safe.</p><div><button type="button" class="btn sm" data-e="home">Start page</button><button type="button" class="btn sm primary" data-e="reload">Reload</button></div><button type="button" class="x" data-e="close" aria-label="Close">×</button>`;
  n.addEventListener("click", ev => {
    const k = ev.target.closest("[data-e]")?.dataset.e; if (!k) return;
    n.remove();
    if (k === "reload") { try { lsSave(); } catch (_) {} location.reload(); }
    else if (k === "home") { try { app.view = "home"; render(); window.scrollTo(0, 0); } catch (_) { location.reload(); } }
  });
  document.body.appendChild(n);
}
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("error", e => errNote(e.error || e.message, e.filename ? `${String(e.filename).split("/").pop()}:${e.lineno}` : ""));
  window.addEventListener("unhandledrejection", e => errNote(e, "promise"));
}

/* ---------- ND and ND Grad sets (Ofir, 23.11): the filters of one kind and size ("Tiffen NDF 4X5.6 – 03", "– 06" ...) show as one
   row, "Tiffen NDF 4X5.6 Set", and the densities are chosen inside it. A full ND set is 0.3 to 2.1, a Grad set 0.3, 0.6, 0.9: those
   start chosen; the house's other densities (0.1, 1.0, 2.4 ...) can be added. A house that lists one filter for all its densities
   (Fitussi's "NDF 4X5.65") gets the standard ones to choose from ---------- */
const ND_STD = { nd: ["0.3", "0.6", "0.9", "1.2", "1.5", "1.8", "2.1"], ndg: ["0.3", "0.6", "0.9"] };
const ND_RX = /\s*[–-]\s*(\d+(?:\.\d+)?)\s*$/;
const ND_MID = /^(.*?\b(?:ir)?ndg?|.*?\bgrad)\s+((?:0|1|2)\.\d)\b(?!\d)(.*)$/i;   // "... ND 0.6 Filter", "... IRND 1.2", "... ND Grad 0.3 Soft"
const ND_DENS = /\b(?:ir)?ndg?\s+[0-2]\.\d\b|\bgrad\s+[0-2]\.\d\b/i;
const ndLabel = t => { const v = /^0\d$/.test(t) ? +("0." + t[1]) : parseFloat(t); return isFinite(v) ? v.toFixed(1) : t; };   // "03" and "0.3": 0.3
const ND_MEMBER = new Map();   // a single density's catalog id -> its set's id (lists made before the sets still find the filter)
for (const h of HOUSES) for (const c of h.categories) for (const s of c.subcategories) {
  const kind = /^nd$|^ndg$/.test(s.id) && c.id === "filters" ? s.id : null; if (!kind) continue;
  const fam = new Map(), out = [];
  for (const it of s.items) {
    if (/variable|vario|fader|\bvnd\b/i.test(it.name)) { out.push(it); continue; }
    // the density at the end ("– 03"), or inside the name as Diff-e-rent writes it ("4x5.65" Tiffen ND 0.6 Filter", "Vaxis IRND 1.2")
    const m = it.name.match(ND_RX), m2 = false;   // Diff-e-rent's "ND 0.6" singles stay single, in density folders (Ofir, 26.11)
    if (!m && !m2) { if (!ND_DENS.test(it.name) && !/coral|colou?r|\d\/\d/i.test(it.name) && /\b\d+(?:\.\d+)?\s*["”]?\s*x\s*\d/i.test(it.name)) { it.ndset = ND_STD[kind].map(d => ({ d })); it.ndstd = ND_STD[kind]; } out.push(it); continue; }
    const key = m ? it.name.replace(ND_RX, "").trim() : (m2[1] + " " + m2[3]).replace(/\s+filter\s*$/i, "").replace(/(\d)["”]\s*x/i, "$1x").replace(/\s+/g, " ").trim(), fk = flatKey(key.replace(/["”″]/g, ""));
    if (!fam.has(fk)) { const set = { key, items: [] }; fam.set(fk, set); out.push(set); }
    fam.get(fk).items.push(it);
  }
  s.items = out.map(x => {
    if (!x.items) return x;
    if (x.items.length < 2) return x.items[0];
    const m0 = x.items[0], id = m0.id.split(":")[0] + ":ndset-" + flatKey(x.key);
    const ndset = x.items.map(it => ({ d: ndLabel((it.name.match(ND_RX) || it.name.match(ND_MID))[ND_RX.test(it.name) ? 1 : 2]), id: it.id, sku: it.sku || "", name: it.name, url: it.url || "" })).sort((a, b) => parseFloat(a.d) - parseFloat(b.d));
    x.items.forEach(it => ND_MEMBER.set(it.id, id));
    const set = { ...m0, id, name: x.key + " Set", ndset, ndstd: ND_STD[kind].filter(d => ndset.some(n => n.d === d)) };
    delete set.sku; delete set.url; delete set.site_name;
    return set;
  });
}
function flatKey(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
/* a house that has a camera has its cards (Ofir, 26.11): a card type its cameras record on that the catalog doesn't list gets a
   generic card in Media, so the cards suggestion and the packages always have one to offer */
const CARD_SIZE = { "Codex Compact Drive": "1TB", "AXS": "1TB", "SxS": "128GB", "RED Mini-Mag": "512GB", "DJI PROSSD": "1TB", "CFexpress Type B": "512GB",
  "microSD": ["8GB", "16GB", "32GB", "64GB", "128GB", "256GB"] };   // the size(s) a generic card is written with (Ofir, 26.11); a list makes one card per size
const CARD_NAME = { "Codex Compact Drive": "Codex Compact Drive", "AXS": "AXS Memory Card", "RED Mini-Mag": "RED Mini-Mag", "DJI PROSSD": "DJI PROSSD", "SSD": "SSD Drive", "P2 / expressP2": "P2 Card" };
for (const h of HOUSES) {
  const media = h.categories.flatMap(c => c.subcategories).find(s => s.id === "media"); if (!media) continue;
  const have = new Set(media.items.map(it => it.group)), need = [];
  for (const c of h.categories) for (const s of c.subcategories) for (const it of s.items) for (const t of (it.camera && !it.camera.film && it.camera.media) || []) if (!have.has(t) && !need.includes(t)) need.push(t);
  for (const t of need) {
    const sz = [].concat(CARD_SIZE[t] || "");
    sz.forEach((s, i) => media.items.push({ id: h.id + ":card-" + flatKey(t) + (i ? "-" + flatKey(s) : ""), name: (CARD_NAME[t] || t + " Card") + (s ? " " + s : ""), brand: "Generic", section: (media.items[0] || {}).section || "media", group: t, generic: true }));
    if (media.groups && !media.groups.includes(t)) media.groups.push(t);
  }
}

/* ---------- catalog index ---------- */
const ITEM = new Map();
let LENS_NAMES = null;  // catalog lenses by name, for list lines matched by name (made on first use)
// the catalogs as scraped, kept untouched; the user's edits are layered on top by applyCatalog()
const BASE = new Map(), BITEM = new Map(), BLOC = new Map();
let ord = 0;
for (const h of HOUSES) {
  BASE.set(h.id, h.categories.map(c => ({ ...c, subcategories: c.subcategories.map(s => ({ ...s, items: s.items.slice() })) })));
  for (const c of h.categories) for (const s of c.subcategories) for (const it of s.items) {
    BITEM.set(it.id, it); BLOC.set(it.id, { c: c.id, s: s.id, ord });
    ITEM.set(it.id, { it, h, c, s, ord: ord++ });
  }
}
const houseById = id => HOUSES.find(h => h.id === id);
const catCount = c => (c.direct ? c.direct.items.length : 0) + c.subcategories.reduce((b, s) => b + s.items.length, 0);
const houseCount = h => h.categories.reduce((a, c) => a + catCount(c), 0);

/* ---------- helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const norm = s => String(s || "").toLowerCase();
const flat = s => norm(s).replace(/[^a-z0-9]/g, "");
function hl(text, q) {
  if (!q) return esc(text);
  const i = norm(text).indexOf(q);
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
}
const CHEV_R = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
const ARCH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="17" height="4.5" rx="1.5"/><path d="M5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5M10 12.5h4"/></svg>`;
const BOOK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>`;
const CHEV = `<svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>`;
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function parseDate(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
function fmtDate(s) { const p = parseDate(s); return p ? `${p.d} ${MONTHS[p.m - 1]} ${p.y}` : ""; }
/* dates in the sent document: DD.MM.YY, always two digits each */
function fmtDoc(s) { const p = parseDate(s); return p ? `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${String(p.y).slice(2)}` : ""; }
function fmtShort(s) { const p = parseDate(s); return p ? `${p.d}.${p.m}.${String(p.y).slice(2)}` : ""; }
function fmtRange(a, b) {
  const pa = parseDate(a), pb = parseDate(b);
  if (!pa) return "";
  if (!pb || a === b) return fmtDate(a);
  if (pa.y === pb.y && pa.m === pb.m) return `${pa.d}–${pb.d} ${MONTHS[pa.m - 1]} ${pa.y}`;
  if (pa.y === pb.y) return `${pa.d} ${MONTHS[pa.m - 1]} – ${pb.d} ${MONTHS[pb.m - 1]} ${pa.y}`;
  return `${fmtDate(a)} – ${fmtDate(b)}`;
}
function daysBetween(a, b) {
  const pa = parseDate(a), pb = parseDate(b || a);
  if (!pa || !pb) return 0;
  const n = Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86400000) + 1;
  return n > 0 ? n : 0;
}
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clampQ = v => Math.max(0, Math.min(999, Math.floor(Number(v) || 0)));
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  if (undoFn) hideUndo();  // one message at a time at the bottom
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 2600);
}
/* undo: something just deleted can be taken back for a few seconds, from a quiet card at the bottom
   ("Removed ARRI Alexa Mini · Undo") with a thin line running down the time left; what comes back glows for a moment */
const UNDO_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>`;
const UNDO_MS = 8000;
let undoFn = null, undoT = 0;
function undoable(verb, what, fn) {
  const u = document.getElementById("undoBar"); if (!u) return;
  const t = document.getElementById("toast"); if (t) t.hidden = true;
  undoFn = fn; buzz("warn");
  // just a small faded undo arrow in the bottom corner, with a thin ring running down the seconds left
  const label = `Undo: ${verb.toLowerCase()} ${what || ""}`.trim();
  u.innerHTML = `<span class="sr">${esc(verb)} ${esc(what || "")}</span><button class="ub-btn" type="button" data-act="undo" aria-label="${esc(label)}" title="${esc(label)}">${UNDO_ICON}<svg class="ub-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16.5"/></svg></button>`;
  u.classList.toggle("over-dock", !!document.querySelector(".dock:not([hidden]), .navbar:not([hidden])"));
  u.hidden = false; u.classList.remove("in"); void u.offsetWidth; u.classList.add("in");
  clearTimeout(undoT); undoT = setTimeout(hideUndo, UNDO_MS);
}
function hideUndo() {
  undoFn = null; clearTimeout(undoT);
  const u = document.getElementById("undoBar"); if (!u || !u.classList) return;
  u.classList.remove("in"); setTimeout(() => { if (!u.classList.contains("in")) u.hidden = true; }, 220);
}
/* what came back glows softly, so you see where it is */
function flashBack(sel) {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  (typeof requestAnimationFrame === "function" ? requestAnimationFrame : f => f())(() => document.querySelectorAll(sel).forEach(el => { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }));
}
/* a list's lines as they are now, to put back */
function snapItems(p) {
  const id = p.id, items = clone(p.items), ok = clone(p.clashOk);
  return () => {
    const q = findProd(id); if (!q) return;
    const back = Object.keys(items).filter(k => !q.items[k] || JSON.stringify(q.items[k]) !== JSON.stringify(items[k]));
    q.items = items; q.clashOk = ok; touch(q); rerenderKeepScroll();
    if (back.length) flashBack(back.map(k => `li.line[data-line="${CSS.escape(k)}"]`).join(","));
  };
}
/* productions about to be deleted (with their 2nd Units), to put back where they were */
function snapProds(ids) {
  const before = app.productions.slice(), beforeIds = new Set(before.map(x => x.id)), home = app.view === "home";
  return () => {
    const now = new Set(app.productions.map(x => x.id));
    const back = before.filter(x => !now.has(x.id));
    app.productions = [...before.filter(x => now.has(x.id) || back.includes(x)), ...app.productions.filter(x => !beforeIds.has(x.id))];
    back.forEach(x => touch(x));
    if (home || app.view === "home") rerenderKeepScroll(); else render();
    if (back.length) flashBack(back.map(x => `.prod-card[data-id="${CSS.escape(x.id)}"]`).join(","));
  };
}

/* a lens's name without what its spec line already says (mount, stop, format, squeeze, the set's focal list),
   so it fits on one line: "Viltrox Epic 50mm T2 1.33x Full-Frame Anamorphic Lens PL Mount" -> "Viltrox Epic 50mm" */
const MOUNT_TOK = "(?:ARRI\\s+)?(?:L?PL|EF|E|RF|L|M|MFT|LPL)";
function lensShortName(it, sp) {
  const full = it.name || "";
  if (!sp) return full;
  let n = " " + full.replace(/(\d)\s+Mm\b/g, "$1mm").replace(/(?<![\w.\/])(\d+)\s+Lens(?:es)?\s+(Set|Kit)\b/gi, "$1-Lens $2") + " ";
  // brackets: drop mount and focus-scale notes inside, keep anything else ("Silver Flare")
  n = n.replace(/\(([^()]*)\)/g, (m, inner) => {
    const rest = inner.split(/\s*,\s*/).filter(x => x && !new RegExp("^" + MOUNT_TOK + "(?:\\s*[/\\\\]\\s*" + MOUNT_TOK + ")*(?:[- ]Mount)?$", "i").test(x.trim()) && !/^feet$/i.test(x.trim()));
    return rest.length ? "(" + rest.join(", ") + ")" : "";
  });
  n = n.replace(new RegExp("[\\s-]*\\b" + MOUNT_TOK + "(?:\\s*[/\\\\]\\s*" + MOUNT_TOK + ")*[- ]Mount\\b", "gi"), " ")   // PL/EF/E Mount, LPL-Mount
       .replace(/\bfor Sony E\b/gi, " ").replace(/\bLens-LPL\b/gi, "Lens").replace(/\sPL(?=\s+(?:Set|Kit)\b)/g, " ")
       .replace(/\s-\s*\d+(?:\.\d+)?(?:\s*,\s*\d+(?:\.\d+)?)+\s*mm\s*\/?\s*(?:All\b)?/gi, " ");                  // "- 18, 25, 35mm/ All"
  if (sp.label) n = n.replace(/\bT\d+(?:\.\d+)?\/(?=\d+(?:\.\d+)?mm)/g, "").replace(/\/T\d+(?:\.\d+)?(?=\s|$)/g, " ")   // Cooke "T2/65mm", Alura "15.5-45/T2.8"
       .replace(/\s\bT\s?\/?\s?\d+(?:\.\d+)?(?:\s*[-–/]\s*T?\d+(?:\.\d+)?)*(?=[\s,)]|$)/g, " ")
       .replace(/\s\bf\s?\/\s?\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?(?=[\s,)]|$)/gi, " ")
       .replace(/\s\bF\d+(?:\.\d+)?(?=\s|$)/g, " ").replace(/\s1:\d+(?:\.\d+)?(?=\s|$)/g, " ");
  if (sp.cov) n = n.replace(/\s(?:Full[- ]Frame|FF|Super ?35|S35)(?=[\s,)]|$)/gi, " ");
  if (sp.squeeze) n = n.replace(new RegExp("\\s" + sp.squeeze.replace(/[.]/g, "\\.").replace(/x$/i, "") + "[xX](?=\\s|$)", "g"), " ");
  if (sp.ana) n = n.replace(/\sAnamorphic(?=\s|$)/gi, " ");
  n = n.replace(/\s(?:ARRI\s)?L?PL(?=\s*$)/, " ").replace(/\sLens(?=\s|$)/g, " ").replace(/\s{2,}/g, " ").replace(/\s*\/\s*(?=\/|$)/g, " ").replace(/\s[-–,/]+\s*$/, " ").replace(/\(\s*\)/g, "").replace(/\s{2,}/g, " ").trim();
  return n.length >= 6 ? n : full;
}
/* the name in pieces that stay whole; a line may break only before a size ("50mm", '7"'), a bracket,
   a joiner ("&", "/", "with") or a generic word (Lens, Set, Kit), never inside a two-word name */
const BREAK_BEFORE = /^(?:\d+(?:\.\d+)?(?:[-–]\d+(?:\.\d+)?)?(?:mm|"|''|”|in|inch|wh|gb|tb)|\(|&|\+|\/|[-–]|with|w\/|for|lens|lenses|set|kit)$/i;
function nameHtml(text, q, tail = "") {   // tail: something kept to the last word (the product page globe)
  const t = String(text || "").split(/\s+/).filter(Boolean), units = [];
  for (let i = 0; i < t.length; i++) {
    const brk = i > 0 && BREAK_BEFORE.test(t[i].replace(/[,.;:]$/, "")) && !/^(?:&|\+|\/|[-–]|with|w\/|for)$/i.test(t[i - 1])
      && !(i === t.length - 1 && /^(?:set|kit|lens|lenses)$/i.test(t[i]));  // never leave "Set" alone on a line
    if (!units.length || brk) units.push([t[i]]); else units[units.length - 1].push(t[i]);
  }
  return units.map((u, i) => { const w = u.slice(); if (w.length > 1 && w[w.length - 1].length <= 4) w.splice(-2, 2, w[w.length - 2] + "\u00a0" + w[w.length - 1]); return `<span class="u${/^\d+(?:\.\d+)?[-–]\d+(?:\.\d+)?mm$/i.test(w.join(" ")) ? " zr" : ""}">${hl(w.join(" "), q)}${i === units.length - 1 ? tail : ""}</span>`; }).join(" ");
}
/* a lens set on one flowing line, each lens with its stop: "18 T2.9 • 25 T2.1 • 35 T2.1 …" (the set name already says how many); hi marks the focal length being searched */
/* one lens of a set by its focal length; a zoom in a kit of zooms by its range (Laowa Ranger: 16–30, 28–75, 75–180) */
const perMM = x => x.z ? `${fmtN(x.z[0])}–${fmtN(x.z[1])}` : fmtN(x.f);
function perHtml(per, hi, around, cf) {
  if (!per || !per.length) return "";
  // around: only the lenses next to the one you looked for (a set of 12 stays on one line)
  let list = per, pre = "", post = "";
  if (around != null) { const i = Math.max(0, per.findIndex(x => x.f === hi)), a = Math.max(0, i - around), b = Math.min(per.length, i + around + 1); list = per.slice(a, b); pre = a > 0 ? "… " : ""; post = b < per.length ? " …" : ""; }
  return `<span class="lens-line${cf ? " cf" : ""}">${cf ? `<span class="ll-h">CF</span>` : ""}${pre}${list.map(x => `<span class="ll${x.f === hi ? " on" : ""}"><b>${esc(perMM(x))}</b>${x.label ? " " + esc(x.label) : ""}${x.mod ? ` <i class="ll-cf" title="Close focus">${esc(x.mod)}</i>` : ""}</span>`).join(`<span class="sep" aria-hidden="true"> • </span>`)}${post}</span>`;
}
/* a set lens by lens as a small table, like the Lens Cards: the same three rows in every set, focal length, stop and close focus
   (a figure not known: a dash).
   At most 6 lenses a row; a bigger set in even rows (8: 4 + 4), the columns lined up from row to row */
function perTableHtml(per, hi) {   // hi: the focal length looked for (Find a lens), its column marked
  if (!per || !per.length) return "";
  const n = per.length, rows = Math.ceil(n / 6), k = Math.ceil(n / rows);
  let out = "";
  for (let r = 0; r < rows; r++) {
    const part = per.slice(r * k, r * k + k), pad = k - part.length;
    // a row of the table: its label, a cell a lens (every other one shaded), empty cells where a shorter last row ends; the next rows' first line ruled off
    const line = (cls, head, val, first) => { const top = first && r ? " top" : "";
      return `<span class="lt-h r-${cls}${top}">${head}</span>` + part.map((x, i) => `<span class="${cls} r-${cls}${i % 2 ? " z" : ""}${hi != null && x.f === hi ? " on" : ""}${top}">${esc(val(x))}</span>`).join("") + `<span class="${cls} r-${cls} pad${top}"></span>`.repeat(pad); };
    out += line("mm", "MM", perMM, true) + line("t", "T", x => (x.label || "").replace(/^T\s*/i, "") || "–") + line("cf", "CF", x => x.mod || "–");
  }
  return `<span class="lt-row"><span class="lt" style="--k:${k}" title="Lens by lens: focal length, stop, close focus">${out}</span></span>`;
}
/* ---------- specs: lens coverage, camera sensor ---------- */
const COV_LABEL = { FF: "Full frame", LF: "Large format", S35: "Super 35", "APS-C": "APS-C / S35", S16: "Super 16", MFT: "MFT", MF: "Medium format", "2/3": '2/3" B4' };
const COV_RANK = { "2/3": 0, S16: 1, MFT: 2, "APS-C": 3, S35: 3, FF: 4, LF: 4, MF: 5 };
/* the line under an item's name. The SKU shows only in the gear list (o.sku), or when it's what you searched for */
function specsHtml(it, extra, o = {}) {
  if (!it) return "";
  const out = [];
  if (it.sku && (o.sku || (o.q && norm(it.sku).includes(o.q)))) out.push(`<span class="sku">${hl(it.sku, o.q || "")}</span>`);
  if (extra) out.push(`<span>${esc(extra)}</span>`);
  let per = "";
  if (it.lens) {
    const L = it.lens, e = ITEM.get(it.id), sp = lensSpec(it, e && e.s.id);
    if (L.coverage) out.push(`<span class="cov">${esc(L.coverage)}</span>`);
    const md = lensMod(it, sp), set = !!(sp && sp.per), perStops = set && sp.per.some(x => x.label);
    // a single lens: its stop with the tags. A set: every lens's stop and close focus in its table (the same three rows in every set)
    if (!set) { if (L.stop) out.push(`<span>${esc(L.stop)}</span>`); else if (sp && sp.label) out.push(`<span>${esc(sp.label)}</span>`); }
    if (sp) { const m = sp.mounts.filter(x => x !== "Other"); if (m.length) out.push(`<span>${esc(m.join("/"))}</span>`); }
    if (L.focals && !(sp && sp.per) && !/\d\s*mm/i.test(lensShortName(it, sp))) out.push(`<span>${esc(L.focals)}</span>`);
    if (L.squeeze) out.push(`<span>${esc(L.squeeze)} anamorphic</span>`);
    if (L.note && !perStops) out.push(`<span>${esc(L.note)}</span>`);
    else if (L.note && !/standard speed/i.test(L.note)) out.push(`<span>${esc(L.note)}</span>`);
    if (md && md.one && !set) out.push(`<span class="mod" title="Close focus">CF ${esc(modText(md))}</span>`);
    { const fd = frontOf(it, sp); if (fd) out.push(`<span class="fd${fd.need ? " adapt" : ""}" title="Front diameter ${esc(fd.words)}${fd.need ? ` · bigger than a standard ${MB_STD} mm matte box: ${MB_NEED}` : ""}">${fd.text}${fd.need ? ` · ${MB_SHORT}` : ""}</span>`); }
    if (set) per = perTableHtml(sp.per.map(x => ({ ...x, label: x.label || L.stop || "", mod: md ? md.per ? md.per[x.f] || "" : md.one ? modText(md) : "" : "" })));
  }
  if (it.camera) out.push(`<span class="cov">${esc(it.camera.sensor === "fixed" ? "Fixed lens" : it.camera.sensor)}</span>`);
  if (o.link && out.length) out.push(o.link);  // the product page globe ends the line
  return (out.length ? `<span class="specs">${out.join("")}</span>` : "") + per;
}

/* ---------- state ---------- */
/* the earlier ready-made camera rules (batteries, memory cards). New users start with none and make their own defaults;
   lists that already have these keep them until they're deleted in Settings */
const DEFAULT_RULES = [];
const app = {
  productions: [],
  settings: { favorites: {}, rules: DEFAULT_RULES.map(r => ({ ...r })), mediaSeeded: true, updatedAt: 0 },
  view: "home",           // home | form | production | settings
  pid: null, formFor: null,
  tab: "add",             // add | fav | list
  q: "", cat: "all",
  open: new Set(["camera_accessories/general"]),
  editing: null,
  editCat: false,         // Add Gear in edit mode: rename and move catalog items
  storage: "local",
};
const cur = () => app.view === "prep" ? pcCur() : app.view === "notes" ? ntCur() : app.view === "browse" ? app.browseP : app.view === "mcalc" ? mcCur() : app.view === "lensfind" ? lensSolo() : app.view === "favs" ? favSolo() : app.view === "cams" || app.view === "camprint" ? camCur() : app.view === "lenscard" ? lcCur() : app.productions.find(p => p.id === app.pid);
// the Media Calculator on its own works on a list that is never kept, in the rental house picked last
/* the Media Calculator works on one list, or on none (any camera, from every catalog). The choice is kept: the list picked last,
   or at first the production worked on most recently */
/* the tools' list pickers (Media Calculator, Multicam, Lens Cards, Prep Checklist): one row a production, and only one with gear in it
   (in either unit); an empty list has nothing to offer there */
const hasGear = x => !!x && Object.values(x.items || {}).some(l => lineQty(l) > 0);
const prodHasGear = x => { const m = mainOf(x); return hasGear(m) || hasGear(unit2Of(m)); };
const pickable = x => !!x && !isArchived(x) && prodHasGear(x);
const mcLists = () => app.productions.filter(x => !isArchived(x) && !(x.mainOf && findProd(x.mainOf)) && prodHasGear(x)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
function mcListId() { const k = app.settings.mcList; if (k === "none") return ""; if (k && pickable(findProd(k))) return k; const l = mcLists()[0]; return l ? l.id : ""; }
function mcCur() { const id = mcListId(); if (id) return findProd(id); if (!app.mcP) app.mcP = { id: "mc", browse: true, name: "", houseId: "any", items: {} }; return app.mcP; }
const mcHouseOf = (p, e) => p.houseId === "any" ? e.h.id : p.houseId;  // with no list, each camera's cards come from its own catalog  // browsing a catalog: a list that is never kept

/* ---------- the user's catalog edits ----------
   Per rental house: renamed items and headings, items moved elsewhere, the user's own categories, subcategories
   and items, and the order of categories and subcategories. A subcategory is known by its key "home/id" (the
   category it was made in, then its id) and keeps that key when it is dragged into another category. */
const NO_EDITS = { items: {}, heads: {} };
/* the catalog everyone starts from: the app's sorting plus the owner's own edits (headings, moves, items, order, closed manufacturers).
   Notes, favorites and battery rules are not part of it. */
const STARTER = /*STARTER*/null || { catalog: {}, closedBrands: {}, catColors: {} };
const clone = o => JSON.parse(JSON.stringify(o || {}));
const editKey = e => JSON.stringify(Object.entries(e || {}).filter(([, v]) => v && (Array.isArray(v) ? v.length : typeof v === "object" ? Object.keys(v).length : true)).sort((a, b) => a[0] < b[0] ? -1 : 1));
/* the catalog for everyone (Ofir, 26.11): the maker publishes his catalog edits of a house (Settings → Catalog for everyone), and every
   user's app lays them under the user's own edits. SHARED keeps the last published layer of each house, also offline */
const LS_SHARED = "accam-shared-v1";
let SHARED = (() => { try { return JSON.parse(localStorage.getItem(LS_SHARED) || "null") || {}; } catch (e) { return {}; } })();   // house id -> { data, at, prevAt }
const MERGED = new Map();
const EDIT_DICTS = ["heads", "subMoves", "subOrder", "groupOrder", "itemOrder", "groups", "brandSplit", "flat", "brandOrder", "hidden", "looseAt"];
const sameJ = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* the published layer S under the user's U. B is the catalog the user started from (STARTER): what in U is still exactly as it came
   from B the user never touched, so the published value wins there. U's gone{} holds what the user deleted of the published layer */
function mergeEdits(S, U, B) {
  S = S || {}; U = U || {}; B = B || {};
  const out = {}, gone = U.gone || {};
  for (const k of EDIT_DICTS) {
    const o = { ...(S[k] || {}) }, b = B[k] || {};
    for (const [x, v] of Object.entries(U[k] || {})) if (!(x in b && sameJ(b[x], v))) o[x] = v;
    out[k] = o;
  }
  const items = { ...(S.items || {}) }, bi = B.items || {};
  for (const [id, v] of Object.entries(U.items || {})) if (!(id in bi && sameJ(bi[id], v))) items[id] = { ...(items[id] || {}), ...v };
  out.items = items;
  for (const k of ["cats", "subs", "newItems"]) {
    const key = d => k === "subs" ? d.c + "/" + d.id : d.id, b = new Map((B[k] || []).map(d => [key(d), d]));
    const m = new Map((S[k] || []).map(d => [key(d), d]));
    for (const d of U[k] || []) { const kk = key(d); if (b.has(kk) && sameJ(b.get(kk), d)) continue; m.set(kk, d); }
    out[k] = [...m.values()].filter(d => !gone[key(d)] && !(k !== "cats" && gone[d.c]));
  }
  const so = S.catOrder || [], uo = U.catOrder || [];
  out.catOrder = uo.length && !sameJ(uo, B.catOrder || []) ? [...uo, ...so.filter(x => !uo.includes(x))] : so.length ? so : uo;
  return out;
}
const userEdits = hid => (app.settings.catalog || {})[hid] || NO_EDITS;
function peekEdits(hid) {
  const sh = SHARED[hid]; if (!sh || !sh.data) return userEdits(hid);
  if (!MERGED.has(hid)) MERGED.set(hid, mergeEdits(sh.data, userEdits(hid), STARTER.catalog[hid]));
  return MERGED.get(hid);
}
/* one of the user's own items to change: one that came with the published layer is copied into the user's edits first */
function ownNew(hid, id) {
  const ed = catEdits(hid); let d = ed.newItems.find(x => x.id === id);
  if (!d) { const sd = SHARED[hid] && SHARED[hid].data && (SHARED[hid].data.newItems || []).find(x => x.id === id); if (sd) { d = clone(sd); ed.newItems.push(d); } }
  return d || null;
}
function catEdits(hid) {
  MERGED.delete(hid);
  const all = app.settings.catalog || (app.settings.catalog = {});
  const e = all[hid] || (all[hid] = {});
  e.items = e.items || {}; e.heads = e.heads || {}; e.cats = e.cats || []; e.subs = e.subs || [];
  e.newItems = e.newItems || []; e.subMoves = e.subMoves || {}; e.subOrder = e.subOrder || {}; e.catOrder = e.catOrder || [];
  e.groupOrder = e.groupOrder || {}; e.itemOrder = e.itemOrder || {}; e.groups = e.groups || {}; e.brandSplit = e.brandSplit || {}; e.flat = e.flat || {}; e.brandOrder = e.brandOrder || {}; e.hidden = e.hidden || {};
  e.looseAt = e.looseAt || {};
  return e;
}
const hasEdits = h => { const e = userEdits(h.id); if (editKey(e) === editKey(STARTER.catalog[h.id])) return false; return ["items", "heads", "subMoves", "subOrder", "groupOrder", "itemOrder", "groups", "brandSplit", "flat", "brandOrder", "looseAt", "hidden"].some(k => Object.keys(e[k] || {}).length) || ["cats", "subs", "newItems", "catOrder"].some(k => (e[k] || []).length); };
const splitKey = k => { const a = String(k).split("/"); return [a[0], a[1], a.length > 2 ? a.slice(2).join("/") : ""]; };
const subByKey = (h, key) => (h._subs && h._subs.get(key)) || null;
const subOf = (h, cid, sid) => subByKey(h, cid + "/" + sid);
const catOfSub = (h, sub) => h.categories.find(c => c.direct === sub || c.subcategories.includes(sub)) || null;
/* the folder an item falls in by itself: its type in a type-grouped subcategory, its manufacturer in the rental house's own ones.
   In a subcategory the user made, none: items lie in it as put there, in folders only the user made */
const naturalGroup = (it, s) => s.groupBy ? (it.group || "Other") : s.custom ? "__none" : (it.brand || "Generic");
/* a category or subcategory the user made, by its heading key */
function customDef(h, k) {
  if (!h) return null;
  const [c, s] = splitKey(k), ed = peekEdits(h.id);
  return s ? (ed.subs || []).find(x => x.c === c && x.id === s) || null : (ed.cats || []).find(x => x.id === c) || null;
}
/* category colors: a palette that has a light and a dark shade of each color, or any color the user picks.
   Kept in settings.catColors by category id, so Cameras has the same color at every rental house. */
const PALETTE = [["red", "Red"], ["orange", "Orange"], ["amber", "Amber"], ["olive", "Olive"], ["green", "Green"], ["teal", "Teal"], ["sky", "Sky"], ["blue", "Blue"], ["indigo", "Indigo"], ["violet", "Violet"], ["pink", "Pink"], ["slate", "Slate"]];
const DEFAULT_PAL = { camera: "red", lenses: "amber", camera_accessories: "blue", filters: "violet", grip: "olive", sound: "teal" };
const defaultPal = c => DEFAULT_PAL[c.id] || "slate";
/* each category and gear list section has a small icon on its color tile */
const TAPE_ICONS = {
  cam: '<rect x="2.5" y="8" width="12.5" height="10" rx="2"/><path d="m15 11.5 6-3v9l-6-3z"/><circle cx="6.5" cy="5" r="2"/><circle cx="11.5" cy="5" r="2"/>',
  lens: '<circle cx="12" cy="12" r="9.5"/><path d="m14.3 8 4.9 8.5M9.7 8h9.8M7.4 12l4.9-8.5M9.7 16 4.8 7.5M14.3 16H4.5M16.6 12l-4.9 8.5"/>',
  knob: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3.5V6M12 18v2.5M3.5 12H6M18 12h2.5"/>',
  filter: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  tripod: '<rect x="7.5" y="2.5" width="9" height="4.5" rx="1"/><path d="M12 7v4M12 11l-6.5 10M12 11l6.5 10M12 11v10"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  card: '<path d="M6.5 2.5h8l3 3v16h-11z"/><path d="M10 6v3M13 6v3"/>',
  bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
  grip: '<path d="M7 4h7a4 4 0 0 1 4 4v1h-3.5V7.5h-6v9h6V15H18v1a4 4 0 0 1-4 4H7z"/>',
  box: '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>',
  tag: '<path d="M3.5 12.5V3.5h9l8 8-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7"/>'
};
const TAPE_OF = { camera: "cam", lens: "lens", lenses: "lens", accessories: "knob", camera_accessories: "knob", filters: "filter", support: "tripod", display: "monitor", media: "card", power: "bolt", grip: "grip", aks: "box", sound: "mic" };
const TAPE_BY_NAME = [[/grip/i, "grip"], [/power|batter/i, "bolt"], [/monitor|display|video village/i, "monitor"], [/media|card|storage/i, "card"], [/support|tripod|head/i, "tripod"], [/filter/i, "filter"], [/lens/i, "lens"], [/accessor/i, "knob"], [/camera/i, "cam"]];
const tapeIcon = (key, name = "") => { const k = TAPE_OF[key] || (TAPE_BY_NAME.find(([re]) => re.test(name)) || [])[1] || "tag";
  return `<span class="tape" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TAPE_ICONS[k]}</svg></span>`; };
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || "");
/* the tools' small color tiles, in the categories' style: a palette color, a line icon on it */
Object.assign(TAPE_ICONS, {
  person: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7"/>',
  signal: '<path d="M4.5 10.5a10.5 10.5 0 0 1 15 0M7.8 14a6 6 0 0 1 8.4 0"/><circle cx="12" cy="18" r="1.4"/>',
  film: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  frame: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><rect x="7.5" y="9" width="9" height="6" rx="1"/>',
  file: '<path d="M6.5 3.5h7l4 4v13h-11z"/><path d="M13.5 3.5v4h4"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="3"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
  grid: '<rect x="4" y="4" width="6.8" height="6.8" rx="1.6"/><rect x="13.2" y="4" width="6.8" height="6.8" rx="1.6"/><rect x="4" y="13.2" width="6.8" height="6.8" rx="1.6"/><rect x="13.2" y="13.2" width="6.8" height="6.8" rx="1.6"/>',
  book: '<path d="M5 4.5h9.5a3 3 0 0 1 3 3v12.5H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h9.5"/>',
  note: '<path d="M14 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3.5V9h5.5M8.5 13h7M8.5 16.5h4.5"/>',
  idcard: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><rect x="5.8" y="8.3" width="4.6" height="4.6" rx="1"/><path d="M13 9h5M13 12h3.5M5.8 15.8h12.2"/>'
});
// one color for every icon tile: the app's own (Ofir: no spread of colors that aren't the palette's)
const tile = (icon, cls, st) => `<span class="tl-c${cls ? " " + cls : ""}"${st ? ` style="${st}"` : ""} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TAPE_ICONS[icon]}</svg></span>`;
function catTape(c) {
  const v = (app.settings.catColors || {})[c.id];
  if (isHex(v)) return v;
  if (PALETTE.some(([k]) => k === v)) return `var(--pal-${v})`;
  return `var(--pal-${defaultPal(c)})`;
}
function setCatColor(c, v) {
  const m = app.settings.catColors || (app.settings.catColors = {});
  if (!v || v === defaultPal(c)) delete m[c.id]; else m[c.id] = v;
  touchSettings();
}
/* the color choices in a dialog: palette swatches, then one swatch that opens the system color picker */
function swatchField(c, idp) {
  const cur = (app.settings.catColors || {})[c.id] || defaultPal(c), hex = isHex(cur);
  return `<div class="field"><span class="lbl" id="${idp}-lbl">Color</span><div class="swatches" role="radiogroup" aria-labelledby="${idp}-lbl">
    ${PALETTE.map(([k, name]) => `<label class="sw" style="--sw: var(--pal-${k})" title="${name}${k === defaultPal(c) ? " (original)" : ""}"><input type="radio" name="color" value="${k}" aria-label="${name}${k === defaultPal(c) ? ", original" : ""}" ${cur === k ? "checked" : ""}>${k === defaultPal(c) ? '<span class="sw-orig" aria-hidden="true"></span>' : ""}</label>`).join("")}
    <label class="sw sw-any" style="--sw: ${hex ? cur : "transparent"}" title="Any color"><input type="radio" name="color" value="custom" aria-label="Any color" ${hex ? "checked" : ""}><input type="color" name="colorHex" value="${hex ? cur : "#888888"}" aria-label="Pick any color"></label>
  </div>${c.id !== "__new" ? `<span class="hint">The dot marks the original color. The last swatch opens a picker for any color.</span>` : ""}</div>`;
}
const pickedColor = f => { const v = f.elements.color && f.elements.color.value; return v === "custom" ? (isHex(f.elements.colorHex.value) ? f.elements.colorHex.value : "") : v || ""; };
const ownItem = (h, id) => (peekEdits(h.id).newItems || []).find(d => d.id === id) || null;
function addCategory(h, name, subName, section) {
  const ed = catEdits(h.id), id = uid("uc-");
  ed.cats.push({ id, name: String(name).trim().slice(0, 60) });
  const skey = subName ? addSubcategory(h, id, subName, section, true) : id + "/_";
  applyCatalog(); touchSettings();
  return [id, skey];
}
function addSubcategory(h, cid, name, section, quiet) {
  const ed = catEdits(h.id), id = uid("ux-");
  ed.subs.push({ id, c: cid, name: String(name).trim().slice(0, 60) || "General", section: section || "accessories" });
  if (!quiet) { applyCatalog(); touchSettings(); }
  return cid + "/" + id;
}
/* delete one of the user's categories or subcategories. Rental house items in it go back to where the
   rental house lists them, rental house subcategories dragged into it go back home, the user's own items in it are deleted. */
function ownItemsIn(h, k) {
  const [c, s] = splitKey(k), ed = peekEdits(h.id);
  const gone = s ? [k] : [c + "/_", ...(ed.subs || []).filter(x => x.c === c).map(x => x.c + "/" + x.id)];
  return (ed.newItems || []).filter(d => gone.includes(d.c + "/" + d.s));
}
function deleteCustom(h, k) {
  const ed = catEdits(h.id), [c, s] = splitKey(k);
  const gone = s ? [k] : [c + "/_", ...ed.subs.filter(x => x.c === c).map(x => x.c + "/" + x.id)];
  const lost = new Set(ownItemsIn(h, k).map(d => d.id));
  if (s) ed.subs = ed.subs.filter(x => x.c + "/" + x.id !== k);
  else {
    ed.cats = ed.cats.filter(x => x.id !== c); ed.subs = ed.subs.filter(x => x.c !== c);
    ed.catOrder = ed.catOrder.filter(x => x !== c); delete ed.subOrder[c];
    for (const [sk, to] of Object.entries(ed.subMoves)) if (to === c) delete ed.subMoves[sk];
  }
  for (const sk of gone) { delete ed.subMoves[sk]; delete ed.groupOrder[sk]; delete ed.itemOrder[sk]; for (const arr of Object.values(ed.subOrder)) { const i = arr.indexOf(sk); if (i >= 0) arr.splice(i, 1); } }
  ed.newItems = ed.newItems.filter(d => !lost.has(d.id));
  if (SHARED[h.id]) { const g = ed.gone || (ed.gone = {}); g[s ? k : c] = 1; for (const id of lost) g[id] = 1; }
  for (const [id, o] of Object.entries(ed.items)) if (gone.includes(o.c + "/" + o.s)) {
    delete o.c; delete o.s; delete o.g; delete o.section;
    if (!Object.keys(o).length) delete ed.items[id];
  }
  for (const hk of Object.keys(ed.heads)) if (hk === k || hk.startsWith(k + "/") || gone.some(g => hk === g || hk.startsWith(g + "/"))) delete ed.heads[hk];
  applyCatalog(); touchSettings();
}
function applyCatalog() {
  RANK = null; LENS_NAMES = null; MERGED.clear();
  ITEM.clear();
  for (const h of HOUSES) {
    const ed = peekEdits(h.id), io = ed.items || {}, heads = ed.heads || {};
    const subs = new Map();
    const mkSub = (s, key, extra) => { const x = { ...s, ...extra, key, name: heads[key] || s.name, items: [] }; subs.set(key, x); return x; };
    h.categories = BASE.get(h.id).map(c => ({ ...c, name: heads[c.id] || c.name, subcategories: c.subcategories.map(s => mkSub(s, c.id + "/" + s.id)) }));
    for (const uc of ed.cats || []) h.categories.push({ id: uc.id, name: uc.name, custom: true, subcategories: [] });
    for (const us of ed.subs || []) {
      const c = h.categories.find(x => x.id === us.c);
      if (c) c.subcategories.push(mkSub({ id: us.id, name: us.name }, us.c + "/" + us.id, { custom: true, section: us.section }));
    }
    // a category of the catalog with the name of one the user made (his own Grip, 26.11): one category, the user's, holding both
    for (const uc of h.categories.filter(c => c.custom)) {
      const b = h.categories.find(c => !c.custom && c.name.trim().toLowerCase() === uc.name.trim().toLowerCase());
      if (!b) continue;
      uc.subcategories.push(...b.subcategories); uc.merged = b.id;
      h.categories.splice(h.categories.indexOf(b), 1);
    }
    // items placed straight in a category, with no subcategory
    for (const c of h.categories) { c.direct = { id: "_", key: c.id + "/_", name: "", direct: true, items: [] }; subs.set(c.direct.key, c.direct); }
    // subcategories dragged into another category
    for (const [key, to] of Object.entries(ed.subMoves || {})) {
      const x = subs.get(key), dest = h.categories.find(c => c.id === to);
      if (!x || !dest) continue;
      for (const c of h.categories) { const i = c.subcategories.indexOf(x); if (i >= 0) c.subcategories.splice(i, 1); }
      dest.subcategories.push(x);
    }
    // the user's order of subcategories and categories; anything not ordered keeps its place at the end
    const byOrder = (arr, order, k) => { if (!order || !order.length) return arr; const at = v => { const i = order.indexOf(k(v)); return i < 0 ? 1e6 : i; }; return arr.map((v, n) => [v, n]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(a => a[0]); };
    for (const c of h.categories) c.subcategories = byOrder(c.subcategories, (ed.subOrder || {})[c.id], x => x.key);
    h.categories = byOrder(h.categories, ed.catOrder, c => c.id);
    h._subs = subs;
    const hidden = ed.hidden || {};
    // manufacturers each subcategory already has: an item put in one of their groups takes that manufacturer
    const makers = new Map();
    for (const c of BASE.get(h.id)) for (const s of c.subcategories) makers.set(c.id + "/" + s.id, new Set(s.items.map(x => x.brand)));
    for (const c of BASE.get(h.id)) for (const s of c.subcategories) for (const it0 of s.items) {
      if (hidden[it0.id]) continue;
      const o = io[it0.id];
      let it = it0, dest = subs.get(c.id + "/" + s.id);
      if (o) {
        it = { ...it0, edited: true };
        if (o.name) it.name = o.name;
        if (o.brand) it.brand = o.brand;
        if (o.section) it.section = o.section;
        if (o.sku) it.sku = o.sku === "-" ? "" : o.sku;
        if (o.c && o.s && subs.get(o.c + "/" + o.s)) dest = subs.get(o.c + "/" + o.s);
        if (o.g) it.grp = o.g;
        if (o.lens) it.lens = o.lens;
        if (o.g && !o.brand && !dest.groupBy && (makers.get(dest.key) || new Set()).has(o.g)) it.brand = o.g;
      }
      // a subcategory now grouped by what things are for: an item still filed under a manufacturer, or brought in from
      // another subcategory with that one's group, goes to this subcategory's catch-all group instead of a stray folder
      if (dest.groupDefault) {
        const g = it.grp || it.group, mine = ((ed.groups || {})[dest.key] || []);
        if (g && !(dest.groups || []).includes(g) && !mine.includes(g)) it.grp = dest.groupDefault;
      }
      dest.items.push(it);
    }
    // the user's own items
    (ed.newItems || []).forEach((d, n) => {
      const dest = subs.get(d.c + "/" + d.s);
      const it = { id: d.id, name: d.name, brand: d.brand || "Generic", section: d.section || "accessories", own: true };
      if (d.url) it.url = d.url;
      if (d.sku) it.sku = d.sku;
      if (d.lens) it.lens = d.lens;
      { const add = LENS_ADD[qKey(d.name)]; if (add) { it.lens = { ...add, ...(d.lens || {}) }; it.lensAdded = true; } }   // completed by the maker: what it lacked
      BITEM.set(d.id, it); BLOC.set(d.id, { c: d.c, s: d.s, ord: 1e6 + n });
      if (!dest) return;
      if (d.g) { if (dest.groupBy) it.group = d.g; else if (d.g !== it.brand) it.grp = d.g; }
      dest.items.push(it);
    });
    for (const c of h.categories) for (const s of [c.direct, ...c.subcategories]) {
      s.items.sort((a, b) => BLOC.get(a.id).ord - BLOC.get(b.id).ord);
      s.items = byOrder(s.items, (ed.itemOrder || {})[s.key], x => x.id);
      s.gorder = (ed.groupOrder || {})[s.key] || null;
      s.extra = (ed.groups || {})[s.key] || [];
    }
    // rental house subcategories the user removed once they were empty (one that has items again shows again)
    const gone = ed.hideSubs || [];
    if (gone.length) for (const c of h.categories) c.subcategories = c.subcategories.filter(x => !gone.includes(x.key) || x.items.length || (x.extra || []).length);
  }
  for (const h of HOUSES) for (const c of h.categories) for (const s of [c.direct, ...c.subcategories]) for (const it of s.items)
    ITEM.set(it.id, { it, h, c, s, ord: BLOC.get(it.id).ord });
}
/* the groups a subcategory shows, in order, with the user's labels */
function groupsOf(h, s) {
  const gs = [...new Set([...(s.groupBy ? s.groups || [] : []), ...s.items.map(x => grpOf(x, s)), ...(s.extra || [])])].filter(Boolean);
  return userOrder(s.groupBy ? gs : gs.sort((a, b) => a === "Generic" ? 1 : b === "Generic" ? -1 : a.localeCompare(b, "en", { sensitivity: "base" })), s.gorder, g => g);
}
/* folders inside folders: a folder's name is its path, its parent's path and its own name joined by GSEP ("Cables␟BNC") */
const GSEP = "\u001f", gLeaf = g => String(g).split(GSEP).pop(), gParent = g => { g = String(g); const i = g.lastIndexOf(GSEP); return i < 0 ? "" : g.slice(0, i); };
const gUnder = (g, a) => g === a || String(g).startsWith(a + GSEP);   // g is a, or inside it
const headLabel = (h, k, fallback) => peekEdits(h.id).heads[k] || gLeaf(fallback);
const pathLabel = (h, skey, g) => { const a = String(g).split(GSEP); return a.map((_, i) => headLabel(h, skey + "/" + a.slice(0, i + 1).join(GSEP), a[i])).join(" › "); };
/* a subcategory's folders as a tree: every folder with its parents (a parent with only folders in it still shows), in order;
   kids(path) the folders right inside one ("" for the top) */
function groupTree(groups, order) {
  const all = new Map(groups.map(g => [g[0], g]));
  for (const [g] of groups) for (let p = gParent(g); p; p = gParent(p)) if (!all.has(p)) all.set(p, [p, []]);
  const list = userOrder([...all.values()], order, x => x[0]), kids = p => list.filter(([g]) => g && gParent(g) === p);
  const total = g => list.filter(([x]) => gUnder(x, g)).reduce((n, [, its]) => n + its.length, 0);
  return { list, kids, total };
}
/* the folder an item moved or added into a subcategory lands in: its own folder if that subcategory already has one, else none
   (loose in the subcategory). The app never makes a folder the user did not */
function defaultGroup(it, s, h) {
  const nat = naturalGroup(it, s);
  const gs = groupsOf(h, s);
  if (!s.groupBy) return nat === "__none" || gs.includes(nat) ? nat : "__none";
  return gs.includes(nat) ? nat : gs.includes("Other") ? "Other" : gs[0] || "Other";
}
/* the gear list section most items of a subcategory go to */
function typicalSection(h, cid, sid, fallback) {
  if (sid === "_") {
    const bc = BASE.get(h.id).find(c => c.id === cid);
    if (!bc) return (peekEdits(h.id).subs || []).find(x => x.c === cid)?.section || fallback;
    const n = {};
    for (const s of bc.subcategories) for (const it of s.items) n[it.section] = (n[it.section] || 0) + 1;
    const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : fallback;
  }
  const own = customDef(h, cid + "/" + sid);
  if (own) return own.section || fallback;
  const s = BASE.get(h.id).find(c => c.id === cid)?.subcategories.find(x => x.id === sid);
  const n = {};
  for (const it of (s && s.items) || []) n[it.section] = (n[it.section] || 0) + 1;
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : fallback;
}
function storeItemEdit(h, id, o) {
  const ed = catEdits(h.id);
  for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === "") delete o[k];
  if (Object.keys(o).length) ed.items[id] = o; else delete ed.items[id];
  applyCatalog(); touchSettings();
}
const clean = o => { for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === "") delete o[k]; return o; };
/* drag onto a heading: move the item into that subcategory (and group) */
function moveCatItem(h, id, key) {
  const e = ITEM.get(id); if (!e || e.h.id !== h.id) return false;
  const [c, s, g] = splitKey(key);
  const tgt = subOf(h, c, s); if (!tgt) return false;
  const sameSub = e.s === tgt;
  if (sameSub && (!g || g === grpOf(e.it, e.s))) return false;
  const own = e.it.own && ownNew(h.id, id);
  if (own) {
    own.c = c; own.s = s;
    const dg = defaultGroup(e.it, tgt, h);
    own.g = g || (sameSub ? own.g : dg !== naturalGroup(e.it, tgt) ? dg : undefined);
    if (!sameSub) own.section = typicalSection(h, c, s, own.section);
    clean(own); applyCatalog(); touchSettings();
    return true;
  }
  const base = BITEM.get(id), bl = BLOC.get(id), old = peekEdits(h.id).items[id] || {};
  const o = { name: old.name, brand: old.brand, section: old.section };
  if (c !== bl.c || s !== bl.s) { o.c = c; o.s = s; }
  const grp = g || (sameSub ? grpOf(e.it, e.s) : defaultGroup(base, tgt, h));
  if (grp !== naturalGroup(base, tgt)) o.g = grp;
  if (!sameSub) { const sec = typicalSection(h, c, s, base.section); o.section = sec !== base.section ? sec : undefined; }
  storeItemEdit(h, id, o);
  return true;
}
/* the item dialog's group choice: "__brand" means group by brand, "__new" a typed name */
const pickedGroup = v => v.g === "__new" ? String(v.gnew || "").trim().slice(0, 60) || undefined : v.g === "__brand" ? undefined : v.g || undefined;
/* the Edit dialog's Save; v.s is a subcategory key */
function saveCatItem(h, id, v) {
  const [kc, ks] = splitKey(v.s), tgt = subOf(h, kc, ks); if (!tgt) return;
  const name = String(v.name || "").trim().slice(0, 160);
  const own = ITEM.get(id)?.it.own && ownNew(h.id, id);
  if (own) {
    Object.assign(own, { name: name || own.name, brand: String(v.brand || "").trim().slice(0, 60), sku: String(v.sku || "").trim().slice(0, 40), url: safeUrl(String(v.url || "").trim()),
      c: kc, s: ks, g: pickedGroup(v), section: v.section || own.section });
    if (v.lens === null) delete own.lens; else if (v.lens) own.lens = v.lens;
    clean(own); applyCatalog(); touchSettings();
    return;
  }
  const base = BITEM.get(id), bl = BLOC.get(id); if (!base) return;
  const moved = kc !== bl.c || ks !== bl.s;
  const brand = String(v.brand || "").trim().slice(0, 60) || (ITEM.get(id)?.it.brand) || base.brand;
  const now = { ...base, brand };
  const g = pickedGroup(v) || (v.g === "__brand" ? naturalGroup(now, tgt) : defaultGroup(now, tgt, h));
  storeItemEdit(h, id, {
    name: name && name !== base.name ? name : undefined,
    brand: brand !== base.brand ? brand : undefined,
    c: moved ? kc : undefined, s: moved ? ks : undefined,
    g: g !== naturalGroup(now, tgt) ? g : undefined,
    section: v.section && v.section !== base.section ? v.section : undefined,
    sku: v.sku !== undefined && String(v.sku).trim() !== (base.sku || "") ? String(v.sku).trim().slice(0, 40) || "-" : undefined,
    lens: v.lens === undefined ? (catEdits(h.id).items[id] || {}).lens : v.lens || undefined,   // the user's own technical details over the catalog's
  });
}
/* a catalog item renamed (here or from a list): the catalog keeps the name, and lists that still use the old name follow */
function renameCatItem(h, id, name) {
  const e = ITEM.get(id); name = String(name || "").trim().slice(0, 160);
  if (!e || !name || name === e.it.name) return false;
  const own = e.it.own && ownNew(h.id, id);
  if (own) { own.name = name; applyCatalog(); touchSettings(); }
  else { const base = BITEM.get(id), old = { ...(peekEdits(h.id).items[id] || {}) }; old.name = name !== base.name ? name : undefined; storeItemEdit(h, id, old); }
  return true;
}
function syncLineNames(id, from, to) {
  if (!from || !to || from === to) return;
  for (const q of app.productions) { const l = q.items && q.items[id]; if (l && (l.name === from || !l.name)) { l.name = to; l.orig = to; touch(q); } else if (l && l.orig === from) l.orig = to; }
}
/* a new item of the user's own, placed where they chose */
/* a new item with no folder picked: its manufacturer's folder if the subcategory has one, else loose in it */
function newGroup(h, kc, ks, brand) {
  const sub = subOf(h, kc, ks); if (!sub) return undefined;
  const it = { brand: String(brand || "").trim() }, dg = defaultGroup(it, sub, h);
  return dg !== naturalGroup(it, sub) ? dg : undefined;
}
function createOwnItem(h, v) {
  const [kc, ks] = splitKey(v.s);
  if (!subOf(h, kc, ks)) return null;
  const d = clean({ id: uid("ui-"), name: String(v.name || "").trim().slice(0, 160), brand: String(v.brand || "").trim().slice(0, 60), sku: String(v.sku || "").trim().slice(0, 40), url: safeUrl(String(v.url || "").trim()),
    c: kc, s: ks, g: pickedGroup(v) || (v.g === "__brand" ? undefined : newGroup(h, kc, ks, v.brand)), section: v.section || typicalSection(h, kc, ks, "accessories") });
  if (v.lens) d.lens = v.lens;
  if (!d.name) return null;
  catEdits(h.id).newItems.push(d);
  applyCatalog(); touchSettings();
  return d.id;
}
function deleteOwnItem(h, id) { const ed = catEdits(h.id); ed.newItems = ed.newItems.filter(d => d.id !== id); if (SHARED[h.id]) (ed.gone || (ed.gone = {}))[id] = 1; if (app.settings.notes) delete app.settings.notes[id]; applyCatalog(); touchSettings(); }
/* a private note on a catalog item: shown under the item in the catalog only, never on the gear list or in exports */
const noteOf = id => (app.settings.notes || {})[id] || "";
function setNote(id, text) {
  const n = app.settings.notes || (app.settings.notes = {});
  text = String(text || "").trim().slice(0, 300);
  if (text === (n[id] || "")) return;
  if (text) n[id] = text; else delete n[id];
  touchSettings();
}
// a line's three small tools draw one size and weight: the product page, edit, remove
const EDIT_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4.5L19 9.5 14.5 5 4 15.5z"/><path d="M12.5 7l4.5 4.5"/></svg>`;
const X_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const LINK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></svg>`;
const safeUrl = u => { if (!/^https?:\/\//i.test(u || "")) return ""; try { return encodeURI(decodeURI(u)); } catch (e) { return ""; } };
const linkHtml = (it, h) => it && safeUrl(it.url) ? `<a class="ext" href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener noreferrer" title="Product page${h ? " on " + esc(h.name) : ""}" aria-label="Open ${esc(it.name)} on ${esc(h ? h.name : "the rental house")}'s site">${LINK_ICON}</a>` : "";
const genNote = id => { const e = ITEM.get(id); return e && e.it.generic ? `Not listed in ${e.h.name}'s catalog. Check with them.` : ""; };   // the generic cards added for a camera
const noteHtml = id => (genNote(id) ? `<span class="inote">${esc(genNote(id))}</span>` : "") + (noteOf(id) ? `<span class="inote">${esc(noteOf(id))}</span>` : "");
/* drag a subcategory: into a category, before or after another subcategory */
/* a subcategory dropped by a block of its category's own items (items in no subcategory, which sit after the subcategory they
   were put by): just above that block, or just below it */
function subByBlock(h, key, t) {
  const c = h.categories.find(x => x.id === t.cat); if (!c) return false;
  const keys = c.subcategories.map(x => x.key), A = t.anchor;
  let ch = false;
  if (A === key) {   // the block that follows it: above it, it already is; below it, the block goes up to the one before
    if (!t.after) return false;
    const i = keys.indexOf(key), P = i > 0 ? keys[i - 1] : "";
    for (const id of t.ids) ch = setLooseAnchor(h, id, t.cat, P) || ch;
    return ch;
  }
  ch = A ? moveSub(h, key, t.cat, A, true) : moveSub(h, key, t.cat, keys.find(k => k !== key) || null, false);
  if (!t.after) for (const id of t.ids) ch = setLooseAnchor(h, id, t.cat, key) || ch;
  return ch;
}
function moveSub(h, key, toCat, refKey, after) {
  const ed = catEdits(h.id), [home] = splitKey(key);
  const c = h.categories.find(x => x.id === toCat), x = subByKey(h, key);
  if (!c || !x) return false;
  if (toCat === home) delete ed.subMoves[key]; else ed.subMoves[key] = toCat;
  const keys = c.subcategories.map(y => y.key).filter(k => k !== key);
  let at = refKey ? keys.indexOf(refKey) : -1;
  at = at < 0 ? keys.length : at + (after ? 1 : 0);
  keys.splice(at, 0, key);
  ed.subOrder[toCat] = keys;
  applyCatalog(); touchSettings();
  return true;
}
/* drag a group: reorder it inside its subcategory, or take all its items into another subcategory */
function relocateGroup(h, gkey, toSubKey, newPath) {
  const [c, s, g] = splitKey(gkey), from = subOf(h, c, s), skey = c + "/" + s;
  if (!from || !g || !newPath || (skey === toSubKey && newPath === g)) return false;
  if (skey === toSubKey && gUnder(newPath, g)) return false;   // not into itself
  const ed = catEdits(h.id), re = x => newPath + String(x).slice(g.length);
  for (const it of from.items.filter(x => gUnder(grpOf(x, from), g))) moveCatItem(h, it.id, toSubKey + "/" + re(grpOf(it, from)));
  for (const k of Object.keys(ed.heads)) { const [kc, ks, kg] = splitKey(k); if (kc + "/" + ks === skey && kg && gUnder(kg, g)) { ed.heads[toSubKey + "/" + re(kg)] = ed.heads[k]; delete ed.heads[k]; } }
  for (const k of Object.keys(ed.brandSplit)) { const [kc, ks, kg] = splitKey(k); if (kc + "/" + ks === skey && kg && gUnder(kg, g)) { ed.brandSplit[toSubKey + "/" + re(kg)] = ed.brandSplit[k]; delete ed.brandSplit[k]; } }
  const own = (ed.groups[skey] || []).filter(x => gUnder(x, g));
  // the folder and the empty folders inside it come along as the user's own (a manufacturer folder moved is one the user placed)
  ed.groups[skey] = (ed.groups[skey] || []).filter(x => !gUnder(x, g)); if (!ed.groups[skey].length) delete ed.groups[skey];
  const dest = ed.groups[toSubKey] || (ed.groups[toSubKey] = []);
  for (const x of [g, ...own]) if (!dest.includes(re(x))) dest.push(re(x));
  if (ed.groupOrder[skey]) ed.groupOrder[skey] = ed.groupOrder[skey].filter(x => !gUnder(x, g));
  applyCatalog(); touchSettings();
  return true;
}
/* a folder dropped by another (before or after it, beside it in its parent folder) or into one (inside, last) */
function placeGroup(h, gkey, toSubKey, t) {
  const [c, s, g] = splitKey(gkey);
  const parent = t.into !== undefined ? t.into : gParent(t.ref || "");
  const np = (parent ? parent + GSEP : "") + gLeaf(g);
  if (c + "/" + s === toSubKey && np !== g && gUnder(np, g)) return null;   // not into itself
  let ch = false;
  if (c + "/" + s !== toSubKey || np !== g) ch = relocateGroup(h, gkey, toSubKey, np);
  const to = subByKey(h, toSubKey); if (!to) return ch;
  const ed = catEdits(h.id), gs = subGroupNames(h, to).filter(x => x !== np);
  let at = t.ref ? gs.indexOf(t.ref) : -1;
  at = at < 0 ? gs.length : at + (t.after ? 1 : 0);
  gs.splice(at, 0, np);
  if (JSON.stringify(gs) !== JSON.stringify(ed.groupOrder[toSubKey] || [])) { ed.groupOrder[toSubKey] = gs; ch = true; }
  applyCatalog(); touchSettings();
  return ch ? toSubKey + "/" + np : null;
}
function moveGroup(h, gkey, toSubKey, refG, after) {
  const [c, s, g] = splitKey(gkey), from = subOf(h, c, s);
  if (!from || !g || !subByKey(h, toSubKey)) return false;
  const ed = catEdits(h.id);
  if (from.key !== toSubKey) {
    const ids = from.items.filter(x => grpOf(x, from) === g).map(x => x.id);
    for (const id of ids) moveCatItem(h, id, toSubKey + "/" + g);
    if (ed.heads[gkey]) { ed.heads[toSubKey + "/" + g] = ed.heads[gkey]; delete ed.heads[gkey]; }
    if (ed.brandSplit[gkey] !== undefined || (from.brandSplit || []).includes(g)) { ed.brandSplit[toSubKey + "/" + g] = splitByBrand(h, from, g); delete ed.brandSplit[gkey]; }
    if ((ed.groups[from.key] || []).includes(g)) {
      ed.groups[from.key] = ed.groups[from.key].filter(x => x !== g);
      if (!ed.groups[from.key].length) delete ed.groups[from.key];
      (ed.groups[toSubKey] || (ed.groups[toSubKey] = [])).push(g);
      applyCatalog();
    }
  }
  const to = subByKey(h, toSubKey);
  const gs = subGroupNames(h, to).filter(x => x !== g);
  let at = refG ? gs.indexOf(refG) : -1;
  at = at < 0 ? gs.length : at + (after ? 1 : 0);
  gs.splice(at, 0, g);
  ed.groupOrder[toSubKey] = gs;
  applyCatalog(); touchSettings();
  return true;
}
/* a folder made a subcategory of a category: its items move into a new subcategory of the folder's name, placed among the
   category's subcategories (before or after refSub); the subcategory it came from, left empty, goes */
function promoteGroup(h, gkey, cat, refSub, after) {
  const [c, s, g] = splitKey(gkey), skey = c + "/" + s, from = subByKey(h, skey), cc = h.categories.find(x => x.id === cat);
  if (!from || !g || !cc) return null;
  const ed = catEdits(h.id), name = headLabel(h, gkey, g), ids = from.items.filter(x => grpOf(x, from) === g).map(x => x.id);
  const ex = cc.subcategories.find(x => norm(x.name) === norm(name) && x.key !== skey);
  const nk = ex ? ex.key : addSubcategory(h, cat, name, ITEM.get(ids[0])?.it.section || typicalSection(h, c, s), true);
  applyCatalog();
  for (const id of ids) moveCatItem(h, id, nk);
  if ((ed.groups[skey] || []).includes(g)) { ed.groups[skey] = ed.groups[skey].filter(x => x !== g); if (!ed.groups[skey].length) delete ed.groups[skey]; }
  delete ed.heads[gkey]; delete ed.brandSplit[gkey];
  if (ed.groupOrder[skey]) ed.groupOrder[skey] = ed.groupOrder[skey].filter(x => x !== g);
  applyCatalog();
  moveSub(h, nk, cat, refSub, after);
  // the subcategory it came from, now empty, goes: the user's own is deleted, a rental house one is hidden
  let removed = null;
  const left = subByKey(h, skey);
  if (left && !left.items.length && !(left.extra || []).length) {
    removed = left.name;
    if (customDef(h, skey)) deleteCustom(h, skey);
    else { (ed.hideSubs || (ed.hideSubs = [])).includes(skey) || ed.hideSubs.push(skey); }
  }
  applyCatalog(); touchSettings();
  return { key: nk, name, removed };
}
/* a subcategory made a category of its own, placed before or after refCat: its folders become the new category's
   subcategories, its loose items the category's own items; the subcategory, left empty, goes */
function promoteSub(h, skey, refCat, after) {
  const from = subByKey(h, skey); if (!from) return null;
  const ed = catEdits(h.id), name = from.name, groups = groupItems(from.items, from), extra = (from.extra || []).filter(g => !groups.some(([x]) => x === g));
  const [cid] = addCategory(h, name);
  for (const [g, its] of groups) {
    const ids = its.map(x => x.id);
    if (!g) { for (const id of ids) moveCatItem(h, id, cid + "/_"); continue; }
    const nk = addSubcategory(h, cid, headLabel(h, skey + "/" + g, g), ITEM.get(ids[0])?.it.section || from.section, true);
    applyCatalog();
    for (const id of ids) moveCatItem(h, id, nk);
  }
  for (const g of extra) addSubcategory(h, cid, headLabel(h, skey + "/" + g, g), from.section, true);
  delete ed.groups[skey]; delete ed.groupOrder[skey];
  applyCatalog();
  moveCat(h, cid, refCat, after);
  const left = subByKey(h, skey);
  if (left && !left.items.length) { if (customDef(h, skey)) deleteCustom(h, skey); else (ed.hideSubs || (ed.hideSubs = [])).includes(skey) || ed.hideSubs.push(skey); }
  applyCatalog(); touchSettings();
  return { id: cid, name };
}
/* every folder (group) in a subcategory, in display order, including the user's empty ones */
function subGroupNames(h, sub) {
  const names = groupItems(sub.items, sub).map(([g]) => g).filter(Boolean);
  for (const g of sub.extra || []) if (!names.includes(g)) names.push(g);
  return userOrder(names, sub.gorder, g => g);
}
/* a folder: a subcategory in a category, or a group in a subcategory */
function addFolder(h, parent, name, section) {
  name = String(name || "").trim().slice(0, 60);
  if (!name) return null;
  if (!parent.includes("/")) return ensureSub(h, parent, name, section);
  const [pc, ps, pg] = splitKey(parent);
  if (pg) { parent = pc + "/" + ps; name = pg + GSEP + name; }   // a folder inside a folder
  const sub = subByKey(h, parent); if (!sub) return null;
  const ed = catEdits(h.id), list = ed.groups[parent] || (ed.groups[parent] = []);
  const ex = subGroupNames(h, sub).find(g => norm(g) === norm(name) || norm(headLabel(h, parent + "/" + g, g)) === norm(name));
  if (ex) return parent + "/" + ex;
  list.push(name);
  applyCatalog(); touchSettings();
  return parent + "/" + name;
}
/* a group can list its items under their manufacturers */
function splitByBrand(h, s, g) {
  const v = (peekEdits(h.id).brandSplit || {})[s.key + "/" + g];
  return v !== undefined ? v : (s.brandSplit || []).includes(g);
}
function setBrandSplit(h, gkey, on) {
  const [c, sId, g] = splitKey(gkey), s = subOf(h, c, sId), ed = catEdits(h.id);
  if (!s) return;
  if (on === (s.brandSplit || []).includes(g)) delete ed.brandSplit[gkey]; else ed.brandSplit[gkey] = on;
  touchSettings();
}
const brandSort = (a, b) => a === "Generic" ? 1 : b === "Generic" ? -1 : a.localeCompare(b, "en", { sensitivity: "base" });
/* a list split by manufacturer: kB is where dropped items go, listKey names the list (its sub or group key), order is the user's dragged order */
function brandRows(its, render, ed, kB, renameKey, listKey, order, searching) {
  const m = new Map();
  for (const it of its) { const b = it.brand || "Generic"; if (!m.has(b)) m.set(b, []); m.get(b).push(it); }
  const lk = listKey || kB, closedSet = app.settings.closedBrands || {};
  return userOrder([...m.entries()].sort((a, b) => brandSort(a[0], b[0])), order, e => e[0]).map(([b, list]) => {
    const ck = lk + "|" + b, closed = !searching && !!closedSet[ck];
    const handle = ed ? `<button class="handle" type="button" data-drag="cmfr" data-id="${esc(lk)}" data-b="${esc(b)}" data-label="${esc(b)}" aria-label="Move ${esc(b)}: drag, or use the arrow keys">${GRIP}</button>` : "";
    const pen = ed ? `<button class="iconbtn pen" type="button" data-act="rename-mfr" data-k="${esc(renameKey ? renameKey(b) : kB)}" data-b="${esc(b)}" aria-label="Rename manufacturer ${esc(b)}">✎</button>` : "";
    return `<li class="mfr-head${closed ? " closed" : ""}" data-act="mfr-toggle" data-k="${esc(ck)}"${ed ? ` data-drop="${esc(kB)}" data-brand="${esc(b)}" data-list="${esc(lk)}"` : ""}><span>${handle}<button class="mfr-name" type="button" aria-expanded="${!closed}">${esc(b)}</button>${pen}</span><span class="sumr"><span class="cnt">${list.length}</span>${CHEV}</span></li>`
      + (closed ? "" : list.map(it => render(it, b)).join(""));
  }).join("");
}
/* a subcategory's items in the order Add Gear shows them while editing: its loose items, then the manufacturer list (a flat
   subcategory), then each folder (by manufacturer, where it is split so), each as the user arranged it */
function shownOrder(h, s) {
  const groups = groupItems(s.items, s), out = [], bo = peekEdits(h.id).brandOrder || {};
  const byBrand = (its, order) => { const m = new Map(); for (const it of its) { const b = it.brand || "Generic"; if (!m.has(b)) m.set(b, []); m.get(b).push(it); } return userOrder([...m.entries()].sort((a, b) => brandSort(a[0], b[0])), order, e => e[0]).flatMap(e => e[1]); };
  const li = groups.findIndex(([g]) => g === ""), loose = li >= 0 ? groups.splice(li, 1)[0][1] : [];
  let rest = groups, flat = [];
  if (isFlat(h, s)) {
    const natural = [], other = [];
    for (const grp of groups) (grp[1].length && !(s.extra || []).includes(grp[0]) && grp[1].every(it => (it.brand || "Generic") === grp[0]) ? natural : other).push(grp);
    flat = byBrand(natural.flatMap(g => g[1]), bo[s.key]);
    rest = other;
  }
  const tree = groupTree(groups, s.gorder), inR = new Set(rest.map(g => g[0]));
  const top = tree.list.filter(([g]) => !gParent(g) && (inR.has(g) || !groups.some(([x]) => x === g)));
  const lb = looseBlocks(h, s.key, loose, subGroupNames(h, s).filter(g => !gParent(g)), new Set(top.map(g => g[0])));
  out.push(...lb.get(""), ...flat);
  const walk = ([g, its]) => { tree.kids(g).forEach(walk); out.push(...(splitByBrand(h, s, g) ? byBrand(its, bo[s.key + "/" + g]) : its)); };   // a folder's folders first, then its items, as Add Gear shows
  for (const grp of top) { walk(grp); out.push(...(lb.get(grp[0]) || [])); }
  return out.map(it => it.id);
}
/* the items a manufacturer list shows: a group's items, or a flat subcategory's items that sit with their manufacturer */
function listItems(h, listKey) {
  const [c, sId, g] = splitKey(listKey), s = subOf(h, c, sId);
  if (!s) return [];
  if (g) return s.items.filter(x => grpOf(x, s) === g);
  return s.items.filter(x => grpOf(x, s) === (x.brand || "Generic"));
}
function brandsIn(h, listKey) {
  const names = [...new Set(listItems(h, listKey).map(x => x.brand || "Generic"))].sort(brandSort);
  return userOrder(names, (peekEdits(h.id).brandOrder || {})[listKey], b => b);
}
/* drag a manufacturer heading: reorder it, or take all its items to another subcategory or folder */
function moveBrand(h, fromList, brand, toList, ref, after) {
  const ed = catEdits(h.id);
  if (fromList !== toList) {
    const ids = listItems(h, fromList).filter(x => (x.brand || "Generic") === brand).map(x => x.id);
    if (!ids.length) return false;
    const [c, sId, g] = splitKey(toList);
    for (const id of ids) moveCatItem(h, id, g ? toList : c + "/" + sId);
  }
  const names = brandsIn(h, toList).filter(b => b !== brand);
  let at = ref ? names.indexOf(ref) : -1;
  at = at < 0 ? names.length : at + (after ? 1 : 0);
  names.splice(at, 0, brand);
  ed.brandOrder[toList] = names;
  applyCatalog(); touchSettings();
  return true;
}
/* a subcategory grouped by manufacturer can show one open list with a heading per manufacturer, instead of a folder per manufacturer */
const flatDefault = (h, s) => !s.groupBy && catOfSub(h, s)?.id === "camera_accessories";
function isFlat(h, s) {
  if (s.groupBy || s.direct) return false;
  const v = (peekEdits(h.id).flat || {})[s.key];
  return v !== undefined ? v : flatDefault(h, s);
}
function setFlat(h, skey, on) {
  const s = subByKey(h, skey), ed = catEdits(h.id);
  if (!s) return;
  if (on === flatDefault(h, s)) delete ed.flat[skey]; else ed.flat[skey] = on;
  touchSettings();
}
const isOwnGroup = (h, gkey) => { const [c, s, g] = splitKey(gkey); return !!g && ((peekEdits(h.id).groups || {})[c + "/" + s] || []).includes(g); };
/* delete a folder the user made: anything put in it goes back to its usual group */
function deleteFolder(h, gkey) {
  const [c, s, g] = splitKey(gkey), skey = c + "/" + s, ed = catEdits(h.id);
  ed.groups[skey] = (ed.groups[skey] || []).filter(x => x !== g);
  if (!ed.groups[skey].length) delete ed.groups[skey];
  const sub = subByKey(h, skey);
  for (const it of sub ? sub.items.filter(x => grpOf(x, sub) === g) : []) {
    if (it.own) { const d = ownNew(h.id, it.id); if (d) delete d.g; }
    else if (ed.items[it.id]) { delete ed.items[it.id].g; if (!Object.keys(ed.items[it.id]).length) delete ed.items[it.id]; }
  }
  delete ed.heads[gkey];
  if (ed.groupOrder[skey]) ed.groupOrder[skey] = ed.groupOrder[skey].filter(x => x !== g);
  applyCatalog(); touchSettings();
}
/* items in no folder (straight in a category, or in a type-grouped subcategory) can sit among the folders: each is kept after
   one of them (looseAt: box → item → folder), or above them all. A box is the category's id, or the subcategory's key. */
const looseBox = e => e.s.direct ? e.c.id : grpOf(e.it, e.s) === "" ? e.s.key : null;
const looseOrder = (h, box) => { const c = h.categories.find(x => x.id === box); return c ? c.subcategories.map(x => x.key) : subGroupNames(h, subByKey(h, box) || { items: [] }); };
/* split such items into the block above the folders and one after each folder shown; a folder not shown hands its items to the one before it */
function looseBlocks(h, box, items, order, shown) {
  const at = (peekEdits(h.id).looseAt || {})[box] || {}, blocks = new Map([["", []]]);
  for (const it of items) {
    let i = at[it.id] ? order.indexOf(at[it.id]) : -1;
    while (i >= 0 && !shown.has(order[i])) i--;
    const a = i >= 0 ? order[i] : "";
    if (!blocks.has(a)) blocks.set(a, []);
    blocks.get(a).push(it);
  }
  return blocks;
}
function setLooseAnchor(h, id, box, anchor) {
  const now = peekEdits(h.id).looseAt || {};
  const stale = Object.keys(now).filter(b => b !== box && now[b][id] !== undefined), differs = !!box && ((now[box] || {})[id] || "") !== anchor;
  if (!stale.length && !differs) return false;
  const la = catEdits(h.id).looseAt;
  for (const b of stale) { delete la[b][id]; if (!Object.keys(la[b]).length) delete la[b]; }
  if (differs) {
    if (anchor) (la[box] || (la[box] = {}))[id] = anchor;
    else { delete la[box][id]; if (!Object.keys(la[box]).length) delete la[box]; }
  }
  RANK = null; touchSettings();
  return true;
}
/* after a drop on or by another item: an item in no folder joins the block of the item it was dropped by (none: above the folders) */
function syncLoose(h, id, ref) {
  const e = ITEM.get(id); if (!e) return false;
  const box = looseBox(e), r = ref && ITEM.get(ref);
  return setLooseAnchor(h, id, box, box && r && looseBox(r) === box ? (((peekEdits(h.id).looseAt || {})[box] || {})[ref] || "") : "");
}
/* dropped by a folder rather than in it: just above or just below that folder */
function placeLoose(h, id, t) {
  const order = looseOrder(h, t.boxId), i = order.indexOf(t.folder);
  const anchor = t.side === "after" ? t.folder : i > 0 ? order[i - 1] : "";
  let ch = setLooseAnchor(h, id, t.boxId, anchor);
  const e = ITEM.get(id); if (!e) return ch;
  const la = (peekEdits(h.id).looseAt || {})[t.boxId] || {}, res = x => (la[x] && order.includes(la[x]) ? la[x] : "");
  const mates = e.s.items.filter(x => x.id !== id && looseBox(ITEM.get(x.id)) === t.boxId && res(x.id) === anchor);
  // right after the folder: first of the items there; right before the next one: last of them
  if (mates.length) ch = reorderItem(h, id, t.side === "after" ? mates[0].id : mates[mates.length - 1].id, t.side !== "after") || ch;
  return ch;
}
/* drop an item before or after another one in the same subcategory */
function reorderItem(h, id, refId, after) {
  const e = ITEM.get(id), r = ITEM.get(refId);
  if (!e || !r || e.s !== r.s || id === refId) return false;
  const ids = e.s.items.map(x => x.id).filter(x => x !== id);
  let at = ids.indexOf(refId);
  at = at < 0 ? ids.length : at + (after ? 1 : 0);
  ids.splice(at, 0, id);
  catEdits(h.id).itemOrder[e.s.key] = ids;
  applyCatalog(); touchSettings();
  return true;
}
/* drag a category before or after another */
function moveCat(h, cid, refId, after) {
  const ed = catEdits(h.id);
  const ids = h.categories.map(c => c.id).filter(i => i !== cid);
  if (ids.length === h.categories.length) return false;
  let at = refId ? ids.indexOf(refId) : -1;
  at = at < 0 ? ids.length : at + (after ? 1 : 0);
  ids.splice(at, 0, cid);
  ed.catOrder = ids;
  applyCatalog(); touchSettings();
  return true;
}
/* catalog an item under another manufacturer */
function setItemBrand(h, id, brand, quiet) {
  brand = String(brand || "").trim().slice(0, 60);
  const e = ITEM.get(id);
  if (!e || !brand || brand === e.it.brand) return false;
  const ed = catEdits(h.id);
  if (e.it.own) { const d = ownNew(h.id, id); if (d) d.brand = brand; }
  else {
    const base = BITEM.get(id), o = { ...(ed.items[id] || {}) };
    if (brand === base.brand) delete o.brand; else o.brand = brand;
    if (Object.keys(o).length) ed.items[id] = o; else delete ed.items[id];
  }
  if (!quiet) { applyCatalog(); touchSettings(); }
  return true;
}
/* rename a manufacturer heading inside a group: every item under it gets the new name */
function renameBrandInGroup(h, gkey, from, to) {
  const [c, sId, g] = splitKey(gkey), s = subOf(h, c, sId);
  if (!s || !String(to || "").trim()) return 0;
  let n = 0;
  for (const it of s.items.filter(x => grpOf(x, s) === g && (x.brand || "Generic") === from)) if (setItemBrand(h, it.id, to, true)) n++;
  if (n) { applyCatalog(); touchSettings(); }
  return n;
}
/* remove a rental house item from the catalog (it can be brought back); delete one of the user's own */
function removeCatItem(h, id) {
  const e = ITEM.get(id); if (!e) return false;
  if (e.it.own) { deleteOwnItem(h, id); return true; }
  catEdits(h.id).hidden[id] = true;
  applyCatalog(); touchSettings();
  return true;
}
function restoreCatItem(h, id) { const ed = catEdits(h.id); delete ed.hidden[id]; applyCatalog(); touchSettings(); }
const hiddenItems = h => Object.keys(peekEdits(h.id).hidden || {}).map(id => BITEM.get(id)).filter(Boolean);
function resetCatItem(h, id) { const ed = catEdits(h.id); delete ed.items[id]; applyCatalog(); touchSettings(); }
/* rename a heading: a catalog category, subcategory or group, or a gear list section */
function headOrig(scope, h, k) {
  if (scope === "section") return allSections().find(s => s.id === k)?.name || k;
  const [c, s, g] = splitKey(k);
  const bc = BASE.get(h.id).find(x => x.id === c);
  if (g) return g;
  const own = customDef(h, k);  // one the user made: its own name, never its internal id
  if (own) return own.name;
  if (s) return bc?.subcategories.find(x => x.id === s)?.name || s;
  return bc?.name || c;
}
function setHead(scope, h, k, name) {
  name = String(name || "").trim().slice(0, 60);
  const orig = headOrig(scope, h, k);
  const own = scope === "section" ? (app.settings.customSections || []).find(c => c.id === k) : customDef(h, k);
  if (own) { if (name) own.name = name; if (scope !== "section") applyCatalog(); touchSettings(); return; }
  if (scope === "section") {
    const m = app.settings.sections || (app.settings.sections = {});
    if (!name || name === orig) delete m[k]; else m[k] = name;
  } else {
    const heads = catEdits(h.id).heads;
    if (!name || name === orig) delete heads[k]; else heads[k] = name;
    applyCatalog();
  }
  touchSettings();
}
const secName = id => (app.settings.sections || {})[id] || allSections().find(s => s.id === id)?.name || id;
/* the gear list sections: the built-in ones from the Word layout plus the user's own, each in the left or right column */
function allSections() {
  const out = SECTIONS.map(s => ({ ...s }));
  for (const c of app.settings.customSections || []) {
    const sec = { id: c.id, name: c.name, column: c.column === "R" ? "R" : "L", custom: true };
    const j = c.after ? out.findIndex(s => s.id === c.after) : out.findIndex(s => s.column === sec.column);
    out.splice(j < 0 ? out.length : c.after ? j + 1 : j, 0, sec);
  }
  // the order the user dragged the sections into on the Camera List (and each one's column on the page): the left column, then the
  // right, each top to bottom. A section the order doesn't know yet keeps its place after the ones it knows, in its column
  const ord = app.settings.secOrder;
  if (Array.isArray(ord) && ord.length) {
    const at = new Map(ord.map(([id, col], i) => [id, { i, col: col === "R" ? "R" : "L" }]));
    out.forEach((s, i) => { const o = at.get(s.id); if (o) s.column = o.col; s._r = o ? o.i : 1e4 + i; });
    out.sort((a, b) => (a.column === b.column ? 0 : a.column === "L" ? -1 : 1) || a._r - b._r);
    out.forEach(s => delete s._r);
  }
  return out;
}
/* a section dragged before or after another (taking that one's column): the whole order is kept */
function moveSection(id, ref, after, col) {
  const AS = allSections(), me = AS.find(s => s.id === id); if (!me || id === ref) return false;
  const rest = AS.filter(s => s.id !== id), j = rest.findIndex(s => s.id === ref); if (j < 0) return false;
  me.column = col === "R" ? "R" : "L";
  rest.splice(after ? j + 1 : j, 0, me);
  const next = rest.map(s => [s.id, s.column]);
  if (JSON.stringify(next) === JSON.stringify(AS.map(s => [s.id, s.column]))) return false;
  app.settings.secOrder = next; touchSettings(); return true;
}
function addSection(name, pos) {
  const [column, after] = String(pos || "R|").split("|");
  const id = uid("us-");
  (app.settings.customSections || (app.settings.customSections = [])).push({ id, name: String(name).trim().slice(0, 60), column: column === "L" ? "L" : "R", after: after || "" });
  const ord = app.settings.secOrder;
  if (Array.isArray(ord) && ord.length) { const col = column === "L" ? "L" : "R", j = after ? ord.findIndex(([x]) => x === after) : ord.findIndex(([, c]) => c === col); ord.splice(j < 0 ? (col === "L" ? 0 : ord.length) : after ? j + 1 : j, 0, [id, col]); }
  touchSettings();
  return id;
}
function deleteSection(id) {
  app.settings.customSections = (app.settings.customSections || []).filter(c => c.id !== id)
    .map(c => c.after === id ? { ...c, after: "" } : c);
  if (app.settings.sections) delete app.settings.sections[id];
  if (Array.isArray(app.settings.secOrder)) app.settings.secOrder = app.settings.secOrder.filter(([x]) => x !== id);
  touchSettings();
}
/* where a new section can go: top of a column, or after any section */
function sectionSlots(sel) {
  const AS = allSections(), opt = (v, t) => `<option value="${esc(v)}" ${v === sel ? "selected" : ""}>${esc(t)}</option>`;
  return ["L", "R"].map(col => `<optgroup label="${col === "L" ? "Left column" : "Right column"}">${opt(col + "|", `Top of the ${col === "L" ? "left" : "right"} column`)}${AS.filter(s => s.column === col).map(s => opt(col + "|" + s.id, `${col === "L" ? "Left" : "Right"} column, after ${secName(s.id)}`)).join("")}</optgroup>`).join("");
}

/* ---------- storage: browser copy always, account copy when available ---------- */
const LS_KEY = "accam-productions-v1", LS_UI = "accam-ui-v1", LS_SET = "accam-settings-v1";
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? d; } catch (e) { return d; } };
let lsFailed = false;
const lsPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); lsFailed = false; } catch (e) {
  if (!lsFailed) { lsFailed = true; try { const live = app.storage === "cloud" && app.saveKind !== "offline" && !(typeof navigator !== "undefined" && navigator.onLine === false);
    toast(live ? "This phone's storage is full. Your lists are still saved to your account." : app.storage === "cloud" ? "This phone's storage is full and your account can't be reached: new changes may be lost when the app closes. Connect, or free some space." : "This phone's storage is full: new changes may not be kept. Free some space, or sign in to save to your account."); } catch (x) {} } } };
const lsSave = () => lsPut(LS_KEY, app.productions);
const uiSave = () => lsPut(LS_UI, { view: app.view === "production" ? "production" : "home", pid: app.pid, tab: app.tab, at: Date.now() });
const RESUME_MS = 15 * 60 * 1000;  // back within 15 minutes (say, after sending the list on WhatsApp): the same list; later: the home page
const needsWelcome = () => !app.settings.welcomed && !app.productions.length && !((app.settings.me || {}).name);

let COL = null;
const timers = new Map(), chains = new Map(), dirty = new Set(), tries = new Map(), rejectedSaid = new Set();
/* productions deleted on purpose are remembered for 90 days (id → when), in the settings that travel with the account, so another
   phone that still holds a copy drops it instead of sending it back up */
const GONE_MS = 90 * 864e5;
function goneMerge(a, b) { const o = {}, now = Date.now(); for (const g of [a, b]) for (const [k, t] of Object.entries(g || {})) if (now - t < GONE_MS && !(o[k] >= t)) o[k] = t; return o; }
let prevRemote = new Set();
const SETTINGS_ID = "settings";
/* the settings travel as one document, but each setting in it carries the time it last changed (settings._t), so two phones that
   changed different things both keep their changes: for each setting the newer one wins, not the newer document */
const SET_META = new Set(["_t", "updatedAt", "gone", "v"]);
/* saved data carries the version of its shape (v). Older data is brought up to date as it is read (from this phone, the account
   or a lists file); data saved by a newer version of the app is kept as it is, and the page asks for a reload to get that version */
const SCHEMA = 2;
let newerSaid = false;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
/* data from another phone, the account or a file is checked before it's drawn: a list always has its lines as an object, and a
   camera's color is a color (it goes into a style attribute) and its letter and key are text */
function dataFix(o, kind) {
  if (kind === "production") {
    if (!isObj(o.items)) o.items = {};
    for (const [id, l] of Object.entries(o.items)) if (!isObj(l)) delete o.items[id];
  }
  const cams = o.cams;
  if (Array.isArray(cams)) {
    for (let i = cams.length - 1; i >= 0; i--) { const c = cams[i]; if (!isObj(c)) { cams.splice(i, 1); continue; } if (!isHex(c.col)) c.col = "#1e9be8"; c.k = String(c.k ?? ""); c.L = String(c.L ?? "A"); }
  }
}
function upData(o, kind) {
  if (!o || typeof o !== "object") return o;
  dataFix(o, kind);
  if ((o.v || 0) > SCHEMA) { if (!newerSaid && typeof document !== "undefined" && document.getElementById && document.getElementById("toast")) { newerSaid = true; setTimeout(() => toast("Some of your lists were saved by a newer version of the app. Reload to update."), 800); } return o; }
  if (kind === "production") for (const l of Object.values(o.items || {})) wlFix(l);   // v1: wireless video sets as TX and RX
  if (kind === "production" && (o.v || 0) < 2) for (const [id, l] of Object.entries(o.items || {})) if (l.tx !== undefined && !wlBal(l) && wlEven(id, l)) { const n = Math.max(l.tx || 0, l.rx || 0); l.tx = n; l.rx = n; l.qty = n; l.sets = n; }   // v2: a 1:1 set is whole sets
  o.v = SCHEMA;
  return o;
}
const stab = v => JSON.stringify(v, (k, x) => x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x);  // the same for the same content, whatever the key order
let setPrev = null;   // each setting as it was last stamped
function setPrevReset() { setPrev = {}; for (const k of Object.keys(app.settings)) if (!SET_META.has(k)) setPrev[k] = stab(app.settings[k]); }
function setStamp() {
  const S = app.settings, t = S._t || (S._t = {}), now = Date.now();
  if (!setPrev) { setPrevReset(); return; }
  for (const k of new Set([...Object.keys(S), ...Object.keys(setPrev)])) {
    if (SET_META.has(k)) continue;
    const j = S[k] === undefined ? undefined : stab(S[k]);
    if (j !== setPrev[k]) { t[k] = now; if (j === undefined) delete setPrev[k]; else setPrev[k] = j; }
  }
}
/* this phone's settings (L) and the account's (R), setting by setting. In a document that stamps its settings, one without a stamp
   hasn't changed since (time 0); a document from an older version of the app, without stamps, counts every setting from its own time.
   On a tie with different content the account's is taken, so two phones never keep sending their own back and forth.
   A name and phone typed here are never lost to an account that has none. Says which side brought something the other lacks. */
function setMerge(L, R) {
  const o = { ...R }, t = { ...(R._t || {}) }; let fromL = false, fromR = false;
  const when = (S, k) => S._t ? S._t[k] || 0 : S.updatedAt || 0;
  for (const k of new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(L._t || {}), ...Object.keys(R._t || {})])) {
    if (SET_META.has(k)) continue;
    const tl = when(L, k), tr = when(R, k), same = stab(L[k]) === stab(R[k]);
    const meL = k === "me" && L.me && (L.me.name || L.me.phone) && !(R.me && (R.me.name || R.me.phone));
    if (same) { const m = Math.max(tl, tr); if (m) t[k] = m; continue; }
    if (tl > tr || meL) { if (L[k] === undefined) delete o[k]; else o[k] = L[k]; t[k] = Math.max(tl, meL ? Date.now() : 0); fromL = true; }
    else { if (tr) t[k] = tr; fromR = true; }
  }
  o._t = t; o.gone = goneMerge(L.gone, R.gone); o.updatedAt = Math.max(L.updatedAt || 0, R.updatedAt || 0);
  return { s: o, fromL, fromR };
}

/* a list travels as one document, but each line in it (and each other field: name, dates, cameras…) carries the time it last
   changed (p._t; a line as "i:<id>"), so two phones that changed different lines both keep their changes. A line deleted keeps its
   time with no line: that is how the other phone learns it was deleted, and not just missing from an older copy */
const PROD_META = new Set(["id", "_t", "_w", "updatedAt", "v"]);
const prodPrev = new Map();   // list id → each field and line as it was last stamped
function prodKeys(p) { const o = {}; for (const k of Object.keys(p)) if (!PROD_META.has(k) && k !== "items") o[k] = stab(p[k]); for (const [id, l] of Object.entries(p.items || {})) o["i:" + id] = stab(l); return o; }
function prodPrevReset(p) { if (p && p.id) prodPrev.set(p.id, prodKeys(p)); }
function prodStamp(p) {
  const now = Date.now(), t = p._t || (p._t = {}), was = prodPrev.get(p.id) || {}, is = prodKeys(p);
  for (const k of new Set([...Object.keys(was), ...Object.keys(is)])) if (was[k] !== is[k]) t[k] = now;
  for (const [k, w] of Object.entries(t)) if (k.startsWith("i:") && !(k in is) && now - w > GONE_MS) delete t[k];   // a deleted line is remembered 90 days
  prodPrev.set(p.id, is);
}
const prodGet = (p, k) => k.startsWith("i:") ? (p.items || {})[k.slice(2)] : p[k];
/* this phone's copy of a list (L) and the account's (R), field by field and line by line: the newer change wins. Something on one
   side only is kept, unless the other side deleted it later. On a tie the account's is taken. A copy from an older version of the
   app, without times, counts everything from its own time */
function prodMerge(L, R) {
  const o = { ...R, items: { ...(R.items || {}) } }, t = { ...(R._t || {}) }; let fromL = false, fromR = false;
  const when = (S, k) => S._t ? S._t[k] || 0 : S.updatedAt || 0;
  const keys = S => [...Object.keys(S).filter(k => !PROD_META.has(k) && k !== "items"), ...Object.keys(S.items || {}).map(id => "i:" + id), ...Object.keys(S._t || {})];
  for (const k of new Set([...keys(L), ...keys(R)])) {
    const vl = prodGet(L, k), vr = prodGet(R, k), tl = when(L, k), tr = when(R, k);
    const put = v => { if (k.startsWith("i:")) { if (v === undefined) delete o.items[k.slice(2)]; else o.items[k.slice(2)] = v; } else if (v === undefined) delete o[k]; else o[k] = v; };
    if (stab(vl) === stab(vr)) { const m = Math.max(tl, tr); if (m) t[k] = m; continue; }
    const takeL = vr === undefined ? tl >= tr : vl === undefined ? tl > tr : tl > tr;
    if (takeL) { put(vl); if (tl) t[k] = tl; fromL = true; }
    else { if (tr) t[k] = tr; fromR = true; }
  }
  o._t = t; o.updatedAt = Math.max(L.updatedAt || 0, R.updatedAt || 0);
  return { p: o, fromL, fromR };
}

/* where the lists are kept: said in Settings, next to the account. The top bar only speaks up when the account can't be reached */
const storageText = () => (app.storage === "cloud" ? "Saved to your account" : "Saved in this browser");
function setSaveState(kind) {
  const el = document.getElementById("saveState");
  app.saveKind = kind;
  el.className = "save-state " + (kind || "");
  el.textContent = kind === "offline" ? "Can't reach your account yet" : "";
  const st = document.getElementById("storeLine"); if (st) st.textContent = kind === "saving" ? "Saving…" : kind === "offline" ? "Can't reach your account yet" : storageText();
}
function schedule(id) {
  dirty.add(id);
  setSaveState("saving");
  clearTimeout(timers.get(id));
  timers.set(id, setTimeout(() => flush(id), 700));
}
function touch(p) { if (p && p.browse) return; p.updatedAt = Date.now(); prodStamp(p); lsSave(); schedule(p.id); }
function touchSettings() { MERGED.clear(); setStamp(); app.settings.updatedAt = Date.now(); lsPut(LS_SET, app.settings); schedule(SETTINGS_ID); }
function flush(id) {
  timers.delete(id);
  const prev = chains.get(id) || Promise.resolve();
  const run = prev.then(async () => {
    const body = id === SETTINGS_ID ? app.settings : app.productions.find(x => x.id === id);
    // saved by a newer version of the app: this older one never writes over it (the page already asks for a reload)
    if (body && (body.v || 0) > SCHEMA) { dirty.delete(id); tries.delete(id); if (!dirty.size && !timers.size) setSaveState("saved"); return; }
    if (body && COL) {
      try { await COL.doc(id).set(JSON.parse(JSON.stringify(body, (k, v) => k === "_w" ? undefined : v))); }
      catch (e) {
        const full = e && (e.code === "quota_exceeded" || e.code === "resource_exhausted");
        if (full && !tries.get(id)) toast("Your account is busy or full right now. Changes are kept on this phone and sent again in a minute.");
        if (e && e.code === "invalid_argument") {  // the account refused this one document (too big, say): the others keep syncing
          const pr = app.productions.find(x => x.id === id);
          if (!rejectedSaid.has(id)) { rejectedSaid.add(id); toast(`${id === SETTINGS_ID ? "Your settings" : `“${(pr && pr.name) || "A list"}”`} couldn't be saved to your account. It stays on this phone.`); }
        }
        else if (e && e.code === "revoked") { COL = null; app.storage = "local"; }
        else {  // the network, or the account busy: the change stays marked unsaved and is sent again (after 5 s, then 15 s, then every minute)
          const n = (tries.get(id) || 0) + 1; tries.set(id, n);
          if (!timers.has(id)) timers.set(id, setTimeout(() => flush(id), n === 1 ? 5000 : n === 2 ? 15000 : 60000));
          setSaveState("offline"); return;
        }
      }
    }
    tries.delete(id);
    dirty.delete(id);
    if (!dirty.size && !timers.size) setSaveState("saved");
  });
  chains.set(id, run);
  return run;
}
async function removeRemote(id) {
  if (!COL) return;
  const run = (chains.get(id) || Promise.resolve()).then(() => COL.doc(id).delete()).catch(() => {});
  chains.set(id, run);
  await run;
}
/* signed in with Google, and no name typed yet: the Google account's name fills it in (once; the user can still change it) */
function meFromAccount() {
  const u = window.AC_AUTH && window.AC_AUTH.user ? window.AC_AUTH.user() : null, me = app.settings.me || {};
  if (!u || !u.name || (me.name || "").trim() || app.settings.meFromGoogle) return;
  app.settings.me = { ...me, name: u.name }; app.settings.meFromGoogle = true; touchSettings();
  if (!typing() && (app.view === "home" || app.view === "settings")) render();
}
/* the name and phone in Settings are saved as they are typed (a moment after the last key) and when the field is left; a small
   "Saved" beside them says so, so no Save button is needed */
let meT = 0;
function meSave(f) {
  clearTimeout(meT); if (!f || !f.elements) return;
  const me = { name: f.elements.name.value.trim().slice(0, 80), phone: f.elements.phone.value.trim().slice(0, 30) }, was = app.settings.me || {};
  if (me.name === (was.name || "") && me.phone === (was.phone || "")) return;
  app.settings.me = me; app.settings.meFromGoogle = true; touchSettings();
  const s = document.getElementById("meSaved"); if (s) { s.hidden = false; replay(s, "pop"); }
  const h = document.querySelector(".me-head .me-t b"); if (h) h.textContent = me.name || "Your details";
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("input", e => { const t = e.target; if (t && (t.id === "f-ac" || t.id === "f-acphone")) { const h = document.querySelector(".ac-head"); if (h) h.innerHTML = AC_CARD(document.getElementById("f-ac").value, document.getElementById("f-acphone").value) + CHEV; } });
  document.addEventListener("input", e => { const t = e.target; if (t && t.form && t.form.id === "meForm") { clearTimeout(meT); meT = setTimeout(() => meSave(t.form), 600); } });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { const f = document.getElementById("meForm"); if (f && meT) meSave(f); } });
}
function typing() { const a = document.activeElement; return !!(a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT")); }
let rfSynced = false;
async function initAccount() {
  if (!window.claude || typeof window.claude.use !== "function") return;
  let db, user;
  try { [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]); } catch (e) { return; }
  if (!db || !user) return;
  if (app.view === "welcome") wlAuthFill();  // sign-in is ready now: the welcome offers it (in its place, so typing goes on)
  const me = await user.id();
  if (!me) return;
  try { COL = db.collection("data/users/" + me); } catch (e) { COL = null; return; }
  try { FCOL = db.collection("data/users/" + me + "/f/files"); ICOL = db.collection("data/users/" + me + "/f/inbox"); } catch (e) { FCOL = ICOL = null; }
  let settled = false;
  const slow = setTimeout(() => { if (!settled) setSaveState("offline"); }, 10000);
  COL.onSnapshot(snap => {
    const docs = snap.docs.filter(d => d.exists);
    const remote = docs.filter(d => d.id !== SETTINGS_ID).map(d => ({ ...d.data(), id: d.id }));
    const rset = docs.find(d => d.id === SETTINGS_ID);
    let changed = false;
    if (!snap.metadata.fromCache && !settled) {
      settled = true; clearTimeout(slow);
      app.storage = "cloud";
      const byId = new Map(remote.map(r => [r.id, r])), rs = rset ? rset.data() : null;
      const gone = goneMerge(app.settings.gone, rs && rs.gone);
      for (const p of [...app.productions]) {
        const r = byId.get(p.id);
        if (r) continue;  // on both: merged line by line below
        else if (gone[p.id] && gone[p.id] >= (p.updatedAt || 0)) { app.productions.splice(app.productions.indexOf(p), 1); changed = true; }  // deleted on another phone: dropped here too
        else schedule(p.id);
      }
      if (!rs && app.settings.updatedAt) schedule(SETTINGS_ID);   // the account has no settings yet: this phone's go up (with the account's, they are merged below)
      setSaveState("saved");
    }
    if (rset) {
      // the account's settings and this phone's, setting by setting: what the account brings is taken in, what this phone has newer
      // (even a change still on its way up) stays and is sent up
      setStamp();
      const m = setMerge(app.settings, rset.data());
      if (m.fromR) { app.settings = upData({ favorites: {}, rules: [], ...m.s }, "settings"); if (migrateDups1()) setTimeout(touchSettings, 0); applyCatalog(); app.settings.mediaSeeded = true; lsPut(LS_SET, app.settings); setPrevReset(); changed = true; }
      else if (stab(m.s.gone) !== stab(app.settings.gone)) { app.settings.gone = m.s.gone; lsPut(LS_SET, app.settings); changed = true; }
      if (m.fromL) { if (!m.fromR) app.settings._t = m.s._t; schedule(SETTINGS_ID); }
    }
    const remoteIds = new Set(remote.map(r => r.id)), gone = app.settings.gone || {};
    for (const r of remote) {
      const i = app.productions.findIndex(p => p.id === r.id);
      if (i < 0) { if (gone[r.id] === undefined || gone[r.id] < (r.updatedAt || 0)) { const n = upData(r, "production"); app.productions.push(n); prodPrevReset(n); changed = true; } continue; }
      const L = app.productions[i];
      if ((r.updatedAt || 0) === (L.updatedAt || 0) && stab(r.items) === stab(L.items)) continue;   // the same copy (this phone's own, come back)
      // the two copies, line by line: what the account brings is taken in here (into the same list, so an open page keeps it);
      // what only this phone has, or has newer, is sent up
      prodStamp(L); const m = prodMerge(L, upData(r, "production"));
      if (m.fromR) { for (const k of Object.keys(L)) if (!(k in m.p) && k !== "_w") delete L[k]; Object.assign(L, m.p); prodPrevReset(L); changed = true; }
      if (m.fromL) { if (!m.fromR) L._t = m.p._t; L.updatedAt = Math.max(Date.now(), L.updatedAt || 0); prodPrevReset(L); schedule(L.id); }
    }
    if (!snap.metadata.fromCache) {
      for (const id of prevRemote) if (!remoteIds.has(id) && !dirty.has(id)) {
        const i = app.productions.findIndex(p => p.id === id);
        if (i >= 0) { app.productions.splice(i, 1); changed = true; }
      }
      prevRemote = remoteIds;
    }
    if (changed) {
      lsSave();
      if (app.view === "production" && !cur()) app.view = "home";
      if (!typing()) render();
    }
    if (settled) { meFromAccount(); if (!rfSynced) { rfSynced = true; rfSyncUp(); rfInboxWatch(); } }
  }, () => { settled = true; clearTimeout(slow); COL = null; app.storage = "local"; setSaveState("saved"); });
}

/* ---------- production model ---------- */
function newProduction(fields) {
  const now = Date.now();
  return { id: uid("p"), name: "", company: "", houseId: "", dp: "", ac: "", acPhone: "",
    prep: "", shootStart: "", shootEnd: "", shootDays: "", days: {}, notes: "", items: {}, createdAt: now, updatedAt: now, v: SCHEMA, ...fields };
}
/* a copy of a production with all its items, under a new id (the caller names it) */
function copyProduction(p, fields) {
  const c = JSON.parse(JSON.stringify(p));
  delete c._w; delete c.arch; delete c.check; delete c.forms;   // a copy starts with a fresh prep checklist, and without the house's forms
  return Object.assign(c, { id: uid("p"), createdAt: Date.now(), updatedAt: Date.now() }, fields || {});
}
function lineFromCatalog(id) {
  const e = ITEM.get(id);
  const l = { qty: 1, note: "", name: e.it.name, orig: e.it.name, brand: e.it.brand, section: e.it.section, cat: e.c.name, sub: e.s.name, ord: e.ord, children: [] };
  if (e.it.txrx) { l.sets = 1; l.tx = 1; l.rx = 1; l.qty = 1; }  // wireless video: counted in sets; each set starts with one TX and one RX
  return l;
}
/* a wireless video line is either whole sets (as many transmitters as receivers: 2 sets = 2 TX and 2 RX) or, once one of them is
   counted on its own, simply so many TX and so many RX. Its quantity: the sets; when uneven, the whole sets in it (one at least) */
const wlBal = l => (l.tx || 0) === (l.rx || 0);
/* which wireless video sets can come with more receivers than transmitters (or the other way round): every Teradek and every Hollyland
   (Ofir's list, 14.11); every other maker's set comes only 1:1, as whole sets: its counter counts sets, with no TX/RX drawer */
const WL_MULTI = /^(teradek|hollyland)\b/i;
function wlEven(id, l) { const e = ITEM.get(id), n = (e && e.it.name) || (l && l.name) || ""; return !!(l ? l.tx !== undefined : e && e.it.txrx) && !WL_MULTI.test(n.trim()); }
const wlFix = l => { if (l && l.tx !== undefined && !l.tx && !l.rx) { const n = l.sets || l.qty || 1; l.tx = n; l.rx = n; } return l; };  // an older line left with sets but no TX or RX: whole sets
const lineQty = l => l.tx !== undefined ? (wlBal(l) ? (l.tx || l.sets || 1) : Math.max(1, Math.min(l.tx || 0, l.rx || 0))) : (l.qty || 0);
function totals(p) {
  const v = Object.values(p.items || {});
  return { lines: v.length, pcs: v.reduce((a, x) => a + lineQty(x), 0) };
}
/* shoot days: every day from the first to the last, except Fridays and Saturdays, unless a day was switched on or off by hand (p.days) */
const isoDate = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const weekday = s => { const p = parseDate(s); return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() : -1; };
const isWeekend = s => { const w = weekday(s); return w === 5 || w === 6; };
function rangeDates(a, b) {
  const pa = parseDate(a), pb = parseDate(b || a), out = [];
  if (!pa || !pb) return out;
  for (let t = Date.UTC(pa.y, pa.m - 1, pa.d), end = Date.UTC(pb.y, pb.m - 1, pb.d); t <= end && out.length < 400; t += 86400000) {
    const d = new Date(t); out.push(isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
  }
  return out;
}
function dayOn(days, s) { const o = (days || {})[s]; return o !== undefined ? !!o : !isWeekend(s); }
const countShootDays = (a, b, days) => rangeDates(a, b).filter(d => dayOn(days, d)).length;
function shootDays(p) { return p.shootDays ? Number(p.shootDays) : countShootDays(p.shootStart, p.shootEnd, p.days); }
/* shoot days picked one by one (a working weekday off inside the range): the days themselves, in runs: 3–5.11, 10.11, 25.11.26 */
const shootOn = (a, b, days) => rangeDates(a, b).filter(d => dayOn(days, d));
const shootSplit = (a, b, days) => !!a && rangeDates(a, b).some(d => !isWeekend(d) && !dayOn(days, d));
function fmtRuns(on, fmt = fmtShort) {
  const runs = []; let r = null;
  for (const d of on) { const pd = parseDate(d), t = Date.UTC(pd.y, pd.m - 1, pd.d);
    if (r && t - r.t === 86400000) { r.b = d; r.t = t; } else { r = { a: d, b: d, t }; runs.push(r); } }
  const dm = s => { const q = parseDate(s); return fmt === fmtDoc ? `${String(q.d).padStart(2, "0")}.${String(q.m).padStart(2, "0")}` : `${q.d}.${q.m}`; };
  return runs.map((x, i) => { const last = i === runs.length - 1, pa = parseDate(x.a), pb = parseDate(x.b);
    const end = last ? fmt(x.b) : dm(x.b);
    if (x.a === x.b) return end;
    return (pa.m === pb.m && pa.y === pb.y ? (fmt === fmtDoc ? String(pa.d).padStart(2, "0") : String(pa.d)) : dm(x.a)) + "–" + end; }).join(", ");
}
// the shoot dates written short: the range, or the days themselves when they were picked one by one (and fit)
function shootWhenText(a, b, days, fmt = fmtShort, max = 0) {
  if (!a) return "";
  if (days && shootSplit(a, b, days)) { const t = fmtRuns(shootOn(a, b, days), fmt); if (!max || t.length <= max) return t; }
  return b && b !== a ? `${fmt(a)} – ${fmt(b)}` : fmt(a);
}

/* camera default batteries */
/* "Any camera": a package for every camera of a rental house (its id: "<house>:*camera"); one set for each camera on the list */
const isAnyCam = id => /:\*camera$/.test(id || "");
const anyCamOf = hid => hid + ":*camera";
const camCatOf = h => h && h.categories.find(c => [c.direct, ...c.subcategories].some(s => s.items.some(it => it.camera)));
function ruleMatches(r, e) {
  if (r.kind === "item") return !!e && (e.it.id === r.when || (r.also || []).includes(e.it.id) || (isAnyCam(r.when) && e.h.id === r.when.split(":")[0] && !!e.it.camera && !e.it.camera.film)) && (!!r.text || ITEM.has(r.add));
  if (!e || !e.it.camera) return false;
  if (r.kind === "media") return (e.it.camera.media || []).length > 0;
  if (e.it.camera.film || e.it.camera.sensor === "fixed") return false;
  if (r.match.brand) return e.it.brand === r.match.brand;
  if (r.match.key) return flat(e.it.name).includes(r.match.key);
  return false;
}
const capGB = n => { const m = /(\d+(?:\.\d+)?)\s*(TB|GB)/i.exec(n); return m ? parseFloat(m[1]) * (m[2].toUpperCase() === "TB" ? 1000 : 1) : 0; };
function resolveMedia(e, houseId) {
  for (const type of e.it.camera.media) {
    let best = null;
    for (const [id, x] of ITEM) if (x.h.id === houseId && x.s.id === "media" && grpOf(x.it, x.s) === type && (!best || capGB(x.it.name) > capGB(best.label))) best = { id, label: x.it.name, type };
    if (best) return best;
  }
  const t = e.it.camera.media[0];
  return { id: "auto-card-" + flat(t), label: t + " card", type: t };
}
/* a card reader for a camera's cards: one in the house's Card Readers of that card type, else a multi-card reader that names it */
const READER_WORD = { "SD": /\bSD\b/i, "microSD": /micro\s*SD/i, "CF": /\bCF\b/, "CFast 2.0": /CFast/i, "CFexpress Type B": /CFexpress/i, "CFexpress Type A": /CFexpress[^/]*Type A|Type A/i };
function resolveReader(type, houseId) {
  if (!type) return null;
  let multi = null;
  for (const [id, x] of ITEM) {
    if (x.h.id !== houseId || x.s.id !== "card_readers") continue;
    const g = grpOf(x.it, x.s);
    if (g === type) return { id, label: x.it.name };
    if (!multi && READER_WORD[type] && READER_WORD[type].test(x.it.name)) multi = { id, label: x.it.name };
  }
  return multi;
}
const pkTextId = t => "pkt-" + String(t).toLowerCase().replace(/\s+/g, "-").slice(0, 60);   // a package's free-text line on a list
function resolveTarget(r, e, houseId) { return r.kind === "item" ? r.text ? { id: pkTextId(r.text), label: r.text } : { id: r.add, label: ITEM.get(r.add).it.name } : r.kind === "media" ? resolveMedia(e, houseId) : resolveBattery(r, houseId); }
function resolveBattery(r, houseId) {
  const b = r.battery;
  for (const [id, e] of ITEM) {
    if (e.h.id !== houseId || e.it.section !== "power") continue;
    const f = flat(e.it.name);
    if (b.flat ? f === b.flat : (b.tokens || []).every(t => f.includes(t))) return { id, label: e.it.name };
  }
  if (b.flat) {  // a battery picked from the other house: try its words
    const words = norm(b.label).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && /\d/.test(w) || ["fxlion", "swit", "sony", "idx", "anton"].includes(w));
    if (words.length) for (const [id, e] of ITEM) {
      if (e.h.id !== houseId || e.it.section !== "power") continue;
      const f = flat(e.it.name);
      if (words.every(w => f.includes(w))) return { id, label: e.it.name };
    }
  }
  return { id: "auto-" + flat(b.label), label: b.label };
}
/* ---------- cards and recording time ----------
   Each camera on a list keeps, for the Media tab, the card its figures use and the format it records
   (l.rec = { card, gb?, codec, mode, fps } or { card, mbps }): from these, how long one card lasts.
   Where the numbers come from:
   ARRI: ARRI's Formats & Data Rate Calculator (bytes per frame; Codex Compact Drive sizes as the camera sees them).
   RED: RED's recording-time tool (14-bit raw ÷ REDCODE ratio, held to the camera's write speed, + 5%).
   Sony X-OCN: bits per pixel from Sony's VENICE 2 record-time table. Sony XAVC-I/L: Sony's FX9 record-time table.
   Sony XAVC S / HS: Sony's spec sheets (Mbps). Canon: Canon's spec sheets (Mbps at 25p).
   Blackmagic RAW: Blackmagic's own calculator (12-bit ÷ ratio, + 4 KB a frame). ProRes: Apple's ProRes white paper.
   DJI ProRes RAW: the middle of DJI's published range.
   Codec kinds (t): B bytes a frame · bpp bits a pixel · pr Apple ProRes [HD, UHD] bits a pixel · braw ratio [low, high]
   · red least REDCODE ratio · M25 / M24 Mbps at 25p / 23.98p, growing with the frame rate · Mfix [[up to fps, Mbps]] */
const REC_ARRI = {"alexa35":[{"n":"ARRIRAW","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,75,23219804],["4.6K 16:9",4608,2592,75,19032748],["4K 16:9",4096,2304,120,15057612],["3.8K 16:9 → UHD",3840,2160,120,13243186],["4K 2:1",4096,2048,120,13394542],["3.3K 6:5",3328,2790,100,14814618],["3K 1:1",3072,3072,100,15057612]]},{"n":"ProRes 4444 XQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,60,16417365],["4.6K 16:9 → 4K",4096,2304,75,9257057],["4K 16:9",4096,2304,100,10678869],["4K 16:9 → UHD",3840,2160,120,9400917],["4K 16:9 → 2K",2048,1152,120,2777685],["4K 16:9 → HD",1920,1080,120,2458197],["4K 2:1",4096,2048,120,8237328],["3.3K 6:5",3328,2790,75,10506837],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,90,7037525],["3K 1:1",3072,3072,90,9257057],["3K 1:1 → 3.8K 2:1 Ana 2x",3840,1920,100,7248795],["2.7K 8:9 → UHD 16:9 Ana 2x",3840,2160,100,8144956],["2K 16:9 S16",2048,1152,120,2376710]]},{"n":"ProRes 4444","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,60,10986069],["4.6K 16:9 → 4K",4096,2304,75,6201079],["4K 16:9",4096,2304,100,7164501],["4K 16:9 → UHD",3840,2160,120,6312533],["4K 16:9 → 2K",2048,1152,120,1897045],["4K 16:9 → HD",1920,1080,120,1688149],["4K 2:1",4096,2048,120,5520903],["3.3K 6:5",3328,2790,75,7049813],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,90,4735573],["3K 1:1",3072,3072,90,6201079],["3K 1:1 → 3.8K 2:1 Ana 2x",3840,1920,100,4860852],["2.7K 8:9 → UHD 16:9 Ana 2x",3840,2160,100,5456809],["2K 16:9 S16",2048,1152,120,1612650]]},{"n":"ProRes 422 HQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,60,7377493],["4.6K 16:9 → 4K",4096,2304,75,4160652],["4K 16:9",4096,2304,100,4825685],["4K 16:9 → UHD",3840,2160,120,4260437],["4K 16:9 → 2K",2048,1152,120,1315413],["4K 16:9 → HD",1920,1080,120,1172053],["4K 2:1",4096,2048,120,3708635],["3.3K 6:5",3328,2790,75,4751957],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,90,3207765],["3K 1:1",3072,3072,90,4160652],["3K 1:1 → 3.8K 2:1 Ana 2x",3840,1920,100,3268685],["2.7K 8:9 → UHD 16:9 Ana 2x",3840,2160,100,3664739],["2K 16:9 S16",2048,1152,120,1100610]]}],"alexa35xtreme":[{"n":"ARRIRAW","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,80,23835221],["4.6K 16:9",4608,2592,95,19554901],["4K 16:9",4096,2304,125,15479381],["3.8K 16:9 → UHD",3840,2160,140,13623893],["3.8K 2.39:1",3840,1608,190,10179157],["3.3K 6:5",3328,2790,120,15233621],["2K 16:9 S16",2048,1152,330,3977813],["HD 16:9 S16",1920,1080,330,3514965]]},{"n":"ARRICORE","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,10728021],["4.6K 16:9",4608,2592,150,8802901],["4K 16:9",4096,2304,150,7201365],["3.8K 16:9 → UHD",3840,2160,150,6156885],["3.8K 2.39:1",3840,1608,240,4620885],["3.3K 6:5",3328,2790,120,7139925],["2K 16:9 S16",2048,1152,330,1909333],["HD 16:9 S16",1920,1080,330,1647189]]},{"n":"ProRes 4444 XQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,16417365],["4.6K 16:9",4608,2592,150,13476437],["4K 16:9",4096,2304,150,10678869],["4K 16:9 → UHD",3840,2160,150,9400917],["4K 16:9 → 2K",2048,1152,150,2777685],["4K 16:9 → HD",1920,1080,150,2458197],["3.8K 16:9 → UHD",3840,2160,150,9400917],["3.8K 2.39:1",3840,1608,240,7037525],["3.3K 6:5",3328,2790,120,10506837],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,120,7037525],["2K 16:9 S16",2048,1152,330,2777685],["HD 16:9 S16",1920,1080,330,2458197]]},{"n":"ProRes 4444","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,10986069],["4.6K 16:9",4608,2592,150,9028181],["4K 16:9",4096,2304,150,7164501],["4K 16:9 → UHD",3840,2160,150,6312533],["4K 16:9 → 2K",2048,1152,150,1897045],["4K 16:9 → HD",1920,1080,150,1688149],["3.8K 16:9 → UHD",3840,2160,150,6312533],["3.8K 2.39:1",3840,1608,240,4735573],["3.3K 6:5",3328,2790,120,7049813],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,120,4735573],["2K 16:9 S16",2048,1152,330,1897045],["HD 16:9 S16",1920,1080,330,1688149]]},{"n":"ProRes 422 HQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,7377493],["4.6K 16:9",4608,2592,150,6070869],["4K 16:9",4096,2304,150,4825685],["4K 16:9 → UHD",3840,2160,150,4260437],["4K 16:9 → 2K",2048,1152,150,1315413],["4K 16:9 → HD",1920,1080,150,1172053],["3.8K 16:9 → UHD",3840,2160,150,4260437],["3.8K 2.39:1",3840,1608,240,3207765],["3.3K 6:5",3328,2790,120,4751957],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,120,3207765],["2K 16:9 S16",2048,1152,330,1315413],["HD 16:9 S16",1920,1080,330,1172053]]}],"miniLF":[{"n":"ARRIRAW","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,20180724],["4.5K LF 2.39:1",4448,1856,60,12097704],["3.8K LF 16:9 → UHD",3840,2160,60,12153648],["2.8K LF 1:1",2880,2880,60,12153648],["3.4K S35 3:2",3424,2202,60,11049408]]},{"n":"ProRes 4444 XQ","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,13624663],["4.5K LF 2.39:1",4448,1856,60,8144087],["4.3K LF 16:9 → UHD",3840,2160,48,8068513],["4.3K LF 16:9 → HD",1920,1080,75,2020097],["3.8K LF 16:9 → UHD",3840,2160,60,8068513],["3.8K LF 16:9 → 2K",2048,1152,90,2300098],["3.8K LF 16:9 → HD",1920,1080,90,2020097],["2.8K LF 1:1",2880,2880,60,7173513],["3.2K S35 16:9",3200,1800,75,5604200],["2.8K S35 4:3",2880,2160,75,6456296],["2.8K S35 16:9 → HD",1920,1080,100,2020097]]},{"n":"ProRes 4444","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,9193857],["4.5K LF 2.39:1",4448,1856,60,5447426],["4.3K LF 16:9 → UHD",3840,2160,48,5380390],["4.3K LF 16:9 → HD",1920,1080,75,1348084],["3.8K LF 16:9 → UHD",3840,2160,60,5380390],["3.8K LF 16:9 → 2K",2048,1152,90,1536130],["3.8K LF 16:9 → HD",1920,1080,90,1348084],["2.8K LF 1:1",2880,2880,60,4783890],["3.2K S35 16:9",3200,1800,75,3740000],["2.8K S35 4:3",2880,2160,75,4308064],["2.8K S35 16:9 → HD",1920,1080,100,1348084]]},{"n":"ProRes 422 HQ","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,6129238],["4.5K LF 2.39:1",4448,1856,60,3631617],["4.3K LF 16:9 → UHD",3840,2160,48,3588094],["4.3K LF 16:9 → HD",1920,1080,75,900079],["3.8K LF 16:9 → UHD",3840,2160,60,3588094],["3.8K LF 16:9 → 2K",2048,1152,90,1024057],["3.8K LF 16:9 → HD",1920,1080,90,900079],["2.8K LF 1:1",2880,2880,60,3828494],["3.2K S35 16:9",3200,1800,75,2496200],["2.8K S35 4:3",2880,2160,75,2872276],["2.8K S35 16:9 → HD",1920,1080,100,900079]]}],"mini":[{"n":"ARRIRAW","t":"B","m":[["16:9 2.8K",2880,1620,48,6999351],["Open Gate 3.4K",3424,2202,30,11311008],["4:3 2.8K",2880,2160,30,11311008],["16:9 HD Ana.",1920,2160,30,11311008],["2.39:1 2K Ana.",2560,2145,30,11311008]]},{"n":"ProRes 4444 XQ","t":"B","m":[["16:9 HD → HD",1920,1080,120,2322432],["S16 HD → HD",1920,1080,120,2322432],["16:9 HD Ana. → HD",1920,1080,120,2322432],["16:9 2K → 2K",2048,1152,120,2642412],["2.39:1 2K Ana. → 2K",2048,858,120,1968046],["16:9 3.2K",3200,1800,30,6451200],["16:9 4K UHD → UHD",3840,2160,30,9289728],["4:3 2.8K",2880,2160,50,6967296]]},{"n":"ProRes 4444","t":"B","m":[["16:9 HD → HD",1920,1080,200,1548288],["S16 HD → HD",1920,1080,200,1548288],["16:9 HD Ana. → HD",1920,1080,120,1548288],["16:9 2K → 2K",2048,1152,200,1761608],["2.39:1 2K Ana. → 2K",2048,858,120,1312031],["16:9 3.2K",3200,1800,60,4300800],["16:9 4K UHD → UHD",3840,2160,60,6193152],["4:3 2.8K",2880,2160,50,4644864]]},{"n":"ProRes 422 HQ","t":"B","m":[["16:9 HD → HD",1920,1080,200,1032192],["S16 HD → HD",1920,1080,200,1032192],["16:9 HD Ana. → HD",1920,1080,120,1032192],["16:9 2K → 2K",2048,1152,200,1174405],["2.39:1 2K Ana. → 2K",2048,858,120,874687],["16:9 3.2K",3200,1800,60,2867200],["16:9 4K UHD → UHD",3840,2160,60,4128768],["4:3 2.8K",2880,2160,50,3096576]]},{"n":"ProRes 422","t":"B","m":[["16:9 HD → HD",1920,1080,200,688248],["S16 HD → HD",1920,1080,200,688248],["16:9 HD Ana. → HD",1920,1080,120,688248],["16:9 2K → 2K",2048,1152,200,783073],["2.39:1 2K Ana. → 2K",2048,858,120,583226],["16:9 3.2K",3200,1800,60,1911800],["16:9 4K UHD → UHD",3840,2160,60,2752992],["4:3 2.8K",2880,2160,50,2064744]]},{"n":"ProRes 422 LT","t":"B","m":[["16:9 HD → HD",1920,1080,200,479232],["S16 HD → HD",1920,1080,200,479232],["16:9 HD Ana. → HD",1920,1080,120,479232],["16:9 2K → 2K",2048,1152,200,545260],["2.39:1 2K Ana. → 2K",2048,858,120,406105],["16:9 3.2K",3200,1800,60,1331200],["16:9 4K UHD → UHD",3840,2160,60,1916928],["4:3 2.8K",2880,2160,50,1437696]]}],"amira":[{"n":"ARRIRAW","t":"B","m":[["16:9 2.8K",2880,1620,48,6999351]]},{"n":"ProRes 4444 XQ","t":"B","m":[["16:9 HD → HD",1920,1080,120,2322432],["S16 HD → HD",1920,1080,120,2322432],["16:9 2K → 2K",2048,1152,120,2642412],["16:9 3.2K",3200,1800,30,6451200],["16:9 4K UHD → UHD",3840,2160,30,9289728]]},{"n":"ProRes 4444","t":"B","m":[["16:9 HD → HD",1920,1080,200,1548288],["S16 HD → HD",1920,1080,200,1548288],["16:9 2K → 2K",2048,1152,200,1761608],["16:9 3.2K",3200,1800,60,4300800],["16:9 4K UHD → UHD",3840,2160,60,6193152]]},{"n":"ProRes 422 HQ","t":"B","m":[["16:9 HD → HD",1920,1080,200,1032192],["S16 HD → HD",1920,1080,200,1032192],["16:9 2K → 2K",2048,1152,200,1174405],["16:9 3.2K",3200,1800,60,2867200],["16:9 4K UHD → UHD",3840,2160,60,4128768]]},{"n":"ProRes 422","t":"B","m":[["16:9 HD → HD",1920,1080,200,688248],["S16 HD → HD",1920,1080,200,688248],["16:9 2K → 2K",2048,1152,200,783073],["16:9 3.2K",3200,1800,60,1911800],["16:9 4K UHD → UHD",3840,2160,60,2752992]]},{"n":"ProRes 422 LT","t":"B","m":[["16:9 HD → HD",1920,1080,200,479232],["S16 HD → HD",1920,1080,200,479232],["16:9 2K → 2K",2048,1152,200,545260],["16:9 3.2K",3200,1800,60,1331200],["16:9 4K UHD → UHD",3840,2160,60,1916928]]}],"alexaClassic":[{"n":"ProRes 4444 XQ","t":"B","m":[["16:9 → HD",1920,1080,60,2327557],["16:9 → 2K",2048,1152,60,2659333],["4:3 → 2K",2048,1536,48,3544069]]},{"n":"ProRes 4444","t":"B","m":[["16:9 → HD",1920,1080,60,1553413],["16:9 → 2K",2048,1152,60,1774597],["4:3 → 2K",2048,1536,48,2364421]]},{"n":"ProRes 422 HQ","t":"B","m":[["16:9 → HD",1920,1080,120,1037317],["16:9 → 2K",2048,1152,60,1184773],["4:3 → 2K",2048,1536,48,1577989]]},{"n":"ProRes 422","t":"B","m":[["16:9 → HD",1920,1080,120,693253],["16:9 → 2K",2048,1152,60,791557],["4:3 → 2K",2048,1536,48,1053701]]}]};
const PR = { "ProRes 4444 XQ": [8.045, 6.4], "ProRes 4444": [5.31, 4.268], "ProRes 422 HQ": [3.54, 2.844], "ProRes 422": [2.365, 1.895], "ProRes 422 LT": [1.641, 1.319], "ProRes 422 Proxy": [0.724, 0.583] };
const pr = (names, modes) => names.map(n => ({ n, t: "pr", v: PR[n], m: modes }));
const XOCN = { "X-OCN XT": 4.6, "X-OCN ST": 3.16, "X-OCN LT": 1.83 };
const xocn = (names, modes) => names.map(n => ({ n, t: "bpp", v: XOCN[n], m: modes }));
const brawOf = (ratios, modes) => ratios.map(r => typeof r === "number" ? { n: `Blackmagic RAW ${r}:1`, t: "braw", v: [r, r], m: modes } : { n: `Blackmagic RAW ${r[0]}`, t: "braw", v: r[1], m: modes });
const BRAW_Q = [["Q0", [4, 2]], ["Q1", [6, 2.5]], ["Q3", [9, 3.5]], ["Q5", [15, 6]]];
const UHD = ["UHD", 3840, 2160], DCI = ["4K DCI", 4096, 2160], HD = ["HD", 1920, 1080];
const m = (mode, fps, v) => v === undefined ? [mode[0], mode[1], mode[2], fps] : [mode[0], mode[1], mode[2], fps, v];
/* Sony */
const VENICE6K = [["6K 3:2", 6048, 4032, 30], ["6K 2.39:1", 6048, 2534, 90], ["6K 17:9", 6054, 3192, 72], ["5.7K 16:9", 5674, 3192, 72], ["4K 6:5", 4096, 3432, 75], ["4K 4:3", 4096, 3024, 75], ["4K 17:9", 4096, 2160, 110], ["3.8K 16:9", 3840, 2160, 110], ["6K 1.85:1", 6054, 3272, 60], ["4K 2.39:1", 4096, 1716, 110]];
const VENICE8K = [["FF 8.6K 3:2", 8640, 5760, 30], ["FF 8.6K 17:9", 8640, 4556, 48], ["FF 8.2K 17:9", 8192, 4320, 60], ["FF 8.2K 2.39:1", 8192, 3432, 72], ["FF 8.1K 16:9", 8100, 4556, 48], ["FF 7.6K 16:9", 7680, 4320, 60], ["S35 5.8K 6:5", 5792, 4854, 48], ["S35 5.8K 4:3", 5792, 4276, 60], ["S35 5.8K 17:9", 5792, 3056, 90], ["S35 5.5K 2.39:1", 5480, 2296, 120], ["S35 5.4K 16:9", 5434, 3056, 90]];
const BURANO = [["FF 8.6K 16:9", 8632, 4856, 30], ["FF 8.6K 17:9", 8632, 4552, 30], ["FFc 6K 16:9", 6052, 3404, 60], ["FFc 6K 17:9", 6052, 3192, 60], ["FF 5.8K 6:5", 5828, 4856, 30], ["FFc 3.8K 16:9", 3840, 2160, 120], ["S35 5.8K 16:9", 5760, 3240, 60], ["S35 5.8K 17:9", 5760, 3036, 60], ["S35 4.3K 4:3", 4256, 3192, 60], ["S35c 4K 17:9", 4096, 2160, 120], ["S35c 3.8K 16:9", 3840, 2160, 120], ["S35 1.9K 16:9", 1920, 1080, 240]];
const XAVC_I = (fps4k, fpsHd) => [{ n: "XAVC-I 4K", t: "M24", m: [m(DCI, fps4k, 297), m(UHD, fps4k, 297)] }, { n: "XAVC-I HD", t: "M24", m: [m(HD, fpsHd, 123)] }];
const XAVC_L = [{ n: "XAVC-L 4K", t: "Mfix", m: [m(UHD, 60, [[30, 128], [60, 186]])] }, { n: "XAVC-L HD", t: "Mfix", m: [m(HD, 60, [[60, 71]])] }];
const XAVC_S = (si, dci = si) => [...(si ? [{ n: "XAVC S-I 4K", t: "M24", m: [m(UHD, 60, 240), ...(dci ? [m(DCI, 60, 240)] : [])] }, { n: "XAVC S-I HD", t: "M24", m: [m(HD, 60, 89)] }] : []),
  ...(si ? [{ n: "XAVC HS 4K", t: "Mfix", m: [m(UHD, 120, [[30, 100], [60, 200], [120, 280]])] }] : []),
  { n: si ? "XAVC S 4K (4:2:2 10-bit)" : "XAVC S 4K", t: "Mfix", m: [m(UHD, si ? 120 : 30, si ? [[24, 100], [30, 140], [60, 200], [120, 280]] : [[30, 100]])] },
  { n: "XAVC S HD", t: "Mfix", m: [m(HD, si ? 120 : 60, [[60, 50], [120, 100]])] }];
/* Sony FX9, by Sony's operating manual and brochure: the 6K full-frame sensor's imager scan modes and what each records.
   FF 6K: DCI 4K, UHD, HD up to 30p · FFc 5K (full-frame crop) and S35 4K: up to 60p · FF 2K: HD up to 180p ·
   S35 2K: HD up to 120p · S16 2K (firmware 3): HD up to 180p. Rates: the effective ones behind Sony's recording-time table (QD-G128A) */
const FX9M = (sn, out, w, h, fps) => [`${sn} → ${out}`, w, h, fps];
const FX9_4KMODES = [["FF 6K", 30], ["FFc 5K", 60], ["S35 4K", 60]];
const FX9_4K = FX9_4KMODES.flatMap(([sn, f]) => [FX9M(sn, "DCI 4K", 4096, 2160, f), FX9M(sn, "UHD", 3840, 2160, f)]);
const FX9_UHD = FX9_4KMODES.map(([sn, f]) => FX9M(sn, "UHD", 3840, 2160, f));
const FX9_HD = (hs, cap) => [...FX9_4KMODES.map(([sn, f]) => FX9M(sn, "HD", 1920, 1080, Math.min(f, cap))),
  ...(hs ? [FX9M("FF 2K", "HD", 1920, 1080, Math.min(hs.ff, cap)), FX9M("S35 2K", "HD", 1920, 1080, Math.min(hs.s35, cap)), FX9M("S16 2K", "HD", 1920, 1080, Math.min(hs.s16, cap))] : [])];
const withV = (modes, v) => modes.map(x => [...x, v]);
const FX9 = [{ n: "XAVC-I 4K", t: "M24", m: withV(FX9_4K, 297) },
  { n: "XAVC-I HD", t: "Mfix", m: withV(FX9_HD({ ff: 180, s35: 120, s16: 180 }, 180), [[24, 123], [30, 152], [60, 280], [100, 467], [120, 560], [150, 700], [180, 840]]) },
  { n: "XAVC-L 4K", t: "Mfix", m: withV(FX9_UHD, [[30, 128], [60, 186]]) },
  { n: "XAVC-L HD 50", t: "Mfix", m: withV(FX9_HD({ ff: 120, s35: 120, s16: 120 }, 120), [[60, 71], [120, 142]]) },
  { n: "XAVC-L HD 35", t: "Mfix", m: withV(FX9_HD({ ff: 120, s35: 120, s16: 120 }, 120), [[60, 52], [120, 104]]) },
  { n: "XAVC-L HD 25", t: "Mfix", m: withV(FX9_HD(null, 30), [[30, 39]]) },
  { n: "MPEG HD422", t: "Mfix", m: withV(FX9_HD(null, 30), [[30, 73]]) }];
/* RED */
const KOMODO = [["6K 17:9", 6144, 3240, 40], ["6K 2.4:1", 6144, 2592, 50], ["6K 2:1", 6144, 3072, 40], ["6K 16:9", 5760, 3240, 40], ["5K 17:9", 5120, 2700, 48], ["4K 17:9", 4096, 2160, 60], ["4K 16:9", 3840, 2160, 60], ["2K 17:9", 2048, 1080, 120]];
const HELIUM = [["8K FF", 8192, 4320, 60], ["8K 2.4:1", 8192, 3456, 75], ["8K 16:9", 7680, 4320, 60], ["8K 6:5", 5184, 4320, 60], ["7K FF", 7168, 3780, 60], ["6K FF", 6144, 3240, 75], ["6K 2.4:1", 6144, 2592, 100], ["6K 16:9", 5760, 3240, 75], ["5K FF", 5120, 2700, 96], ["4K FF", 4096, 2160, 120], ["4K 16:9", 3840, 2160, 120]];
const DRAGON = [["6K FF", 6144, 3160, 75], ["6K 2.4:1", 6144, 2560, 100], ["6K 16:9", 5618, 3160, 75], ["6K 6:5", 3792, 3160, 75], ["5K FF", 5120, 2700, 96], ["5K 2.4:1", 5120, 2134, 120], ["4K FF", 4096, 2160, 120], ["4K 16:9", 3840, 2160, 120]];
const redQ = (qs, modes) => qs.map(([n, q]) => ({ n: "REDCODE " + n, t: "red", v: q, m: modes }));
/* Canon (Mbps at 25p) */
const crm = (rows) => ["LT", "ST", "HQ"].map((q, i) => ({ n: "Cinema RAW Light " + q, t: "M25", m: rows.filter(r => r[4][i]).map(r => [r[0], r[1], r[2], i === 2 && r[5] ? r[5] : r[3], r[4][i]]) })).filter(c => c.m.length);
const xfavc = (intra4k, intraHd, lgop4k, hevc) => [{ n: "XF-AVC Intra 4K", t: "M25", m: [m(DCI, 60, intra4k), m(UHD, 60, intra4k)] }, ...(intraHd ? [{ n: "XF-AVC Intra HD", t: "M25", m: [m(HD, 120, intraHd)] }] : []),
  ...(lgop4k ? [{ n: "XF-AVC Long GOP 4K", t: "Mfix", m: [m(DCI, 60, lgop4k), m(UHD, 60, lgop4k)] }] : []), ...(hevc ? [{ n: "XF-HEVC S 4K", t: "Mfix", m: [m(DCI, 60, hevc), m(UHD, 60, hevc)] }] : [])];
/* Blackmagic */
const PYX6K = [["Open Gate 3:2", 6048, 4032, 36], ["Anamorphic 6:5", 4832, 4032, 36], ["6K 16:9", 6048, 3408, 46], ["6K DCI 17:9", 6048, 3200, 48], ["6K 2.4:1", 6048, 2520, 60], ["Super 35 4:3", 4096, 3072, 50], ["4K 16:9", 4096, 2304, 60], ["4K DCI 17:9", 4096, 2160, 60], ["Super 16 16:9", 2112, 1184, 100], ["1080 HD 16:9", 1920, 1080, 120]];
const URSA12K = [["12K DCI", 12288, 6480, 60], ["12K 16:9", 11520, 6480, 60], ["12K 2.4:1", 12288, 5112, 75], ["12K anamorphic", 7680, 6408, 60], ["8K DCI", 8192, 4320, 110], ["8K 16:9", 7680, 4320, 110], ["8K 2.4:1", 8192, 3408, 140], ["8K anamorphic", 5120, 4272, 110], ["6K Super16", 6144, 3240, 120], ["4K Super16", 4096, 2160, 220], ["4K DCI", 4096, 2160, 110], ["4K 16:9", 3840, 2160, 110], ["4K 2.4:1", 4096, 1704, 140], ["4K anamorphic", 2560, 2136, 110]];
const PYX12K = [["12K 3:2 Open Gate", 12288, 8040, 40], ["12K 16:9", 12288, 6912, 50], ["12K 17:9", 12288, 6480, 50], ["12K 2.4:1", 12288, 5112, 50], ["12K 6:5", 9648, 8040, 40], ["9K 3:2", 9408, 6264, 40], ["9K 16:9", 8688, 4896, 50], ["9K 17:9", 9312, 4896, 50], ["9K 2.4:1", 9312, 3864, 50], ["9K 6:5", 7680, 6408, 40], ["8K 3:2 Open Gate", 8192, 5360, 100], ["8K 16:9", 8192, 4608, 100], ["8K 17:9", 8192, 4320, 100], ["8K 2.4:1", 8192, 3408, 100], ["8K 6:5", 6432, 5360, 100], ["4K 3:2 Open Gate", 4096, 2680, 100], ["4K 16:9", 4096, 2304, 100], ["4K 17:9", 4096, 2160, 100], ["4K 2.4:1", 4096, 1704, 100], ["4K 6:5", 3216, 2680, 100]];
const URSA46 = [["4.6K", 4608, 2592, 120], ["4.6K 2.4:1", 4608, 1920, 150], ["4K DCI", 4096, 2160, 150], ["UHD", 3840, 2160, 150], ["HD", 1920, 1080, 300]];
const POCKET4K = [["4K DCI", 4096, 2160, 60], ["4K 2.4:1", 4096, 1720, 75], ["UHD", 3840, 2160, 60], ["2.8K anamorphic", 2880, 2160, 80], ["2.6K 16:9", 2688, 1512, 120], ["HD", 1920, 1080, 120]];
const POCKET6K = [["6K", 6144, 3456, 50], ["6K 2.4:1", 6144, 2560, 60], ["5.7K 17:9", 5744, 3024, 60], ["4K DCI", 4096, 2160, 60], ["3.7K 6:5 anamorphic", 3728, 3104, 60], ["2.8K 17:9", 2880, 1512, 120], ["HD", 1920, 1080, 120]];
/* DJI Ronin 4D 6K: ProRes RAW at the middle of DJI's range */
const R4D = [["6K", 6008, 3168, 60], ["C4K", 4096, 2160, 120], ["2K", 2048, 1080, 120]];
/* Fujifilm (the makers' spec pages). ProRes at Fujifilm's own rates: the HD rate per pixel at every size (GFX100 II's table:
   8K 16:9 29.97p HQ 3520 Mbps). H.265: the bit rates the camera offers; it shows only those its mode allows */
const FUJI_PR = names => names.map(n => ({ n, t: "bpp", v: PR[n][0] }));
const fixM = mbps => [[999, mbps]];
const fujiH = (modes, list) => list.map(([n, mbps]) => ({ n, t: "Mfix", m: modes.map(x => [...x, fixM(mbps)]) }));
const ETERNA = [["8K 17:9", 8192, 4320, 24], ["8K 16:9", 7680, 4320, 30], ["8K 2.76:1", 8192, 2968, 24], ["6.3K 16:9", 6382, 3590, 30], ["5.8K 2.39:1", 5824, 2436, 30], ["5.4K 17:9", 5440, 2868, 30],
  ["4.8K 3:2", 4776, 3184, 24], ["4.8K 16:9", 4776, 2688, 30], ["4.6K 1.38:1", 4664, 3380, 24], ["4K 1.195:1", 4040, 3380, 24], ["4K DCI 17:9", 4096, 2160, 60], ["4K UHD 16:9", 3840, 2160, 60], ["4K 4:3", 3840, 2880, 48],
  ["2K 17:9", 2048, 1080, 60], ["HD 16:9", 1920, 1080, 60]];
const GFX100II = [["8K 16:9", 7680, 4320, 30], ["8K DCI 17:9", 8192, 4320, 24], ["8K 2.76:1 anamorphic", 8192, 2968, 24], ["5.8K 2.35:1", 5824, 2476, 30], ["5.4K 17:9", 5440, 2868, 30], ["4.8K 3:2", 4776, 3184, 24],
  ["4.8K 16:9", 4776, 2688, 30], ["4.6K 1.38:1 anamorphic", 4664, 3380, 24], ["4K DCI 17:9", 4096, 2160, 60], ["4K UHD 16:9", 3840, 2160, 60], ["2K 17:9", 2048, 1080, 120], ["HD 16:9", 1920, 1080, 120]];
const FUJI_H265 = cs => [["H.265 All-Intra 720 Mbps", 720], ["H.265 All-Intra 360 Mbps", 360], ["H.265 Long GOP 720 Mbps", 720], ["H.265 Long GOP 360 Mbps", 360], ["H.265 Long GOP 200 Mbps", 200], ["H.265 Long GOP 100 Mbps", 100], ["H.265 Long GOP 50 Mbps", 50]]
  .map(([n, v]) => [`${n} (${cs(n)})`, v]);
/* Panasonic. Each mode names its sensor area and the file it makes ("Super 35 → 4K DCI") */
const LX = (sn, out, w, h, fps) => [`${sn} → ${out}`, w, h, fps];
const at = (sn, list) => list.map(([out, w, h, fps]) => LX(sn, out, w, h, fps));
const K4 = sn => at(sn, [["4K DCI", 4096, 2160, 60], ["UHD", 3840, 2160, 60]]), K2 = (sn, f = 60) => at(sn, [["2K", 2048, 1080, f], ["HD", 1920, 1080, f]]);
const cap = (modes, f) => modes.map(x => [x[0], x[1], x[2], Math.min(x[3], f)]);
// VariCam: AVC-Intra 4K at Panasonic's recording-time table (256 GB expressP2: 4K422 90 min at 23.98, 73 min at 30; 4K-LT 64 min at 60; AVC-Intra422 130 min at 60)
const varicam = lt => [{ n: "AVC-Intra 4K422", t: "B", m: withV(K4("Super 35"), 1845000) }, { n: "AVC-Intra 4K-LT", t: "B", m: withV(K4("Super 35"), 1044000) }, { n: "AVC-Intra422 (2K / HD)", t: "B", m: withV(K2("Super 35"), 514000) },
  ...pr(["ProRes 4444", "ProRes 422 HQ"], at("Super 35", [["HD", 1920, 1080, 60]])), ...(lt ? [{ n: "AVC-LongG50", t: "Mfix", m: withV(at("Super 35", [["HD", 1920, 1080, 60]]), fixM(50)) }, { n: "AVC-LongG25", t: "Mfix", m: withV(at("Super 35", [["HD", 1920, 1080, 60]]), fixM(25)) }] : [])];
// EVA1 (Panasonic's EVA1 recording formats paper, ALL-I by the 2018 firmware): the 5.7K Super 35 sensor, scaled
const EVA1 = [{ n: "ALL-I 4K 400 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(cap(K4("Super 35 5.7K"), 30), fixM(400)) }, { n: "LongGOP 4K 150 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(cap(K4("Super 35 5.7K"), 30), fixM(150)) },
  { n: "LongGOP 4K (4:2:0 8-bit)", t: "Mfix", m: withV(K4("Super 35 5.7K"), [[30, 100], [60, 150]]) },
  { n: "ALL-I 2K / HD (4:2:2 10-bit)", t: "Mfix", m: withV(K2("Super 35 5.7K"), [[30, 100], [60, 200]]) }, { n: "LongGOP 2K / HD (4:2:2 10-bit)", t: "Mfix", m: withV(K2("Super 35 5.7K"), [[30, 50], [60, 100]]) }];
// LUMIX (Panasonic's spec sheets)
const S1H_4K = (f, ff = true) => [...(ff ? [LX("Full frame", "C4K", 4096, 2160, Math.min(f, 30)), LX("Full frame", "UHD", 3840, 2160, Math.min(f, 30))] : []), LX("Super 35", "C4K", 4096, 2160, f), LX("Super 35", "UHD", 3840, 2160, f), LX("Super 35 anamorphic 4:3", "4K-A", 3328, 2496, Math.min(f, 50))];
const S1H = [{ n: "H.265 6K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: [[...LX("Full frame 3:2", "6K", 5952, 3968, 24), fixM(200)]] },
  { n: "H.265 5.9K / 5.4K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: [[...LX("Full frame 16:9", "5.9K", 5888, 3312, 30), fixM(200)], [...LX("Full frame 3:2", "5.4K", 5376, 3584, 30), fixM(200)]] },
  { n: "H.264 ALL-I 4K 400 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(S1H_4K(30), fixM(400)) },
  { n: "H.264 LongGOP 4K 150 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(S1H_4K(30), fixM(150)) },
  { n: "H.265 4K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: withV(S1H_4K(60, false), fixM(200)) },
  { n: "H.264 LongGOP 4K (4:2:0 8-bit)", t: "Mfix", m: withV(S1H_4K(60).slice(0, 4), [[30, 100], [60, 150]]) },
  { n: "H.264 ALL-I HD 200 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(at("Full frame", [["HD", 1920, 1080, 60]]), fixM(200)) }, { n: "H.264 LongGOP HD 100 Mbps", t: "Mfix", m: withV(at("Full frame", [["HD", 1920, 1080, 60]]), fixM(100)) },
  { n: "H.265 HD high speed 150 Mbps (4:2:0 10-bit)", t: "Mfix", m: withV(at("Super 35", [["HD", 1920, 1080, 120]]), fixM(150)) }];
const MFT4K = (f, fd = f) => [LX("Four Thirds", "C4K", 4096, 2160, fd), LX("Four Thirds", "UHD", 3840, 2160, f), LX("Four Thirds anamorphic 4:3", "4K-A", 3328, 2496, f)];
const GH5S = [{ n: "ALL-I 4K 400 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(MFT4K(30, 24), fixM(400)) },
  { n: "LongGOP 4K 150 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(MFT4K(30), fixM(150)) },
  { n: "LongGOP 4K (4:2:0 8-bit)", t: "Mfix", m: withV(MFT4K(60), [[30, 100], [60, 150]]) },
  { n: "ALL-I HD 200 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(at("Four Thirds", [["HD", 1920, 1080, 60]]), fixM(200)) }, { n: "LongGOP HD 100 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(at("Four Thirds", [["HD", 1920, 1080, 60]]), fixM(100)) }];
const BGH1 = [...GH5S.slice(0, 2), { n: "H.265 4K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: withV(MFT4K(60), fixM(200)) }, ...GH5S.slice(2)];
/* Sony, older (Sony's brochures): F55 / F5 XAVC as the FX9's (class 300 4K, class 100 HD), MPEG HD422, the F55's SR codec; F3 and FS700 their HD files */
const S35 = "Super 35", F5X = [{ n: "XAVC-I 4K", t: "M24", m: withV(K4(S35), 297) }, { n: "XAVC-I HD", t: "M24", m: withV(at(S35, [["HD", 1920, 1080, 180]]), 123) }, { n: "MPEG HD422 50 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(50)) }];
const F55 = [...F5X, { n: "SR-Lite 220 Mbps (4:2:2 10-bit)", t: "M24", m: withV(at(S35, [["HD", 1920, 1080, 30]]), 176) }, { n: "SR-SQ 440 Mbps (4:4:4 10-bit)", t: "M24", m: withV(at(S35, [["HD", 1920, 1080, 30]]), 352) }];
const F5 = F5X;
const F3 = [{ n: "XDCAM EX HQ 35 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30], ["720p", 1280, 720, 60]]), fixM(35)) }, { n: "XDCAM EX SP 25 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(25)) }];
const FS700 = [{ n: "AVCHD PS 28 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 60]]), fixM(28)) }, { n: "AVCHD FX 24 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(24)) }, { n: "AVCHD FH 17 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(17)) }];
/* Blackmagic Micro Cinema Camera: HD to SD; ProRes, and CinemaDNG RAW 3:1 (12-bit over 3: calculated) */
const MICRO = [{ n: "CinemaDNG RAW 3:1", t: "bpp", v: 4, m: at("Super 16", [["HD", 1920, 1080, 30]]) }, ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT", "ProRes 422 Proxy"], at("Super 16", [["HD", 1920, 1080, 60]]))];
const REC = {
  ...REC_ARRI,
  venice: [...xocn(["X-OCN XT", "X-OCN ST", "X-OCN LT"], VENICE6K), ...pr(["ProRes 4444", "ProRes 422 HQ", "ProRes 422"], [HD]), { n: "XAVC-I Class 480 4K", t: "M24", m: [m(DCI, 60, 476), m(UHD, 60, 476)] }, ...XAVC_I(60, 120).slice(0, 1)],
  venice2: [...xocn(["X-OCN XT", "X-OCN ST", "X-OCN LT"], VENICE8K), ...pr(["ProRes 4444", "ProRes 422 HQ"], [DCI, UHD, HD]), { n: "XAVC-I Class 480 4K", t: "M24", m: [m(DCI, 60, 476), m(UHD, 60, 476)] }, ...XAVC_I(60, 120).slice(0, 1)],
  burano: [...xocn(["X-OCN ST", "X-OCN LT"], BURANO), ...XAVC_I(120, 240), ...XAVC_L],
  fx9: FX9, fx6: [...XAVC_I(120, 240), ...XAVC_L], fs7: [...XAVC_I(60, 180), ...XAVC_L],
  fs5: [{ n: "XAVC-L 4K", t: "Mfix", m: [m(UHD, 30, [[30, 100]])] }, { n: "XAVC-L HD", t: "Mfix", m: [m(HD, 60, [[60, 50]])] }],
  sonySI: XAVC_S(true), sonySI4K: XAVC_S(true, false), sonyS: XAVC_S(false),
  komodo: redQ([["HQ", 2], ["MQ", 5], ["LQ", 8]], KOMODO),
  helium: redQ([["3:1", 3], ["5:1", 5], ["8:1", 8], ["12:1", 12]], HELIUM),
  dragon: redQ([["3:1", 3], ["5:1", 5], ["8:1", 8], ["12:1", 12]], DRAGON),
  c400: [...crm([["FF 6K", 6000, 3164, 60, [576, 886, 1800], 30], ["S35 4.3K", 4368, 2304, 60, [306, 470, 954]], ["S16 2K", 2184, 1152, 120, [77, 118, 240]]]), ...xfavc(500, 125, [[30, 150], [60, 250]], [[30, 135], [60, 225]])],
  c500: [...crm([["FF 5.9K", 5952, 3140, 60, [556, 871, 1770], 30], ["4:3 4.2K", 4192, 3140, 60, [400, 615, 1250], 30], ["6:5 3.8K", 3768, 3140, 60, [360, 553, 1350], 30], ["S35 4K", 4096, 2160, 60, [269, 414, 841]], ["S16 2K", 2048, 1080, 120, [69, 105, 213]]]), ...xfavc(410, 160, [[30, 160], [60, 260]])],
  c80: [...crm([["FF 6K", 6000, 3164, 30, [576, 0, 0]], ["S35 4.3K", 4368, 2304, 60, [306, 470, 0]]]), ...xfavc(500, 125, [[30, 150], [60, 250]], [[30, 135], [60, 225]])],
  c70: [...crm([["4K DCI", 4096, 2160, 60, [269, 414, 841]]]), ...xfavc(410, 160, [[30, 160], [60, 260]], [[30, 135], [60, 225]])],
  c300ii: [{ n: "XF-AVC Intra 4K", t: "M25", m: [m(DCI, 30, 410), m(UHD, 30, 410)] }, { n: "XF-AVC Intra HD", t: "M25", m: [m(HD, 60, 160)] }, { n: "XF-AVC Long GOP HD", t: "Mfix", m: [m(HD, 60, [[60, 50]])] }],
  c300: [{ n: "MPEG-2 HD 50 Mbps", t: "Mfix", m: [m(HD, 30, [[30, 50]])] }],
  pyxis6k: brawOf([3, 5, 8, 12, ...BRAW_Q], PYX6K),
  pyxis12k: brawOf([5, 8, 12, 18, ...BRAW_Q], PYX12K), ursa12k: brawOf([5, 8, 12, 18, ...BRAW_Q], URSA12K),
  ursa46: [...brawOf([3, 5, 8, 12, ...BRAW_Q], URSA46), ...pr(["ProRes 4444 XQ", "ProRes 4444", "ProRes 422 HQ", "ProRes 422"], [m(DCI, 60), m(UHD, 60), m(HD, 120)])],
  pocket4k: [...brawOf([3, 5, 8, 12, ...BRAW_Q], POCKET4K), ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"], [m(DCI, 60), m(UHD, 60), m(HD, 120)])],
  pocket6k: [...brawOf([3, 5, 8, 12, ...BRAW_Q], POCKET6K), ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"], [m(DCI, 60), m(UHD, 60), m(HD, 120)])],
  eterna: [...FUJI_PR(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"]).map(x => ({ ...x, m: ETERNA })), ...fujiH(ETERNA, FUJI_H265(() => "4:2:2 10-bit"))],
  gfx100ii: [...FUJI_PR(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"]).map(x => ({ ...x, m: GFX100II })), ...fujiH(GFX100II, FUJI_H265(n => /Intra/.test(n) ? "4:2:0 10-bit" : "4:2:2 10-bit"))],
  varicam35: varicam(false), varicamlt: varicam(true), eva1: EVA1, s1h: S1H, gh5s: GH5S, bgh1: BGH1,
  f55: F55, f5: F5, f3: F3, fs700: FS700, microcinema: MICRO,
  ronin4d: [{ n: "ProRes RAW HQ", t: "bpp", v: 4.0, m: R4D }, { n: "ProRes RAW", t: "bpp", v: 2.5, m: R4D }, ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"], R4D)]
};
/* sizes the maker gives only as a ratio (calculated here from its full format), or doesn't publish */
const REC_NOTE = { komodo: { "6K 2:1": "calculated", "6K 16:9": "calculated", "4K 16:9": "calculated" },
  helium: { "8K 16:9": "calculated", "8K 6:5": "calculated", "6K 16:9": "calculated", "4K 16:9": "calculated" },
  dragon: { "6K 2.4:1": "calculated", "6K 16:9": "calculated", "6K 6:5": "calculated", "5K 2.4:1": "calculated", "4K 16:9": "calculated" },
  ronin4d: { "6K": "size not published" },
  microcinema: { "Super 16 → HD": "RAW: calculated" } };
/* which recording profile a camera from the catalog uses, by its name */
const REC_OF = [[/alexa 35 (xtreme|extreme)/i, "alexa35xtreme"], [/alexa 35/i, "alexa35"], [/alexa mini lf/i, "miniLF"], [/alexa mini/i, "mini"], [/amira/i, "amira"], [/alexa (plus|ev|classic|xt\b)/i, "alexaClassic"],
  [/venice 2/i, "venice2"], [/venice/i, "venice"], [/burano/i, "burano"], [/fx9/i, "fx9"], [/fx6|\bfr7\b/i, "fx6"], [/fs700/i, "fs700"], [/fs7(?!\d)/i, "fs7"], [/fs5/i, "fs5"],
  [/pmw-f55/i, "f55"], [/pmw-f5\b/i, "f5"], [/pmw-f3\b/i, "f3"],
  [/gfx eterna/i, "eterna"], [/gfx ?100 ?ii/i, "gfx100ii"], [/varicam lt/i, "varicamlt"], [/varicam 35/i, "varicam35"], [/\beva1\b/i, "eva1"],
  [/\bb?s1h\b/i, "s1h"], [/\bbgh1\b/i, "bgh1"], [/gh5s/i, "gh5s"], [/micro cinema camera/i, "microcinema"],
  [/a7 iv|a7iv/i, "sonySI4K"], [/fx3|fx30|fx2\b|a7s (mark )?iii|a7s3/i, "sonySI"], [/a7s (mark )?ii\b|alpha a7s$|a7 (mark )?iii|alpha a7 mark iii/i, "sonyS"],
  [/komodo/i, "komodo"], [/helium/i, "helium"], [/dragon/i, "dragon"],
  [/c400/i, "c400"], [/c500 mark ii/i, "c500"], [/c80\b/i, "c80"], [/c70\b/i, "c70"], [/c300 mark ii\b/i, "c300ii"], [/c300\b(?! mark ?(iii|3)\b)/i, "c300"],
  [/pyxis 6k/i, "pyxis6k"], [/pyxis 12k/i, "pyxis12k"], [/ursa mini pro 12k/i, "ursa12k"], [/ursa mini pro 4\.6k/i, "ursa46"], [/pocket cinema camera 4k/i, "pocket4k"], [/pocket cinema camera 6k/i, "pocket6k"],
  [/ronin 4d/i, "ronin4d"]];
const recProfile = name => { const hit = REC_OF.find(([re]) => re.test(name || "")); return hit ? REC[hit[1]] || null : null; };
/* bytes a second for one codec and mode at a frame rate */
function recRate(c, md, fps) {
  const px = md[1] * md[2], v = md[4];
  switch (c.t) {
    case "B": return v * fps;
    case "bpp": return px * c.v / 8 * fps;
    case "pr": return px * (px <= 2.5e6 ? c.v[0] : c.v[1]) / 8 * fps;
    case "braw": return ((px * 1.5 / c.v[0] + px * 1.5 / c.v[1]) / 2 + 4000) * fps + 288000;
    case "red": { const raw = px * 14 / 8 * fps, out = /^REDCODE \d/.test(c.n) ? 300e6 : 280e6; return Math.min(raw / c.v, out) * 1.05; }
    case "M25": return v * 1e6 / 8 * fps / 25;
    case "M24": return v * 1e6 / 8 * fps / 23.976;
    case "Mfix": { const band = v.find(b => fps <= b[0]) || v[v.length - 1]; return band[1] * 1e6 / 8; }
  }
  return 0;
}
/* how many bytes a card holds for footage: Codex drives as ARRI gives them, other cards about 94% of the size on the label */
function cardBytes(name, gb) {
  if (/codex compact/i.test(name || "")) return /2\s*TB|1920/i.test(name) ? 1875369984000 : 937687040000;
  const g = gb || capGB(name) || (/AXS-?A?(\d{3,4})/i.exec(name || "") || [])[1] * 1 || (/(\d{2,4})\s*G\b/i.exec(name || "") || [])[1] * 1 || 0;
  return g ? g * 1e9 * 0.94 : 0;
}
/* what a codec records: colour sampling and bit depth */
function csOf(codec, cam) {
  const n = codec || "";
  if (/^ARRIRAW/.test(n)) return /alexa35/.test(cam) ? "RAW · 13-bit" : "RAW · 12-bit";
  if (/^ARRICORE/.test(n)) return "RGB · LogC4";
  if (/X-OCN|REDCODE/.test(n)) return "RAW · 16-bit";
  if (/RAW/.test(n)) return "RAW · 12-bit";
  if (/ProRes 4444/.test(n)) return "4:4:4 · 12-bit";
  if (/ProRes/.test(n)) return "4:2:2 · 10-bit";
  if (/XAVC-L 4K|XAVC-L HD (35|25)|XAVC S 4K$|XAVC S HD/.test(n)) return "4:2:0 · 8-bit";
  { const cs = /\((4:[024]:[024]) (\d+)-bit\)/.exec(n); if (cs) return `${cs[1]} · ${cs[2]}-bit`; }   // a codec that says it in its name
  if (/AVCHD|XDCAM EX|MPEG HD422/.test(n)) return /HD422/.test(n) ? "4:2:2 · 8-bit" : "4:2:0 · 8-bit";
  if (/H\.26[45]|LongGOP|Long GOP|ALL-I|All-Intra/.test(n) && !/ProRes/.test(n)) return "4:2:0 · 10-bit";
  if (/MPEG-2|MPEG HD422/.test(n)) return "4:2:2 · 8-bit";
  return "4:2:2 · 10-bit";
}
const REC_FPS = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 72, 75, 90, 96, 100, 120, 150, 180, 200, 240];
const fpsLabel = f => f === 23.976 ? "23.98" : String(f);
function fmtDur(sec) { const mins = Math.floor(sec / 60); if (mins < 60) return `${mins} min`; const h = Math.floor(mins / 60), r = mins % 60; return r ? `${h} h ${r} min` : `${h} h`; }
/* the cards that fit a camera, in its rental house: one of each card the camera takes */
/* a card's kind: the folder it came in from the rental house (Codex Compact Drive, CFast 2.0…), whatever folder or place it has
   been moved to in the catalog since (Ofir, 23.11: the Alexa 35 found no media) */
function cardKind(id, x) {
  const b = BITEM.get(id), at = BLOC.get(id);
  if (b && at && at.s === "media" && b.group) return b.group;
  return x && x.s.id === "media" ? grpOf(x.it, x.s) : "";
}
function cardChoices(e, houseId) {
  const types = (e && e.it.camera && e.it.camera.media) || [], out = [];
  for (const type of types) for (const [id, x] of ITEM) if (x.h.id === houseId && (cardKind(id, x) === type || (x.s.id === "media" && grpOf(x.it, x.s) === type)) && !out.some(o => o.id === id)) out.push({ id, name: x.it.name, type });
  return out;
}
/* every card the house has, by kind: to choose one by hand when none is known to fit the camera */
function allCards(houseId) {
  const out = [];
  for (const [id, x] of ITEM) if (x.h.id === houseId) { const k = cardKind(id, x); if (k && (x.s.id === "media" || BLOC.get(id)?.s === "media")) out.push({ id, name: x.it.name, type: k, any: true }); }
  return out;
}
/* what a camera's cards hold at its recording format: per card and all together */
function recResult(l, e) {
  const prof = recProfile(e ? e.it.name : l.name), r = l.rec;
  const card = r && r.card ? (ITEM.get(r.card)?.it.name || "") : "";
  const bytes = card ? cardBytes(card, r.gb) : 0;
  let rate = 0, c = null, md = null;
  if (r && r.mbps) rate = r.mbps * 1e6 / 8;
  else if (prof && r) {
    c = prof.find(x => x.n === r.codec) || null; md = c && (c.m.find(x => x[0] === r.mode) || null);
    if (md) rate = recRate(c, md, r.fps);
  }
  const per = rate && bytes ? bytes / rate : 0;
  return { prof, c, md, rate, bytes, per, card, cs: c ? csOf(c.n, recKey(e ? e.it.name : "")) : "" };
}
function shortName(n) { return n.replace(/\s+(Digital Motion Picture Camera|Cinema Camera|Camera).*$/i, "").slice(0, 40); }
/* what the defaults just added, for the notice: [{ label, qty, why }] */
let lastAutoAdds = [];
function applyDefaults(p) {
  // the old "a reader for every list" switch became a tick on each camera's package
  if (app.settings.readers) { const pr = app.settings.pkReaders || (app.settings.pkReaders = {});
    for (const r of app.settings.rules) { const t = r.kind === "item" && ITEM.get(r.add); if (t && t.s.id === "media") pr[r.when] = true; }
    app.settings.readers = false; touchSettings(); }
  // cards added with a camera (a short-lived way of doing it) stay on the list as ordinary lines
  for (const l of Object.values(p.items)) if (l.cards) { const c = l.cards.id && p.items[l.cards.id]; if (c && c.auto) { c.auto = 0; delete c.autoWhy; } delete l.cards; }
  const want = new Map();
  lastAutoAdds = [];
  /* what you added yourself sets off its packages; what a package brings sets off its own package too (Ofir, 23.11: the Alexa Mini
     brings a gun mic, and the mic brings its holder). A chain stops where it would come back to an item already in it */
  const queue = [], subs = [];
  for (const [id, l] of Object.entries(p.items)) {
    const e = ITEM.get(id), manual = lineQty(l) - (l.auto || 0);
    if (e && manual > 0) queue.push({ e, manual, sec: l.section, chain: [id] });
  }
  while (queue.length) {
    const { e, manual, sec, chain } = queue.shift();
    for (const r of app.settings.rules) if ((r.kind === "item" || sec === "camera") && ruleMatches(r, e)) {
      if (r.kind === "item" && r.sub) { subs.push({ line: e.it.id, rid: r.id, name: r.text || itName(r.add), qty: manual * r.qty }); continue; }   // grey, under the item
      const t = resolveTarget(r, e, p.houseId);
      const w = want.get(t.id) || { qty: 0, why: [], label: t.label, sec };
      w.qty += manual * r.qty;
      w.why.push(`${r.qty} per ${shortName(e.it.name)}`);
      want.set(t.id, w);
      { const te = ITEM.get(t.id); if (te && !chain.includes(t.id) && chain.length < 5) queue.push({ e: te, manual: manual * r.qty, sec: te.it.section || lineFromCatalog(t.id).section, chain: [...chain, t.id] }); }
      // one card reader for each kind of card on the list
      if (r.kind === "media") { const rd = resolveReader(t.type, p.houseId); if (rd && !want.has(rd.id)) want.set(rd.id, { qty: 1, why: [`for the ${t.type} cards`], label: rd.label }); }
      // a camera whose package asks for it: a reader for each kind of card the package brings
      if (r.kind === "item" && false) {   // a reader for each kind of card: taken out with its tick (23.11) const te = ITEM.get(t.id);
        if (te && te.s.id === "media") { const type = grpOf(te.it, te.s);
          if (type && !(p.readerOff || {})[type]) { const rd = resolveReader(type, p.houseId) || { id: "auto-reader-" + flat(type), label: type + " card reader" }; if (!want.has(rd.id)) want.set(rd.id, { qty: 1, why: [`for the ${type} cards`], label: rd.label }); } } }
    }
  }
  // a matching card reader for each kind of card on the list, once (unless taken off this list)
  if (app.settings.readers) {
    const kinds = new Set();
    for (const id of new Set([...Object.keys(p.items), ...want.keys()])) { const e = ITEM.get(id); if (e && e.s.id === "media" && ((p.items[id] && lineQty(p.items[id]) > 0) || (want.get(id) || {}).qty > 0)) kinds.add(grpOf(e.it, e.s)); }
    for (const type of kinds) {
      if (!type || (p.readerOff || {})[type]) continue;
      const rd = resolveReader(type, p.houseId) || { id: "auto-reader-" + flat(type), label: type + " card reader" };
      if (!want.has(rd.id)) want.set(rd.id, { qty: 1, why: [`for the ${type} cards`], label: rd.label });
    }
  }
  // a package never brings in what doesn't work with the list: what works comes instead (or nothing), unless you chose to keep both
  for (const r of app.settings.clashes || []) {
    if ((p.clashOk || {})[r.id] || !r.a.some(x => p.items[x] && lineQty(p.items[x]) - (p.items[x].auto || 0) > 0 || want.has(x))) continue;
    for (const id of r.b) {
      const w = want.get(id); if (!w) continue;
      want.delete(id);
      if (r.swap && ITEM.has(r.swap) && !r.a.includes(r.swap)) {
        const s2 = want.get(r.swap) || { qty: 0, why: [], label: itName(r.swap) };
        s2.qty += w.qty; s2.why.push(...w.why.map(x => `${x}, instead of ${shortName(itName(id))}`)); want.set(r.swap, s2);
      }
    }
  }
  const changed = [];
  for (const [id, l] of Object.entries(p.items)) if (l.auto && !want.has(id)) {
    l.qty = Math.max(0, l.qty - l.auto); l.auto = 0; delete l.autoWhy; changed.push(id);
    if (l.qty <= 0) delete p.items[id];
  }
  for (const [id, w] of want) {
    let l = p.items[id];
    if (!l) {
      l = ITEM.has(id) ? { ...lineFromCatalog(id), qty: 0 } : { qty: 0, note: "", name: w.label, brand: "", section: id.startsWith("auto-card-") || id.startsWith("auto-reader-") ? "media" : id.startsWith("pkt-") && w.sec ? w.sec : "power", cat: "", sub: "", custom: true, added: Date.now(), children: [] };
      p.items[id] = l;
    }
    const old = l.auto || 0;
    l.qty = Math.max(0, l.qty - old + w.qty); l.auto = w.qty; l.autoWhy = [...new Set(w.why)].join(", ");
    if (l.tx !== undefined) { l.sets = l.qty; if (!old) { l.tx = l.qty; l.rx = l.qty; } }
    if (l.qty <= 0) delete p.items[id];
    if (old !== w.qty) changed.push(id);
    if (w.qty > old) lastAutoAdds.push({ label: w.label, qty: w.qty - old, why: w.why[0] || "" });
  }
  // a package's subitems: grey lines under the item that brings them, kept in step with it (a quantity of 0: just the words)
  const sw = new Map(); for (const x of subs) { const k = x.line + "\u0001" + x.rid, o = sw.get(k); if (o) o.qty += x.qty; else sw.set(k, { ...x }); }
  for (const [id, l] of Object.entries(p.items)) {
    const mine = [...sw.values()].filter(x => x.line === id), had = (l.children || []).filter(c => c.pkg);
    if (!mine.length && !had.length) continue;
    const kids = (l.children || []).filter(c => !c.pkg || mine.some(x => x.rid === c.pkg));
    for (const x of mine) { const c = kids.find(k => k.pkg === x.rid); if (c) { if (c.qty !== x.qty || c.name !== x.name) { c.qty = x.qty; c.name = x.name; changed.push(id); } } else { kids.push({ name: x.name, qty: x.qty, pkg: x.rid }); changed.push(id); lastAutoAdds.push({ label: x.name, qty: x.qty, why: "under " + shortName(l.name) }); } }
    if (kids.length !== (l.children || []).length) changed.push(id);
    l.children = kids;
  }
  return changed;
}
/* menus: every list to choose from is a quiet field; it opens its choices in place, one line each, in the page's own scroll.
   The real <select> stays underneath (hidden), so choosing still sends its usual change */
/* a choice's name takes its own direction: a Hebrew name runs right to left, aligns right, and is cut (if it must be) on its left */
function nselText(t) { const i = t.lastIndexOf(" · "); return i > 0 ? `<span class="ns-a" dir="auto">${esc(t.slice(0, i))}</span><span class="ns-b">${esc(t.slice(i + 3))}</span>` : `<span class="ns-a" dir="auto">${esc(t)}</span>`; }
function nselSync(w) {
  const sel = w.querySelector("select"), btn = w.querySelector(".nsel-btn"); if (!sel || !btn) return;
  const o = sel.options[sel.selectedIndex];
  if (sel.multiple) {  // several chosen: their names, or how many
    const on = [...sel.selectedOptions].filter(x => x.value), nm = x => (x.dataset.full || x.text).replace(/\s*\(\d+\)$/, "");
    const two = on.map(nm).join(", ");   // two short names side by side; longer ones (or more) by how many
    btn.innerHTML = nselText(on.length ? (on.length === 1 || (on.length === 2 && two.length <= 24) ? two : `${on.length} selected`) : (sel.options[0] ? sel.options[0].text.replace(/\s*\(\d+\)$/, "") : ""));
    btn.disabled = sel.disabled; btn.classList.toggle("ph", !on.length); return;
  }
  const txt = o ? (o.dataset.full ? o.dataset.full + o.text.replace(/^.*?(\s*\(\d+\))?$/, "$1") : o.text) : "", cut = sel.dataset.short ? txt.lastIndexOf(" · ") : -1;
  btn.innerHTML = nselText(cut > 0 ? txt.slice(0, cut) : txt); btn.disabled = sel.disabled; btn.classList.toggle("ph", !o || !o.value || /^Choose/.test(o.text));
}
function niceSelect(sel) {
  if (sel.dataset.nice || !sel.parentNode) return;
  sel.dataset.nice = "1";
  const w = document.createElement("div"); w.className = "nsel";
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "nsel-btn"; btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
  sel.parentNode.insertBefore(w, sel); w.append(btn, sel); sel.hidden = true; sel.tabIndex = -1;
  sel.focus = o => btn.focus(o);  // code that focuses the list focuses its field
  const lab = sel.id && document.querySelector(`label[for="${CSS.escape(sel.id)}"]`);
  if (lab) { btn.id = sel.id + "-nb"; lab.htmlFor = btn.id; } else if (sel.getAttribute("aria-label")) btn.setAttribute("aria-label", sel.getAttribute("aria-label"));
  nselSync(w);
}
function nselClose(except) { document.querySelectorAll(".nsel.open").forEach(w => { if (w === except) return; w.classList.remove("open"); w.querySelector(".nsel-btn")?.setAttribute("aria-expanded", "false"); w.querySelector(".nsel-list")?.remove(); }); }
function nselOpen(w) {
  nselClose(w);
  if (w.classList.contains("open")) { nselClose(); return; }
  const sel = w.querySelector("select"), list = document.createElement("div");
  list.className = "nsel-list" + (sel.multiple ? " multi" : ""); list.setAttribute("role", "listbox"); if (sel.multiple) list.setAttribute("aria-multiselectable", "true");
  const opt = o => `<button type="button" class="nsel-opt" role="option" data-v="${esc(o.value)}" aria-selected="${o.selected}">${nselText(o.text)}</button>`;
  list.innerHTML = [...sel.children].map(c => c.tagName === "OPTGROUP" ? `<div class="nsel-grp">${esc(c.label)}</div>${[...c.children].map(opt).join("")}` : opt(c)).join("");
  if (sel.dataset.search) list.insertAdjacentHTML("afterbegin", `<input class="nsel-q" type="search" autocomplete="off" placeholder="${esc(sel.dataset.search)}" aria-label="${esc(sel.dataset.search)}">`);
  w.append(list); w.classList.add("open"); w.querySelector(".nsel-btn").setAttribute("aria-expanded", "true");
  const on = list.querySelector('[aria-selected="true"]');
  requestAnimationFrame(() => { (on || list).scrollIntoView({ block: "nearest", behavior: "smooth" }); });
}
function nselPick(w, v) {
  const sel = w.querySelector("select");
  if (sel.multiple) {  // tick and untick, the list stays open; "Any" clears the others
    const opts = [...sel.options], any = opts.find(o => !o.value);
    if (!v) opts.forEach(o => { o.selected = !o.value; });
    else { const o = opts.find(x => x.value === v); if (o) o.selected = !o.selected; if (any) any.selected = !opts.some(x => x.value && x.selected); }
    w.querySelectorAll(".nsel-opt").forEach(b => b.setAttribute("aria-selected", String(!!opts.find(o => o.value === b.dataset.v)?.selected)));
    nselSync(w); sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); return;
  }
  nselClose();
  if (sel.value !== v) { sel.value = v; nselSync(w); sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }  // as a real menu does: input, then change
  w.querySelector(".nsel-btn")?.focus({ preventScroll: true });
}
if (typeof document !== "undefined" && document.addEventListener && typeof MutationObserver !== "undefined") {
  /* every text field picks its direction from what is typed: Hebrew runs right to left, aligns right, and its parentheses come out the right way round */
  const autoDir = root => { const f = el => { if (!el.hasAttribute("dir") && (el.tagName === "TEXTAREA" || /^(text|search|)$/.test(el.getAttribute("type") || ""))) el.setAttribute("dir", "auto"); }; if (root.tagName === "INPUT" || root.tagName === "TEXTAREA") f(root); else if (root.querySelectorAll) root.querySelectorAll("input,textarea").forEach(f); };
  const enhance = root => { autoDir(root); if (root.tagName === "SELECT") niceSelect(root); else if (root.querySelectorAll) root.querySelectorAll("select").forEach(niceSelect); };
  new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1) enhance(n); }); }).observe(document.body, { childList: true, subtree: true });
  enhance(document.body);
  document.addEventListener("click", e => {
    const o = e.target.closest && e.target.closest(".nsel-opt");
    if (o) { buzz("tap"); nselPick(o.closest(".nsel"), o.dataset.v); return; }
    const lab = e.target.closest && e.target.closest("label");
    if (lab && lab.control && lab.control.classList.contains("nsel-btn") && !e.target.closest(".nsel-btn")) return;  // a tap on the label's words: the label passes it on to the button; a tap on the button itself opens it here
    const b = e.target.closest && e.target.closest(".nsel-btn");
    if (b) { buzz("tap"); nselOpen(b.closest(".nsel")); return; }
    if (!(e.target.closest && e.target.closest(".nsel"))) nselClose();
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && document.querySelector(".nsel.open")) { e.stopPropagation(); nselClose(); } }, true);
  document.addEventListener("change", e => { const w = e.target.closest && e.target.closest(".nsel"); if (w && !e.target.classList.contains("nsel-q")) nselSync(w); });
  // ticking a choice keeps the search field (and the keyboard) where they are, so the list doesn't jump under the finger
  document.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest(".nsel-list .nsel-opt") && e.target.closest(".nsel-list").querySelector(".nsel-q")) e.preventDefault(); }, true);
  // typing in a menu's search keeps only the choices that match (the first, "Any…", and what you ticked always stay)
  document.addEventListener("input", e => {
    if (!e.target.classList || !e.target.classList.contains("nsel-q")) return;
    e.stopPropagation();
    const q = norm(e.target.value.trim()), list = e.target.closest(".nsel-list");
    list.querySelectorAll(".nsel-opt").forEach((b, i) => { b.hidden = !!q && i > 0 && b.getAttribute("aria-selected") !== "true" && !qHit(b.textContent, q, true); });
  }, true);
}
/* a notice slides in when defaults add something: what, and why */
function notifyDefaults(adds) {
  if (!adds || !adds.length || typeof document === "undefined") return;
  let n = document.getElementById("notice");
  if (!n || !n.classList || !document.body || !document.body.appendChild) return;
  const list = adds.slice(0, 4).map(a => `<li><b class="num">${a.qty}×</b> ${esc(a.label)}</li>`).join("") + (adds.length > 4 ? `<li>+ ${adds.length - 4} more</li>` : "");
  n.innerHTML = `<span class="nt-ico" aria-hidden="true">✦</span><div><b>Added with the package</b><ul>${list}</ul></div><button class="x" type="button" data-act="notice-close" aria-label="Close">×</button>`;
  n.hidden = false; n.classList.remove("in"); void n.offsetWidth; n.classList.add("in");
  clearTimeout(notifyDefaults._t); notifyDefaults._t = setTimeout(() => { n.classList.remove("in"); setTimeout(() => { if (!n.classList.contains("in")) n.hidden = true; }, 320); }, 4200);
}

/* two items that don't work together (an ARRI Amira has no radio inside, so its cforce mini has to be the RF one):
   when a list has one of each you're told why, and can swap in what works or keep both */
const clashRules = () => app.settings.clashes || (app.settings.clashes = []);
const itName = id => { const e = ITEM.get(id); return e ? e.it.name : "(no longer in the catalog)"; };
function clashIssues(p) {
  const out = [], ok = p.clashOk || {};
  for (const r of app.settings.clashes || []) {
    const a = r.a.filter(id => p.items[id]), b = r.b.filter(id => p.items[id]);
    if (a.length && b.length && !ok[r.id]) out.push({ r, a, b });
  }
  return out;
}
/* "keep both" lasts while both stay on the list: take one off and add it again, and you're told again */
function clashSettle(p) {
  if (!p.clashOk) return;
  for (const rid of Object.keys(p.clashOk)) { const r = (app.settings.clashes || []).find(x => x.id === rid); if (!r || !(r.a.some(x => p.items[x]) && r.b.some(x => p.items[x]))) delete p.clashOk[rid]; }
}
const clashPair = i => `<strong>${esc(i.a.map(itName).join(", "))}</strong> + <strong>${esc(i.b.map(itName).join(", "))}</strong>`;
function clashActs(i, inModal) {
  const sw = i.r.swap && ITEM.has(i.r.swap)
    ? `<button class="btn ${inModal ? "primary" : "sm"}" type="button" data-act="clash-swap" data-rid="${esc(i.r.id)}">Swap for ${esc(shortName(itName(i.r.swap)))}</button>`
    : `<button class="btn ${inModal ? "primary" : "sm"}" type="button" data-act="clash-drop" data-rid="${esc(i.r.id)}">Remove ${esc(i.b.map(x => shortName(itName(x))).join(", "))}</button>`;
  const keep = `<button class="btn${inModal ? "" : " ghost sm"}" type="button" data-act="clash-keep" data-rid="${esc(i.r.id)}">Keep both</button>`;
  return inModal ? `<div class="modal-actions">${keep}<span class="grow"></span>${sw}</div>` : `<div class="wb-acts">${sw}${keep}</div>`;
}
/* just added something that clashes with what's on the list: say so */
function clashPrompt(p, ids) {
  const i = clashIssues(p).find(x => ids.some(id => x.a.includes(id) || x.b.includes(id)));
  if (!i) return false;
  buzz("warn");
  showModal(`<h3>Doesn't work together</h3><p>${clashPair(i)}</p>${i.r.why ? `<p>${esc(i.r.why)}</p>` : ""}${clashActs(i, true)}`);
  return true;
}
/* swap: the other item goes, what works comes in at the same quantity, with its note */
function clashSwap(p, rid) {
  const r = (app.settings.clashes || []).find(x => x.id === rid);
  if (!r || !ITEM.has(r.swap)) return [];
  let n = 0, note = "";
  for (const id of r.b) { const l = p.items[id]; if (!l) continue; n += lineQty(l) - (l.auto || 0); if (!note && l.note) note = l.note; delete p.items[id]; }
  // what a package brought in is swapped by the package itself (see applyDefaults); what you added yourself is swapped here
  const had = p.items[r.swap];
  const ids = [...r.b, ...(n > 0 ? setQty(p, r.swap, (had ? lineQty(had) : 0) + n) : applyDefaults(p))];
  clashSettle(p); touch(p);
  if (!had && note && p.items[r.swap] && !p.items[r.swap].note) p.items[r.swap].note = note;
  return ids;
}
function clashDrop(p, rid) {
  const r = (app.settings.clashes || []).find(x => x.id === rid);
  if (!r) return [];
  for (const id of r.b) delete p.items[id];
  const ids = [...r.b, ...applyDefaults(p)]; clashSettle(p); touch(p);
  return ids;
}

/* coverage check */
/* a camera + lens pair marked as checked ("known, it's fine": a crop mode, a lens for one camera only) stays out of the warning;
   a new pair that doesn't fit shows as usual. all: the checked ones too */
const covKey = (c, l) => c + ">" + l;
function coverageIssues(p, all) {
  const cams = [], lenses = [], ok = p.covOk || {};
  for (const [id, l] of Object.entries(p.items)) {
    const e = ITEM.get(id);
    if (!e) continue;
    if (e.it.camera && e.it.camera.lensCheck && COV_RANK[e.it.camera.sensor] !== undefined) cams.push({ id, e });
    if (e.it.lens && e.it.lens.coverage && COV_RANK[e.it.lens.coverage] !== undefined) lenses.push({ id, e });
  }
  const out = [];
  for (const c of cams) {
    const small = lenses.filter(x => COV_RANK[x.e.it.lens.coverage] < COV_RANK[c.e.it.camera.sensor] && (all || !ok[covKey(c.id, x.id)]));
    if (small.length) out.push({ cam: c, lenses: small });
  }
  return out;
}
function issueText(i) {
  const cs = i.cam.e.it.camera;
  return `${i.cam.e.it.name} is ${COV_LABEL[cs.sensor] || cs.sensor}, but ${i.lenses.map(x => `${x.e.it.name} (${COV_LABEL[x.e.it.lens.coverage] || x.e.it.lens.coverage})`).join(", ")} ${i.lenses.length === 1 ? "covers" : "cover"} a smaller image circle.`;
}
// the Camera List's warning: each line with a ✓ to mark it checked; the checked ones fold into one quiet line that opens them again
function covBoxHtml(p, issues) {
  const ok = p.covOk || {}, done = coverageIssues(p, true).map(i => ({ ...i, lenses: i.lenses.filter(x => ok[covKey(i.cam.id, x.id)]) })).filter(i => i.lenses.length);
  const nDone = done.reduce((n, i) => n + i.lenses.length, 0), open = app.covShow === p.id;
  const line = (i, on) => `<p class="cov-line${on ? " ok" : ""}"><button class="cov-ok" type="button" data-act="${on ? "cov-un" : "cov-ok"}" data-id="${esc(i.cam.id)}" role="checkbox" aria-checked="${on}" aria-label="${on ? "Show this warning again" : "Checked: it's fine"}" title="${on ? "Show it again" : "Checked: it's fine"}">${PC_CK}</button><span>${esc(issueText(i))}</span></p>`;
  return (issues.length ? `<div class="warnbox cov-box" role="alert"><b>Coverage warning</b>${issues.map(i => line(i, false)).join("")}</div>` : "")
    + (nDone ? `<div class="cov-done"><button class="cov-quiet" type="button" data-act="cov-show" aria-expanded="${open}">${PC_CK}<span>${nDone} coverage note${nDone === 1 ? "" : "s"} checked</span><span class="cov-sh">${open ? "hide" : "show"}</span></button>${open ? done.map(i => line(i, true)).join("") : ""}</div>` : "");
}
function coverageAlert(p, id) {
  const e = ITEM.get(id);
  if (!e || !(e.it.lens || e.it.camera)) return "";
  const issues = coverageIssues(p).filter(i => i.cam.id === id || i.lenses.some(x => x.id === id));
  if (!issues.length) return "";
  return `<h3>Coverage warning</h3>${issues.map(i => `<p>${esc(issueText(i))}</p>`).join("")}
    <p class="hint">Expect vignetting unless you shoot a cropped mode (for example S35 on a full-frame camera).</p>`;
}
function showModal(html) {
  document.getElementById("modal")?.remove();
  const m = document.createElement("div");
  m.className = "modal"; m.id = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div class="modal-card">${html}</div>`;
  document.body.appendChild(m);
  fitToKeyboard();
  m.querySelector(".btn.primary")?.focus();
  navSync();
}
/* a drawer closes when pulled down by its top (the grab line, the title row): it follows the finger, and past a third of
   its height or 90 px (or a quick flick) it slides away; let go sooner and it springs back */
const pull = { card: null, y: 0, dy: 0, t: 0 };
document.addEventListener("touchstart", e => {
  pull.card = null;
  const m = document.getElementById("modal"), card = m && m.querySelector(".modal-card"); if (!card || e.touches.length !== 1 || !card.contains(e.target)) return;
  if (e.target.closest("button, input, select, textarea, a, [data-act]")) return;
  const y = e.touches[0].clientY, top = card.getBoundingClientRect().top;
  if (y - top > 64) return;  // only the top of the drawer pulls it
  Object.assign(pull, { card, y, dy: 0, t: Date.now() }); card.style.transition = "none";
}, { passive: true });
document.addEventListener("touchmove", e => {
  if (!pull.card) return;
  pull.dy = Math.max(0, e.touches[0].clientY - pull.y);
  pull.card.style.transform = `translateY(${pull.dy}px)`;
  if (pull.dy > 4 && e.cancelable) e.preventDefault();
}, { passive: false });
const pullEnd = () => {
  const card = pull.card; if (!card) return; pull.card = null;
  const h = card.offsetHeight, fast = pull.dy > 40 && Date.now() - pull.t < 260;
  if (pull.dy > Math.min(90, h / 3) || fast) {
    card.style.transition = "transform .18s ease-in"; card.style.transform = `translateY(${h + 40}px)`;
    setTimeout(() => { if (card.isConnected) closeModal(); }, 170);
  } else { card.style.transition = "transform .2s cubic-bezier(.2,.8,.2,1)"; card.style.transform = ""; setTimeout(() => { card.style.transition = ""; }, 220); }
};
document.addEventListener("touchend", pullEnd); document.addEventListener("touchcancel", pullEnd);
/* a dialog stays above the on-screen keyboard: it takes only the part of the screen the keyboard leaves, and the field being typed in scrolls into view */
function fitToKeyboard() {
  const vv = window.visualViewport, m = document.getElementById("modal");
  if (!vv || !m) return;
  m.style.top = vv.offsetTop + "px"; m.style.height = vv.height + "px"; m.style.bottom = "auto";
  m.classList.toggle("kb", window.innerHeight - vv.height > 120);
}
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => document.body.classList.toggle("kb-up", window.innerHeight - window.visualViewport.height > 120));
if (window.visualViewport) { window.visualViewport.addEventListener("resize", fitToKeyboard); window.visualViewport.addEventListener("scroll", fitToKeyboard); }
document.addEventListener("focusin", e => {
  const t = e.target;
  if (!t || !t.closest || !t.closest("#modal") || !/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
  setTimeout(() => { if (document.activeElement === t) { fitToKeyboard(); t.scrollIntoView({ block: "nearest" }); } }, 320);
});
/* typing anywhere in the app. A search field moves to the top of the part of the screen the keyboard leaves (under any sticky bar),
   so what it brings up shows under it. Any other field stays snug on the keyboard: if the keyboard covers it, its row (or its group
   of rows, when that fits) comes up to sit just above the keyboard, with no gap; a field already in view stays where it is */
const KB_FIELD = /^(INPUT|TEXTAREA)$/, KB_SKIP = /^(checkbox|radio|button|submit|range|color|file)$/;
const kbSearch = t => t.type === "search" || (t.dataset && t.dataset.sug === "search");
function kbRoom() { const vv = window.visualViewport; if (!vv) return; document.body.style.setProperty("--kbh", Math.max(0, Math.round(window.innerHeight - vv.height)) + "px"); }
function kbLift() {
  const t = document.activeElement, vv = window.visualViewport;
  if (!t || !KB_FIELD.test(t.tagName) || KB_SKIP.test(t.type) || t.closest("#modal") || !vv) return;
  kbRoom();
  const bar = [...document.querySelectorAll(".bar")].map(b => b.getBoundingClientRect()).find(r => r.height && r.top <= 1 && r.bottom > 0);
  const top = vv.offsetTop + (bar ? bar.bottom : 0) + 12, room = vv.height, bottom = vv.offsetTop + vv.height - 12;
  if (kbSearch(t)) {
    const r = t.getBoundingClientRect();
    if (r.top >= top && r.bottom <= top + room * 0.45) return;  // already comfortably in view (top half of what's left above the keyboard)
    window.scrollBy({ top: r.top - top, behavior: "smooth" }); return;
  }
  const fits = x => x && x.getBoundingClientRect().height <= bottom - top;
  const blk = [t.closest(".cam-grp, .field, .f-field"), t.closest(".cam-row, label, li, .row2")].find(fits) || t, r = blk.getBoundingClientRect();
  if (r.top >= top && r.bottom <= bottom) return;
  window.scrollBy({ top: r.bottom - bottom, behavior: "smooth" });
}
document.addEventListener("focusin", e => {
  const t = e.target;
  if (!t || !KB_FIELD.test(t.tagName) || KB_SKIP.test(t.type) || t.closest("#modal")) return;
  // room below only as tall as the keyboard (a search field may rise to the top, so it gets more)
  document.body.classList.add("kb-room"); document.body.classList.toggle("kb-room-top", kbSearch(t)); kbRoom();
  setTimeout(kbLift, 60); setTimeout(kbLift, 380);
});
document.addEventListener("focusout", () => setTimeout(() => { const a = document.activeElement; if (!a || !KB_FIELD.test(a.tagName)) document.body.classList.remove("kb-room", "kb-room-top"); }, 200));
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { kbRoom(); if (document.body.classList.contains("kb-up")) kbLift(); });
/* ---------- memory for typed text: names and words used before come back as suggestions under the field ---------- */
const HIST_MAX = 15, histNorm = x => String(x || "").trim().toLowerCase();
function histAdd(key, val) {
  val = String(val || "").trim(); if (!key || val.length < 2 || val.length > 80) return;
  const hs = app.settings.hist || (app.settings.hist = {}), list = hs[key] || (hs[key] = []), n = histNorm(val), i = list.findIndex(x => histNorm(x) === n);
  if (i === 0 && list[0] === val) return;
  if (i >= 0) list.splice(i, 1);
  list.unshift(val); if (list.length > HIST_MAX) list.length = HIST_MAX;
  touchSettings();
}
function histFor(key, typed) {
  const list = (app.settings.hist || {})[key] || [], q = histNorm(typed);
  if (!q) return [];  // nothing typed yet: no list, suggestions only appear once typing starts
  return list.filter(x => histNorm(x) !== q && (!q || histNorm(x).includes(q) || qHit(x, q))).slice(0, 5);
}
function histDrop(key, val) {
  const list = (app.settings.hist || {})[key]; if (!list) return;
  const i = list.indexOf(val); if (i >= 0) { list.splice(i, 1); touchSettings(); }
}
let sugEl = null, sugIn = null, sugMute = 0;
function sugHide() { if (sugEl) { sugEl.remove(); sugEl = null; } sugIn = null; }
function sugPlace() {
  if (!sugEl || !sugIn) return;
  if (!sugIn.isConnected) { sugHide(); return; }
  const r = sugIn.getBoundingClientRect(), vv = window.visualViewport, lim = vv ? vv.offsetTop + vv.height : innerHeight, h = sugEl.offsetHeight;
  let top = r.bottom + 4; if (top + h > lim - 4) top = Math.max(4, r.top - h - 4);
  sugEl.style.left = Math.max(8, r.left) + "px"; sugEl.style.width = Math.min(r.width, innerWidth - 16) + "px"; sugEl.style.top = top + "px";
}
function sugShow(inp) {
  if (Date.now() < sugMute) return;
  const items = histFor(inp.dataset.sug, inp.value);
  if (!items.length) { sugHide(); return; }
  if (!sugEl) { sugEl = document.createElement("ul"); sugEl.className = "sug"; sugEl.setAttribute("role", "listbox"); document.body.appendChild(sugEl); }
  sugIn = inp;
  sugEl.innerHTML = items.map(v => `<li role="option"><button type="button" class="sug-pick" data-v="${esc(v)}">${esc(v)}</button><button type="button" class="sug-x" data-v="${esc(v)}" aria-label="Forget ${esc(v)}">×</button></li>`).join("");
  sugPlace();
}
if (typeof document !== "undefined" && document.addEventListener) {
  const rec = t => { if (t && t.dataset && t.dataset.sug) histAdd(t.dataset.sug, t.value); };
  document.addEventListener("focusin", e => { const t = e.target; if (t && t.dataset && t.dataset.sug) { t.setAttribute("autocomplete", "off"); sugShow(t); } });
  document.addEventListener("input", e => { const t = e.target; if (t && t.dataset && t.dataset.sug) sugShow(t); });
  /* brackets in Hebrew: some phone keyboards send ( and ) the other way round, so in Hebrew text they come out reversed.
     Whichever bracket key is pressed, a bracket opens unless an earlier one is still open, then it closes it.
     Not after English text, and not after a digit or : ; = (a list number, a smiley) */
  const brField = t => t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && /^(text|search|)$/.test(t.getAttribute("type") || "")));
  const brWant = (t, at, ch) => {
    const before = t.value.slice(0, at);
    for (let i = before.length - 1; i >= 0; i--) { const c = before[i]; if (/[A-Za-z]/.test(c)) return ch; if (/[\u0590-\u05FF]/.test(c)) break; }
    if (/[0-9:;=]$/.test(before)) return ch;
    let open = 0; for (const c of before) { if (c === "(") open++; else if (c === ")" && open > 0) open--; }
    return open > 0 ? ")" : "(";
  };
  document.addEventListener("beforeinput", e => {
    const t = e.target; if (!brField(t) || e.isComposing || e.inputType !== "insertText" || (e.data !== "(" && e.data !== ")")) return;
    const s0 = t.selectionStart, s1 = t.selectionEnd; if (s0 == null) return;
    const want = brWant(t, s0, e.data); if (want === e.data) return;
    e.preventDefault(); t.setRangeText(want, s0, s1, "end");
    t.dispatchEvent(new Event("input", { bubbles: true }));
  }, true);
  const brAfter = (t, ch) => {  // the bracket is already in: turn it if it should be the other one
    const at = t.selectionStart; if (!at || t.value[at - 1] !== ch) return;
    const want = brWant(t, at - 1, ch); if (want !== ch) t.setRangeText(want, at - 1, at, "end");
  };
  // keyboards that put the bracket in without a beforeinput that can be changed, or as part of a word they were composing
  document.addEventListener("input", e => { const t = e.target; if (brField(t) && !e.isComposing && e.inputType && (e.data === "(" || e.data === ")")) brAfter(t, e.data); }, true);
  document.addEventListener("compositionend", e => { const t = e.target, d = e.data || ""; if (brField(t) && /[()]$/.test(d)) setTimeout(() => brAfter(t, d.slice(-1)), 0); }, true);
  // brackets typed before any letter: a field with only neutral characters reads as right-to-left (Hebrew first), so ( and ) land on the right side
  document.addEventListener("input", e => {
    const t = e.target; if (!t || (t.tagName !== "INPUT" && t.tagName !== "TEXTAREA") || t.getAttribute("dir") !== "auto" && t.getAttribute("dir") !== "rtl" || t.dataset.dirset === "no") return;
    if (t.tagName === "INPUT" && !/^(text|search|)$/.test(t.getAttribute("type") || "")) return;
    t.dataset.dirauto = "1";
  }, true);
  document.addEventListener("input", e => {
    const t = e.target; if (!t || t.dataset.dirauto !== "1") return;
    const hasLetter = /[A-Za-z\u0590-\u05FF\u0600-\u06FF]/.test(t.value);
    t.setAttribute("dir", hasLetter ? "auto" : "rtl");
  });
  document.addEventListener("focusout", e => { rec(e.target); if (e.target === sugIn) setTimeout(() => { if (document.activeElement !== sugIn) sugHide(); }, 150); });
  document.addEventListener("keydown", e => { if (e.key === "Enter") rec(e.target); if (e.key === "Escape" && sugEl) sugHide(); });
  document.addEventListener("submit", e => { for (const t of e.target.querySelectorAll("[data-sug]")) rec(t); }, true);
  // a tap on a suggestion acts at once: the field keeps its focus and the keyboard stays up
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest && e.target.closest(".sug button"); if (!b || !sugIn) return;
    e.preventDefault(); const inp = sugIn, v = b.dataset.v;
    if (b.classList.contains("sug-x")) { histDrop(inp.dataset.sug, v); sugShow(inp); return; }
    // the list fades but stays under the finger a moment, so the tap that follows lands on it and not on the field beneath
    const el = sugEl; sugEl = null; sugIn = null; sugMute = Date.now() + 500; if (el) { el.style.opacity = "0"; setTimeout(() => el.remove(), 450); }
    inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); histAdd(inp.dataset.sug, v);
  }, true);
  document.addEventListener("scroll", sugPlace, true);
  if (window.visualViewport) { window.visualViewport.addEventListener("resize", sugPlace); window.visualViewport.addEventListener("scroll", sugPlace); }
}
function closeModal() {
  const m = document.getElementById("modal"); if (m) { m.remove(); navSync(); }
  if (rfPending) { rfPending = null; setTimeout(rfInboxRun, 0); }   // a form's sheet closed unsaved: the next one from mail, if any
}

/* the phone's back button steps back through the app (the standalone app only): a dialog, the preview, the lens finder,
   an open line, selecting several, then up a screen. On the productions screen it leaves the app. */
const NAV = { on: false, guard: false, skip: false };
try { NAV.on = !!window.AC_CONFIG && !!window.history && typeof history.pushState === "function"; } catch (e) {}
const navDeep = () => !!(document.getElementById("modal") || document.getElementById("preview") || app.sel || !["home", "welcome"].includes(app.view));
function navSync() {
  if (!NAV.on || NAV.skip) return;
  const deep = navDeep();
  try {
    if (deep && !NAV.guard) { history.pushState({ ac: 1 }, ""); NAV.guard = true; }
    else if (!deep && NAV.guard) { NAV.guard = false; NAV.skip = true; history.back(); }  // back on the first screen: drop the extra step
  } catch (e) {}
}
/* where you've been: back (the phone's or the ‹ on the page) returns to the page you came from, as you left it.
   The productions page is the start: arriving there clears the way back, and back there leaves the app.
   A tab inside a production isn't a page of its own, and the production form is passed over on the way back */
const hist = { stack: [], last: null, popping: false };
const pageKey = () => { const p = app.view === "production" ? cur() : null;
  return app.view === "production" ? "p:" + ((p && mainOf(p)) || p || {}).id : app.view; };  // a catalog's house and a rules kind are switches on one page
const pageSnap = () => ({ key: pageKey(), view: app.view, pid: app.pid, tab: app.tab, mcMode: app.mcMode, rulesTo: app.rulesTo, browseP: app.browseP, setFrom: app.setFrom, scroll: 0 });
function histTrack() {
  const key = pageKey(), last = hist.last;
  if (last && last.key !== key && !hist.popping) {
    const top = hist.stack[hist.stack.length - 1];
    if (["form", "welcome"].includes(last.view)) { if (top && top.key === key) hist.stack.pop(); }  // a form passed over: back on the page it came from
    else { hist.stack.push(last); if (hist.stack.length > 30) hist.stack.shift(); }
  }
  if (app.view === "home" || app.view === "welcome") hist.stack.length = 0;
}
function histPop() {
  const s = hist.stack.pop();
  if (!s || (s.view === "production" && !findProd(s.pid)) || (s.view === "browse" && !s.browseP)) { hist.stack.length = 0; app.view = "home"; app.pid = null; app.editing = null; app.lq = ""; app.fq = ""; render(); window.scrollTo(0, 0); return; }
  hist.popping = true;
  try { Object.assign(app, { view: s.view, pid: s.pid, tab: s.tab, mcMode: s.mcMode, rulesTo: s.rulesTo, browseP: s.browseP, setFrom: s.setFrom, editing: null, dupFrom: null }); render(); }
  finally { hist.popping = false; }
  window.scrollTo(0, s.scroll || 0);
}
function stepBack() {
  if (document.getElementById("modal")) { closeModal(); return; }
  if (document.getElementById("preview")) { closePreview(); return; }
  if (app.view === "production" && app.tab === "add" && fin().on) { fin().on = false; render(); return; }
  if (app.view === "production" && app.editing) { app.editing = null; rerenderKeepScroll(); return; }
  if (app.sel) { app.sel = null; render(); return; }
  if (app.view !== "home") histPop();
}
window.addEventListener("popstate", () => {
  if (!NAV.on) return;
  if (NAV.skip) { NAV.skip = false; navSync(); return; }
  NAV.guard = false; NAV.skip = true;
  try { stepBack(); } finally { NAV.skip = false; }
  navSync();
});

/* motors for a hand unit: the items in the house's Motors group */
const MOTOR_HOST = /\bhi-?5\b|\bwcu-?\d\b|wireless compact unit/i;
function motorsFor(h) {
  const out = [];
  for (const e of ITEM.values()) {
    if (e.h !== h) continue;
    const g = grpOf(e.it, e.s);
    if (g === "Motors" || (e.s.id === "follow_focus" && /\bmotor\b|cforce|\bclm-?\d/i.test(e.it.name) && !/controller|zoom/i.test(e.it.name))) out.push(e);
  }
  return out.sort((a, b) => a.ord - b.ord);
}
function motorPicker(p, hostId) {
  const e = ITEM.get(hostId); if (!e) return;
  const list = motorsFor(e.h);
  if (!list.length) return;
  showModal(`<form class="form dialog" id="motorForm" data-host="${esc(hostId)}" autocomplete="off">
    <h3 class="plain">Motors for ${esc(e.it.name)}</h3>
    <p class="hint">Which motors go with it? Pick how many of each, for focus, iris and zoom.</p>
    <ul class="pick-list">${list.map(m => `<li><span class="info"><span class="nm-row"><span class="nm">${esc(m.it.name)}</span>${linkHtml(m.it, m.h)}</span><span class="specs">${p.items[m.it.id] ? `<span>${lineQty(p.items[m.it.id])} already on the list</span>` : ""}</span></span>
      <span class="stepper sm"><button type="button" data-act="pk-dec" data-id="${esc(m.it.id)}" aria-label="Fewer">−</button><input type="number" min="0" max="9" inputmode="numeric" value="0" data-pick="${esc(m.it.id)}" aria-label="${esc(m.it.name)} to add"><button type="button" data-act="pk-inc" data-id="${esc(m.it.id)}" aria-label="More">+</button></span></li>`).join("")}</ul>
    <div class="modal-actions"><button class="btn" type="button" data-act="modal-close">Skip</button><span class="grow"></span><button class="btn primary" type="submit">Add motors</button></div>
  </form>`);
}

/* cards for a camera just added (Ofir, 26.11): its card types from the house's catalog, nothing picked ahead; the user sets how many.
   Cards already on the list (a package's) show how many; not asked once the user said "Don't ask again" */
function cardsFor(p, e) {
  const types = (e.it.camera && !e.it.camera.film && e.it.camera.media) || []; if (!types.length) return [];
  const out = [];
  for (const t of types) { const cs = []; for (const x of ITEM.values()) if (x.h === e.h && x.s.id === "media" && grpOf(x.it, x.s) === t) cs.push(x); out.push([t, cs.sort((a, b) => capGB(a.it.name) - capGB(b.it.name) || a.ord - b.ord)]); }
  return out;
}
function cardPicker(p, camId) {
  if (app.settings.noCardAsk || typeof document === "undefined" || document.getElementById("modal")) return;
  const e = ITEM.get(camId); if (!e || !e.it.camera) return;
  const groups = cardsFor(p, e); if (!groups.length) return;
  const row = m => `<li><span class="info"><span class="nm-row"><span class="nm">${esc(m.it.name)}</span>${linkHtml(m.it, m.h)}</span>${p.items[m.it.id] ? `<span class="specs"><span>${lineQty(p.items[m.it.id])} already on the list</span></span>` : ""}${genNote(m.it.id) ? `<span class="inote">${esc(genNote(m.it.id))}</span>` : ""}</span>
      <span class="stepper sm"><button type="button" data-act="pk-dec" data-id="${esc(m.it.id)}" aria-label="Fewer">−</button><input type="number" min="0" max="9" inputmode="numeric" value="0" data-pick="${esc(m.it.id)}" aria-label="${esc(m.it.name)} to add"><button type="button" data-act="pk-inc" data-id="${esc(m.it.id)}" aria-label="More">+</button></span></li>`;
  showModal(`<form class="form dialog" id="cardForm" autocomplete="off">
    <h3 class="plain">Cards for the ${esc(shortName(e.it.name))}</h3>
    <p class="hint">It records on ${esc(groups.map(g => g[0]).join(" and "))}. Pick how many of each card from ${esc(e.h.name)}.</p>
    ${groups.map(([t, cs]) => `<div class="card-grp"><span class="lbl">${esc(t)}</span>${cs.length ? `<ul class="pick-list">${cs.map(row).join("")}</ul>` : `<p class="hint">${esc(e.h.name)}'s catalog has no ${esc(t)}. Add one by hand in Add Gear.</p>`}</div>`).join("")}
    <div class="modal-actions"><button class="btn ghost sm" type="button" data-act="card-noask">Don't ask again</button><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Not now</button><button class="btn primary" type="submit">Add cards</button></div>
  </form>`);
}

/* quantity changes */
let bulkAdd = false;
function setQty(p, id, qty, field) {
  qty = clampQ(qty);
  const wasNew = !p.items[id];
  let l = wlFix(p.items[id]);
  const last = !!(field && l && l.tx !== undefined && qty === 0 && !(field === "tx" ? l.rx : l.tx));  // its last transmitter or receiver taken away: the line goes
  const und = !wasNew && qty === 0 && (!field || last) ? snapItems(p) : null, gone = und ? p.items[id].name : "";
  if (!l) {
    if (qty === 0 || !ITEM.has(id)) return [];
    l = p.items[id] = lineFromCatalog(id);
    if (l.tx !== undefined) { l.sets = qty; l.tx = qty; l.rx = qty; }
    else l.qty = qty;
  } else if (field && l.tx !== undefined && wlEven(id, l)) {
    l.tx = qty; l.rx = qty; if (!qty) delete p.items[id];   // 1:1 only: one more transmitter is one more set
  } else if (field && l.tx !== undefined) {
    l[field] = qty;  // a transmitter or a receiver counted on its own: the line is then so many TX and so many RX, no longer sets
    if (!l.tx && !l.rx) delete p.items[id];
  } else if (l.tx !== undefined) {
    if (wlBal(l)) { l.tx = qty; l.rx = qty; }  // whole sets: each is one TX and one RX
    else { const d = qty - lineQty(l); l.tx = Math.max(0, (l.tx || 0) + d); l.rx = Math.max(0, (l.rx || 0) + d); }  // uneven: one more (or less) of each
    if (qty === 0 || (!l.tx && !l.rx)) delete p.items[id];
  } else {
    l.qty = qty;
    if (qty === 0) delete p.items[id];
  }
  if (p.items[id]) { const x = p.items[id]; x.qty = lineQty(x); if (x.tx !== undefined) x.sets = x.qty; }
  const changed = [id];
  changed.push(...applyDefaults(p));
  clashSettle(p);
  const adds = lastAutoAdds;
  touch(p);
  const cov = wasNew && p.items[id] && !bulkAdd ? coverageAlert(p, id) : "";
  if (cov) {
    const e = ITEM.get(id);
    showModal(cov + `<div class="modal-actions"><button class="btn" type="button" data-act="modal-undo" data-id="${esc(id)}">Remove ${esc(shortName(e.it.name))}</button><button class="btn primary" type="button" data-act="modal-close">Keep it</button></div>`);
  }
  const clash = !cov && wasNew && !!p.items[id] && typeof document !== "undefined" && !document.getElementById("modal") ? clashPrompt(p, [id]) : false;
  delete p._w;
  notifyDefaults(adds);
  // an ARRI hand unit (Hi-5, WCU-4) needs motors: ask which ones
  if (wasNew && p.items[id] && !cov && !clash && MOTOR_HOST.test(ITEM.get(id)?.it.name || "")) motorPicker(p, id);
  else if (wasNew && p.items[id] && !cov && !clash && !bulkAdd && ITEM.get(id)?.it.camera) cardPicker(p, id);
  if (und && !p.items[id]) undoable("Removed", gone, und);
  else if (wasNew && p.items[id] && !cov && !clash) buzz("add");
  return changed;
}

/* favorites */
const favKeyCustom = (name, section) => "c:" + flat(name) + ":" + section;
function isFav(key) { return !!app.settings.favorites[key]; }
function toggleFav(key, info) {
  if (app.settings.favorites[key]) delete app.settings.favorites[key];
  else app.settings.favorites[key] = info;
  touchSettings();
}
function starBtn(key, info) {
  const on = isFav(key);
  return `<button class="star" type="button" data-act="star" data-key="${esc(key)}" data-name="${esc(info.name)}" data-section="${esc(info.section)}" aria-pressed="${on}" aria-label="${on ? "Remove from favorites" : "Add to favorites"}">${on ? "★" : "☆"}</button>`;
}

/* light / dark: Auto follows the device (or the page host); Light and Dark are kept on this device */
const THEME_ICONS = {
  auto: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>`,
  light: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  dark: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>` };
const SHARE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"></path><path d="m7.5 7.5 4.5-4.5 4.5 4.5"></path><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"></path></svg>`;
const THEME_NAMES = { auto: "Auto (follows your device)", light: "Light", dark: "Dark" };
const theme = { pref: "light", host: document.documentElement ? document.documentElement.getAttribute("data-theme") : null };
try { const v = localStorage.getItem("acTheme"); if (v === "light" || v === "dark" || v === "auto") theme.pref = v; } catch (err) {}
function applyTheme() {
  const root = document.documentElement; if (!root || !root.setAttribute) return;
  const want = theme.pref === "auto" ? theme.host : theme.pref;
  if (want) { if (root.getAttribute("data-theme") !== want) root.setAttribute("data-theme", want); } else root.removeAttribute("data-theme");
  if (typeof lookApply === "function") try { lookApply(); } catch (e) {}
  const b = document.getElementById("themeBtn");
  if (b) { b.innerHTML = THEME_ICONS[theme.pref]; b.setAttribute("aria-label", "Theme: " + THEME_NAMES[theme.pref] + ". Tap to change."); b.title = "Theme: " + THEME_NAMES[theme.pref]; }
  const tt = document.getElementById("toolTheme"); if (tt) { tt.querySelector(".tr-i").innerHTML = THEME_ICONS[theme.pref]; tt.querySelector("small").textContent = THEME_NAMES[theme.pref] + " · tap to change"; }
}
function setTheme(v) {
  if (!["light", "dark", "auto"].includes(v)) return;
  theme.pref = v; try { localStorage.setItem("acTheme", v); } catch (err) {}
  applyTheme();
}
function cycleTheme() {
  theme.pref = theme.pref === "light" ? "dark" : theme.pref === "dark" ? "auto" : "light";
  try { localStorage.setItem("acTheme", theme.pref); } catch (err) {}
  applyTheme(); toast(THEME_NAMES[theme.pref]);
}
// if the page host changes its theme later, remember it for Auto, and keep the user's own choice when they made one
if (typeof MutationObserver !== "undefined" && document.documentElement && document.documentElement.setAttribute) new MutationObserver(() => {
  const v = document.documentElement.getAttribute("data-theme");
  if (theme.pref === "auto") theme.host = v; else if (v !== theme.pref) { theme.host = v; applyTheme(); }
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
applyTheme();

/* every other row gets a faint shade; the count starts over under each manufacturer or subcategory heading */
function stripe(root) {
  (root || document).querySelectorAll("ul.items, ul.fav-list, ul.lines").forEach(ul => {
    let n = 0;
    for (const li of ul.children) {
      if (li.classList.contains("mfr-head") || li.classList.contains("fav-head")) { n = 0; continue; }
      if (li.hidden) continue;
      if (li.classList.contains("item") || li.classList.contains("line")) li.classList.toggle("alt", n++ % 2 === 1);
    }
  });
}
// after the page changes: once a frame, not once a change (a long list with everything open changes thousands of nodes)
let domQ = 0;
const domSettle = () => { domQ = 0; stripe(); const r = document.getElementById("fRuler"); if (r && !r.dataset.c) centerFinder(); if (document.getElementsByClassName("pdates1").length) fitDates(); };
const domSoon = () => { if (!domQ) domQ = requestAnimationFrame(domSettle); };
if (typeof MutationObserver !== "undefined" && document.body) new MutationObserver(domSoon).observe(document.body, { childList: true, subtree: true });

/* ---------- views ---------- */
function houseTheme(id) {
  const r = typeof document !== "undefined" && document.documentElement; if (!r || !r.dataset) return;
  if (id && houseById(id)) r.dataset.house = id; else delete r.dataset.house;
}
function render() {
  sugHide();
  if (!app.settings.lnFill1 && HOUSES.length && ITEM.size) lnMigrate();
  if (ntPending) ntFlush();   // the notepad's last words, kept before the page is drawn again
  if (hist.last && !hist.popping) hist.last.scroll = window.scrollY;  // where this page was, before it's drawn again
  const v = document.getElementById("view");
  if (app.view === "welcome" && !needsWelcome()) app.view = "home";
  if (app.view === "welcome") v.innerHTML = viewWelcome();
  else if (app.view === "form") v.innerHTML = viewForm();
  else if (app.view === "settings") v.innerHTML = viewSettings();
  else if (app.view === "rules") v.innerHTML = viewRules();
  else if (app.view === "production" && cur()) v.innerHTML = viewProduction();
  else if (app.view === "browse" && cur()) v.innerHTML = viewBrowse();
  else if (app.view === "archive") v.innerHTML = viewHome(true);
  else if (app.view === "mcalc" && cur()) v.innerHTML = viewMcalc();
  else if (app.view === "lensfind" && cur()) v.innerHTML = viewLensFind();
  else if (app.view === "tools") v.innerHTML = viewTools();
  else if (app.view === "prep") v.innerHTML = viewPrep();
  else if (app.view === "notes") v.innerHTML = viewNotes();
  else if (app.view === "admin" && app.isAdmin) v.innerHTML = viewAdmin();
  else if (app.view === "favs" && cur()) v.innerHTML = viewFavsSolo();
  else if (app.view === "cams" && cur()) v.innerHTML = viewCams();
  else if (app.view === "camprint" && cur()) v.innerHTML = viewCamPrint();
  else if (app.view === "lenscard") { v.innerHTML = viewLensCard(); lcFit(); }  // fitted before it is painted: no flash of a card at the wrong size
  else { app.view = "home"; v.innerHTML = viewHome(); }
  if (app.view !== "home") { app.sel = null; app.justWelcomed = false; }
  document.body.classList?.toggle("welcome-on", app.view === "welcome");
  document.body.classList?.toggle("form-on", app.view === "form" && !app.formFor);   // making a production (new, or a copy): the page wears the rental house picked
  document.body.classList?.toggle("nav-on", app.view === "production");
  document.body.classList?.toggle("browse-on", app.view === "browse" || app.view === "lensfind" || app.view === "favs");
  // a production wears its rental house's color (Utopia orange, Fitussi purple); home and settings stay indigo
  const hp = app.view === "form" ? document.getElementById("housePick") : null;
  houseTheme((app.view === "production" || app.view === "browse" || app.view === "mcalc" || app.view === "lensfind" || app.view === "favs" || app.view === "lenscard" || ((app.view === "cams" || app.view === "camprint") && cur() && !cur().browse)) && cur() ? cur().houseId : hp ? hp.dataset.value : "");
  document.body.classList?.toggle("finder-on", app.view === "production" && app.tab === "add" && fin().on);
  document.body.classList?.toggle("in-prod", ["production", "archive", "mcalc", "browse", "rules", "lensfind", "tools", "favs", "cams", "camprint", "lenscard", "prep"].includes(app.view));
  if (app.view === "production" && app.tab === "list") applyListFilter();
  if ((app.view === "production" && app.tab === "fav") || app.view === "favs") applyFavFilter();
  histTrack(); hist.last = pageSnap();
  uiSave(); navSync();
  document.querySelectorAll(".tx-pop:not(#txPop)").forEach(el => el.remove());
  lookApply();   // the user's colors (they may just have come from the account)
  if (lookUi.open && app.view !== "settings" && app.view !== "admin") { lookKeep(); look = null; lookUi.open = false; labDraw(); }   // leaving Settings closes the colors panel (what was set is kept)   // a drawer still sliding shut doesn't linger over a page drawn anew
  txSync();   // a wireless set's open drawer follows its counter, or goes with it
}

/* a list's gear by section, as a thin bar of their colors (how much camera, lens, support...) */
function mixBar(p) {
  const ps = Array.isArray(p) ? p : [p], bys = ps.map(linesBySection), parts = allSections().map(s => [s, bys.reduce((t, by) => t + by[s.id].reduce((a, [, l]) => a + lineQty(l), 0), 0)]).filter(([, n]) => n > 0);
  if (!parts.length) return `<span class="mix none" aria-hidden="true"></span>`;
  return `<span class="mix" role="img" aria-label="${esc(parts.map(([s, n]) => `${n} ${secName(s.id)}`).join(", "))}">${parts.map(([s, n]) => `<i style="flex:${n};--tape:${secTape(s)}"></i>`).join("")}</span>`;
}
/* the home page opens with a greeting: the date, and hello by name */
function greetHtml() {
  const first = ((app.settings.me || {}).name || "").trim().split(/\s+/)[0] || "", d = new Date(), hr = d.getHours();
  const hi = hr < 5 ? "Working late" : hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const who = first ? `, <bdi>${esc(first)}</bdi>` : "";
  const text = app.justWelcomed ? (first ? `Nice to meet you${who}` : "Welcome") : hi + who;
  const date = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return `<div class="greet${app.justWelcomed ? " hello" : ""}"><p class="gr-date">${esc(date)}</p><h2 class="page gr-hi">${text}</h2></div>`;
}
/* the first open: what the app does, and your name for the lists */
const WELCOME_STEPS = [["camera", "Pick the rental house", "Utopia, Fitussi or Diff-e-rent, with its whole catalog"], ["lenses", "Add the gear", "Search, tap, set how many"], ["camera_accessories", "Send the list", "As a PDF or a Word file"]];
/* the welcome's Google sign-in: a clear second way in, beside typing a name. It appears as soon as the installed app's sign-in is
   ready (filled into its place, so it never interrupts typing); signed in, it says with which account */
function wlAuthHtml() {
  const a = window.AC_AUTH, u = a && a.user ? a.user() : null; if (!a) return "";
  if (u) return `<p class="hint wl-who">Signed in with Google${u.name ? ` as <b dir="auto">${esc(u.name)}</b>` : ""}. Your lists are kept in your account.</p>`;
  return `<div class="wl-or" aria-hidden="true"><span>or</span></div>
      <button class="btn wl-in" type="button" data-act="acct-in">Continue with Google</button>
      <span class="hint wl-why">Keeps your lists in your Google account: safe, and on every phone you sign in on. Already have lists there? They come right back.</span>`;
}
/* the home page, for someone not signed in: in the first-list card, Google as the other way in; with lists already, a small card
   that offers to keep them in the account (closed for good with its ×) */
function homeAuthHtml(empty) {
  const a = window.AC_AUTH, u = a && a.user ? a.user() : null; if (!a || u) return "";
  if (empty) return `<div class="wl-or" aria-hidden="true"><span>or</span></div><button class="btn wl-in" type="button" data-act="acct-in">Continue with Google</button>
      <span class="hint wl-why">Already have lists in your Google account? They come right back. New here? Your lists will be kept safe, on every phone.</span>`;
  if (app.settings.signInHint === "off") return "";
  return `<div class="home-auth"><div><b>Keep your lists safe</b><span>Sign in with Google: your lists are kept in your account, on every phone.</span></div>
    <button class="btn primary sm" type="button" data-act="acct-in">Sign in</button><button class="iconbtn" type="button" data-act="home-auth-off" aria-label="Not now">×</button></div>`;
}
function wlAuthFill() {
  const el = typeof document !== "undefined" && document.getElementById("wlAuth"); if (!el) return; el.innerHTML = wlAuthHtml();
  const u = window.AC_AUTH && window.AC_AUTH.user ? window.AC_AUTH.user() : null, n = document.getElementById("wl-name");
  if (u && u.name && n && !n.value.trim()) n.value = u.name;   // signed in: the name comes from the Google account (still editable)
}
function viewWelcome() {
  const a = window.AC_AUTH, u = a && a.user ? a.user() : null, name = (app.settings.me || {}).name || (u && u.name) || "";
  return `<section class="welcome">
    <div class="wl-bars" aria-hidden="true"><div class="wl-top">${[1, 2, 3, 4, 5, 6].map(n => `<i style="--c:var(--b${n});--i:${n - 1}"></i>`).join("")}</div><div class="wl-low">${[6, 5, 4, 3, 2, 1].map((n, i) => `<i style="--c:var(--b${n});--i:${i}"></i>`).join("")}</div></div>
    <div class="wl-text"><h1 class="wl-title">AC Cam List</h1>
    <p class="wl-lead">Camera gear lists from the rental house catalog, ready to send.</p></div>
    <ol class="wl-steps">${WELCOME_STEPS.map(([k, t, s], i) => `<li style="--tape:var(--tape-${k});--i:${i}"><span class="wl-n">${i + 1}</span><span><b>${t}</b><small>${s}</small></span></li>`).join("")}</ol>
    <form class="wl-form" id="welcomeForm" autocomplete="off">
      <div class="field"><label for="wl-name">What's your name?</label><input id="wl-name" name="name" maxlength="80" autocomplete="name" enterkeyhint="go" value="${esc(name)}"></div>
      <span class="hint">It goes on your lists as 1st AC.</span>
      <button class="btn primary wl-go" type="submit">Get started</button>
      <div id="wlAuth">${wlAuthHtml()}</div>
    </form>
  </section>`;
}
/* a production whose last shoot day has passed goes to the Archive by itself, the morning after (nothing is deleted); "Move to Archive" / "Restore" in its menu overrides that */
function lastDayOf(p) { const q = unit2Of(p); return [p.shootEnd || p.shootStart, q && (q.shootEnd || q.shootStart)].filter(Boolean).sort().pop() || ""; }
function isArchived(p) {
  if (p.arch === "on") return true; if (p.arch === "off") return false;
  const e = lastDayOf(p); return !!e && dayGap(e, todayIso()) >= 1;
}
function viewHome(archPage) {
  const list = app.productions.filter(p => !(p.mainOf && findProd(p.mainOf))).sort((a, b) => Math.max(b.updatedAt || 0, unit2Of(b)?.updatedAt || 0) - Math.max(a.updatedAt || 0, unit2Of(a)?.updatedAt || 0));
  const sel = app.sel;
  if (sel) for (const id of [...sel]) if (!app.productions.some(p => p.id === id)) sel.delete(id);
  const cnt = x => { const t = totals(x); return t.lines ? `<span class="num">${t.lines}</span> item${t.lines === 1 ? "" : "s"} · <span class="num">${t.pcs}</span> pcs` : "No items"; };
  const cardOf = p => {
    const h = houseById(p.houseId), q = unit2Of(p);
    const when = fmtRange(p.shootStart, p.shootEnd), on = !!(sel && sel.has(p.id));
    const st = prodStatus(p) || (q && prodStatus(q));
    // a production with a 2nd Unit is a group of lists; one whose Main list is empty shows just the 2nd Unit's, marked 2nd Unit
    const only2 = q && !totals(p).lines && totals(q).lines > 0;
    const group = !!q && !only2, openG = group && !sel && !!(app.openProds && app.openProds.has(p.id));
    const shown = only2 ? q : p, t = totals(shown);
    const act = sel ? "pick-prod" : group ? "prod-toggle" : "open", target = sel || group ? p.id : shown.id;
    const unitRow = (x, label) => `<span class="pc-u"><span class="pc-un">${label}</span><span class="pc-uc">${cnt(x)}</span></span>`;
    const head = `<button class="pc-head" type="button" data-act="${act}" data-lp="prod" data-id="${esc(target)}" data-pid="${esc(p.id)}"${sel ? ` aria-pressed="${on}"` : group ? ` aria-expanded="${openG}"` : ""}>
      ${sel ? `<span class="pick" aria-hidden="true">${on ? "✓" : ""}</span>` : ""}<span class="pc-top"><b dir="auto">${esc(p.name || "Untitled production")}</b>${group ? (sel ? "" : `<span class="pc-chev${openG ? " open" : ""}" aria-hidden="true"></span>`) : shown.docVer ? `<span class="pc-ver">Version ${shown.docVer}</span>` : ""}</span>
      ${st ? `<span class="pc-status ${st.k}">${esc(st.t)}</span>` : ""}<span class="meta">${h ? `<span class="pc-house" data-house="${esc(h.id)}">${esc(h.name)}</span>` : ""}${only2 ? `<span class="unit-tag">2nd Unit</span>` : ""}${when ? `<span>Shoot ${esc(when)}</span>` : ""}${group ? "" : `<span>${cnt(shown)}</span>`}</span>
      ${group && !openG ? `<span class="pc-units">${unitRow(p, "Main Unit")}${unitRow(q, "2nd Unit")}</span>` : ""}
      ${openG ? "" : mixBar(group ? [p, q] : shown)}</button>`;
    const sub = openG ? `<div class="pc-subs">${[[p, "Main Unit"], [q, "2nd Unit"]].map(([x, label]) => `<button class="pc-sub" type="button" data-act="open" data-id="${esc(x.id)}"><span class="pc-top"><b>${label}</b>${x.docVer ? `<span class="pc-ver">Version ${x.docVer}</span>` : ""}</span><span class="meta"><span>${cnt(x)}</span></span>${mixBar(x)}</button>`).join("")}</div>` : "";
    return `<li><div class="prod-card${sel ? " picking" : ""}${on ? " picked" : ""}${group ? " grouped" : ""}${openG ? " expanded" : ""}" data-id="${esc(p.id)}">${head}${sub}</div></li>`;
  };
  const active = list.filter(p => !isArchived(p)), archived = list.filter(isArchived);
  const cards = active.map(cardOf).join("");
  if (archPage) return `${pageHead("Archive", `<span><span class="num">${archived.length}</span> past production${archived.length === 1 ? "" : "s"} · nothing is deleted</span>`)}
    <section class="pad">${archived.length ? `<ul class="prod-list">${archived.map(cardOf).join("")}</ul><p class="hint lp-hint">Press and hold a production to duplicate it, delete it, or select several.</p>` : `<p class="hint">When a production's shoot is over it moves here. Nothing is deleted.</p>`}</section>${(() => { const n = sel ? sel.size : 0; return sel ? `<div class="dock pad sel-dock"><div class="dock-in"><span class="summary-line"><b class="num">${n}</b> selected</span>
    <span class="grp"><button class="btn" type="button" data-act="sel-dup" ${n ? "" : "disabled"}>Duplicate</button><button class="btn danger" type="button" data-act="sel-del" ${n ? "" : "disabled"}>Delete</button><button class="btn ghost" type="button" data-act="sel-cancel">Cancel</button></span></div></div>` : ""; })()}`;
  const archOpen = false;
  const archRow = archived.length && !sel ? `<button class="arch-row" type="button" data-act="archive"><span><b>Archive</b> <span class="num">${archived.length}</span></span><span class="hint">Past productions</span>${CHEV_R}</button>` : "";
  const archHtml = archived.length && sel ? `<div class="arch"><button class="arch-h" type="button" data-act="arch-toggle" aria-expanded="${archOpen}"><span>Archive</span><span class="num">${archived.length}</span><span class="pc-chev${archOpen ? " open" : ""}" aria-hidden="true"></span></button>${archOpen ? `<ul class="prod-list">${archived.map(cardOf).join("")}</ul>` : `<span class="hint">Past productions are kept here. Nothing is deleted.</span>`}</div>` : "";
  const n = sel ? sel.size : 0;
  const selDock = sel ? `<div class="dock pad sel-dock"><div class="dock-in"><span class="summary-line"><b class="num">${n}</b> selected</span>
    <span class="grp"><button class="btn" type="button" data-act="sel-dup" ${n ? "" : "disabled"}>Duplicate</button><button class="btn danger" type="button" data-act="sel-del" ${n ? "" : "disabled"}>Delete</button><button class="btn ghost" type="button" data-act="sel-cancel">Cancel</button></span></div></div>` : "";
  return `<section class="pad">
    ${greetHtml()}
    ${sel ? "" : homeShortcuts()}
    ${list.length ? `<div class="home-head"><h3 class="home-sec">Productions <span class="num">${active.length}</span></h3>${sel ? `<span class="hint">Tap productions to select them</span>` : `<button class="btn primary" type="button" data-act="new">+ Create list</button>`}</div>` : ""}
    ${list.length ? `${cards ? `<ul class="prod-list">${cards}</ul>` : `<p class="hint">No current productions.</p>`}${archRow}${archHtml}${sel ? "" : `<p class="hint lp-hint">Press and hold a production to duplicate it, delete it, or select several.</p>`}` :
    `<div class="empty-state"><h3>Start your first equipment list</h3>
      <p>Create a production, pick the rental house you're working with, then add gear from their catalog with a quantity for each item. Send the finished list as a PDF or a Word file.</p>
      <button class="btn primary" type="button" data-act="new">+ Create list</button>${homeAuthHtml(true)}</div>`}
    ${list.length && !sel ? homeAuthHtml(false) : ""}
  </section>${selDock}`;
}
/* the top of a page outside a production: back, the title, and a line under it (the same row as a production's) */
/* a page's head, the same on every page off the start page: back, the page's name, a small button at the end; one row
   (a short line under it only where it says something the page doesn't) */
const pageHead = (title, sub, end) => `<section class="pad" data-keep="head"><div class="cam-bar"><button class="iconbtn cb-back" type="button" data-act="back" aria-label="Back" title="Back">${BACK_ICON_L}</button><h2>${title}</h2>${end || "<span></span>"}</div>${sub ? `<p class="pg-sub">${sub}</p>` : ""}</section>`;
/* a rental house's catalog, to look through without a production: search, filters and stars work; nothing is added here */
const houseSeg = (act, hid) => `<div class="seg sm house-seg" role="group" aria-label="Rental house">${HOUSES.map(x => `<button type="button" data-act="${act}" data-house="${esc(x.id)}" aria-pressed="${x.id === hid}" style="--hc:var(--house-${esc(x.id)}, var(--accent))"><span class="hz-dot" style="background:var(--house-${esc(x.id)}, var(--muted))" aria-hidden="true"></span>${esc(x.name.split(" ")[0])}</button>`).join("")}</div>`;
function viewBrowse() {
  const p = cur(), h = houseById(p.houseId);
  return `${pageHead("Catalogs", `<span>${esc(h.name)} · <span class="num">${houseCount(h)}</span> items · to look through</span>`)}
    <section class="pad solo-house">${houseSeg("browse", h.id)}</section>
    <div class="tabpane browse-pane">${viewCatalog(p, h)}</div>`;
}
/* Find a lens on its own, from the start page: one rental house's lenses at a time, to look up (nothing is added) */
function lensSolo() { const hid = houseById(app.settings.lensHouse) ? app.settings.lensHouse : HOUSES[0].id; if (!app.lensP || app.lensP.houseId !== hid) app.lensP = { id: "lens", browse: true, name: "", houseId: hid, items: {} }; return app.lensP; }
function viewLensFind() {
  const p = cur(), h = houseById(p.houseId);
  return `${pageHead("Find a lens", `<span>Your focal length first · shorter above it, longer below</span>`)}
    <section class="pad solo-house">${houseSeg("lens-house", h.id)}</section>
    <div class="tabpane lens-solo">${finderHtml(p, h)}</div>`;
}
/* the Media Calculator: which list it works on (or none: any camera), then the cameras */
function viewMcalc() {
  const p = cur(), h = houseById(p.houseId), id = mcListId();
  const opts = `<option value="none"${id ? "" : " selected"}>No list · any camera</option>` + mcLists().map(x => `<option value="${esc(x.id)}"${x.id === id ? " selected" : ""}${listDir(x.name)}>${esc(x.name || "Untitled production")}</option>`).join(""), curL = id && mcLists().find(x => x.id === id);
  return `${pageHead("Media Calculator")}
    <section class="pad mc-pick"><div class="field"><label for="mc-list">List</label><select id="mc-list" aria-label="Which list"${listDir(curL && curL.name)}>${opts}</select></div></section>
    <div class="tabpane">${viewMedia(p, h, !id)}</div>`;
}
/* the start page's tools, four at most: the Media Calculator, the catalogs, Favorites and More tools (the rest, each in one place) */
const homeShortcuts = () => { const s = (act, icon, t) => `<button class="hs-btn" type="button" data-act="${act}">${tile(icon, "hs-i")}<span class="hs-t">${t}</span></button>`;
  return `<div class="home-shorts">${s("notes", "note", "Notes")}${s("catalogs", "book", "Catalogs")}${s("favs", "star", "Favorites")}${s("tools", "grid", "More tools")}</div>`; };
const browseHtml = () => `<div class="home-head browse-head"><h3 class="home-sec">Rental house catalogs</h3></div>
    <div class="browse-list">${HOUSES.map(h => `<button class="browse-card" type="button" data-act="browse" data-house="${esc(h.id)}" data-house-c="${esc(h.id)}" style="--hc:var(--house-${esc(h.id)}, var(--accent))"><span class="pc-house" data-house="${esc(h.id)}">${esc(h.name)}</span><span class="bc-n"><b class="num">${houseCount(h)}</b> items</span><span class="bc-go" aria-hidden="true">›</span></button>`).join("")}</div>`;
/* press and hold a production: duplicate, delete, or start selecting several */
function prodMenu(id) {
  const p = app.productions.find(x => x.id === id); if (!p) return;
  showModal(`<div class="sheet"><h3 class="plain">${esc(p.name || "Untitled production")}</h3>
    <div class="sheet-acts"><button class="btn" type="button" data-act="pm-edit" data-id="${esc(id)}">Edit details</button><button class="btn" type="button" data-act="pm-dup" data-id="${esc(id)}">Duplicate</button>
      <button class="btn" type="button" data-act="pm-select" data-id="${esc(id)}">Select several</button>
      <button class="btn" type="button" data-act="pm-arch" data-id="${esc(id)}">${isArchived(p) ? "Restore from Archive" : "Move to Archive"}</button>
      <button class="btn danger" type="button" data-act="pm-del" data-id="${esc(id)}">Delete</button>
      <button class="btn ghost" type="button" data-act="modal-close">Cancel</button></div></div>`);
}
function deleteProductions(ids) {
  const set = new Set(ids);
  for (const id of ids) { const x = findProd(id); if (x && x.unit2) set.add(x.unit2); }  // a production goes with its 2nd Unit
  for (const x of app.productions) if (set.has(x.id)) formsOf(x).forEach(rfDropFile);
  app.productions = app.productions.filter(x => !set.has(x.id));
  const gone = app.settings.gone = goneMerge(app.settings.gone, null); for (const id of set) gone[id] = Date.now(); touchSettings();
  lsSave(); for (const id of set) removeRemote(id);
}
/* a copy of a production, and of its 2nd Unit when it has one */
function dupWithUnit(src, fields) {
  const c = copyProduction(src, fields); delete c.unit2; if (c.mainOf) { delete c.mainOf; c.unit = ""; } app.productions.push(c); touch(c);
  const q = unit2Of(src);
  if (q) { const cq = copyProduction(q, { name: c.name, company: c.company, mainOf: c.id }); app.productions.push(cq); c.unit2 = cq.id; touch(cq); }
  return c;
}
/* a list that says it is a production's 2nd Unit while that production's 2nd Unit is another list (a copy made from a 2nd Unit
   before this was fixed) is hidden from the productions: it becomes a production of its own again. Run on the saved lists at start */
function unitRepair() {
  let n = 0;
  for (const x of app.productions) {
    const m = x.mainOf ? findProd(x.mainOf) : null;
    if (m && m.unit2 !== x.id) { delete x.mainOf; x.unit = ""; touch(x); n++; }
  }
  return n;
}
/* the 2nd Unit's list: a copy of the main one, or empty */
function unit2StartDialog(p) {
  const n = totals(p).lines;
  showModal(`<div class="sheet"><h3 class="plain">Start the 2nd Unit list</h3><p class="hint">The main list has ${n} item${n === 1 ? "" : "s"}. The 2nd Unit's list is often close to it.</p>
    <div class="sheet-acts"><button class="btn primary" type="button" data-act="u2-copy" data-id="${esc(p.id)}">Copy the Main Unit list</button>
      <button class="btn" type="button" data-act="u2-empty" data-id="${esc(p.id)}">Start empty</button></div></div>`);
}
function startDuplicate(id) {
  const x = findProd(id); if (!x) return;
  // a production shown by its 2nd Unit's list (its Main list empty) is duplicated whole, both units: never the 2nd Unit alone,
  // whose copy would still say it belongs to the original production and so be hidden from the productions
  const m = x.mainOf ? findProd(x.mainOf) || x : x;
  app.sel = null; app.dupFrom = m.id; app.formFor = null; app.view = "form"; render(); window.scrollTo(0, 0);
  document.getElementById("f-name")?.select();
}
/* the standalone app's account line: who is signed in, or why to sign in (inside Claude there is nothing to show) */
/* the account, as one button in the corner of Settings: Sign out, or Sign in once signed out */
function accountHtml() {
  const a = window.AC_AUTH; if (!a) return "";
  const u = a.user();
  return u ? `<button class="btn sm" type="button" data-act="acct-out" title="${esc("Signed in as " + (u.name || u.email || "you"))}">Sign out</button>`
    : `<button class="btn sm" type="button" data-act="acct-in" title="Sign in with Google to keep your lists on every device">Sign in</button>`;
}

const findProd = id => id ? app.productions.find(p => p.id === id) || null : null;
/* a production with a 2nd Unit is two lists: the main one (p.unit2 points to the other) and the 2nd Unit's (q.mainOf points back) */
const mainOf = p => (p && p.mainOf && findProd(p.mainOf)) || p;
/* "Both" in the preview (Ofir, 24.11): the Main Unit and the 2nd Unit as one document, each unit from a new page. The choice stays */
/* All (Ofir, 24.11): one list, every camera's quantities added up. Cameras merge only within a unit (Ofir, 30.11): with Both and All,
   the Main Unit's cameras as one list, then the 2nd Unit's as another, from a new page */
const bothOn = p => { if (!p || !app.settings.pvBoth) return null; const m = (p.mainOf && findProd(p.mainOf)) || p, q = m && m.unit2 ? findProd(m.unit2) : null; return m && q ? [m, q] : null; };
const unitDoc = u => app.settings.pvAllCams && multicam(u) ? camMerged(u) : u;
const docPair = p => {
  if (!p) return null;
  const both = bothOn(p); if (both) return both.map(unitDoc);
  return app.settings.pvAllCams && multicam(p) ? [camMerged(p)] : null; };
const unit2Of = p => { const m = mainOf(p); return m && m.unit2 ? findProd(m.unit2) : null; };
const otherUnit = p => !p ? null : p.mainOf ? findProd(p.mainOf) : p.unit2 ? findProd(p.unit2) : null;
/* ---------- multicam (Ofir, 24.11): a list for each camera, A, B, C…, in one production. The camera being worked on keeps its
   lines in p.items (so everything else works on it as before); the others wait in p.cams[key].items ---------- */
const CAM_SM = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="14" height="11" rx="2"/><path d="M16 11l6-3v9l-6-3"/></svg>`;
const camKeys = p => (p && p.camKeys && p.camKeys.length ? p.camKeys : ["A"]);
const camActive = p => (p && p.cam) || "A";
const multicam = p => camKeys(p).length > 1;
const camItems = (p, k) => k === camActive(p) ? p.items : ((p.cams || {})[k] || {}).items || {};
const camView = (p, k) => ({ ...p, items: camItems(p, k), camKey: k });   // one camera's list, for its document
/* every camera's lines as one list: the same item once, its quantities (and its sub-items' quantities) added up */
function camMerged(p) {
  const out = {}, N = ["qty", "tx", "rx", "sets"];
  for (const k of camKeys(p)) for (const [id, l] of Object.entries(camItems(p, k))) {
    const m = out[id];
    if (!m) { out[id] = { ...l, children: (l.children || []).map(c => ({ ...c })) }; if (!(l.children || []).length) delete out[id].children; continue; }
    for (const f of N) if (typeof l[f] === "number") m[f] = (m[f] || 0) + l[f];
    if (l.note && l.note !== m.note) m.note = [m.note, l.note].filter(Boolean).join(" / ");
    for (const c of l.children || []) { m.children = m.children || []; const t = m.children.find(x => x.name === c.name);
      if (t) t.qty = (t.qty || 0) + (c.qty || 0); else m.children.push({ ...c }); }
  }
  return { ...p, items: out, camKey: "ALL" };
}
function camSwitch(p, k) {
  if (!p || k === camActive(p) || !camKeys(p).includes(k)) return;
  p.cams = p.cams || {}; p.cams[camActive(p)] = { items: p.items }; p.items = (p.cams[k] || {}).items || {}; delete p.cams[k]; p.cam = k; touch(p);
}
function camAdd(p) {
  const keys = camKeys(p), k = String.fromCharCode(65 + keys.length); if (keys.length >= 8) return null;
  p.camKeys = [...keys, k]; p.cams = p.cams || {}; p.cams[k] = { items: {} }; touch(p); return k;
}
function camRemove(p, k) {
  const keys = camKeys(p); if (keys.length < 2 || !keys.includes(k)) return;
  if (camActive(p) === k) camSwitch(p, keys.find(x => x !== k));
  const gone = (p.cams || {})[k]; delete p.cams[k];
  // the letters close up: B goes, C becomes B
  const rest = keys.filter(x => x !== k), map = {}; rest.forEach((x, i) => map[x] = String.fromCharCode(65 + i));
  const cams = {}; for (const [x, v] of Object.entries(p.cams || {})) cams[map[x]] = v; p.cams = cams; p.cam = map[camActive(p)]; p.camKeys = rest.map(x => map[x]);
  if (p.camKeys.length < 2) { delete p.camKeys; delete p.cams; delete p.cam; }
  touch(p); return gone;
}
/* the 1st AC on a production: the user's own details as one small card (like Settings); a tap opens the two fields to change them */
const AC_CARD = (n, ph) => `<span class="me-av" aria-hidden="true">${esc(((n || "").trim()[0] || "?").toUpperCase())}</span><span class="me-t"><b>${esc(n || "1st AC")}</b><small>${esc(["1st AC", ph].filter(Boolean).join(" · "))}</small></span>`;
function acCardHtml(ac, ph) {
  const open = !(ac || "").trim();
  return `<div class="field ac-field${open ? " open" : ""}"><span class="lbl" id="ac-lbl">1st AC</span>
    <button class="me-head ac-head" type="button" data-act="ac-toggle" aria-expanded="${open}" aria-controls="acEdit" aria-describedby="ac-lbl"${open ? " hidden" : ""}>${AC_CARD(ac, ph)}${CHEV}</button>
    <div class="row2 ac-edit" id="acEdit"${open ? "" : " hidden"}>
      <div class="field"><label for="f-ac">Name</label><input data-sug="ac" id="f-ac" name="ac" dir="auto" value="${esc(ac)}" enterkeyhint="next"></div>
      <div class="field"><label for="f-acphone">Phone</label><input data-sug="phone" id="f-acphone" name="acPhone" type="tel" inputmode="tel" value="${esc(ph)}"></div></div></div>`;
}
/* the notes: closed until wanted (a line with the first words when there are notes); open, the editor with its toolbar */
const CHEVS = `<svg class="chevs" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 6l5 5 5-5M7 13l5 5 5-5"/></svg>`;
/* ---------- Notes: its own page, from the home screen (Ofir: not in the production's details). Two tabs for a production: Checklist
   (lines to tick off later: a reminder now, the proof it's done once it is; the same list as the Prep Checklist's To-do) and Notepad
   (the production's notes, the free writing with its formatting, printed on the camera list). With no list: the user's own checklist
   and notepad. Everything saves as it's done or typed. ---------- */
const ntMains = () => pcLists().filter(x => !(x.mainOf && findProd(x.mainOf)));   // one row a production; its 2nd Unit shares its notes
function ntCur() {
  const k = app.settings.ntList; if (k === "none") return null;
  const kp = k && findProd(k); if (kp && !isArchived(kp)) return mainOf(kp);
  const c = app.pid && findProd(app.pid); if (c && !isArchived(c)) return mainOf(c);
  return ntMains()[0] || null;
}
function ntTodo() { const p = ntCur(); return { p, list: pcData(p).todo }; }
const ntTodoN = () => { const { list } = ntTodo(); return list.length ? `${list.filter(x => x.done).length}/${list.length}` : ""; };
/* a checklist (the Notes page's, the Prep Checklist's To-do: the same lines), drawn the same on both: a line to add, the lines
   still to do first, and one button under them: Reset unticks every line; with nothing ticked it's Delete list. Undo brings either back */
const CK_PH = "Add a line: order 20 cards";
function ckListHtml(list, pre, hint) {
  const order = [...list.filter(x => !x.done), ...list.filter(x => x.done)];
  return `<div class="pc-addrow"><input class="lc-in" id="${pre}-add" type="text" dir="auto" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="${CK_PH}" aria-label="New checklist line"><button class="btn primary lc-addbtn" type="button" data-act="${pre}-add" aria-label="Add the line">+</button></div>
    ${order.length ? `<ul class="pc-rows pc-todo">${order.map(t => `<li class="pc-row${t.done ? " ok" : ""}"><div class="pc-main" data-act="${pre}-do" data-id="${esc(t.id)}" role="checkbox" aria-checked="${!!t.done}" tabindex="0">${PC_CK}<span class="pc-n"><span dir="auto">${esc(t.t)}</span></span></div>
      <button class="pc-nb" type="button" data-act="${pre}-del" data-id="${esc(t.id)}" aria-label="Delete this line" title="Delete">×</button></li>`).join("")}</ul>
    <div class="nt-foot">${list.some(x => x.done) ? `<button class="btn nt-reset" type="button" data-act="${pre}-reset" aria-label="Reset: untick every line" title="Untick every line">${RESET_ICON}<span>Reset</span></button>`
      : `<button class="btn danger nt-reset" type="button" data-act="${pre}-clear" aria-label="Delete the list: every line" title="Delete every line">${TRASH_ICON}<span>Delete list</span></button>`}</div>` : `<p class="hint">${hint}</p>`}`;
}
const ntTodoHtml = () => ckListHtml(ntTodo().list, "nt", "Lines to tick off later: a reminder now, the proof it's done once it is. It's the same list as the Prep Checklist's To-do.");
function ntTodoPaint(focusAdd) {
  const pane = document.getElementById("ntTodo"); if (pane) pane.innerHTML = ntTodoHtml();
  const tn = document.querySelector('.nt-tabs [data-v="check"] .num'); if (tn) tn.textContent = ntTodoN();
  if (focusAdd) document.getElementById("nt-add")?.focus();
}
function ntTodoAdd() {
  const i = document.getElementById("nt-add"), t = i && i.value.trim(); if (!t) { if (i) i.focus(); return; }
  const { p, list } = ntTodo(); list.push({ id: uid("t"), t: t.slice(0, 200), done: false }); pcSave(p); buzz("tap");
  ntTodoPaint(true);
}
// the Notes page's notepad: the production's own notepad (both its units carry it; not printed), or the user's own with no list.
// The note printed on the list, under the production's details, is another thing: written in the production's form (p.notes)
const ntSrc = p => p ? { notesRich: p.padRich || [], notes: p.pad || "" } : { notesRich: app.settings.ntFree || [] };
// where the notepad on screen keeps its text: on the Notes page the production's notepad (or your own), on the Prep Checklist its own notes (the production's form: sent with the form)
function ntTarget() { return app.view === "prep" ? { kind: "prep", p: pcCur() } : app.view === "notes" ? { kind: "notes", p: ntCur() } : null; }
function ntKeep(ed = ntEd(), to = ntTarget()) {
  if (!ed || !to) return;
  const m = ntRead(ed), p = to.p;
  if (to.kind === "prep") { const d = pcData(p); if (JSON.stringify(d.padRich || []) === JSON.stringify(m) && d.pad === ntPlain(m)) return; d.padRich = m; d.pad = ntPlain(m); pcSave(p); }
  else if (p) { if (JSON.stringify(p.padRich || []) === JSON.stringify(m)) return; for (const x of [p, unit2Of(p)].filter(Boolean)) { x.padRich = clone(m); x.pad = ntPlain(m); touch(x); } }
  else { if (JSON.stringify(app.settings.ntFree || []) === JSON.stringify(m)) return; app.settings.ntFree = m; touchSettings(); }
  const sv = document.getElementById(to.kind === "prep" ? "pcSaved" : "ntSaved"); if (sv) { sv.hidden = false; replay(sv, "pop"); }
}
// what's typed is kept a moment later; anything that redraws the page (a tab, another list, another page) keeps it first
let ntPending = null;
function ntFlush() { clearTimeout(ntT); const f = ntPending; ntPending = null; if (f) f(); }
function viewNotes() {
  const p = ntCur(), n = ntTodoN(), m = ntModel(ntSrc(p));
  const tab = app.ntTab || (!n && ntPlain(m).trim() ? "pad" : "check");
  const opts = ntMains().map(x => `<option value="${esc(x.id)}"${p && x.id === p.id ? " selected" : ""}${listDir(x.name)}>${esc(x.name || "Untitled production")}</option>`).join("") + `<option value="none"${p ? "" : " selected"}>No list · your own notes</option>`;
  const tb = (v, t, c) => `<button type="button" role="tab" data-act="nt-tab" data-v="${v}" aria-selected="${tab === v}" aria-controls="${v === "check" ? "ntTodo" : "ntPad"}">${t}${c ? `<span class="num">${c}</span>` : `<span class="num"></span>`}</button>`;
  return `${pageHead("Notes")}
    <section class="pad pc-page nt-page">
      <div class="field lc-top"><select id="nt-list" aria-label="Which production"${listDir(p && p.name)}>${opts}</select></div>
      <div class="pc-tabs nt-tabs" role="tablist" aria-label="Notes">${tb("check", "Checklist", n)}${tb("pad", "Notepad")}</div>
      <div class="nt-pane nt-todo" id="ntTodo" role="tabpanel"${tab === "check" ? "" : " hidden"}>${ntTodoHtml()}</div>
      <div class="nt-pane nt-padpane" id="ntPad" role="tabpanel"${tab === "pad" ? "" : " hidden"}>${ntBarHtml()}
        <div class="nt-ed${m.length ? "" : " empty"}" id="f-notes" contenteditable="true" dir="auto" role="textbox" aria-multiline="true" aria-label="Notepad" spellcheck="true">${ntHtml(m, false)}</div>
        <span class="hint pc-saved"><b id="ntSaved" class="me-saved" hidden>✓ Saved</b></span></div>
    </section>`;
}
var ntT = 0;
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("input", e => { if (!e.target || e.target.id !== "f-notes") return; const ed = e.target, to = ntTarget(); if (!to) return;
    clearTimeout(ntT); ntPending = () => ntKeep(ed, to); ntT = setTimeout(ntFlush, 600); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") ntFlush(); });
}
/* the 2nd Unit's details fold away under its arrow (on: open; null: the 2nd Unit is off, no arrow); folded, the arrow's line
   says what's in them: the DP and the dates */
function u2SumText(u2, same) {
  if (!u2) return "";
  const when = same ? "Main Unit dates" : u2.shootStart ? shootWhenText(u2.shootStart, u2.shootEnd, u2.days || {}) : "";
  return [u2.dp, when].filter(Boolean).join(" · ");
}
function u2Fold(fold) {
  const body = document.getElementById("u2Body"), btn = document.querySelector('[data-act="u2-fold"]'), f = document.getElementById("prodForm");
  if (!body || !btn) return;
  btn.hidden = fold === null; body.hidden = fold !== false;
  btn.setAttribute("aria-expanded", String(fold === false)); btn.setAttribute("aria-label", (fold ? "Open" : "Fold") + " the 2nd Unit's details");
  let sum = "";
  if (fold && f) { const same = f.elements.u2_same?.checked, dates = document.getElementById("f-u2-dates")?.querySelector(".d-range:not(.muted)");
    sum = [f.elements.u2_dp?.value.trim(), same ? "Main Unit dates" : dates ? dates.textContent.trim() : ""].filter(Boolean).join(" · "); }
  document.getElementById("u2Sum").textContent = sum;
  if (fold !== null) { app.settings.u2Fold = !!fold; touchSettings(); }
}
function viewForm() {
  const editing = app.formFor ? mainOf(findProd(app.formFor)) : null;
  const src = !editing && app.dupFrom ? app.productions.find(p => p.id === app.dupFrom) : null;
  const me = app.settings.me || {};
  // a copy of a job whose shoot days have passed starts without its dates: kept, they'd send the copy straight to the Archive
  const stale = !!src && !!lastDayOf(src) && dayGap(lastDayOf(src), todayIso()) >= 1, NODATES = { prep: "", shootStart: "", shootEnd: "", days: {}, shootDays: "" };
  const p = editing || (src ? { ...src, name: (src.name || "Production") + " (copy)", ...(stale ? NODATES : {}) } : newProduction({ ac: me.name || "", acPhone: me.phone || "", ...(app.formHouse && houseById(app.formHouse) ? { houseId: app.formHouse } : {}) }));
  const hasItems = (editing || src) && totals(editing || src).lines > 0;
  const houses = HOUSES.map(h => `<button class="house-opt" type="button" data-act="pick-house" data-house="${h.id}" aria-pressed="${h.id === p.houseId}" style="--hc:var(--house-${esc(h.id)}, var(--accent))" ${hasItems && h.id !== p.houseId ? "disabled" : ""}><b>${esc(h.name)}</b><span><span class="num">${houseCount(h)}</span> items in catalog</span></button>`).join("");
  // an old list with a typed-in day count keeps it until its dates are picked again
  const days = p.shootDays && !Object.keys(p.days || {}).length ? null : p.days || {};
  const back = editing ? `data-act="open" data-id="${esc(app.pid && findProd(app.pid) ? app.pid : editing.id)}" data-keep="1"` : `data-act="home" data-id=""`;
  const u2raw = unit2Of(editing || src), u2 = u2raw && stale ? { ...u2raw, ...NODATES } : u2raw, u2same = u2 ? u2.sameDates !== false : true, u2days = u2 && u2.days || {};
  const u2fold = !!(u2 && app.settings.u2Fold);
  const docNote = ntModel(p);   // the note printed on the list, under the production's details (the Notes page's notepad is another thing)   // the 2nd Unit's details folded away (its fold arrow), as last left
  return `<section class="pad">
    <div class="prod-head"><div class="cam-bar in-app"><button class="iconbtn cb-back" type="button" ${back} aria-label="${editing ? "Back to list" : "Productions"}" title="${editing ? "Back to list" : "Productions"}">${BACK_ICON_L}</button><h2>${editing ? "Production details" : src ? "Duplicate production" : "New production"}</h2><span></span></div>
    ${src ? `<p class="hint" style="margin:0">A copy of ${esc(src.name || "the production")} with all ${totals(src).lines} items. Nothing is made until you tap Create.</p>` : ""}</div>
    <form class="form" id="prodForm" autocomplete="off">
      <div class="row2">
        <div class="field"><label for="f-name">Production</label><input data-sug="prod" id="f-name" name="name" required value="${esc(p.name)}"></div>
        <div class="field"><label for="f-company">Production company</label><input data-sug="company" id="f-company" name="company" value="${esc(p.company)}"></div>
      </div>
      <div class="field"><span class="lbl" id="house-lbl">Rental house</span><div class="house-pick" id="housePick" role="group" aria-labelledby="house-lbl" data-value="${esc(p.houseId || "")}">${houses}</div>
        <span class="err" id="houseErr" hidden>Pick the rental house this list is for.</span>
        ${hasItems ? `<span class="hint">The rental house is locked while the list has items, since each list uses that house's catalog.</span>` : ""}</div>
      ${!editing && !src && savedLists().length ? `<div class="field"><label for="f-start">Start from</label><select id="f-start" name="startList"><option value="">New list</option>${savedLists().map(L => `<option value="${esc(L.id)}">${esc(L.name)} · ${esc((houseById(L.houseId) || {}).name || "")}</option>`).join("")}</select></div>` : ""}
      <div class="field"><label for="f-dp">DP</label><input data-sug="dp" id="f-dp" name="dp" value="${esc(p.dp)}"></div>
      ${acCardHtml(p.ac, p.acPhone)}
      <div class="row-dates">
        <div class="field"><span class="lbl" id="prep-lbl">Prep day</span>
          <button class="date-btn" type="button" data-act="cal-open" data-mode="prep" id="f-prepbtn" aria-labelledby="prep-lbl f-prepbtn">${prepBtnHtml(p.prep)}</button>
          <input type="hidden" name="prep" id="f-prep" value="${esc(p.prep)}"></div>
        <div class="field"><span class="lbl" id="dates-lbl">Shoot days</span>
          <button class="date-btn" type="button" data-act="cal-open" data-mode="shoot" id="f-dates" aria-labelledby="dates-lbl f-dates">${datesBtnHtml(p.shootStart, p.shootEnd, days, p.shootDays)}</button>
          <input type="hidden" name="shootStart" id="f-start" value="${esc(p.shootStart)}"><input type="hidden" name="shootEnd" id="f-end" value="${esc(p.shootEnd)}">
          <input type="hidden" name="days" id="f-days" value="${esc(days ? JSON.stringify(days) : "")}"><input type="hidden" name="shootDays" id="f-ndays" value="${esc(days ? "" : p.shootDays)}">
          ${stale ? `<span class="hint">The dates of <b dir="auto">${esc(src.name || "the list you copied")}</b> have passed, so the copy starts without them.</span>` : ""}</div>
      </div>
      <div class="u2">
        <div class="u2-head"><label class="check u2-on"><input type="checkbox" name="u2on" id="f-u2on" ${u2 ? "checked" : ""}><b>Add 2nd Unit</b></label>
          <button type="button" class="iconbtn u2-fold" data-act="u2-fold" aria-controls="u2Body" aria-expanded="${!u2fold}" aria-label="${u2fold ? "Open" : "Fold"} the 2nd Unit's details" ${u2 ? "" : "hidden"}><span class="u2-sum" id="u2Sum">${u2fold ? esc(u2SumText(u2, u2same)) : ""}</span>${CHEV}</button></div>
        <div class="u2-body" id="u2Body" ${u2 && !u2fold ? "" : "hidden"}>
          <span class="hint">A second list for this production, with its own camera crew. You can start it as a copy of the main list.</span>
          <div class="row3">
            <div class="field"><label for="f-u2dp">2nd Unit DP</label><input data-sug="dp" id="f-u2dp" name="u2_dp" value="${esc(u2 ? u2.dp : "")}"></div>
            <div class="field"><label for="f-u2ac">2nd Unit 1st AC</label><input data-sug="ac" id="f-u2ac" name="u2_ac" value="${esc(u2 ? u2.ac : "")}"></div>
            <div class="field"><label for="f-u2acphone">1st AC phone</label><input data-sug="phone" id="f-u2acphone" name="u2_acPhone" type="tel" inputmode="tel" value="${esc(u2 ? u2.acPhone : "")}"></div>
          </div>
          <label class="check"><input type="checkbox" name="u2_same" id="f-u2same" ${u2same ? "checked" : ""}>Same dates as the Main Unit</label>
          <div class="row-dates" id="u2Dates" ${u2same ? "hidden" : ""}>
            <div class="field"><span class="lbl" id="u2prep-lbl">2nd Unit prep day</span>
              <button class="date-btn" type="button" data-act="cal-open" data-mode="prep" data-target="u2" id="f-u2-prepbtn" aria-labelledby="u2prep-lbl f-u2-prepbtn">${prepBtnHtml(u2 && !u2same ? u2.prep : "")}</button>
              <input type="hidden" name="u2_prep" value="${esc(u2 && !u2same ? u2.prep : "")}"></div>
            <div class="field"><span class="lbl" id="u2dates-lbl">2nd Unit shoot days</span>
              <button class="date-btn" type="button" data-act="cal-open" data-mode="shoot" data-target="u2" id="f-u2-dates" aria-labelledby="u2dates-lbl f-u2-dates">${datesBtnHtml(u2 && !u2same ? u2.shootStart : "", u2 && !u2same ? u2.shootEnd : "", u2days)}</button>
              <input type="hidden" name="u2_shootStart" value="${esc(u2 && !u2same ? u2.shootStart : "")}"><input type="hidden" name="u2_shootEnd" value="${esc(u2 && !u2same ? u2.shootEnd : "")}">
              <input type="hidden" name="u2_days" value="${esc(JSON.stringify(u2 && !u2same ? u2days : {}))}"></div>
          </div>
          <span class="err" id="u2Err" hidden></span>
        </div>
      </div>
      <div class="field nt-form"><span class="lbl" id="docnote-lbl">Note on the list</span>
        ${ntBarHtml()}
        <div class="nt-ed${docNote.length ? "" : " empty"}" id="f-notes" contenteditable="true" dir="auto" role="textbox" aria-multiline="true" aria-labelledby="docnote-lbl" spellcheck="true">${ntHtml(docNote, false)}</div>
        <span class="hint">Printed on the camera list, under the production's details.</span>
        <input type="hidden" name="notes" value="${esc(ntPlain(docNote))}"><input type="hidden" name="notesRich" value="${esc(JSON.stringify(docNote))}"></div>
      <div class="form-actions">
        <div class="grow"><button class="btn primary" type="submit">${editing ? "Save details" : "Create production"}</button>
        <button class="btn" type="button" ${back}>Cancel</button></div>
        ${editing ? `<button class="btn danger" type="button" data-act="delete" id="delBtn">Delete production${u2 ? " (both units)" : ""}</button>` : ""}
      </div>
    </form>
  </section>`;
}

/* the shoot dates button on the form: the range and how many shoot days it makes */
function datesBtnHtml(a, b, days, typed) {
  if (!a) return `<span class="d-range muted">Pick the shoot days</span><span class="d-n">${CAL_ICON}</span>`;
  const range = shootWhenText(a, b, days), n = days ? countShootDays(a, b, days) : Number(typed) || countShootDays(a, b, {});
  return `<span class="d-range">${range.split(", ").map(x => `<span class="nw">${esc(x)}</span>`).join(", ")}</span><span class="d-n"><b class="num">${n}</b> shoot day${n === 1 ? "" : "s"}</span>`;
}
const CAL_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`;
function prepBtnHtml(d) {
  return d ? `<span class="d-range">${esc(fmtShort(d))}</span><span class="d-n">${WEEKDAYS[weekday(d)] || ""}</span>` : `<span class="d-range muted">Pick the prep day</span><span class="d-n">${CAL_ICON}</span>`;
}
/* the calendar, for the prep day (one day) and the shoot days (a range). Shoot: tap the first day, then the last.
   Fridays and Saturdays start off; tap a day in the range to switch it on or off. Switching every day off clears the range. */
const cal = { mode: "shoot", start: "", end: "", days: {}, prep: "", y: 0, m: 0, stage: "start", pick: false };   // pick: shoot days one by one, not a range
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/* the form's date fields: the production's own, or (target "u2") the 2nd Unit's */
const calField = (f, name) => f.elements[(cal.target ? cal.target + "_" : "") + name];
const calBtnId = kind => "f-" + (cal.target ? cal.target + "-" : "") + kind;
function calOpen(mode, target) {
  if (mode === "day") {  // Multicam with no list: one day, its own (the same calendar, no production behind it)
    Object.assign(cal, { mode: "prep", one: true, target: "", start: "", end: "", days: {}, ref: null, prep: camMeta().date || "" });
    const now = new Date(), base = parseDate(cal.prep) || { y: now.getFullYear(), m: now.getMonth() + 1 };
    cal.y = base.y; cal.m = base.m; cal.stage = "start";
    showModal(`<div class="cal" id="cal">${calHtml()}</div>`); document.querySelector("#modal .modal-card")?.classList.add("cal-card");
    (document.querySelector("#cal .cal-day.pick") || document.querySelector("#cal .cal-day.today") || document.querySelector("#cal .cal-day"))?.focus({ preventScroll: true });
    return;
  }
  cal.one = false;
  const f = document.getElementById("prodForm"); if (!f) return;
  cal.mode = mode === "prep" ? "prep" : "shoot"; cal.target = target || "";
  cal.start = calField(f, "shootStart").value; cal.end = calField(f, "shootEnd").value || cal.start; cal.prep = calField(f, "prep").value;
  try { cal.days = JSON.parse(calField(f, "days").value || "{}") || {}; } catch (e) { cal.days = {}; }
  // for the 2nd Unit, the Main Unit's prep and shoot days (as they are in the form now) show alongside
  cal.ref = null;
  if (cal.target === "u2") {
    let rd = {}; try { rd = JSON.parse(f.elements.days.value || "{}") || {}; } catch (e) {}
    const ra = f.elements.shootStart.value, rb = f.elements.shootEnd.value || ra;
    cal.ref = { on: new Set(rangeDates(ra, rb).filter(d => dayOn(rd, d))), prep: f.elements.prep.value, start: ra };
    if (!cal.ref.on.size && !cal.ref.prep) cal.ref = null;
  }
  const now = new Date(), base = parseDate(cal.mode === "prep" ? cal.prep || cal.start : cal.start || cal.prep) || parseDate(cal.ref && (cal.ref.start || cal.ref.prep)) || { y: now.getFullYear(), m: now.getMonth() + 1 };
  cal.y = base.y; cal.m = base.m; cal.stage = cal.start ? "done" : "start";
  // days picked one by one open that way; otherwise the way last used
  cal.pick = cal.mode === "shoot" && (cal.start ? shootSplit(cal.start, cal.end, cal.days) : !!app.settings.calPick);
  showModal(`<div class="cal" id="cal">${calHtml()}</div>`);
  document.querySelector("#modal .modal-card")?.classList.add("cal-card");
  const pick = cal.mode === "prep" ? "#cal .cal-day.pick" : "#cal .cal-day.start";
  (document.querySelector(pick) || document.querySelector("#cal .cal-day.today") || document.querySelector("#cal .cal-day"))?.focus({ preventScroll: true });
}
function calHtml() {
  const prep = cal.mode === "prep";
  const first = new Date(Date.UTC(cal.y, cal.m - 1, 1)), lead = first.getUTCDay(), n = new Date(Date.UTC(cal.y, cal.m, 0)).getUTCDate();
  const now = new Date(), today = isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const end = cal.stage === "done" ? cal.end || cal.start : "";
  let cells = "";
  for (let i = 0; i < lead; i++) cells += `<span class="cal-pad"></span>`;
  for (let d = 1; d <= n; d++) {
    const s = isoDate(cal.y, cal.m, d), inR = !!(cal.start && (s === cal.start || (end && s >= cal.start && s <= end)));
    const on = inR && dayOn(cal.days, s), wk = isWeekend(s);
    // picking the prep day, the shoot days show faintly for reference
    const cls = prep
      ? ["cal-day", wk ? "wknd" : "", on ? "ctx" : "", s === cal.prep ? "start end pick on" : "", s === today ? "today" : ""]
      : cal.pick ? ["cal-day", wk ? "wknd" : "", on ? "on pk" : "", s === today ? "today" : "", s === cal.prep ? "prepday" : ""]
      : ["cal-day", wk ? "wknd" : "", inR ? "in" : "", inR && !on ? "off" : "", on ? "on" : "", s === cal.start ? "start" : "", end && s === end ? "end" : "", s === today ? "today" : "", s === cal.prep ? "prepday" : ""];
    const ref = cal.ref && cal.ref.on.has(s), refPrep = cal.ref && cal.ref.prep === s;
    if (ref) cls.push("ref"); if (refPrep) cls.push("refprep");
    const past = s < today; if (past) cls.push("past");   // gone by: greyed, can't be picked
    const lbl = `${d} ${MONTHS[cal.m - 1]}${prep ? s === cal.prep ? (cal.one ? ", picked" : ", prep day") : on ? ", shoot day" : "" : cal.pick ? on ? ", shoot day" : "" : inR ? on ? ", shoot day" : ", day off" : ""}${ref ? ", Main Unit shoot day" : refPrep ? ", Main Unit prep day" : ""}`;
    cells += `<button class="${cls.filter(Boolean).join(" ")}" type="button" data-act="cal-day" data-d="${s}"${past ? " disabled" : ""} aria-pressed="${prep ? s === cal.prep : on}" aria-label="${lbl}${past ? ", past" : ""}">${d}</button>`;
  }
  let sum, tip, any;
  if (prep) {
    any = !!cal.prep; sum = cal.prep ? `${cal.one ? "" : "Prep "}<b>${esc(fmtShort(cal.prep))}</b> · ${WEEKDAYS[weekday(cal.prep)]}` : cal.one ? "No date yet" : "No prep day yet";
    tip = cal.one ? "Tap the day." : cal.start ? "Tap the prep day. The shoot days show faintly." : "Tap the prep day.";
  } else {
    const count = cal.start ? countShootDays(cal.start, end || cal.start, cal.days) : 0, r = shootTrim(cal.start, end || cal.start, cal.days);
    const range = r.a ? cal.pick ? fmtRuns(shootOn(r.a, r.b, cal.days)) : r.b !== r.a ? `${fmtShort(r.a)} – ${fmtShort(r.b)}` : fmtShort(r.a) : "";
    any = !!cal.start; sum = range ? `<b>${esc(range)}</b> · <b class="num">${count}</b> shoot day${count === 1 ? "" : "s"}` : "No dates yet";
    tip = cal.pick ? "Tap each shoot day. Tap it again to take it off." : cal.stage === "start" ? "Tap the first shoot day." : cal.stage === "end" ? "Now tap the last shoot day." : "Tap a day in the range to switch it on or off. Fridays and Saturdays start off.";
  }
  const modes = prep || cal.one ? "" : `<div class="seg sm cal-mode" role="group" aria-label="How to pick the shoot days"><button type="button" data-act="cal-mode" data-v="range" aria-pressed="${!cal.pick}">From – to</button><button type="button" data-act="cal-mode" data-v="days" aria-pressed="${cal.pick}">Day by day</button></div>`;
  return `<div class="cal-head"><button class="iconbtn" type="button" data-act="cal-prev" aria-label="Previous month"${cal.y * 12 + cal.m <= now.getFullYear() * 12 + now.getMonth() + 1 ? " disabled" : ""}>‹</button><b>${cal.one ? "" : prep ? "Prep day · " : "Shoot days · "}${MONTHS[cal.m - 1]} ${cal.y}</b><button class="iconbtn" type="button" data-act="cal-next" aria-label="Next month">›</button></div>
    ${modes}
    <div class="cal-grid${prep ? " prep" : ""}${cal.pick && !prep ? " pickm" : ""}" role="group" aria-label="${prep ? "Prep day" : "Shoot days"}">${WEEKDAYS.map((w, i) => `<span class="cal-wd${i >= 5 ? " wknd" : ""}">${w}</span>`).join("")}${cells}</div>
    <p class="cal-sum" aria-live="polite">${sum}</p>
    ${cal.ref ? `<p class="cal-legend"><span class="lg lg-ref" aria-hidden="true"></span>Main Unit shoot days${cal.ref.prep ? ` · <span class="lg-p" aria-hidden="true">P</span> Main Unit prep` : ""}</p>` : ""}
    <p class="hint cal-tip">${tip}</p>
    <div class="modal-actions">${any ? `<button class="btn ghost" type="button" data-act="cal-clear">Clear</button>` : ""}<span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="cal-done">Done</button></div>`;
}
/* the range as it really is: from the first day that's on to the last */
function shootTrim(a, b, days) {
  const on = rangeDates(a, b).filter(d => dayOn(days, d));
  return { a: on[0] || "", b: on[on.length - 1] || "" };
}
function calRefresh(focusD) {
  const el = document.getElementById("cal"); if (!el) return;
  el.innerHTML = calHtml();
  if (focusD) el.querySelector(`[data-d="${focusD}"]`)?.focus();
}
function calClear() {
  if (cal.mode === "prep") cal.prep = "";
  else { cal.start = ""; cal.end = ""; cal.days = {}; cal.stage = "start"; }
}
function calPick(s) {
  { const n = new Date(); if (s < isoDate(n.getFullYear(), n.getMonth() + 1, n.getDate())) return; }   // a day gone by can't be picked
  if (cal.mode === "prep") { cal.prep = cal.prep === s ? "" : s; calRefresh(s); return; }
  if (cal.pick) {   // day by day: the day on or off; the range runs from the first day picked to the last, every other day in it off
    const on = new Set(cal.start ? shootOn(cal.start, cal.stage === "done" ? cal.end || cal.start : cal.start, cal.days) : []);
    if (on.has(s)) on.delete(s); else on.add(s);
    const ds = [...on].sort();
    if (!ds.length) calClear();
    else { cal.start = ds[0]; cal.end = ds[ds.length - 1]; cal.stage = "done"; cal.days = {};
      for (const d of rangeDates(cal.start, cal.end)) { const want = on.has(d); if (want === isWeekend(d)) cal.days[d] = want ? 1 : 0; } }
    calRefresh(s); return;
  }
  if (cal.stage === "start" || (cal.stage === "done" && (s < cal.start || s > (cal.end || cal.start)))) { cal.start = s; cal.end = ""; cal.days = {}; cal.stage = "end"; }
  else if (cal.stage === "end") { if (s < cal.start) cal.start = s; else { cal.end = s; cal.stage = "done"; } }
  else {  // switch a day in the range on or off; every day off is the same as Clear
    const now = dayOn(cal.days, s);
    if (!now === !isWeekend(s)) delete cal.days[s]; else cal.days[s] = now ? 0 : 1;
    if (!countShootDays(cal.start, cal.end || cal.start, cal.days)) calClear();
  }
  calRefresh(s);
}
function calDone() {
  if (cal.one) { camMeta().date = cal.prep || ""; touchSettings(); closeModal(); rerenderKeepScroll(); return; }
  const f = document.getElementById("prodForm");
  if (f && cal.mode === "prep") {
    calField(f, "prep").value = cal.prep;
    document.getElementById(calBtnId("prepbtn")).innerHTML = prepBtnHtml(cal.prep);
  } else if (f) {
    // keep only the real shoot days: the range starts and ends on days that are on
    const r = cal.start ? shootTrim(cal.start, cal.end || cal.start, cal.days) : { a: "", b: "" };
    const days = {}; for (const d of rangeDates(r.a, r.b)) if (cal.days[d] !== undefined) days[d] = cal.days[d];
    calField(f, "shootStart").value = r.a; calField(f, "shootEnd").value = r.b; calField(f, "days").value = JSON.stringify(days);
    if (calField(f, "shootDays")) calField(f, "shootDays").value = "";
    document.getElementById(calBtnId("dates")).innerHTML = datesBtnHtml(r.a, r.b, days);
  }
  const back = cal.mode === "prep" ? calBtnId("prepbtn") : calBtnId("dates");
  closeModal(); document.getElementById(back)?.focus();
}

function ruleParts(r) {
  if (r.kind === "item") { const any = isAnyCam(r.when), a = ITEM.get(r.when), b = ITEM.get(r.add), gone = "(no longer in the catalog)"; return { when: (any ? "Any camera" : a ? a.it.name : gone) + ((r.also || []).length ? ` + ${r.also.length} more` : ""), also: (r.also || []).map(itName), add: r.text || (b ? b.it.name : gone), house: any ? (houseById(r.when.split(":")[0]) || {}).name || "" : a ? a.h.name : "" }; }
  return { when: r.label, add: r.kind === "media" ? "memory cards to match the camera, and a card reader" : r.battery.label, house: "" };
}
/* packages and "doesn't work together": their own page, reached from the bottom of Productions */
function rulesGroups(only) {
  const pkRow = r => { const x = ruleParts(r); return `<div class="pk-row"><span class="pk-nm">${esc(x.add)}${r.sub ? `<small class="pk-tag">subitem</small>` : ""}</span>
      <span class="stepper sm"><button type="button" data-act="rdec" data-rid="${esc(r.id)}" aria-label="Fewer">−</button><input type="number" min="1" max="99" inputmode="numeric" data-rqty="${esc(r.id)}" value="${r.qty}" aria-label="How many with each one"><button type="button" data-act="rinc" data-rid="${esc(r.id)}" aria-label="More">+</button></span>
      <button class="x" type="button" data-act="rdel" data-rid="${esc(r.id)}" aria-label="Take ${esc(x.add)} out of the package">×</button></div>`; };
  const byWhen = new Map();
  for (const r of app.settings.rules) { const k = r.kind === "item" ? r.when : "rule:" + r.id; if (!byWhen.has(k)) byWhen.set(k, []); byWhen.get(k).push(r); }
  const rules = [...byWhen].map(([k, rs]) => { const x = ruleParts(rs[0]), item = rs[0].kind === "item";
    return `<div class="package${isAnyCam(k) ? " any" : ""}"><div class="pk-head"><div class="pk-t"><b>${esc(x.when)}</b>${x.also && x.also.length ? `<small class="pk-also">${esc([ruleParts({ ...rs[0], also: [] }).when, ...x.also].join(", "))}</small>` : ""}<small>${x.house && HOUSES.length > 1 ? `${esc(x.house)} · ` : ""}${isAnyCam(k) ? "with each camera on the list" : "with each one"}</small></div>${item && (ITEM.has(k) || isAnyCam(k)) ? `<button class="iconbtn pk-edit" type="button" data-act="pkg-edit" data-id="${esc(k)}" aria-label="Edit this package" title="Edit">${PEN_ICON}</button>` : ""}</div>
      ${rs.map(pkRow).join("")}
      ${item && (ITEM.has(k) || isAnyCam(k)) ? `<button class="btn ghost sm pk-plus" type="button" data-act="${isAnyCam(k) ? "pkg-edit" : "pkg-add"}" data-id="${esc(k)}">+ Add an item</button>` : ""}</div>`; }).join("");
  const clashRows = (app.settings.clashes || []).map(r => `<div class="rule clash"><button class="txt" type="button" data-act="clash-edit" data-rid="${esc(r.id)}" aria-label="Edit this rule">
      <span class="c-a">${esc(r.a.map(itName).join(", "))}${HOUSES.length > 1 && houseById(r.house) ? ` <small>· ${esc(houseById(r.house).name)}</small>` : ""}</span>
      <span class="c-b">doesn't work with <b>${esc(r.b.map(itName).join(", "))}</b></span>
      ${r.swap ? `<span class="c-sw">Use instead: <b>${esc(itName(r.swap))}</b></span>` : ""}${r.why ? `<small>${esc(r.why)}</small>` : ""}</button>
      <span class="c-tools"><button class="iconbtn" type="button" data-act="clash-edit" data-rid="${esc(r.id)}" aria-label="Edit this rule" title="Edit">${PEN_ICON}</button><button class="x" type="button" data-act="clash-del" data-rid="${esc(r.id)}" aria-label="Delete this rule">×</button></span></div>`).join("");
  const pkg = `<div class="set-group"><h3 id="rs-pkg">Packages</h3>
      <div class="packages">${rules || `<p class="hint">No packages yet.</p>`}</div>
      <div><button class="btn" type="button" data-act="rule-new">+ Create a Package</button></div></div>`;
  const clash = `<div class="set-group"><h3 id="rs-clash">Doesn't work together</h3>
      <p class="hint" style="margin:0">Items that don't work together, and what to take instead. When both are on a list you're told why, and can swap in one tap.</p>
      <div class="rules">${clashRows || `<p class="hint">No rules yet.</p>`}</div>
      <div><button class="btn" type="button" data-act="clash-new">+ New rule</button></div></div>`;
  return only === "clash" ? clash : only === "pkg" ? pkg : pkg + clash;
}
const rulesCounts = () => { const w = new Set(app.settings.rules.map(r => r.kind === "item" ? r.when : "rule:" + r.id)); return [w.size, (app.settings.clashes || []).length]; };
function viewRules() {
  const clash = app.rulesTo === "clash";
  return `${pageHead("Packages &amp; rules", `<span>${clash ? "What doesn't work together, and what to swap in" : "What comes with an item"}</span>`)}
    <section class="pad"><div class="seg sm house-seg rules-seg" role="group" aria-label="Packages or rules">${[["pkg", "Packages"], ["clash", "Doesn't work with"]].map(([v, t]) => `<button type="button" data-act="rules-open" data-to="${v}" aria-pressed="${(clash ? "clash" : "pkg") === v}">${t}</button>`).join("")}</div>
    <div class="settings rules-page">${rulesGroups(clash ? "clash" : "pkg")}</div></section>`;
}
const rulesHomeHtml = () => { const [np, nc] = rulesCounts();
  return `<div class="home-head browse-head"><h3 class="home-sec">Packages &amp; rules</h3></div>
    <div class="browse-list">
      <button class="browse-card rule-card" type="button" data-act="rules-open" data-to="pkg"><span class="rc-i" aria-hidden="true">${PKG_ICON}</span><span class="rc-t"><b>Create a Package</b><small>What comes with a camera</small></span><span class="bc-n"><b class="num">${np}</b> saved</span><span class="bc-go" aria-hidden="true">›</span></button>
      <button class="browse-card rule-card" type="button" data-act="rules-open" data-to="clash"><span class="rc-i" aria-hidden="true">${CLASH_ICON}</span><span class="rc-t"><b>Doesn't work with</b><small>And what to swap in</small></span><span class="bc-n"><b class="num">${nc}</b> rules</span><span class="bc-go" aria-hidden="true">›</span></button>
    </div>`; };
const PKG_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>`;
const CLASH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>`;
function viewSettings() {
  const me = app.settings.me || {}, acct = accountHtml();
  const meOpen = app.open.has("me") || !(me.name || "").trim();  // filled in once: folded away after that
  const themeSeg = `<div class="seg" role="radiogroup" aria-label="Light or dark">${[["light", "Light"], ["dark", "Dark"], ["auto", "Auto"]].map(([v, t]) => `<label><input type="radio" name="theme" value="${v}" ${theme.pref === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>`;
  return `<section class="pad">
    <div class="prod-head"><div class="cam-bar in-app"><button class="iconbtn cb-back" type="button" data-act="back" aria-label="Back" title="Back">${BACK_ICON_L}</button><h2 data-act="ids-show">Settings</h2><span></span></div>${acct ? `<div class="set-title"><span></span>${acct}</div>` : ""}</div>
    <div class="set-group me-group${meOpen ? " open" : ""}"><button class="me-head" type="button" data-act="me-toggle" aria-expanded="${meOpen}" aria-controls="meForm">
        <span class="me-av" aria-hidden="true">${esc(((me.name || "").trim()[0] || "?").toUpperCase())}</span>
        <span class="me-t"><b>${esc(me.name || "Your details")}</b><small>${me.name ? esc(["1st AC", me.phone].filter(Boolean).join(" · ")) : "Your name and phone, for every new production"}</small></span>${CHEV}</button>
      <form class="form tight" id="meForm" autocomplete="off"${meOpen ? "" : " hidden"}><div class="row2">
        <div class="field"><label for="me-name">Your name (1st AC)</label><input data-sug="ac" id="me-name" name="name" maxlength="80" value="${esc(me.name || "")}"></div>
        <div class="field"><label for="me-phone">Your phone</label><input id="me-phone" name="phone" type="tel" inputmode="tel" maxlength="30" value="${esc(me.phone || "")}"></div></div>
        <span class="hint">Filled in on every new production. You can still change them on each one. <b id="meSaved" class="me-saved" hidden>✓ Saved</b></span></form></div>
    ${lookPickerHtml()}
    ${app.settings.noCardAsk ? `<div class="set-group"><h3>Cards after a camera</h3><div class="cat-tools"><span class="hint">Off: adding a camera doesn't suggest its cards.</span><button class="btn sm" type="button" data-act="card-ask">Turn on</button></div></div>` : ""}
    ${(() => { const rows = HOUSES.map(h => { const n = hiddenItems(h).length; return n ? `<div class="cat-tools"><b>${esc(h.name)}</b><button class="btn sm" type="button" data-act="removed-list" data-house="${h.id}">Removed items (${n})</button></div>` : ""; }).join("");
      const maker = !window.AC_STATS || app.isAdmin;   // the catalog file is the maker's tool; a user keeps only their removed items
      return maker ? `${sharedHtml()}<div class="set-group"><h3>Catalog</h3>${rows}<div class="cat-io"><button class="btn" type="button" data-act="cat-export">${SAVE_ICON}<span>Save my catalog as a file</span></button>
        <label class="btn"><input type="file" accept=".json,application/json" data-catimport="1" hidden>${LOAD_ICON}<span>Load a catalog file</span></label></div>
      <span class="hint">A catalog file holds its order, names, colors and the items added. Loading one replaces your catalog; your lists stay as they are. Edit the catalog with the pencil in Add Gear.</span></div>`
        : rows ? `<div class="set-group"><h3>Catalog</h3>${rows}</div>` : ""; })()}
    <div class="set-group"><h3>My lists</h3>
      <div class="cat-io"><button class="btn" type="button" data-act="lists-export">${SAVE_ICON}<span>Save all my lists as a file</span></button>
        <label class="btn"><input type="file" accept=".json,application/json" data-listsimport="1" hidden>${LOAD_ICON}<span>Load lists from a file</span></label></div>
      <span class="hint">A backup of every production and its gear. Loading one adds its lists to yours; a list you already have is replaced only by a newer copy.</span></div>
    <div class="set-group"><h3>Documents</h3>
      <label class="check"><input type="checkbox" name="exportSku" ${skuOn() ? "checked" : ""}> Show SKU (<bdi lang="he">מק"ט</bdi>) next to each item</label>
      <span class="hint">For Utopia lists only: their SKUs show in the Word, PDF and text you send.</span></div>
    ${window.AC_STATS && (app.isAdmin || app.showIds) ? `<div class="set-group"><h3>About your use</h3>
      <p class="hint" style="margin:0">The app tells its maker how much it is used: your name, how many lists you made, exported and shared, and your time in the app. Never what is in your lists.</p>
      ${app.isAdmin ? `<div><button class="btn primary" type="button" data-act="admin-open">Control room</button></div>` : ""}
      ${app.isAdmin || app.showIds ? `<div class="acct-id"><span class="hint">Account ID</span><code>${esc(window.AC_STATS.uid)}</code><button class="btn sm" type="button" data-act="copy-uid">Copy</button></div>` : ""}
      ${!app.isAdmin && app.showIds ? `<div class="acct-id"><button class="btn sm" type="button" data-act="admin-check">Check Control room access</button></div>${app.adminSay ? `<p class="hint${app.adminWhy === "ok" ? "" : " warn"}" style="margin:0">${esc(app.adminSay)}</p>` : ""}` : ""}</div>` : ""}
    ${app.isAdmin ? `<div class="set-group" id="mailForms"><h3>Forms from mail</h3>
      <p class="hint" style="margin:0">Utopia's rental forms that reach your Gmail come into the app by themselves, each into its production. A small script in your own Google account does it. To set it up, once, on a computer:</p>
      <ol class="mf-steps">
        <li><a class="btn sm" href="https://script.new" target="_blank" rel="noopener">Open a new Apps Script</a> and name it AC Cam List.</li>
        <li>Delete what's there and paste the code. <button class="btn sm" type="button" data-act="mail-copy" data-v="gs">Copy the code</button></li>
        <li>In Project Settings (⚙), tick "Show appsscript.json". Back in the editor, open appsscript.json, delete what's there and paste the settings. <button class="btn sm" type="button" data-act="mail-copy" data-v="json">Copy the settings</button></li>
        <li>Pick <b>setup</b> at the top and press ▶ Run. Allow it: Advanced → Go to AC Cam List.</li>
      </ol>
      <p class="hint" style="margin:0">${app.settings.mailAt ? `Last form by mail: ${esc(new Date(app.settings.mailAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}.` : "No form has come by mail yet."}</p></div>` : ""}
    ${isAndroid() || helperOn() ? `<div class="set-group" id="sendAppGroup"><h3>Word files on Android</h3>
      <p class="hint" style="margin:0">Android won't attach a Word file from the app by itself. A small helper app does it: tap Send, and the share menu opens with the Word file attached, for WhatsApp, Gmail or any other app.</p>
      ${app.helperMissing ? `<p class="hint warn">The helper app isn't on this phone yet. Get it below, then switch it on.</p>` : ""}
      <div><a class="btn" href="${HELPER_APK}" rel="noopener">${SAVE_ICON}<span>Get the helper app</span></a></div>
      <label class="check"><input type="checkbox" name="helperOn" ${helperOn() ? "checked" : ""}> The helper app is installed on this phone</label>
      <span class="hint">Once downloaded, open the file to install it. Android asks once to allow installs from your browser.</span></div>` : ""}
  </section>`;
}

/* a new default: an item, chosen by category and subcategory, and what comes with it */
const dd = { house: "", when: {}, add: {} };
function pickerHtml(key) {
  const h = houseById(dd.house), v = dd[key] || {};
  const c = h.categories.find(x => x.id === v.c), sub = c ? [c.direct, ...c.subcategories].find(x => x.key === v.s) : null;
  const cats = h.categories.filter(x => catCount(x)).map(x => `<option value="${esc(x.id)}" ${x.id === v.c ? "selected" : ""}>${esc(x.name)}</option>`).join("");
  const anyOk = key === "when" && c && c === camCatOf(h), any = anyOk && v.s === "*camera";
  const subs = (anyOk ? `<option value="*camera" ${any ? "selected" : ""}>Any camera</option>` : "") + (c ? [c.direct, ...c.subcategories].filter(x => x.items.length).map(x => `<option value="${esc(x.key)}" ${x.key === v.s ? "selected" : ""}>${esc(x.direct ? "(straight in " + c.name + ")" : x.name)}</option>`).join("") : "");
  let items = "";
  if (any) return pickerShell(key, h, cats, subs, c, `<option value="${esc(anyCamOf(h.id))}" selected>Every camera on the list</option>`, true);
  const chosen = pkMulti(key) ? new Set(pkChosen(key)) : null;   // ticks
  if (sub) for (const [g, its] of groupItems(sub.items, sub)) items += `${g ? `<optgroup label="${esc(headLabel(h, sub.key + "/" + g, g))}">` : ""}${its.map(it => `<option value="${esc(it.id)}" ${(chosen ? chosen.has(it.id) : it.id === v.id) ? "selected" : ""}>${esc(it.name)}</option>`).join("")}${g ? "</optgroup>" : ""}`;
  return pickerShell(key, h, cats, subs, c, items, !sub, !!chosen);
}
function pickerShell(key, h, cats, subs, c, items, itemOff, multi) {
  return `<div class="pk-find"><label class="search pk-search" for="pk-${key}-q"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
      <input data-sug="search" id="pk-${key}-q" type="search" data-pkfind="${key}" placeholder="Search ${esc(h.name)}" autocomplete="off" aria-label="Search the catalog"><button class="pk-qdone" type="button" data-act="pk-qdone" data-k="${key}" aria-label="Done: close the matches" title="Done" hidden><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button></label><div class="pk-hits" id="pk-${key}-hits" hidden></div></div>
    <div class="row2"><div class="field"><label for="pk-${key}-c">Category</label><select id="pk-${key}-c" data-pkc="${key}"><option value="">Choose…</option>${cats}</select></div>
      <div class="field"><label for="pk-${key}-s">Subcategory</label><select id="pk-${key}-s" data-pks="${key}" ${c ? "" : "disabled"}><option value="">Choose…</option>${subs}</select></div></div>
    <div class="field"><label for="pk-${key}-i">Item</label><select id="pk-${key}-i" data-pki="${key}" ${multi && !itemOff ? "multiple" : ""} ${itemOff && !/selected>Every camera/.test(items) ? "disabled" : ""}${/selected>Every camera/.test(items) ? " disabled" : ""}>${/selected>Every camera/.test(items) ? "" : `<option value="">${multi ? "None" : "Choose…"}</option>`}${items}</select></div>
    ${/selected>Every camera/.test(items) ? `<span class="hint">One set for each camera on the list, whatever the camera. A camera's own package adds on top.</span>` : ""}`;
}
/* the search over a package picker: a few best matches; tapping one fills the three menus */
/* the pickers that take several items (ticks): what sets a package off, what comes with it, both sides of "doesn't work with" */
const pkMulti = k => (k === "when" && !dd.fixed) || k === "ca" || k === "cb" || (dd.adds || []).includes(k);
function pkChosen(k) {
  const v = dd[k] || {};
  if (k === "when") return [v.id, ...(dd.also || [])].filter(x => x && !isAnyCam(x));
  if (k === "ca" || k === "cb") return cx[k[1]];
  return v.ids || (v.id ? [v.id] : []);
}
function pkSetChosen(k, ids) {
  const v = dd[k];
  if (k === "when") { const prev = v.id; v.id = ids[0] || ""; dd.also = ids.slice(1); document.getElementById("pk-when-chips").innerHTML = pkWhenChips();
    if (prev !== v.id) { dd.media = {}; const md = document.getElementById("pk-media"); if (md) md.innerHTML = pkgMediaHtml(); } return; }
  if (k === "ca" || k === "cb") { cx[k[1]] = ids; v.id = ""; document.getElementById("cx-" + k[1]).innerHTML = cxChips(k[1]); return; }
  v.ids = ids; v.id = ids[0] || "";
}
function pkFind(key, q) {
  const box = document.getElementById("pk-" + key + "-hits"); if (!box) return;
  const words = norm(q).split(/\s+/).filter(Boolean);
  const done = document.querySelector(`[data-act="pk-qdone"][data-k="${key}"]`); if (done) done.hidden = !words.length;
  if (!words.length) { box.hidden = true; box.innerHTML = ""; return; }
  const hits = [], multi = pkMulti(key), on = new Set(multi ? pkChosen(key) : []);
  for (const [id, e] of ITEM) { if (e.h.id !== dd.house) continue; const n = norm(e.it.name + " " + e.s.name); if (words.every(w => n.includes(w))) { hits.push(e); if (hits.length >= 300) break; } }
  box.hidden = false;
  box.innerHTML = hits.length ? hits.map(e => `<button type="button" class="pk-hit${multi ? " tick" : ""}" data-act="pk-hit" data-k="${key}" data-id="${esc(e.it.id)}" ${multi ? `aria-pressed="${on.has(e.it.id)}"` : ""}><span>${esc(e.it.name)}</span><small>${esc(e.c.name)}${e.s.direct ? "" : " · " + esc(e.s.name)}</small></button>`).join("") : `<p class="hint">Nothing matches. Try another word.</p>`;
}
/* a new "doesn't work together" rule: one or more items, what they don't work with, and what to use instead */
const cx = { id: "", a: [], b: [] };
const pickOf = id => { const e = ITEM.get(id); return e ? { c: e.c.id, s: e.s.key, id } : {}; };
/* "When you add": one item or several (Ofir, 23.11: ten monitors, each with a wheeled stand). The first one picked leads (its media) */
const pkWhenChips = () => { const ids = [dd.when.id, ...(dd.also || [])].filter(x => x && !isAnyCam(x)); return ids.length < 1 ? "" : ids.map(id => `<span class="cx-chip">${esc(itName(id))}<button type="button" class="cx-x" data-act="pk-wx" data-id="${esc(id)}" aria-label="Take off ${esc(itName(id))}">×</button></span>`).join("") ; };
const cxChips = k => cx[k].map(id => `<span class="cx-chip">${esc(itName(id))}<button type="button" class="cx-x" data-act="cx-x" data-k="${k}" data-id="${esc(id)}" aria-label="Take off ${esc(itName(id))}">×</button></span>`).join("");
function clashDialog(rid) {
  const r = rid && (app.settings.clashes || []).find(x => x.id === rid);
  const recent = [...app.productions].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).find(p => houseById(p.houseId));
  dd.house = r && houseById(r.house) ? r.house : cur() && houseById(cur().houseId) ? cur().houseId : recent ? recent.houseId : HOUSES[0].id;
  dd.ca = {}; dd.cb = {}; dd.cc = r && r.swap ? pickOf(r.swap) : {};
  cx.id = r ? r.id : ""; cx.a = r ? [...r.a] : []; cx.b = r ? [...r.b] : [];
  showModal(`<form class="form dialog" id="clashForm" autocomplete="off"><h3 class="plain">${r ? "Edit rule" : "Doesn't work together"}</h3>
    ${HOUSES.length > 1 ? `<div class="field"><label for="rd-house">Rental house</label><select id="rd-house" data-rdhouse="1">${HOUSES.map(h => `<option value="${h.id}" ${h.id === dd.house ? "selected" : ""}>${esc(h.name)}</option>`).join("")}</select></div>` : ""}
    <fieldset class="pk"><legend>This item</legend><div class="cx-chips" id="cx-a">${cxChips("a")}</div><div id="pk-ca">${pickerHtml("ca")}</div><span class="hint">Pick one or more, for example every camera without a radio inside.</span></fieldset>
    <fieldset class="pk"><legend>Doesn't work with</legend><div class="cx-chips" id="cx-b">${cxChips("b")}</div><div id="pk-cb">${pickerHtml("cb")}</div></fieldset>
    <fieldset class="pk"><legend>Use instead <small>(optional)</small></legend><div id="pk-cc">${pickerHtml("cc")}</div></fieldset>
    <div class="field"><label for="cx-why">Why <small>(optional)</small></label><input data-sug="why" id="cx-why" name="why" maxlength="120" placeholder="e.g. No radio inside the camera" value="${esc(r ? r.why || "" : "")}"></div>
    <span class="err" id="rdErr" hidden></span>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save rule</button></div></form>`);
  if (!r) document.getElementById("pk-ca-c")?.focus();
}
/* a package: the item you add, and what comes with it. Its media come from a tick box: the right card for the camera, and how many */
function ruleDialog(whenId, edit) {
  if (edit) return pkgEditDialog(whenId);
  const fixed = whenId && ITEM.get(whenId);
  const recent = [...app.productions].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).find(p => houseById(p.houseId));
  dd.house = fixed ? fixed.h.id : (cur() && houseById(cur().houseId) ? cur().houseId : recent ? recent.houseId : HOUSES[0].id);
  dd.when = fixed ? pickOf(whenId) : {}; dd.also = []; dd.media = {}; dd.fixed = fixed ? whenId : ""; dd.q = {}; dd.edit = ""; dd.reader = !!(fixed && (app.settings.pkReaders || {})[whenId]);
  dd.adds = []; dd.sub = {}; if (!fixed || !pkgKinds().length) { dd.adds = ["add0"]; dd.add0 = {}; dd.q.add0 = 1; }
  showModal(`<form class="form dialog" id="ruleForm" autocomplete="off"><h3 class="plain">${fixed ? "Add to the package" : "New package"}</h3>
    ${!fixed && HOUSES.length > 1 ? `<div class="field"><label for="rd-house">Rental house</label><select id="rd-house" data-rdhouse="1">${HOUSES.map(h => `<option value="${h.id}" ${h.id === dd.house ? "selected" : ""}>${esc(h.name)}</option>`).join("")}</select></div>` : ""}
    ${fixed ? `<p class="pk-fixed">When you add <b>${esc(fixed.it.name)}</b></p>` : `<fieldset class="pk"><legend>When you add</legend><div class="cx-chips" id="pk-when-chips">${pkWhenChips()}</div><div id="pk-when">${pickerHtml("when")}</div></fieldset>`}
    <fieldset class="pk"><legend>Comes with</legend>
      <div id="pk-media">${pkgMediaHtml()}</div>
      <div id="pk-adds">${pkgAddsHtml()}</div>
      <div class="pk-more"><button class="btn sm" type="button" data-act="pk-more">+ Another item</button><button class="btn sm" type="button" data-act="pk-more" data-text="1">+ Free text</button></div></fieldset>
    <span class="err" id="rdErr" hidden></span>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save package</button></div></form>`);
  if (!fixed) document.getElementById("pk-when-c")?.focus();
}
/* a package as it is, opened to change: what you add, and everything that comes with it */
function pkgEditDialog(whenId) {
  const any = isAnyCam(whenId), e = ITEM.get(whenId); if (!e && !any) return;
  const rs = app.settings.rules.filter(r => r.kind === "item" && r.when === whenId);
  dd.house = any ? whenId.split(":")[0] : e.h.id; dd.when = any ? { c: (camCatOf(houseById(dd.house)) || {}).id || "", s: "*camera", id: whenId } : pickOf(whenId); dd.fixed = ""; dd.edit = whenId; dd.media = {}; dd.q = {}; dd.adds = []; dd.sub = {}; dd.also = [...((rs[0] || {}).also || [])]; dd.reader = !!(app.settings.pkReaders || {})[whenId];
  const kinds = pkgKinds();
  rs.forEach((r, i) => {
    const kind = kinds.find(k => k.cards.some(c => c.id === r.add));
    if (kind && !dd.media[kind.type]) { dd.media[kind.type] = { on: true, qty: r.qty, id: r.add }; return; }
    const k = "add" + i; dd[k] = r.text ? { text: r.text } : pickOf(r.add); dd.q[k] = r.qty; dd.adds.push(k); if (r.sub) dd.sub[k] = true;
  });
  if (!dd.adds.length && !kinds.length) { dd.adds = ["add0"]; dd.add0 = {}; dd.q.add0 = 1; }
  showModal(`<form class="form dialog" id="ruleForm" autocomplete="off"><h3 class="plain">Edit package</h3>
    <fieldset class="pk"><legend>When you add</legend><div class="cx-chips" id="pk-when-chips">${pkWhenChips()}</div><div id="pk-when">${pickerHtml("when")}</div></fieldset>
    <fieldset class="pk"><legend>Comes with</legend>
      <div id="pk-media">${pkgMediaHtml()}</div>
      <div id="pk-adds">${pkgAddsHtml()}</div>
      <div class="pk-more"><button class="btn sm" type="button" data-act="pk-more">+ Another item</button><button class="btn sm" type="button" data-act="pk-more" data-text="1">+ Free text</button></div></fieldset>
    <span class="err" id="rdErr" hidden></span>
    <div class="modal-actions"><button class="btn ghost danger" type="button" data-act="pkg-del" data-id="${esc(whenId)}" aria-label="Delete this package">Delete</button><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save package</button></div></form>`);
}
/* a camera's media in its package: one line for each kind of card it takes, the card already picked; tick, and set how many */
/* the camera's "Media" ticks in the package dialogs were taken out (Ofir, 23.11: they stood in the way of adding items): a card
   is added like any item, from the search or the menus, and a package's cards show as its rows */
function pkgKinds() { return []; }
function pkgKindsOld() {
  const e = ITEM.get(dd.when.id), ch = e && e.it.camera && !e.it.camera.film ? cardChoices(e, dd.house) : [];
  const kinds = [];
  for (const c of ch) { let k = kinds.find(x => x.type === c.type); if (!k) kinds.push(k = { type: c.type, cards: [] }); k.cards.push(c); }
  return kinds;
}
function pkgMediaHtml() {
  const kinds = pkgKinds(); if (!kinds.length) return "";
  const e = ITEM.get(dd.when.id), size = c => cardBytes(c.name) || 1;
  return `<div class="pk-media"><span class="lbl">Media</span>${kinds.map(k => {
    const m = dd.media[k.type] || (dd.media[k.type] = { on: false, qty: 4, id: "" });
    if (!k.cards.some(c => c.id === m.id)) m.id = (k.cards.filter(c => size(c) <= 1.01e12).sort((a, b) => size(b) - size(a))[0] || k.cards.slice().sort((a, b) => size(a) - size(b))[0]).id;
    const t = esc(k.type);
    return `<div class="pk-kind${m.on ? " on" : ""}"><label class="check"><input type="checkbox" data-pkmedia="on" data-type="${t}" ${m.on ? "checked" : ""}> ${t}</label>
      ${m.on ? `<div class="pk-kq">${k.cards.length > 1 ? `<select aria-label="${t} card" data-pkmedia="id" data-type="${t}">${k.cards.map(c => `<option value="${esc(c.id)}" ${c.id === m.id ? "selected" : ""}>${esc(shortCard(c.name))}</option>`).join("")}</select>` : `<span class="pk-card">${esc(shortCard(k.cards[0].name))}</span>`}
        ${pkStep(`aria-label="How many ${t} cards" data-pkmedia="qty" data-type="${t}"`, m.qty, "pkmq", `data-type="${t}"`)}</div>` : ""}</div>`; }).join("")}
</div>`;   // (the "Card reader for each card type" tick was taken out, Ofir 23.11: a reader is an item like any other)
}
/* a quantity in the package dialog: − number +, the same stepper as on the list */
const pkStep = (attrs, v, act, data) => `<span class="stepper"><button type="button" data-act="${act}-dec" ${data} aria-label="Fewer">−</button><input type="number" min="0" max="99" inputmode="numeric" ${attrs} value="${v}"><button type="button" data-act="${act}-inc" ${data} aria-label="More">+</button></span>`;
/* open the next menu down, once the page has turned it into the app's own list */
function pkOpen(el) {
  if (!el || el.disabled || !el.id) return;
  const id = el.id;
  setTimeout(() => {
    const s = document.getElementById(id); if (!s || s.disabled) return;
    const w = s.closest(".nsel");
    if (w) { nselOpen(w); w.querySelector(".nsel-btn")?.focus({ preventScroll: true }); } else s.focus();
  }, 0);
}
function pkgAddsHtml() {
  dd.sub = dd.sub || {};
  return dd.adds.map(k => `<div class="pk-add" id="pa-${k}"><div id="pk-${k}">${dd[k] && dd[k].text !== undefined
      ? `<div class="field"><label for="pk-${k}-t">Free text</label><input id="pk-${k}-t" data-pktxt="${k}" maxlength="120" dir="auto" value="${esc(dd[k].text)}" placeholder="Anything: an item, a note"></div>` : pickerHtml(k)}</div>
    <label class="check pk-sub"><input type="checkbox" data-pksub="${k}" ${dd.sub[k] ? "checked" : ""}> Add as subitem <small>(grey, under the item)</small></label>
    <div class="pk-q"><div class="field"><label for="rd-q-${k}">Quantity</label>${pkStep(`id="rd-q-${k}" data-pkq="${k}"`, dd.q[k] ?? 1, "pkq", `data-k="${k}"`)}</div>
    ${dd.adds.length > 1 || pkgKinds().length ? `<button class="btn ghost sm" type="button" data-act="pk-less" data-k="${k}">Remove</button>` : ""}</div></div>`).join("");
}

/* where the production stands today, in a few words: "Shoot starts in 6 days", "Shoot day 3 of 6", "Wrapped 18 Nov" */
function todayIso() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
const dayGap = (a, b) => { const pa = parseDate(a), pb = parseDate(b); return pa && pb ? Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86400000) : null; };
const fmtDM = s => { const q = parseDate(s); return q ? `${q.d} ${MONTHS[q.m - 1]}` : ""; };
function fmtSpan(a, b) {
  const pa = parseDate(a), pb = parseDate(b);
  if (!pa) return ""; if (!pb || a === b) return fmtDM(a);
  return pa.m === pb.m && pa.y === pb.y ? `${pa.d}–${pb.d} ${MONTHS[pa.m - 1]}` : `${fmtDM(a)} – ${fmtDM(b)}`;
}
function prodStatus(p, today = todayIso()) {
  const end = p.shootEnd || p.shootStart, inDays = (n, what) => n === 1 ? `${what} tomorrow` : `${what} in ${n} days`;
  if (p.prep && today < p.prep && (!p.shootStart || p.prep <= p.shootStart)) return { t: inDays(dayGap(today, p.prep), "Prep"), k: "soon" };
  if (p.prep && today === p.prep) return { t: "Prep day today", k: "live" };
  if (p.shootStart && today < p.shootStart) return { t: inDays(dayGap(today, p.shootStart), "Shoot starts"), k: "soon" };
  if (p.shootStart && today <= end) {
    const all = rangeDates(p.shootStart, end).filter(x => dayOn(p.days, x)), k = all.filter(x => x <= today).length;
    return dayOn(p.days, today) ? { t: `Shoot day ${k} of ${all.length}`, k: "live" } : { t: "Day off today", k: "soon" };
  }
  if (end && today > end) return { t: `Wrapped ${fmtDM(end)}`, k: "done" };
  return null;
}
const CHIP_CAL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>`;
const PREP_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5a4 4 0 0 0-5.3 5.2L4 17v3h3l5.3-5.2a4 4 0 0 0 5.2-5.3l-2.5 2.5-2.5-2.5z"/></svg>`;
const INFO_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>`;
/* a new camera's first lines, guessed from the camera it's added from (Ofir, 24.11): the camera body, the legs and the head, its
   media and its batteries, each ticked with a count to change. All of it can be edited; anything else is added by hand */
function camKitGuess(p, from) {
  const items = camItems(p, from), out = [];
  for (const [id, l] of Object.entries(items)) {
    const e = ITEM.get(id), name = l.name || "", sec = l.section;
    let why = "";
    if (sec === "camera" && (!e || e.it.camera)) why = "Camera";
    else if (sec === "support" && /tripod|legs|sticks|head|hi.?hat|high.?hat|baby|spreader|ראש|רגל/i.test(name)) why = "Legs and head";
    else if (sec === "media" && !/reader|dock|macbook|laptop|drive dock|hub/i.test(name)) why = "Media";
    else if (/batter|v-?mount|b-?mount|gold.?mount|סולל/i.test(name) && !/charger|plate|adapter/i.test(name)) why = "Batteries";
    if (!why) continue;
    const q = lineQty(l) - (l.auto || 0) || lineQty(l);
    out.push({ id, name, why, qty: why === "Camera" || why === "Legs and head" ? 1 : Math.max(1, q) });
  }
  const order = ["Camera", "Legs and head", "Media", "Batteries"];
  return out.sort((a, b) => order.indexOf(a.why) - order.indexOf(b.why));
}
function camKitDialog(p, from) {
  const g = camKitGuess(p, from), k = camActive(p);
  if (!g.length) { toast(`Camera ${k}: an empty list. Add its gear from Add Gear.`); return; }
  let last = "";
  showModal(`<div class="sheet ck-sheet" data-from="${esc(from)}"><h3 class="plain">Camera ${esc(k)}</h3>
    <p class="hint">A start from camera ${esc(from)}'s list. Untick what it doesn't need and change the counts; add anything else from Add Gear.</p>
    <div class="ck-list">${g.map(x => { const head = x.why !== last ? `<div class="ck-h">${esc(x.why)}</div>` : ""; last = x.why;
      return head + `<label class="ck-row" data-id="${esc(x.id)}"><input type="checkbox" checked><span class="ck-n" dir="auto">${esc(x.name)}</span><span class="stepper sm"><button type="button" data-act="ck-dec" aria-label="Fewer">−</button><input type="number" min="1" max="99" value="${x.qty}" aria-label="How many"><button type="button" data-act="ck-inc" aria-label="More">+</button></span></label>`; }).join("")}</div>
    <div class="modal-actions"><button class="btn" type="button" data-act="ck-skip">Start empty</button><span class="grow"></span><button class="btn primary" type="button" data-act="ck-ok">Add to camera ${esc(k)}</button></div></div>`);
}
function viewProduction() {
  if (app.tab === "media") app.tab = "list";  // the Media Calculator lives on the start page now
  const p = cur(), h = houseById(p.houseId), t = totals(p);
  const when = fmtRange(p.shootStart, p.shootEnd), days = shootDays(p);
  const shootDates = p.shootStart ? (p.shootEnd && p.shootEnd !== p.shootStart ? `${fmtShort(p.shootStart)}–${fmtShort(p.shootEnd)}` : fmtShort(p.shootStart)) : "";
  const factsOf = x => { const xd = shootDays(x), xs = x.shootStart ? (x.shootDays && !Object.keys(x.days || {}).length ? shootWhenText(x.shootStart, x.shootEnd) : shootWhenText(x.shootStart, x.shootEnd, x.days || {})).replace(" – ", "–") : "";
    return [["Production company", esc(x.company || "")], ["Rental house", h ? esc(h.name) : ""], ["DP", esc(x.dp || "")],
      ["1st AC", x.ac || x.acPhone ? esc(x.ac || "") + (x.acPhone ? `<small>${esc(x.acPhone)}</small>` : "") : ""],
      ["Prep", x.prep ? esc(fmtShort(x.prep)) : ""], ["Shoot", xs ? esc(xs) + (xd ? `<small>${xd} shoot day${xd === 1 ? "" : "s"}</small>` : "") : ""]]; };
  // with two units, both show the same rows (a dash where one has nothing), so switching between them doesn't move the page
  const ou = otherUnit(p), oFacts = ou ? factsOf(ou) : [];
  const facts = factsOf(p).filter(([k, v], i) => v || (oFacts[i] && oFacts[i][1])).map(([k, v]) => {
    const o2 = (oFacts.find(f => f[0] === k) || [])[1] || "", out = v || `<span class="pf-none">—</span>`;
    return [k, /<small>/.test(o2) && !/<small>/.test(out) ? out + `<small aria-hidden="true">&nbsp;</small>` : out];  // same height as the other unit's row
  });
  if (unitLine(p)) facts.splice(1, 0, ["Unit", esc(unitLine(p))]);
  if (p.notes) facts.push(["Note on the list", `<span class="pf-notes">${esc(p.notes)}</span>`]);
  const missing = !p.dp && !p.ac && !p.shootStart;
  const fv = favoritesFor(p), nFav = fv.starred.length + fv.custom.length;
  const infoOpen = app.open.has("prodfacts");
  // the row under the name: day and month only, so shoot and prep fit on one line (the years are in Info)
  const dm = s => { const q = parseDate(s); return q ? q.d + "." + q.m : ""; };
  const shootDM = p.shootStart ? (p.shootEnd && p.shootEnd !== p.shootStart ? `${dm(p.shootStart)}–${dm(p.shootEnd)}` : dm(p.shootStart)) : "";
  const st = prodStatus(p);
  // shoot and prep: one card, a small label over each date, so nothing gets cut
  // each half the same three lines, centred: what · date · weekday

  // shoot and prep: one slim bar, a small label over each date; tap it to change the dates
  const dCell = (icon, label, val) => `<span class="pd-cell"><span class="pd-l">${icon}<span>${label}</span></span><span class="pd-v">${esc(val)}</span></span>`;

  // the lens finder gets the whole screen: nothing above the tabs
  const finder = app.tab === "add" && fin().on;
  /* one row at the top, the same on every page (and it stays put on a swipe): back, the name with the company and where the production stands, Export.
     With two units, a unit without a company or status keeps the empty line, so switching units doesn't move the page */
  const ou2 = otherUnit(p), ost = ou2 ? prodStatus(ou2) : null;
  const sub = (p.company ? `<span class="ph-co" dir="auto">${esc(p.company)}</span>` : "") + (st ? `<span class="ph-st ${st.k}">${esc(st.t)}</span>` : "");
  const head = finder ? "" : `<div class="prod-head ph-stack">
      <div class="ph-nav"><button class="iconbtn ph-back" type="button" data-act="back" aria-label="Back" title="Back">${BACK_ICON_L}</button><span class="grow"></span><button class="btn icon-btn lt-ico ph-camb" type="button" data-act="cam-add" aria-label="Add a camera (multicam)" title="Add a camera">${CAM_SM}<b aria-hidden="true">+</b></button><button class="btn icon-btn lt-ico ph-forms" type="button" data-act="rf-list" aria-label="Rental forms${formsOf(p).length ? ": " + formsOf(p).length : ""}" title="Rental forms">${RF_ICON}${formsOf(p).length ? `<i class="num">${formsOf(p).length}</i>` : ""}</button><button class="btn primary sm ph-export" type="button" data-act="preview" ${t.lines ? "" : "disabled"}>Preview &amp; export</button></div>
      <h2 class="ph-name" dir="auto">${esc(p.name || "Untitled production")}</h2>
      ${sub ? `<p class="ph-sub">${sub}</p>` : ou2 && (ou2.company || ost) ? `<p class="ph-sub" aria-hidden="true">&nbsp;</p>` : ""}
    </div>`;
  // shoot and prep on one slim row; tap it to change the dates
  const dPart = (icon, label, val, more) => `<span class="pd1"><span class="pd1-i">${icon}</span><span class="pd1-t"><b>${label} ${esc(val)}</b>${more ? `<span class="pd1-m"> ${more}</span>` : ""}</span></span>`;
  const shootTxt = p.shootStart ? dPart(CHIP_CAL, "Shoot", fmtSpan(p.shootStart, p.shootEnd), "") : "";
  const prepTxt = p.prep ? dPart(PREP_ICON, "Prep", fmtDM(p.prep), "") : "";
  const extra = finder ? "" : `<section class="pad" data-keep="extra"><div class="prod-head ph-extra">
      ${(() => { const m = mainOf(p), q = unit2Of(p); return q ? `<div class="seg sm unit-sw" role="group" aria-label="Unit">${[[m, "Main Unit"], [q, "2nd Unit"]].map(([x, t]) => `<button type="button" data-act="unit-sw" data-id="${esc(x.id)}" aria-pressed="${x.id === p.id}">${t}</button>`).join("")}</div>` : ""; })()}
      ${multicam(p) ? `<div class="cam-row${app.camAnim ? " cam-in" : ""}" role="group" aria-label="Cameras"><span class="seg sm cam-sw">${camKeys(p).map(k => `<button type="button" data-act="cam-sw" data-id="${k}" aria-pressed="${k === camActive(p)}" aria-label="Camera ${k}">${k}</button>`).join("")}</span><button class="iconbtn cam-add" type="button" data-act="cam-add" aria-label="Add a camera" title="Add a camera">+</button>${multicam(p) ? `<button class="iconbtn cam-rm" type="button" data-act="cam-rm" aria-label="Remove camera ${camActive(p)}" title="Remove camera ${camActive(p)}">${TRASH_SM}</button>` : `<button class="iconbtn cam-rm" type="button" data-act="cam-close" aria-label="Close multicam" title="Close">×</button>`}</div>`
        : ""}
      ${shootTxt || prepTxt ? `<button class="pdates1" type="button" data-act="edit" aria-label="Dates · tap to change">${shootTxt}${shootTxt && prepTxt ? `<span class="pd1-sep" aria-hidden="true"></span>` : ""}${prepTxt}</button>` : `<button class="pdates1 ph-add" type="button" data-act="edit">${CHIP_CAL}<span>Add dates</span></button>`}
    </div></section>`;
  swExtra = extra;
  return `<section class="pad" data-keep="head">
    ${head}
  </section>
  ${app.tab === "media" ? mcSegHtml(true) : ""}<div class="tabpane" id="tabpane">${app.tab === "media" || app.tab === "fav" ? "" : extra}${app.tab === "add" ? viewCatalog(p, h) : app.tab === "fav" ? viewFavorites(p, h) : app.tab === "media" ? viewMedia(p, h) : viewList(p, h)}</div>
  <nav class="navbar" role="tablist" aria-label="Production"${finder ? " hidden" : ""}><div class="navbar-in">
    ${[["add", "Add Gear", ""], ["list", "Camera List", t.lines || ""], ["fav", "Favorites", nFav || ""]].map(([k, label, n]) =>
      `<button class="nav-tab" role="tab" type="button" data-act="tab" data-tab="${k}" aria-selected="${app.tab === k}"><span class="nt-i">${NAV_ICON[k]}${k === "list" || k === "fav" ? `<span class="num"${k === "list" ? ` id="tabCount"` : ""}>${n}</span>` : ""}</span><span class="nt-l">${label}</span></button>`).join("")}
  </div></nav>`;
}

/* ----- shared row for catalog and favorites ----- */
function stepper(act, id, val, field, small) {
  const f = field ? ` data-f="${field}"` : "";
  return `<span class="stepper${small ? " sm" : ""}"><button type="button" data-act="${act}dec" data-id="${esc(id)}"${f} aria-label="Decrease${field ? " " + field.toUpperCase() : ""}">−</button><input type="number" min="0" max="999" inputmode="numeric" data-${act}qty="${esc(id)}"${f} value="${val}" aria-label="${field ? field.toUpperCase() + " quantity" : "Quantity"}"><button type="button" data-act="${act}inc" data-id="${esc(id)}"${f} aria-label="Increase${field ? " " + field.toUpperCase() : ""}">+</button></span>`;
}
/* what a set on the list has: the densities when they are few, else how many */
const ndSummary = nd => !(nd || []).length ? "Choose" : nd.length <= 3 ? nd.join(" · ") : `${nd.length} filters`;
/* the set's picker: a toggle for each density, the standard set ready chosen (or what the list has) */
function ndPicker(p, id) {
  const e = ITEM.get(id); if (!e || !e.it.ndset) return;
  const l = p.items[id], on = new Set(l ? l.nd || [] : e.it.ndstd || []);
  const all = e.it.ndset.map(x => x.d), std = e.it.ndstd || [];
  showModal(`<div class="sheet nd-sheet" data-id="${esc(id)}"><h3 class="plain">${esc(e.it.name)}</h3>
    <p class="hint">Tap the filters you want from the set.</p>
    <div class="nd-grid" role="group" aria-label="Densities">${all.map(d => `<button class="btn nd-d" type="button" data-act="nd-tog" data-v="${esc(d)}" aria-pressed="${on.has(d)}">${esc(d)}</button>`).join("")}</div>
    <div class="nd-quick">${std.length && std.length < all.length ? `<button class="btn sm" type="button" data-act="nd-std">Standard set</button>` : ""}<button class="btn sm" type="button" data-act="nd-all">All</button><button class="btn sm" type="button" data-act="nd-none">None</button></div>
    <div class="sheet-acts"><button class="btn primary" type="button" data-act="nd-ok" data-id="${esc(id)}">${l ? "Save" : "Add to the list"}</button>
      ${l ? `<button class="btn danger" type="button" data-act="nd-rm" data-id="${esc(id)}">Remove from the list</button>` : ""}</div></div>`);
  ndCount();
}
function ndCount() {
  const m = document.querySelector(".nd-sheet"); if (!m) return;
  const n = m.querySelectorAll('.nd-d[aria-pressed="true"]').length, ok = m.querySelector('[data-act="nd-ok"]'), had = !!m.querySelector('[data-act="nd-rm"]');
  if (ok) { ok.textContent = n ? (had ? `Save · ${n} filter${n === 1 ? "" : "s"}` : `Add ${n} filter${n === 1 ? "" : "s"} to the list`) : had ? "Remove from the list" : "Choose filters"; ok.disabled = !n && !had; }
}
/* the list's line for a set: one line, its densities after the name ("Tiffen NDF 4X5.6 Set (0.3, 0.6, 0.9)") */
function ndApply(p, id, nd) {
  const e = ITEM.get(id); if (!e) return;
  const order = e.it.ndset.map(x => x.d); nd = order.filter(d => nd.includes(d));
  if (!nd.length) { if (p.items[id]) { const und = snapItems(p), nm = p.items[id].name; delete p.items[id]; touch(p); undoable("Removed:", nm, () => { p.items = und; touch(p); rerenderKeepScroll(); }); } return; }
  const had = !!p.items[id];
  if (!had) { p.items[id] = lineFromCatalog(id); applyDefaults(p); }
  p.items[id].nd = nd; touch(p);
}
function ctlHtml(p, id) {
  const l = p.items[id];
  const nd = ITEM.get(id)?.it.ndset;
  if (nd) return l ? `<button class="add nd-on" type="button" data-act="ndpick" data-id="${esc(id)}" aria-label="Change the filters chosen in this set">${ndSummary(l.nd)}</button>`
    : `<button class="add" type="button" data-act="ndpick" data-id="${esc(id)}" aria-label="Add: choose the filters in this set">+ Add</button>`;
  if (!l) return `<button class="add" type="button" data-act="cinc" data-id="${esc(id)}" aria-label="Add">+ Add</button>`;
  return l.tx !== undefined && !wlEven(id, l) ? setsCtl("c", id, l) : stepper("c", id, lineQty(l), null, false);
}
/* a wireless set's control. Whole sets: the usual counter (− 2 +), with nothing written under it; its number opens the drawer.
   Uneven: no counter of sets any more, just how many of each ("TX 1  RX 2"), which opens the drawer too.
   The drawer is tiny, holds the two counters (TX, RX), and slides out from under the control when a set is added or its quantity
   tapped. It floats over the page, so the row keeps its size and nothing around it moves. One is open at a time; a tap anywhere
   else slides it back. The same in Add Gear and in the list. */
let txPop = null, txAct = "l";   // the line whose drawer is open, and whose counters it uses ("c" in Add Gear, "l" in the list)
const setsCtl = (act, id, l) => {
  const open = txPop === id, n = lineQty(l), i = esc(id);
  return wlBal(l)
    ? `<span class="q-sets"><span class="stepper" data-txa><button type="button" data-act="${act}dec" data-id="${i}" aria-label="One set less">−</button><button type="button" class="st-n" data-act="txrx" data-id="${i}" data-${act}qty="${i}" aria-expanded="${open}" aria-label="${n} set${n === 1 ? "" : "s"}. Its transmitters and receivers">${n}</button><button type="button" data-act="${act}inc" data-id="${i}" aria-label="One set more">+</button></span></span>`
    : `<span class="q-sets"><button type="button" class="tx-pill" data-txa data-act="txrx" data-id="${i}" aria-expanded="${open}" aria-label="${l.tx || 0} transmitters, ${l.rx || 0} receivers: change"><span>TX <b>${l.tx || 0}</b></span><span>RX <b>${l.rx || 0}</b></span></button></span>`;
};
const txEl = () => document.getElementById("txPop");
const txAnchor = () => { for (const a of document.querySelectorAll(".q-sets [data-txa]")) { const b = a.dataset.id ? a : a.querySelector('[data-act="txrx"]'); if (b && b.dataset.id === txPop && a.getBoundingClientRect().width) return { main: a, btn: b }; } return null; };
/* where the drawer sits: right under the control, right edges in line; above it when there is no room below (the bottom bar);
   gone when the control has scrolled out of sight or under the search bar */
const TX_PAD = 10;  // room around the drawer for its shadow
function txPlace() {
  const el = txEl(), a = txPop && txAnchor(); if (!el || !a) return false;
  const r = a.main.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, h = el.offsetHeight;
  const nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), floor = nav ? nav.getBoundingClientRect().top : vh;
  const bar = document.querySelector(".bar.pad"), br = bar ? bar.getBoundingClientRect() : null, roof = br && br.top <= 1 ? br.bottom : 0;
  if (r.top < roof - 4 || r.bottom > floor + 4) return false;
  const up = r.bottom + 3 + h > floor - 4 && r.top - 3 - h > roof;
  el.classList.toggle("up", up);
  el.firstElementChild.style.minWidth = Math.ceil(r.width) + "px";
  el.style.right = Math.max(0, vw - r.right - TX_PAD) + "px";
  el.style.top = up ? "" : (r.bottom + 3) + "px"; el.style.bottom = up ? (vh - r.top + 3) + "px" : "";
  return true;
}
const txInner = l => `<div class="tx-in"><span class="tr"><span>TX</span>${stepper(txAct, txPop, l.tx || 0, "tx", true)}</span><span class="tr"><span>RX</span>${stepper(txAct, txPop, l.rx || 0, "rx", true)}</span></div>`;
/* after the page or a row was drawn again: the drawer keeps its place and its numbers follow, in place (nothing is rebuilt, so
   nothing flickers or slides twice) */
function txSync() {
  if (!txPop) return;
  const el = txEl(), p = cur(), l = p && p.items[txPop], a = txAnchor();
  if (!el || !a || !l || l.tx === undefined) { txClose(true); return; }
  for (const f of ["tx", "rx"]) { const i = el.querySelector(`input[data-f="${f}"]`), v = String(l[f] || 0); if (i && i !== document.activeElement && i.value !== v) i.value = v; }
  a.btn.setAttribute("aria-expanded", "true");
  if (!txPlace()) txClose(true);
}
function txClose(now) {
  if (!txPop) return; txPop = null;
  document.querySelectorAll('.q-sets [aria-expanded="true"]').forEach(c => c.setAttribute("aria-expanded", "false"));
  const el = txEl(); if (!el) return;
  el.removeAttribute("id"); el.classList.remove("open");   // slides back in, then goes
  if (now) el.remove(); else setTimeout(() => el.remove(), 640);
}
/* a set was added or its quantity tapped: open its drawer (closing another's); a set that left the list takes its drawer with it */
function txOpenFor(p, id, act) {
  const l = wlFix(p && p.items[id]);
  if (l && wlEven(id, l)) { if (txPop === id) txClose(true); return; }
  if (!l || l.tx === undefined) { if (txPop === id) txClose(true); return; }
  if (txPop === id) { txSync(); return; }
  txClose(true); txPop = id; txAct = act;
  const el = document.createElement("div"); el.id = "txPop"; el.className = "tx-pop"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "Transmitters and receivers");
  el.innerHTML = txInner(l); document.body.appendChild(el);
  const a = txAnchor(); if (a) a.btn.setAttribute("aria-expanded", "true");
  if (!txPlace()) { txClose(true); return; }
  void el.offsetHeight; el.classList.add("open");
}
let txRaf = 0;
if (typeof window !== "undefined" && window.addEventListener) {
  const follow = () => { if (!txPop || txRaf) return; txRaf = requestAnimationFrame(() => { txRaf = 0; if (txPop && !txPlace()) txClose(true); }); };
  window.addEventListener("scroll", follow, { passive: true }); window.addEventListener("resize", follow);
}
function rowHtml(p, it, q, extra) {
  const on = !!p.items[it.id], e = ITEM.get(it.id), link = linkHtml(it, e?.h), wl = on && p.items[it.id].tx !== undefined ? p.items[it.id] : null;
  /* the row's tools (favorite, product page) at its top-right, Add / the counter at its bottom-right, as on the Camera List; the name
     and the details (tags, close focus lens by lens) run in full-width lines between them, the last one keeping clear of Add */
  const specs = specsHtml(it, extra, { q }), note = noteHtml(it.id);
  const sp = `<span class="ctl-sp" aria-hidden="true"></span>`;
  const name = `<span class="nm nm-btn" role="button" tabindex="0" data-act="note" data-id="${esc(it.id)}" title="${esc(it.name)} · tap to add a note">${nameHtml(it.lens ? lensShortName(it, lensSpec(it, e?.s.id)) : it.name, q)}</span>`;
  return `<li class="item ${on ? "on" : ""}${link ? " has-link" : ""}${wl ? " has-tx" : ""}" data-row="${esc(it.id)}">
    <span class="info"><span class="tools">${starBtn(it.id, { name: it.name, section: it.section })}${link}</span><span class="nm-row">${name}${specs || note ? "" : sp}</span>${specs ? (note ? specs : specs.replace(/<\/span>$/, sp + "</span>")) : ""}${note ? note + `<span class="ctl-sp blk" aria-hidden="true"></span>` : ""}</span><span class="ctl">${ctlHtml(p, it.id)}</span></li>`;
}

/* ----- Add Gear: the rental house catalog ----- */
function viewCatalog(p, h) {
  if (fin().on) return finderHtml(p, h);
  const chips = [`<button class="chip" type="button" data-act="chip" data-cat="all" aria-pressed="${app.cat === "all"}">All <span class="num">${houseCount(h)}</span></button>`]
    .concat(h.categories.filter(c => app.editCat || catCount(c)).map(c => `<button class="chip" type="button" data-act="chip" data-cat="${c.id}" aria-pressed="${app.cat === c.id}" style="--tape: ${catTape(c)}"><span class="dot"></span>${esc(c.name)} <span class="num">${catCount(c)}</span></button>`)).join("");
  return `<div class="bar pad">
      <div class="search-row"><label class="search" for="q"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
      <input data-sug="search" id="q" type="search" placeholder="Search ${esc(h.name)}" autocomplete="off" value="${esc(app.q)}"></label>
      <button class="btn icon-btn spec-btn" type="button" data-act="fin-open" aria-label="Lens search: find a lens by focal length and stop" title="Lens search">${LENS_ICON}</button>
      <button class="btn icon-btn${app.editCat ? " primary" : ""}" type="button" data-act="cat-editmode" aria-pressed="${app.editCat}" aria-label="${app.editCat ? "Done editing the catalog" : "Edit the catalog"}" title="${app.editCat ? "Done editing" : "Edit the catalog"}">${PEN_ICON}</button><button class="btn icon-btn tree-all" type="button" data-act="tree-all" data-open="1" aria-label="Open all" title="Open all"${app.q.trim() ? " hidden" : ""}>${UNFOLD_ICON}</button></div>
      <div class="chips bleed" role="toolbar" aria-label="Filter by category">${chips}</div>
      ${app.editCat ? `<p class="hint ed-note">The order you set here is also the order in your lists and in the document.</p>` : ""}
    </div>

    <div class="pad" id="tree">${treeHtml(p, h)}</div>`;
}
/* the catalog's double arrows: open (or close) all subcategories of one category, or every category and subcategory at once.
   Each shows what a tap does now, from what is open on the screen */
function allTogSync() {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  const set = (b, allOpen, what) => { if (!b) return; const v = allOpen ? "0" : "1"; if (b.dataset.open === v) return; b.dataset.open = v; b.innerHTML = allOpen ? FOLD_ICON : UNFOLD_ICON;
    const t = (allOpen ? "Close all" : "Open all"); b.title = t; b.setAttribute("aria-label", t + (what ? " of " + what : "")); };
  document.querySelectorAll("#tree .deep-all").forEach(b => { const d = b.closest("details"); set(b, !!d && deepOpen(d, false), b.getAttribute("aria-label").replace(/^(Open|Close) all of /, "")); });
  const tree = document.getElementById("tree"), top = document.querySelector(".tree-all");
  if (top && tree) { top.hidden = tree.querySelectorAll("details[data-k]").length < 2 || !!app.q.trim(); set(top, deepOpen(tree, true), ""); }
}
/* everything under a heading, down to the last folder and manufacturer: open? (the heading itself too, for the whole catalog) */
function deepOpen(root, self) {
  const ds = [...root.querySelectorAll("details[data-k]")]; if (self && root.matches && root.matches("details") ) ds.push(root);
  return ds.length > 0 && ds.every(d => d.open) && !root.querySelector("li.mfr-head.closed");
}
function deepSet(root, open, self) {
  const ds = [...root.querySelectorAll("details[data-k]")]; if (self) ds.push(root);
  for (const d of ds) { d.open = open; if (open) app.open.add(d.dataset.k); else app.open.delete(d.dataset.k); }
  const m = app.settings.closedBrands || (app.settings.closedBrands = {}); let mf = false;
  if (open) root.querySelectorAll("li.mfr-head.closed[data-k]").forEach(li => { delete m[li.dataset.k]; mf = true; });
  if (mf) { touchSettings(); rerenderKeepScroll(); }
  allTogSync();
}
let allTogT = 0;
const allTogSoon = () => { if (allTogT) return; allTogT = setTimeout(() => { allTogT = 0; allTogSync(); }, 0); };
const PEN_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>`;
function selCount(p, pred) { let n = 0; for (const id of Object.keys(p.items)) { const e = ITEM.get(id); if (e && pred(e)) n++; } return n; }
function selBadge(n, key) { return `<span class="sel" data-sel="${esc(key)}" ${n ? "" : "hidden"}>${n}</span>`; }
const NOFOLDER = "__none";
const grpOf = (it, s) => { const g = it.grp || naturalGroup(it, s); return g === NOFOLDER ? "" : g; };
/* the user's dragged order of groups wins; the rest keep the default order after them */
function userOrder(arr, order, key) {
  if (!order || !order.length) return arr;
  const at = v => { const i = order.indexOf(key(v)); return i < 0 ? 1e6 : i; };
  return arr.map((v, n) => [v, n]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(a => a[0]);
}
function groupItems(items, s) {
  const m = new Map();
  for (const it of items) { const b = grpOf(it, s); if (!m.has(b)) m.set(b, []); m.get(b).push(it); }
  let out;
  if (s.groupBy) { const order = s.groups || [], at = g => { const i = order.indexOf(g); return i < 0 ? 1e6 : i; }; out = [...m.entries()].sort((a, b) => at(a[0]) - at(b[0]) || a[0].localeCompare(b[0])); }
  else out = [...m.entries()].sort((a, b) => a[0] === "Generic" ? 1 : b[0] === "Generic" ? -1 : a[0].localeCompare(b[0], "en", { sensitivity: "base" }));
  return userOrder(out, s.gorder, e => e[0]);
}
const hay = (it, s) => norm(it.name + " " + (it.sku || "") + (it.ndset ? " " + it.ndset.map(x => x.d + " " + (x.sku || "")).join(" ") : "") + " " + noteOf(it.id) + " " + it.brand + " " + (it.group || "") + " " + s.name + " " + (it.site_name || "") + " " + (it.lens ? (it.lens.focals || "") + " " + (it.lens.coverage || "") : ""));
/* forgiving search: when nothing matches exactly, a word may be a letter or two off (a swapped, missing or extra letter) and still count */
function editDist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p1 = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      cur[j] = v; if (v < low) low = v;
    }
    if (low > max) return max + 1;
    p2 = p1; p1 = cur;
  }
  return p1[b.length];
}
/* the app's search, one rule everywhere: every typed word somewhere in the text, in any order, spaces and hyphens aside
   ("fx-6" finds FX6, "canon c400" finds "Canon EOS C400 6K"); `loose` also lets a word be a letter off (two in long words) */
const qKey = s => norm(s).replace(/[^a-z0-9\u0590-\u05ff]+/g, "");
function qHit(text, q, loose) {
  const toks = norm(q).split(/\s+/).filter(Boolean); if (!toks.length) return true;
  const t = norm(text), key = qKey(t);
  if (toks.every(w => t.includes(w) || key.includes(qKey(w)))) return true;
  return !!loose && fuzzyHit(t, toks.join(" "));
}
function fuzzyHit(text, q) {
  const words = text.split(/[^a-z0-9.\u0590-\u05ff]+/).filter(Boolean);
  return q.split(/\s+/).filter(Boolean).every(t => {
    const L = t.length, tol = L >= 8 ? 2 : L >= 4 ? 1 : 0;
    return words.some(w => w.includes(t) || (tol && w[0] === t[0] && (editDist(w, t, tol) <= tol || (w.length > L && editDist(w.slice(0, L), t, tol) <= tol))));
  });
}
const GRIP = `<svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></svg>`;
function editRowHtml(it, kB, q, brand) {
  return `<li class="item edit" data-drop="${esc(kB)}" data-row="${esc(it.id)}"${brand ? ` data-brand="${esc(brand)}"` : ""}><button class="handle" type="button" data-drag="cat" data-id="${esc(it.id)}" aria-label="Drag ${esc(it.name)} to another heading">${GRIP}</button>
    <span class="info"><span class="nm-row"><span class="nm">${nameHtml(it.name, q)}</span></span>${q && it.sku && norm(it.sku).includes(q) ? `<span class="specs"><span class="sku">${hl(it.sku, q)}</span></span>` : ""}${noteHtml(it.id)}</span>
    ${linkHtml(it, ITEM.get(it.id)?.h) || `<span class="ext-gap" aria-hidden="true"></span>`}<button class="btn sm" type="button" data-act="cat-edit" data-id="${esc(it.id)}">Edit</button></li>`;
}
/* a lens subcategory split by format, largest first; items without a known format go last ("Other").
   Only when it holds more than one format; folders the user made are left as they are. */
const COV_ORDER = ["MF", "LF", "FF", "S35", "APS-C", "MFT", "S16", "2/3", ""];
function lensFormats(groups, s) {
  if (s.groupBy || s.direct) return null;
  const natural = [], other = [];
  for (const grp of groups) (grp[1].length && !(s.extra || []).includes(grp[0]) && grp[1].every(it => (it.brand || "Generic") === grp[0]) ? natural : other).push(grp);
  const m = new Map();
  for (const [, its] of natural) for (const it of its) {
    const cv = it.lens && COV_ORDER.includes(it.lens.coverage) ? it.lens.coverage : "";
    if (!m.has(cv)) m.set(cv, []); m.get(cv).push(it);
  }
  if (m.size < 2) return null;
  return { covs: [...m.entries()].sort((a, b) => COV_ORDER.indexOf(a[0]) - COV_ORDER.indexOf(b[0])).map(([cov, its]) => ({ cov, its })), other };
}
function treeHtml(p, h) {
  allTogSoon();   // the double arrows follow what this draws
  const q = norm(app.q.trim()), searching = q.length > 0, ed = app.editCat;
  // exact matches first; only when there are none does a slightly misspelled word still find its item
  const fz = searching && !h.categories.some(c => [c.direct, ...c.subcategories].some(sub => sub.items.some(it => qHit(hay(it, sub), q))));
  const itHit = (it, sub) => { const t = hay(it, sub); return qHit(t, q) || (fz && fuzzyHit(t, q)); };
  const pen = (k, label) => ed ? `<button class="iconbtn pen" type="button" data-act="rename-head" data-k="${esc(k)}" aria-label="Rename ${esc(label)}">✎</button>` : "";
  const dz = k => ed ? ` data-drop="${esc(k)}"` : "";
  const out = [];
  for (const c of h.categories) {
    if (app.cat !== "all" && app.cat !== c.id) continue;
    const subs = [], subKeys = [];
    let cn = 0;
    for (const s of c.subcategories) {
      const items = searching ? s.items.filter(it => itHit(it, s)) : s.items;
      if (!items.length && (!ed || searching)) continue;
      cn += items.length;
      const groups = groupItems(items, s);
      const looseIdx = groups.findIndex(([g]) => g === "");
      const looseItems = looseIdx >= 0 ? groups.splice(looseIdx, 1)[0][1] : [];
      if (ed && !searching) {
        for (const g of s.extra || []) if (!groups.some(([x]) => x === g)) groups.push([g, []]);
        groups.splice(0, groups.length, ...userOrder(groups, s.gorder, x => x[0]));
      }
      const kS = s.key, tree = groupTree(groups, s.gorder);
      const renderGroup = ([b, its]) => {
        const kB = kS + "/" + b, label = headLabel(h, kB, b), inner = tree.kids(b).map(renderGroup).join("");   // its folders first, then its items
        const open = searching || groups.length === 1 || app.open.has(kB);
        const sub = tree.list.filter(([x]) => gUnder(x, b)).flatMap(([, x]) => x), nSel = sub.filter(it => p.items[it.id]).length, nAll = sub.length;
        // a folder of the user's own gets its own "+ New item", which lands in it
        const addHere = ed && !searching ? `<li class="add-li">${isOwnGroup(h, kB) ? `<button class="add-head" type="button" data-act="new-item" data-k="${esc(kB)}">+ New item in ${esc(label)}</button>` : ""}<button class="add-head" type="button" data-act="new-folder" data-k="${esc(kB)}">+ New folder in ${esc(label)}</button></li>` : "";   // folders inside folders, as deep as wanted
        return `<details class="brand" data-k="${esc(kB)}"${dz(kB)} ${open ? "open" : ""}><summary${dz(kB)}><span class="bname">${ed ? `<button class="handle" type="button" data-drag="cgrp" data-id="${esc(kB)}" data-label="${esc(label)}" aria-label="Move ${esc(label)}: drag, or use the arrow keys">${GRIP}</button>` : ""}${hl(label, q)}${pen(kB, label)}</span><span class="sumr">${selBadge(nSel, kB)}<span class="cnt">${nAll}</span>${CHEV}</span></summary>${inner}<ul class="items">` +
          (its.length ? (splitByBrand(h, s, b) ? brandRows(its, (it, br) => ed ? editRowHtml(it, kB, q, br) : rowHtml(p, it, q), ed, kB, null, kB, (peekEdits(h.id).brandOrder || {})[kB], searching) : its.map(it => ed ? editRowHtml(it, kB, q) : rowHtml(p, it, q)).join("")) : inner ? "" : `<li class="drop-empty"${dz(kB)}>Empty folder. Drag items here.</li>`) + addHere + `</ul></details>`;
      };
      let brands, folders;
      const fmt = !ed && c.id === "lenses" ? lensFormats(groups, s) : null;
      if (fmt) {
        // lenses: first by format (Full frame, Super 35…), then by manufacturer; folders the user made stay folders
        brands = fmt.covs.map(({ cov, its }) => {
          const kF = kS + "#" + (cov || "other"), open = searching || app.open.has(kF);
          const nSel = its.filter(it => p.items[it.id]).length;
          return `<details class="brand fmt" data-k="${esc(kF)}" ${open ? "open" : ""}><summary><span class="bname">${esc(COV_LABEL[cov] || "Other")}</span><span class="sumr">${selBadge(nSel, kF)}<span class="cnt">${its.length}</span>${CHEV}</span></summary><ul class="items flat">${brandRows(its, it => rowHtml(p, it, q), false, kS, null, kF, isFlat(h, s) ? (peekEdits(h.id).brandOrder || {})[kS] : s.gorder, searching)}</ul></details>`;
        }).join("");
        folders = fmt.other;
      } else if (isFlat(h, s)) {
        // items sitting in their own manufacturer's group go in one list with a heading per manufacturer; folders you made stay folders
        const natural = [], other = [];
        for (const grp of groups) (grp[1].length && !(s.extra || []).includes(grp[0]) && grp[1].every(it => (it.brand || "Generic") === grp[0]) ? natural : other).push(grp);
        const flatItems = natural.flatMap(([, its]) => its);
        brands = flatItems.length ? `<ul class="items flat">${brandRows(flatItems, (it, br) => ed ? editRowHtml(it, kS, q, br) : rowHtml(p, it, q), ed, kS, br => kS + "/" + br, kS, (peekEdits(h.id).brandOrder || {})[kS], searching)}</ul>` : "";
        folders = other;
      } else { brands = ""; folders = groups; }
      { const inF = new Set(folders.map(g => g[0])); folders = tree.list.filter(([g]) => !gParent(g) && (inF.has(g) || !groups.some(([x]) => x === g))); }   // the top folders; folders inside folders show in their parent
      // dropping on a type-grouped subcategory (not on one of its folders) puts the item straight in it
      const subDrop = s.groupBy ? kS + "/" + NOFOLDER : kS;
      // items in no folder: above the folders, or each after the folder it was put by
      const lb = looseBlocks(h, kS, looseItems, subGroupNames(h, s).filter(g => !gParent(g)), new Set(folders.map(g => g[0])));
      const looseUl = its => its && its.length ? `<ul class="items loose">${its.map(it => ed ? editRowHtml(it, subDrop, q) : rowHtml(p, it, q)).join("")}</ul>` : "";
      brands = looseUl(lb.get("")) + brands + folders.map(g => renderGroup(g) + looseUl(lb.get(g[0]))).join("");
      const nSel = selCount(p, e => e.s === s && e.h.id === h.id);
      const sHandle = ed ? `<button class="handle" type="button" data-drag="csub" data-id="${esc(kS)}" data-label="${esc(s.name)}" aria-label="Move ${esc(s.name)}: drag, or use the arrow keys">${GRIP}</button>` : "";
      const addItem = ed && !searching ? `<div class="add-row inset"><button class="add-head" type="button" data-act="new-item" data-k="${esc(kS)}">+ New item in ${esc(s.name)}</button><button class="add-head" type="button" data-act="new-folder" data-k="${esc(kS)}">+ New folder in ${esc(s.name)}</button></div>` : "";
      // open or close everything inside at once, when there are a few headings to go through
      const nHeads = (brands.match(/<details class="brand|class="mfr-head/g) || []).length;
      const anyClosed = /<details class="brand[^>]*" >/.test(brands) || brands.includes('class="mfr-head closed"');
      const allBtn = "", subArrow = !searching && nHeads >= 1 ? `<button class="iconbtn all-tog cat-all deep-all" type="button" data-act="deep-all" data-open="${anyClosed ? 1 : 0}" aria-label="${anyClosed ? "Open" : "Close"} all of ${esc(s.name)}" title="${anyClosed ? "Open all" : "Close all"}">${anyClosed ? UNFOLD_ICON : FOLD_ICON}</button>` : "";
      subKeys.push(kS);
      subs.push(`<details class="sub" data-k="${esc(kS)}"${dz(subDrop)} ${searching || app.open.has(kS) ? "open" : ""}><summary${dz(subDrop)}><span class="sub-title">${sHandle}<span>${esc(s.name)}${pen(kS, s.name)}</span>${subArrow}</span><span class="sumr">${selBadge(nSel, kS)}<span class="cnt">${items.length}</span>${CHEV}</span></summary>${allBtn}${brands || `<p class="drop-empty"${dz(kS)}>Empty. Drag items here.</p>`}${addItem}</details>`);
    }
    const dItems = searching ? c.direct.items.filter(it => itHit(it, c.direct)) : c.direct.items;
    cn += dItems.length;
    // the category's own items: above its subcategories, or each after the subcategory it was put by
    const dlb = looseBlocks(h, c.id, dItems, c.subcategories.map(x => x.key), new Set(subKeys));
    const dUl = its => its && its.length ? `<ul class="items direct">${its.map(it => ed ? editRowHtml(it, c.direct.key, q) : rowHtml(p, it, q)).join("")}</ul>` : "";
    const direct = dItems.length ? dUl(dlb.get(""))
      : ed && !searching && !subs.length ? `<p class="drop-zone"${dz(c.direct.key)}>Drag items here to put them straight in ${esc(c.name)}</p>` : "";
    if (!subs.length && !dItems.length && (!ed || searching)) continue;
    const nSel = selCount(p, e => e.c.id === c.id && e.h.id === h.id);
    const open = searching || app.cat === c.id || app.open.has(c.id);
    const addSub = ed ? `<div class="add-row"><button class="add-head" type="button" data-act="new-item" data-k="${esc(c.direct.key)}">+ New item in ${esc(c.name)}</button><button class="add-head" type="button" data-act="new-folder" data-k="${esc(c.id)}">+ New folder in ${esc(c.name)}</button></div>` : "";
    out.push(`<details class="cat" data-k="${esc(c.id)}"${dz(c.direct.key)} style="--tape: ${catTape(c)}" ${open ? "open" : ""}><summary${dz(c.direct.key)}><span class="cat-title">${ed ? `<button class="handle" type="button" data-drag="ccat" data-id="${esc(c.id)}" data-label="${esc(c.name)}" aria-label="Move ${esc(c.name)}: drag, or use the arrow keys">${GRIP}</button>` : ""}${tapeIcon(c.id, c.name)}${esc(c.name)}${pen(c.id, c.name)}${!searching && subs.length >= 2 ? `<button class="iconbtn all-tog cat-all deep-all" type="button" data-act="deep-all" data-open="1" aria-label="Open all of ${esc(c.name)}" title="Open all">${UNFOLD_ICON}</button>` : ""}</span><span class="sumr">${selBadge(nSel, c.id)}<span class="cnt">${cn}</span>${CHEV}</span></summary><div class="cat-body">${direct}${subs.map((x, i) => x + dUl(dlb.get(subKeys[i]))).join("")}${addSub}</div></details>`);
  }
  if (ed && !searching) out.push(`<button class="add-head big" type="button" data-act="new-cat">+ Add category or subcategory</button>`);
  const lq = searching ? parseLensQuery(app.q) : null;
  const banner = lq ? `<button class="f-banner" type="button" data-act="fin-open" data-mm="${esc(lq.f)}" data-t="${esc(lq.t)}">${RULER_ICON}<span><b>${esc(lq.f)}mm${lq.t ? " · T" + esc(lq.t) : ""}</b>See the exact lens and the closest ones on a ruler</span><span aria-hidden="true">→</span></button>` : "";
  const nHits = searching ? (out.join("").match(/<li class="item[ "]/g) || []).length : 0;
  const qsum = searching && out.length ? `<p class="q-sum"><b>${nHits}</b> result${nHits === 1 ? "" : "s"}</p>` : "";
  return banner + qsum + (out.length ? out.join("") : `<p class="empty">Nothing in ${esc(h.name)} matches "${esc(app.q)}". Try part of the model name, the brand, or a focal length like 35mm.</p>`);
}
/* ----- Lens search: a lens by focal length and stop, plus lens type, mount and format.
   The exact match sits in the middle of a ruler, shorter lenses to the left, longer to the right. ----- */
/* a cine lens from the side: mount, barrel with its focus and iris rings, wider front */
const LENS_ICON = `<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="1.8" y="9.2" width="2.7" height="5.6" rx=".5"/><rect x="4.5" y="7" width="10.5" height="10" rx="1"/><path d="M7.6 7v10M10.2 7v10M7.6 5.6v1.4M8.9 5.6v1.4M10.2 5.6v1.4"/><path d="M15 5.2h5.6a1 1 0 0 1 1 1v11.6a1 1 0 0 1-1 1H15z"/><path d="M18.3 8.2v7.6"/></svg>`;
const RULER_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 18h18M5 18v-4M9 18v-7M12 18v-4M15 18v-7M19 18v-4"/></svg>`;
const fin = () => app.finder || (app.finder = { on: false, f: "", t: "", kind: "", mount: "", cov: "", brand: "", cfOn: false, cfIn: 24, more: {} });
/* close focus as a filter: off unless you switch it on; then a slider, "up to" a distance, in steps that are finer where lenses differ most */
const CF_STEPS = [6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 60];
const inTxt = n => { const f = Math.floor(n / 12), i = n - f * 12; return f ? (i ? `${f}'${i}"` : `${f}'`) : `${i}"`; };
/* a figure as the app writes it (1'2", 2'9½", 1'6"–3'1") in inches: a zoom's nearest end */
function cfInches(s) {
  if (!s) return null; s = String(s).split("–")[0];
  const fr = { "½": .5, "¼": .25, "¾": .75 }, ft = s.match(/(\d+)'/), inch = s.match(/(\d+)?([½¼¾])?"/);
  const v = (ft ? +ft[1] * 12 : 0) + (inch ? (+inch[1] || 0) + (fr[inch[2]] || 0) : 0);
  return ft || inch ? v : null;
}
/* the close focus of a lens in the results: a set's lens at this focal length, or (no focal length) the set's nearest */
function lensCfIn(it, sp, pos) {
  const md = lensMod(it, sp); if (!md) return null;
  if (md.one) return cfInches(md.one);
  if (md.per) { const v = pos != null ? [md.per[pos]] : Object.values(md.per); const n = v.map(cfInches).filter(x => x != null); return n.length ? Math.min(...n) : null; }
  return null;
}
const cfOut = (s, it, sp, pos) => { if (!s.cfOn) return false; const v = lensCfIn(it, sp, pos); return v == null || v > s.cfIn; };
const numIn = s => parseFloat(String(s || "").replace(",", "."));
const fmtN = x => String(Math.round(x * 10) / 10);
const COVER = { "2/3": 0, S16: 1, MFT: 2, "APS-C": 3, S35: 4, FF: 5, LF: 6, MF: 7 };
const MOUNTS = [["PL", "PL"], ["LPL", "LPL"], ["EF", "Canon EF"], ["E", "Sony E"], ["L", "L-Mount"], ["M", "Leica M"], ["MFT", "Micro Four Thirds"], ["G", "Fujifilm G"], ["DL", "DJI DL"], ["B4", "B4 (2/3\")"], ["Other", "Other"]];
const CINE_SUBS = ["cine_sets", "cine_primes", "cine_zooms", "anamorphic", "specialty", "pl"];
/* which mounts a lens comes in: from its name ("PL/EF/E Mount", "LPL-Mount", "For Sony E"), else from where the rental house lists it */
function lensMounts(it, sub, sp) {
  if (it.lens && Array.isArray(it.lens.mounts) && it.lens.mounts.length) return [...it.lens.mounts];   // set in its technical details
  const n = it.name || "", m = new Set();
  if (/\bLPL\b/.test(n)) m.add("LPL");
  if (/\bPL\b/.test(n)) m.add("PL");
  if (/\bEF\b|\bEF(?=\d)|\bEF-S\b/.test(n)) m.add("EF");
  if (/(^|[\s/\\(])E(?=[\s\-/\\)]|$)|\bFE\b/.test(n)) m.add("E");
  if (/\bL-Mount\b|\bLumix S\b/i.test(n)) m.add("L");
  if (/\bM-Mount\b/i.test(n)) m.add("M");
  if (/\bMFT\b|\bLumix G\b|\bLeica DG\b|\bPanasonic Leica\b/i.test(n)) m.add("MFT");
  if (/\bGFX?\b/i.test(n)) m.add("G");
  if (/^DJI\b/i.test(n)) m.add("DL");
  if (/For Sony E\b/i.test(n)) { m.clear(); m.add("E"); }
  if (!m.size) {
    const s = sub || "";
    if (s === "b4" || sp.cov === "2/3") m.add("B4");
    else if (s === "e_mount") m.add("E");
    else if (s === "ef_mount") m.add("EF");
    else if (s === "mft") m.add("MFT");
    else if (s === "e_ef") m.add(/^Canon\b/i.test(n) ? "EF" : "E");
    else if (/Signature Prime/i.test(n)) m.add("LPL");
    else if (CINE_SUBS.includes(s)) m.add("PL");
    else m.add("Other");
  }
  return [...m];
}
/* @@LENS_MOD: close focus by lens series, as each maker marks it, in feet and inches (generated from the research notes) */
const LENS_MOD = [
  ["arri-signature-zoom", /signature zoom/i, {"16-32": "1'6\"", "24-75": "2'6\"", "45-135": "3'4\"", "65-300": "6'"}],
  ["arri-signature-prime", /signature prime/i, {"12": "1'2\"", "15": "1'2\"", "18": "1'2\"", "21": "1'2\"", "25": "1'2\"", "29": "1'2\"", "35": "1'2\"", "40": "1'2\"", "47": "1'6\"", "58": "1'6\"", "75": "2'2\"", "95": "2'9\"", "125": "3'4\"", "150": "5'", "200": "6'", "280": "8'3\""}],
  ["arri-master-macro", /master macro/i, {"100": "1'1¾\""}],
  ["arri-master-zoom", /master zoom/i, {"16.5-110": "2'4\""}],
  ["arri-master-prime", /master prime/i, {"12": "1'4\"", "14": "1'2\"", "16": "1'2\"", "18": "1'2\"", "21": "1'2\"", "25": "1'2\"", "27": "1'2\"", "32": "1'2\"", "35": "1'2\"", "40": "1'4\"", "50": "1'8\"", "65": "2'3\"", "75": "2'9\"", "100": "3'6\"", "135": "3'3\"", "150": "4'11\""}],
  ["ultra-prime", /^(?!.*super ?16).*ultra prime/i, {"8": "1'3\"", "12": "1'", "14": "9\"", "16": "1'", "20": "1'", "24": "1'", "28": "1'", "32": "1'3\"", "40": "1'3\"", "50": "2'", "65": "2'3\"", "85": "3'", "100": "3'3\"", "135": "5'", "180": "8'6\"", "10": "1'3\""}],
  ["zeiss-supreme-radiance", /supreme (prime )?radiance/i, {"18": "1'2\"", "21": "1'2\"", "25": "10\"", "29": "1'1\"", "35": "1'1\"", "40": "1'5\"", "50": "1'6\"", "65": "2'", "85": "2'9\"", "100": "3'9\"", "135": "4'6\""}],
  ["zeiss-cp3", /\bcp\.?3\b/i, {"15": "1'", "18": "1'", "21": "10\"", "25": "10\"", "28": "10\"", "35": "1'", "50": "1'6\"", "85": "3'3\"", "100": "2'6\"", "135": "3'3\""}],
  ["zeiss-cp2-superspeed", /compact prime super speed/i, {"35": "1'", "50": "1'6\"", "85": "3'3\""}],
  ["zeiss-cp2", /\bcp\.?2\b|compact prime/i, {"15": "1'", "18": "1'", "21": "10\"", "25 T2.9": "7\"", "25 T2.1": "10\"", "28": "10\"", "35": "1'", "50": "1'6\"", "85": "3'3\"", "100": "2'6\"", "135": "3'3\"", "50 macro": "10\""}],
  ["zeiss-nano-prime", /nano prime/i, {"18": "10\"", "24": "1'2\"", "35": "1'6\"", "50": "1'8\"", "75": "2'6\"", "100": "3'3\""}],
  ["zeiss-lwz3", /\blwz\.?3\b/i, {"21-100": "2'8\""}],
  ["zeiss-cz2", /\bcz\.?2\b|compact zoom/i, {"15-30": "1'10\"", "28-80": "2'8\"", "70-200": "5'"}],
  ["zeiss-super-speed", /^zeiss high speed/i, {"18": "10\"", "25": "10\"", "35": "1'2\"", "50": "2'4\"", "85": "3'"}],
  ["cooke-anamorphic-i", /^cooke (s6i )?anamorphic/i, {"25": "2'9\"", "32": "2'9\"", "40": "2'9\"", "50": "2'9\"", "65": "1'6\"", "75": "3'3\"", "100": "3'8\"", "135": "4'8\"", "180": "6'6\"", "300": "10'"}],
  ["cooke-sp3", /^cooke sp3/i, {"25": "10\"", "32": "1'1\"", "50": "1'8\"", "75": "3'", "100": "3'", "18": "10\""}],
  ["cooke-panchro-ff", /^cooke panchro ?\/ ?i\b|panchro\/i classic/i, {"18": "11\"", "21": "11\"", "25": "1'1\"", "27": "1'1\"", "32": "1'1\"", "40": "1'1\"", "50": "1'4\"", "65": "1'1\"", "75": "2'6\"", "100": "2'", "135": "2'9\"", "152": "3'6\""}],
  ["cooke-s4i", /^cooke s4/i, {"12": "9\"", "14": "9\"", "16": "9\"", "18": "9\"", "21": "9\"", "25": "9\"", "27": "10\"", "32": "1'", "35": "1'2\"", "40": "1'4\"", "50": "1'8\"", "65": "2'3\"", "75": "2'6\"", "100": "3'", "135": "2'9\"", "150": "3'6\"", "180": "4'3\"", "300": "7'"}],
  ["leitz-summilux-c", /summilux[- ]c\b/i, {"16": "1'4\"", "18": "1'6\"", "21": "1'3\"", "25": "1'3\"", "29": "1'6\"", "35": "1'6\"", "40": "1'6\"", "50": "2'", "65": "1'6\"", "75": "2'6\"", "100": "3'3\"", "135": "4'1\""}],
  ["leitz-summicron-c", /summicron[- ]c\b/i, {"15": "1'", "18": "1'", "21": "1'", "25": "1'", "29": "1'", "35": "1'2\"", "40": "1'6\"", "50": "2'", "75": "2'7\"", "100": "3'3\"", "135": "4'6\""}],
  ["leica-m08", /\bm 0\.8\b/i, {"21": "2'3\"", "24": "2'3\"", "28": "2'3\"", "35": "2'3\"", "50": "2'3\"", "50 f/0.95": "3'3\"", "75": "2'3\"", "90": "3'3\""}],
  ["angenieux-optimo", /^angenieux optimo/i, {"15-40": "2'", "28-76": "2'", "45-120": "3'1\"", "24-290": "4'", "28-340": "4'1\"", "19.5-94": "2'1\"", "56-152": "2'1\"", "30-72": "2'2\""}],
  ["angenieux-ez", /^angenieux\b/i, {"30-90": "2'", "45-135": "2'", "15-40": "2'", "22-60": "2'", "45-165": "4'", "68-250": "4'"}],
  ["arri-alura", /\balura\b/i, {"15.5-45": "2'", "30-80": "2'", "18-80": "2'4\"", "45-250": "3'11\""}],
  ["fujinon-mk", /^fujinon mk\d/i, {"18-55": "2'9\"", "50-135": "3'11\""}, {"18-55": "1'3\"", "50-135": "2'9\""}],
  ["fujinon-xk", /^fujinon (xk|cabrio premier)/i, {"20-120": "3'7\""}, {"20-120": "1'4\""}],
  ["fujinon-zk", /^fujinon (zk|cine zoom cabrio|cabrio\b(?! premier))/i, {"14-35": "2'", "19-90": "2'9\"", "85-300": "3'11\"", "25-300": "3'11\""}, {"14-35": "1'1\"", "19-90": "1'3\"", "85-300": "3'2\"", "25-300": "1'11\""}],
  ["canon-cine-servo", /^canon cine zoom 17-120/i, {"17-120": "2'9\""}],
  ["sigma-cine-ff-hs", /^sigma (cine )?ff high[- ]speed/i, {"14": "11\"", "20": "11\"", "24": "10\"", "28": "1'", "35": "1'", "40": "1'4\"", "50": "1'4\"", "85": "2'10\"", "105": "3'4\"", "135": "2'11\"", "65": "2'2\""}],
  ["tokina-cinema-macro", /^tokina cinema at-x 100/i, {"100": "1'"}],
  ["tokina-cinema-zoom", /^tokina (cinema 11-|vista 16-28)/i, {"11-20": "1'", "16-28": "11\"", "11-16": "1'2\""}],
  ["tokina-vista", /^tokina .*vista/i, {"18": "1'6\"", "21": "1'2\"", "25": "1'2\"", "29": "1'2\"", "35": "1'4\"", "40": "1'6\"", "50": "1'7\"", "65": "2'3\"", "85": "3'1½\"", "105": "3'9\"", "135": "4'7\""}],
  ["nisi-athena", /^nisi athena/i, {"14": "10\"", "25": "1'", "35": "1'", "50": "1'8\"", "85": "2'8\"", "135": "3'3\""}],
  ["dzofilm-vespid", /vespid/i, {"16": "10\"", "25": "1'", "35": "1'", "40": "1'", "50": "1'3\"", "75": "2'", "90": "10\"", "100": "2'4\"", "125": "2'7\"", "21": "11\""}],
  ["dzofilm-catta-ace", /catta ace/i, {"18-35": "1'8\"", "35-80": "2'5\"", "70-135": "2'6\""}],
  ["dzofilm-x-tract", /x-tract|^dzofilm 18-28mm t8/i, {"18-28": "1'7\""}],
  ["laowa-ranger", /^laowa (venus optics )?ranger/i, {"16-30": "1'1\"", "28-75": "1'7\"", "75-180": "2'11\""}],
  ["atlas-orion", /^atlas orion/i, {"18": "1'6\"", "21": "1'6\"", "25": "1'6\"", "28": "1'6\"", "32": "1'9\"", "40": "2'", "50": "2'6\"", "65": "2'9\"", "80": "3'", "100": "3'6\"", "135": "3'6\"", "200": "3'6\""}],
  ["laowa-nanomorph-prime", /^laowa nanomorph (s35 anamorphic (prime|lens set)|(blue|silver) \d)/i, {"27": "1'5\"", "35": "2'", "50": "2'4\"", "65": "2'4\"", "80": "2'4\""}],
  ["viltrox-epic", /^viltrox epic/i, {"25": "1'8\"", "35": "2'7\"", "50": "2'7\"", "65": "1'4\"", "75": "3'3\"", "100": "2'9\"", "135": "3'4\""}],
  ["sony-70-200-gm1", /^sony e 70-200mm f\/2\.8 gm oss$/i, {"70-200": "3'2\""}],
  ["sony-e", /^sony (?!.*cinealta)/i, {"14": "10\"", "20": "7\"", "24": "9\"", "28": "10\"", "35 f/1.4": "10\"", "35 f/1.8": "9\"", "50 f/1.2": "1'4\"", "50 f/1.8": "1'6\"", "85 f/1.4": "2'9\"", "85 f/1.8": "2'7\"", "90": "11\"", "100": "2'9\"", "135": "2'4\"", "24-70": "1'3\"", "24-70 II": "8\"–1'", "24-105": "1'3\"", "28-70 f/2": "1'3\"", "28-70": "1'–1'6\"", "28-135": "1'4\"–3'1\"", "50-150": "1'4\"–2'5\"", "70-200 II": "1'4\"–2'8\"", "100-400": "3'3\"", "200-600": "7'10\"", "18-105": "1'6\"–3'1\"", "18-110": "1'4\"–3'1\""}, {"100": "1'10\""}],
  ["canon-ef-70-200-iii", /^canon ef 70-200mm f\/2\.8l is iii/i, {"70-200": "3'11\""}],
  ["canon-ef", /^canon (ef|zoom)\b/i, {"16-35 II": "11\"", "24-70 II": "1'3\"", "24-105 II": "1'6\"", "100 macro": "1'", "45": "1'4\"", "16-35": "11\"", "24-105": "1'6\"", "70-200 II": "3'11\"", "90": "1'8\"", "17-55": "1'2\""}],
  ["sigma-art", /^sigma (ef \d+mm f\/1\.[48] dg hsm art|dg hsm (\| )?art \d+mm f\/?1\.[48]|hsm art ef \d+mm f\/1\.4|art (lens )?set of \d)/i, {"14": "11\"", "20": "11\"", "24": "10\"", "35": "1'", "50": "1'4\"", "85": "2'9½\"", "105": "3'3\"", "135": "2'10\"", "28": "11\""}],
  ["samyang", /^samyang (e-mount|ef)(?!.*\baf\b)/i, {"8": "1'", "12": "8\"", "14": "11\"", "16": "8\"", "24": "10\"", "24 f/3.5": "8\"", "35": "1'", "50": "1'6\"", "85": "3'7\""}],
  ["zeiss-batis", /^zeiss batis/i, {"18": "10\"", "25": "8\"", "40": "9\"", "85": "2'7\"", "135": "2'10\""}],
  ["zeiss-loxia", /^zeiss loxia/i, {"21": "10\"", "25": "10\"", "35": "1'", "50": "1'6\"", "85": "2'7\""}],
  ["zeiss-milvus", /milvus/i, {"50 f/1.4": "1'6\"", "50 f/2": "9\"", "85": "2'7\""}],
  ["zeiss-otus", /\botus\b/i, {"55": "1'8\""}],
  ["zeiss-ze", /^zeiss ef (distagon|planar|telephoto planar|makro-planar)|^(carl )?zeiss (distagon|planar|makro-planar) t\b|^carl zeiss ze classic lens set/i, {"25": "10\"", "50": "1'6\"", "85": "3'3\"", "100": "1'5\"", "15": "10\"", "18": "1'", "21": "9\"", "35": "1'"}],
  ["laowa-vv", /^laowa .*\bvv cine/i, {"9": "5\"", "10": "5\"", "12": "6\""}],
  ["laowa-zero-d-12", /^laowa (prime zero-d cine 12|12mm t2\.9 zero-d cine)|^venus optics laowa 12mm f\/2\.8 zero-d/i, {"12": "7\""}],
  ["pana-leica-12-60", /^leica panasonic dg vario-elmarit 12-60/i, {"12-60": "8\"–9\""}],
  ["pana-g-12-60", /^panasonic zoom 12-60/i, {"12-60": "8\"–10\""}],
  ["panasonic", /^(panasonic|lumix|atlas leica)\b/i, {"20-60": "6\"–1'4\"", "24-70": "1'3\"", "12-35 II": "10\"", "14-42": "8\"–1'", "8-18": "9\"", "15": "8\"", "25 II": "1'", "10-25": "11\"", "35-100": "2'9\"", "24": "9\"", "35": "9\""}],
  ["fuji-gf", /^(fujinon gf|fujifilm fujinon gf)/i, {"55": "1'8\"", "45-100": "2'2\"–2'8\""}],
  ["tribe7-blackwing7", /^tribe7 blackwing/i, {"20.7": "9\"", "27": "1'1\"", "37": "1'6\"", "47": "1'5½\"", "57": "1'7\"", "77": "2'2\"", "107": "2'3\"", "137": "2'8\""}],
  ["nisi-aureus", /^nisi aureus/i, {"18": "10\"", "24": "1'1\"", "35": "1'2\"", "50": "1'10\"", "85": "2'11\""}],
  ["dzofilm-linglung", /^dzofilm (10-24|20-70)mm t2\.9 mft/i, {"10-24": "2'", "20-70": "2'7\""}],
  ["thypoch-simera", /^(dzofilm )?thypoch simera/i, {"21": "9\"", "28": "1'4\"", "35": "1'6\"", "50": "1'6\"", "75": "1'10\""}],
  ["dzofilm-gnosis-24", /^dzofilm 24mm t2\.8 gnosis/i, {"24": "6\""}],
  ["dulens-apo-mini", /^dulens apo mini prime/i, {"21": "1'", "31": "1'3\"", "43": "1'10\"", "58": "2'3\"", "85": "2'9\""}],
  ["tokina-11-16-dx", /^tokina ef 11-16/i, {"11-16": "1'"}],
  ["samyang-af-35", /^samyang e-mount 35mm f\/2\.8 af/i, {"35": "1'2\""}],
  ["viltrox-af-13", /^viltrox af 13mm/i, {"13": "9\""}],
  ["dzofilm-catta", /^dzofilm catta (35-80|70-135)/i, {"35-80": "2'5\"", "70-135": "2'6\""}],
  ["schneider-xenon-ff", /^schneider xenon ff/i, {"18": "1'4\"", "25": "1'", "35": "1'2\"", "50": "1'8\"", "75": "2'6\"", "100": "3'3\""}],
  ["samyang-v-af", /^samyang (cine )?v-af/i, {"20": "8\"", "24": "7½\"", "35": "11½\"", "45": "1'3\"", "75": "2'3\"", "100": "2'4\""}],
  ["zeiss-standard-speed", /^zeiss\b.*\bstandard (speed|prime)|^zeiss standard lens set/i, {"16": "10\"", "24": "1'2\"", "28": "11\"", "32": "2'", "40": "1'4\"", "50": "1'6\"", "85": "3'", "100": "3'4\"", "135": "5'", "180": "5'"}],
  ["blazar-remus", /^blazar remus/i, {"45": "2'3\"", "65": "2'3\"", "100": "2'4\""}],
  ["blazar-great-joy", /^blazar great joy/i, {"35": "2'3\"", "50": "2'4\"", "85": "2'4\""}],
  ["dzofilm-arles", /^dzofilm arles(?! lust)/i, {"14": "11\"", "21": "1'1\"", "25": "1'2\"", "35": "1'4\"", "40": "1'7\"", "50": "2'6\"", "75": "2'11\"", "100": "3'3\""}],
  ["dzofilm-gnosis", /^(dzo|dzofilm) gnosis/i, {"24": "6\"", "32": "6½\"", "65": "9½\"", "90": "10\""}],
  ["dzofilm-pictor", /^(dzo|dzofilm) pictor/i, {"20-55": "2'8\"", "12-25": "1'4\""}],
  ["xeen-cf", /xeen cf/i, {"16": "1'", "24": "10\"", "35": "1'1\"", "50": "1'6\"", "85": "3'9\""}],
  ["veydra", /^veydra/i, {"16": "8\"", "50": "1'3\""}],
  ["sigma-dg-dn", /^sigma\b.*\bdg dn\b/i, {"17": "5\"", "20 f/2": "9\"", "20 f/1.4": "9\"", "24 f/2": "10\"", "24 f/1.4": "10\"", "35 f/2": "11\"", "35 f/1.4": "1'", "45": "9\"", "50 f/2": "1'6\"", "50 f/1.2": "1'4\"", "65": "1'10\"", "90": "1'8\"", "85": "2'9\"", "14-24": "11\"", "24-70": "7\"–1'3\"", "24-70 II": "7\"–1'1\"", "28-70": "7½\"–1'3\"", "28-105": "1'4\""}],
  ["tamron-e", /^tamron\b/i, {"17-28": "7½\"–10\"", "35-150": "1'1\"–2'9\""}],
  ["samyang-af-zoom", /^(samyang af 35-150|schneider-kreuznach lk samyang af 14-24)/i, {"35-150": "1'1\"–2'9\"", "14-24": "7\""}]];
/* @@END */
const LENS_SPEC = new WeakMap();
/* focal lengths (one, a set's list, or a zoom range), stop range, format, mounts and kind of a lens */
function lensSpec(it, sub) {
  if (LENS_SPEC.has(it)) return LENS_SPEC.get(it);
  const L = it.lens || {}, name = it.name || "", fs = L.focals || "";
  const nums = (fs.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  let focals = null, zoom = null, zooms = null;
  // a kit of zooms ("16-30, 28-75, 75-180mm zooms"): each zoom by its range, known by its widest end
  const rng = L.set ? [...fs.matchAll(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/g)].map(m => [+m[1], +m[2]]) : [];
  if (rng.length >= 2) { zooms = rng; focals = rng.map(r => r[0]); }
  else if (L.set && nums.length) focals = nums;
  else if (/[–-]/.test(fs) && nums.length >= 2) zoom = [nums[0], nums[1]];
  else if (nums.length) focals = [nums[0]];
  else if (it.lens) {
    const z = name.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*mm/i), one = name.match(/(\d+(?:\.\d+)?)\s*mm/i);
    if (z) zoom = [+z[1], +z[2]]; else if (one) focals = [+one[1]];
  }
  let stop = null, label = L.stop || "";
  const sn = (label.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (sn.length) stop = [sn[0], sn[sn.length - 1]];
  else {
    const m = name.match(/\b([TF])\s?\/?\s?(\d{1,2}(?:\.\d)?)\b/i);
    if (m && +m[2] >= 0.7 && +m[2] <= 22) { stop = [+m[2], +m[2]]; label = (m[1].toUpperCase() === "F" ? "f/" : "T") + m[2]; }
  }
  // each lens as its maker rates it: a cine lens in T, a still lens in f/ (one way of writing each)
  label = label.replace(/\bF(?=\d)/g, "f/").replace(/\bf\s*\/\s*(?=\d)/gi, "f/").replace(/^(T|f\/)(\d+(?:\.\d+)?)\s*[-–]\s*(\d)/, "$1$2–$1$3");
  let spec = null;
  if (it.lens && (focals || zoom)) {
    spec = { focals, zoom, zooms, set: !!L.set, stop, label, cov: L.coverage || "", squeeze: L.squeeze || "" };
    spec.ana = !!(spec.squeeze || L.ana || /anamorph/i.test(name) || sub === "anamorphic");
    spec.probe = /probe|pro2be|x-tract|skater ?scope/i.test(name);
    spec.macro = /macro/i.test(name);
    spec.tilt = /tilt|shift|swing/i.test(name);
    spec.fisheye = /fish-?eye/i.test(name);
    spec.mounts = lensMounts(it, sub, spec);
    if (spec.set && focals) {  // a set lens by lens: its own stop where known, or the set's one stop
      const st = L.stops || {}, one = stop && stop[0] === stop[1] ? label : "";
      spec.per = focals.map((f, i) => { const lab = st[String(f)] || one; return { f, z: zooms ? zooms[i] : null, label: lab, n: lab ? parseFloat(lab.replace(/^[^\d]*/, "")) : null }; });
    }
  }
  LENS_SPEC.set(it, spec);
  return spec;
}
/* @@LENS_FRONT: front diameter by lens series, in mm, as each maker gives it (generated from src/catalog/front/front_data.json) */
const LENS_FRONT = [
  ["zeiss-super-speed-tls", /^zeiss high speed.*\btls\b/i, {"18": "95", "25": "95", "35": "95", "50": "95", "85": "95"}],
  ["zeiss-standard-speed", /^zeiss\b.*\bstandard (speed|prime)|^zeiss standard lens set/i, {"16": "80", "20": "80", "24": "80", "28": "80", "32": "80", "40": "80", "50": "80", "85": "80", "100": "80", "135": "80", "180": "80", "12": "135", "14": "114", "10": "156"}],
  ["arri-signature-prime", /signature prime/i, {"18": "114", "21": "114", "25": "114", "29": "114", "35": "114", "40": "114", "47": "114", "58": "114", "75": "114", "95": "114", "125": "114", "150": "114", "200": "114", "12": "134", "15": "156", "280": "134"}],
  ["arri-signature-zoom", /signature zoom/i, {"16-32": "156", "24-75": "114", "45-135": "114", "65-300": "156"}],
  ["arri-master-prime", /master prime/i, {"14": "114", "16": "114", "18": "114", "21": "114", "25": "114", "27": "114", "32": "114", "35": "114", "40": "114", "50": "114", "65": "114", "75": "114", "100": "114", "135": "114", "12": "156", "150": "134"}],
  ["ultra-prime", /^(?!.*super ?16).*ultra prime/i, {"16": "95", "20": "95", "24": "95", "28": "95", "32": "95", "40": "95", "50": "95", "65": "95", "85": "95", "100": "95", "135": "95", "8": "134", "12": "156", "14": "114", "180": "114"}],
  ["zeiss-supreme-radiance", /supreme (prime )?radiance/i, {"21": "95", "25": "95", "29": "95", "35": "95", "40": "95", "50": "95", "65": "95", "85": "95", "100": "95", "18": "114", "135": "114"}],
  ["zeiss-cp3", /\bcp\.?3\b/i, {"15": "95", "18": "95", "21": "95", "25": "95", "28": "95", "35": "95", "50": "95", "85": "95", "100": "95", "135": "95"}],
  ["zeiss-cp2", /\bcp\.?2\b|compact prime/i, {"18": "114", "21": "114", "25": "114", "28": "114", "35": "114", "50": "114", "85": "114", "100": "114", "50 macro": "134"}],
  ["cooke-s4i", /^cooke s4/i, {"14": "110", "16": "110", "18": "110", "21": "110", "25": "110", "27": "110", "32": "110", "35": "110", "40": "110", "50": "110", "65": "110", "75": "110", "100": "110", "135": "110", "12": "156", "150": "125", "180": "136", "300": "136"}],
  ["cooke-anamorphic-i", /^cooke (s6i )?anamorphic/i, {"32": "110", "40": "110", "50": "110", "75": "110", "100": "110", "135": "110", "180": "110", "25": "136", "65": "136", "300": "136"}],
  ["cooke-sp3", /^cooke sp3/i, {"25": "64", "32": "64", "50": "64", "75": "64"}],
  ["leitz-summilux-c", /summilux[- ]c\b/i, {"16": "95", "18": "95", "21": "95", "25": "95", "29": "95", "35": "95", "40": "95", "50": "95", "65": "95", "75": "95", "100": "95", "135": "114"}],
  ["leitz-summicron-c", /summicron[- ]c\b/i, {"15": "95", "18": "95", "21": "95", "25": "95", "29": "95", "35": "95", "40": "95", "50": "95", "75": "95", "100": "95", "135": "95"}],
  ["angenieux-optimo", /^angenieux optimo/i, {"15-40": "114", "28-76": "114", "45-120": "114", "24-290": "162", "28-340": "162", "19.5-94": "136", "56-152": "114", "30-72": "114"}],
  ["angenieux-ez", /^angenieux\b/i, {"30-90": "114", "45-135": "114", "15-40": "114", "22-60": "114", "45-165": "114", "68-250": "114"}],
  ["arri-alura", /\balura\b/i, {"15.5-45": "114", "30-80": "114", "18-80": "134", "45-250": "134"}],
  ["fujinon-mk", /^fujinon mk\d/i, {"18-55": "85", "50-135": "85"}],
  ["fujinon-zk", /^fujinon (zk|cine zoom cabrio|cabrio\b(?! premier))/i, {"14-35": "114", "19-90": "114", "85-300": "114", "25-300": "136"}],
  ["fujinon-xk", /^fujinon (xk|cabrio premier)/i, {"20-120": "114"}],
  ["canon-cine-servo", /^canon cine zoom 17-120/i, {"17-120": "114"}],
  ["sigma-cine-ff-hs", /^sigma (cine )?ff high[- ]speed/i, {"14": "95", "20": "95", "24": "95", "28": "95", "35": "95", "40": "95", "50": "95", "85": "95", "105": "95", "135": "95"}],
  ["tokina-vista", /^tokina .*vista/i, {"18": "114", "21": "114", "25": "114", "29": "114", "35": "114", "40": "114", "50": "114", "65": "114", "85": "114", "105": "114", "135": "114"}],
  ["tokina-cinema-zoom", /^tokina (cinema 11-|vista 16-28)/i, {"16-28": "114", "11-16": "85"}],
  ["tokina-cinema-macro", /^tokina cinema at-x 100/i, {"100": "85"}],
  ["nisi-athena", /^nisi athena/i, {"14": "80", "18": "80", "25": "80", "35": "80", "40": "80", "50": "80", "85": "80", "135": "80"}],
  ["dzofilm-vespid", /vespid/i, {"12": "80", "16": "80", "21": "80", "25": "80", "35": "80", "40": "80", "50": "80", "75": "80", "90": "80", "100": "80", "125": "80"}],
  ["dzofilm-catta-ace", /catta ace/i, {"18-35": "80", "35-80": "80", "70-135": "80"}],
  ["laowa-ranger", /^laowa (venus optics )?ranger/i, {"16-30": "80", "28-75": "80", "75-180": "80"}],
  ["laowa-nanomorph-prime", /^laowa nanomorph (s35 anamorphic (prime|lens set)|(blue|silver) \d)/i, {"27": "58", "35": "58", "50": "58", "65": "67", "80": "67"}],
  ["viltrox-epic", /^viltrox epic/i, {"25": "95", "35": "95", "50": "95", "65": "95", "75": "95", "100": "95", "135": "95"}],
  ["atlas-orion", /^atlas orion/i, {"18": "136", "200": "114"}],
  ["zeiss-lwz3", /\blwz\.?3\b/i, {"21-100": "114"}],
  ["zeiss-nano-prime", /nano prime/i, {"18": "95", "24": "95", "35": "95", "50": "95", "75": "95", "100": "95"}],
  ["zeiss-super-speed", /^zeiss high speed/i, {"18": "80", "25": "80", "35": "80", "50": "80", "65": "80", "85": "80"}],
  ["schneider-xenon-ff", /^schneider xenon ff/i, {"18": "100", "25": "100", "35": "100", "50": "100", "75": "100", "100": "100"}],
  ["samyang-v-af", /^samyang (cine )?v-af/i, {"20": "70", "24": "70", "35": "70", "45": "70", "75": "70", "100": "70"}],
  ["blazar-remus", /^blazar remus/i, {"33": "80", "45": "80", "65": "80", "100": "80"}],
  ["dzofilm-arles", /^dzofilm arles(?! lust)/i, {"14": "95", "21": "95", "25": "95", "35": "95", "40": "95", "50": "95", "75": "95", "100": "95", "135": "95", "180": "95"}],
  ["dzofilm-gnosis", /^(dzo|dzofilm) gnosis/i, {"24": "114", "32": "114", "65": "114", "90": "114"}],
  ["dzofilm-pictor", /^(dzo|dzofilm) pictor/i, {"12-25": "95", "20-55": "95", "50-125": "95"}],
  ["xeen-cf", /xeen cf/i, {"16": "95", "24": "95", "35": "95", "50": "95", "85": "95"}],
  ["veydra", /^veydra/i, {"12": "80", "16": "80", "19": "80", "25": "80", "35": "80", "50": "80", "85": "80"}]];
/* @@END_FRONT */
const LENS_MOD_OF = new WeakMap();
/* a lens's close focus as its maker marks it: one value (a prime or a zoom), or lens by lens for a set; null where it isn't known */
const lensMod = (it, sp) => lensTab(LENS_MOD, LENS_MOD_OF, it, sp);
/* a lens's front diameter (mm), the same way: one figure, or a set's lens by lens */
const LENS_FRONT_OF = new WeakMap();
const lensFront = (it, sp) => lensTab(LENS_FRONT, LENS_FRONT_OF, it, sp);
function lensTab(TAB, CACHE, it, sp) {
  if (!it || !it.lens) return null;
  if (CACHE.has(it)) return CACHE.get(it);
  const ov = TAB === LENS_MOD ? it.lens.cf : TAB === LENS_FRONT ? it.lens.fd : null;   // the lens's own figure (its technical details) first
  if (ov) { let out = null;
    if (typeof ov === "string") out = { one: ov };
    else if (sp && sp.per) { const per = {}; for (const x of sp.per) { const v = ov[String(x.f)]; if (v) per[x.f] = String(v); } if (Object.keys(per).length) out = { per }; }
    if (out) { CACHE.set(it, out); return out; } }
  const row = TAB.find(r => r[1].test(it.name || "")); let out = null;
  if (row) {
    const t = row[2], mac = row[3] || {};
    // the most particular entry first: focal with stop and version ("85 f/1.4", "24-70 II"), then the focal alone
    const ver = /\bII\b/.test(it.name || "") ? "II" : "";
    const keyOf = (k, lab) => [lab && ver && `${k} ${lab} II`, lab && `${k} ${lab}`, ver && `${k} II`, sp && sp.macro && `${k} macro`, k].find(x => x && t[x]) || "";
    const at = (f, lab) => t[keyOf(fmtN(f), lab)] || "";
    if (!sp) { const v = Object.values(t); if (v.length === 1) out = { one: v[0] }; }
    else if (sp.zoom) { const k = keyOf(fmtN(sp.zoom[0]) + "-" + fmtN(sp.zoom[1]), sp.label); if (k) out = { one: t[k], macro: mac[k] || "" }; }
    else if (sp.per) { const per = {}; for (const x of sp.per) { const v = x.z ? t[keyOf(fmtN(x.z[0]) + "-" + fmtN(x.z[1]), x.label)] || "" : at(x.f, x.label); if (v) per[x.f] = v; } if (Object.keys(per).length) out = { per }; }
    else { const k = keyOf(fmtN(sp.focals[0]), sp.label); if (k) out = { one: t[k], macro: mac[k] || "" }; }  // a prime with a macro setting (the Sony 100 STF) gets it too
  }
  CACHE.set(it, out);
  return out;
}
/* the matte box: a lens whose front is bigger than a standard 114 mm back needs a 6x6 matte box or an adapter, and says so */
const MB_STD = 114, MB_NEED = "needs a 6x6 matte box or an adapter", MB_SHORT = "6x6 matte box / adapter";
const fdNeeds = mm => +mm > MB_STD;
// the front written short: Ø114, or a set's range (Ø114–156); and whether any lens of it needs a 6x6 matte box or an adapter
function frontOf(it, sp) {
  const fr = lensFront(it, sp); if (!fr) return null;
  const vals = fr.one ? [+fr.one] : Object.values(fr.per || {}).map(Number); if (!vals.length) return null;
  const lo = Math.min(...vals), hi = Math.max(...vals), need = vals.some(fdNeeds);
  return { fr, lo, hi, need, text: lo === hi ? `Ø${lo}` : `Ø${lo}–${hi}`,
    // in words, for the lens's facts: one figure; a set's usual one, and the lenses that differ
    words: (() => { if (fr.one || lo === hi) return `${lo} mm`; const n = new Map(); for (const v of vals) n.set(v, (n.get(v) || 0) + 1); const main = [...n.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return `${main} mm; ${Object.entries(fr.per).filter(([, v]) => +v !== main).map(([f, v]) => `${f}mm: ${v}`).join(", ")}`; })() };
}
/* the close focus written short: 1'2" (and the macro setting's, where the lens has one) */
const modText = m => m && m.one ? m.one + (m.macro ? ` (macro ${m.macro})` : "") : "";
const lensType = sp => sp.zoom ? "zoom" : sp.set ? "set" : "prime";
/* the Lens type menu: spherical and anamorphic, each as primes, sets or zooms, then the specialty lenses */
const KINDS = [
  ["Spherical", [["sph", "All spherical", sp => !sp.ana], ["sph-prime", "Spherical primes", sp => !sp.ana && lensType(sp) !== "zoom" && !sp.zooms], ["sph-zoom", "Spherical zooms", sp => !sp.ana && (lensType(sp) === "zoom" || !!sp.zooms)]]],
  ["Anamorphic", [["ana", "All anamorphic", sp => sp.ana], ["ana-prime", "Anamorphic primes", sp => sp.ana && lensType(sp) !== "zoom" && !sp.zooms], ["ana-zoom", "Anamorphic zooms", sp => sp.ana && (lensType(sp) === "zoom" || !!sp.zooms)]]],
  ["Specialty", [["probe", "Probe lenses", sp => sp.probe], ["macro", "Macro", sp => sp.macro], ["tilt", "Tilt & shift", sp => sp.tilt], ["fisheye", "Fisheye", sp => sp.fisheye]]]];
/* primes cover single lenses and the lenses in sets alike (an older "sets" choice reads as primes) */
const finList = v => String(v || "").split("|").filter(Boolean);  // a finder choice: one value, or several joined by |
const kindTest = v => { v = v === "sph-set" ? "sph-prime" : v === "ana-set" ? "ana-prime" : v; for (const [, opts] of KINDS) for (const [k, , fn] of opts) if (k === v) return fn; return () => true; };
const houseLenses = h => { const out = []; for (const [id, e] of ITEM) if (e.h.id === h.id) { const sp = lensSpec(e.it, e.s.id); if (sp) out.push([id, e, sp]); } return out; };
/* stops between two apertures: + means a is slower than b */
const stopsBetween = (a, b) => 2 * Math.log2(a / b);
function stopGap(sp, T) {
  if (!T || !sp.stop) return null;
  const [a, b] = sp.stop;
  return T >= a && T <= b ? 0 : T < a ? stopsBetween(a, T) : stopsBetween(b, T);
}
function focalFit(sp, F) {
  if (sp.zoom) { const pos = Math.min(sp.zoom[1], Math.max(sp.zoom[0], F)); return { pos, d: Math.abs(Math.log(pos / F)) }; }
  if (sp.zooms) { let best = null; for (const [a, b] of sp.zooms) { const at = Math.min(b, Math.max(a, F)), d = Math.abs(Math.log(at / F)); if (!best || d < best.d) best = { pos: a, d }; } return best; }  // a kit of zooms: the zoom that reaches it (known by its wide end)
  let pos = sp.focals[0];
  for (const f of sp.focals) if (Math.abs(Math.log(f / F)) < Math.abs(Math.log(pos / F))) pos = f;
  return { pos, d: Math.abs(Math.log(pos / F)) };
}
function gapText(g, sp) {
  if (g == null) return "";
  if (g === 0 && sp.stop[0] !== sp.stop[1]) return "your stop is within its range";
  if (Math.abs(g) < 0.08) return "same stop";
  const n = Math.round(Math.abs(g) * 3), w = Math.floor(n / 3), r = n % 3;
  if (!n) return `a touch ${g < 0 ? "faster" : "slower"}`;
  return `${(w || "") + (r === 1 ? "⅓" : r === 2 ? "⅔" : "")} stop${n > 3 ? "s" : ""} ${g < 0 ? "faster" : "slower"}`;
}
/* every lens of this rental house within half to double the focal length that passes the filters, scored: focal first, then stop */
function finderMatches(h) {
  const s = fin(), F = numIn(s.f), T = numIn(s.t) > 0 ? numIn(s.t) : null;
  // no focal length: any other choice (stop, type, mount, maker, covers) lists every lens that fits, the nearest stop first
  if (!(F > 0)) {
    if (!(T != null || finList(s.kind).length || finList(s.mount).length || finList(s.brand).length || s.cov || s.cfOn)) return null;
    const kinds0 = finList(s.kind).map(kindTest), mounts0 = finList(s.mount), brands0 = finList(s.brand), flat = [];
    for (const [id, e, sp] of houseLenses(h)) {
      if (kinds0.length && !kinds0.some(fn => fn(sp))) continue;
      if (mounts0.length && !mounts0.some(m => sp.mounts.includes(m))) continue;
      if (brands0.length && !brands0.includes(e.it.brand || "Generic")) continue;
      if (s.cov && !((COVER[sp.cov] ?? -1) >= COVER[s.cov])) continue;
      if (cfOut(s, e.it, sp, null)) continue;
      const g = stopGap(sp, T), ranged = !!(sp.stop && stopsBetween(sp.stop[1], sp.stop[0]) > 0.34), hit = T != null && g != null && !ranged && Math.abs(g) < 0.08;
      flat.push({ id, e, sp, type: lensType(sp), pos: null, d: 0, g, hit, exact: hit, score: T == null ? 0 : g == null ? 9 : Math.abs(g) + (ranged ? 0.3 : 0), label: sp.label, ssp: sp, f0: sp.zoom ? sp.zoom[0] : sp.focals[0] });
    }
    flat.sort((a, b) => a.score - b.score || a.f0 - b.f0 || (a.e.it.name > b.e.it.name ? 1 : -1));
    return { F: null, T, list: flat, flat: true };
  }
  // lens type, mount and manufacturer each take several choices: a lens that fits any of them shows
  const kinds = finList(s.kind).map(kindTest), mounts = finList(s.mount), brands = finList(s.brand), list = [];
  for (const [id, e, sp] of houseLenses(h)) {
    if (kinds.length && !kinds.some(fn => fn(sp))) continue;
    if (mounts.length && !mounts.some(m => sp.mounts.includes(m))) continue;
    if (brands.length && !brands.includes(e.it.brand || "Generic")) continue;
    if (s.cov && !((COVER[sp.cov] ?? -1) >= COVER[s.cov])) continue;
    const type = lensType(sp), { pos, d } = focalFit(sp, F);
    if (d > Math.log(2.05)) continue;
    if (cfOut(s, e.it, sp, pos)) continue;
    // a set or zoom listed as "T1.5–T2.9" doesn't say which stop this focal length has, so it's close, never exact
    const lens = sp.per ? sp.per.find(x => x.f === pos) : null, one = lens && lens.n ? { stop: [lens.n, lens.n] } : null;
    const g = stopGap(one || sp, T), ranged = !one && !!(sp.stop && stopsBetween(sp.stop[1], sp.stop[0]) > 0.34);
    const hit = T != null && g != null && !ranged && Math.abs(g) < 0.08, exactF = d < 0.006;
    const zm = type === "zoom" || !!sp.zooms, score = d * 4 + (T == null ? 0 : g == null ? 1.2 : Math.abs(g) + (ranged ? 0.3 : 0)) + (zm ? 0.35 : 0);  // a lens in a set counts like a single prime
    list.push({ id, e, sp, type, pos, d, g, hit, exact: exactF && (T == null || hit) && !zm, score, label: one ? lens.label : sp.label, ssp: one || sp });
  }
  return { F, T, list };
}
const colKey = x => x < 20 ? Math.round(x * 2) / 2 : Math.round(x);
/* a result card: the name on one line where it fits; the stop (of this focal length, for a set) and how far it is from yours;
   format · mount · kind; a set lens by lens; product page and Add */
function finderCard(p, m, T) {
  const it = m.e.it, sp = m.sp, on = !!p.items[m.id];
  const sc = T == null || m.g == null ? "" : m.hit ? " hit" : Math.abs(m.g) <= 0.7 ? " near" : "";
  const gap = T != null && m.g != null ? gapText(m.g, m.ssp) : "";
  const pn = f => { const x = sp.per && sp.per.find(y => y.f === f); return x ? perMM(x) + "mm" : f + "mm"; };
  const meta = [m.type === "set" ? sp.zooms ? (m.pos != null ? `${pn(m.pos)} from a ${sp.zooms.length}-zoom kit` : `${sp.zooms.length}-zoom kit`) : (m.pos != null ? `${m.pos}mm from a ${sp.focals.length}-lens set` : `${sp.focals.length}-lens set`) : "", sp.cov, sp.mounts.filter(x => x !== "Other").join("/"), sp.ana ? (sp.squeeze ? sp.squeeze + " anamorphic" : "Anamorphic") : "", sp.probe ? "Probe" : sp.tilt ? "Tilt & shift" : sp.macro ? "Macro" : sp.fisheye ? "Fisheye" : ""].filter(Boolean);
  // a tap anywhere on the line opens it to everything about the lens; the link and Add stay where they are
  const open = !!(fin().rows || {})[m.id];
  const md = lensMod(it, sp), cf = md ? md.one ? modText(md) : m.pos != null && md.per ? md.per[m.pos] || "" : "" : "";
  const per = sp.per && md ? sp.per.map(x => ({ ...x, mod: md.per ? md.per[x.f] || "" : md.one ? modText(md) : "" })) : sp.per;
  if (cf) meta.push("CF\u00a0" + cf);
  const fd = frontOf(it, sp), fdHere = fd && m.pos != null && fd.fr.per && fd.fr.per[m.pos] ? +fd.fr.per[m.pos] : null;
  if (fd) meta.push(fdHere != null ? `Ø${fdHere}` : fd.text);
  const fdNeed = fd && (fdHere != null ? fdNeeds(fdHere) : fd.need);
  const facts = [["Covers", COV_LABEL[sp.cov] || sp.cov], ["Mount", sp.mounts.filter(x => x !== "Other").join(", ")],
    ["Stop", sp.label ? sp.label + (sp.per && m.type === "set" ? sp.zooms ? " (the kit)" : " (the set)" : "") : ""],
    ["Focal length", sp.zoom ? `${fmtN(sp.zoom[0])}–${fmtN(sp.zoom[1])}mm zoom` : sp.zooms ? `${sp.zooms.length} zooms, ${fmtN(sp.zooms[0][0])}–${fmtN(sp.zooms[sp.zooms.length - 1][1])}mm` : sp.per ? `${sp.focals.length} lenses, ${fmtN(sp.focals[0])}–${fmtN(sp.focals[sp.focals.length - 1])}mm` : `${fmtN(sp.focals[0])}mm`],
    ["Type", [sp.ana ? (sp.squeeze ? sp.squeeze + " anamorphic" : "Anamorphic") : "Spherical", sp.probe ? "probe" : sp.tilt ? "tilt and shift" : sp.macro ? "macro" : sp.fisheye ? "fisheye" : ""].filter(Boolean).join(", ")],
    ["Close focus", md ? md.one ? modText(md) : m.pos != null && md.per && md.per[m.pos] ? `${md.per[m.pos]} (the ${pn(m.pos)})` : md.per ? "Lens by lens, below" : "" : ""],
    ["Front diameter", fd ? (fdHere != null ? `${fdHere} mm (the ${pn(m.pos)})` : fd.words) + (fdNeed ? ` · ${MB_NEED}` : "") : ""]].filter(([, v]) => v);
  return `<li class="f-card${on ? " on" : ""}${m.exact ? " exact" : ""}${open ? " open" : ""}" data-fcard="${esc(m.id)}">
    <button class="fv-tap" type="button" data-act="fv-row" data-id="${esc(m.id)}" aria-expanded="${open}" aria-label="${open ? "Less" : "More"} about ${esc(it.name)}"></button>
    <span class="f-nm" title="${esc(it.name)}">${nameHtml(lensShortName(it, sp), "")}</span>
    <span class="f-ext">${linkHtml(it, m.e.h)}</span>
    <span class="f-stopline"><span class="f-stop${sc}">${m.label ? esc(m.label) : "Stop ?"}</span>${gap ? `<span class="f-gap${m.hit ? " hit" : ""}">${gap}</span>` : ""}<button type="button" class="f-cmp" data-act="fin-cmp" data-id="${esc(m.id)}" aria-pressed="${finCmp().includes(m.id)}" aria-label="Compare ${esc(it.name)}" title="Compare">${CMP_ICON}<span>Compare</span></button></span>
    <span class="ctl">${ctlHtml(p, m.id)}</span>
    <span class="f-meta">${meta.map(esc).join(" · ")}${fdNeed ? ` <span class="fd adapt">${MB_SHORT}</span>` : ""}</span>
    ${sp.per ? `<span class="f-per">${perHtml(per, m.pos, 2)}</span>` : ""}
    <span class="f-info"><span class="f-info-in"><span class="f-info-body">
      ${it.name !== lensShortName(it, sp) ? `<span class="f-full">${esc(it.name)}</span>` : ""}
      <dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      ${sp.per ? `<span class="f-set"><span class="f-set-h">${sp.zooms ? "Zoom by zoom" : "Lens by lens"}</span>${perTableHtml(per, m.pos)}</span>` : ""}
      ${noteOf(m.id) ? `<span class="inote">${esc(noteOf(m.id))}</span>` : ""}
    </span></span></span>
  </li>`;
}
let rulerKey = null, rulerRaf = 0;
if (typeof addEventListener === "function") addEventListener("scroll", () => {
  if (rulerRaf) return;
  rulerRaf = requestAnimationFrame(() => {
    rulerRaf = 0;
    const r = document.getElementById("fRuler"); if (!r) { rulerKey = null; return; }
    let here = null;
    for (const c of r.querySelectorAll(".f-col")) { const bx = c.getBoundingClientRect(); if (bx.top <= 28 && bx.bottom > 28) { here = c; break; } }
    const k = here ? here.dataset.col : null;
    if (k === rulerKey) return;
    rulerKey = k;
    r.querySelectorAll(".f-col.here").forEach(c => c.classList.remove("here")); if (here) here.classList.add("here");
  });
}, { passive: true });
/* a long column: the makers in it, one tap to see only theirs */
function narrowHtml(ms) {
  const n = new Map(); for (const m of ms) { const b = m.e.it.brand || "Generic"; n.set(b, (n.get(b) || 0) + 1); }
  const top = [...n].sort((a, b) => b[1] - a[1]).slice(0, 6);
  return `<div class="f-narrow"><span>Or see one maker</span><div class="f-narrow-chips">${top.map(([b, c]) => `<button class="chip" type="button" data-act="fin-narrow" data-b="${esc(b)}">${esc(b)} <span class="num">${c}</span></button>`).join("")}</div></div>`;
}
function finderResults(p, h) {
  const r = finderMatches(h);
  if (!r) return `<p class="f-none">Type a focal length to start, for example 50. Or pick a stop, type, mount or manufacturer.</p>`;
  if (r.flat) {
    const lim = 8 + 8 * (fin().more.flat || 0), left = r.list.length - lim, nHit = r.list.filter(m => m.hit).length;
    if (!r.list.length) return `<p class="f-none">No lenses at ${esc(h.name)} with these filters.</p>`;
    return `<div class="f-sum"><span>${r.T != null ? `<b>${nHit}</b> exact · <b>${r.list.length - nHit}</b> other` : `<b>${r.list.length}</b> lens${r.list.length === 1 ? "" : "es"}`}</span></div>
      <div class="fv f-flatv"><ul class="f-cards">${r.list.slice(0, lim).map(m => finderCard(p, m, r.T)).join("")}</ul></div>
      ${left > 0 ? `<button class="f-more" type="button" data-act="fin-more" data-mm="flat">Show ${Math.min(8, left)} more <span>· ${left} left</span></button>` : ""}`;
  }
  const { F, T, list } = r, ck = colKey(F), by = new Map([[ck, []]]);
  for (const m of list) { const k = colKey(m.pos); if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
  let keys = [...by.keys()].sort((a, b) => a - b);
  const ci = keys.indexOf(ck); keys = keys.slice(Math.max(0, ci - 4), ci + 6);
  // best first; where matches are as good, single primes and lenses from sets take turns
  const mix = ms => { ms.sort((a, b) => a.score - b.score); const n = {}; for (const m of ms) m.rk = n[m.type] = (n[m.type] ?? -1) + 1; return ms.sort((a, b) => Math.round(a.score * 20) - Math.round(b.score * 20) || a.rk - b.rk || (a.type === "set") - (b.type === "set")); };
  for (const k of keys) mix(by.get(k));
  const shown = keys.flatMap(k => by.get(k)), nExact = shown.filter(m => m.exact).length;
  if (!shown.length) return `<p class="f-none">No lenses between ${fmtN(F / 2)} and ${fmtN(F * 2)}mm at ${esc(h.name)} with these filters.</p>`;
  // a ruler down the left: shorter at the top, longer further down; your focal length open, the others one line each until you open them
  const mo = fin().more;
  // your focal length comes first, right under the search; the shorter ones fold into one line above it until you open them
  const shorter = keys.filter(k => k < ck), nShort = shorter.reduce((a, k) => a + by.get(k).length, 0);
  // open, the same spot on the summary line holds just the orange chevron that folds them back
  const unfold = shorter.length && mo.short ? `<button class="f-fold-up" type="button" data-act="fin-short" aria-expanded="true" aria-label="Fold the shorter lenses, ${fmtN(shorter[0])} to ${fmtN(shorter[shorter.length - 1])}mm">${CHEV}</button>` : "";
  // folded, the shorter ones are a small button on the summary line, so your focal length sits right under the search
  const fold = shorter.length && !mo.short ? `<button class="f-fold-btn" type="button" data-act="fin-short" aria-expanded="false" aria-label="Show shorter lenses, ${fmtN(shorter[0])} to ${fmtN(shorter[shorter.length - 1])}mm">↑ ${fmtN(shorter[0])}–${fmtN(shorter[shorter.length - 1])}mm <span>${nShort}</span>${CHEV}</button>` : "";
  const cols = keys.filter(k => !(fold && k < ck)).map(k => {
    const ms = by.get(k), center = k === ck, open = center || !!mo["o" + k];
    const lim = (center ? 5 : 3) + 5 * (mo[k] || 0), left = ms.length - lim;
    const diff = center ? (ms.some(m => m.exact) ? "Exact" : "Your search") : `${k < F ? "−" : "+"}${fmtN(Math.abs(k - F))}mm`;
    const count = ms.length ? `${ms.length} lens${ms.length === 1 ? "" : "es"}` : "none";
    return `<section class="f-col${center ? " center" : ""}${open ? " open" : ""}" data-col="${k}" aria-label="${fmtN(k)}mm">
      <span class="fv-mark" aria-hidden="true"><b>${fmtN(k)}</b><small>mm</small></span>
      <div class="fv-body">
        <button class="fv-head" type="button" data-act="fv-toggle" data-mm="${k}" aria-expanded="${open}"${center ? " disabled" : ""}><span class="fv-diff">${diff}</span><span class="fv-n">${count}</span>${center ? "" : CHEV}</button>
        ${open ? (ms.length ? `<ul class="f-cards">${ms.slice(0, lim).map(m => finderCard(p, m, T)).join("")}</ul>` : `<p class="f-none">No ${fmtN(F)}mm${T ? " T" + fmtN(T) : ""} with these filters. The closest are just above and below.</p>`) : ""}
        ${open && left > 0 ? `<button class="f-more" type="button" data-act="fin-more" data-mm="${k}">Show ${Math.min(5, left)} more <span>· ${left} left at ${fmtN(k)}mm</span></button>` : ""}
        ${center && left > 5 && !fin().brand ? narrowHtml(ms) : ""}
      </div>
    </section>`;
  }).join("");
  return `<div class="f-sum"><span><b>${nExact}</b> exact · <b>${shown.length - nExact}</b> close</span>${fold}${unfold}</div>
    <div class="fv" id="fRuler" role="region" aria-label="Lenses by focal length: shorter at the top, longer further down">${cols}</div>`;
}
/* Compare: lenses ticked in the results, side by side, row by row (house, covers, mount, stop, focal length, type, close focus, front),
   the best of each row marked; a set's lenses and the singles at the same focal lengths on one line each. Add one to the list from there */
const CMP_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/></svg>`;
const finCmp = () => { const s = fin(); return Array.isArray(s.cmp) ? s.cmp : (s.cmp = []); };
const cmpBarHtml = () => { const n = finCmp().length; return n ? `<div class="f-cmpbar" id="fCmpBar"><span>${CMP_ICON}<b class="num">${n}</b> to compare${n < 2 ? " · tick one more" : ""}</span><button type="button" class="btn sm" data-act="fin-cmp-clear">Clear</button><button type="button" class="btn primary sm" data-act="fin-cmp-open"${n < 2 ? " disabled" : ""}>Compare</button></div>` : ""; };
function finCmpSheet() {
  const p = cur(), ids = finCmp().filter(id => ITEM.has(id)); if (ids.length < 2) { closeModal(); return; }
  const L = ids.map(id => { const e = ITEM.get(id), sp = lensSpec(e.it, e.s.id); return { id, e, sp, md: sp ? lensMod(e.it, sp) : null, fd: sp ? frontOf(e.it, sp) : null }; }).filter(x => x.sp), n = L.length;
  const best = (vals, low) => { const nums = vals.map(v => v == null ? null : +v); const ok = nums.filter(v => v != null && !isNaN(v)); if (ok.length < 2) return -1; const b = low ? Math.min(...ok) : Math.max(...ok); return nums.filter(v => v === b).length === ok.length ? -1 : b; };
  const cell = (a, s, on) => `<td${on ? ' class="best"' : ""}>${a ? `<span class="cv">${a}</span>` : `<span class="na">—</span>`}${s ? `<span class="s">${s}</span>` : ""}</td>`;
  const stopN = x => x.sp.stop ? x.sp.stop[0] : null, cfMin = x => { const v = x.md ? (x.md.one ? [cfInches(x.md.one)] : Object.values(x.md.per || {}).map(cfInches)) : []; const k = v.filter(y => y != null); return k.length ? Math.min(...k) : null; };
  const bS = best(L.map(stopN), true), bC = best(L.map(cfMin), true), bV = best(L.map(x => COVER[x.sp.cov] ?? null), false);
  const focalTxt = sp => sp.zoom ? `${fmtN(sp.zoom[0])}–${fmtN(sp.zoom[1])}mm zoom` : sp.zooms ? `${sp.zooms.length} zooms` : sp.per ? `${sp.focals.length} lenses, ${fmtN(sp.focals[0])}–${fmtN(sp.focals[sp.focals.length - 1])}mm` : `${fmtN(sp.focals[0])}mm`;
  const rows = [
    ["Rental house", x => cell(esc(x.e.h.name))],
    ["Covers", x => cell(esc(COV_LABEL[x.sp.cov] || x.sp.cov || ""), "", bV >= 0 && COVER[x.sp.cov] === bV)],
    ["Mount", x => cell(esc(x.sp.mounts.filter(y => y !== "Other").join(", ")))],
    ["Stop", x => cell(esc(x.sp.label || ""), x.sp.per && x.sp.stop && x.sp.stop[0] !== x.sp.stop[1] ? "lens by lens below" : "", bS >= 0 && stopN(x) === bS)],
    ["Focal length", x => cell(esc(focalTxt(x.sp)))],
    ["Type", x => cell(esc([x.sp.ana ? (x.sp.squeeze ? x.sp.squeeze + " anamorphic" : "Anamorphic") : "Spherical", x.sp.probe ? "probe" : x.sp.macro ? "macro" : ""].filter(Boolean).join(", ")))],
    ["Close focus", x => cell(esc(x.md ? x.md.one ? modText(x.md) : "lens by lens below" : ""), "", bC >= 0 && cfMin(x) === bC)],
    ["Front diameter", x => cell(x.fd ? esc(x.fd.words.replace(/;.*$/, "")) : "", x.fd && x.fd.need ? MB_SHORT : "", false)]];
  // lens by lens: every focal length any of them has, each on its own line (a set's lens, a prime, a zoom covering it)
  const fs = [...new Set(L.flatMap(x => x.sp.zoom ? [] : x.sp.focals || []))].sort((a, b) => a - b).slice(0, 24);
  const at = (x, f) => { const sp = x.sp; if (sp.zoom) return null;
    if (sp.per) { const q = sp.per.find(y => y.f === f); if (!q) return null; return { t: q.label || sp.label || "", cf: x.md && x.md.per ? x.md.per[f] || "" : "", fd: x.fd && x.fd.fr.per ? x.fd.fr.per[f] || "" : "" }; }
    return sp.focals && sp.focals[0] === f ? { t: sp.label || "", cf: x.md && x.md.one || "", fd: x.fd && x.fd.fr.one || "" } : null; };
  const perRows = fs.length && L.some(x => x.sp.per) ? fs.map(f => { const v = L.map(x => at(x, f)), bt = best(v.map(y => y && y.t ? parseFloat(y.t.replace(/^[^\d]*/, "")) : null), true);
    return `<tr class="band"><th colspan="${n}" scope="colgroup">${fmtN(f)}mm</th></tr><tr>${v.map(y => y ? cell(esc(y.t || "–"), esc([y.cf && "CF " + y.cf, y.fd && "Ø" + y.fd].filter(Boolean).join(" · ")), bt >= 0 && parseFloat((y.t || "").replace(/^[^\d]*/, "")) === bt) : cell("")).join("")}</tr>`; }).join("") : "";
  const head = x => { const on = p && p.items[x.id] ? lineQty(p.items[x.id]) : 0;
    return `<th scope="col"><div class="fc-h"><span class="md">${esc(lensShortName(x.e.it, x.sp))}</span><button type="button" class="iconbtn sm fc-x" data-act="fin-cmp-del" data-id="${esc(x.id)}" aria-label="Take ${esc(x.e.it.name)} out of the comparison">×</button></div>
      ${p && !p.browse ? `<button type="button" class="btn sm fc-add${on ? " on" : ""}" data-act="fin-cmp-add" data-id="${esc(x.id)}">${on ? `On the list · ${on}` : "+ Add"}</button>` : ""}</th>`; };
  showModal(`<div class="sheet fc-sheet"><div class="cs-head"><h3 class="plain">Compare ${n} lenses</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    <div class="cmp-wrap"><table class="cmp fcmp" style="--n:${n}"><thead><tr>${L.map(head).join("")}</tr></thead>
      <tbody>${rows.map(([label, f]) => `<tr class="band"><th colspan="${n}" scope="colgroup">${label}</th></tr><tr>${L.map(f).join("")}</tr>`).join("")}
      ${perRows ? `<tr class="band sec"><th colspan="${n}" scope="colgroup">Lens by lens · stop · close focus · front</th></tr>${perRows}` : ""}</tbody></table></div>
    <p class="hint">${n > 2 ? "Swipe sideways for the others. " : ""}Marked: the best of the row (fastest stop, closest focus, biggest coverage).</p></div>`);
}
function finderHtml(p, h) {
  const s = fin(), lens = h.categories.find(c => c.id === "lenses"), all = houseLenses(h);
  const count = fn => all.filter(([, , sp]) => fn(sp)).length;
  const sel = (key, v) => (v ? finList(s[key]).includes(v) : !finList(s[key]).length) ? " selected" : "";
  // under a heading the choices are short (All, Prime lenses, Zoom lenses); the field shows the full name
  const short = l => l.replace(/^All (spherical|anamorphic)$/i, "All").replace(/^(Spherical|Anamorphic) primes$/i, "Prime lenses").replace(/^(Spherical|Anamorphic) zooms$/i, "Zoom lenses");
  const kinds = `<option value=""${sel("kind", "")}>Any lens (${all.length})</option>` + KINDS.map(([grp, opts]) => `<optgroup label="${grp}">${opts.map(([k, label, fn]) => { const n = count(fn); return n || finList(s.kind).includes(k) ? `<option value="${k}" data-full="${esc(label)}"${sel("kind", k)}>${esc(short(label))} (${n})</option>` : ""; }).join("")}</optgroup>`).join("");
  const mounts = `<option value=""${sel("mount", "")}>Any mount</option>` + MOUNTS.map(([k, label]) => { const n = count(sp => sp.mounts.includes(k)); return n || finList(s.mount).includes(k) ? `<option value="${k}"${sel("mount", k)}>${esc(label)} (${n})</option>` : ""; }).join("");
  const bn = new Map(); for (const [, e] of all) bn.set(e.it.brand || "Generic", (bn.get(e.it.brand || "Generic") || 0) + 1);
  const brandOpts = `<option value=""${sel("brand", "")}>Any manufacturer</option>` + [...bn.entries()].sort((a, b) => brandSort(a[0], b[0])).map(([b, n]) => `<option value="${esc(b)}"${sel("brand", b)}>${esc(b)} (${n})</option>`).join("");
  const covs = [["", "Any format"], ["S16", "S16 and up"], ["S35", "S35 and up"], ["FF", "FF and up"], ["LF", "Large format"]].map(([k, label]) => `<option value="${k}"${sel("cov", k)}>${label}</option>`).join("");
  return `<div class="pad finder" style="--tape: ${lens ? catTape(lens) : "var(--pal-amber)"}">
    <div class="f-head"><div><h3 class="f-title">${tapeIcon("lenses")}Find a lens</h3><p class="hint">Your focal length opens first. Shorter lenses sit above it on the ruler, longer ones below.</p></div>
      <button class="btn sm" type="button" data-act="fin-close">Done</button></div>
    <div class="f-form">
      <div class="f-fields">
        <label class="f-field"><span>Focal length</span><span class="f-inp"><input data-fin="f" type="text" inputmode="decimal" autocomplete="off" value="${esc(s.f)}" placeholder="Any" aria-label="Focal length in mm"><i>mm</i></span></label>
        <label class="f-field"><span>Stop</span><span class="f-inp"><input data-fin="t" type="text" inputmode="decimal" autocomplete="off" value="${esc(s.t)}" placeholder="Any" aria-label="Stop, T or f"></span></label>
      </div>
      <div class="f-fields">
        <label class="f-field${s.kind ? " set" : ""}"><span>Lens type</span><select data-fin="kind" multiple>${kinds}</select></label>
        <label class="f-field${s.brand ? " set" : ""}"><span>Manufacturer</span><select data-fin="brand" multiple data-search="Search manufacturers">${brandOpts}</select></label>
      </div>
      <div class="f-fields">
        <label class="f-field${s.mount ? " set" : ""}"><span>Mount</span><select data-fin="mount" multiple>${mounts}</select></label>
        <label class="f-field${s.cov ? " set" : ""}"><span>Covers</span><select data-fin="cov">${covs}</select></label>
      </div>
      ${cfRowHtml(s)}
    </div>
    <div id="fRes" class="f-res">${finderResults(p, h)}</div>
    ${cmpBarHtml()}
  </div>`;
}
/* the close focus row: a switch; on, a slider of "up to" distances with a few marks under it */
function cfRowHtml(s) {
  const i = Math.max(0, CF_STEPS.indexOf(s.cfIn)), n = CF_STEPS.length - 1, at = k => (CF_STEPS.indexOf(k) / n * 100).toFixed(1) + "%";
  return `<div class="f-cf${s.cfOn ? " on" : ""}">
    <div class="cf-top"><span class="cf-lab" id="cfLab">Close focus</span><span class="cf-val" id="cfVal">${s.cfOn ? "up to " + inTxt(s.cfIn) : "Any"}</span>
      <button type="button" class="cf-sw" role="switch" aria-checked="${!!s.cfOn}" aria-labelledby="cfLab" data-act="fin-cf"></button></div>
    ${s.cfOn ? `<input class="cf-range" type="range" min="0" max="${n}" step="1" value="${i}" data-fin-cf aria-labelledby="cfLab" aria-valuetext="up to ${inTxt(s.cfIn).replace(/"/g, "&quot;")}" style="--p:${(i / n * 100).toFixed(1)}%">
      <div class="cf-ticks" aria-hidden="true">${[6, 12, 18, 24, 36, 60].map(k => `<span style="left:${at(k)}">${k === 60 ? "5'" : inTxt(k)}</span>`).join("")}</div>` : ""}
  </div>`;
}
/* the lens search's manufacturer: a list with a search field on top */
function finBrandDialog() {
  const p = cur(), h = p && houseById(p.houseId); if (!h) return;
  const bn = new Map(); for (const [, e] of houseLenses(h)) bn.set(e.it.brand || "Generic", (bn.get(e.it.brand || "Generic") || 0) + 1);
  const cur0 = fin().brand || "";
  const row = (b, label, n) => `<li data-b="${esc(norm(label))}"><button type="button" data-act="fin-brand-pick" data-b="${esc(b)}" aria-pressed="${b === cur0}"><span>${esc(label)}</span>${n != null ? `<span class="num">${n}</span>` : ""}</button></li>`;
  showModal(`<div class="bpick"><h3 class="plain">Manufacturer</h3>
    <label class="search" for="bq"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg><input id="bq" type="search" placeholder="Search manufacturers" autocomplete="off" aria-label="Search manufacturers"></label>
    <ul class="bp-list" id="bpList">${row("", "Any manufacturer", null)}${[...bn.entries()].sort((a, b) => brandSort(a[0], b[0])).map(([b, n]) => row(b, b, n)).join("")}</ul>
    <p class="hint" id="bpNone" hidden>No manufacturer by that name.</p>
    <div class="modal-actions"><button class="btn" type="button" data-act="modal-close">Cancel</button></div></div>`);
  document.getElementById("bq")?.focus();
}
let cfRaf = 0;
function centerFinder() { const r = document.getElementById("fRuler"); if (r) r.dataset.c = "1"; }  // the ruler runs down the page now: nothing to center
function refreshFinder(keepKey) {
  const p = cur(), el = document.getElementById("fRes"); if (!p || !el) return;
  el.innerHTML = finderResults(p, houseById(p.houseId));
  centerFinder(keepKey);
}
/* a search like "50mm t1.9" offers the finder */
function parseLensQuery(q) {
  const m = String(q).match(/(\d{1,3}(?:[.,]\d)?)\s*mm\b/i); if (!m) return null;
  const t = String(q).match(/\b[tf]\s*\/?\s*(\d{1,2}(?:[.,]\d)?)\b/i);
  return { f: m[1].replace(",", "."), t: t ? t[1].replace(",", ".") : "" };
}

function refreshRows(p, ids) {
  for (const id of new Set(ids)) {
    const e = ITEM.get(id);
    document.querySelectorAll(`[data-row="${CSS.escape(id)}"]`).forEach(row => {
      if (!e) return;
      const tmp = document.createElement("ul"); tmp.innerHTML = rowHtml(p, e.it, norm(app.q.trim()));
      row.replaceWith(tmp.firstElementChild);
    });
    if (e) {
      const bk = grpOf(e.it, e.s);
      const cv = x => x.it.lens && COV_ORDER.includes(x.it.lens.coverage) ? x.it.lens.coverage : "";
      const keys = [[e.c.id, x => x.c.id === e.c.id], [e.s.key, x => x.s === e.s],
        [e.s.key + "/" + bk, x => x.s === e.s && grpOf(x.it, x.s) === bk], [e.s.key + "#" + (cv(e) || "other"), x => x.s === e.s && cv(x) === cv(e)]];
      for (const [k, pred] of keys) {
        const el = document.querySelector(`[data-sel="${CSS.escape(k)}"]`);
        if (el) { const n = selCount(p, x => x.h.id === e.h.id && pred(x)); el.textContent = n; el.hidden = !n; }
      }
    }
  }
  for (const id of new Set(ids)) document.querySelectorAll(`[data-fcard="${CSS.escape(id)}"]`).forEach(card => {
    card.classList.toggle("on", !!p.items[id]); const c = card.querySelector(".ctl"); if (c) c.innerHTML = ctlHtml(p, id);
  });
  const t = totals(p);
  const set = (sel, v) => { const el = document.getElementById(sel); if (el) el.textContent = v; };
  const tc = document.getElementById("tabCount"), was = tc ? parseInt(tc.textContent, 10) || 0 : 0;
  set("dockLines", t.lines); set("dockPcs", t.pcs); set("tabCount", t.lines || "");
  if (tc && t.lines > was) replay(tc, "bump");
}
/* touch feedback on phones that can vibrate (Android): a short tap on every press, a pattern when something is added,
   removed or needs a look, and a tiny tick as the lens ruler passes each focal length. Off in Settings. */
const HAPTIC = { tap: 8, tick: 5, hold: 10, add: [10, 35, 12], warn: [18, 60, 18], done: [8, 45, 18] };
const canBuzz = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
function buzz(kind) { if (app.settings.haptics === false || !canBuzz()) return; try { navigator.vibrate(HAPTIC[kind] || 8); } catch (e) {} }
/* restart a short CSS animation on an element */
function replay(el, cls) { if (!el || !el.classList) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function popQty(kind, id, f) { if (typeof document === "undefined") return; document.querySelectorAll(`[data-${kind}qty="${CSS.escape(id)}"]${f ? `[data-f="${f}"]` : ""}`).forEach(el => replay(el, "pop")); }

/* ----- edit dialogs ----- */
function optList(pairs, sel) { return pairs.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? "selected" : ""}>${esc(t)}</option>`).join(""); }
/* group choices for a subcategory key ("" = a subcategory about to be made); ownMode adds "Same as brand" */
function groupOpts(h, skey, sel, ownMode) {
  const sub = skey ? subByKey(h, skey) : null;
  const brandOpt = !(sub && sub.groupBy) ? `<option value="__brand" ${sel === "__brand" ? "selected" : ""}>Same as manufacturer</option>` : `<option value="${NOFOLDER}" ${sel === NOFOLDER || sel === "" ? "selected" : ""}>No folder (straight in the subcategory)</option>`;
  if (!sub) return brandOpt + `<option value="__new">New group…</option>`;
  const gs = groupsOf(h, sub);
  if (sel && sel !== "__brand" && sel !== NOFOLDER && !gs.includes(sel)) gs.unshift(sel);
  return brandOpt + optList(gs.map(g => [g, pathLabel(h, skey, g)]), sel) + `<option value="__new">${sub.groupBy ? "+ New folder…" : "New group…"}</option>`;
}
const NEW_CAT = `<option value="__new">+ New category…</option>`, NEW_SUB = `<option value="__new">+ New subcategory…</option>`;
const catOptions = (h, sel) => (sel === "__new" ? NEW_CAT.replace('">', '" selected>') : NEW_CAT) + `<optgroup label="Existing categories">${optList(h.categories.map(c => [c.id, c.name]), sel)}</optgroup>`;
const subOptions = (c, sel) => c
  ? optList([[c.direct.key, "None (directly in " + c.name + ")"], ...c.subcategories.map(s => [s.key, s.name])], sel) + (sel === "__new" ? NEW_SUB.replace('">', '" selected>') : NEW_SUB)
  : optList([["__none", "None"]], sel) + (sel === "__new" ? NEW_SUB.replace('">', '" selected>') : NEW_SUB);
const isDirect = v => v === "__none" || /\/_$/.test(v || "");
/* a category or subcategory typed by name: reuse one with the same name, or create it. Both return the subcategory key. */
function ensureCategory(h, name, subName, section) {
  const ex = h.categories.find(c => norm(c.name) === norm(name));
  if (ex) return [ex.id, subName ? ensureSub(h, ex.id, subName, section) : ex.id + "/_"];
  return addCategory(h, name, subName, section);
}
function ensureSub(h, cid, name, section) {
  const c = h.categories.find(x => x.id === cid);
  const ex = c && c.subcategories.find(s => norm(s.name) === norm(name));
  return ex ? ex.key : addSubcategory(h, cid, name, section);
}
/* the item dialog: edit a rental house item, edit one of the user's own, or make a new one (id null) at presetKey */
function catEditDialog(h, id, presetKey, opts = {}) {
  const e = id ? ITEM.get(id) : null;
  if (id && !e) return;
  const mode = !e ? "new" : e.it.own ? "own" : "base";
  const base = e ? BITEM.get(id) : null, own = mode === "own" ? ownItem(h, id) : null;
  const [pc, ps, pg] = presetKey ? splitKey(presetKey) : ["", "", ""];  // a folder's key has a third part: the folder
  let sub = e ? e.s : presetKey ? subByKey(h, pc + "/" + ps) : null;
  if (!sub) { const c0 = h.categories.find(c => c.id === app.cat && c.subcategories.length) || h.categories.find(c => c.subcategories.length); sub = c0.subcategories[0]; }
  const cat = catOfSub(h, sub), [hc, hs] = splitKey(sub.key);
  const gsel = mode === "base" ? (!sub.groupBy && grpOf(e.it, e.s) === e.it.brand ? "__brand" : grpOf(e.it, e.s)) : own && own.g ? own.g : pg && sub === subByKey(h, pc + "/" + ps) ? pg : sub.groupBy ? defaultGroup({}, sub, h) : "__brand";
  const sec = e ? e.it.section : opts.addTo || typicalSection(h, hc, hs, "accessories");
  const secs = optList(allSections().map(s => [s.id, secName(s.id)]), sec);
  const hint = mode === "base" ? `On the ${esc(h.name)} site: ${esc(base.site_name || base.name)}${base.sku ? ` · SKU ${esc(base.sku)}` : ""}`
    : mode === "own" ? "" : opts.addTo ? `It goes on the Camera List, and into ${esc(h.name)}'s catalog for next time. Check where it should live.` : `Added to ${esc(h.name)}'s catalog for you. Add it to any list like other items.`;
  const dupBtn = mode !== "new" ? `<button class="btn" type="button" data-act="cat-item-dup" data-id="${esc(id)}">Duplicate</button>` : "";
  const actions = mode === "base" ? `<button class="btn danger" type="button" data-act="cat-item-remove" data-id="${esc(id)}">Remove from catalog</button>` + dupBtn
    : mode === "own" ? `<button class="btn danger" type="button" data-act="cat-item-delete" data-id="${esc(id)}">Delete item</button>` + dupBtn
    : opts.addTo ? `<button class="btn ghost" type="button" data-act="ci-listonly" data-to="${esc(opts.addTo)}">Only on this list</button>` : "";
  const resetBtn = mode === "base" && e.it.edited ? `<div class="more-acts"><button class="btn ghost" type="button" data-act="cat-item-reset" data-id="${esc(id)}">Undo edits</button></div>` : "";
  const brands = [...new Set([...ITEM.values()].filter(x => x.h === h).map(x => x.it.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  // a lens (or anything going into a lens category): its technical details, folded
  const lensy = !!(e && e.it.lens) || lnIsLensCat(h, cat.id);
  lnDraft = lnFromItem(e ? e.it : null, e ? e.s.id : sub.id);
  if (mode === "base") { const ov = (peekEdits(h.id).items || {})[id]; lnDraft._base = !!(ov && ov.lens); lnDraft._orig = base; lnDraft._sub = e.s.id; }
  const lnBox = `<details class="more ln-box" id="lnBox"${lensy ? "" : " hidden"}><summary>Technical details${CHEV}</summary><div class="more-in" id="lnIn">${lnHtml()}</div></details>`;
  showModal(`<datalist id="ci-brands">${brands.map(b => `<option value="${esc(b)}"></option>`).join("")}</datalist><form class="form dialog" id="catItemForm" data-id="${esc(id || "")}" data-mode="${mode}"${opts.addTo ? ` data-addto="${esc(opts.addTo)}"` : ""}${opts.fromFav ? ` data-fromfav="${esc(opts.fromFav)}"` : ""}${opts.fromLine ? ` data-fromline="${esc(opts.fromLine)}"` : ""}${opts.fromName ? ` data-fromname="${esc(opts.fromName)}" data-fromsec="${esc(opts.fromSec || "")}"` : ""} autocomplete="off">
    <h3 class="plain">${mode === "new" ? opts.addTo ? "Add to the list and the catalog" : "New item" : "Edit item"}</h3>
    <div class="field"><label for="ci-name">Name</label><input id="ci-name" name="name" maxlength="160" value="${esc(e ? e.it.name : opts.name || "")}" required>
      ${hint ? `<span class="hint">${hint}</span>` : ""}</div>
    <div class="field"><label for="ci-brand">Manufacturer</label><input id="ci-brand" name="brand" maxlength="60" value="${esc(mode === "base" ? e.it.brand || "" : own && own.brand || opts.brand || "")}"${mode === "base" ? "" : ` placeholder="Optional"`} list="ci-brands"></div>
    <div class="row2">
      <div class="field"><label for="ci-c">Category</label><select id="ci-c" name="c">${catOptions(h, cat.id)}</select>
        <input id="ci-cnew" name="cnew" maxlength="60" placeholder="New category name" aria-label="New category name" hidden></div>
      <div class="field"><label for="ci-s">Subcategory</label><select id="ci-s" name="s">${subOptions(cat, sub.key)}</select>
        <input id="ci-snew" name="snew" maxlength="60" placeholder="New subcategory name" aria-label="New subcategory name" value="General" hidden></div>
    </div>
    <div class="field" id="ci-gfield"${sub.groupBy ? "" : " hidden"}><label for="ci-g">Folder</label><select id="ci-g" name="g">${groupOpts(h, sub.key, gsel, mode !== "base")}</select>
      <input id="ci-gnew" name="gnew" maxlength="60" placeholder="New folder name" aria-label="New folder name" hidden></div>
    ${lnBox}
    <details class="more"><summary>More${CHEV}</summary><div class="more-in">
      ${opts.addTo ? "" : `<div class="field"><label for="ci-note">Note</label><textarea id="ci-note" name="note" rows="2" maxlength="300" placeholder="Only you see it, in the catalog. Not added to the Camera List.">${esc(id ? noteOf(id) : "")}</textarea></div>`}
      ${opts.addTo ? "" : `<div class="field"><label for="ci-sku">SKU</label><input id="ci-sku" name="sku" maxlength="40" value="${esc(mode === "base" ? e.it.sku || "" : own && own.sku || "")}" placeholder="Optional"></div>`}
      ${mode !== "base" && !opts.addTo ? `<div class="field"><label for="ci-url">Link</label><input id="ci-url" name="url" type="url" inputmode="url" maxlength="500" value="${esc(own && own.url || "")}" placeholder="Optional: the product page"></div>` : ""}
      <input type="hidden" id="ci-sec" name="section" value="${esc(sec)}">
      ${resetBtn}
    </div></details>
    ${mode === "new" ? `<div class="modal-actions">${actions}<span class="grow"></span>
      <button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Add item</button></div>`
    : `<div class="modal-actions quad">${actions}<button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save</button></div>`}
  </form>`);
  if (opts.addTo) { document.getElementById("ci-s")?.focus({ preventScroll: true }); const card = document.querySelector("#modal .modal-card"); if (card) card.scrollTop = 0; }
  else document.getElementById("ci-name")?.focus();
}
/* ---------- a lens's technical details: what the app knows of it (covers, mount, type, squeeze, stop, focal length, close focus,
   front diameter), shown and corrected in its Edit item sheet; a set lens by lens. A catalog lens keeps the change as the user's own
   over the catalog's (with a way back); a lens made by hand keeps it as its own. "Fill from the name" reads the name: the details typed
   into it go to their fields, the name is left as the lens and its focal length; what the name doesn't say comes from its series in
   either catalog. What can't be known stays empty ---------- */
const LN_COVS = [["", "Not set"], ["S16", "Super 16"], ["MFT", "MFT"], ["APS-C", "APS-C"], ["S35", "Super 35"], ["FF", "Full frame"], ["LF", "Large format"], ["MF", "Medium format"], ["2/3", "2/3\" B4"]];
const LN_MOUNTS = ["PL", "LPL", "EF", "RF", "E", "L", "M", "MFT", "G", "DL", "B4"];
const LN_SQ = ["1.25x", "1.3x", "1.33x", "1.5x", "1.6x", "1.65x", "1.8x", "2x"];
let lnDraft = null;
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("input", e => { const t = e.target; if (t && t.dataset && (t.dataset.ln || t.dataset.lnr) && t.tagName === "INPUT") lnInput(t); });
const lnIsLensCat = (h, cid) => cid === "lenses" || !!(h && (h.categories.find(c => c.id === cid) || {}).name && /lens/i.test(h.categories.find(c => c.id === cid).name));
// a close focus as typed (1.5m, 35 cm, 4', 1'2", 14") → feet and inches, as the makers mark them
function cfNorm(v) {
  v = String(v || "").trim().replace(/,/g, "."); if (!v) return "";
  let m = /^(\d+(?:\.\d+)?)\s*(m|cm|mm)$/i.exec(v);
  if (m) { const inch = Math.round(+m[1] * ({ m: 1, cm: .01, mm: .001 })[m[2].toLowerCase()] / 0.0254); return inch >= 12 ? `${Math.floor(inch / 12)}'${inch % 12 ? inch % 12 + '"' : ""}` : `${inch}"`; }
  m = /^(\d+)\s*'\s*(?:(\d+(?:\.\d+)?)\s*"?)?$/.exec(v); if (m) return `${m[1]}'${m[2] && +m[2] ? m[2] + '"' : ""}`;
  m = /^(\d+(?:\.\d+)?)\s*(?:"|in|inch)$/i.exec(v); if (m) { const inch = Math.round(+m[1]); return inch >= 12 ? `${Math.floor(inch / 12)}'${inch % 12 ? inch % 12 + '"' : ""}` : `${inch}"`; }
  return v.slice(0, 12);
}
const stopNorm = v => { v = String(v || "").trim(); if (!v) return ""; const m = /^(?:(t)|f\s*\/?)?\s*(\d{1,2}(?:\.\d{1,2})?)(?:\s*[-–]\s*(?:t|f\s*\/?)?\s*(\d{1,2}(?:\.\d{1,2})?))?$/i.exec(v); if (!m) return v.slice(0, 16);
  const pre = /^f/i.test(v) ? "f/" : "T"; return pre + m[2] + (m[3] ? "–" + pre + m[3] : ""); };
const sqNorm = v => { const n = parseFloat(String(v || "").replace(/^x/i, "")); return n >= 1.1 && n <= 2.2 ? String(Math.round(n * 100) / 100) + "x" : ""; };
const fdNorm = v => { const n = parseInt(String(v || "").replace(/[^\d]/g, ""), 10); return n >= 30 && n <= 300 ? String(n) : ""; };
/* the name, read: { name (without the details), focal, zoom, set, stop, cov, mounts, cf, fd, squeeze, ana } */
const LN_COV_WORDS = [[/^(s35|super ?35)$/i, "S35"], [/^(s16|super ?16)$/i, "S16"], [/^(ff|full[- ]?frame|vv|vistavision)$/i, "FF"], [/^(lf|large[- ]?format)$/i, "LF"], [/^aps-?c$/i, "APS-C"], [/^(mf|medium[- ]?format)$/i, "MF"], [/^2\/3"?$/i, "2/3"]];
const LN_MOUNT_WORDS = { pl: "PL", lpl: "LPL", ef: "EF", rf: "RF", e: "E", "e-mount": "E", fe: "E", l: "L", "l-mount": "L", m: "M", "m-mount": "M", mft: "MFT", "m4/3": "MFT", g: "G", "g-mount": "G", gfx: "G", dl: "DL", b4: "B4" };
function lensParse(name) {
  let s = " " + String(name || "").replace(/\s+/g, " ") + " "; const got = { mounts: [] };
  const cut = re => { const m = re.exec(s); if (m) s = s.slice(0, m.index) + " " + s.slice(m.index + m[0].length); return m; };
  let m;
  if ((m = cut(/\s(?:front(?:\s+diameter)?|ø|Ø|fd)\s*:?\s*(\d{2,3})\s*(?:mm)?(?=\s)/i))) got.fd = fdNorm(m[1]);
  if ((m = cut(/\s(?:cf|mod|close\s+focus|min(?:imum)?\s+focus)\s*:?\s*(\d+(?:[.,]\d+)?\s*(?:m|cm)|\d+\s*'\s*(?:\d+(?:\.\d+)?\s*")?|\d+(?:\.\d+)?\s*")(?=\s)/i))) got.cf = cfNorm(m[1]);
  const anaWord = /\s(anamorphic|ana)(?=\s)/i.test(s);
  if ((m = /\s(?:x\s?(\d(?:\.\d{1,2})?)|(\d(?:\.\d{1,2})?)\s?x)(?:\s+squeeze)?(?=\s)/i.exec(s))) { const raw = m[1] || m[2], v = sqNorm(raw); if (v && (anaWord || /\./.test(raw) || /squeeze/i.test(m[0]))) { cut(new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))); got.squeeze = v; got.ana = true; } }
  if ((m = cut(/\s(\d(?:\.\d{1,2})?)\s+squeeze(?=\s)/i))) { const v = sqNorm(m[1]); if (v) { got.squeeze = v; got.ana = true; } }
  if (cut(/\sana(?=\s)/i) || anaWord) got.ana = true;
  if ((m = cut(/\s(?:(T)|f\s*\/?)\s?(\d{1,2}(?:\.\d{1,2})?)(?:\s*[-–]\s*(?:T|f\s*\/?)?\s?(\d{1,2}(?:\.\d{1,2})?))?(?=\s)/i))) got.stop = stopNorm(m[0].trim());
  // a format and the mounts: whole words (a mount list may come as PL/EF/E)
  s = " " + s.trim().split(" ").filter(w => {
    const cv = LN_COV_WORDS.find(([re]) => re.test(w)); if (cv) { got.cov = cv[1]; if (cv[1] === "MFT") got.mounts.push("MFT"); return false; }
    if (/^(mft|micro four thirds)$/i.test(w)) { got.cov = got.cov || "MFT"; got.mounts.push("MFT"); return false; }
    const parts = w.replace(/[(),]/g, "").split("/").filter(Boolean); if (parts.length && parts.every(x => LN_MOUNT_WORDS[x.toLowerCase()] || /^(mount)$/i.test(x))) { for (const x of parts) if (LN_MOUNT_WORDS[x.toLowerCase()]) got.mounts.push(LN_MOUNT_WORDS[x.toLowerCase()]); return false; }
    if (/^mount$/i.test(w)) return false;
    return true; }).join(" ") + " ";
  got.mounts = [...new Set(got.mounts)];
  if ((m = /\s(\d+(?:\.\d+)?(?:\s*[\/,]\s*\d+(?:\.\d+)?)+)\s*mm(?=\s)/i.exec(s))) got.set = m[1].split(/\s*[\/,]\s*/).map(Number);
  else if ((m = /(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*mm/i.exec(s))) got.zoom = [+m[1], +m[2]];
  else if ((m = /(\d+(?:\.\d+)?)\s*mm/i.exec(s))) got.focal = +m[1];
  got.name = s.replace(/\s+[-–·,|]+\s*$/, "").replace(/\s{2,}/g, " ").trim();
  return got;
}
// the series a lens belongs to, in either catalog: the lenses whose names share its words (two at least)
function lensSeries(name) {
  lensByName("x", ""); if (!LENS_NAMES) return [];
  const toks = lensToks(name).filter(t => !/\d/.test(t)); if (toks.length < 2) return [];
  return LENS_NAMES.filter(x => toks.every(t => x.toks.has(t)));
}
const lnMode = arr => { const n = new Map(); for (const v of arr.filter(Boolean)) n.set(v, (n.get(v) || 0) + 1); return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || ""; };
// the series at one focal length: its stop, close focus and front diameter
function lnSeriesAt(series, f) {
  for (const x of series) {
    const sp = lensSpec(x.e.it, x.e.s.id); if (!sp) continue;
    const md = lensMod(x.e.it, sp), fr = lensFront(x.e.it, sp);
    if (sp.per) { const p = sp.per.find(y => y.f === f); if (p) return { stop: p.label || sp.label || "", cf: md && md.per ? md.per[f] || "" : "", fd: fr && fr.per ? fr.per[f] || "" : "" }; }
    else if (sp.focals && sp.focals[0] === f && !sp.zoom) return { stop: sp.label || "", cf: md && md.one || "", fd: fr && fr.one || "" };
  }
  return null;
}
/* the draft the sheet shows: from the lens's data as the app reads it now */
function lnFromItem(it, sub) {
  const L = (it && it.lens) || {}, sp = it && it.lens ? lensSpec(it, sub) : null, md = sp ? lensMod(it, sp) : null, fr = sp ? lensFront(it, sp) : null;
  const d = { ana: !!(sp ? sp.ana : L.ana), kind: sp ? (sp.per ? "set" : sp.zoom ? "zoom" : "prime") : "prime", squeeze: L.squeeze || "", cov: L.coverage || "", stop: (sp && !sp.per ? sp.label : L.stop) || "",
    mounts: L.mounts ? [...L.mounts] : sp ? sp.mounts.filter(x => x !== "Other") : [], focal: sp ? (sp.zoom ? `${fmtN(sp.zoom[0])}-${fmtN(sp.zoom[1])}` : sp.focals && !sp.per ? fmtN(sp.focals[0]) : "") : "",
    cf: md && md.one || "", fd: fr && fr.one || "", rows: [] };
  if (sp && sp.per) d.rows = sp.per.map(x => ({ f: perMM(x).replace("–", "-"), stop: x.label || "", cf: md && md.per ? md.per[x.f] || "" : "", fd: fr && fr.per ? fr.per[x.f] || "" : "" }));
  d._init = lnSig(d); d._filled = []; return d;
}
const lnSig = d => JSON.stringify([d.ana, d.kind, d.squeeze, d.cov, d.stop, [...(d.mounts || [])].sort(), d.focal, d.cf, d.fd, (d.rows || []).map(r => [r.f, r.stop, r.cf, r.fd])]);
/* the draft → the lens's data, as the catalog keeps it */
function lnToLens(d, keepNote) {
  const L = {};
  if (d.cov) L.coverage = d.cov;
  if (d.ana) { L.ana = true; if (d.squeeze) L.squeeze = d.squeeze; }
  if (d.mounts && d.mounts.length) L.mounts = [...d.mounts];
  if (d.kind === "set") {
    const rows = (d.rows || []).filter(r => String(r.f).trim());
    if (rows.length) { L.set = true; L.count = rows.length; L.focals = rows.map(r => String(r.f).trim()).join(", ") + "mm";
      const st = rows.map(r => stopNorm(r.stop)), one = st.every(x => x === st[0]) ? st[0] : "";
      if (one) L.stop = one; else { const nums = st.filter(Boolean); if (nums.length) { const v = nums.map(x => parseFloat(x.replace(/^[^\d]*/, ""))); L.stop = `T${fmtN(Math.min(...v))}–T${fmtN(Math.max(...v))}`; } L.stops = Object.fromEntries(rows.map((r, i) => [String(parseFloat(r.f)), st[i]]).filter(([, v]) => v)); }
      const cf = Object.fromEntries(rows.map(r => [String(parseFloat(r.f)), cfNorm(r.cf)]).filter(([, v]) => v)); if (Object.keys(cf).length) L.cf = cf;
      const fd = Object.fromEntries(rows.map(r => [String(parseFloat(r.f)), fdNorm(r.fd)]).filter(([, v]) => v)); if (Object.keys(fd).length) L.fd = fd; }
  } else {
    const f = String(d.focal || "").trim().replace(/\s*mm$/i, "").replace(/\s*[–-]\s*/, "-"); if (f) L.focals = f + "mm";
    if (d.stop) L.stop = stopNorm(d.stop); if (d.cf) L.cf = cfNorm(d.cf); if (d.fd) L.fd = fdNorm(d.fd);
  }
  if (keepNote) L.note = keepNote;
  return L;
}
/* Fill from the name: the name's details into the fields (and out of the name); the rest from the series */
function lnFill(d, name) {
  const g = lensParse(name), series = lensSeries(g.name), filled = new Set(), put = (k, v) => { if (v && v !== d[k]) { d[k] = v; filled.add(k); } };
  if (g.ana) { if (!d.ana) filled.add("ana"); d.ana = true; }
  put("squeeze", g.squeeze); put("cov", g.cov); if (g.mounts.length) { d.mounts = g.mounts; filled.add("mounts"); }
  if (g.set) { d.kind = "set"; d.rows = g.set.map(f => ({ f: fmtN(f), stop: "", cf: "", fd: "" })); filled.add("rows"); }
  else if (g.zoom) { if (d.kind !== "zoom") filled.add("kind"); d.kind = "zoom"; put("focal", `${fmtN(g.zoom[0])}-${fmtN(g.zoom[1])}`); }
  else if (g.focal) { if (d.kind === "set") d.kind = "prime"; put("focal", fmtN(g.focal)); }
  put("stop", g.stop); put("cf", g.cf); put("fd", g.fd);
  if (series.length) {   // what the name didn't say: from the series
    const sps = series.map(x => lensSpec(x.e.it, x.e.s.id)).filter(Boolean);
    if (!d.cov) put("cov", lnMode(series.map(x => x.e.it.lens.coverage)));
    if (!d.mounts.length) { const mm = lnMode(sps.map(sp => sp.mounts.filter(x => x !== "Other").join("/"))); if (mm) { d.mounts = mm.split("/"); filled.add("mounts"); } }
    if (!d.ana && sps.length && sps.every(sp => sp.ana)) { d.ana = true; filled.add("ana"); }
    if (d.ana && !d.squeeze) put("squeeze", lnMode(series.map(x => x.e.it.lens.squeeze)));
    if (d.kind === "set") for (const r of d.rows) { const at = lnSeriesAt(series, parseFloat(r.f)); if (!at) continue; if (!r.stop && at.stop) { r.stop = at.stop; filled.add("rows"); } if (!r.cf && at.cf) { r.cf = at.cf; filled.add("rows"); } if (!r.fd && at.fd) { r.fd = at.fd; filled.add("rows"); } }
    else if (d.focal && !/-/.test(d.focal)) { const at = lnSeriesAt(series, parseFloat(d.focal)); if (at) { if (!d.stop) put("stop", at.stop); if (!d.cf) put("cf", at.cf); if (!d.fd) put("fd", at.fd); } }
  }
  d._filled = [...filled];
  return { name: g.name, series: series.length, brand: lnMode(series.map(x => x.e.it.brand)) };
}
function lnHtml() {
  const d = lnDraft; if (!d) return "";
  const fl = k => d._filled.includes(k) ? " ln-filled" : "";
  const seg = (k, v, t) => `<button type="button" data-act="ln-set" data-k="${k}" data-v="${v}" aria-pressed="${d[k] === v}">${t}</button>`;
  /* the numbers: one grid for a prime, a zoom and a set (a row per lens), short fields sized to what goes in them, left aligned */
  const LN_COL = [["f", "focal", "Focal", "Focal length", "35", "decimal"], ["stop", "stop", "Stop", "Stop", "T2.1", ""], ["cf", "cf", "Close focus", "Close focus", "1'2\"", ""], ["fd", "fd", "Front Ø", "Front diameter", "95", "numeric"]];
  const cell = (c, v, attrs, ph, extra = "") => `<input ${attrs} type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="12" dir="ltr" value="${esc(v || "")}"${ph ? ` placeholder="${esc(ph)}"` : ""}${c[5] ? ` inputmode="${c[5]}"` : ""}${extra}>`;
  const set = d.kind === "set";
  const head = `<div class="ln-rh" aria-hidden="true">${LN_COL.map(c => `<span>${c[2]}</span>`).join("")}${set ? "<span></span>" : ""}</div>`;
  const rows = set
    ? d.rows.map((r, i) => `<div class="ln-r">${LN_COL.map(c => cell(c, r[c[0]], `data-lnr="${c[0]}" data-i="${i}"`, i ? "" : c[4], ` aria-label="${c[3]} of lens ${i + 1}"`)).join("")}<button type="button" class="iconbtn sm" data-act="ln-row-del" data-i="${i}" aria-label="Remove this lens">×</button></div>`).join("")
      + `<button type="button" class="btn ghost sm ln-add" data-act="ln-row-add">+ Add a lens</button>`
    : `<div class="ln-r">${LN_COL.map(c => cell(c, d[c[1]], `id="ln-${c[1]}" data-ln="${c[1]}"${fl(c[1]) ? ' class="ln-filled"' : ""}`, c[1] === "focal" && d.kind === "zoom" ? "24-70" : c[4], ` aria-label="${c[1] === "focal" && d.kind === "zoom" ? "Focal length (zoom)" : c[3]}"`)).join("")}</div>`;
  const nums = `<div class="ln-grid ${d.kind || "prime"}${set ? fl("rows") : ""}" role="group" aria-label="${set ? "The set lens by lens" : "Focal length, stop, close focus, front diameter"}">${head}${rows}</div>
    <p class="hint ln-units">Focal and front Ø in mm · close focus in feet (1'2") or meters (0.35 m)</p>`;
  return `<div class="ln-fill"><button type="button" class="btn sm" data-act="ln-fill">Fill from the name</button>${d._was != null ? `<button type="button" class="btn ghost sm" data-act="ln-unname">Put the name back</button>` : ""}</div>
    ${d._msg ? `<p class="hint ln-msg">${esc(d._msg)}</p>` : ""}
    <div class="ln-segs"><div class="seg sm${fl("ana")}" role="group" aria-label="Spherical or anamorphic">${[["0", "Spherical"], ["1", "Anamorphic"]].map(([v, t]) => `<button type="button" data-act="ln-ana" data-v="${v}" aria-pressed="${!!d.ana === (v === "1")}">${t}</button>`).join("")}</div>
      <div class="seg sm${fl("kind")}" role="group" aria-label="Prime, zoom or set">${seg("kind", "prime", "Prime")}${seg("kind", "zoom", "Zoom")}${seg("kind", "set", "Set")}</div></div>
    ${d.ana ? `<div class="field${fl("squeeze")}"><span class="lbl">Squeeze</span><div class="ln-chips">${LN_SQ.map(v => `<button type="button" class="chip" data-act="ln-sq" data-v="${v}" aria-pressed="${d.squeeze === v}">${v}</button>`).join("")}<input class="ln-sqin" data-ln="squeeze" type="text" inputmode="decimal" maxlength="6" value="${LN_SQ.includes(d.squeeze) ? "" : esc(d.squeeze || "")}" placeholder="other" aria-label="Another squeeze"></div></div>` : ""}
    <div class="row2"><div class="field${fl("cov")}"><label for="ln-cov">Covers</label><select id="ln-cov" data-ln="cov">${LN_COVS.map(([v, t]) => `<option value="${v}"${d.cov === v ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <div class="field${fl("mounts")}"><span class="lbl">Mount</span><div class="ln-chips">${LN_MOUNTS.map(v => `<button type="button" class="chip" data-act="ln-mount" data-v="${v}" aria-pressed="${d.mounts.includes(v)}">${v}</button>`).join("")}</div></div></div>
    ${nums}
    ${d._base ? `<div class="more-acts"><button class="btn ghost sm" type="button" data-act="ln-reset">Use the catalog's details</button></div>` : ""}`;
}
/* @@LENS_ADD: lenses users made by hand, completed by the maker (with Claude, from the makers' specs); by name, any user's copy of it
   takes the details it doesn't have yet (its own stay). Generated from src/catalog/lens_add/lens_add.json */
const LENS_ADD = {
  "zeissstandard135mm": {"cf": "5'", "fd": "80"}
};
/* @@END_ADD */
// what a lens still lacks (for the maker's list): covers, mount, stop, close focus, front
function lnMissing(it, sub) {
  const sp = lensSpec(it, sub); if (!sp) return ["focal length"];
  const m = []; if (!sp.cov) m.push("covers"); if (!sp.mounts.some(x => x !== "Other")) m.push("mount");
  if (!sp.label && !(sp.per || []).some(x => x.label)) m.push("stop"); if (!lensMod(it, sp)) m.push("close focus"); if (!lensFront(it, sp)) m.push("front");
  return m;
}
// this user's lenses made by hand that still lack something: name, house, what's missing (sent with the usage numbers; nothing else of the lists)
function ownLensesReport() {
  const out = [];
  for (const h of HOUSES) for (const d of peekEdits(h.id).newItems || []) {
    if (!lnIsLensCat(h, d.c) || !/\d/.test(d.name || "")) continue; const e = ITEM.get(d.id); if (!e) continue;   // a lens has a focal length in its name ("Prime", "Zoom": a generic line)
    const miss = lnMissing(e.it, e.s.id); if (miss.length) out.push({ n: String(d.name).slice(0, 80), h: h.id, m: miss.join(", ") });
  }
  return out.slice(0, 40);
}
/* once: the lenses already made by hand get their details from their names and series (the names stay as they are) */
function lnMigrate() {
  app.settings.lnFill1 = 1; let n = 0;
  for (const h of HOUSES) for (const d of peekEdits(h.id).newItems || []) {
    if (d.lens || !lnIsLensCat(h, d.c)) continue;
    const dr = lnFromItem(null); lnFill(dr, d.name); const L = lnToLens(dr);
    if (L.coverage || L.focals) { d.lens = L; n++; }
  }
  if (n) applyCatalog();
  touchSettings();
  return n;
}
let lnPress = 0;   // when a press inside the lens details began (see the name's fill)
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("pointerdown", e => { lnPress = e.target && e.target.closest && e.target.closest("#lnIn") ? Date.now() : 0; }, true);
const lnPaint = () => { const el = document.getElementById("lnIn"); if (el) el.innerHTML = lnHtml(); };
function lnInput(t) {
  if (!lnDraft) return false;
  if (t.dataset.ln) { const k = t.dataset.ln; lnDraft[k] = t.value; lnDraft._filled = lnDraft._filled.filter(x => x !== k); t.classList.remove("ln-filled"); t.closest(".field")?.classList.remove("ln-filled"); if (k === "squeeze") document.querySelectorAll('[data-act="ln-sq"]').forEach(b => b.setAttribute("aria-pressed", "false")); return true; }
  if (t.dataset.lnr) { const r = lnDraft.rows[+t.dataset.i]; if (r) r[t.dataset.lnr] = t.value; return true; }
  return false;
}
function lnAct(act, b) {
  const d = lnDraft; if (!d) return;
  const f = document.getElementById("catItemForm");
  if (act === "ln-set") { d[b.dataset.k] = b.dataset.v; if (b.dataset.k === "kind" && d.kind === "set" && !d.rows.length) d.rows = d.focal && !/-/.test(d.focal) ? [{ f: d.focal, stop: d.stop, cf: d.cf, fd: d.fd }] : [{ f: "", stop: "", cf: "", fd: "" }]; }
  else if (act === "ln-ana") { d.ana = b.dataset.v === "1"; if (!d.ana) d.squeeze = ""; }
  else if (act === "ln-sq") d.squeeze = d.squeeze === b.dataset.v ? "" : b.dataset.v;
  else if (act === "ln-mount") { const v = b.dataset.v; d.mounts = d.mounts.includes(v) ? d.mounts.filter(x => x !== v) : [...d.mounts, v]; }
  else if (act === "ln-row-add") d.rows.push({ f: "", stop: d.rows[0] ? d.rows[0].stop : "", cf: "", fd: d.rows[0] ? d.rows[0].fd : "" });
  else if (act === "ln-row-del") d.rows.splice(+b.dataset.i, 1);
  else if (act === "ln-fill" && f) {
    const was = f.elements.name.value, r = lnFill(d, was);
    if (r.name && r.name !== was.trim()) { d._was = was; f.elements.name.value = r.name; }
    if (r.brand && f.elements.brand && !f.elements.brand.value.trim()) { f.elements.brand.value = r.brand; d._filled.push("brand"); }
    d._msg = d._filled.length ? `Filled: ${[...new Set(d._filled.map(k => ({ ana: "type", kind: "type", brand: "manufacturer", squeeze: "squeeze", cov: "covers", mounts: "mount", focal: "focal length", stop: "stop", cf: "close focus", fd: "front diameter", rows: "the lenses" })[k]))].join(", ")}${r.series ? " (from the name and its series)" : " (from the name)"}. Check them before Save.` : "Nothing new found in the name or its series.";
  }
  else if (act === "ln-unname" && f && d._was != null) { f.elements.name.value = d._was; d._was = null; d._msg = ""; }
  else if (act === "ln-reset") { const keep = { _base: d._base, _orig: d._orig }; lnDraft = Object.assign(lnFromItem(d._orig, d._sub), keep, { _reset: true }); }
  lnPaint();
}
/* a copy of a catalog item, as one of the user's own, right under it; then its dialog opens to rename it */
function duplicateCatItem(h, id) {
  const e = ITEM.get(id); if (!e) return null;
  const own = e.it.own ? ownItem(h, id) : null, g = grpOf(e.it, e.s);
  const nid = createOwnItem(h, { name: e.it.name + " (copy)", brand: e.it.brand === "Generic" ? "" : e.it.brand, sku: own ? own.sku : "", url: e.it.url || "", s: e.s.key, g: e.s.groupBy ? g || NOFOLDER : g && g !== e.it.brand ? g : "__brand", section: e.it.section });
  if (nid) reorderItem(h, nid, id, true);
  return nid;
}
function noteDialog(id) {
  const e = ITEM.get(id); if (!e) return;
  const now = noteOf(id);
  showModal(`<form class="form dialog" id="noteForm" data-id="${esc(id)}" autocomplete="off">
    <h3 class="plain">Note</h3>
    <div class="field"><label for="nt-text">${esc(e.it.name)}</label><textarea id="nt-text" name="note" rows="3" maxlength="300" placeholder="">${esc(now)}</textarea>
      <span class="hint">Only you see it, here in the catalog. It isn't added to the Camera List or the exports.</span></div>
    <div class="modal-actions">${now ? `<button class="btn ghost" type="button" data-act="note-clear" data-id="${esc(id)}">Delete note</button>` : ""}<span class="grow"></span>
      <button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save</button></div>
  </form>`);
  const ta = document.getElementById("nt-text"); if (ta) { ta.focus(); ta.setSelectionRange && ta.setSelectionRange(ta.value.length, ta.value.length); }
}
/* category or subcategory picked in the dialog: refresh the lists under it */
function catDialogSync(changed) {
  const p = cur(), h = p && houseById(p.houseId), f = document.getElementById("catItemForm");
  if (!h || !f) return;
  const id = f.dataset.id, mode = f.dataset.mode, e = id ? ITEM.get(id) : null, ownMode = mode !== "base";
  const probe = mode === "base" ? BITEM.get(id) : { brand: (f.elements.brand?.value || "").trim() || "Generic" };
  const cs = f.elements.c, ss = f.elements.s, gs = f.elements.g;
  if (changed === "c") {
    const c = h.categories.find(x => x.id === cs.value);
    ss.innerHTML = subOptions(c, c ? (c.subcategories[0] ? c.subcategories[0].key : c.direct.key) : "__none");
  }
  if (changed === "c" || changed === "s") {
    const tgt = ss.value === "__new" || ss.value === "__none" ? null : subByKey(h, ss.value);
    const here = e && tgt && e.s === tgt;
    const own = mode === "own" ? ownItem(h, id) : null;
    const sel = here ? (own ? own.g || (tgt.groupBy ? defaultGroup(probe, tgt, h) : "__brand") : (!tgt.groupBy && grpOf(e.it, e.s) === e.it.brand ? "__brand" : grpOf(e.it, e.s)))
      : tgt ? (tgt.groupBy ? defaultGroup(probe, tgt, h) : "__brand") : "__brand";
    gs.innerHTML = groupOpts(h, tgt ? tgt.key : "", sel, true);
    if (tgt) { const [hc, hs] = splitKey(tgt.key); f.elements.section.value = here ? e.it.section : typicalSection(h, hc, hs, f.elements.section.value); }
  }
  f.elements.cnew.hidden = cs.value !== "__new";
  f.elements.snew.hidden = ss.value !== "__new";
  // a subcategory kept in folders (General Accessories › On-set Tools): its folder is chosen here; one grouped by maker follows the Manufacturer
  const tg = ss.value === "__new" || ss.value === "__none" ? null : subByKey(h, ss.value);
  document.getElementById("ci-gfield").hidden = !(tg && tg.groupBy);
  if (changed === "c" && cs.value === "__new") f.elements.cnew.focus();
  else if (changed === "s" && ss.value === "__new") { f.elements.snew.focus(); f.elements.snew.select(); }
  f.elements.gnew.hidden = gs.value !== "__new";
  if (gs.value === "__new" && changed === "g") f.elements.gnew.focus();
}
function newHeadDialog(kind, h, cid) {
  const secs = optList(allSections().map(s => [s.id, secName(s.id)]), "accessories");
  const body = kind === "section"
    ? `<h3 class="plain">New Camera List section</h3>
      <div class="row2"><div class="field"><label for="nh-name">Section name</label><input id="nh-name" name="name" maxlength="60" required placeholder=""></div>
      <div class="field"><label for="nh-pos">Place it</label><select id="nh-pos" name="pos">${sectionSlots("R|aks")}</select></div></div>
      <p class="hint">Shows in every production and in the Word, PDF and CSV exports. Drag lines into it, or type items in.</p>`
    : `<h3 class="plain">Add a category or subcategory</h3>
      <div class="field"><label for="nh-cat">Category</label><select id="nh-cat" name="cat">${catOptions(h, cid || "__new")}</select>
        <input id="nh-name" name="name" maxlength="60" placeholder="New category name" aria-label="New category name" ${cid ? "hidden" : ""}></div>
      <div id="nh-color" ${cid ? "hidden" : ""}>${swatchField({ id: "__new", custom: true }, "nh-col")}</div>
      <div class="row2"><div class="field"><label for="nh-sub">Subcategory</label><input id="nh-sub" name="sub" maxlength="60" placeholder="${cid ? "" : "Optional: leave empty for none"}"></div>
      <div class="field"><label for="nh-sec">Camera List section</label><select id="nh-sec" name="section">${secs}</select></div></div>
      <p class="hint">Then drag items onto it, or pick it in an item's Edit.</p>`;
  showModal(`<form class="form dialog" id="newHeadForm" data-kind="${kind === "section" ? "section" : "cat"}" autocomplete="off">${body}
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Add</button></div></form>`);
  document.getElementById(kind === "section" || !cid ? "nh-name" : "nh-sub")?.focus();
}
function folderDialog(h, parent) {
  const inCat = !parent.includes("/");
  const pg = splitKey(parent)[2], where = inCat ? h.categories.find(c => c.id === parent)?.name : pg ? headLabel(h, parent, pg) : subByKey(h, parent)?.name;
  const secs = inCat ? optList(allSections().map(s => [s.id, secName(s.id)]), typicalSection(h, parent, "_", "accessories")) : "";
  showModal(`<form class="form dialog" id="folderForm" data-parent="${esc(parent)}" autocomplete="off">
    <h3 class="plain">New folder in ${esc(where || "")}</h3>
    <div class="field"><label for="fd-name">Folder name</label><input id="fd-name" name="name" maxlength="60" required placeholder=""></div>
    ${inCat ? `<div class="field"><label for="fd-sec">Camera List section for its items</label><select id="fd-sec" name="section">${secs}</select></div>` : ""}
    <p class="hint">${inCat ? "It shows as a subcategory" : "It shows as a group"} in ${esc(where || "")}. Drag items into it.</p>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Add folder</button></div>
  </form>`);
  document.getElementById("fd-name")?.focus();
}
function mfrDialog(h, gkey, brand) {
  const [c, sId, g] = splitKey(gkey), s = subOf(h, c, sId);
  const n = s ? s.items.filter(x => grpOf(x, s) === g && (x.brand || "Generic") === brand).length : 0;
  showModal(`<form class="form dialog" id="mfrForm" data-k="${esc(gkey)}" data-b="${esc(brand)}" autocomplete="off">
    <h3 class="plain">Rename manufacturer</h3>
    <div class="field"><label for="mf-name">Manufacturer</label><input id="mf-name" name="name" maxlength="60" value="${esc(brand)}" required></div>
    <p class="hint">The ${n} item${n === 1 ? "" : "s"} under ${esc(brand)} here move to this name. Typing a name that's already in the list puts them with that manufacturer. To change just one item, drag it to another manufacturer or use its Edit.</p>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save</button></div>
  </form>`);
  const inp = document.getElementById("mf-name"); if (inp) { inp.focus(); inp.select(); }
}
function removedDialog(h) {
  const list = hiddenItems(h).sort((a, b) => BLOC.get(a.id).ord - BLOC.get(b.id).ord);
  showModal(`<div class="form dialog"><h3 class="plain">Removed from ${esc(h.name)}'s catalog</h3>
    ${list.length ? `<ul class="pick-list">${list.map(it => `<li><span class="info"><span class="nm">${esc(it.name)}</span></span><button class="btn sm" type="button" data-act="cat-item-restore" data-id="${esc(it.id)}" data-house="${esc(h.id)}">Bring back</button></li>`).join("")}</ul>` : `<p class="hint">Nothing removed.</p>`}
    <div class="modal-actions"><span class="grow"></span><button class="btn primary" type="button" data-act="modal-close">Done</button></div></div>`);
}
function headDialog(scope, h, k) {
  const orig = headOrig(scope, h, k);
  const now = scope === "section" ? secName(k) : headLabel(h, k, orig);
  const [, s, g] = splitKey(k);
  const what = scope === "section" ? "Camera List section" : g ? "folder" : s ? "subcategory" : "category";
  const ownFolder = scope !== "section" && g && isOwnGroup(h, k);
  const own = scope === "section" ? (app.settings.customSections || []).find(c => c.id === k) : ownFolder || customDef(h, k);
  const nOwn = scope === "section" || !own || ownFolder ? 0 : ownItemsIn(h, k).length;
  const emptyHouse = scope !== "section" && s && !g && !own && (x => x && !x.items.length && !(x.extra || []).length)(subByKey(h, k));   // a rental house subcategory left empty can go
  const delWhat = (scope === "section" ? "Its items move back to their usual section." : ownFolder ? "Items in it go back to their usual group." : s ? "Rental house items in it go back to where the rental house lists them." : "Rental house items and subcategories in it go back to where the rental house lists them.")
    + (nOwn ? ` The ${nOwn} item${nOwn === 1 ? "" : "s"} you created in it ${nOwn === 1 ? "is" : "are"} deleted too.` : "");
  const catObj = scope !== "section" && !s && !g ? h.categories.find(c => c.id === k) : null;
  showModal(`<form class="form dialog" id="headForm" data-scope="${scope}" data-k="${esc(k)}" autocomplete="off">
    <h3 class="plain">${catObj ? "Edit" : "Rename"} ${what}</h3>
    ${scope !== "section" && s && !g && subOf(h, splitKey(k)[0], s) && !subOf(h, splitKey(k)[0], s).groupBy ? `<label class="check"><input type="checkbox" name="flat" ${isFlat(h, subOf(h, splitKey(k)[0], s)) ? "checked" : ""}> Show as one list divided by manufacturer</label>` : ""}
    ${scope !== "section" && g ? `<label class="check"><input type="checkbox" name="split" ${splitByBrand(h, subOf(h, splitKey(k)[0], splitKey(k)[1]) || {}, g) ? "checked" : ""}> Divide this ${what} by manufacturer</label>` : ""}
    <div class="field"><label for="hd-name">Name</label><input id="hd-name" name="name" maxlength="60" value="${esc(now)}" required>
      ${now !== orig ? `<span class="hint">Original name: ${esc(orig)}</span>` : scope === "section" ? `<span class="hint">Used in every list and in the Word, PDF and CSV exports.</span>` : ""}</div>
    ${catObj ? swatchField(catObj, "hd-col") : ""}
    ${own ? `<p class="hint">You made this ${what}. ${delWhat}</p>` : emptyHouse ? `<p class="hint">This subcategory is empty. Delete takes it off the catalog; it comes back if gear is put in it again.</p>` : ""}
    <div class="modal-actions">${own || emptyHouse ? `<button class="btn danger" type="button" data-act="head-delete" data-scope="${scope}" data-k="${esc(k)}">Delete</button>` : now !== orig ? `<button class="btn ghost" type="button" data-act="head-reset" data-scope="${scope}" data-k="${esc(k)}">Use original</button>` : ""}<span class="grow"></span>
      <button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save</button></div>
  </form>`);
  const inp = document.getElementById("hd-name"); if (inp) { inp.focus(); inp.select && inp.select(); }
}

/* ----- Favorites tab ----- */
function favoritesFor(p) {
  const favs = app.settings.favorites;
  const starred = [], custom = [];
  for (const [k, f] of Object.entries(favs)) {
    if (k.startsWith("c:")) custom.push({ key: k, ...f });
    else { const e = ITEM.get(k); if (e && e.h.id === p.houseId) starred.push(e); }
  }
  starred.sort((a, b) => a.ord - b.ord);
  const counts = new Map();
  for (const o of app.productions) {
    if (o.id === p.id || o.houseId !== p.houseId) continue;
    for (const id of Object.keys(o.items || {})) if (ITEM.has(id) && !favs[id]) counts.set(id, (counts.get(id) || 0) + 1);
  }
  const used = [...counts.entries()].sort((a, b) => b[1] - a[1] || ITEM.get(a[0]).ord - ITEM.get(b[0]).ord).slice(0, 60).map(([id, n]) => ({ e: ITEM.get(id), n }));
  return { starred, custom, used };
}
function customLineId(p, name, section) { return Object.keys(p.items).find(id => p.items[id].custom && flat(p.items[id].name) === flat(name) && p.items[id].section === section); }
const FAV_STAR = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/></svg>`;
const FAV_CLOCK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4v4h4M12 8v4l3 2"/></svg>`;
/* the Favorites search: hide items that don't match, then empty subheadings, categories and groups */
function applyFavFilter() {
  const q = norm((app.fq || "").trim()); let shown = 0;
  document.querySelectorAll("#tabpane .fav-group").forEach(g => {
    let gn = 0;
    g.querySelectorAll(".fav-cat").forEach(cat => {
      let cn = 0, head = null, hn = 0;
      const flush = () => { if (head) head.hidden = !!q && !hn; };
      cat.querySelectorAll(".fav-list > li").forEach(li => {
        if (li.classList.contains("fav-head")) { flush(); head = li; hn = 0; return; }
        const hit = !q || qHit(li.querySelector(".nm")?.textContent || "", q, true);
        li.hidden = !hit; if (hit) { cn++; hn++; }
      });
      flush(); cat.hidden = !!q && !cn; cat.classList.toggle("q", !!q); gn += cn;
    });
    g.querySelectorAll(":scope > .hint").forEach(x => { x.hidden = !!q; });
    g.hidden = !!q && !gn; shown += gn;
  });
  const none = document.getElementById("fqNone"); if (none) none.hidden = !q || shown > 0;
}
/* saved lists (Favorites, Lists): a whole list kept under a name, added to any production of the same rental house in one tap */
const savedLists = () => app.settings.lists || (app.settings.lists = []);
const LIST_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/><path d="M12 8v5M9.500 10.500h5"/></svg>`;
function listItemsOf(p) {
  return Object.entries(p.items).map(([id, l]) => {
    const it = l.custom ? { name: l.name, section: l.section } : { id };
    it.qty = Math.max(1, lineQty(l)); if (l.note) it.note = l.note;
    if ((l.children || []).length) it.kids = l.children.map(c => ({ name: c.name, qty: c.qty }));
    return it;
  });
}
const listItemName = it => it.id ? (ITEM.get(it.id) ? ITEM.get(it.id).it.name : "Item no longer in the catalog") : it.name;
const listPcs = L => L.items.reduce((a, it) => a + it.qty, 0);
function listDupes(p, L) { return L.items.filter(it => it.id ? p.items[it.id] : customLineId(p, it.name, it.section)); }
/* ---------- Copy from another list: its gear (and, if wanted, its details: crew, dates, the note) into this one ----------
   The other unit of the same production first, then the same rental house's lists, then the other houses' (with a warning:
   each item is matched to this house's catalog by its name, what has no match comes as a typed line). Then the source can be emptied */
const cpfName = x => { const m = x.mainOf ? findProd(x.mainOf) : null; return (m ? m.name : x.name) || "Untitled production"; };
const cpfUnit = x => x.mainOf ? "2nd Unit" : x.unit2 ? "Main Unit" : "";
function cpfSources(p) {
  const other = otherUnit(p), at = x => x.updatedAt || x.createdAt || 0;
  const has = x => Object.keys(x.items || {}).length || camKeys(x).some(k => Object.keys(camItems(x, k)).length) || x.dp || x.ac || x.shootStart;
  const all = app.productions.filter(x => x !== p && !x.browse && has(x));
  const same = all.filter(x => x !== other && x.houseId === p.houseId).sort((a, z) => at(z) - at(a));
  const diff = all.filter(x => x !== other && x.houseId !== p.houseId).sort((a, z) => at(z) - at(a));
  return [...(multicam(p) ? [p] : []), ...(other && all.includes(other) ? [other] : []), ...same, ...diff];
}
/* multicam (Ofir, 24.11): a source with cameras is copied from one of them (or all, added up). Picked first: the same letter as the
   camera being filled; from this same list, another camera */
const cpfCams = (p, src) => !src || !multicam(src) ? [] : src === p ? camKeys(src).filter(k => k !== camActive(p)) : camKeys(src);
/* the sources as productions (Ofir, 24.11): a row for the production, under it a row for each of its lists, a unit and a camera each.
   A production with one list is one row */
function cpfGroups(p) {
  const seen = new Set(), out = [];
  for (const x of cpfSources(p)) { const m = mainOf(x); if (seen.has(m.id)) continue; seen.add(m.id);
    const units = [m, unit2Of(m)].filter(Boolean), rows = [];
    for (const u of units) for (const k of multicam(u) ? camKeys(u) : [""]) {
      if (u === p && (!k || k === camActive(p))) continue;   // the list being filled
      if (!k && u !== p && !cpfSources(p).includes(u)) continue;
      rows.push({ u, k, n: Object.keys(k ? camItems(u, k) : u.items || {}).length, lbl: [units.length > 1 ? cpfUnit(u) : "", k ? "Camera " + k : ""].filter(Boolean).join(" · ") }); }
    if (rows.length) out.push({ m, rows, one: rows.length === 1 && !rows[0].k && units.length === 1 }); }
  return out;
}
const cpfCamPick = (p, src) => { const ks = cpfCams(p, src); return !ks.length ? "" : ks.includes(camActive(p)) && src !== p ? camActive(p) : ks[0]; };
const cpfView = (src, k) => !k ? src : k === "ALL" ? camMerged(src) : camView(src, k);
const CPF_STOP = new Set(["the", "with", "and", "of", "for", "a"]);
const cpfToks = s => norm(s).replace(/(\d)\s*mm\b/g, "$1").split(/[^a-z0-9.\u0590-\u05ff]+/).map(t => t.replace(/^\.+|\.+$/g, "")).filter(t => t && !CPF_STOP.has(t));
// the same item in another house's catalog: the same numbers (focal length, model) and most of the words; else none
function twinIn(hid, id) {
  const e = ITEM.get(id); if (!e) return null;
  if (e.h.id === hid) return id;
  const A = cpfToks(e.it.name), na = A.filter(t => /\d/.test(t));
  let best = null, s1 = 0, s2 = 0;
  for (const x of ITEM.values()) {
    if (x.h.id !== hid || (e.c && x.c && x.c.id !== e.c.id)) continue;
    const B = cpfToks(x.it.name), nb = B.filter(t => /\d/.test(t));
    if (na.length !== nb.length || na.some(n => !nb.includes(n))) continue;
    const sc = A.filter(t => B.includes(t)).length / new Set([...A, ...B]).size;
    if (sc > s1) { s2 = s1; s1 = sc; best = x; } else if (sc > s2) s2 = sc;
  }
  return best && s1 >= 0.6 && s1 - s2 >= 0.1 ? best.it.id : null;
}
// the source's gear as a list for this production: the same items (or their matches in this house's catalog), typed lines as they are
function cpfItems(p, src) {
  const out = [], matched = [], typed = []; let same = 0;
  for (const it of listItemsOf(src)) {
    if (!it.id || src.houseId === p.houseId) { out.push(it); continue; }
    const e = ITEM.get(it.id), name = e ? e.it.name : "", tw = e ? twinIn(p.houseId, it.id) : null;
    if (tw) { out.push({ ...it, id: tw }); const tn = ITEM.get(tw).it.name; if (qKey(tn) === qKey(name)) same++; else matched.push([name, tn]); }
    else if (name) { const l = src.items[it.id]; out.push({ name, section: (l && l.section) || e.it.section || "accessories", qty: it.qty, note: it.note, kids: it.kids }); typed.push(name); }
  }
  return { items: out, matched, typed, same, cross: src.houseId !== p.houseId };
}
function cpfOpen(p, from) { app.cpf = { to: p.id, from: from || "", mode: "add" }; app.cpf.cam = from ? cpfCamPick(p, findProd(from)) : ""; cpfRender(); }
function cpfRender() {
  const c = app.cpf, p = c && findProd(c.to); if (!p) return;
  const src0 = c.from ? findProd(c.from) : null, h = houseById(p.houseId), src = src0 && c.cam ? cpfView(src0, c.cam) : src0;
  const camTxt = x => x === p ? "Other cameras" : multicam(x) ? "Cameras " + camKeys(x).join(" + ") : "";
  const sub = x => { const n = Object.keys(x.items || {}).length, xh = houseById(x.houseId);
    return [cpfUnit(x), camTxt(x), x.houseId !== p.houseId && xh ? `<span class="cpf-h" style="--hc:var(--house-${esc(x.houseId)}, var(--accent))">${esc(xh.name)}</span>` : "", x === p ? "" : `${n} item${n === 1 ? "" : "s"}`].filter(Boolean).join(" · "); };
  let body;
  if (!src) {
    const gs = cpfGroups(p), hTag = x => { const xh = houseById(x.houseId); return x.houseId !== p.houseId && xh ? `<span class="cpf-h" style="--hc:var(--house-${esc(x.houseId)}, var(--accent))">${esc(xh.name)}</span>` : ""; };
    const its = n => `${n} item${n === 1 ? "" : "s"}`;
    body = gs.length ? `<div class="cpf-list">${gs.map(g => g.one
      ? `<button type="button" class="cpf-src" data-act="cpf-src" data-id="${esc(g.rows[0].u.id)}" data-cam=""><b dir="auto">${esc(cpfName(g.m))}</b><span class="hint">${[hTag(g.m), its(g.rows[0].n)].filter(Boolean).join(" · ")}</span></button>`
      : `<div class="cpf-grp"><div class="cpf-gh"><b dir="auto">${esc(cpfName(g.m))}</b>${g.m === mainOf(p) ? `<span class="hint">This production</span>` : ""}${hTag(g.m) ? `<span class="hint">${hTag(g.m)}</span>` : ""}</div>
        ${g.rows.map(r => `<button type="button" class="cpf-src cpf-sub" data-act="cpf-src" data-id="${esc(r.u.id)}" data-cam="${r.k}"><b>${esc(r.lbl || "The list")}</b><span class="hint">${its(r.n)}</span></button>`).join("")}</div>`).join("")}</div>`
      : `<p class="hint">There's no other list to copy from yet.</p>`;
    body += `<div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button></div>`;
  } else {
    const n = Object.keys(src.items || {}).length, here = Object.keys(p.items || {}).length, cross = src.houseId !== p.houseId, sh = houseById(src.houseId);
    const det = p.mainOf ? "DP, 1st AC, prep and shoot days" : "Production company, DP, 1st AC, prep and shoot days, the note on the list";
    const ks = cpfCams(p, src0), self = src0 === p;
    const camPick = ks.length ? `<div class="cpf-mode cpf-cam"><span class="hint">From camera:</span><div class="seg sm" role="group" aria-label="From camera">${ks.map(k => `<button type="button" data-act="cpf-cam" data-v="${k}" aria-pressed="${k === c.cam}">${k === "ALL" ? "All" : k}</button>`).join("")}</div></div>` : "";
    const srcLbl = `<bdi>${esc(cpfName(src0))}</bdi>${cpfUnit(src0) ? " · " + cpfUnit(src0) : ""}${c.cam ? c.cam === "ALL" ? " · all cameras" : " · Camera " + c.cam : ""}`;
    body = `<div class="cpf-from"><span><b dir="auto">${esc(cpfName(src0))}</b><span class="hint">${[cpfUnit(src0), c.cam && c.cam !== "ALL" ? "Camera " + c.cam : "", `${n} item${n === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</span></span><button class="btn ghost sm" type="button" data-act="cpf-src" data-id="">Change</button></div>

      ${cross ? `<div class="warnbox" role="alert"><b>From ${esc(sh ? sh.name : "another house")} to ${esc(h.name)}</b><p>Each item is matched to ${esc(h.name)}'s catalog by its name. What has no match comes in as a typed line. You'll see the matches after.</p></div>` : ""}
      <label class="check"><input type="checkbox" id="cpf-gear" ${n ? "checked" : "disabled"}><span>The gear <span class="hint">(${n} item${n === 1 ? "" : "s"})</span></span></label>
      ${here && n ? `<div class="cpf-mode"><span class="hint">Items already on this list:</span><div class="seg sm" role="group" aria-label="Items already on this list"><button type="button" data-act="cpf-mode" data-v="add" aria-pressed="${c.mode === "add"}">Add to the quantity</button><button type="button" data-act="cpf-mode" data-v="skip" aria-pressed="${c.mode === "skip"}">Skip</button></div></div>` : ""}
      ${self ? "" : `<label class="check"><input type="checkbox" id="cpf-det"><span>The details <span class="hint">(${det})</span></span></label>`}
      ${n ? `<label class="check"><input type="checkbox" id="cpf-empty"><span>Then empty <b dir="ltr">${srcLbl}</b>'s list <span class="hint">(Undo brings it back)</span></span></label>` : ""}
      <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="cpf-go">Copy</button></div>`;
  }
  showModal(`<div class="sheet cpf-sheet"><div class="cs-head"><h3 class="plain">Copy from another list</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    <p class="hint cpf-to">Into <b dir="ltr"><bdi>${esc(cpfName(p))}</bdi>${cpfUnit(p) ? " · " + cpfUnit(p) : ""}${multicam(p) ? " · Camera " + camActive(p) : ""}</b></p>${body}</div>`);
}
function cpfGo() {
  const c = app.cpf, p = c && findProd(c.to), src0 = c && findProd(c.from); if (!p || !src0) return;
  const src = c.cam ? cpfView(src0, c.cam) : src0;
  const gear = !!document.getElementById("cpf-gear")?.checked, det = !!document.getElementById("cpf-det")?.checked, empty = !!document.getElementById("cpf-empty")?.checked;
  if (!gear && !det && !empty) { toast("Tick what to copy."); return; }
  const DF = p.mainOf ? ["dp", "ac", "acPhone", "prep", "shootStart", "shootEnd", "shootDays", "days"] : ["company", "dp", "ac", "acPhone", "prep", "shootStart", "shootEnd", "shootDays", "days", "notes", "notesRich", "notesBold", "notesSize"];
  const cp = v => v && typeof v === "object" ? clone(v) : v;   // (clone turns a string into {})
  const before = { items: clone(p.items), clashOk: cp(p.clashOk), det: Object.fromEntries(DF.map(k => [k, cp(p[k])])), sameDates: p.sameDates }, srcItems = clone(src0.items), srcCams = cp(src0.cams), srcOk = cp(src0.clashOk);
  const u2 = !p.mainOf ? unit2Of(p) : null, u2Notes = u2 ? { notes: u2.notes, notesRich: clone(u2.notesRich) } : null;
  let r = { items: [], matched: [], typed: [], same: 0, cross: false }, n = 0;
  if (gear) { r = cpfItems(p, src); n = applySavedList(p, { items: r.items }, 1, c.mode).n; }
  if (det) { for (const k of DF) if (src[k] !== undefined) p[k] = cp(src[k]); if (p.mainOf) p.sameDates = false;
    if (u2 && DF.includes("notes")) { u2.notes = p.notes; u2.notesRich = clone(p.notesRich || []); touch(u2); } }
  if (empty) {   // the camera copied from (or every camera, for All); a list without cameras, all of it
    const wipe = k => { if (k === camActive(src0)) src0.items = {}; else if (src0.cams && src0.cams[k]) src0.cams[k].items = {}; };
    if (!c.cam) src0.items = {}; else if (c.cam === "ALL") camKeys(src0).forEach(wipe); else wipe(c.cam);
    if (!c.cam || c.cam === "ALL") src0.clashOk = {}; touch(src0); }
  touch(p); closeModal(); app.cpf = null;
  app.tab = "list"; render();
  const what = [gear ? `${n} item${n === 1 ? "" : "s"}` : "", det ? "the details" : ""].filter(Boolean).join(" and ");
  const undo = () => { const q = findProd(p.id); if (!q) return; q.items = before.items; q.clashOk = before.clashOk; for (const [k, v] of Object.entries(before.det)) { if (v === undefined) delete q[k]; else q[k] = v; } if (q.mainOf) q.sameDates = before.sameDates; touch(q);
    if (u2 && u2Notes) { Object.assign(u2, u2Notes); touch(u2); }
    if (empty) { const sq = findProd(src0.id); if (sq) { sq.items = srcItems; if (srcCams) sq.cams = srcCams; sq.clashOk = srcOk; touch(sq); } } rerenderKeepScroll(); };
  if (r.cross && gear) {   // from another house: what was matched and what came as a typed line, to check
    showModal(`<div class="sheet cpf-sheet"><div class="cs-head"><h3 class="plain">Copied from ${esc((houseById(src.houseId) || {}).name || "another house")}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
      ${r.same ? `<p class="hint"><b class="num">${r.same}</b> the same item${r.same === 1 ? "" : "s"} in ${esc(houseById(p.houseId).name)}'s catalog.</p>` : ""}
      ${r.matched.length ? `<p class="hint">Matched by name (${r.matched.length}), check them:</p><ul class="cpf-res">${r.matched.map(([a, z]) => `<li><span dir="auto">${esc(a)}</span><span class="cpf-arrow" aria-hidden="true">→</span><b dir="auto">${esc(z)}</b></li>`).join("")}</ul>` : ""}
      ${r.typed.length ? `<p class="hint">No match in ${esc(houseById(p.houseId).name)}'s catalog: typed lines (${r.typed.length}):</p><ul class="cpf-res">${r.typed.map(a => `<li><span dir="auto">${esc(a)}</span></li>`).join("")}</ul>` : ""}
      <div class="modal-actions"><span class="grow"></span><button class="btn primary" type="button" data-act="modal-close">Done</button></div></div>`);
  }
  undoable("Copied", what + (empty ? ", and emptied the other list" : ""), undo);
}
/* put a saved list into a production. Items already there are added to (mode "add") or left alone (mode "skip"); an item's own packages
   come along when it is the trigger, and a package item the list holds itself keeps the list's quantity (no double add) */
function applySavedList(p, L, mult, mode) {
  const und = snapItems(p), before = new Set(Object.keys(p.items)); let n = 0;
  bulkAdd = true;
  try {
    for (const it of L.items) {
      const q = Math.max(1, it.qty * mult);
      let id = it.id;
      if (id) {
        if (!ITEM.has(id)) continue;
        if (before.has(id)) { if (mode === "add") { setQty(p, id, lineQty(p.items[id]) + q); n++; } continue; }
        setQty(p, id, q);
      } else {
        const have = customLineId(p, it.name, it.section);
        if (have) { if (mode === "add") { p.items[have].qty += q; n++; } continue; }
        id = addCustomLine(p, it.name, it.section); p.items[id].qty = q;
      }
      const l = p.items[id]; if (!l) continue;
      if (it.note && !l.note) l.note = it.note;
      if ((it.kids || []).length && !(l.children || []).length) l.children = it.kids.map(c => ({ id: uid("k"), name: c.name, qty: c.qty }));
      n++;
    }
  } finally { bulkAdd = false; }
  touch(p);
  return { n, und };
}
function saveListDialog(p) {
  const items = listItemsOf(p); if (!items.length) { toast("The list is empty."); return; }
  showModal(`<form class="form dialog" id="saveListForm" autocomplete="off"><h3 class="plain">Save as a list</h3>
    <p class="hint">${items.length} item${items.length === 1 ? "" : "s"} with their quantities, kept in Favorites › Lists for any ${esc(houseById(p.houseId).name)} production.</p>
    <div class="field"><label for="sl-name">Name</label><input id="sl-name" name="name" maxlength="80" required dir="auto" placeholder="e.g. Documentary kit" value=""></div>
    <div class="field"><label for="sl-note">Note <span class="opt">optional</span></label><input id="sl-note" name="note" maxlength="140" dir="auto" placeholder="Shown under the name" value=""></div>
    <p class="hint">A list saved under an existing name updates it.</p>
    <div class="modal-actions"><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save list</button></div></form>`);
  setTimeout(() => document.getElementById("sl-name")?.focus(), 60);
}
function editListDialog(id) {
  const L = savedLists().find(x => x.id === id); if (!L) return;
  showModal(`<form class="form dialog" id="editListForm" data-id="${esc(id)}" autocomplete="off"><h3 class="plain">Edit list</h3>
    <div class="field"><label for="el-name">Name</label><input id="el-name" name="name" maxlength="80" required dir="auto" value="${esc(L.name)}"></div>
    <div class="field"><label for="el-note">Note <span class="opt">optional</span></label><input id="el-note" name="note" maxlength="140" dir="auto" placeholder="Shown under the name" value="${esc(L.note || "")}"></div>
    <div class="field"><span class="lbl">Items · set a quantity of 0 to remove one</span><ul class="sl-rows">${L.items.map((it, i) => `<li class="sl-row"><span class="sl-n" dir="auto">${esc(listItemName(it))}</span><input type="number" name="q${i}" min="0" max="999" inputmode="numeric" value="${it.qty}" aria-label="Quantity of ${esc(listItemName(it))}"></li>`).join("")}</ul></div>
    <div class="modal-actions"><button class="btn danger" type="button" data-act="list-del" data-id="${esc(id)}">Delete</button><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save</button></div></form>`);
}
function dupListDialog(p, L, mult) {
  const d = listDupes(p, L);
  app.pendingList = { id: L.id, mult };
  showModal(`<div class="dialog"><h3 class="plain">Already on the list</h3>
    <p class="hint">${d.length} of ${L.items.length} items from “${esc(L.name)}” are already in this list.</p>
    <ul class="sl-rows dup">${d.map(it => { const have = it.id ? p.items[it.id] : p.items[customLineId(p, it.name, it.section)]; return `<li class="sl-row"><span class="sl-n" dir="auto">${esc(listItemName(it))}</span><span class="sl-have">${lineQty(have)} → ${lineQty(have) + it.qty * mult}</span></li>`; }).join("")}</ul>
    <div class="modal-actions stack"><button class="btn primary" type="button" data-act="list-dup-add">Add the quantities</button><button class="btn" type="button" data-act="list-dup-skip">Skip these ${d.length}</button><button class="btn ghost" type="button" data-act="modal-close">Cancel</button></div></div>`);
}
function runSavedList(p, id, mult, mode) {
  const L = savedLists().find(x => x.id === id); if (!L) return;
  const { n, und } = applySavedList(p, L, mult, mode);
  closeModal();
  if (n) { tabSave(); app.tab = "list"; app.editing = null; render(); const ls = document.getElementById("listSecs"); window.scrollTo(0, ls ? Math.max(0, ls.getBoundingClientRect().top + window.scrollY - 140) : 0); undoable("Added", `${n} item${n === 1 ? "" : "s"}`, und); }
  else { rerenderKeepScroll(); toast("Nothing new to add."); }
}
const listProd = L => ({ items: Object.fromEntries(L.items.map((it, i) => [it.id || "c" + i, { section: it.id ? (ITEM.get(it.id) ? ITEM.get(it.id).it.section : "accessories") : it.section, qty: it.qty, name: listItemName(it) }])) });
const listMulHtml = (L, m) => `<span class="stepper sm sl-mul"><button type="button" data-act="list-mul" data-id="${esc(L.id)}" data-d="-1" aria-label="One set less">−</button><span class="sl-x" aria-label="${m} set${m === 1 ? "" : "s"}">×${m}</span><button type="button" data-act="list-mul" data-id="${esc(L.id)}" data-d="1" aria-label="One set more">+</button></span>`;
const listMeta = L => `<span class="meta"><span><span class="num">${L.items.length}</span> item${L.items.length === 1 ? "" : "s"} · <span class="num">${listPcs(L)}</span> pcs</span></span>`;
/* Close all / Open all: one icon button, the same on the Camera List and in Favorites */
const FOLD_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20l5-5 5 5M7 4l5 5 5-5"/></svg>`;
const UNFOLD_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 15l5 5 5-5M7 9l5-5 5 5"/></svg>`;
const allBtn = (act, anyOpen) => `<button class="btn icon-btn lt-ico" type="button" data-act="${act}" data-open="${anyOpen ? 0 : 1}" aria-label="${anyOpen ? "Close all" : "Open all"}" title="${anyOpen ? "Close all" : "Open all"}">${anyOpen ? FOLD_ICON : UNFOLD_ICON}</button>`;
const BACK_ICON_L = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
const ADD_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
const BACK_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
const listSub = L => `<span class="sl-sub">${L.note ? `<span class="sl-note" dir="auto">${esc(L.note)}</span><span class="sl-dot" aria-hidden="true">·</span>` : ""}<span class="sl-cnt"><span class="num">${L.items.length}</span> item${L.items.length === 1 ? "" : "s"} · <span class="num">${listPcs(L)}</span> pcs</span></span>`;
function savedListsHtml(p, h) {
  const mine = savedLists().filter(L => L.houseId === p.houseId), others = savedLists().length - mine.length;
  if (app.openList) { const L = savedLists().find(x => x.id === app.openList); if (L && L.houseId === p.houseId) return savedListOpenHtml(L); app.openList = null; }
  if (!mine.length) return `<p class="hint sl-empty">No saved lists yet. Open Camera List and tap Save as a list to keep the whole list under a name. Then add it to any production in one tap.</p>${others ? `<p class="hint">${others} saved list${others === 1 ? "" : "s"} for other rental houses.</p>` : ""}`;
  app.listMul = app.listMul || {};
  return `<ul class="sl-list">${mine.map(L => { const m = app.listMul[L.id] || 1; return `<li class="sl-card"><button class="sl-head" type="button" data-act="list-open" data-id="${esc(L.id)}" aria-label="Open ${esc(L.name)}"><b dir="auto">${esc(L.name)}</b>${listSub(L)}</button>
    <span class="sl-act">${p.browse ? `<button class="btn primary sm sl-add" type="button" data-act="list-start" data-id="${esc(L.id)}" aria-label="Start a production with ${esc(L.name)}">${ADD_ICON}<span>Start</span></button>` : `<button class="btn primary sm sl-add" type="button" data-act="list-add" data-id="${esc(L.id)}" aria-label="Add ${esc(L.name)} to the Camera List${m > 1 ? `, ${m} sets` : ""}">${ADD_ICON}<span>Add${m > 1 ? ` ×${m}` : ""}</span></button>`}</span>
    <span class="sl-bar" data-act="list-open" data-id="${esc(L.id)}">${mixBar(listProd(L))}</span></li>`; }).join("")}</ul>${others ? `<p class="hint">${others} saved list${others === 1 ? "" : "s"} for other rental houses.</p>` : ""}`;
}
/* a saved list opened: the same card in the same place (back and edit beside the name), then the list section by section like the Camera List */
function savedListOpenHtml(L) {
  const pp = listProd(L), by = linesBySection(pp), m = (app.listMul || {})[L.id] || 1;
  const kids = it => (it.kids || []).length ? `<ul class="kids">${it.kids.map(c => `<li>– ${c.qty ? c.qty + "x " : ""}${esc(c.name)}</li>`).join("")}</ul>` : "";
  const byId = Object.fromEntries(L.items.map((it, i) => [it.id || "c" + i, it]));
  const secs = allSections().filter(s => by[s.id].length).map(s => `<div class="section" style="--tape: ${secTape(s)}"><h3><span>${tapeIcon(s.custom ? "custom" : s.id, secName(s.id))}${esc(secName(s.id))}</span><span class="cnt num">${by[s.id].reduce((a, [, l]) => a + l.qty, 0)}</span></h3>
      <div class="sec-body"><ul class="lines">${by[s.id].map(([id, l]) => { const it = byId[id]; return `<li class="line sl-line"><span class="sl-q num">${it.qty} x</span><span class="sl-ln"><span dir="auto">${esc(l.name)}</span>${it.note ? `<span class="sl-lnote" dir="auto"> (${esc(it.note)})</span>` : ""}${kids(it)}</span></li>`; }).join("")}</ul></div></div>`).join("");
  return `<div class="sl-open"><div class="sl-card sl-ohead">
      <div class="sl-orow"><button class="iconbtn sl-back" type="button" data-act="list-back" aria-label="Back to the lists">${BACK_ICON}</button><b dir="auto">${esc(L.name)}</b><button class="iconbtn sl-edit" type="button" data-act="list-edit" data-id="${esc(L.id)}" aria-label="Edit ${esc(L.name)}">${PEN_ICON}</button></div>
      ${listSub(L)}<span class="sl-bar">${mixBar(pp)}</span>
      <div class="sl-act wide">${cur() && cur().browse ? `<button class="btn primary sl-add sl-start" type="button" data-act="list-start" data-id="${esc(L.id)}">${ADD_ICON}<span>Start a production with it</span></button>` : `${listMulHtml(L, m)}<button class="btn primary sl-add" type="button" data-act="list-add" data-id="${esc(L.id)}">${ADD_ICON}<span>Add to list</span></button>`}</div></div>${secs}</div>`;
}
function favTabsHtml() { const f = favoritesFor(cur()), n = f.starred.length + f.custom.length, nl = savedLists().filter(L => L.houseId === cur().houseId).length, hn = (houseById(cur().houseId) || {}).name || "";
  return `${cur().browse ? "" : `<p class="fav-house-note">Saved per rental house. These are ${esc(hn)}'s.</p>`}<div class="seg sm fav-tabs" role="group" aria-label="Favorites">${[["items", "Items", n], ["lists", "Lists", nl]].map(([v, t, k]) => `<button type="button" data-act="fav-tab" data-v="${v}" aria-pressed="${(app.favTab || "items") === v}">${t}${k ? ` <span class="num">${k}</span>` : ""}</button>`).join("")}</div>`; }
function viewFavorites(p, h) {
  const f = favoritesFor(p);
  const cRows = f.custom.map(c => {
    const lid = customLineId(p, c.name, c.section);
    const ctl = lid ? stepper("l", lid, p.items[lid].qty, null, false) : `<button class="add" type="button" data-act="addfav" data-name="${esc(c.name)}" data-section="${esc(c.section)}">+ Add</button>`;
    return `<li class="item ${lid ? "on" : ""}">${starBtn(c.key, c)}<span class="info"><span class="nm">${esc(c.name)}</span><span class="specs"><span>${esc(secName(c.section))}</span><button class="to-cat" type="button" data-act="to-catalog" data-fav="${esc(c.key)}" data-name="${esc(c.name)}" data-section="${esc(c.section)}">Add to catalog</button></span></span><span class="ctl">${ctl}</span></li>`;
  }).join("");
  const starred = favByCategory(h, f.starred.map(e => [e, rowHtml(p, e.it, "")]));
  const typed = cRows ? favCatHtml("custom", "Not in the catalog", "var(--tape-custom)", tapeIcon("custom"), f.custom.length, cRows) : "";
  const nStar = f.starred.length + f.custom.length;
  if (app.favTab === "lists") return `<section class="pad fav-pad">${favTabsHtml()}${savedListsHtml(p, h)}</section>`;
  const keys = [...new Set(f.starred.map(e => e.c.id))].concat(cRows ? ["custom"] : []), anyOpen = keys.some(k => !app.open.has("favx/" + k));
  return `<section class="pad fav-pad">${favTabsHtml()}
    <div class="list-tools fav-tools" data-keep="tools">
      <label class="search lsearch" for="fq"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
        <input data-sug="search" id="fq" type="search" placeholder="Search favorites" autocomplete="off" value="${esc(app.fq || "")}" aria-label="Search Favorites"></label>
      ${keys.length > 1 ? allBtn("fav-all", anyOpen) : ""}</div>
    <p class="empty" id="fqNone" hidden>No favorites match. Try another word.</p>
    <div class="fav-group" data-fg="star">
      ${starred || typed ? starred + typed : `<p class="hint fav-empty">${tile("star", "fe-t")}<span>Tap ☆ next to any item in Add Gear or in the list to keep it here for quick picking.</span></p>`}</div>
  </section>`;
}
/* a category block in Favorites: tap its heading to close or open it, like the Camera List sections */
function favCatHtml(k, name, tape, icon, n, list) {
  const shut = app.open.has("favx/" + k);
  return `<div class="fav-cat${shut ? " closed" : ""}" style="--tape: ${tape}"><h4 class="fav-cat-h" data-act="fav-cat" data-k="${esc(k)}">${icon}<span class="fc-n">${esc(name)}</span><span class="cnt">${n}</span><button class="iconbtn sec-tog" type="button" data-act="fav-cat" data-k="${esc(k)}" aria-expanded="${!shut}" aria-label="${shut ? "Open" : "Close"} ${esc(name)}">${CHEV}</button></h4><ul class="fav-list">${list}</ul></div>`;
}
/* favorites laid out like the catalog: one open block per category, a small heading per subcategory, catalog order inside */
function favByCategory(h, rows) {
  const cats = h.categories.map(c => ({ c, subs: new Map() }));
  for (const [e, html] of rows.sort((a, b) => a[0].ord - b[0].ord)) {
    const b = cats.find(x => x.c === e.c); if (!b) continue;
    if (!b.subs.has(e.s)) b.subs.set(e.s, []);
    b.subs.get(e.s).push(html);
  }
  return cats.filter(b => b.subs.size).map(({ c, subs }) => {
    const n = [...subs.values()].reduce((a, l) => a + l.length, 0);
    // items placed straight in the category come first, without a heading
    const list = [...subs.entries()].sort((a, b) => (a[0].direct ? 0 : 1) - (b[0].direct ? 0 : 1))
      .map(([s, l]) => (s.direct ? "" : `<li class="fav-head">${esc(s.name)}<span class="cnt">${l.length}</span></li>`) + l.join("")).join("");
    return favCatHtml(c.id, c.name, catTape(c), tapeIcon(c.id, c.name), n, list);
  }).join("");
}

/* ----- Gear list: the production's list, in the user's section layout ----- */
/* the order the catalog shows now (categories, subcategories, groups and items as the user arranged them in Add Gear): lists and documents follow it too */
var RANK = null;
function catRank() {
  if (RANK) return RANK;
  RANK = new Map(); let n = 0;
  const add = id => { if (!RANK.has(id)) RANK.set(id, n++); };
  for (const h of HOUSES) for (const c of h.categories) {
    const keys = c.subcategories.map(x => x.key), lb = looseBlocks(h, c.id, c.direct.items, keys, new Set(keys));
    lb.get("").forEach(it => add(it.id));
    for (const sub of c.subcategories) { shownOrder(h, sub).forEach(add); sub.items.forEach(it => add(it.id)); (lb.get(sub.key) || []).forEach(it => add(it.id)); }
    c.direct.items.forEach(it => add(it.id));
  }
  return RANK;
}
function linesBySection(p) {
  const by = Object.fromEntries(allSections().map(s => [s.id, []]));
  // a line whose section was deleted goes back to its catalog section, or AKS
  for (const [id, l] of Object.entries(p.items)) (by[l.section] || by[ITEM.get(id)?.it.section] || by.aks).push([id, l]);
  // lines the user dragged keep their place; the rest follow catalog order, typed-in items last
  const key = (l, id) => l.pos !== undefined ? [0, l.pos, 0] : [1, l.custom ? 1e9 : (catRank().get(id) ?? l.ord ?? 0), l.added || 0];
  for (const k in by) by[k].sort((a, b) => { const x = key(a[1], a[0]), y = key(b[1], b[0]); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
  return by;
}
function lineHtml(p, id, l) {
  const e = ITEM.get(id);
  const key = l.custom ? favKeyCustom(l.name, l.section) : id;
  const qtys = l.tx !== undefined
    ? (wlEven(id, l) ? stepper("l", id, lineQty(l), null, false) : setsCtl("l", id, l))   // wireless video: sets where every item has its quantity (a 1:1 set: whole sets only)
    : stepper("l", id, l.qty, null, false);
  const kids = (l.children || []).length ? `<ul class="kids">${l.children.map(c => `<li>– ${c.qty ? c.qty + "x " : ""}${esc(c.name)}</li>`).join("")}</ul>` : "";
  const specs = e ? specsHtml(e.it, "", { list: true }) : "";
  // the short details (format, stop, mount) sit under the name; a set's lens-by-lens line takes the whole width below
  const cut = specs.indexOf('<span class="lt-row'), chips = cut >= 0 ? specs.slice(0, cut) : specs, perL = cut >= 0 ? specs.slice(cut) : "";
  const hay = norm([l.name, l.note, l.brand, l.sku || (e && e.it.sku), ...(l.nd || []), ...(l.children || []).map(c => c.name)].filter(Boolean).join(" "));
  const editing = app.editing === id;
  /* the line in two columns: the name and its short details on the left, never reaching into the right one, which holds the tools
     (favorite, product page, edit, remove) over the counter; a set's lens-by-lens table under both. The grip: centred on the line */
  const ndBtn = e && e.it.ndset ? `<button class="nd-chip" type="button" data-act="ndpick" data-id="${esc(id)}" aria-label="Change the filters in this set">${(l.nd || []).length ? esc(l.nd.join(" · ")) : "Choose filters"} ${EDIT_ICON}</button>` : "";
  const meta = ndBtn + (chips || (l.custom ? `<button class="to-cat" type="button" data-act="to-catalog" data-id="${esc(id)}">Add to catalog</button>` : ""));
  // the line's editor: name, sub-items, note. Its section follows where the item lives in the catalog
  const editor = editing ? `<div class="editor">
      <div class="field"><label for="en-${esc(id)}">Name</label><input id="en-${esc(id)}" type="text" data-ename="${esc(id)}" value="${esc(l.name)}">${e ? `<span class="hint">A new name is kept in ${esc(e.h.name)}'s catalog too, for your next lists.</span>` : ""}</div>
      <div class="field"><span class="lbl">Sub-items</span>
        <ul class="children">${(l.children || []).map(c => `<li class="child">${stepper("k", id + "|" + c.id, c.qty || "", null, true).replace('value=""', 'value="" placeholder="—" title="No quantity: − below 1, + to count again"')}<input type="text" data-kname="${esc(id + "|" + c.id)}" value="${esc(c.name)}" aria-label="Sub-item name"><button class="x" type="button" data-act="krm" data-id="${esc(id + "|" + c.id)}" aria-label="Remove ${esc(c.name)}">×</button></li>`).join("")}</ul>
        <form class="custom-add" data-kadd="${esc(id)}" autocomplete="off"><input name="name" placeholder="Add a sub-item" aria-label="New sub-item"><button type="submit">+ Add</button></form></div>
      <div class="field"><label for="eo-${esc(id)}">Note</label><input data-sug="note" id="eo-${esc(id)}" type="text" data-note="${esc(id)}" placeholder="Shown in brackets after the name" value="${esc(l.note)}"></div>
      <div class="editor-actions"><button class="btn" type="button" data-act="dup-line" data-id="${esc(id)}">Duplicate</button><button class="btn primary" type="button" data-act="edit-done">Done</button></div>
    </div>` : "";
  return `<li class="line" data-line="${esc(id)}" data-s="${esc(hay)}">
      <div class="l-grid l-g2"><button class="handle" type="button" data-drag="line" data-id="${esc(id)}" aria-label="Move ${esc(l.name)}: drag, or use the arrow keys">${GRIP}</button>
        <span class="nm-col"><span class="nm">${esc(l.name)}${l.note ? ` <span class="note">(${esc(l.note)})</span>` : ""}</span></span>
        <span class="l-right"><span class="tools">${starBtn(key, { name: l.name, section: l.section })}${(e && linkHtml(e.it, e.h)) || `<span class="ext-gap" aria-hidden="true"></span>`}<button class="iconbtn" type="button" data-act="edit-line" data-id="${esc(id)}" aria-label="Edit ${esc(l.name)}" aria-expanded="${editing}">${EDIT_ICON}</button><button class="x" type="button" data-act="remove" data-id="${esc(id)}" aria-label="Remove ${esc(l.name)}">${X_ICON}</button></span><span class="l-bottom">${qtys}</span></span>
        ${meta ? `<span class="l-meta">${meta}</span>` : ""}${perL ? `<span class="l-per">${perL}</span>` : ""}</div>
      ${l.autoWhy ? `<span class="auto">${esc(`${l.auto} auto-added: ${l.autoWhy}`)}</span>` : ""}
      ${kids}
      ${editor}
    </li>`;
}
/* ----- Media: for each camera on the list, how long a card records at the format it shoots, and how many cards go on the list ----- */
const CARD_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h8l4 4v14H7z"/><path d="M10 3v4M13 3v4M16 4v3"/></svg>`;
const hasRec = e => !!(e && e.it.camera && !e.it.camera.film && ((e.it.camera.media || []).length || recProfile(e.it.name)));
const shortCard = n => String(n || "").replace(/\b(Memory Card|Card|Memory)\b/gi, "").replace(/\s{2,}/g, " ").trim();
/* a card as the Media Calculator shows it: its name, then its size apart, so the size stays in view when a long name is cut */
function cardLabel(name, camName) {
  // a card of the camera's own make goes without the make: an ARRI camera's "Codex Compact Drive", a RED's "Mini-Mag SSD"
  const make = String(camName || "").split(/\s+/)[0], own = make && new RegExp(`^${make.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+(?=\\S)`, "i");
  // its size, and a speed class written in its name (V30, V60, V90), stand apart, so a long name never hides them
  const n = (own ? shortCard(name).replace(own, "") : shortCard(name)).replace(/\s*\b\d{2,4}\s*GB?(?:\s*[,/]\s*\d{2,4}\s*GB?)+\b/i, ""), m = n.match(/\b\d+(?:\.\d+)?\s?[TG]B\b/i), v = n.match(/\bV(30|60|90)\b/i);
  const base = [m, v].reduce((t, x) => x ? t.replace(x[0], "") : t, n).replace(/\s{2,}/g, " ").trim().replace(/[\s\-–]+$/, "");
  const tail = [m ? m[0].replace(/\s/g, "") : "", v ? v[0].toUpperCase() : ""].filter(Boolean).join(" ");
  return tail && base ? `${base} · ${tail}` : base || tail;
}
const recKey = name => (REC_OF.find(([re]) => re.test(name || "")) || [])[1] || "";
/* the card a camera's figures use: the one picked, else one of its kind already on the list, else a 1TB one (or the biggest under that) */
function pickCard(e, houseId) {
  const choices = cardChoices(e, houseId); if (!choices.length) return "";
  const first = choices.filter(c => c.type === choices[0].type), size = c => cardBytes(c.name) || 1;
  return (first.filter(c => size(c) <= 1.01e12).sort((a, b) => size(b) - size(a))[0] || first.sort((a, b) => size(a) - size(b))[0]).id;
}
function recEnsure(l, e, p) {
  const r = l.rec || (l.rec = {});
  if (p && (!r.card || !ITEM.has(r.card))) { const hid = mcHouseOf(p, e), ch = cardChoices(e, hid); r.card = (ch.find(c => p.items[c.id]) || {}).id || pickCard(e, hid); }
  const prof = recProfile(e.it.name); if (!prof || r.mbps) return;
  const last = (app.settings.recLast || {})[recKey(e.it.name)] || {};
  const c = prof.find(x => x.n === r.codec) || prof.find(x => x.n === last.codec) || prof[0];
  r.codec = c.n;
  const md = c.m.find(x => x[0] === r.mode) || c.m.find(x => x[0] === last.mode) || c.m[0];
  r.mode = md[0];
  const fps = r.fps || last.fps || app.settings.recFps || 25, opts = REC_FPS.filter(f => f <= md[3]);
  r.fps = opts.includes(fps) ? fps : opts.filter(f => f <= fps).pop() || opts[0] || 24;
}
/* a recording mode, in its parts: the sensor area it uses (its width in K and its shape), and the file it records */
const OUT_ONLY = /^(UHD|4K DCI|HD|C4K|2K)$/;
function modeParts(label) { const i = label.indexOf(" → "); return i > 0 ? { sensor: label.slice(0, i), out: label.slice(i + 3) } : { sensor: label, out: "" }; }
function sensorText(sn) { return sn.replace(/\bOG\b/, "Open Gate"); }
/* the part of the sensor a recording is read from (Multicam's Sensor coverage), for the cameras whose formats name only the file
   they make (or whose names don't say): each scan mode, the files it records, its area in mm, and the frame rates it allows.
   From the makers' specs and help guides; "≈" marks an area worked out from the pixel's size × the pixels read.
   A row: [scan, the files (| between), area, top frame rate (0: any), lowest frame rate (0: any), a word on it] */
const SCANS = [
  [/\bFX6\b|\bFR7\b/i, [["Full Frame", "4K DCI|UHD", "35.7 × 18.8", 60, 0, "the whole width, scaled"], ["Full Frame, 10% crop", "4K DCI|UHD", "≈32.1 × 18.1", 0, 61, "above 60 fps"],
    ["Full Frame", "HD", "35.7 × 18.8", 0, 0, "the whole width, scaled"], ["Super 35", "HD", "≈23.8 × 13.4", 0, 0, "1.5x crop"]]],
  [/\bFX30\b/i, [["Super 35", "4K DCI|UHD", "≈22.5 × 12.6", 60, 0, "6K read, scaled"], ["Super 35, 1.6x crop", "4K DCI|UHD", "≈14.4 × 8.1", 0, 61, "above 60 fps"],
    ["Super 35", "HD", "≈22.5 × 12.6", 0, 0, "scaled"]]],
  [/\bFX3\b|A7S (Mark )?III\b/i, [["Full Frame", "4K DCI|UHD", "≈35.6 × 20.0", 60, 0, "the whole width, 4.2K read"], ["Full Frame, 1.1x crop", "4K DCI|UHD", "≈32.2 × 18.1", 0, 61, "above 60 fps"],
    ["Full Frame", "HD", "≈35.6 × 20.0", 0, 0, "the whole width, scaled"], ["Super 35", "HD", "≈23.7 × 13.4", 0, 0, "1.5x crop"]]],
  [/\bFX2\b|A7 IV\b/i, [["Full Frame", "4K DCI|UHD", "≈35.9 × 20.2", 30, 0, "7K read, scaled"], ["Super 35", "4K DCI|UHD", "≈23.9 × 13.5", 0, 0, "1.5x crop, 4.6K read; the only choice above 30 fps"],
    ["Full Frame", "HD", "≈35.9 × 20.2", 0, 0, "scaled"], ["Super 35", "HD", "≈23.9 × 13.5", 0, 0, "1.5x crop"]]],
  [/A7S (Mark )?II\b/i, [["Full Frame", "UHD", "≈35.6 × 20.0", 0, 0, "the whole width"], ["Full Frame", "HD", "≈35.6 × 20.0", 60, 0, "scaled"],
    ["Super 35", "HD", "≈23.3 × 13.1", 60, 0, "1.5x crop"], ["2.2x crop", "HD", "≈16.1 × 9.1", 0, 61, "above 60 fps"]]],
  [/A7S\b(?!\s*(Mark|II))/i, [["Full Frame", "UHD|HD", "≈35.6 × 20.0", 0, 0, "the whole width"], ["Super 35", "UHD|HD", "≈23.3 × 13.1", 0, 0, "1.5x crop"]]],
  [/A7 (Mark )?III\b/i, [["Full Frame", "UHD", "≈35.6 × 20.0", 25, 0, "6K read, scaled"], ["Full Frame, 1.2x crop", "UHD", "≈29.7 × 16.7", 0, 26, "at 30 fps"],
    ["Super 35", "UHD|HD", "≈23.7 × 13.4", 0, 0, "1.5x crop"], ["Full Frame", "HD", "≈35.6 × 20.0", 0, 0, "scaled"]]],
  [/FS7/i, [["Super 35", "4K DCI", "24.0 × 12.7", 0, 0, "the whole sensor"], ["Super 35", "UHD", "≈22.5 × 12.7", 0, 0, ""], ["Super 35", "HD", "≈22.5 × 12.7", 0, 0, "scaled"],
    ["Center Scan (≈S16)", "HD", "≈11.3 × 6.3", 0, 0, "2x crop"]]],
  [/FS5/i, [["Super 35", "UHD|HD", "≈22.5 × 12.7", 0, 0, "full scan"], ["Center Scan (≈S16)", "HD", "≈11.3 × 6.3", 0, 0, "2x crop"]]],
  [/FS700/i, [["Super 35", "4K DCI", "24.0 × 12.7", 0, 0, "the whole sensor"], ["Super 35", "UHD|HD", "≈22.5 × 12.7", 0, 0, ""]]],
  [/C300(?!\s*Mark)/i, [["Super 35", "HD", "24.6 × 13.8", 0, 0, "the whole sensor, scaled"]]],
  [/C300 Mark II\b/i, [["Super 35", "4K DCI", "≈26.2 × 13.8", 0, 0, ""], ["Super 35", "UHD", "24.6 × 13.8", 0, 0, ""], ["Super 35", "HD", "24.6 × 13.8", 60, 0, "scaled"],
    ["Super 16 (2K crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/\bC70\b/i, [["Super 35", "4K DCI", "26.2 × 13.8", 0, 0, ""], ["Super 35", "UHD", "≈24.6 × 13.8", 0, 0, ""], ["Super 35", "HD", "≈24.6 × 13.8", 60, 0, "scaled"],
    ["Super 16 (crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/C500 Mark II/i, [["Full Frame", "FF 5.9K", "38.1 × 20.1"], ["Full Frame 4:3", "4:3 4.2K", "≈26.8 × 20.1", 0, 0, "for anamorphic"], ["Full Frame 6:5", "6:5 3.8K", "≈24.1 × 20.1", 0, 0, "for anamorphic"],
    ["Super 35 (crop)", "S35 4K", "≈26.2 × 13.8"], ["Super 16 (crop)", "S16 2K", "≈13.1 × 6.9"],
    ["Full Frame", "4K DCI", "38.1 × 20.1", 60, 0, "5.9K read, scaled"], ["Full Frame", "UHD|HD", "35.7 × 20.1", 60, 0, "scaled"],
    ["Super 35 (crop)", "4K DCI", "≈26.2 × 13.8", 60], ["Super 35 (crop)", "UHD|HD", "≈24.6 × 13.8", 60], ["Super 16 (crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/\bC400\b/i, [["Full Frame", "FF 6K", "36.0 × 19.0"], ["Super 35 (crop)", "S35 4.3K", "26.2 × 13.8"], ["Super 16 (crop)", "S16 2K", "≈13.1 × 6.9"],
    ["Full Frame", "4K DCI", "36.0 × 19.0", 60, 0, "6K read, scaled"], ["Full Frame", "UHD|HD", "33.8 × 19.0", 60, 0, "scaled"],
    ["Super 35 (crop)", "4K DCI", "26.2 × 13.8", 60], ["Super 35 (crop)", "UHD|HD", "≈24.6 × 13.9", 60], ["Super 35, 6% crop", "4K DCI|UHD", "≈24.7 × 13.0", 0, 61, "above 60 fps"],
    ["Super 16 (crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/\bC80\b/i, [["Full Frame", "FF 6K", "36.0 × 19.0"], ["Super 35 (crop)", "S35 4.3K", "26.2 × 13.8"],
    ["Full Frame", "4K DCI", "36.0 × 19.0", 60, 0, "6K read, scaled"], ["Full Frame", "UHD|HD", "33.8 × 19.0", 60, 0, "scaled"],
    ["Super 35 (crop)", "4K DCI", "26.2 × 13.8", 60], ["Super 35 (crop)", "UHD", "≈24.6 × 13.9", 60], ["Super 35, 6% crop", "4K DCI|UHD", "≈24.7 × 13.0", 0, 61, "above 60 fps"],
    ["Super 35 (crop)", "HD", "≈24.6 × 13.9", 0, 0, ""]]],
  [/Ronin 4D/i, [["Full Frame", "6K", "36.0 × 19.0"], ["Full Frame", "C4K|2K", "36.0 × 19.0", 60, 0, "6K read, scaled"], ["Super 35", "C4K|2K", "≈24.5 × 12.9", 0, 0, "the only choice above 60 fps"]]],
  [/Ursa Mini Pro 4\.6K/i, [["Full sensor", "4.6K", "25.34 × 14.25"], ["Full width", "4.6K 2.4:1", "25.34 × 10.56"], ["Window", "4K DCI", "22.52 × 11.88"],
    ["Window", "UHD", "21.12 × 11.88"], ["Scaled from 4.6K", "UHD|HD", "25.34 × 14.25"], ["Window", "HD", "10.56 × 5.94"]]],
  [/Pocket Cinema Camera 4K/i, [["Full sensor", "4K DCI", "18.96 × 10.0"], ["Full width", "4K 2.4:1", "≈18.96 × 7.96"], ["Window", "UHD", "≈17.78 × 10.0"],
    ["Window", "2.8K anamorphic", "≈13.33 × 10.0"], ["Window (≈S16)", "2.6K 16:9", "≈12.44 × 7.0"], ["2.6K window, scaled", "HD", "≈12.44 × 7.0"], ["Full sensor, scaled", "HD", "18.96 × 10.0", 60]]],
  [/Pocket Cinema Camera 6K/i, [["Super 35, full", "6K", "23.10 × 12.99"], ["Full width", "6K 2.4:1", "≈23.10 × 9.63"], ["Window", "5.7K 17:9", "≈21.6 × 11.4"],
    ["Scaled from 5.7K", "4K DCI", "≈21.6 × 11.4"], ["Window", "3.7K 6:5 anamorphic", "≈14.0 × 11.7"], ["Window (≈S16)", "2.8K 17:9", "≈10.8 × 5.7"],
    ["Scaled from 6K", "UHD", "23.10 × 12.99"], ["Scaled from 6K", "HD", "23.10 × 12.99", 60], ["2.8K window, scaled", "HD", "≈10.8 × 5.7", 0, 61, "above 60 fps"]]],
  [/Alexa (Plus|EV)/i, [["16:9", "16:9", "23.76 × 13.37"], ["4:3", "4:3", "23.76 × 17.82"]]],
  [/Venice(?!\s*2)/i, [["4K 17:9, scaled", "HD", "24.3 × 12.8"], ["3.8K 16:9, scaled", "HD", "≈22.8 × 12.8"], ["4K 17:9", "4K DCI", "24.3 × 12.8", 60],
    ["6K 17:9, scaled", "4K DCI", "36.0 × 19.0", 30, 0, "Full Frame licence"], ["3.8K 16:9", "UHD", "≈22.8 × 12.8", 60], ["5.7K 16:9, scaled", "UHD", "≈33.8 × 19.0", 30, 0, "Full Frame licence"]]]];
const camScanRows = e => { for (const [re, rows] of SCANS) if (re.test(e.it.name)) return rows; return null; };
/* the scans a file can be recorded from at this frame rate: the table's rows; a camera with no rows whose formats name only the
   file gets its own named sensor modes (from its other formats) to choose from; null: the format names its sensor area itself */
function camScanOf(e, cd, key, fps) {
  const R = camScanRows(e), keys = cd.m.map(x => modeParts(x[0]).sensor), has = (r, k) => r[1].split("|").includes(k);
  if (R && keys.every(k => R.some(r => has(r, k)))) {
    const f = Number(fps) || 0, seen = new Set(), list = [];
    for (const r of R) if (has(r, key) && (!r[3] || !f || f <= r[3]) && (!r[4] || f >= r[4]) && !seen.has(r[0])) { seen.add(r[0]); list.push({ n: r[0], mm: r[2] || "", note: r[5] || "" }); }
    return list;
  }
  if (keys.every(k => OUT_ONLY.test(k))) {
    const names = [...new Set((recProfile(e.it.name) || []).flatMap(x => x.m.map(m => modeParts(m[0]).sensor)).filter(n => !OUT_ONLY.test(n)))];
    if (names.length) return names.map(n => ({ n: sensorText(n), mm: "", note: "" }));
  }
  return null;
}
/* a Media Calculator value: the camera's format, sensor mode, frame rate, card, card size, or a typed bit rate */
function recSet(l, e, p, k, v) {
  if (k === "mbps") { const n = Math.max(0, Math.min(20000, parseFloat(v) || 0)); if (n) l.rec.mbps = n; else delete l.rec.mbps; return; }
  if (k === "card") { const [id, g] = String(v).split("@"); l.rec.card = id; if (Number(g)) l.rec.gb = Number(g); else delete l.rec.gb; return; }  // "id@256": a plain card, its size
  if (k === "gb") { const g = Number(v); if (g) l.rec.gb = g; else delete l.rec.gb; return; }
  if (k === "fps") { l.rec.fps = Number(v); return; }
  const prof = recProfile(e.it.name); if (!prof) return;
  if (k === "codec") { l.rec.codec = v; recEnsure(l, e, p); }
  if (k === "sensor") {
    const c = prof.find(x => x.n === l.rec.codec); if (!c) return;
    const was = modeParts(l.rec.mode || "").out, opts = c.m.filter(x => modeParts(x[0]).sensor === v);
    const md = opts.find(x => modeParts(x[0]).out === was) || opts[0]; if (!md) return;
    l.rec.mode = md[0]; if (l.rec.fps > md[3]) l.rec.fps = REC_FPS.filter(f => f <= md[3]).pop();
    return;
  }
  if (k === "mode") { l.rec.mode = v; const c = prof.find(x => x.n === l.rec.codec), md = c && c.m.find(x => x[0] === v); if (md && l.rec.fps > md[3]) l.rec.fps = REC_FPS.filter(f => f <= md[3]).pop(); }
}
/* Media Calculator: each camera is one card of tiles, two to a row, a small label over its value.
   A tile to change is filled; a tile that informs is outlined. A tile's choices open in the page, under its row, one line each.
   Under the settings: the card with how many of it, then what they come to */
let mcOpen = null;   // the tile whose choices are open: { id, k }
const splitTail = s => { const i = s.lastIndexOf(" · "); return i > 0 ? [s.slice(0, i), s.slice(i + 3)] : [s, ""]; };
/* "Any camera": a camera from the house's catalog that needn't be on the list, with its own card count (kept per house, apart from the list) */
const isFree = id => /^free\d+$/.test(id || "");
/* with a 2nd unit the calculator shows both units' cameras: "m~<item>" is the main unit's, "u2~<item>" the 2nd unit's */
function mcRoute(p, key) {
  if (/^m~/.test(key || "")) return { p: mainOf(p), id: key.slice(2) };
  if (/^u2~/.test(key || "")) return { p: unit2Of(p) || p, id: key.slice(3) };
  return { p, id: key };
}
function mcFreeList(p) {
  const all = app.settings.mcFree || (app.settings.mcFree = {});
  let list = all[p.houseId];
  if (!Array.isArray(list)) list = all[p.houseId] = list && typeof list === "object" ? [list] : [];  // one camera, as kept before
  if (!list.length) list.push({ id: "", rec: {}, n: 2 });
  for (const f of list) if (f.id && !ITEM.has(f.id)) { f.id = ""; f.rec = {}; }
  return list;
}
const mcFreeOf = (p, id) => { const list = mcFreeList(p); return list[Number(String(id || "free0").slice(4)) || 0] || list[0]; };
/* with more than one camera to compare: each card numbered, with a way to take it away */
const mcFreeHead = (list, id) => list.length > 1 ? `<div class="mc-head"><span>Camera ${Number(id.slice(4)) + 1}</span><button type="button" class="mc-del" data-act="mc-del" data-id="${id}" aria-label="Remove camera ${Number(id.slice(4)) + 1}">Remove</button></div>` : "";
/* the camera list for "Any camera": a search field over every camera of the house, one per line */
const mcCamList = (p, F, fid) => `<div class="mc-panel mc-cams"><label class="mc-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input data-sug="search" type="search" data-mcs placeholder="Search cameras" aria-label="Search cameras" autocomplete="off" enterkeyhint="search"></label>${mcFreeCams(p.houseId).map(k => `<button type="button" class="mc-opt wrap${k === F.id ? " on" : ""}" data-act="mc-pick" data-id="${fid}" data-k="cam" data-v="${esc(k)}" aria-pressed="${k === F.id}"><span class="t-a">${esc(ITEM.get(k).it.name)}</span></button>`).join("")}<p class="mc-none" hidden>No camera by that name</p></div>`;
/* the same camera at both rental houses under different names: one key, so the camera lists show it once */
const CAM_SAME = [[/^sony (ilme-)?fx3$/i, "fx3"], [/^sony venice( 6k)?$/i, "venice"], [/^dji ronin 4d\b/i, "ronin4d"], [/^gopro hero ?black ?7$|^gopro hero7 black$/i, "gopro7"], [/^arri alexa 35( production set.*)?$/i, "alexa35"]];
/* one camera model however a rental house writes it: "Sony FX6 Full-Frame Cinema Camera", "SONY PXW-FX6", "SONY PXW FX6" */
const camModelBase = n => n.trim().replace(/\s+(full-frame |digital |s35 )*(cinema |mirrorless |digital |box |action )*camera$/i, "").replace(/^sony (pxw|ilme)[- ]?/i, "Sony ").replace(/^canon (eos )?/i, "Canon ");
const camModelKey = n => { const b = camModelBase(n); for (const [re, k] of CAM_SAME) if (re.test(b)) return "=" + k; return qKey(b); };
const mcFreeCams = houseId => { const seen = new Set();
  return [...ITEM.keys()].filter(k => { const x = ITEM.get(k); if (!(houseId === "any" || x.h.id === houseId) || !hasRec(x) || /\bfor\b/i.test(x.it.name)) return false; const n = camModelKey(x.it.name); if (seen.has(n)) return false; seen.add(n); return true; }).sort((a, b) => ITEM.get(a).it.name.localeCompare(ITEM.get(b).it.name)); };
function mediaCamHtml(p, id) {
  const key = id; ({ p, id } = mcRoute(p, id));
  const unitTag = key !== id ? (/^u2~/.test(key) ? "2nd Unit" : "Main Unit") : "";
  const free = isFree(id), F = free ? mcFreeOf(p, id) : null, list = free ? mcFreeList(p) : null;
  const l = free ? F : p.items[id], e = ITEM.get(free ? F.id : id);
  if (free && !e) {  // no camera chosen yet: only the Camera tile, and its list
    const open = mcOpen && mcOpen.id === id ? mcOpen.k : "";
    return `<div class="media-cam" id="mc-${id}">${mcFreeHead(list, id)}<div class="mc-set"><div class="mc-pair one"><button type="button" class="mc-tile tap${open === "cam" ? " on" : ""}" data-act="mc-open" data-id="${id}" data-k="cam" aria-expanded="${open === "cam"}"><span class="t-l"><span>Camera</span></span><span class="t-v">Choose a camera</span></button></div>${open === "cam" ? mcCamList(p, F, id) : ""}</div></div>`;
  }
  if (!l || !e) return "";
  recEnsure(l, e, p);
  const fit = cardChoices(e, mcHouseOf(p, e)), choices = fit.length ? fit : allCards(mcHouseOf(p, e)), card = l.rec.card, r = recResult(l, e), onList = free ? F.n : card && p.items[card] ? lineQty(p.items[card]) : 0;
  const c = r.c, md = r.md, u = esc(key), open = mcOpen && mcOpen.id === key ? mcOpen.k : "";
  const cardName = card ? ITEM.get(card)?.it.name || "" : "", sizeUnknown = card && !!mediaSizesOf(card);
  const lab = (label, x) => `<span class="t-l"><span>${label}</span>${x ? `<span class="t-x">${x}</span>` : ""}</span>`;
  const val = a => `<span class="t-v">${a}</span>`;
  const tap = (k, label, a, x) => `<button type="button" class="mc-tile tap${open === k ? " on" : ""}" data-act="mc-open" data-id="${u}" data-k="${k}" aria-expanded="${open === k}">${lab(label, x)}${val(a)}</button>`;
  const info = (label, a, x) => `<div class="mc-tile info">${lab(label, x)}${val(a)}</div>`;
  const opt = (k, v, on, a, b) => `<button type="button" class="mc-opt${on ? " on" : ""}" data-act="mc-pick" data-id="${u}" data-k="${k}" data-v="${esc(String(v))}" aria-pressed="${on}"><span class="t-a">${a}</span>${b ? `<span class="t-b">${b}</span>` : ""}</button>`;
  const grp = t => `<div class="mc-grp">${esc(t)}</div>`;
  const px = x => `${x.m[1]}×${x.m[2]}`, notes = REC_NOTE[recKey(e.it.name)] || {}, note = x => notes[x.m[0]] || "";
  const parts = (c ? c.m : []).map(x => ({ m: x, ...modeParts(x[0]) })), now = parts.find(x => x.m === md) || parts[0];
  const kOf = sn => (sn.match(/\b\d+(?:\.\d+)?K\b/) || [""])[0];
  const outOnly = parts.length && parts.every(x => !x.out && OUT_ONLY.test(x.sensor));
  const cardOpt = x => { const [a, b] = splitTail(cardLabel(x.name, e.it.name)); return opt("card", x.id, card === x.id, esc(a), esc(b)); };
  // the choices of the open tile
  const panel = k => {
    if (open !== k) return "";
    let body = "";
    if (k === "codec") body = r.prof.map(x => opt(k, x.n, x === c, esc(x.n))).join("");
    else if (k === "fps") body = `<div class="mc-chips">${REC_FPS.filter(f => !md || f <= md[3]).map(f => opt(k, f, l.rec.fps === f, fpsLabel(f))).join("")}</div>`;
    else if (k === "mode" && outOnly) body = parts.map(x => opt(k, x.m[0], x === now, esc(x.sensor), px(x))).join("");
    else if (k === "sensor") {  // only the sensor areas, one line each
      body = [...new Set(parts.map(x => x.sensor))].map(sn => opt(k, sn, sn === now.sensor, esc(sensorText(sn)))).join("");
    } else if (k === "mode") {  // the recording resolutions this sensor area makes
      body = parts.filter(x => x.sensor === now.sensor).map(x => opt(k, x.m[0], x === now, esc(x.out || kOf(x.sensor) || px(x)), px(x) + (note(x) ? ` · ${note(x)}` : ""))).join("");
    } else if (k === "cam") return mcCamList(p, F, id);
    else if (k === "card") {
      const types = [...new Set(choices.map(x => x.type))];
      body = types.length > 1 ? types.map(t => grp(t) + choices.filter(x => x.type === t).map(cardOpt).join("")).join("") : choices.map(cardOpt).join("");
    } else if (k === "gb") body = `<div class="mc-chips three">${(mediaSizesOf(l.rec.card) || []).map(g => opt(k, g, l.rec.gb === g, g >= 1000 ? g / 1000 + "TB" : g + "GB")).join("")}</div>`;
    return `<div class="mc-panel">${body}</div>`;
  };
  const pair = (a, b, ...ks) => `<div class="mc-pair${b ? "" : " one"}">${a}${b || ""}</div>${ks.map(panel).join("")}`;
  // the settings
  const mbps = r.rate ? r.rate * 8 / 1e6 : 0;
  let set = "";
  if (r.prof && c) {
    // Format with what it records; the sensor area with the file it makes; the frame rate with the bit rate it comes to
    set += pair(tap("codec", "Codec", esc(c.n)), info("Color sampling", r.cs ? esc(r.cs) : "–"), "codec");
    // the recording resolution: its size, and after it the file's name (UHD, 2K…) or a note on a size the maker doesn't give
    const rr = x => { const t = x.out ? esc(x.out) : note(x); return px(x) + (t ? ` <span class="t-b">${t}</span>` : ""); };
    if (now) set += outOnly ? pair(tap("mode", "Resolution", esc(now.sensor)), info("File resolution", px(now)), "mode")
      : pair(tap("sensor", "Sensor coverage", esc(sensorText(now.sensor))), parts.filter(x => x.sensor === now.sensor).length > 1 ? tap("mode", "File resolution", rr(now)) : info("File resolution", rr(now)), "sensor", "mode");
    set += pair(tap("fps", "Frame rate", `${fpsLabel(l.rec.fps)} fps`), info("Bit rate", mbps ? `${Math.round(mbps).toLocaleString("en-US")} Mbps` : "–"), "fps");
  } else set += `<div class="mc-pair one"><label class="mc-tile tap mc-inp"><span class="t-l">Bit rate</span><span class="t-v"><input type="number" inputmode="decimal" min="1" max="20000" placeholder="0" data-rec="mbps" data-id="${u}" value="${l.rec.mbps || ""}"><i>Mbps</i></span></label></div>`;
  // the card, how many of it, and what they come to
  let media = "";
  if (!choices.length) media = pair(info("Media", `Not in ${esc(houseById(mcHouseOf(p, e))?.name || "the")} catalog`));
  else {
    const [ca, cb] = card ? splitTail(cardLabel(cardName, e.it.name)) : ["Choose", ""];
    media = `<div class="mc-card${open === "card" ? " on" : ""}"><button type="button" class="mc-tile" data-act="mc-open" data-id="${u}" data-k="card" aria-expanded="${open === "card"}">${lab("Media")}${val(esc(ca) + (cb ? ` <span class="t-b">${esc(cb)}</span>` : ""))}</button>${card ? `<span class="mc-step"><button type="button" data-act="mq" data-id="${u}" data-d="-1" aria-label="One card less"${onList ? "" : " disabled"}>−</button><b>${onList}</b><button type="button" data-act="mq" data-id="${u}" data-d="1" aria-label="One card more">+</button></span>` : ""}</div>${panel("card")}`;
    if (sizeUnknown) media += pair(tap("gb", "Media size", l.rec.gb ? (l.rec.gb >= 1000 ? l.rec.gb / 1000 + "TB" : l.rec.gb + "GB") : "Choose"), "", "gb");
  }
  const total = onList && r.per ? fmtDur(r.per * onList) : "–";
  return `<div class="media-cam" id="mc-${u}">
    ${free ? mcFreeHead(list, id) : `<h3 class="mc-name">${tile("cam", "mc-t")}<span class="mc-nm">${esc(l.name)}</span>${lineQty(l) > 1 ? ` <small>× ${lineQty(l)}</small>` : ""}${unitTag ? `<span class="mc-unit">${unitTag}</span>` : ""}</h3>`}
    <div class="mc-set">${free ? pair(tap("cam", "Camera", esc(e.it.name)), "", "cam") : ""}${set}</div>
    <div class="mc-media">${media}<div class="mc-res" aria-live="polite"><div><span class="t-l">Per card</span><b>${r.per ? fmtDur(r.per) : "–"}</b></div><div><span class="t-l">Total</span><b>${total}</b></div></div></div>
  </div>`;
}
/* a tile's choices: open and close them; a tap elsewhere, or Escape, closes them */
function mcToggle(p, id, k) {
  mcOpen = mcOpen && mcOpen.id === id && mcOpen.k === k ? null : { id, k };
  mediaRedraw(p);
  if (mcOpen && k === "cam") { requestAnimationFrame(() => document.getElementById("mc-" + id)?.querySelector("[data-mcs]")?.focus({ preventScroll: true })); return; }
  if (mcOpen) requestAnimationFrame(() => { const pn = document.getElementById("mc-" + id)?.querySelector(".mc-panel"); (pn?.querySelector(".mc-opt.on") || pn)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
}
document.addEventListener("input", e => {
  const t = e.target;
  if (t && t.dataset && t.dataset.pktxt !== undefined && dd[t.dataset.pktxt]) { dd[t.dataset.pktxt].text = t.value; return; } if (!t || !t.matches || !t.matches("[data-mcs]")) return;
  const words = t.value.toLowerCase().split(/\s+/).filter(Boolean), list = t.closest(".mc-cams"); let shown = 0;
  list.querySelectorAll(".mc-opt").forEach(o => { const hit = words.every(w => o.textContent.toLowerCase().includes(w)); o.hidden = !hit; shown += hit; });
  list.querySelector(".mc-none").hidden = shown > 0;
});
/* a sideways swipe moves between the production's pages, in the bottom bar's order, with the Media Calculator's
   two views as two stops: Add Gear · Favorites · Camera List · My list · Any camera. Not on things that scroll sideways
   or are being dragged, not while typing, in a dialog, the preview or the edit mode */
/* each page keeps where you were on it: its scroll, per production */
const tabKey = (tab, mode) => (app.pid || "") + ":" + tab + (tab === "media" ? ":" + (mode || "list") : "");
function tabSave() { if (app.view === "production") (app.scrolls || (app.scrolls = {}))[tabKey(app.tab, app.mcMode)] = window.scrollY; }
const tabSaved = (tab, mode) => (app.scrolls || {})[tabKey(tab, mode)] || 0;
const SWIPE_TABS = [["add"], ["list"], ["fav"]]   /* the order of the bottom bar, left to right: Favorites at the right end */, SWIPE_MEDIA = [["media", "list"], ["media", "free"]];
const swStops = () => app.tab === "media" ? SWIPE_MEDIA : SWIPE_TABS;
const sw = { x: 0, y: 0, t: 0, ok: false, dir: 0, ghost: null, side: 0, gTop: 0 };
const swHere = () => swStops().findIndex(([tab, mode]) => tab === app.tab && (!mode || mode === (app.mcMode || "list")));
const swCalm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const swPane = () => document.getElementById("tabpane");
let swExtra = "";  // what sits under the production's name (dates, unit, info), drawn into the page beside
const swSeg = () => document.getElementById("mcseg");
/* what moves with the finger: the page, and the My list | Any camera bar only when leaving the Media tab */
const swSig = el => el.textContent.replace(/\s+/g, " ").trim() + "|" + [...el.querySelectorAll("input")].map(i => i.placeholder + "=" + i.value).join(",");
function swMove(x, how, side) {
  const fade = how === "none" ? "none" : `${how}, ${how.replace("transform", "opacity")}`, gx = x + (sw.side || side) * innerWidth, k = Math.min(1, Math.abs(x) / innerWidth);
  const pane = swPane(); if (pane) { pane.style.transition = how; pane.style.transform = x ? `translateX(${x}px)` : ""; }
  // what both pages have, at the same place (the name, the dates, the search row): stays where it is; if its words differ they cross-fade
  for (const { live, twin, same, inPane, kept } of sw.keeps || []) {
    if (!kept) { if (!inPane) { live.style.transition = how; live.style.transform = x ? `translateX(${x}px)` : ""; } continue; }  // not at the same place: it goes with its page
    if (inPane) { live.style.transition = fade; live.style.transform = x ? `translateX(${-x}px)` : ""; } else live.style.transition = fade;
    live.style.opacity = x && !same ? Math.max(0, 1 - 2 * k) : "";
    twin.style.transition = fade; twin.style.transform = `translateX(${-gx}px)`; twin.style.opacity = same ? 0 : Math.max(0, 2 * k - 1);  // one out, then the other in
  }
  // with no picture beside it (at the first or last page) the bar under the name goes along with its page
  if (!sw.ghost) { const seg = swSeg(); if (seg) { seg.style.transition = how; seg.style.transform = x ? `translateX(${x}px)` : ""; } }
  const seg = swSeg(), to = swStops()[swHere() + side], segKept = (sw.keeps || []).some(q => q.kept && q.live === seg);
  if (seg) { const m = seg.querySelector(".mc-mode"), base = (app.mcMode || "list") === "free" ? 1 : 0;
    if (m) { m.style.setProperty("--mcd", how === "none" ? "0s" : ".2s"); m.style.setProperty("--mcp", segKept && to && to[0] === "media" ? Math.min(1, Math.max(0, base - x / innerWidth)) : base); } }
}
/* the next page, drawn beside the one under the finger, so it shows while the finger moves */
function swPageHtml(stop) {
  const p = cur(), h = houseById(p.houseId), was = { tab: app.tab, mode: app.mcMode, open: mcOpen };
  app.tab = stop[0]; if (stop[1]) app.mcMode = stop[1]; mcOpen = null;
  let html = ["", ""];
  try { html = [stop[0] === "media" ? mcSegHtml(false) : "", (stop[0] === "media" || stop[0] === "fav" ? "" : swExtra) + (stop[0] === "add" ? viewCatalog(p, h) : stop[0] === "fav" ? viewFavorites(p, h) : stop[0] === "media" ? viewMedia(p, h) : viewList(p, h))]; }
  finally { app.tab = was.tab; app.mcMode = was.mode; mcOpen = was.open; }
  return html;  // a picture of it, drawn after the live page, so the live page's ids stay the ones found first
}
function swGhost(side, toStop) {
  swDropGhost();
  const to = toStop || swStops()[swHere() + side], pane = swPane(), head = document.querySelector('#view > [data-keep="head"]');
  if (!to || !pane || !head) return;
  const [segHtml, body] = swPageHtml(to);
  const g = document.createElement("div");
  g.className = "swghost"; g.setAttribute("aria-hidden", "true");
  g.innerHTML = `<div class="app">${head.outerHTML}${segHtml}<div class="tabpane">${body}</div></div>`;
  // the picture's column exactly where the live page's column is, so nothing changes width when it lands
  const col = pane.closest(".app"), cr = col && col.getBoundingClientRect(), ga = g.firstChild;
  if (cr) Object.assign(ga.style, { width: cr.width + "px", maxWidth: "none", marginLeft: cr.left + "px", marginRight: "0", paddingTop: "0" });
  g.style.transform = `translateX(${side * innerWidth}px)`;
  // the picture stops at the bottom bar: the bar stays on top, all the way (the app's column is a layer of its own, under the picture)
  const nb = document.querySelector(".navbar:not([hidden])"); g.style.bottom = nb ? nb.getBoundingClientRect().height + "px" : "0px";
  g.style.top = "0px"; document.body.appendChild(g);
  // the next page drawn where you left it: its own scroll, as far as it can go
  const headDoc = head.getBoundingClientRect().top + window.scrollY, appPad = parseFloat(getComputedStyle(col).paddingBottom) || 0;
  const most = Math.max(0, headDoc + ga.offsetHeight + appPad + (document.documentElement.scrollHeight - (col.getBoundingClientRect().bottom + window.scrollY)) - innerHeight);
  const S = Math.min(tabSaved(to[0], to[1]), most), top = headDoc - S;
  g.style.top = top + "px";
  sw.keeps = [...document.querySelectorAll('#view [data-keep]')].map(el => { const t = g.querySelector(`[data-keep="${el.dataset.keep}"]`);
    return t && { live: el, twin: t, same: swSig(el) === swSig(t), inPane: pane.contains(el), kept: Math.abs(t.getBoundingClientRect().top - el.getBoundingClientRect().top) < 1 }; }).filter(Boolean);
  // what this page has and the next one doesn't (the bar under the name, the dates) goes with its page
  sw.keeps.push(...[...document.querySelectorAll('#view > [data-keep]')].filter(el => !g.querySelector(`[data-keep="${el.dataset.keep}"]`)).map(el => ({ live: el, twin: null, inPane: false, kept: false })));
  Object.assign(sw, { ghost: g, side, gS: S });
}
function swDropGhost() {
  (sw.keeps || []).forEach(({ live }) => { live.style.transition = live.style.transform = live.style.opacity = ""; });
  const seg = swSeg(); if (seg) seg.style.transition = seg.style.transform = "";
  sw.keeps = [];
  if (sw.ghost) { sw.ghost.remove(); sw.ghost = null; sw.side = 0; }
}
const swEase = "cubic-bezier(.2,.8,.2,1)";
document.addEventListener("touchstart", e => {
  sw.ok = false; sw.dir = 0; swDropGhost();
  if (e.touches.length !== 1 || app.view !== "production" || app.sel || app.editing) return;
  if (document.getElementById("modal") || document.getElementById("preview") || document.body.classList.contains("kb-up")) return;
  const t = e.target;
  if (t.closest && t.closest("input, textarea, select, [data-drag], .chips, .f-ruler, .nsel-list, .navbar, [data-noswipe]")) return;
  for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return;
  Object.assign(sw, { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), ok: true });
}, { passive: true });
document.addEventListener("touchmove", e => {
  if (!sw.ok || e.touches.length !== 1 || (typeof drag !== "undefined" && drag.on)) return;
  const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
  if (!sw.dir) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw.ok = false; return; } if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.8) sw.dir = 1; else return; }
  const pane = swPane(); if (!pane || swCalm()) return;
  const side = dx < 0 ? 1 : -1, edge = !swStops()[swHere() + side];
  if (!edge && sw.side !== side) swGhost(side);
  if (edge) swDropGhost();
  const x = edge ? dx * 0.25 : dx;  // at the first or last page it gives a little, then springs back
  swMove(x, "none", side);
  if (sw.ghost) { sw.ghost.style.transition = "none"; sw.ghost.style.transform = `translateX(${x + side * innerWidth}px)`; }
}, { passive: true });
function swBack() {
  const pane = swPane(), g = sw.ghost, side = sw.side;
  if (pane) { swMove(0, `transform .24s ${swEase}`, side || 1); setTimeout(() => { pane.style.transition = ""; const s2 = swSeg(); if (s2) s2.style.transition = ""; (sw.keeps || []).forEach(({ live }) => { live.style.transition = ""; }); }, 260); }
  if (g) { g.style.transition = `transform .24s ${swEase}`; g.style.transform = `translateX(${side * innerWidth}px)`; setTimeout(() => { if (sw.ghost === g) swDropGhost(); else g.remove(); }, 260); }
}
function swGo(to, side) {
  const pane = swPane(), g = sw.ghost, gS = sw.gS, calm = swCalm() || !g;
  const show = () => {
    tabSave();
    if (to[1]) app.mcMode = to[1];
    mcOpen = null;
    const sameTab = to[0] === app.tab;
    if (!sameTab) { app.tab = to[0]; app.editing = null; }
    render();
    // the new page where its picture was: where you left it
    window.scrollTo(0, g ? gS : tabSaved(app.tab, app.mcMode));
    requestAnimationFrame(() => { if (sw.ghost === g) swDropGhost(); else if (g) g.remove(); });
  };
  // the bottom bar stays where it is; only its pill moves on to the page that's coming
  document.querySelectorAll(".navbar .nav-tab").forEach(t => t.setAttribute("aria-selected", String(t.dataset.tab === to[0])));
  if (calm) { swDropGhost(); show(); return; }
  const d = ".2s";
  swMove(-side * innerWidth, `transform ${d} ${swEase}`, side);
  g.style.transition = `transform ${d} ${swEase}`; g.style.transform = "translateX(0)";
  setTimeout(show, 200);
}
document.addEventListener("touchend", e => {
  if (!sw.ok) return; sw.ok = false;
  if (typeof drag !== "undefined" && drag.on) { swBack(); return; }
  const c = e.changedTouches[0], dx = c.clientX - sw.x, dy = c.clientY - sw.y, dt = Date.now() - sw.t;
  const side = dx < 0 ? 1 : -1, here = swHere(), to = swStops()[here + side];
  // far enough, or a quick flick
  const go = here >= 0 && to && Math.abs(dx) >= Math.abs(dy) * 1.8 && (Math.abs(dx) > innerWidth * 0.3 || (Math.abs(dx) > 50 && dt < 300));
  if (!go) { swBack(); return; }
  buzz("tap");
  if (!sw.ghost && !swCalm()) swGhost(side);  // a quick flick that never drew it
  swGo(to, side);
}, { passive: true });
document.addEventListener("touchcancel", () => { if (sw.ok) { sw.ok = false; swBack(); } }, { passive: true });
function mcClose() { if (!mcOpen) return; mcOpen = null; const p = cur(); if (p) mediaRedraw(p); }
document.addEventListener("keydown", e => { if (e.key === "Escape" && mcOpen) { e.stopPropagation(); mcClose(); } }, true);
/* the bottom bar's icons, in one line style */
const NAV_SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NAV_ICON = {
  add: NAV_SVG(`<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/>`),
  fav: NAV_SVG(`<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>`),
  list: NAV_SVG(`<rect x="4.5" y="4.5" width="15" height="16" rx="3"/><path d="M9 3.5h6v2.5H9zM8.5 11h7M8.5 15h4.5"/>`),
  tools: NAV_SVG(`<path d="M14.500 5.500a4 4 0 0 0-5 5L4 16l4 4 5.500-5.500a4 4 0 0 0 5-5l-2.500 2.500-2.500-.5-.5-2.500z"/>`),
  grid: NAV_SVG(`<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>`),
  media: NAV_SVG(`<path d="M8.5 3.5h7l3.5 3.5v12a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 7 19V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M10.5 7v2.5M13 7v2.5M15.5 7.5v2"/>`)
};
/* ---------- More tools: the tools that aren't on the start page, one row each ---------- */
const CARDS_ICON = NAV_SVG(`<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><rect x="5.8" y="8.3" width="4.6" height="4.6" rx="1"/><path d="M13 9h5M13 12h3.5M5.8 15.8h12.2"/>`);
const CAM_COPY_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/></svg>`;
const TRASH_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
const COLS_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>`;
function viewTools() {
  const row = (act, icon, t, s, extra) => `<button class="tool-row" type="button" data-act="${act}"${extra || ""}>${tile(icon, "hs-i")}<span class="tl-t"><b>${t}</b><span>${s}</span></span>${CHEV_R}</button>`;
  return `${pageHead("More tools")}
    <section class="pad tools-list">
      ${row("mcalc", "card", "Media calculator", "Recording time on a card, per camera")}
      ${row("cams", "idcard", "Multicam management", "Each camera's setup, and its card")}
      ${row("lensfind", "lens", "Find a lens", "By focal length, per rental house")}
      ${row("prep", "list", "Prep Checklist", "Check the gear, your to-dos, and notes")}
      ${row("lenscard", "file", "Lens Cards", "Your list's lenses and close focus, to print")}
      ${row("rules-open", "box", "Packages", "Items that come in together", ` data-to="pkg"`)}
    </section>`;
}

/* ---------- Prep Checklist: for a production's prep day. Three tabs:
   Gear: the list's gear, a check by each item once it's gone over and found right, and a note by any item that needs attention;
   To-do: a checklist of the user's own, ticked off line by line;
   Notes: a notepad, free writing.
   It opens on the production whose prep is nearest (or the one last worked on), never asks for a list first: To-do and Notes work
   with no list at all. A production's checklist travels with it (its account copy too); a copy of a production starts fresh. ---------- */
const pcLists = () => app.productions.filter(x => !isArchived(x)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
const pcMains = () => pcLists().filter(x => !(x.mainOf && findProd(x.mainOf)) && prodHasGear(x));   // the picker: one row a production with gear; its 2nd Unit is reached by the switch
function pcListId() {
  const k = app.settings.pcList; if (k === "none") return "";
  const kp = k && findProd(k);
  if (kp && pickable(kp)) { if (hasGear(kp)) return k; const o = kp.mainOf ? mainOf(kp) : unit2Of(kp); if (hasGear(o)) return o.id; }   // the chosen unit, or its other unit when only that one has gear
  const t = todayIso(), ls = pcLists().filter(hasGear);
  // no choice yet: a prep today, else the nearest prep or shoot ahead, else the list last worked on
  const live = ls.find(x => x.prep === t); if (live) return live.id;
  const ahead = ls.map(x => [x, [x.prep, x.shootStart].filter(d => d && d >= t).sort()[0]]).filter(x => x[1]).sort((a, b) => a[1] < b[1] ? -1 : 1)[0];
  return ahead ? ahead[0].id : ls[0] ? ls[0].id : "";
}
const pcCur = () => findProd(pcListId()) || null;
function pcData(p) {
  const d = p ? (p.check || (p.check = {})) : (app.settings.pcFree || (app.settings.pcFree = {}));
  if (p && (!d.ok || typeof d.ok !== "object")) d.ok = {};
  if (p && (!d.note || typeof d.note !== "object")) d.note = {};
  if (!Array.isArray(d.todo)) d.todo = [];
  if (typeof d.pad !== "string") d.pad = "";
  return d;
}
const pcSave = p => p ? touch(p) : touchSettings();
/* the gear lines, in the list's own order and sections */
function pcLines(p) {
  const by = linesBySection(p), out = [];
  for (const s of allSections()) { const ls = (by[s.id] || []).filter(([, l]) => lineQty(l) > 0); if (ls.length) out.push([s, ls]); }
  return out;
}
const pcCount = p => { const d = pcData(p), ids = Object.keys(p.items).filter(id => lineQty(p.items[id]) > 0); return { n: ids.length, ok: ids.filter(id => d.ok[id]).length, att: ids.filter(id => (d.note[id] || "").trim()).length }; };
const PC_CK = `<span class="pc-ck" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>`;
function pcRowHtml(p, id, l) {
  const d = pcData(p), ok = !!d.ok[id], note = (d.note[id] || "").trim(), open = app.pcNote === id;
  const wl = l.tx !== undefined, q = wl && !wlBal(l) ? "" : `${lineQty(l)}×`;
  const sub = [wl && !wlBal(l) ? [l.tx ? `${l.tx}x TX` : "", l.rx ? `${l.rx}x RX` : ""].filter(Boolean).join(" · ") : "", ...(l.children || []).map(c => `${c.qty ? c.qty + "x " : ""}${c.name}`)].filter(Boolean);
  return `<li class="pc-row${ok ? " ok" : ""}${note ? " att" : ""}" data-pcrow="${esc(id)}">
    <div class="pc-main" data-act="pc-ok" data-id="${esc(id)}" role="checkbox" aria-checked="${ok}" tabindex="0">${PC_CK}
      <span class="pc-q num">${q}</span>
      <span class="pc-n"><span dir="auto">${esc(l.name)}</span>${sub.length ? `<small dir="auto">${esc(sub.join(" · "))}</small>` : ""}${note && !open ? `<em class="pc-nt" dir="auto">${esc(note)}</em>` : ""}</span></div>
    <button class="pc-nb${note ? " on" : ""}" type="button" data-act="pc-note" data-id="${esc(id)}" aria-expanded="${open}" aria-label="${note ? "Change the note" : "Add a note"}" title="Note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg></button>
    ${open ? `<div class="pc-note"><textarea class="pc-note-in" data-pcnote="${esc(id)}" rows="2" dir="auto" maxlength="400" placeholder="What needs attention?">${esc(d.note[id] || "")}</textarea><button class="btn sm" type="button" data-act="pc-note-done">Done</button></div>` : ""}</li>`;
}
const PC_EYE = '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="3"/>';
const PC_EYE_OFF = '<path d="M3 3l18 18M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.6 3.3M6.6 7.6A16 16 0 0 0 2.5 12S6 18 12 18a9 9 0 0 0 4.4-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';
function viewPrep() {
  const p = pcCur(), id = p ? p.id : "", d = pcData(p);
  const tab = !p && (app.pcTab || "gear") === "gear" ? "todo" : app.pcTab || "gear";
  const m = p ? mainOf(p) : null, q = p && hasGear(m) && hasGear(unit2Of(p)) ? unit2Of(p) : null, ls = pcMains(), curL = m;   // the unit switch: only when both units have gear
  const opts = ls.map(x => `<option value="${esc(x.id)}"${m && x.id === m.id ? " selected" : ""}${listDir(x.name)}>${esc(x.name || "Untitled production")}</option>`).join("") + `<option value="none"${id ? "" : " selected"}>No list · to-dos and notes</option>`;
  const unitSw = q ? `<div class="seg sm unit-sw pc-unit" role="group" aria-label="Unit">${[[m, "Main Unit"], [q, "2nd Unit"]].map(([x, t]) => `<button type="button" data-act="pc-unit" data-id="${esc(x.id)}" aria-pressed="${x.id === p.id}">${t}</button>`).join("")}</div>` : "";
  const c = p ? pcCount(p) : null, td = d.todo, tdOk = td.filter(x => x.done).length;
  const tabBtn = (v, t, n) => `<button type="button" role="tab" data-act="pc-tab" data-v="${v}" aria-selected="${tab === v}">${t}${n ? `<span class="num">${n}</span>` : ""}</button>`;
  let body = "";
  if (tab === "gear") {
    if (!c.n) body = `<p class="hint">No gear on this list yet. Add it in the list, and it comes here to be checked.</p>`;
    else {
      const hide = !!app.settings.pcHide, att = !!app.pcAtt;
      body = `<div class="pc-bar"><div class="pc-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${c.n}" aria-valuenow="${c.ok}" aria-label="Gear checked"><i style="width:${Math.round(c.ok / c.n * 100)}%"></i></div>
        <span class="pc-cnt"><b class="num" id="pcOk">${c.ok}</b> of <span class="num">${c.n}</span> checked${c.att ? ` · <button class="pc-attn" type="button" data-act="pc-att">${c.att} to look at</button>` : ""}</span>
        <button class="iconbtn sm" type="button" data-act="pc-hide" aria-pressed="${hide}" aria-label="${hide ? "Show checked items" : "Hide checked items"}" title="${hide ? "Show checked" : "Hide checked"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${hide ? PC_EYE_OFF : PC_EYE}</svg></button>
        <button class="iconbtn sm pc-attf" type="button" data-act="pc-att" aria-pressed="${att}" aria-label="${att ? "Show all the gear" : "Only the items with a note"}" title="${att ? "Show all" : "Only items with a note"}"${c.att || att ? "" : " disabled"}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4.2"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg></button></div>
        ${pcLines(p).map(([s, rows]) => { const okN = rows.filter(([k]) => d.ok[k]).length, shown = rows.filter(([k]) => (!hide || !d.ok[k]) && (!att || (d.note[k] || "").trim()));
          return shown.length ? `<div class="pc-sec"><h3><span>${esc(secName(s.id))}</span><span class="num" data-pcsec="${esc(s.id)}">${okN}/${rows.length}</span></h3><ul class="pc-rows">${shown.map(([k, l]) => pcRowHtml(p, k, l)).join("")}</ul></div>` : ""; }).join("")}
        ${att && !c.att ? `<p class="hint pc-done">No item has a note.</p>` : hide && c.ok === c.n ? `<p class="hint pc-done">Everything is checked.</p>` : ""}`;
    }
  } else if (tab === "todo") body = `<div class="nt-pane nt-todo">${ckListHtml(td, "pc", "Lines to tick off later: a reminder now, the proof it's done once it is. It's the same list as the Notes page's Checklist.")}</div>`;
  else {   // the notepad: the same editor as the Notes page's (its toolbar, sizes, colors, alignment, each line right to left when it's Hebrew)
    const m = ntModel({ notesRich: d.padRich, notes: d.pad });
    body = `<div class="nt-pane nt-padpane">${ntBarHtml()}
      <div class="nt-ed${m.length ? "" : " empty"}" id="f-notes" contenteditable="true" dir="auto" role="textbox" aria-multiline="true" aria-label="Notes" spellcheck="true">${ntHtml(m, false)}</div>
      <span class="hint pc-saved"><b id="pcSaved" class="me-saved" hidden>✓ Saved</b></span></div>`;
  }
  return `${pageHead("Prep Checklist")}
    <section class="pad pc-page">
      <div class="field lc-top"><select id="pc-list" aria-label="Which list"${listDir(curL && curL.name)}>${opts}</select></div>
      ${unitSw}
      <div class="pc-tabs" role="tablist">${p ? tabBtn("gear", "Gear", `${c.ok}/${c.n}`) : ""}${tabBtn("todo", "To-do", td.length ? `${tdOk}/${td.length}` : "")}${tabBtn("notes", "Notes", d.pad.trim() ? "•" : "")}</div>
      ${body}
    </section>`;
}
/* a check: on the row itself, its section's count and the bar above; nothing else is drawn again (unless checked items are hidden) */
function pcToggle(id) {
  const p = pcCur(); if (!p || !p.items[id]) return;
  const d = pcData(p); if (d.ok[id]) delete d.ok[id]; else d.ok[id] = Date.now();
  buzz(d.ok[id] ? "tick" : "tap"); pcSave(p);
  if (app.settings.pcHide) { rerenderKeepScroll(); return; }
  const row = document.querySelector(`.pc-row[data-pcrow="${CSS.escape(id)}"]`), on = !!d.ok[id];
  if (row) { row.classList.toggle("ok", on); row.querySelector(".pc-main")?.setAttribute("aria-checked", String(on)); if (on) replay(row.querySelector(".pc-ck"), "pop"); }
  const c = pcCount(p), bar = document.querySelector(".pc-prog");
  if (bar) { bar.setAttribute("aria-valuenow", c.ok); bar.firstElementChild.style.width = (c.n ? Math.round(c.ok / c.n * 100) : 0) + "%"; }
  const ok = document.getElementById("pcOk"); if (ok) ok.textContent = c.ok;
  const tabN = document.querySelector('.pc-tabs [data-v="gear"] .num'); if (tabN) tabN.textContent = `${c.ok}/${c.n}`;
  const sec = row && row.closest(".pc-sec"), sn = sec && sec.querySelector("[data-pcsec]");
  if (sn) sn.textContent = `${sec.querySelectorAll(".pc-row.ok").length}/${sec.querySelectorAll(".pc-row").length}`;
}
function pcAdd() {
  const i = document.getElementById("pc-add"), t = i && i.value.trim(); if (!t) { if (i) i.focus(); return; }
  const p = pcCur(); pcData(p).todo.push({ id: uid("t"), t: t.slice(0, 200), done: false }); pcSave(p); buzz("tap");
  rerenderKeepScroll(); document.getElementById("pc-add")?.focus();
}
/* notes are kept as they are typed: the notepad, and an item's note (the row shows it once its editor closes) */
let pcT = 0;
function pcKeep(t) {
  const p = pcCur(), d = pcData(p);
  if (p && t.dataset.pcnote) { const v = t.value.slice(0, 400), k = t.dataset.pcnote; if ((d.note[k] || "") === v) return; if (v.trim()) d.note[k] = v; else delete d.note[k];
    const row = t.closest(".pc-row"); if (row) { row.classList.toggle("att", !!v.trim()); row.querySelector(".pc-nb")?.classList.toggle("on", !!v.trim()); } }
  else return;
  pcSave(p);
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("input", e => { const t = e.target; if (!t || app.view !== "prep" || !(t.dataset && t.dataset.pcnote)) return; clearTimeout(pcT); pcT = setTimeout(() => pcKeep(t), 500); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "hidden" || app.view !== "prep") return; clearTimeout(pcT); const t = document.querySelector(".pc-note-in"); if (t) pcKeep(t); });
}
/* ---------- Lens Cards: the list's lenses on one small card to print, each with its stop and close focus.
   Two layouts: Compact (a set in two lines: focal lengths over close focus) and One table (a row a lens). The card is as big
   as what's on it; its corner drags it bigger or smaller like a window, everything on it in proportion. The PDF is the card's own size */
/* a list named in Hebrew (most are) reads right to left in its picker */
const listDir = s => /[\u0590-\u05FF]/.test(s || "") ? ' dir="rtl"' : "";
const LC_LAYOUTS = { compact: "Compact", one: "One table" };
const LC_K = [0.5, 4];  // how much smaller or bigger the card may be made
const LC_Z = [1, 1.25, 1.5, 2, 2.5, 3];  // the preview's zoom steps, over the card fitted to it
const lcZ = () => LC_Z[Math.max(0, Math.min(LC_Z.length - 1, app.lcZi | 0))];
const lcOpts = () => { const o = app.settings.lensCard || (app.settings.lensCard = {}); if (!LC_LAYOUTS[o.lay]) o.lay = "compact"; if (!o.k || typeof o.k !== "object") o.k = {};
  const L = lcLook(o); o.style = L.st; o.col = L.col; delete o.ink; return o; };
const lcK = o => { o = o || lcOpts(); return Math.min(LC_K[1], Math.max(LC_K[0], Number((o.k || {})[o.lay]) || 1)); };
const lcLists = () => mcLists();  // each production once: its 2nd Unit's lenses come with it
function lcListId() { const k = app.settings.lcList; if (k === "none") return ""; const q = k && findProd(k) ? mainOf(findProd(k)) : null; if (q && pickable(q)) return q.id; const l = lcLists()[0]; return l ? l.id : ""; }
/* with no list: a card of your own. Lenses typed one at a time (matched to the catalogs by name, so their stop and close focus come
   with them; a lens the catalogs don't know keeps what you typed), kept in the app's settings */
const lcOwn = () => { const s = app.settings; if (!s.lcOwn || typeof s.lcOwn !== "object") s.lcOwn = { name: "", items: {} }; if (!s.lcOwn.items) s.lcOwn.items = {}; return s.lcOwn; };
const lcOwnP = () => { const o = lcOwn(); return { id: "lcown", browse: true, name: o.name || "", houseId: "any", items: o.items }; };
/* a list line's lens: its catalog item; a line typed by hand or brought in from a Word list or another rental house is matched
   by name to a catalog lens (the list's own rental house first), or else read from its own name ("Cooke S4i 32mm") */
const LENS_STOP = new Set(["set", "of", "lens", "lenses", "kit", "mount", "the", "and", "with", "pl", "lpl", "ef", "e", "rf", "l", "mft", "full", "frame", "ff", "s35", "super35", "cine", "feet", "metric", "imperial"]);
const lensToks = n => norm(n).replace(/(\d)\s*mm\b/g, "$1").split(/[^a-z0-9.\u0590-\u05ff]+/).map(t => t.replace(/^\.+|\.+$/g, "")).filter(t => t && !LENS_STOP.has(t));
function lensByName(name, hid) {
  if (!LENS_NAMES) { LENS_NAMES = []; for (const [id, e] of ITEM) if (e.it.lens) LENS_NAMES.push({ e, key: qKey(e.it.name), toks: new Set(lensToks(e.it.name + " " + (e.it.lens.focals || "") + " " + (e.it.lens.stop || ""))) }); }
  const key = qKey(name || ""), toks = lensToks(name || ""); if (!key || !toks.length) return null;
  const same = LENS_NAMES.filter(x => x.key === key);
  // every word of the line's name in the catalog lens's name ("ARRI Signature Prime Set Of 8" → "ARRI Signature Prime LPL-Mount Lens Set Of 8");
  // only one such lens counts (the list's rental house first): "Cooke 50mm" fits many, so it's read from its own name instead
  // a set only for a line that says set or kit or lists focal lengths; one focal length ("32mm") is a single lens, never a set
  const nf = name.replace(/\b[tf]\s*\/?\s*\d+(?:\.\d+)?/gi, " "), isSet = /\b(set|kit)\b/i.test(name) || /\d\s*[,/]\s*\d/.test(nf), oneF = !isSet && /\d+(?:\.\d+)?\s*mm\b/i.test(name);
  const fits = same.length ? same : LENS_NAMES.filter(x => (isSet ? x.e.it.lens.set : oneF ? !x.e.it.lens.set : true) && toks.every(t => x.toks.has(t) || (!/\d/.test(t) && x.key.includes(qKey(t)))));
  const one = a => a.length === 1 ? a[0].e : null;
  return one(fits.filter(x => x.e.h.id === hid)) || (fits.some(x => x.e.h.id === hid) ? null : one(fits));
}
const LENS_WORD = /\b(lens(es)?|primes?|zoom|macro|anamorphic|probe|fisheye|thypoch|simera|gnosis|pictor|arles|x-?tract|ranger|nanomorph|athena|aureus|supreme|radiance|ultra ?primes?|master ?primes?|nano ?primes?|cp\.?[23]|s4i?|sp3|panchro|speed panchro|summilux|summicron|cooke|zeiss|arri|signature|optimo|angenieux|cabrio|fujinon|canon|sigma|tokina|vista|laowa|leitz|leica|atlas|orion|dzofilm|dzo|vespid|catta|nisi|samyang|rokinon|sony|panasonic|lumix|tribe7|blackwing|viltrox|sirui|blazar|kowa|hawk|panavision|schneider|irix|meike|7artisans|ttartisan|nikon|helios|lomo)\b/i;
const LENS_NOT = /adapter|filter|matte ?box|follow ?focus|motor|support|bracket|\bcase\b|\bcap\b|hood|\bring\b|booster|extender|mount kit|gear|\bnd\b|polariz|diopter|monitor|camera body/i;
function lcLensOf(id, l, hid) {
  const e = ITEM.get(id), name = (l && l.name) || (e && e.it.name) || "";
  if (e && e.it.lens) return { it: e.it, sub: e.s.id };
  const m = lensByName(name, hid); if (m) return { it: m.it, sub: m.s.id };
  if (LENS_NOT.test(name) || !LENS_WORD.test(name)) return null;
  const fl = (name.replace(/\b[tf]\s*\/?\s*\d+(?:\.\d+)?/gi, " ").match(/\b\d{1,3}(?:\.\d)?(?=\s*(?:mm\b|[,/]|\s*$))/gi) || []).filter((v, i, a) => a.indexOf(v) === i);   // not the stop (T1.5)
  if (fl.length > 1 && /\d\s*[,/]\s*\d/.test(name.replace(/\b[tf]\s*\/?\s*\d+(?:\.\d+)?/gi, " ")) && !/\d\s*[-–]\s*\d/.test(name)) return { it: { name, lens: { set: true, focals: fl.join(", ") } }, sub: "" };
  if (/\d+(?:\.\d+)?\s*mm\b/i.test(name)) return { it: { name, lens: {} }, sub: "" };
  return null;
}
const lcCur = () => findProd(lcListId()) || lcOwnP();
/* a typed single lens of a series the catalogs carry as a set ("Cooke S4i 32mm"): its stop from that set, when every such set agrees */
function lcStopOf(name, f) {
  lensByName("x", ""); const toks = lensToks(name || "").filter(t => !/\d/.test(t) || /[a-z]/i.test(t)); if (!toks.length || !LENS_NAMES) return "";
  const got = new Set();
  for (const x of LENS_NAMES) { if (!x.e.it.lens.set || !toks.every(t => x.toks.has(t))) continue; const sp = lensSpec(x.e.it, x.e.s.id), per = sp && sp.per && sp.per.find(y => y.f === f); if (per && (per.label || sp.label)) got.add(per.label || sp.label); }
  return got.size === 1 ? [...got][0] : "";
}
/* the list's lenses: sets first, then single lenses and zooms, in the list's order */
/* the production's lenses, Main Unit and 2nd Unit each on its own (sets and ones together across both, too) */
function lcRows(p) {
  const m = mainOf(p) || p, u2 = unit2Of(m);
  const units = [[m, "Main Unit"], [u2, "2nd Unit"]].filter(([q]) => q).map(([q, label]) => ({ label, ...lcRowsOf(q) })).filter(u => u.sets.length || u.ones.length);
  return { units, sets: units.flatMap(u => u.sets), ones: units.flatMap(u => u.ones) };
}
function lcRowsOf(p) {
  const sets = [], ones = [];
  for (const [id, l] of Object.entries(p && p.items || {})) {
    const q = lineQty(l), x = q ? lcLensOf(id, l, p.houseId) : null;
    if (!x) { if (p.browse && q && l.name) ones.push({ name: l.name, q, mm: "", t: "", cf: l.cf || "", macro: "" }); continue; }  // your own card: whatever you typed is a lens
    const it = x.it, sp = lensSpec(it, x.sub);
    if (!sp && p.browse && !lensMod(it, null)) { ones.push({ name: l.name || it.name, q, mm: "", t: "", cf: l.cf || "", macro: "" }); continue; }
    if (!sp) { const md0 = lensMod(it, null); if (md0) ones.push({ name: it.name.replace(/\s*\([^)]*mount[^)]*\)/i, ""), q, mm: "", t: "", cf: md0.one || "", macro: "" }); continue; }  // Master Macro 100: no "mm" in its name
    const md = lensMod(it, sp), nm = lensShortName(it, sp), fd = frontOf(it, sp);
    if (sp.per) sets.push({ fd: fd ? fd.text + (fd.need ? " (6x6 / adapter)" : "") : "", name: nm.replace(/\s*\d+(?:\.\d+)?\s*[-–]\s*\d+(?:\.\d+)?\s*mm(?:\s*\/\s*\d+(?:\.\d+)?\s*[-–]\s*\d+(?:\.\d+)?\s*mm)+/gi, " ").replace(/\s*\b\d+-Lens\s+(Set|Kit)\b|\s+(Lens\s+)?(Set|Kit)(\s+Of\s+\d+)?\b/gi, " ").replace(/\s+\d+(-Lens)?\s*$/i, "").replace(/\s{2,}/g, " ").trim() || nm, q, cov: sp.cov, mount: (sp.mounts || []).filter(x => x !== "Other").join("/"),
      lenses: sp.per.map(x => ({ mm: perMM(x), t: x.label || sp.label || "", cf: md && md.per ? md.per[x.f] || "" : "" })) });
    else { const mm = sp.zoom ? fmtN(sp.zoom[0]) + "–" + fmtN(sp.zoom[1]) : sp.focals && sp.focals.length ? fmtN(sp.focals[0]) : "";
      ones.push({ name: (nm.replace(/\s*\d+(?:\.\d+)?(?:\s*[–-]\s*\d+(?:\.\d+)?)?\s*mm\b/i, "").replace(/\s+Zoom$/i, "").replace(/\s{2,}/g, " ").trim() || nm), q, mm, t: sp.label || (p.browse && sp.focals ? lcStopOf(l.name, sp.focals[0]) : ""), cf: (md ? md.one || "" : "") || l.cf || "", macro: md && md.macro || "", fd: fd ? fd.text + (fd.need ? " (6x6 / adapter)" : "") : "" }); }
  }
  return { sets, ones };
}
/* the card's looks: a design (Lines, Bold, Grid) and a color (text, lines, the tint that sets a lens's data apart); Black is black and white */
const LC_STYLES = { lines: "Lines", bold: "Bold", grid: "Grid" };
const LC_COLS = { orange: ["#b4500f", "#e07b2e", "#fbefe4", "Orange"], red: ["#b3261e", "#d9534f", "#fbe9e8", "Red"], blue: ["#1a5fb4", "#3584e4", "#e7f0fb", "Blue"],
  green: ["#26774a", "#3fa66b", "#e5f3ea", "Green"], violet: ["#6b3fa0", "#8f62c8", "#f0e9f8", "Violet"], black: ["#18171d", "#18171d", "#ecebe8", "Black and white"] };
const lcLook = o => ({ st: LC_STYLES[o.style] ? o.style : "lines", col: LC_COLS[o.col] ? o.col : o.ink === "bw" ? "black" : "orange" });
function lensCardHtml(p, o) {
  const { units, sets, ones } = lcRows(p), n = sets.reduce((a, r) => a + r.lenses.length, 0) + ones.length, two = units.length > 1;
  const L = lcLook(o), C = LC_COLS[L.col], cls = `lcard lc-${L.st}${L.col === "black" ? " bw" : ""}`, sty = `--lck:${lcK(o)};--lc-a:${C[0]};--lc-l:${C[1]};--lc-z:${C[2]}`;
  const h = houseById(p.houseId), when = fmtRange(p.shootStart, p.shootEnd), x = q => q > 1 ? ` <span class="lc-q">×${q}</span>` : "";
  const cf = v => v ? esc(v) : `<span class="lc-na">–</span>`, sub = a => a.filter(Boolean).map(esc).join(" · ");
  const head = `<div class="lc-head"><b dir="auto">${esc(p.name || (p.browse ? "Lenses" : "Untitled production"))}</b><span>Lenses${h ? " · " + esc(h.name) : ""}</span>${when ? `<span class="lc-dt">${esc(when)}</span>` : ""}</div>`;
  const ONES = "Single lenses";
  if (o.lay === "compact") {
    // a set: its name, then its lenses side by side, a column a lens (focal length over stop and close focus), every other one tinted
    const setB = r => { const one = r.lenses.every(l => l.t === r.lenses[0].t), tr = (k, lab, f) => `<tr class="${k}"><th>${lab}</th>${r.lenses.map(f).join("")}</tr>`;
      return `<div class="lcc-g"><div class="lcc-n">${esc(r.name)}${x(r.q)}<span>${sub([r.cov, r.mount, one ? r.lenses[0].t : "", r.fd])}</span></div>
        <table class="lcc-m">${tr("mm", "MM", l => `<td>${esc(l.mm)}</td>`)}${one ? "" : tr("t", "T", l => `<td>${esc(l.t)}</td>`)}${tr("cf", "CF", l => `<td>${cf(l.cf)}</td>`)}</table></div>`; };
    // the single lenses: a block of their own, under their own name; a row a lens under the same labels as the sets (MM, T, CF), each in its own column
    const oneB = list => { if (!list.length) return ""; const mac = list.some(r => r.macro);
      return `<div class="lcc-g lcc-ones"><div class="lcc-n">${ONES}</div><table class="lcc-o"><thead><tr><th>Lens</th><th class="n">MM</th><th class="n">T</th><th class="n">CF</th>${mac ? `<th class="mac">Macro</th>` : ""}</tr></thead><tbody>${list.map(r => `<tr><td class="nm">${esc(r.name)}${x(r.q)}${r.fd ? ` <span class="lc-fd">${esc(r.fd)}</span>` : ""}</td><td class="n mm">${esc(r.mm)}</td><td class="n">${esc(r.t)}</td><td class="n cf">${cf(r.cf)}</td>${mac ? `<td class="mac">${r.macro ? esc(r.macro) : ""}</td>` : ""}</tr>`).join("")}</tbody></table></div>`; };
    const unitB = u => `${two ? `<div class="lc-u">${u.label}</div>` : ""}${u.sets.map(setB).join("")}${oneB(u.ones)}`;
    return { n, html: `<div class="${cls} lcc" style="${sty}">${head}${units.map(unitB).join("")}</div>` };
  }
  // one table: each set, and the single lenses, a block of its own: its name, then the column names, then a row a lens
  // four columns: a set's mm takes the first two; the single lenses the lens's name, then its mm in a column of its own
  const block = (cls, name, meta, labs, rows) => `<tbody class="grp${cls}"><tr class="g"><td colspan="4"><div class="lc-gn">${name}${meta ? `<span>${meta}</span>` : ""}</div></td></tr>
    <tr class="h">${labs}<th class="n">Stop</th><th class="n">Close focus</th></tr>${rows}</tbody>`;
  const setT = r => block("", esc(r.name) + x(r.q), sub([r.cov, r.mount, r.fd]), `<th colspan="2">mm</th>`, r.lenses.map(l => `<tr class="in"><td colspan="2"><span class="lc-mm">${esc(l.mm)}</span></td><td class="n">${esc(l.t)}</td><td class="n cf">${cf(l.cf)}</td></tr>`).join(""));
  const oneT = list => list.length ? block(" ones", ONES, "", `<th>Lens</th><th class="n">mm</th>`, list.map(r => `<tr class="in"><td class="nm">${esc(r.name)}${x(r.q)}${r.fd ? ` <span class="lc-fd">${esc(r.fd)}</span>` : ""}</td><td class="n mm"><span class="lc-mm">${esc(r.mm)}</span></td><td class="n">${esc(r.t)}</td><td class="n cf">${cf(r.cf)}${r.macro ? `<small>macro ${esc(r.macro)}</small>` : ""}</td></tr>`).join("")) : "";
  const uRow = u => two ? `<tbody class="ut"><tr class="u"><td colspan="4">${u.label}</td></tr></tbody>` : "";
  const table = units.length ? `<table class="lc-t">${units.map(u => uRow(u) + u.sets.map(setT).join("") + oneT(u.ones)).join("")}</table>` : "";
  const foot = `<div class="lc-foot">Close focus as each maker marks it. – : no figure from the maker yet.</div>`;
  return { n, html: `<div class="${cls} lct" style="${sty}">${head}${table}${foot}</div>` };
}
function viewLensCard() {
  const p = lcCur(), o = lcOpts(), id = lcListId();
  const opts = `<option value="none"${id ? "" : " selected"}>No list · my own lenses</option>` + lcLists().map(x => `<option value="${esc(x.id)}"${x.id === id ? " selected" : ""}${listDir(x.name)}>${esc(x.name || "Untitled production")}</option>`).join(""), curL = lcLists().find(x => x.id === id);
  const head = pageHead("Lens Cards");
  // no list: the card's title, a line to add a lens (and its close focus, for one the catalogs don't know), and the lenses added
  const own = p.browse ? `<div class="lc-own">
      <input class="lc-in" id="lc-name" type="text" dir="auto" maxlength="60" autocomplete="off" value="${esc(lcOwn().name)}" placeholder="Card title, e.g. the production" aria-label="Card title">
      <div class="lc-addrow"><input class="lc-in" id="lc-add" type="text" dir="auto" maxlength="120" autocomplete="off" placeholder="Add a lens: Cooke S4i 32mm" aria-label="Lens to add"><input class="lc-in lc-cfin" id="lc-addcf" type="text" maxlength="12" autocomplete="off" placeholder="CF" aria-label="Close focus, if the app doesn't know it"><button type="button" class="btn primary lc-addbtn" data-act="lc-add" aria-label="Add the lens">+</button></div>
      ${Object.keys(p.items).length ? `<div class="lc-lines">${Object.entries(p.items).map(([k, l]) => `<span class="lc-line"><span dir="auto">${esc(l.name)}${l.cf ? ` · ${esc(l.cf)}` : ""}</span><button type="button" data-act="lc-del" data-id="${esc(k)}" aria-label="Remove ${esc(l.name)}">×</button></span>`).join("")}</div>` : ""}
    </div>` : "";
  const seg = (k, v, t, sub) => `<button type="button" data-act="lc-opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}"><b>${t}</b>${sub ? `<span>${sub}</span>` : ""}</button>`;
  const card = lensCardHtml(p, o);
  setTimeout(lcFit, 0); setTimeout(() => lcPdfPrep(p), 400);
  const k = lcK(o);
  const z = lcZ(), zi = app.lcZi | 0, sb = (act, v, lab, icon, off) => `<button type="button" data-act="${act}" data-v="${v}" aria-label="${lab}" title="${lab}"${off ? " disabled" : ""}>${icon}</button>`;
  return `${head}
    <section class="pad cam-out lc-page">
      <div class="field lc-top"><select id="lc-list" aria-label="Which list"${listDir(curL && curL.name)}>${opts}</select></div>
      ${own}
      ${card.n ? `<div class="lc-view"><div class="lc-prev${z > 1 ? " zoom" : ""}"${app.lcRoomH ? ` style="height:${Math.round(app.lcRoomH + 2 * LC_PAD)}px"` : ""}><div class="lc-frame" style="--lck:${k}">${card.html}</div></div>
        <div class="lc-bar">
          <span class="stepper lc-step" role="group" aria-label="Card size">${sb("lc-k", -1, "Smaller card", "−", k <= LC_K[0])}<span id="lc-size" aria-live="polite">…</span>${sb("lc-k", 1, "Bigger card", "+", k >= LC_K[1])}</span>
          <button type="button" class="iconbtn lc-reset" data-act="lc-k1" aria-label="Back to the first size" title="Back to the first size"${k !== 1 ? "" : " hidden"}>${RESET_ICON}</button>
          <span class="stepper lc-step lc-zs" role="group" aria-label="Zoom the preview">${sb("lc-zoom", -1, "Zoom out", ZOOM_OUT_ICON, zi <= 0)}<span id="lc-zl" aria-live="polite">${z}×</span>${sb("lc-zoom", 1, "Zoom in", ZOOM_IN_ICON, zi >= LC_Z.length - 1)}</span>
        </div></div>` : `<p class="hint">${p.browse ? "Add your lenses above. A lens the catalogs know brings its stop and close focus." : "No lenses on this list yet."}</p>`}
      <div class="lc-opts"><span class="cr-l">Layout</span><div class="seg cp-seg lc-lay">${Object.entries(LC_LAYOUTS).map(([k, t]) => seg("lay", k, t)).join("")}</div>
        <span class="cr-l">Design</span><div class="seg cp-seg lc-sty">${Object.entries(LC_STYLES).map(([v, t]) => seg("style", v, t)).join("")}</div>
        <span class="cr-l">Colors</span><div class="lc-swatches" role="radiogroup" aria-label="Colors">${Object.entries(LC_COLS).map(([v, c]) => `<button type="button" class="lc-sw${v === "black" ? " bw" : ""}" role="radio" data-act="lc-opt" data-k="col" data-v="${v}" aria-checked="${o.col === v}" aria-label="${c[3]}" title="${c[3]}" style="--sw:${c[1]}"></button>`).join("")}</div></div>
      <div class="co-acts"><button class="btn primary" type="button" data-act="lc-save" ${card.n ? "" : "disabled"}>Save PDF</button><button class="btn" type="button" data-act="lc-share" ${card.n ? "" : "disabled"}>Share</button></div>
      ${card.n ? `<p class="hint cp-note lc-note"><span class="num">${card.n}</span> lens${card.n === 1 ? "" : "es"} · Print the PDF at 100%.</p>` : ""}
    </section>`;
}
const RESET_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/></svg>`;
const ZOOM_IN_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M10.5 7.5v6M7.5 10.5h6"/></svg>`;
const ZOOM_OUT_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M7.5 10.5h6"/></svg>`;
/* the card's size at its actual size (mm), measured as the PDF draws it, 4 px a mm */
function lcNatural(p) {
  const host = document.createElement("div"); host.className = "lc-host"; host.style.cssText = "position:fixed;left:-12000px;top:0;visibility:hidden";
  host.innerHTML = lensCardHtml(p, { ...lcOpts(), k: {} }).html; document.body.appendChild(host);
  const c = host.firstElementChild, r = { w: c.offsetWidth / 4, h: c.offsetHeight / 4 }; host.remove(); return r;
}
let lcNat = null;  // { w, h } of the card on screen at its actual size
const lcSizeText = k => lcNat ? `${(lcNat.w * k / 10).toFixed(1)}\u202f×\u202f${(lcNat.h * k / 10).toFixed(1)}\u00a0cm` : "…";
/* the preview: always the whole card, fitted to the window, at every size; − + change only its printed size (the cm under it).
   Zoom enlarges the preview alone, in steps, to read it */
const LC_PAD = 18;
function lcPu(prev, k) {
  const room = Math.max(40, prev.clientWidth - 2 * LC_PAD), roomH = app.lcRoomH || 1e4;
  return Math.min(room / (lcNat.w * k), roomH / (lcNat.h * k));
}
/* the height the card may take: the screen less what is above and below the preview (with a floor, on a short screen it scrolls) */
function lcRoomH(prev) {
  const r = prev.getBoundingClientRect(), app0 = prev.closest(".app") || document.body, below = app0.getBoundingClientRect().bottom - r.bottom;
  return Math.max(150, (window.innerHeight - (r.top + window.scrollY) - below - 2 * LC_PAD - 4) * .96);  // a little spare: small type rounds up
}
function lcFit() {
  const prev = document.querySelector(".lc-prev"), fr = prev && prev.querySelector(".lc-frame"), p = lcCur(); if (!fr || !p) return;
  lcNat = lcNatural(p);
  // the window's height: the room left on the screen, the same for every list, layout, size and zoom, so the tools never move;
  app.lcRoomH = Math.round(lcRoomH(prev));
  prev.classList.add("still"); lcShowK(lcK()); void prev.offsetWidth; prev.classList.remove("still");  // drawn at once, no easing on opening
}
/* a new layout, design or color: the card is drawn again in its place, in the same window; nothing around it moves */
function lcUpdate() {
  const p = lcCur(), fr = document.querySelector(".lc-prev .lc-frame"); if (!fr || !p) return false;
  const o = lcOpts(), card = lensCardHtml(p, o); if (!card.n) return false;
  fr.innerHTML = card.html; fr.style.setProperty("--lck", lcK(o));
  document.querySelectorAll('[data-act="lc-opt"]').forEach(x => x.setAttribute(x.hasAttribute("aria-checked") ? "aria-checked" : "aria-pressed", String(o[x.dataset.k] === x.dataset.v)));
  lcNat = lcNatural(p);
  const prev = fr.parentElement; prev.classList.add("still"); lcShowK(lcK()); void prev.offsetWidth; prev.classList.remove("still");
  lcPdfMade = null; setTimeout(() => lcPdfPrep(p), 400);
  return true;
}
/* the card at size k: fitted on screen, its size in cm, back to the first size when it isn't */
function lcShowK(k) {
  const prev = document.querySelector(".lc-prev"), c = prev && prev.querySelector(".lcard"); if (!c || !lcNat) return;
  const fit = lcPu(prev, k), z = lcZ();
  c.style.setProperty("--lck", k); prev.style.setProperty("--pu", fit * z + "px");
  prev.style.height = Math.round((app.lcRoomH || lcNat.h * k * fit) + 2 * LC_PAD) + "px";  // one height whatever the size or zoom: zoomed in, it scrolls
  const out = document.getElementById("lc-size"); if (out) out.textContent = lcSizeText(k);
  const one = document.querySelector('[data-act="lc-k1"]'); if (one) one.hidden = Math.abs(k - 1) < .005;
  for (const b of document.querySelectorAll('[data-act="lc-k"]')) b.disabled = b.dataset.v < 0 ? k <= LC_K[0] + 1e-6 : k >= LC_K[1] - 1e-6;
}
/* the card's size by the stepper: to the next tenth, up or down */
const lcStepK = (k, d) => (d > 0 ? Math.floor(k * 10 + 1e-6) + 1 : Math.ceil(k * 10 - 1e-6) - 1) / 10;
/* a new size kept: for the PDF and next time */
function lcSetK(k) { const o = lcOpts(); k = Math.round(Math.min(LC_K[1], Math.max(LC_K[0], k)) * 100) / 100; if (k === 1) delete o.k[o.lay]; else o.k[o.lay] = k; lcPdfMade = null; touchSettings(); return k; }
const lcPdfKey = p => { const o = lcOpts(); return JSON.stringify([o.lay, o.ink, lcK(o), lensCardHtml(p, o).html]); };
let lcPdfMade = null;  // { key, blob }
async function lcPdfPrep(p) { if (app.view !== "lenscard" || !p) return; const key = lcPdfKey(p); if (lcPdfMade && lcPdfMade.key === key) return; try { const blob = await lcPdf(p); if (lcPdfKey(p) === key) lcPdfMade = { key, blob }; } catch (e) {} }
async function lcPdf(p) {
  await pdfLibs();
  const host = document.createElement("div"); host.className = "lc-host"; host.style.cssText = "position:fixed;left:-12000px;top:0";
  host.innerHTML = lensCardHtml(p, lcOpts()).html; document.body.appendChild(host);
  try {
    try { await document.fonts.ready; } catch (e) {}
    const node = host.firstElementChild, W = node.offsetWidth / 4, H = node.offsetHeight / 4;  // drawn at 4 px a mm (times its size)
    const cv = await window.html2canvas(node, { scale: 2.5, backgroundColor: "#ffffff" });
    const pdf = new window.jspdf.jsPDF({ unit: "mm", format: [W, H], orientation: W > H ? "landscape" : "portrait" });
    pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, W, H);
    return pdf.output("blob");
  } finally { host.remove(); }
}
async function lcPdfGo(b, share) {
  const p = lcCur(); if (!p) return;
  const key = lcPdfKey(p), was = b.textContent;
  let blob = lcPdfMade && lcPdfMade.key === key ? lcPdfMade.blob : null;
  if (!blob) { b.disabled = true; b.textContent = "Making the PDF…"; try { blob = await lcPdf(p); lcPdfMade = { key, blob }; } catch (err) { console.warn(err); toast("The PDF couldn't be made. Check the connection and try again."); b.disabled = false; b.textContent = was; return; } b.disabled = false; b.textContent = was; }
  const nm = (p.name || "").replace(/[\\/:*?"<>|]+/g, " ").trim(), name = (nm ? `${nm} - Lens Cards` : "Lens Cards") + ".pdf";
  if (share) {
    const file = typeof File === "function" ? new File([blob], name, { type: "application/pdf" }) : null;
    let can = false; try { can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
    if (can) { try { await navigator.share({ files: [file], title: name }); buzz("done"); return; } catch (err) { if (err && err.name === "AbortError") return; } }
    toast("Sharing isn't available here, so the PDF is saved instead.");
  }
  if (await saveFile(name, blob)) { buzz("done"); toast("PDF saved. Print it at actual size."); }
}

/* ---------- Favorites from the start page: one rental house at a time, outside any production ----------
   Stars work as everywhere; a saved list starts a new production of that house */
function favSolo() { const last = (mcLists()[0] || {}).houseId, hid = houseById(app.settings.favHouse) ? app.settings.favHouse : houseById(last) ? last : HOUSES[0].id; if (!app.favP || app.favP.houseId !== hid) app.favP = { id: "favs", browse: true, name: "", houseId: hid, items: {} }; return app.favP; }
function viewFavsSolo() {
  const p = cur(), h = houseById(p.houseId);
  return `${pageHead("Favorites")}
    <section class="pad solo-house">${houseSeg("fav-house", h.id)}</section>
    <div class="tabpane fav-solo" id="tabpane">${viewFavorites(p, h)}</div>`;
}

/* ---------- Multicam management: each camera of the shoot on one card: who runs it, how it records, its media, wireless video, focus
   and notes. One camera at a time (A, B, C…); Compare sets them side by side; Create cards shows the cards to save as a PDF and print.
   The cards belong to a list (kept on the production) or to the app ("Create": a name and a date typed here). Codec, sensor coverage,
   frame rate and media are the Media Calculator's own choices, under the same names; the file resolution follows from them */
const CAM_COLORS = ["#3ee24b", "#e8f20c", "#ff2e93", "#ff6a10", "#e5484d", "#1e9be8", "#8b5cf6", "#14b8a6"];  // fluorescent green, yellow, pink, orange (gaffer tape), red, blue, violet, teal
/* the letter on a color: dark on the bright fluorescents, white on the rest */
function camInk(hex) { const n = parseInt(String(hex || "").slice(1), 16); if (isNaN(n)) return "#fff"; const ch = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const L = .2126 * ch(n >> 16 & 255) + .7152 * ch(n >> 8 & 255) + .0722 * ch(n & 255); return L > .35 ? "#18171d" : "#fff"; }
/* the production on the cards: the list's, or with no list the name and date typed here */
const camMeta = () => app.settings.camsMeta || (app.settings.camsMeta = { name: "", date: "" });
const camProdName = p => p.browse ? (camMeta().name || "").trim() : p.name || "";
const camProdWhen = p => p.browse ? fmtRange(camMeta().date, camMeta().date) : fmtRange(p.shootStart, p.shootEnd);
/* a card's line under the production's name: its unit (when there are two) and that unit's shoot dates */
function camWhen(p, c) {
  if (p.browse) return camProdWhen(p);
  const s = c.u2 ? camUnitSrcs(p, c)[0] : null, w = s && s.shootStart ? fmtRange(s.shootStart, s.shootEnd) : camProdWhen(p);
  return camTwo(p) ? [c.u2 ? "2nd Unit" : "Main Unit", w].filter(Boolean).join(" · ") : w;
}
/* the wireless video and focus systems rental houses carry, by maker (checked against the makers' own names) */
const DEV_VID = [
  ["Teradek", ["Bolt 6 LT 750", "Bolt 6 LT 1500", "Bolt 6 XT 750", "Bolt 6 XT 1500", "Bolt 6 XT 3000", "Bolt 6 XT MAX", "Bolt 4K LT 750", "Bolt 4K LT 1500", "Bolt 4K LT MAX", "Bolt 4K 750", "Bolt 4K 1500", "Bolt 4K 3000", "Bolt 500 XT", "Bolt 1000 XT", "Bolt 3000 XT", "Ace 500", "Ace 750"]],
  ["Hollyland", ["Mars 4K", "Mars 400S PRO", "Mars 400S PRO II", "Mars 300 PRO", "Mars M1", "Mars M1 Enhanced", "Pyro S", "Pyro H", "Pyro 7", "Pyro Ultra", "Cosmo C1", "Cosmo C2", "Cosmo 400", "Cosmo 600", "Cosmo 1000", "Cosmo 1200", "Cosmo 1500", "Syscom 421"]],
  ["Accsoon", ["CineView SE", "CineView HE", "CineView Master 4K", "CineView Quad"]],
  ["DJI", ["Video Transmitter", "SDR Transmission"]],
  ["Vaxis", ["Storm 3000", "Atom 500"]],
  ["Vrriis", ["WL087 II"]], ["Amimon", ["Connex"]], ["BOXX", ["Meridian"]]];
const DEV_FOC = [
  ["ARRI", ["WCU-4", "Hi-5", "WCU-3"]],
  ["Teradek RT", ["CTRL.1", "CTRL.3", "CTRL.5", "MK3.1"]],
  ["Tilta", ["Nucleus-M", "Nucleus-M II", "Nucleus-Nano", "Nucleus-Nano II"]],
  ["Preston", ["FI+Z HU3", "FI+Z HU4", "Microforce"]],
  ["cmotion", ["cPRO", "Compact One", "Compact LCS", "cvolution"]],
  ["DJI", ["Focus Pro", "Wireless Follow Focus"]],
  ["Movcam", ["Single-Axis Wireless Lens Control"]]];   // (the Cine RT Focus Bug measures distance; it isn't a lens control)
/* other names the catalogs give a maker ("RT Motion MK3.1", a Nucleus without "Tilta") */
const DEV_MAKER = { teradek: ["teradek", "rtmotion"], tilta: ["tilta", "nucleus"] };
const CAM_LETTERS = "ABCDEFGH".split("");
function camListId() { const k = app.settings.camList; if (k === "none") return ""; if (k && pickable(findProd(k))) return k; const l = mcLists()[0]; return l ? l.id : ""; }
function camCur() { const id = camListId(); if (id) return findProd(id); if (!app.camP) app.camP = { id: "cams", browse: true, name: "", houseId: "any", items: {} }; return app.camP; }
const camLines = p => p.browse ? [] : Object.entries(p.items).filter(([id]) => hasRec(ITEM.get(id)));
function camNew(list, id) { const L = CAM_LETTERS.find(x => !list.some(c => c.L === x)) || "A"; return { k: uid("cm"), L, col: CAM_COLORS[CAM_LETTERS.indexOf(L)] || CAM_COLORS[0], id: id || "", rec: {} }; }
/* what the list holds for the cameras: its wireless video transmitters and focus hand units, one entry a unit, matched to the
   known makers and models (the longest model that fits the item's name: "Nucleus-Nano II" before "Nucleus-Nano") */
const camKey = s => norm(s).replace(/[^a-z0-9]+/g, "");
const CAM_SKIP = { vid: /monitor|receiver|\brx\b|antenna|router|\bserv\b|vidiu|\blink\b|cage/i, foc: /motor|cforce|zoom control|pan-bar|adapter|wheel|steady zoom|focus ?bug|cine ?rt|range ?finder|lidar|distance/i };
/* the device a gear name is (its maker and model, the longest model that fits), or null: a monitor, receiver, motor… isn't one */
const camDevFlat = k => (k === "vid" ? DEV_VID : DEV_FOC).flatMap(([mk, ms]) => ms.map(m => { const a = camKey(mk.split(" ")[0]); return { full: `${mk} ${m}`, mk, m, mks: DEV_MAKER[a] || [a], mm: camKey(m) }; }));
function camDevOf(name, k) {
  if (!name || (CAM_SKIP[k].test(name) && !(k === "vid" && /transmitter/i.test(name) && !/monitor/i.test(name)))) return null;  // a transmitter-and-receiver set is one
  // the model's words together ("Bolt 6 LT 750") or each of them somewhere in the name ("Bolt 4K 750 LT …" is the Bolt 4K LT 750)
  const key = camKey(name), words = new Set(norm(name).split(/[^a-z0-9.+]+/).filter(Boolean)), has = d => key.includes(d.mm) || norm(d.m).split(/[\s-]+/).every(w => words.has(w));
  return camDevFlat(k).filter(d => has(d) && d.mks.some(x => key.includes(x))).sort((a, b) => b.mm.length - a.mm.length)[0] || null;
}
/* the devices the rental houses have (each with the houses that have it): what the pickers offer */
function camDevAt(k, houses) {
  const at = new Map();
  for (const [, e] of ITEM) { if (!houses.includes(e.h.id)) continue; const d = camDevOf(e.it.name, k); if (!d) continue; if (!at.has(d.full)) at.set(d.full, new Set()); at.get(d.full).add(e.h.id); }
  return at;
}
function camDevOnList(p, k) {
  const out = [];
  for (const [id, l] of Object.entries(p.items || {})) {
    const hit = camDevOf((ITEM.get(id) || {}).it?.name || l.name || "", k);
    if (!hit) continue;
    const units = k === "vid" && l.tx !== undefined ? l.tx : lineQty(l);
    for (let i = 0; i < units; i++) out.push(hit.full);
  }
  return out;
}
/* the lists the cards read: the list picked (the cards are kept on it) with its 2nd Unit, and any other lists picked beside it,
   each with its own 2nd Unit */
function camSrcs(p) {
  if (!p || p.browse) return [];
  const out = [], add = x => { if (x && !isArchived(x) && !out.includes(x)) out.push(x); };
  for (const x of [p, ...(p.camFrom || []).map(findProd)]) { if (!x || (x.mainOf && findProd(x.mainOf))) continue; add(x); add(unit2Of(x)); }
  return out;
}
/* which unit a list is for: a production's 2nd Unit list is the 2nd Unit; a list picked beside the first one is the 2nd Unit's,
   unless the names say otherwise ("Main", or the first one called "2nd Unit") */
const U2_NAME = /\b(2nd|second)\b|\bunit\s*(2|b)\b|(יחידה|יוניט)\s*(שנייה|שניה|שני|ב['׳]?|2)(?![֐-׿])|סקנד/i;
const U1_NAME = /\b(main|1st|first)\b|\bunit\s*(1|a)\b|(יחידה|יוניט)\s*(ראשית|ראשונה|ראשי|א['׳]?|1)(?![֐-׿])|מיין/i;
function camSrcU2(p, s) {
  if (s.mainOf && findProd(s.mainOf)) return true;
  const homeTwo = !p.unit2 && (p.camFrom || []).some(id => findProd(id)) && U2_NAME.test(p.name || "");
  if (s === p) return homeTwo;
  return homeTwo ? U2_NAME.test(s.name || "") : !U1_NAME.test(s.name || "");
}
/* two units on the cards: more than one list read, or a camera put in the 2nd Unit */
const camTwo = p => !p.browse && (camSrcs(p).length > 1 || (p.cams || []).some(c => c.u2));
/* the lists of a camera's unit (all of them when only one unit is in play) */
function camUnitSrcs(p, c) { const S = camSrcs(p); return camTwo(p) ? S.filter(s => camSrcU2(p, s) === !!c.u2) : S; }
/* the list a camera's card goes by for its rental house and media: the one it came from, or its unit's */
function camHome(p, c) {
  if (p.browse) return p;
  const s = c.src && findProd(c.src), S = camSrcs(p);
  return s && S.includes(s) ? s : camUnitSrcs(p, c)[0] || p;
}
/* the cards in order: the Main Unit's, then the 2nd Unit's */
const camOrdered = p => { const l = camsOf(p); return [...l.filter(c => !c.u2), ...l.filter(c => c.u2)]; };
/* give cameras with no wireless video or focus yet the units on their unit's lists that no camera of that unit has, in letter order */
/* wireless video and focus follow each unit's lists: a value the user set stays (and uses up a unit if the list has it); one put
   in from the list goes when its device leaves the list; empty fields the user never touched take the list's free ones, in letter
   order. (A value with no mark from before is the user's when the list doesn't have it, the first time.) */
function camAutoFill(p) {
  if (p.browse || !Array.isArray(p.cams)) return;
  const S = camSrcs(p).length ? camSrcs(p) : [p], two = camTwo(p), first = p.camsDevV !== 1;
  for (const u2 of two ? [false, true] : [null]) {
    const mine = u2 === null ? S : S.filter(s => camSrcU2(p, s) === u2), cards = p.cams.filter(c => u2 === null || !!c.u2 === u2).sort((a, b) => a.L.localeCompare(b.L));
    for (const k of ["vid", "foc"]) {
      const left = mine.flatMap(s => camDevOnList(s, k)), U = k + "U", known = new Set(camDevFlat(k).map(d => d.full));
      const take = v => { const i = left.indexOf(v); if (i >= 0) { left.splice(i, 1); return true; } return false; };
      if (first) for (const c of cards) if (c[k] && !left.includes(c[k])) c[U] = 1;
      const auto = c => !c[U] && known.has(c[k]);
      for (const c of cards) if (c[k] && !auto(c)) take(c[k]);
      for (const c of cards) if (c[k] && auto(c) && !take(c[k])) c[k] = "";
      for (const c of cards) if (!c[k] && !c[U] && left.length) c[k] = left.shift();
    }
  }
  p.camsDevV = 1;
}
/* a camera taken off a list (or fewer of it): the cards it brought go, the last ones first, with Undo. A card is known by the line
   it came from (cards from before that mark: the first ones of that camera from that list) */
function camSyncDown(p, S, seen) {
  const gone = [];
  for (const s of S) {
    const q = new Map(camLines(s).map(([id, l]) => [id, lineQty(l)])), mine = k => s === p ? !k.includes("~") : k.startsWith(s.id + "~");
    for (const key of Object.keys(seen)) {
      if (!mine(key)) continue;
      const id = s === p ? key : key.slice(s.id.length + 1), now = q.get(id) || 0, fromHere = c => c.id === id && (s === p ? !c.src : c.src === s.id);
      let tagged = p.cams.filter(c => c.from === key).length;
      for (const c of p.cams) { if (tagged >= seen[key]) break; if (!c.from && !c.man && fromHere(c)) { c.from = key; tagged++; } }
      if (now >= seen[key]) continue;
      const cards = p.cams.filter(c => c.from === key), drop = cards.slice(now);
      for (const c of drop) { gone.push([p.cams.indexOf(c), c]); p.cams.splice(p.cams.indexOf(c), 1); }
      if (now) seen[key] = now; else delete seen[key];
    }
  }
  if (gone.length) {
    const was = gone.map(([i, c]) => [i, c]);
    undoable("Removed", `camera ${gone.map(([, c]) => c.L).join(", ")} (off the list)`, () => { for (const [i, c] of was.sort((a, b) => a[0] - b[0])) { delete c.from; c.man = 1; p.cams.splice(Math.min(i, p.cams.length), 0, c); } touch(p); render(); });
  }
  return gone.length;
}
const CAM_SYNC = new Map();
/* the cards of a list: the first time, a card for each camera body on its lists (the Main Unit's first, so they take the first
   letters), its recording format as the Media Calculator has it. Later, a camera body added to a list, or a list picked beside,
   brings its cards (a card deleted here stays deleted); new cards get their unit's free wireless video and focus */
const camSeenKey = (p, s, id) => s === p ? id : s.id + "~" + id;
function camsOf(p) {
  if (p.browse) { const a = app.settings.cams || (app.settings.cams = []); if (!a.length) a.push(camNew([], "")); return a; }
  const fresh = !Array.isArray(p.cams); if (fresh) { p.cams = []; p.camsSeen = {}; }
  const seen = p.camsSeen || (p.camsSeen = Object.fromEntries(camLines(p).map(([id, l]) => [id, lineQty(l)]))), added = [];
  const S = camSrcs(p), order = [...S.filter(s => !camSrcU2(p, s)), ...S.filter(s => camSrcU2(p, s))];
  for (const s of order) {
    const u2 = camSrcU2(p, s);
    for (const [id, l] of camLines(s)) {
      const key = camSeenKey(p, s, id), q = lineQty(l), was = seen[key] || 0;
      for (let i = was; i < q && p.cams.length < 8; i++) { const c = camNew(p.cams, id); c.from = key; if (s !== p) c.src = s.id; if (u2) c.u2 = 1; if (l.rec) c.rec = clone(l.rec); p.cams.push(c); added.push(c); }
      if (q > was) seen[key] = q;
    }
  }
  if (fresh && !p.cams.length) p.cams.push(camNew([], ""));
  // the lists changed since last time (or cards came): fewer of a camera takes its cards; wireless video and focus follow
  const sig = () => S.map(s => s.id + ":" + Object.entries(s.items || {}).map(([id, l]) => `${id}x${lineQty(l)}t${l.tx ?? ""}`).join(",")).join("|") + `#${p.cams.length}`;
  if (CAM_SYNC.get(p.id) !== sig() || added.length || !p.camsAuto) {
    if (!fresh) camSyncDown(p, S, seen);
    camAutoFill(p); p.camsAuto = 1;
    CAM_SYNC.set(p.id, sig());
  }
  return p.cams;
}
/* the lists' picker: tap a list to read it too, or to stop reading it (its cards go, with Undo); the first list keeps the cards */
function camSrcToggle(id) {
  const S = app.settings, hid = camListId(), home = hid ? findProd(hid) : null;
  if (id === "none") { S.camList = "none"; touchSettings(); return; }
  const x = findProd(id); if (!x) return;
  if (!home) { S.camList = id; touchSettings(); return; }
  const from = (home.camFrom || []).filter(k => k !== home.id && findProd(k) && !isArchived(findProd(k)));
  if (x === home) {  // the first list off: the next one picked becomes the first (with its own cards), or no list
    if (!from.length) { S.camList = "none"; touchSettings(); return; }
    const nh = findProd(from[0]); nh.camFrom = from.slice(1); touch(nh); S.camList = nh.id; touchSettings(); return;
  }
  if (from.includes(id)) {
    const was = { from: [...from], cams: [...(home.cams || [])], seen: { ...(home.camsSeen || {}) } }, gone = [x.id, x.unit2].filter(Boolean);
    home.camFrom = from.filter(k => k !== id);
    if (home.cams) home.cams = home.cams.filter(c => !gone.includes(c.src));
    for (const k of Object.keys(home.camsSeen || {})) if (gone.some(g => k.startsWith(g + "~"))) delete home.camsSeen[k];
    touch(home);
    undoable("Removed", `${x.name || "the list"}'s cameras`, () => { home.camFrom = was.from; home.cams = was.cams; home.camsSeen = was.seen; touch(home); render(); });
    return;
  }
  home.camFrom = [...from, id]; touch(home);
}
const CS_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const camSave = p => p.browse ? touchSettings() : touch(p);
/* the unit shown when there are two: the one picked on its tab, or the tapped camera's */
function camUnitShown(p) { if (typeof app.camU === "boolean") return app.camU; const l = camsOf(p), t = l.find(c => c.k === app.camK) || l[0]; return !!(t && t.u2); }
/* the camera shown: the one tapped, within the unit shown when there are two (none while that unit has no cameras yet) */
function camSel(p) {
  const list = camsOf(p), t = list.find(c => c.k === app.camK) || list[0] || null;
  if (!camTwo(p)) return t;
  const u = camUnitShown(p); return t && !!t.u2 === u ? t : list.find(c => !!c.u2 === u) || null;
}
const camE = c => c && c.id ? ITEM.get(c.id) || null : null;
/* the cards a camera can take: its rental house's; with no list, every house's (one of each name) */
function camCardChoices(p, c, e) {
  if (!p.browse) return cardChoices(e, mcHouseOf(camHome(p, c), e));
  const seen = new Set(), out = [];
  for (const h of HOUSES) for (const x of cardChoices(e, h.id)) { const k = camKey(x.name); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return out;
}
const camGb = g => g >= 1000 ? g / 1000 + "TB" : g + "GB";
/* the sizes a catalog's plain card ("CFast Card") comes in at the rental house */
const MEDIA_SIZES = { "CFast 2.0": [128, 256, 512], "XQD": [64, 120, 128], "SxS": [16, 32, 64, 128], "SD": [32, 64, 128, 256] };
/* the sizes to choose from for a card whose name doesn't settle its size: one that lists several ("512G,256G") offers those */
function mediaSizes(name, type) {
  const many = [...new Set([...String(name || "").matchAll(/(\d{2,4})\s*GB?\b/gi)].map(m => Number(m[1])))];
  if (many.length > 1) return many.sort((a, b) => a - b);
  if (cardBytes(name)) return null;
  if (type === "SD" && /\bv90\b/i.test(name || "")) return [128, 256];
  return MEDIA_SIZES[type] || [64, 128, 256, 512, 1000, 2000];
}
const mediaSizesOf = id => { const x = ITEM.get(id); return x ? mediaSizes(x.it.name, grpOf(x.it, x.s)) : null; };
/* the wireless video's serial numbers, the transmitter's and the receiver's (their last 4 digits) */
const camSnText = c => { const t = (c.sn || "").trim(), r = (c.snr || "").trim(); return t || r ? "SN " + [t ? "TX " + t : "", r ? "RX " + r : ""].filter(Boolean).join(" · ") : ""; };
const camNotes = c => (c.notes || []).filter(n => (n.t || "").trim() || (n.v || "").trim());
/* a camera's name in two parts: its make, and the model */
function camName(c) {
  const e = camE(c), n = e ? shortName(e.it.name) : (c.name || "").trim(), w = n.split(/\s+/);
  return w.length > 1 ? { mk: w[0], md: w.slice(1).join(" ") } : { mk: "", md: n };
}
/* everything the card shows, worked out from the camera and its choices */
function camVals(p, c) {
  const e = camE(c), v = { ...camName(c), codec: c.codecT || "", sensor: c.sensorT || "", sensorMm: "", sensorNote: "", scans: null, file: c.fileT || "", fileA: "", px: "", fps: "", media: c.mediaT || "", per: "", prof: null, outOnly: false, multi: false, modes: 0, cards: [] };
  if (!e) return v;
  const h = camHome(p, c), had = c.rec && c.rec.card; c.rec = c.rec || {}; recEnsure(c, e, h);
  v.cards = camCardChoices(p, c, e);
  // no list: start on a card whose size is known (a catalog's plain "CFast Card" says nothing of its size)
  if (p.browse && !had && !cardBytes(ITEM.get(c.rec.card)?.it.name || "")) { const sized = v.cards.find(x => cardBytes(x.name)); if (sized) c.rec.card = sized.id; }
  const r = recResult(c, e); v.prof = r.prof;
  v.gbAsk = !!(c.rec.card && mediaSizesOf(c.rec.card));
  if (r.c && r.md) {
    const pt = modeParts(r.md[0]), parts = r.c.m.map(x => modeParts(x[0]));
    v.outOnly = parts.every(x => !x.out && OUT_ONLY.test(x.sensor));
    v.multi = !v.outOnly && parts.filter(x => x.sensor === pt.sensor).length > 1;  // this sensor area makes more than one file
    v.codec = r.c.n; v.px = `${r.md[1]}×${r.md[2]}`; v.fps = c.rec.fps;
    v.sensor = v.outOnly ? c.sensorT || "" : sensorText(pt.sensor);
    v.fileA = v.outOnly ? pt.sensor : pt.out || (pt.sensor.match(/\b\d+(?:\.\d+)?K\b/) || [""])[0];
    v.modes = r.c.m.length;
    // the area it's read from: a scan mode (the frame rate can force a crop), its size in mm
    const sc = camScanOf(e, r.c, pt.sensor, c.rec.fps);
    if (sc) {
      v.scans = sc; const s = sc.find(x => x.n === c.rec.scan) || sc[0];
      v.sensor = s ? s.n : c.sensorT || ""; v.sensorMm = s && s.mm ? s.mm + " mm" : ""; v.sensorNote = s ? s.note : "";
      v.fileA = pt.out || pt.sensor;
    }
    v.file = (v.fileA ? v.fileA + " " : "") + v.px;
  }
  const card = c.rec.card && ITEM.get(c.rec.card);
  if (card && v.cards.length) v.media = cardLabel(card.it.name, e.it.name).replace(" · ", " ") + (v.gbAsk && c.rec.gb ? " " + camGb(c.rec.gb) : "");
  if (r.per) v.per = fmtDur(r.per);
  return v;
}
/* the page: which list (its dates under it) or Create (a name and a date), the cameras as letters, then one camera's card to fill in */
function viewCams() {
  const p = cur(), id = camListId(), list = camsOf(p), c = camSel(p), cmp = !!app.camCmp && list.length > 1, M = camMeta(), two = camTwo(p), u = two && camUnitShown(p);
  const S = camSrcs(p), isU2 = s => !!(s.mainOf && findProd(s.mainOf)), named = S.filter(s => !isU2(s)), open = !!app.camFold;
  const caret = d => `<svg class="cf-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d ? "M7 14l5-5 5 5" : "M7 10l5 5 5-5"}"/></svg>`;
  const head = pageHead("Multicam management", "", list.length > 1 ? `<button class="iconbtn cb-cmp" type="button" data-act="cam-cmp" aria-pressed="${cmp}" aria-label="Compare the cameras" title="Compare">${COLS_ICON}</button>` : "");
  // the lists, folded: one row with their names; open, the lists to tick, their dates and what each unit's list holds (no list: a name and a date)
  const fv = id ? named.map(x => `<bdi>${esc(x.name || "Untitled production")}</bdi>`).join(" + ") : `<span class="cf-ph">None</span>${M.name ? ` · <bdi>${esc(M.name)}</bdi>` : ""}`;
  const fold = `<button type="button" class="cam-fold${open ? " open" : ""}" data-act="cam-fold" aria-expanded="${open}" aria-controls="cam-fp">${tile("list", "cf-t")}<span class="cf-l">List${named.length > 1 ? "s" : ""}</span><span class="cf-v">${fv}</span>${caret(open)}</button>`;
  let panel = "";
  if (open) {
    const at = x => { const i = (app.camFoldOrder || []).indexOf(x.id); return i < 0 ? 1e9 : i; };
    const unitOf = x => unit2Of(x) ? "Main + 2nd Unit" : two ? (camSrcU2(p, x) ? "2nd Unit" : "Main Unit") : "";
    const li = (xid, on, name, sub) => `<button type="button" class="cf-li${on ? " on" : ""}" data-act="cam-src" data-id="${esc(xid)}" aria-pressed="${on}"><span class="cs-ck" aria-hidden="true">${on ? CS_CHECK : ""}</span><span class="cf-n">${name}</span>${sub ? `<small>${sub}</small>` : ""}</button>`;
    const rows = mcLists().map((x, i) => [x, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([x]) => { const on = S.includes(x); return li(x.id, on, `<bdi>${esc(x.name || "Untitled production")}</bdi>`, esc([on ? unitOf(x) : "", fmtRange(x.shootStart, x.shootEnd)].filter(Boolean).join(" · "))); }).join("");
    const holds = ss => { const nb = ss.reduce((t, s) => t + camLines(s).reduce((a, [, l]) => a + lineQty(l), 0), 0), nv = ss.reduce((t, s) => t + camDevOnList(s, "vid").length, 0), nf = ss.reduce((t, s) => t + camDevOnList(s, "foc").length, 0);
      return nb + nv + nf ? `${nb} camera${nb === 1 ? "" : "s"} · ${nv} wireless video · ${nf} focus` : "nothing on its list yet"; };
    const shoot = id && fmtRange(p.shootStart, p.shootEnd), prep = id && p.prep ? fmtDate(p.prep) : "";
    const meta = id ? `<p class="cf-meta">${shoot || prep ? `<span>${[shoot ? `<b>Shoot</b> ${esc(shoot)}` : "", prep ? `<b>Prep</b> ${esc(prep)}` : ""].filter(Boolean).join(" · ")}</span>` : ""}${two ? [[false, "Main Unit"], [true, "2nd Unit"]].map(([w, t]) => `<span><b>${t}</b> ${holds(S.filter(s => camSrcU2(p, s) === w))}</span>`).join("") : `<span><b>On the list</b> ${holds(S)}</span>`}</p>`
      : `<div class="cam-meta"><div class="field"><label for="cam-pn">Production</label><div class="cm-row"><input id="cam-pn" data-cammeta="name" maxlength="60" value="${esc(M.name || "")}" placeholder="Name" dir="auto" autocomplete="off" data-sug="camProd" enterkeyhint="done">
      <button class="cm-cal${M.date ? " on" : ""}" type="button" data-act="cal-open" data-mode="day" aria-label="${M.date ? "Date: " + esc(fmtDate(M.date)) + ". Change it" : "Pick the date"}">${CAL_ICON}${M.date ? `<span>${esc(fmtDate(M.date).replace(/ \d{4}$/, ""))}</span>` : ""}</button></div></div></div>`;
    panel = `<div class="cam-fp" id="cam-fp"><div class="cf-lists">${rows}${li("none", !id, "None", "a title and a date of its own")}</div>${meta}</div>`;
  }
  // two units: a tab for each (its number of cameras); the letters are the unit shown's
  const useg = two ? `<div class="seg cam-useg" role="group" aria-label="Unit">${[[false, "Main Unit"], [true, "2nd Unit"]].map(([w, t]) => `<button type="button" data-act="cam-u" data-v="${w ? "2" : ""}" aria-pressed="${u === w}">${t}${(n => `<i class="${n ? "" : "zero"}" aria-label="${n} camera${n === 1 ? "" : "s"}">${n}</i>`)(list.filter(x => !!x.u2 === w).length)}</button>`).join("")}</div>` : "";
  const shown = two ? list.filter(x => !!x.u2 === u) : list;
  const chip = x => `<button type="button" class="cam-chip${x === c && !cmp ? " on" : ""}" style="--k:${x.col};--kf:${camInk(x.col)}" data-act="cam-sel" data-k="${esc(x.k)}" aria-pressed="${x === c && !cmp}" aria-label="Camera ${esc(x.L)}">${esc(x.L)}</button>`;
  const chips = `<div class="cam-chips">${shown.map(chip).join("")}${list.length < 8 ? `<button type="button" class="cam-chip add" data-act="cam-add"${u ? ` data-u="2"` : ""} aria-label="Add a camera${two ? (u ? " to the 2nd Unit" : " to the Main Unit") : ""}">+</button>` : ""}</div>`;
  const body = cmp ? camCompareHtml(p, camOrdered(p)) : c ? camFormHtml(p, c)
    : two && list.length ? `<p class="hint cam-none">No ${u ? "2nd" : "Main"} Unit cameras yet. + adds one.</p>`
    : `<div class="empty-state"><h3>No cameras yet</h3><button class="btn primary" type="button" data-act="cam-add">+ Add a camera</button></div>`;
  const make = list.length ? `<button type="button" class="btn primary cam-create" data-act="cam-create" ${camPrintable(p).length ? "" : "disabled"}>Create cards</button>` : "";
  return `${head}<section class="pad cam-top">${fold}${panel}${useg}${chips}</section>
    <section class="pad cam-page">${body}${make}</section>`;
}
/* ---------- Multicam: a sideways swipe moves from camera to camera (the unit shown, in letter order), then to Compare. The page
   in front follows the finger; the next one waits under it and comes up as the front one slides away ---------- */
function camStops(p) {
  const list = camsOf(p), two = camTwo(p), u = two && camUnitShown(p), shown = two ? list.filter(x => !!x.u2 === u) : list;
  return [...shown.map(c => ({ k: c.k, c })), ...(list.length > 1 ? [{ cmp: true }] : [])];
}
function camStopHere(p) { const st = camStops(p), c = camSel(p); return app.camCmp && camsOf(p).length > 1 ? st.findIndex(x => x.cmp) : st.findIndex(x => x.c === c); }
function camStopHtml(p, s) { const make = camsOf(p).length ? `<button type="button" class="btn primary cam-create" ${camPrintable(p).length ? "" : "disabled"}>Create cards</button>` : ""; return (s.cmp ? camCompareHtml(p, camOrdered(p)) : camFormHtml(p, s.c)) + make; }
const cs = { ok: false, dir: 0, side: 0, under: null };
function csUnder(side) {
  csDrop();
  const p = cur(), st = camStops(p), to = st[camStopHere(p) + side], live = document.querySelector(".cam-page:not(.cam-under)"); if (!to || !live) return null;
  const u = document.createElement("section"); u.className = "pad cam-page cam-under"; u.setAttribute("aria-hidden", "true"); u.inert = true;
  u.innerHTML = camStopHtml(p, to);
  // beside the live page, in the same layer, so the live one stays in front
  Object.assign(u.style, { top: live.offsetTop + "px", left: live.offsetLeft + "px", width: live.offsetWidth + "px" });
  live.parentElement.insertBefore(u, live); live.classList.add("cam-front");
  Object.assign(cs, { under: u, side, to }); return u;
}
function csDrop() { if (cs.under) { cs.under.remove(); cs.under = null; } cs.side = 0; const live = document.querySelector(".cam-page:not(.cam-under)"); if (live) { live.classList.remove("cam-front"); live.style.transition = live.style.transform = ""; } }
function csMove(x, how) {
  const live = document.querySelector(".cam-page:not(.cam-under)"); if (!live) return;
  live.style.transition = how; live.style.transform = x ? `translateX(${x}px)` : "";
  if (cs.under) { const k = Math.min(1, Math.abs(x) / innerWidth); cs.under.style.transition = how === "none" ? "none" : how.replace("transform", "transform") + ", opacity .22s"; cs.under.style.transform = `scale(${.94 + .06 * k})`; cs.under.style.opacity = String(.55 + .45 * k); }
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("touchstart", e => {
    cs.ok = false; cs.dir = 0;
    if (e.touches.length !== 1 || app.view !== "cams" || document.getElementById("modal") || document.body.classList.contains("kb-up")) return;
    const t = e.target; if (!t.closest || !t.closest(".cam-page") || t.closest("input, textarea, select, [data-drag], [data-noswipe]")) return;
    for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return;
    Object.assign(cs, { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), ok: true });
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!cs.ok || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - cs.x, dy = e.touches[0].clientY - cs.y;
    if (!cs.dir) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { cs.ok = false; return; } if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.8) cs.dir = 1; else return; }
    if (swCalm()) return;
    const p = cur(), side = dx < 0 ? 1 : -1, edge = !camStops(p)[camStopHere(p) + side];
    if (!edge && cs.side !== side) csUnder(side);
    if (edge && cs.under) csDrop();
    csMove(edge ? dx * .25 : dx, "none");   // at the first or the last it gives a little, then springs back
  }, { passive: true });
  const back = () => { csMove(0, `transform .26s ${swEase}`); setTimeout(() => { if (!cs.ok) csDrop(); }, 280); };
  document.addEventListener("touchend", e => {
    if (!cs.ok) return; cs.ok = false; if (!cs.dir) return;
    const c = e.changedTouches[0], dx = c.clientX - cs.x, dy = c.clientY - cs.y, dt = Date.now() - cs.t, p = cur();
    const side = dx < 0 ? 1 : -1, to = camStops(p)[camStopHere(p) + side];
    const go = to && Math.abs(dx) >= Math.abs(dy) * 1.8 && (Math.abs(dx) > innerWidth * .3 || (Math.abs(dx) > 50 && dt < 300));
    if (!go) { back(); return; }
    buzz("tap");
    const land = () => { if (to.cmp) app.camCmp = true; else { app.camK = to.k; app.camCmp = false; } app.camU = undefined; rerenderKeepScroll(); csDrop(); };
    if (swCalm() || (!cs.under && !csUnder(side))) { land(); return; }
    csMove(-side * innerWidth * 1.05, `transform .24s ${swEase}`); cs.under.style.transition = `transform .24s ${swEase}, opacity .24s`; cs.under.style.transform = "scale(1)"; cs.under.style.opacity = "1";
    setTimeout(land, 230);
  }, { passive: true });
  document.addEventListener("touchcancel", () => { if (cs.ok) { cs.ok = false; back(); } }, { passive: true });
}
/* Multicam's field names, each with a small tile: the crew blue, how it records red (the cameras' color), media sky,
   wireless video olive (the monitors'), focus teal, notes slate */
const CAM_LT = { "Camera operator": "person", "Focus puller": "person", Codec: "film", "Frame rate": "clock",
  "Sensor coverage": "frame", "File resolution": "file", Media: "card", "Wireless video": "signal", Focus: "knob", Notes: "tag" };
// on a camera's page every label icon wears that camera's color (Ofir: it sets the cameras apart at a glance)
const camLt = (label, c) => CAM_LT[label] ? tile(CAM_LT[label], "lt cam-lt", `--k:${c.col};--kf:${camInk(c.col)}`) : "";
const NONE_PV = `<span class="cr-none">None</span>`;   // wireless video or focus set to none on purpose
function camFormHtml(p, c) {
  const v = camVals(p, c), e = camE(c), k = esc(c.k), has = !!(e || c.name);
  const chev = `<svg class="cr-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  const inp = (f, val, ph, more, cls) => `<input class="cr-in${cls ? " " + cls : ""}" data-camf="${f}" data-k="${k}" value="${esc(val || "")}" placeholder="${ph}" autocomplete="off" dir="auto" ${more || ""}>`;
  // a cell: its label over a picked value (a menu), a typed value, or a value shown; two cells to a row, like the card
  // a menu: a small caret by its label (so the value keeps the whole width); a tap anywhere on it opens the choices
  const caret = `<svg class="cr-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>`;
  const cPick = (kk, label, val, sub) => ({ l: camLt(label, c) + label + caret, h: `<button type="button" class="cr-pick" data-act="cam-pick" data-k="${kk}" aria-label="${esc(label)}"><span class="cr-pv">${val || `<span class="cr-ph">Choose</span>`}</span></button>`, sub });
  const cIn = (f, label, val, ph, more, cls) => ({ l: camLt(label, c) + label, h: inp(f, val, ph, more, cls) });
  const cInfo = (label, val, sub) => ({ l: camLt(label, c) + label, h: `<span class="cr-pv cr-info">${val || "—"}</span>`, sub });
  const scanSub = esc([v.sensorMm, v.sensorNote].filter(Boolean).join(" · "));
  const row = (a, b, cls) => `<div class="cam-row dual${cls ? " " + cls : ""}${b ? "" : " one"}"><span class="cr-l">${a.l}</span>${b ? `<span class="cr-l">${b.l}</span>` : ""}${a.h}${b ? b.h : ""}${a.sub !== undefined || (b && b.sub !== undefined) ? `<span class="cr-sub">${a.sub || ""}</span>${b ? `<span class="cr-sub">${b.sub || ""}</span>` : ""}` : ""}</div>`;
  const row3 = (a, b, d) => `<div class="cam-row dual tri"><span class="cr-l">${a.l}</span><span class="cr-l">${b.l}</span><span class="cr-l">${d.l}</span>${a.h}${b.h}${d.h}</div>`;
  const fileHtml = v.fileA ? `${esc(v.fileA)} <span class="mono">${v.px}</span>` : `<span class="mono">${v.px}</span>`;
  let rec = "";
  if (!has) rec = `<p class="hint cam-first">Choose the camera, and its recording choices show here.</p>`;
  else {
    const media = v.cards.length ? (() => { const [a, b0] = splitTail(cardLabel(ITEM.get(c.rec.card)?.it.name || "", e.it.name)), b = v.gbAsk && c.rec.gb ? camGb(c.rec.gb) : b0; const m = cPick("card", "Media", a ? esc(a) + (b ? ` <span class="cr-d">· ${esc(b)}</span>` : "") : ""); m.sub = v.per ? `${v.per} a card` : v.gbAsk ? "Tap to choose its size" : ""; return m; })()
      : cIn("mediaT", "Media", c.mediaT, "Type and size");
    const size = null;
    if (v.prof) rec = `<div class="cam-grp">${row(cPick("codec", "Codec", esc(v.codec), ""), cPick("fps", "Frame rate", v.fps ? `${fpsLabel(v.fps)} fps` : "", "Not printed"))}
      ${row(v.scans ? (v.scans.length > 1 ? cPick("scan", "Sensor coverage", esc(v.sensor), scanSub) : cInfo("Sensor coverage", esc(v.sensor), scanSub)) : v.outOnly ? cIn("sensorT", "Sensor coverage", c.sensorT, "e.g. FF 4.2K") : cPick("sensor", "Sensor coverage", esc(v.sensor)))}
      ${row((v.outOnly || v.multi || v.scans) && v.modes > 1 ? cPick("mode", "File resolution", fileHtml) : cInfo("File resolution", fileHtml))}
      ${size ? row(media, size, "t-gb") : row(media)}</div>`;
    else rec = `<div class="cam-grp">${row(cIn("codecT", "Codec", c.codecT, "e.g. ProRes 422 HQ"), cIn("sensorT", "Sensor coverage", c.sensorT, "e.g. S35 4K"))}${row(cIn("fileT", "File resolution", c.fileT, "e.g. UHD 3840×2160"), media)}</div>`;
  }
  const notes = (c.notes || []).map((n, i) => `<div class="cam-row in note"><span class="cr-v"><input class="cr-in cr-nt" data-camnote="t" data-i="${i}" data-k="${k}" value="${esc(n.t || "")}" placeholder="Title, e.g. Lens" maxlength="24" autocomplete="off" dir="auto" enterkeyhint="next" aria-label="Note title"><input class="cr-in" data-camnote="v" data-i="${i}" data-k="${k}" value="${esc(n.v || "")}" placeholder="Text" maxlength="60" autocomplete="off" dir="auto" aria-label="Note text"></span><button type="button" class="iconbtn cr-x-del" data-act="cam-note-del" data-i="${i}" aria-label="Remove this note">×</button></div>`).join("");
  const others = camsOf(p).filter(x => x !== c && (camE(x) || x.name)).length;
  return `<div class="cam-head" style="--c:${c.col}">
      <button type="button" class="cam-ring" data-act="cam-pick" data-k="letter" aria-label="Camera ${esc(c.L)}: letter and color">${esc(c.L)}</button>
      <button type="button" class="ch-cam" data-act="cam-pick" data-k="cam"><span class="ch-n">${v.mk ? `<span class="ch-mk">${esc(v.mk)}</span>` : ""}<span class="ch-md${has ? "" : " ph"}">${esc(v.md || "Choose a camera")}</span></span>${chev}</button>
      <span class="ch-acts">${others ? `<button type="button" class="iconbtn ch-ico" data-act="cam-pick" data-k="copy" aria-label="Copy another camera's setup" title="Copy setup">${CAM_COPY_ICON}</button>` : ""}<button type="button" class="iconbtn ch-ico del" data-act="cam-del" aria-label="Delete camera ${esc(c.L)}" title="Delete camera">${TRASH_ICON}</button></span>
    </div>
    <div class="cam-grp">${row(cIn("op", "Camera operator", c.op, "Name", 'data-sug="camCrew" enterkeyhint="next"'), cIn("fp", "Focus puller", c.fp, "Name", 'data-sug="camCrew" enterkeyhint="done"'), "t-crew")}</div>
    ${rec}
    <div class="cam-grp">${!c.vid && c.vidU ? row(cPick("vid", "Wireless video", NONE_PV)) : row3(cPick("vid", "Wireless video", c.vid ? esc(c.vid) : ""), cIn("sn", "TX SN", c.sn, "Last 4", 'inputmode="numeric" enterkeyhint="next" aria-label="Transmitter: last 4 digits of its serial number"'), cIn("snr", "RX SN", c.snr, "", 'inputmode="numeric" enterkeyhint="done" aria-label="Receiver: last 4 digits of its serial number"'))}
      ${!c.foc && c.focU ? row(cPick("foc", "Focus", NONE_PV)) : row(cPick("foc", "Focus", c.foc ? esc(c.foc) : ""), cIn("ch", "Ch / freq", c.ch, "e.g. Ch 3", 'enterkeyhint="done" aria-label="Channel or frequency"'), "t-ch")}</div>
    <div class="cam-grp cam-notes">${notes}${(c.notes || []).length < 2 ? `<button type="button" class="cam-row add-note" data-act="cam-note-add"><span class="cr-l">${camLt("Notes", c)}Notes</span><span class="cr-ph">+ Add a line</span></button>` : ""}</div>`;
}
/* all the cameras side by side, one column each; two focus units on the same channel are marked */
/* two cameras that would fight: the same focus system on the same channel, or the same wireless video serial; the other camera's letter */
function camClash(list, c, k) {
  if (k === "foc") { if (!(c.ch || "").trim()) return ""; const o = list.find(x => x !== c && norm(x.ch || "").trim() === norm(c.ch).trim() && norm(x.foc || "").trim() === norm(c.foc || "").trim()); return o ? o.L : ""; }
  if (k === "vid") {  // the same transmitter or receiver (model and serial) on two cameras
    const t = (c.sn || "").trim(), r = (c.snr || "").trim(); if (!t && !r) return "";
    const o = list.find(x => x !== c && norm(x.vid || "").trim() === norm(c.vid || "").trim() && ((t && (x.sn || "").trim() === t) || (r && (x.snr || "").trim() === r))); return o ? o.L : ""; }
  return "";
}
function camCompareHtml(p, list) {
  const vs = list.map(c => camVals(p, c)), n = list.length;
  const clash = (c, i) => camClash(list, c, "foc");
  const td = (a, s, cls) => `<td${cls ? ` class="${cls}"` : ""}>${a ? `<span class="cv">${a}</span>` : `<span class="na">—</span>`}${s ? `<span class="s">${s}</span>` : ""}</td>`;
  const rows = [
    ["Camera operator", (c, v) => td(esc(c.op || ""))],
    ["Sensor coverage", (c, v) => td(esc(v.sensor), esc(v.sensorMm))],
    ["File resolution", (c, v) => td(v.px ? `<span class="mono">${v.px}</span>` : esc(v.file), esc([v.fileA, v.codec].filter(Boolean).join(" · ")))],
    ["Media", (c, v) => td(esc(v.media), v.per ? esc(v.per) : "")],
    ["Wireless video", (c, v) => { const x = camClash(list, c, "vid"); return td(esc(c.vid || ""), [esc(camSnText(c)), x ? `same as ${x}!` : ""].filter(Boolean).join(" · "), x ? "clash" : ""); }],
    ["Focus puller", (c, v) => td(esc(c.fp || ""))],
    ["Focus", (c, v, i) => { const x = clash(c, i); return td(esc([c.foc, c.ch].filter(Boolean).join(" · ")), x ? `Same as ${x}!` : "", x ? "clash" : ""); }]];
  if (list.some(c => camNotes(c).length)) rows.push(["Notes", c => td(camNotes(c).map(x => esc([x.t, x.v].filter(Boolean).join(": "))).join("<br>"))]);
  if (camTwo(p)) rows.unshift(["Unit", c => td(c.u2 ? "2nd Unit" : "Main Unit")]);
  return `<div class="cmp-wrap"><table class="cmp" style="--n:${n}"><thead><tr>${list.map((c, i) => `<th scope="col" style="--c:${c.col}"><button type="button" data-act="cam-sel" data-k="${esc(c.k)}" aria-label="Open camera ${esc(c.L)}"><span class="cl">${esc(c.L)}</span><span class="mk">${esc(vs[i].mk)}</span><span class="md">${esc(vs[i].md || "—")}</span></button></th>`).join("")}</tr></thead>
    <tbody>${rows.map(([label, f]) => `<tr class="band"><th colspan="${n}" scope="colgroup">${label}</th></tr><tr>${list.map((c, i) => f(c, vs[i], i)).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="hint cam-cmp-hint">Tap a camera's letter to fill in its card.</p>`;
}
/* the choices for one row of the card, in a sheet: the same choices as the Media Calculator's */
function camPicker(k) {
  const p = cur(), c = camSel(p); if (!c) return;
  const e = camE(c);
  const opt = (v, on, a, b, more) => `<button type="button" class="mc-opt${on ? " on" : ""}" data-act="cam-set" data-k="${k}" data-v="${esc(String(v))}" aria-pressed="${on}"${more || ""}><span class="t-a">${a}</span>${b ? `<span class="t-b">${b}</span>` : ""}</button>`;
  const grp = t => `<div class="mc-grp">${esc(t)}</div>`;
  const search = ph => `<label class="mc-search cs-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input type="search" data-camq placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="search"></label>`;
  const sheet = (title, top, body, end) => { showModal(`<div class="sheet cam-sheet"><div class="cs-head"><h3 class="plain">${title}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>${top || ""}<div class="mc-panel cs-list">${body}</div>${end || ""}</div>`); };
  if (k === "letter") {
    const unit = camTwo(p) ? `<div class="seg sm cs-unit" role="group" aria-label="Unit">${[["", "Main Unit"], ["2", "2nd Unit"]].map(([v, t]) => `<button type="button" data-act="cam-unit" data-v="${v}" aria-pressed="${!!c.u2 === !!v}">${t}</button>`).join("")}</div>` : "";
    sheet(`Camera ${esc(c.L)}`, `<p class="hint cs-note">${unit ? "Its unit, its letter" : "Its letter"} (taken by another camera: the two swap) and its color.</p>${unit}`, `<div class="mc-chips">${CAM_LETTERS.map(L => opt(L, c.L === L, L)).join("")}</div>`,
      `<div class="cs-cols" role="group" aria-label="Color">${CAM_COLORS.map(x => `<button type="button" class="ch-sw${x === c.col ? " on" : ""}" style="--k:${x}" data-act="cam-col" data-v="${x}" aria-pressed="${x === c.col}" aria-label="Color ${CAM_COLORS.indexOf(x) + 1}"></button>`).join("")}</div>`); return;
  }
  if (k === "copy") {
    const others = camsOf(p).filter(x => x !== c && (camE(x) || x.name));
    sheet("Copy setup from", `<p class="hint cs-note">The camera, how it records, media and systems. Not the people, serial or channel.</p>`,
      others.map(x => { const nm = camName(x); return `<button type="button" class="mc-opt cs-cam" data-act="cam-copy" data-k="${esc(x.k)}"><span class="cam-mini" style="--k:${x.col}">${esc(x.L)}</span><span class="t-a">${esc([nm.mk, nm.md].filter(Boolean).join(" "))}</span>${x.op ? `<span class="t-b" dir="auto">${esc(x.op)}</span>` : ""}</button>`; }).join("")); return;
  }
  if (k === "cam") {
    const us = camUnitSrcs(p, c), from = us.some(s => camLines(s).length) ? us : camSrcs(p), qn = new Map();
    for (const s of from) for (const [id, l] of camLines(s)) qn.set(id, (qn.get(id) || 0) + lineQty(l));
    const onList = [...qn].map(([id, n]) => opt(id, c.id === id, esc(shortName(ITEM.get(id).it.name)), n > 1 ? `${n} on the list` : "On the list")).join(""), h = camHome(p, c);
    // every camera under its maker's name, the makers in the catalog's order
    const byMk = new Map(); for (const id of mcFreeCams(p.browse ? "any" : h.houseId)) { const b = ITEM.get(id).it.brand || "Other"; if (!byMk.has(b)) byMk.set(b, []); byMk.get(b).push(id); }
    const all = [...byMk.keys()].sort(brandSort).map(b => grp(b) + byMk.get(b).map(id => opt(id, c.id === id, esc(ITEM.get(id).it.name), "", ` data-n="${esc(norm(ITEM.get(id).it.name))}"`)).join("")).join("");
    sheet("Camera", search("Search cameras"), (onList ? grp("On the list") + onList : "") + `<div class="cs-all">${grp(p.browse ? "All cameras" : `All cameras at ${houseById(h.houseId)?.name || "the rental house"}`)}${all}</div>`
      + `<form class="cs-other" id="camOther" autocomplete="off"><input name="n" maxlength="60" placeholder="Not listed? Type its name" aria-label="Another camera, by name" dir="auto" value="${esc(c.id ? "" : c.name || "")}"><button class="btn sm" type="submit">Use</button></form>`);
    const on = document.querySelector("#modal .mc-opt.on"); if (on) on.scrollIntoView({ block: "center" });
    return;
  }
  if (k === "vid" || k === "foc") {  // wireless video or focus: makers and models, and the ones on the list first
    const us = p.browse ? [] : camUnitSrcs(p, c), now = c[k] || "", flat = camDevFlat(k);
    // the rental house's own (no list: every house's, each with the houses that have it)
    const houses = p.browse ? HOUSES.map(h => h.id) : [...new Set([camHome(p, c).houseId, ...us.map(s => s.houseId)])].filter(Boolean);
    const at = camDevAt(k, houses), have = flat.filter(d => at.has(d.full));
    const onList = [...new Set(us.flatMap(s => camDevOnList(s, k)))].map(f => flat.find(d => d.full === f)).filter(Boolean);
    const where = d => houses.length > 1 ? [...at.get(d.full) || []].map(id => (houseById(id) || {}).name || id).map(x => esc(x.split(" ")[0])).join(" · ") : "";
    const one = (d, sub) => opt(d.full, now === d.full, `${esc(d.mk)} <b>${esc(d.m)}</b>`, sub || "", ` data-n="${esc(norm(d.full))}"`);
    const custom = now && !have.some(d => d.full === now) && !onList.some(d => d.full === now) ? grp("Typed") + opt(now, true, esc(now), "", ` data-n="${esc(norm(now))}"`) : "";
    const makers = [...new Set(have.map(d => d.mk))];
    const none = opt("__none", !now && !!c[k + "U"], "None", k === "vid" ? "No wireless video on this camera" : "No wireless focus on this camera");
    sheet(k === "vid" ? "Wireless video" : "Focus", search(k === "vid" ? "Search wireless video" : "Search focus systems"),
      none + custom + (onList.length ? grp("On the list") + onList.map(d => one(d)).join("") : "") + `<div class="cs-all">${makers.map(mk => grp(mk) + have.filter(d => d.mk === mk).map(d => one(d, where(d))).join("")).join("")}</div>`
      + `<form class="cs-other" id="camDevOther" data-k="${k}" autocomplete="off"><input name="n" maxlength="60" placeholder="Not listed? Type it" aria-label="Another device, by name" dir="auto"><button class="btn sm" type="submit">Use</button></form>`);
    return;
  }
  if (!e) return;
  const h = camHome(p, c); c.rec = c.rec || {}; recEnsure(c, e, h);
  const r = recResult(c, e), cd = r.c, md = r.md; if (!r.prof && k !== "card") return;
  const parts = (cd ? cd.m : []).map(x => ({ m: x, ...modeParts(x[0]) })), now = parts.find(x => x.m === md) || parts[0];
  const outOnly = parts.length && parts.every(x => !x.out && OUT_ONLY.test(x.sensor)), px = x => `${x.m[1]}×${x.m[2]}`;
  if (k === "codec") sheet("Codec", "", r.prof.map(x => opt(x.n, x === cd, esc(x.n))).join(""));
  else if (k === "scan") { const v = camVals(p, c); sheet("Sensor coverage", `<p class="hint cs-note">The part of the sensor this file is read from. ≈ an area worked out from the pixel size.</p>`, (v.scans || []).map(x => opt(x.n, x.n === v.sensor, esc(x.n), esc([x.mm ? x.mm + " mm" : "", x.note].filter(Boolean).join(" · ")))).join("")); }
  else if (k === "sensor") sheet("Sensor coverage", "", [...new Set(parts.map(x => x.sensor))].map(sn => opt(sn, now && sn === now.sensor, esc(sensorText(sn)))).join(""));
  else if (k === "mode") sheet("File resolution", `<p class="hint cs-note">${outOnly ? "The file this camera records." : `The files ${esc(sensorText(now.sensor))} makes.`}</p>`,
    parts.filter(x => outOnly || x.sensor === now.sensor).map(x => opt(x.m[0], x === now, esc(outOnly ? x.sensor : x.out || (x.sensor.match(/\b\d+(?:\.\d+)?K\b/) || [""])[0] || px(x)), px(x))).join(""));
  else if (k === "fps") sheet("Frame rate", `<p class="hint cs-note">For the recording time only. It isn't printed on the card.</p>`, `<div class="mc-chips">${REC_FPS.filter(f => !md || f <= md[3]).map(f => opt(f, c.rec.fps === f, fpsLabel(f))).join("")}</div>`);
  else if (k === "gb") {  // a card the catalog names without its size
    const one = g => { const t = recResult({ rec: { ...c.rec, gb: g } }, e).per; return opt(g, c.rec.gb === g, camGb(g), t ? fmtDur(t) : ""); };
    sheet("Media size", `<p class="hint cs-note">The catalog doesn't say this card's size. With the recording time each size holds.</p>`, (mediaSizesOf(c.rec.card) || []).map(one).join(""));
  }
  else if (k === "card") {
    const choices = camCardChoices(p, c, e), types = [...new Set(choices.map(x => x.type))];
    // a card named with its size is one row; one named without it: its name, then its sizes to choose from
    const one = x => { const [a, b] = splitTail(cardLabel(x.name, e.it.name)), g = mediaSizes(x.name, x.type), at = c.rec.card === x.id;
      if (!g) { const t = recResult({ rec: { ...c.rec, card: x.id, gb: 0 } }, e).per; return opt(x.id, at, esc(a) + (b ? ` · ${esc(b)}` : ""), t ? fmtDur(t) : "").replace('class="mc-opt', 'class="mc-opt wrap'); }
      const chip = gb => { const t = recResult({ rec: { ...c.rec, card: x.id, gb } }, e).per, on = at && c.rec.gb === gb;
        return `<button type="button" class="mc-opt stack${on ? " on" : ""}" data-act="cam-set" data-k="card" data-v="${x.id}@${gb}" aria-pressed="${on}" aria-label="${esc(a)} ${camGb(gb)}"><span class="t-a">${camGb(gb)}</span>${t ? `<span class="t-b">${fmtDur(t)}</span>` : ""}</button>`; };
      return `<div class="mc-cn${at ? " on" : ""}"><span>${esc(/card|drive|ssd|mag/i.test(a) ? a : a + " card")}</span>${b ? `<span class="t-b">${esc(b)}</span>` : ""}</div><div class="mc-chips">${g.map(chip).join("")}</div>`; };
    sheet("Media", `<p class="hint cs-note">With the recording time each one holds.</p>`, types.length > 1 ? types.map(t => grp(t) + choices.filter(x => x.type === t).map(one).join("")).join("") : choices.map(one).join(""));
  }
}
function camSetVal(p, c, k, v) {
  if (k === "letter") { const o = camsOf(p).find(x => x !== c && x.L === v); if (o) o.L = c.L; c.L = v; return; }  // a letter taken: the two cameras swap
  if (k === "cam") { if (c.id !== v && ITEM.has(v)) { c.id = v; c.name = ""; delete c.from; c.rec = {}; const l = [...camUnitSrcs(p, c), ...camSrcs(p)].map(s => s.items[v]).find(Boolean); if (l && l.rec) c.rec = clone(l.rec); } return; }
  if (k === "vid" || k === "foc") {
    if (v === "__none") { c[k] = ""; c[k + "U"] = 1; if (k === "vid") { c.sn = ""; c.snr = ""; } else c.ch = ""; return; }   // none on this camera: its fields go too, and the list's free units stay off it
    c[k] = String(v).slice(0, 60); c[k + "U"] = 1; return; }
  if (k === "scan") { c.rec = c.rec || {}; c.rec.scan = String(v).slice(0, 60); return; }
  const e = camE(c); if (!e) return;
  const h = camHome(p, c); c.rec = c.rec || {}; recEnsure(c, e, h); recSet(c, e, h, k, v);
}
/* one camera's setup onto another: the camera, how it records, its media and the systems; not the letter, color, people, serial or channel */
function camCopy(p, to, from) {
  const keep = { id: to.id, name: to.name, rec: clone(to.rec), vid: to.vid, foc: to.foc, codecT: to.codecT, sensorT: to.sensorT, fileT: to.fileT, mediaT: to.mediaT };
  const marks = { from: to.from, vidU: to.vidU, focU: to.focU };
  Object.assign(to, { id: from.id || "", name: from.name || "", rec: clone(from.rec), vid: from.vid || "", foc: from.foc || "", codecT: from.codecT || "", sensorT: from.sensorT || "", fileT: from.fileT || "", mediaT: from.mediaT || "" });
  if (to.id !== keep.id) delete to.from; if (to.vid) to.vidU = 1; if (to.foc) to.focU = 1;  // copied: the user's
  return () => Object.assign(to, keep, marks);
}
/* a typed field: kept as you type */
function camField(p, t) {
  const c = camsOf(p).find(x => x.k === t.dataset.k); if (!c) return;
  if (t.dataset.camnote) { const n = (c.notes || [])[Number(t.dataset.i)]; if (n) { n[t.dataset.camnote] = t.value.slice(0, t.dataset.camnote === "t" ? 24 : 60); camSave(p); } return; }
  const f = t.dataset.camf;
  if (f === "sn" || f === "snr") { const d = t.value.replace(/\D/g, "").slice(-4); if (d !== t.value) t.value = d; c[f] = d; }  // the last 4 digits, even from a whole serial pasted in
  else { c[f] = t.value.slice(0, 60); if (f === "vid" || f === "foc") c[f + "U"] = 1; }  // typed: the user's own
  camSave(p);
}
/* ----- the printed card: white paper whatever the theme; sizes in --u (1mm on the standard card) ----- */
const CC_CLOCK = `<svg class="cc-ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
/* the card's layout: the order of its fields (two columns, left then right) and the ones hidden; one layout for every card */
const CC_KEYS = ["op", "fp", "sensor", "file", "media", "vid", "foc", "notes"];
const CC_NAMES = { op: "Camera operator", fp: "Focus puller", sensor: "Sensor coverage", file: "File resolution", media: "Media", vid: "Wireless video", foc: "Focus", notes: "Notes" };
function camLayout() {
  const L = app.settings.camLayout || {}, order = (L.order || []).filter(k => CC_KEYS.includes(k));
  return { order: [...new Set([...order, ...CC_KEYS])], hidden: (L.hidden || []).filter(k => CC_KEYS.includes(k)) };
}
function camLayoutSet(order, hidden) { const L = camLayout(); app.settings.camLayout = { order: [...new Set([...(order || L.order).filter(k => CC_KEYS.includes(k)), ...CC_KEYS])], hidden: (hidden || L.hidden).filter(k => CC_KEYS.includes(k)) }; touchSettings(); }
function camCardHtml(p, c, bw, edit) {
  const v = camVals(p, c), na = `<span class="cc-na">—</span>`;
  const f = (k, l, a, s) => `<div class="cc-f" data-fk="${k}"><div class="cc-l">${l}</div><div class="cc-v">${a || na}</div>${s !== undefined ? `<div class="cc-s">${s || "&nbsp;"}</div>` : ""}${edit ? `<button type="button" class="cc-hide" data-act="cl-hide" data-fk="${k}" aria-label="Hide ${CC_NAMES[k]}">×</button>` : ""}</div>`;
  const nm = camProdName(p), when = camWhen(p, c), notes = camNotes(c);
  const prod = nm || when ? `<div class="cc-prod">${nm ? `<div dir="auto">${esc(nm)}</div>` : ""}${when ? `<div class="cc-when">${esc(when)}</div>` : ""}</div>` : "";
  const dirs = x => x ? `<span dir="auto">${esc(x)}</span>` : "";
  const cell = {
    op: () => f("op", "Camera operator", dirs(c.op)), fp: () => f("fp", "Focus puller", dirs(c.fp)),
    sensor: () => f("sensor", "Sensor coverage", esc(v.sensor), esc(v.sensorMm)), file: () => f("file", "File resolution", v.px ? `${v.fileA ? esc(v.fileA) + " " : ""}<span class="cc-mono">${v.px}</span>` : esc(v.file), esc(v.codec)),
    media: () => f("media", "Media", esc(v.media), v.per ? `${CC_CLOCK}${esc(v.per)} a card` : ""), vid: () => f("vid", "Wireless video", dirs(c.vid), esc(camSnText(c))),
    foc: () => f("foc", "Focus", dirs(c.foc), esc(c.ch || "")),
    // the notes: each its own field; while arranging, all of them as one field
    notes: () => edit ? f("notes", notes.length ? esc(notes[0].t || "Note") : "Notes", notes.length ? dirs(notes[0].v) + (notes.length > 1 ? ` <span class="cc-more">+${notes.length - 1}</span>` : "") : `<span class="cc-na">Your notes</span>`, "") : notes.map(x => f("notes", esc(x.t || "Note"), dirs(x.v), "")).join("") };
  const L = camLayout(), cells = L.order.filter(k => !L.hidden.includes(k)).map(k => cell[k]()).join("");
  return `<div class="ccard${bw ? " bw" : ""}${edit ? " cc-edit" : ""}" style="--c:${bw ? "#18171d" : c.col}">
    <div class="cc-top"><div class="cc-ring">${esc(c.L)}</div><div class="cc-cam">${v.mk ? `<div class="cc-mk">${esc(v.mk)}</div>` : ""}<div class="cc-md">${esc(v.md || "")}</div></div>${prod}</div>
    <div class="cc-g">${cells}</div></div>`;
}
/* arranging the card: press a field and drag it; the fields in the way glide aside to make room (as icons do on a phone's home screen) */
let ccDrag = null;
function ccFlip(cells, move) {
  const first = new Map(cells.map(el => [el, el.getBoundingClientRect()])); move();
  for (const el of cells) {
    const a = first.get(el), b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (!dx && !dy) continue;
    el.style.transition = "none"; el.style.transform = `translate(${dx}px, ${dy}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = "transform .24s cubic-bezier(.2, .8, .2, 1)"; el.style.transform = ""; }));
  }
}
document.addEventListener("pointerdown", e => {
  const cell = e.target.closest && e.target.closest(".ccard.cc-edit .cc-f[data-fk]");
  if (!cell || e.target.closest(".cc-hide") || ccDrag) return;
  e.preventDefault();
  const r = cell.getBoundingClientRect(), card = cell.closest(".ccard"), ghost = cell.cloneNode(true);
  ghost.classList.add("cc-ghost"); ghost.querySelector(".cc-hide")?.remove();
  Object.assign(ghost.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px" });
  ghost.style.setProperty("--u", getComputedStyle(card).getPropertyValue("--u")); ghost.style.setProperty("--c", getComputedStyle(card).getPropertyValue("--c"));
  document.body.appendChild(ghost); cell.classList.add("cc-hole");  // on the page itself, so it follows the finger anywhere
  ccDrag = { cell, grid: cell.parentElement, ghost, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
  try { cell.setPointerCapture(e.pointerId); } catch (x) {}
  buzz("tap");
});
document.addEventListener("pointermove", e => {
  if (!ccDrag) return;
  const d = ccDrag; d.ghost.style.left = e.clientX - d.dx + "px"; d.ghost.style.top = e.clientY - d.dy + "px";
  // the slot under the finger, from the grid's own place: while arranging, every field has a slot of the same size (two to a row),
  // so moving the gap never moves the slots, and the fields can't swap back and forth under a still finger
  const cells = [...d.grid.children], g = d.grid.getBoundingClientRect(), rows = Math.ceil(cells.length / 2);
  if (!rows || !g.width || !g.height) return;
  const col = e.clientX < g.left + g.width / 2 ? 0 : 1, row = Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - g.top) / (g.height / rows))));
  const to = Math.min(cells.length - 1, row * 2 + col), from = cells.indexOf(d.cell);
  if (to === from || from < 0) return;
  const el = cells[to];
  ccFlip(cells, () => { if (from < to) el.after(d.cell); else el.before(d.cell); });
  d.moved = true; buzz("tick");
});
function ccDrop() {
  if (!ccDrag) return;
  const d = ccDrag; ccDrag = null;
  d.ghost.remove(); d.cell.classList.remove("cc-hole");
  if (!d.moved) return;
  const shown = [...new Set([...d.grid.children].map(x => x.dataset.fk))], L = camLayout();
  // the hidden fields keep their places among the shown ones
  const order = []; let i = 0; for (const k of L.order) order.push(L.hidden.includes(k) ? k : shown[i++] || k);
  camLayoutSet(order); camPdfMade = null; rerenderKeepScroll();
}
document.addEventListener("pointerup", ccDrop); document.addEventListener("pointercancel", ccDrop);
const camPrintable = p => camOrdered(p).filter(c => camE(c) || (c.name || "").trim());
/* card sizes: the standard 10 × 6.6 cm card (8 on an A4), or small, 8.6 × 5.6 cm (10 on an A4) */
const CAM_SIZES = { std: { s: 1, t: "Standard", d: "8.6 × 5.7 cm" }, sm: { s: .86, t: "Small", d: "7.4 × 4.9 cm" } };
const CC_W = 86;  // the card's width in --u (mm on the standard card)
const camPrintOpts = () => { const o = app.settings.camPrint || (app.settings.camPrint = {}); if (!CAM_SIZES[o.size]) o.size = "std"; if (o.ink !== "bw") o.ink = "color"; if (o.what !== "table") o.what = "cards"; return o; };
function viewCamPrint() {
  const p = cur(), o = camPrintOpts(), list = camPrintable(p), S = CAM_SIZES[o.size];
  const hmax = Math.max(57, ...list.map(c => camNotes(c).length > 1 ? 65 : 57)) * S.s, per = 2 * Math.max(1, Math.floor(297 / (hmax + 3)));
  // the head as on Multicam management: back and the page's name, one row
  const pages = Math.ceil(list.length / per) || 0, head = pageHead(o.what === "table" && !app.camLayoutEdit ? "Camera table" : app.camLayoutEdit ? "Card layout" : "Camera cards");
  if (app.camLayoutEdit && list.length) {  // arranging: one card, its fields to drag, the hidden ones to bring back
    const L = camLayout(), c = list.includes(camSel(p)) ? camSel(p) : list[0];
    return `${head}<section class="pad cam-out cl-edit">
      <p class="hint cl-hint">Press a field and drag it to its place. × hides it. Every card follows this layout.</p>
      <div class="cp-prev">${camCardHtml(p, c, o.ink === "bw", true)}</div>
      ${L.hidden.length ? `<div class="cl-hidden"><span class="cr-l">Hidden</span>${L.hidden.map(k => `<button type="button" class="cl-chip" data-act="cl-show" data-fk="${k}">+ ${CC_NAMES[k]}</button>`).join("")}</div>` : ""}
      <div class="co-acts"><button class="btn" type="button" data-act="cl-reset">Reset</button><button class="btn primary" type="button" data-act="cl-edit">Done</button></div>
    </section>`;
  }
  const seg = (k, v, t, sub, ic) => `<button type="button" data-act="cp-opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}"><b>${ic || ""}${t}</b>${sub ? `<span>${sub}</span>` : ""}</button>`;
  const what = `<div class="seg cp-seg cp-what">${seg("what", "cards", "Cards", "One per camera", tile("idcard", "lt"))}${seg("what", "table", "Table", "All on one page", tile("grid", "lt"))}</div>`;
  setTimeout(() => camPdfPrep(p), 400);  // made ahead, so Save and Share are ready at a tap
  if (o.what === "table") return `${head}
    <section class="pad cam-out">${what}
      ${list.length ? `<button type="button" class="ct-prev${app.ctZoom ? " zoom" : ""}" data-act="ct-zoom" aria-label="${app.ctZoom ? "Fit the table to the screen" : "Zoom in on the table"}">${camTableHtml(p, o.ink === "bw")}</button><p class="hint ct-tip">${app.ctZoom ? "Swipe to see it all. Tap to fit it back." : "Tap the table to zoom in."}</p>` : `<p class="hint">No cameras chosen yet.</p>`}
      <div class="cp-opts"><span class="cr-l">Colors</span><div class="seg cp-seg">${seg("ink", "color", "Color")}${seg("ink", "bw", "Black & white")}</div></div>
      <p class="hint cp-note">One A4 page, landscape. Two cameras on the same focus channel, or with the same video serial, are marked in red.</p>
      <div class="co-acts"><button class="btn primary" type="button" data-act="cam-save" ${list.length ? "" : "disabled"}>Save PDF</button><button class="btn" type="button" data-act="cam-share" ${list.length ? "" : "disabled"}>Share</button></div>
    </section>`;
  return `${head}
    <section class="pad cam-out${o.size === "sm" ? " sm" : ""}">${what}
      ${list.length ? `<div class="cl-bar"><button class="btn sm cl-btn" type="button" data-act="cl-edit">${LAYOUT_ICON}<span>Edit layout</span></button></div><div class="co-cards">${list.map(c => `<div class="cp-prev">${camCardHtml(p, c, o.ink === "bw")}</div>`).join("")}</div>` : `<p class="hint">No cameras chosen yet.</p>`}
      <div class="cp-opts"><span class="cr-l">Size</span><div class="seg cp-seg">${seg("size", "std", CAM_SIZES.std.t, CAM_SIZES.std.d)}${seg("size", "sm", CAM_SIZES.sm.t, CAM_SIZES.sm.d)}</div>
        <span class="cr-l">Colors</span><div class="seg cp-seg">${seg("ink", "color", "Color")}${seg("ink", "bw", "Black & white")}</div></div>
      <p class="hint cp-note"><span class="num">${list.length}</span> card${list.length === 1 ? "" : "s"} on <span class="num">${pages}</span> A4 page${pages === 1 ? "" : "s"}, with lines to cut along. Print at actual size (100%).</p>
      <div class="co-acts"><button class="btn primary" type="button" data-act="cam-save" ${list.length ? "" : "disabled"}>Save PDF</button><button class="btn" type="button" data-act="cam-share" ${list.length ? "" : "disabled"}>Share</button></div>
    </section>`;
}
function camTableHtml(p, bw) {
  const list = camPrintable(p), vs = list.map(c => camVals(p, c)), nm = camProdName(p), when = camProdWhen(p);
  const dirs = x => x ? `<span dir="auto">${esc(x)}</span>` : "", sub = x => x ? `<span class="ct-s">${x}</span>` : "", na = `<span class="ct-na">—</span>`;
  const rows = [
    ["Camera operator", c => dirs(c.op)], ["Focus puller", c => dirs(c.fp)],
    ["Codec", (c, v) => esc(v.codec)], ["Sensor coverage", (c, v) => esc(v.sensor) + (v.sensorMm ? sub(esc(v.sensorMm)) : "")],
    ["File resolution", (c, v) => v.px ? `${v.fileA ? esc(v.fileA) + " " : ""}<span class="ct-mono">${v.px}</span>` : esc(v.file)],
    ["Frame rate", (c, v) => v.fps ? `${fpsLabel(v.fps)} fps` : ""],
    ["Media", (c, v) => esc(v.media) + sub(v.per ? `${esc(v.per)} a card` : "")],
    ["Wireless video", c => { const x = camClash(list, c, "vid"); return [dirs(c.vid) + sub([esc(camSnText(c)), x ? `same as ${x}!` : ""].filter(Boolean).join(" · ")), x]; }],
    ["Focus", c => { const x = camClash(list, c, "foc"); return [dirs(c.foc) + sub(esc(c.ch || "") + (x ? ` · same as ${x}!` : "")), x]; }]];
  if (list.some(c => camNotes(c).length)) rows.push(["Notes", c => camNotes(c).map(x => `<div><b>${esc(x.t || "Note")}</b> ${dirs(x.v)}</div>`).join("")]);
  if (camTwo(p)) rows.unshift(["Unit", c => c.u2 ? "2nd Unit" : "Main Unit"]);
  const made = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `<div class="ctable${bw ? " bw" : ""}">
    <div class="ct-head"><div><div class="ct-title">Camera setup</div>${nm || when ? `<div class="ct-prod">${nm ? `<span dir="auto">${esc(nm)}</span>` : ""}${nm && when ? " · " : ""}${esc(when)}</div>` : ""}</div><div class="ct-n">${list.length} camera${list.length === 1 ? "" : "s"}</div></div>
    <table class="ct"><thead><tr><th class="ct-lc"></th>${list.map((c, i) => `<th style="--c:${bw ? "#18171d" : c.col}"><span class="ct-ring">${esc(c.L)}</span><span class="ct-cam"><span class="ct-mk">${esc(vs[i].mk)}</span><span class="ct-md">${esc(vs[i].md || "—")}</span></span></th>`).join("")}</tr></thead>
    <tbody>${rows.map(([label, f]) => `<tr><th class="ct-lc">${label}</th>${list.map((c, i) => { const r = f(c, vs[i]), [h, x] = Array.isArray(r) ? r : [r, ""]; return `<td${x ? ` class="ct-clash"` : ""}>${h || na}</td>`; }).join("")}</tr>`).join("")}</tbody></table>
    <div class="ct-foot">AC Cam List · ${esc(made)}</div></div>`;
}
const LAYOUT_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M14 17h6M17 14v6"/></svg>`;
const camPdfKey = p => { const o = camPrintOpts(); return JSON.stringify(o.what === "table" ? ["table", o.ink, camTableHtml(p, o.ink === "bw")] : [o.size, o.ink, camPrintable(p).map(c => camCardHtml(p, c, o.ink === "bw"))]); };
let camPdfMade = null;  // { key, blob }
async function camPdfPrep(p) { if (app.view !== "camprint") return; const key = camPdfKey(p); if (camPdfMade && camPdfMade.key === key) return; try { const blob = await camPdf(p); if (camPdfKey(p) === key) camPdfMade = { key, blob }; } catch (e) {} }
async function camPdf(p) {
  await pdfLibs();
  const o = camPrintOpts(), S = CAM_SIZES[o.size], bw = o.ink === "bw", list = camPrintable(p);
  if (o.what === "table") {  // the table: one A4 page, landscape, 10 mm margins; a tall table is made smaller to fit
    const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-12000px;top:0;background:#fff"; host.innerHTML = camTableHtml(p, bw); document.body.appendChild(host);
    try {
      try { await document.fonts.ready; } catch (e) {}
      const node = host.firstElementChild, cv = await window.html2canvas(node, { scale: 2.5, backgroundColor: "#ffffff" });
      const pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
      let w = 277, h = w * node.offsetHeight / node.offsetWidth; if (h > 190) { w = w * 190 / h; h = 190; }
      pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", (297 - w) / 2, 10, w, h);
      return pdf.output("blob");
    } finally { host.remove(); }
  }
  const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-12000px;top:0;background:#fff";
  host.innerHTML = list.map(c => camCardHtml(p, c, bw)).join(""); document.body.appendChild(host);
  try {
    try { await document.fonts.ready; } catch (e) {}
    const pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    // an A4 in 2 columns of 105 mm and as many rows as the tallest card allows; each card in the middle of its cell, at its own height
    const nodes = [...host.querySelectorAll(".ccard")], MM = nodes.length ? nodes[0].offsetWidth / CC_W : 3.78;
    const hs = nodes.map(n => n.offsetHeight / MM * S.s), rows = Math.max(1, Math.floor(297 / (Math.max(...hs, 1) + 3))), per = rows * 2;
    const W = 105, H = 297 / rows, cw = CC_W * S.s;
    const cuts = () => { pdf.setDrawColor(190); pdf.setLineWidth(0.2); pdf.setLineDashPattern([1.5, 1.5], 0); pdf.line(W, 0, W, 297); for (let r = 1; r < rows; r++) pdf.line(0, H * r, 210, H * r); pdf.setLineDashPattern([], 0); };
    for (let i = 0; i < nodes.length; i++) {
      if (i % per === 0) { if (i) pdf.addPage(); cuts(); }
      const cv = await window.html2canvas(nodes[i], { scale: 3, backgroundColor: "#ffffff" });
      const j = i % per, ch = hs[i], x = (j % 2) * W + (W - cw) / 2, y = Math.floor(j / 2) * H + (H - ch) / 2;
      pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", x, y, cw, ch);
    }
    return pdf.output("blob");
  } finally { host.remove(); }
}
/* Save PDF or Share: the PDF made ahead when it's ready, else made now */
async function camPdfGo(b, share) {
  const p = cur(), key = camPdfKey(p), was = b.textContent;
  let blob = camPdfMade && camPdfMade.key === key ? camPdfMade.blob : null;
  if (!blob) { b.disabled = true; b.textContent = "Making the PDF…"; try { blob = await camPdf(p); camPdfMade = { key, blob }; } catch (err) { console.warn(err); toast("The PDF couldn't be made. Check the connection and try again."); b.disabled = false; b.textContent = was; return; } b.disabled = false; b.textContent = was; }
  const what = camPrintOpts().what === "table" ? "Camera table" : "Camera cards";
  const nm = camProdName(p).replace(/[\\/:*?"<>|]+/g, " ").trim(), name = (nm ? `${nm} - ${what}` : what) + ".pdf";
  if (share) {
    const file = typeof File === "function" ? new File([blob], name, { type: "application/pdf" }) : null;
    let can = false; try { can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
    if (can) { try { await navigator.share({ files: [file], title: name }); buzz("done"); return; } catch (err) { if (err && err.name === "AbortError") return; } }
    toast("Sharing isn't available here, so the PDF is saved instead.");
  }
  if (await saveFile(name, blob)) { buzz("done"); toast("PDF saved. Print it at actual size."); }
}
/* My list | Any camera: drawn above the moving page, so a swipe between the two moves only the pill */
function mcSegHtml(id) {
  const on = (app.mcMode || "list") === "free" ? 1 : 0;
  return `<section class="pad mc-segwrap" data-keep="seg"${id ? ` id="mcseg"` : ""}><div class="mc-mode" role="tablist" style="--mcp:${on}"><span class="mc-pill" aria-hidden="true"></span>${[["list", "My list"], ["free", "Any camera"]].map(([v, t]) => `<button type="button" role="tab" data-act="mc-mode" data-v="${v}" aria-selected="${(app.mcMode || "list") === v}">${t}</button>`).join("")}</div></section>`;
}
function viewMedia(p, h, solo) {
  const freeMode = solo === undefined ? app.mcMode === "free" : !!solo;
  if (mcOpen && (freeMode ? !isFree(mcOpen.id) : (() => { const R = mcRoute(p, mcOpen.id); return !R.p.items[R.id]; })())) mcOpen = null;
  const m = mainOf(p), u2 = unit2Of(p), camsOf = (q, pre) => Object.entries(q.items).filter(([id]) => hasRec(ITEM.get(id))).map(([id]) => pre + id);
  const cams = u2 ? [...camsOf(m, "m~"), ...camsOf(u2, "u2~")] : camsOf(p, "");
  const body = freeMode ? mcFreeList(p).map((f, i) => mediaCamHtml(p, "free" + i)).join("") + `<button type="button" class="mc-add" data-act="mc-add"><span aria-hidden="true">+</span> Add camera to compare</button>`
    : cams.length ? cams.map(id => mediaCamHtml(p, id)).join("") : `<div class="empty-state"><h3>No cameras on this list yet</h3><button class="btn primary" type="button" data-act="${app.view === "mcalc" ? `open" data-id="${esc(p.id)}` : "tab\" data-tab=\"add"}">Add Gear</button></div>`;
  return `<section class="pad media-tab">${body}</section>`;
}
/* a change in the Media tab: kept on the camera's line, and that camera's card redrawn in place */
function recApply(p, id, fn) {
  const home = p; ({ p, id } = mcRoute(p, id));
  if (isFree(id)) { const F = mcFreeOf(p, id), e = ITEM.get(F.id); if (e) { recEnsure(F, e, p); fn(F, e); } touchSettings(); mediaRedraw(p); return; }
  const l = p.items[id], e = ITEM.get(id); if (!l || !e) return;
  recEnsure(l, e, p); fn(l, e);
  if (l.rec && l.rec.codec) { const k = recKey(e.it.name); if (k) { (app.settings.recLast || (app.settings.recLast = {}))[k] = { codec: l.rec.codec, mode: l.rec.mode, fps: l.rec.fps }; app.settings.recFps = l.rec.fps; touchSettings(); } }
  touch(p); mediaRedraw(home);
}
function mediaRedraw(p) {
  if (app.tab !== "media" && app.view !== "mcalc") return;
  document.querySelectorAll(".media-cam").forEach(el => { const id = el.id.slice(3); const html = mediaCamHtml(p, id); if (html) el.outerHTML = html; });
  refreshRows(p, []);
}
const SEC_CAT = { camera: "camera", lens: "lenses", filters: "filters", accessories: "camera_accessories" };
const secTape = s => SEC_CAT[s.id] && (app.settings.catColors || {})[SEC_CAT[s.id]] ? catTape({ id: SEC_CAT[s.id] }) : `var(--sec-${s.custom ? "custom" : s.id}, var(--pal-slate))`;
function viewList(p, h) {
  const ou = otherUnit(p);   // the production's other unit: its gear one tap away when this list is empty
  const t = totals(p), by = linesBySection(p), issues = coverageIssues(p), clashes = clashIssues(p);
  const secs = allSections(), closed = s => app.open.has("secx/" + s.id);
  const anyOpen = secs.some(s => by[s.id].length && !closed(s));
  const sections = secs.map(s => {
    const rows = by[s.id], shut = closed(s);
    const pcs = rows.reduce((a, [, l]) => a + lineQty(l), 0);
    const colHead = s.column !== (secs[secs.indexOf(s) - 1] || {}).column ? `<p class="sec-col" aria-hidden="true">${s.column === "R" ? "Right" : "Left"} column of the page</p>` : "";
    return `${colHead}<div class="section${shut ? " closed" : ""}" data-sec="${s.id}" style="--tape: ${secTape(s)}"><h3 data-act="sec-toggle" data-k="${s.id}"><span><button class="handle sec-grip" type="button" data-drag="sec" data-act="sec-grip" data-id="${s.id}" data-label="${esc(secName(s.id))}" aria-label="Move ${esc(secName(s.id))}: drag, or use the arrow keys. The page follows this order">${GRIP}</button>${tapeIcon(s.custom ? "custom" : s.id, secName(s.id))}${esc(secName(s.id))}${s.custom ? `<button class="iconbtn pen" type="button" data-act="rename-sec" data-k="${s.id}" aria-label="Rename ${esc(secName(s.id))}">✎</button>` : ""}</span><span class="sumr"><span class="cnt">${rows.length ? `${rows.length} · ${pcs} pcs` : ""}</span><button class="iconbtn sec-tog" type="button" data-act="sec-toggle" data-k="${s.id}" aria-expanded="${!shut}" aria-label="${shut ? "Open" : "Close"} ${esc(secName(s.id))}">${CHEV}</button></span></h3>
      <div class="sec-body">${rows.length ? `<ul class="lines">${rows.map(([id, l]) => lineHtml(p, id, l)).join("")}</ul>` : `<p class="section-empty">${["grip", "aks"].includes(s.id) ? "Add items by name below." : s.custom ? "Drag lines here, or add items by name below." : "Nothing here yet."}</p>`}
      <form class="custom-add" data-custom="${s.id}" autocomplete="off"><input data-sug="item" name="name" placeholder="Add to ${esc(secName(s.id))}" aria-label="New item for ${esc(secName(s.id))}"><button type="submit">+ Add</button></form></div>
    </div>`;
  }).join("");
  return `<section class="pad">
    <div class="list-tools lt-one" data-keep="tools">
      <label class="search lsearch" for="lq"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
        <input data-sug="search" id="lq" type="search" placeholder="${t.lines ? `Search ${t.lines} item${t.lines === 1 ? "" : "s"}` : "Search the list"}" autocomplete="off" value="${esc(app.lq || "")}" aria-label="Search the Camera List (${t.lines} items, ${t.pcs} pcs)"></label>
      ${t.lines ? allBtn("sec-all", anyOpen) : ""}<button class="btn icon-btn lt-ico" type="button" data-act="cpf-open" aria-label="Copy from another list" title="Copy from another list">${COPY_ICON}</button>${t.lines ? `<button class="btn icon-btn lt-ico" type="button" data-act="list-save" aria-label="Save as a list in Favorites" title="Save as a list">${LIST_ICON}</button><button class="btn icon-btn lt-ico clear-list" type="button" data-act="reset-gear" id="resetBtn" aria-label="Clear list" title="Clear list"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"></path></svg></button>` : ""}</div>
    ${!t.lines && ou && Object.keys(ou.items || {}).length ? `<button class="btn ghost sm u2-pull" type="button" data-act="cpf-open" data-from="${esc(ou.id)}">${COPY_ICON}<span>Copy from ${ou.mainOf ? "2nd Unit" : "Main Unit"}</span></button>` : ""}
    <div id="copyFallback"></div>
    ${covBoxHtml(p, issues)}
    ${clashes.map(i => `<div class="warnbox" role="alert"><b>Doesn't work together</b><p>${clashPair(i)}${i.r.why ? ` · ${esc(i.r.why)}` : ""}</p>${clashActs(i, false)}</div>`).join("")}
    ${t.lines ? "" : `<div class="empty-state"><h3>The list is empty</h3><p>Open Add Gear to pick items from ${esc(h.name)}'s catalog, or type items into any section below.</p><button class="btn primary" type="button" data-act="tab" data-tab="add">Add Gear</button></div>`}
    <p class="empty" id="lqNone" hidden>Nothing on the list matches. Try another word.</p>
    <div id="listSecs">${sections}</div>
    <div class="section"><button class="add-head big" type="button" data-act="new-section">+ New section</button></div>
  </section>`;
}
/* the Camera List after a + or −: only the lines that changed are drawn again, with their section's count and the totals,
   so the page stays still under the finger. When a line comes or goes, or a warning changes, the whole page is drawn again. */
const listSig = p => Object.keys(p.items).sort().join("|") + "#" + coverageIssues(p).map(issueText).join("|") + "#" + clashIssues(p).map(clashPair).join("|");
const lineSnap = p => Object.fromEntries(Object.entries(p.items).map(([k, l]) => [k, JSON.stringify(l)]));
function listQty(p, fn) {
  const sig = listSig(p), was = lineSnap(p);
  fn();
  const wrap = typeof document !== "undefined" && document.getElementById("listSecs");
  if (!wrap || app.view !== "production" || app.tab !== "list" || document.getElementById("modal") || listSig(p) !== sig) { rerenderKeepScroll(); return; }
  const now = lineSnap(p), secs = new Set();
  for (const id of Object.keys(now)) {
    if (now[id] === was[id]) continue;
    const li = wrap.querySelector(`li.line[data-line="${CSS.escape(id)}"]`);
    if (!li) { rerenderKeepScroll(); return; }
    const tmp = document.createElement("ul"); tmp.innerHTML = lineHtml(p, id, p.items[id]);
    const nl = tmp.firstElementChild; nl.className = li.className; nl.hidden = li.hidden;
    li.replaceWith(nl);
    const sec = nl.closest(".section[data-sec]"); if (sec) secs.add(sec);
  }
  if (secs.size) { const by = linesBySection(p); for (const sec of secs) { const rows = by[sec.dataset.sec] || [], c = sec.querySelector("h3 .cnt"); if (c) c.textContent = rows.length ? `${rows.length} · ${rows.reduce((a, [, l]) => a + lineQty(l), 0)} pcs` : ""; } }
  refreshRows(p, []); txSync();
}
/* the Cam list search: hide lines that don't match, and sections left empty */
function applyListFilter() {
  const q = norm((app.lq || "").trim()), wrap = document.getElementById("listSecs");
  if (!wrap) return;
  let shown = 0;
  wrap.querySelectorAll(".section[data-sec]").forEach(sec => {
    let n = 0;
    sec.querySelectorAll("li.line").forEach(li => { const hit = !q || qHit(li.dataset.s || "", q, true); li.hidden = !hit; if (hit) n++; });
    sec.classList.toggle("searching", !!q);
    sec.hidden = !!q && !n; shown += n;
  });
  const none = document.getElementById("lqNone"); if (none) none.hidden = !q || shown > 0;
  stripe(wrap);
}
/* a typed-in item (a favorite "Not in the catalog", or a line on the Camera List) joins the rental house's catalog:
   if the catalog already has it, it's linked at once; otherwise the new-item dialog opens with its name and a best guess of where it goes */
function toCatalog(p, o) {
  const h = houseById(p.houseId); if (!h || !o.name) return;
  const g = catalogGuess(h, o.name, o.section) || {};
  if (g.match) { fromCustomDone(p, o, g.match, false); return; }
  catEditDialog(h, null, g.sub ? g.sub.key + (g.group ? "/" + g.group : "") : null, { name: o.name, brand: g.brand, fromName: o.name, fromSec: o.section, fromFav: o.favKey, fromLine: o.lineId });
}
/* the star and this production's lines move from the typed-in item to the catalog item; nothing is left twice */
function fromCustomDone(p, o, id, made) {
  const e = ITEM.get(id); if (!e) return;
  const fav = app.settings.favorites, fk = o.favKey || favKeyCustom(o.name, o.section);
  if (fav[fk]) { delete fav[fk]; fav[id] = { name: e.it.name, section: e.it.section }; touchSettings(); }
  const n = flat(o.name);
  for (const q of [mainOf(p) || p, unit2Of(mainOf(p) || p)].filter(Boolean)) {
    for (const [lid, l] of Object.entries(q.items)) {
      if (!l.custom || (lid !== o.lineId && flat(l.name) !== n)) continue;
      const had = q.items[id] ? lineQty(q.items[id]) : 0;
      setQty(q, id, had + lineQty(l));
      const nl = q.items[id]; if (nl) { if (!nl.note && l.note) nl.note = l.note; if ((l.children || []).length && !(nl.children || []).length) nl.children = l.children; }
      delete q.items[lid]; touch(q);
    }
  }
  rerenderKeepScroll();
  toast(made ? `In ${e.h.name}'s catalog now › ${e.c.name}${e.s.direct ? "" : " › " + e.s.name}` : `${e.h.name}'s catalog already has ${e.it.name}: linked to it`);
}
function addCustomLine(p, name, sec) {
  const id = uid("custom-");
  p.items[id] = { qty: 1, note: "", name: String(name).slice(0, 120), brand: "", section: sec, cat: "", sub: "", custom: true, added: Date.now(), children: [] };
  touch(p);
  return id;
}
/* an item typed into the Cam list: is it already in the house's catalog, and if not, where would it go?
   Each subcategory holding items of that list section is scored by the words its items share with the name (rare words count more). */
const GUESS_STOP = new Set(["the", "and", "for", "with", "set", "kit", "mm", "inch", "pro", "mini", "new", "black", "of", "to", "x"]);
const words = s => norm(s).replace(/[^a-z0-9.]+/g, " ").split(" ").filter(w => w.length >= 2 && !GUESS_STOP.has(w));
function catalogGuess(h, name, sec) {
  const n = flat(name), all = [...ITEM.values()].filter(e => e.h === h);
  const exact = all.find(e => flat(e.it.name) === n);
  if (exact) return { match: exact.it.id };
  if (n.length >= 5) { const inc = all.filter(e => flat(e.it.name).includes(n)); if (inc.length === 1) return { match: inc[0].it.id }; }
  const pool = all.filter(e => e.it.section === sec);
  if (!pool.length) return { none: true };
  const df = new Map();
  for (const e of all) for (const w of new Set(words(e.it.name))) df.set(w, (df.get(w) || 0) + 1);
  const ws = [...new Set(words(name))];
  const brands = new Map(all.map(e => [norm(e.it.brand), e.it.brand]));
  const brand = ws.map(w => brands.get(w)).find(b => b && b !== "Generic") || "";
  const hits = new Map(), best = new Map();
  for (const e of pool) {
    const iw = new Set(words(e.it.name + " " + e.s.name)); let sc = 0;
    for (const w of ws) if (iw.has(w) && norm(e.it.brand) !== w) sc += 1 / Math.log2(1.5 + (df.get(w) || 1));
    if (!sc) continue;
    hits.set(e.s, (hits.get(e.s) || 0) + 1);
    if (!best.has(e.s) || sc > best.get(e.s).sc) best.set(e.s, { sc, e });
  }
  const subs = [...new Set(pool.map(e => e.s))];
  // the closest single item counts most; a few more alike in the same subcategory tip the balance
  const ranked = [...best.entries()].map(([s, b]) => [s, b.sc + 0.1 * Math.min(5, hits.get(s))]).sort((a, b) => b[1] - a[1]);
  let sub = ranked.length ? ranked[0][0] : null, sure = false;
  if (subs.length === 1) { sub = subs[0]; sure = true; }
  else if (ranked.length) sure = best.get(sub).sc >= 0.9 && (ranked.length === 1 || ranked[0][1] >= ranked[1][1] * 1.4);
  if (!sub) sub = subs.sort((a, b) => pool.filter(e => e.s === b).length - pool.filter(e => e.s === a).length)[0];
  const like = best.has(sub) ? best.get(sub).e : null;
  const group = sub.groupBy && like ? grpOf(like.it, like.s) : undefined;
  return { sub, sure, brand, group };
}

/* ---------- exports ---------- */
/* the document's top block, as in the user's own Word list: production line (large), crew line, then dates.
   Each line is label/value pairs (labels bold) or plain text. The rental house is not printed. */
function headerParts(p) {
  const days = shootDays(p), L = [];
  const seg = (lbl, v) => v ? [{ lbl, v }] : [];
  const a = [...seg("Production", p.name), ...seg("Production company", p.company)];
  if (a.length) L.push({ big: true, segs: a });
  const b = [...seg("DP", p.dp), ...seg("1st AC", p.ac && p.ac + (p.acPhone ? " " + p.acPhone : ""))];
  if (b.length) L.push({ segs: b });
  if (p.prep) L.push({ plain: `- Prep: ${fmtDoc(p.prep)}` });
  if (p.shootStart) {
    const range = shootWhenText(p.shootStart, p.shootEnd, p.shootDays && !Object.keys(p.days || {}).length ? null : p.days || {}, fmtDoc).replace(" – ", "–");
    L.push({ plain: `- Shoot: ${range}${days ? ` // ${days} shoot day${days === 1 ? "" : "s"} total` : ""}` });
  }
  if (unitLine(p)) L.push({ plain: unitLine(p) });
  return L;
}
const headerLines = p => headerParts(p).map(l => l.plain || l.segs.map(s => `${s.lbl}: ${s.v}`).join(" // "));
/* colors from the user's Word list: peach header block, green labels for camera/lens/support, blue for the rest */
const DOC_HEAD_FILL = "FBE4D5";
const secFill = id => ["camera", "lens", "support"].includes(id) ? "C5E0B3" : "DEEAF6";
/* one exported row per line; a wireless video line counts sets, with its transmitters and receivers as sub-items under it */
const skuOn = () => app.settings.exportSku !== false;
/* a set's SKUs in little room: what they share once, then each one's own end ("FIL-N53, FIL-N56, FIL-N59" -> "FIL-N5 3/6/9"),
   so the SKU column is no taller than the set's two lines */
function skuPack(list) {
  if (list.length < 2) return list.join("");
  let pre = list[0]; for (const k of list) while (pre && !k.startsWith(pre)) pre = pre.slice(0, -1);
  while (pre && list.some(k => k.length === pre.length)) pre = pre.slice(0, -1);
  return pre.length >= 3 ? `${pre}\u00a0${list.map(k => k.slice(pre.length)).join("/")}` : list.join(", ");
}
function exportRows(id, l) {
  const e = ITEM.get(id);
  const extra = [];
  if (l.note) extra.push(l.note);
  if (e && e.it.lens && e.it.lens.set && e.it.lens.focals) extra.push(e.it.lens.focals);
  if ((l.nd || []).length) extra.unshift(l.nd.join(", "));
  const kids = (l.children || []).map(c => `${c.qty ? c.qty + "x " : ""}${c.name}`);
  const ndSku = e && e.it.ndset && (l.nd || []).length ? skuPack(e.it.ndset.filter(x => l.nd.includes(x.d) && x.sku).map(x => x.sku)) : "";
  const base = { extra, kids, sku: l.sku || ndSku || (e && e.it.sku) || "", l };
  // whole sets: just the sets. A set broken up: how many of each, on one line ("2x TX · 3x RX")
  if (l.tx !== undefined) return [{ ...base, kids: [wlBal(l) ? "" : [l.tx ? `${l.tx}x TX` : "", l.rx ? `${l.rx}x RX` : ""].filter(Boolean).join(" · "), ...kids].filter(Boolean), qty: wlBal(l) ? lineQty(l) : "", name: l.name }];   // a broken set has no count of sets: its TX and RX say it
  return [{ ...base, qty: l.qty, name: l.name }];
}
function listText(p, o = {}) {
  const by = linesBySection(p);
  const out = [docTitle(p).toUpperCase() + (o.noVer ? "" : ` · VERSION ${docVer(p)} · ${verStamp()}`), ...headerLines(p), ""];
  for (const s of allSections()) {
    if (!by[s.id].length) continue;
    out.push(secName(s.id).toUpperCase());
    for (const [id, l] of by[s.id]) for (const r of exportRows(id, l)) {
      out.push(`${r.qty === "" ? "" : r.qty + "x "}${r.name}${skuOn() && r.sku ? ` [${r.sku}]` : ""}${r.extra.length ? ` (${r.extra.join("; ")})` : ""}`);
      for (const k of r.kids) out.push(`   - ${k}`);
    }
    out.push("");
  }
  if (p.notes) out.push("NOTES", p.notes, "");
  return out.join("\n").trim() + "\n";
}
function csvText(p) {
  const q = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const by = linesBySection(p), rows = [["Section", "Qty", "Item", "Note", "Sub-items", "SKU", "Brand", "Catalog category", "Catalog subcategory"]];
  for (const s of allSections()) for (const [id, l] of by[s.id]) for (const r of exportRows(id, l))
    rows.push([secName(s.id), r.qty, r.name, r.extra.join("; "), r.kids.join("; "), r.sku, l.brand || "", l.cat || "", l.sub || ""]);
  return "﻿" + rows.map(r => r.map(q).join(",")).join("\r\n") + "\r\n";
}
function fileBase(p) { const pr = docPair(p); if (pr && pr.length > 1) return fileBase0(pr[0]).replace(/ Main Unit(?= |$)/, " Main + 2nd Unit"); if (pr) return fileBase0({ ...p, camKey: "ALL" }); return fileBase0(p); }
function fileBase0(p) { return ("Camera list - " + (p.name || "production") + (unitLine(p) ? " " + unitLine(p) : "") + (p.shootStart ? " " + fmtDoc(p.shootStart).replace(/\./g, "-") : "") + " v" + docVer(p)).replace(/[\\/:*?"<>|]+/g, " ").trim(); }

/* ----- the clean layout (default), after the camlist look: the production's name with "Camera List" across from it on every page,
   a short block of details, then each section between two thin rules: "2 x" and the item in bold, its sub-items and notes under it,
   the SKU in its own column on the right ----- */
const layoutOf = () => app.settings.exportLayout === "table" ? "table" : "clean";
/* the list's version: one more each time a changed list is saved (Word, PDF or Send); saving the same list again keeps its number */
function docSigOf(p) {
  const o = otherUnit(p), t = JSON.stringify([listText(p, { noVer: true }), p.notesBold, p.notesSize, p.notesRich || 0, o && p.mainOf ? [o.dp, acText(o), o.prep, o.shootStart, o.shootEnd] : 0]);
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
  return String(h >>> 0);
}
const docVer = p => p.camKey && p.camKey !== camActive(p) ? (p.docVer || 1) : p.docSig && p.docSig === docSigOf(p) ? (p.docVer || 1) : (p.docVer || 0) + 1;
function commitVer(p) { statCount("exports"); const sig = docSigOf(p); if (p.docSig !== sig) { p.docVer = docVer(p); p.docSig = sig; touch(p); } }
/* the title at the top of the list ("Camera List", or the one set in Settings) */
const docTitle = p => String((p && p.docTitle) || app.settings.docTitle || "Camera List").slice(0, 60);
const CLEAN_FONT = "Futura, 'Century Gothic', 'Avenir Next', 'IBM Plex Sans', Arial, Helvetica, sans-serif";
/* a details value as its lines: Shoot's dates on one, its count of shoot days on the next (Ofir, 24.11: long runs of dates pushed a column off the page) */
const kvLines = r => { const m = r.k === "Shoot" && /^(.*) · (\d+ shoot days?)$/.exec(r.v); return m ? [m[1].replace(/ ?– ?/g, x => "\u2060" + x.replace(/ /g, "\u00a0") + "\u2060"), m[2]] : [r.v]; };   // a run of days never breaks at its dash
function shootRangeText(p) {
  if (!p.shootStart) return "";
  const days = shootDays(p), range = shootWhenText(p.shootStart, p.shootEnd, p.shootDays && !Object.keys(p.days || {}).length ? null : p.days || {}, fmtDoc);
  return range + (days ? ` · ${days} shoot day${days === 1 ? "" : "s"}` : "");
}
/* the details block, one centered line each. With a 2nd Unit, both units' camera crew, each role by unit:
   DP Main Unit, DP 2nd Unit, 1st AC Main Unit, 1st AC 2nd Unit; this list's unit reads in full, the other one quieter.
   Then the unit, then the notes. The rental house is not printed. */
const acText = p => p ? [p.ac, p.acPhone].filter(Boolean).join("  ") : "";
const KV_GAP = 22;   // the least room between a detail's title and its value
function infoRows(p) {
  const o = otherUnit(p);
  if (!o || !p.mainOf) return [{ k: "Production company", v: p.company }, { k: "DP", v: p.dp }, { k: "1st AC", v: acText(p) }, { k: "Prep", v: p.prep ? fmtDoc(p.prep) : "" }, { k: "Shoot", v: shootRangeText(p) }].filter(r => r.v);
  const sameDates = (o.prep || "") === (p.prep || "") && shootRangeText(o) === shootRangeText(p);
  return [{ k: "Production company", v: p.company }, ...(sameDates ? [{ k: "Prep", v: p.prep ? fmtDoc(p.prep) : "" }, { k: "Shoot", v: shootRangeText(p) }] : [])].filter(r => r.v);
}
/* with a 2nd Unit: each unit's crew in its own column, 2nd Unit on the left and Main Unit on the right. This list's unit reads in full, the other quieter.
   Each column also has its unit's dates when the two units' dates differ. */
function crewCols(p) {
  const o = otherUnit(p); if (!o || !p.mainOf) return null;  // only the 2nd Unit's list shows both crews
  const m = p.mainOf ? o : p, q = p.mainOf ? p : o;
  const sameDates = (o.prep || "") === (p.prep || "") && shootRangeText(o) === shootRangeText(p);
  const col = (x, name) => ({ name, dim: x !== p, rows: [{ k: "DP", v: x.dp }, { k: "1st AC", v: acText(x) }, ...(sameDates ? [] : [{ k: "Prep", v: x.prep ? fmtDoc(x.prep) : "" }, { k: "Shoot", v: shootRangeText(x) }])].filter(r => r.v) });
  return [col(q, "2nd Unit"), col(m, "Main Unit")];
}
const unitLine = p => [otherUnit(p) ? (p.mainOf ? "2nd Unit" : "Main Unit") : "", p.camKey === "ALL" ? "Cameras " + camKeys(p).join(" + ") : multicam(p) ? "Camera " + (p.camKey || camActive(p)) : ""].filter(Boolean).join(" · ");
const NOTE_PX = { s: 10.5, m: 12, l: 14.5 }, NOTE_SZ = { s: 19, m: 22, l: 28 };
const hasHebrew = t => /[\u0590-\u05FF]/.test(String(t || ""));
/* when the file is saved: "5.11.26 · 23:40" */
function verStamp(d = new Date()) { const two = n => String(n).padStart(2, "0"); return `${d.getDate()}.${d.getMonth() + 1}.${String(d.getFullYear()).slice(2)} · ${two(d.getHours())}:${two(d.getMinutes())}`; }
/* in the title of every page: "Generated by" and the app's logo (its camera, its name, the color bars under the name) on the left,
   the user's own logo (one for all lists) on the right */
const APP_CAM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="88 66 344 280"><g transform="translate(0 -19)"><defs><linearGradient id="rb" gradientUnits="userSpaceOnUse" x1="96" x2="432" y1="0" y2="0"><stop offset="0.00000" stop-color="#e5484d"/><stop offset="0.16667" stop-color="#e5484d"/><stop offset="0.16667" stop-color="#f5a524"/><stop offset="0.33333" stop-color="#f5a524"/><stop offset="0.33333" stop-color="#22b45e"/><stop offset="0.50000" stop-color="#22b45e"/><stop offset="0.50000" stop-color="#1e9be8"/><stop offset="0.66667" stop-color="#1e9be8"/><stop offset="0.66667" stop-color="#6d5df6"/><stop offset="0.83333" stop-color="#6d5df6"/><stop offset="0.83333" stop-color="#d946ef"/><stop offset="1.00000" stop-color="#d946ef"/></linearGradient></defs><g transform="translate(-8 0)"><g stroke="url(#rb)" stroke-width="20" fill="url(#rb)"><circle cx="184" cy="150" r="55"/><circle cx="292" cy="150" r="55"/><rect x="106" y="214" width="248" height="138" rx="22"/><path d="M330 258 h24 l68 -38 v126 l-68 -38 h-24z" stroke-linejoin="round"/></g><g fill="#f3ecdf"><circle cx="184" cy="150" r="55"/><circle cx="292" cy="150" r="55"/><rect x="106" y="214" width="248" height="138" rx="22"/><path d="M330 258 h24 l68 -38 v126 l-68 -38 h-24z" stroke-linejoin="round"/></g><circle cx="184.0" cy="124.2" r="13.2" fill="#1b1b22"/><circle cx="206.4" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="161.6" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="184" cy="150" r="7" fill="#1b1b22"/><circle cx="292.0" cy="124.2" r="13.2" fill="#1b1b22"/><circle cx="314.4" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="269.6" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="292" cy="150" r="7" fill="#1b1b22"/><path d="M136 240 l9 9 l17 -19" fill="none" stroke="#1b1b22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="178" y="238" width="136" height="12" rx="6" fill="#1b1b22"/><path d="M136 276 l9 9 l17 -19" fill="none" stroke="#1b1b22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="178" y="274" width="104" height="12" rx="6" fill="#1b1b22"/><path d="M136 312 l9 9 l17 -19" fill="none" stroke="#1b1b22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="178" y="310" width="120" height="12" rx="6" fill="#1b1b22"/></g></g></svg>`;
const CREDIT_H = 14;   // its height on the page (px of the 794-px page)
/* the credit prints in black and white: each of the logo's colors as its own grey */
const toGrey = hex => { const n = parseInt(hex.slice(1), 16), v = Math.round(.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)), g = v.toString(16).padStart(2, "0"); return "#" + g + g + g; };
const APP_CAM_BW = APP_CAM_SVG.replace(/#[0-9a-f]{6}/gi, toGrey);
const APP_CAM_URL = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(APP_CAM_BW);
const CREDIT_BARS = "linear-gradient(90deg," + ["#e5484d", "#f5a524", "#22b45e", "#1e9be8", "#6d5df6", "#d946ef"].map((c, i) => `${toGrey(c)} 0 ${((i + 1) * 100 / 6).toFixed(2)}%`).join(",") + ")";
const creditHtml = () => `<span style="display:inline-grid;justify-items:center;gap:4px;font-size:8.5px;line-height:1;color:#8a8a8a;white-space:nowrap">Generated by<span style="font:700 10px/1 Rubik,${CLEAN_FONT};color:#1b1b22;padding-bottom:2.5px;background:${CREDIT_BARS} left bottom/100% 1.3px no-repeat">AC Cam List</span><img src="${APP_CAM_URL}" alt="" style="height:${CREDIT_H}px;width:${Math.round(CREDIT_H * 344 / 280)}px;margin-top:1px"></span>`;
const docLogo = () => { const l = app.settings.docLogo; return l && typeof l.data === "string" && /^data:image\/(png|jpeg);base64,/.test(l.data) && l.w > 0 && l.h > 0 ? l : null; };
const LOGO_H = 40, LOGO_W = 150;   // the user's logo at most, in the title (px of the 794-px page)
const logoSize = l => { const k = Math.min(LOGO_H / l.h, LOGO_W / l.w); return { w: Math.round(l.w * k), h: Math.round(l.h * k) }; };
/* where the logo sits on every page, and how big: moved and sized freely in the preview (px of the 794×1123 page). At first, top right */
const logoOpacity = (l = docLogo()) => { const o = +(l && l.pos && l.pos.op); return o >= .05 && o <= 1 ? o : 1; };
const logoBehind = () => false;   // the logo always sits in front of the text (the Front/Behind choice was taken out)
const logoLocked = (l = docLogo()) => !!(l && l.pos && l.pos.lock);   // set in place: no frame, no corners, not moved by a touch
const LOCK_ICON = on => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="${on ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V7a4 4 0 0 1 7.5-1.9"}"/></svg>`;
/* the logo as a picture with its see-through-ness made in */
function logoFaded(l, op) {
  return new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.globalAlpha = op; x.drawImage(im, 0, 0); res({ im, url: op < 1 ? c.toDataURL("image/png") : l.data }); }; im.onerror = () => res(null); im.src = l.data; });
}
function logoBox(l = docLogo()) {
  if (!l) return null;
  const r = l.w / l.h, d = logoSize(l), pos = l.pos || { x: 794 - 56 - d.w, y: 76, h: d.h };
  const h = Math.min(Math.max(pos.h || d.h, 12), 400, 760 / r), w = h * r;
  return { x: Math.min(Math.max(pos.x, 0), 794 - w), y: Math.min(Math.max(pos.y, 0), 1123 - h), w, h };
}
/* a picked logo: made at most 600×240, keeping its see-through parts */
function readLogo(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = () => rej(new Error("read"));
    r.onload = () => { const im = new Image(); im.onerror = () => rej(new Error("image")); im.onload = () => {
      const k = Math.min(1, 600 / im.naturalWidth, 240 / im.naturalHeight), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(im, 0, 0, w, h);
      let data = c.toDataURL("image/png");
      if (data.length > 180000) { const c2 = document.createElement("canvas"); c2.width = w; c2.height = h; const x = c2.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(c, 0, 0); data = c2.toDataURL("image/jpeg", .88); }
      res({ data, w, h });
    }; im.src = r.result; };
    r.readAsDataURL(file);
  });
}
const PG_BOTTOM = 70;   // the clean pages' bottom margin: room for "Generated by" in the middle of it
let CREDIT = null;
function creditImage() {
  if (CREDIT) return CREDIT;
  return CREDIT = (async () => {
    try { await document.fonts.load("700 48px Rubik"); } catch (e) {}
    const cam = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = APP_CAM_URL; });
    const S = 4, H = CREDIT_H * S, c = document.createElement("canvas"), x = c.getContext("2d");
    const gen = "Generated by", fGen = `400 ${9 * S}px ${CLEAN_FONT}`, fName = `700 ${12 * S}px Rubik, ${CLEAN_FONT}`;
    x.font = fGen; const wg = x.measureText(gen).width; x.font = fName; const wn = x.measureText("AC Cam List").width;
    const camW = Math.round(H * 344 / 280);   // stacked, centered on each other (the block itself sits at the left): "Generated by", the name with its color bars, the camera
    const W = Math.ceil(Math.max(wg, wn, camW) + 2), yName = 11.5 * S + 9.5 * S, yBar = yName + 2.5 * S, yCam = yBar + 1.3 * S + 5 * S;
    c.width = W; c.height = Math.ceil(yCam + H);
    x.textBaseline = "alphabetic"; x.textAlign = "center";
    x.font = fGen; x.fillStyle = "#8a8a8a"; x.fillText(gen, W / 2, 8.5 * S);
    x.font = fName; x.fillStyle = "#1b1b22"; x.fillText("AC Cam List", W / 2, yName);
    const bars = ["#e5484d", "#f5a524", "#22b45e", "#1e9be8", "#6d5df6", "#d946ef"], bw = wn / 6, tx = (W - wn) / 2;   // the color bars under the name, as in the logo
    bars.forEach((b, i) => { x.fillStyle = toGrey(b); x.fillRect(tx + i * bw, yBar, bw + .5, 1.3 * S); });
    if (cam) x.drawImage(cam, (W - camW) / 2, yCam, camW, H);
    const data = c.toDataURL("image/png");
    const img = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = data; });
    return { data, img, w: c.width / S, h: c.height / S };
  })();
}
function cleanTitleHtml(p, page, stamp = verStamp()) {
  const unit = unitLine(p);
  return `<div style="font-family:${CLEAN_FONT};color:#111">
    <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:16px">
      <div style="text-align:left;font-size:10.5px;line-height:1.45;color:#8a8a8a;white-space:nowrap">${esc(stamp)}<br>Version ${docVer(p)}${page ? `<br>${esc(page)}` : ""}</div>
      <div style="font-size:18px;line-height:1.2;white-space:nowrap;text-align:center">${esc(docTitle(p))}</div>
      <div></div></div>
    <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;margin-top:6px">
      <div></div>
      <div style="text-align:center"><div style="font-size:25px;line-height:1.15;font-weight:700"><bdi>${esc(p.name || "Production")}</bdi></div>${unit ? `<div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-top:3px">${esc(unit)}</div>` : ""}</div>
      <div></div></div></div>`;
}
/* how the sections sit on the page: one under another, Media beside Camera and Lens, or two columns (the Camera List's left and
   right sections) */
const docCols = () => ["media", "two"].includes(app.settings.docCols) ? app.settings.docCols : "one";
function docArrange(parts, one, band, plan) {   // one(part): a section across the page; band(left parts, right parts): side by side
  const mode = docCols(), out = [];
  if (mode === "two") {
    const seq = [...parts.filter(x => x.col !== "R"), ...parts.filter(x => x.col === "R")];
    if (plan === "measure") return [band(seq, [])];
    // as a newspaper (Ofir, 23.11): each page fills its left column, then its right one, a section never cut; the last page's
    // sections shared out so both columns end about level. A plan from the page's measures; without one, the sections side by side
    if (plan && plan.length) { const by = new Map(parts.map(x => [x.id, x])), pick = ids => ids.map(i => by.get(i)).filter(Boolean); return plan.map(pg => band(pick(pg.L), pick(pg.R))); }
    const L = parts.filter(x => x.col !== "R"), R = parts.filter(x => x.col === "R"); return L.length && R.length ? [band(L, R)] : parts.map(one);
  }
  if (mode === "media") {
    const top = parts.filter(x => x.id === "camera" || x.id === "lens"), med = parts.filter(x => x.id === "media");
    if (top.length && med.length) {
      let placed = false;
      for (const x of parts) {
        if (top.includes(x) || med.includes(x)) { if (!placed) { out.push(band(top, med)); placed = true; } continue; }
        out.push(one(x));
      }
      return out;
    }
  }
  return parts.map(one);
}
function exportHtmlClean(p, o = {}) {
  const by = linesBySection(p), sku = skuOn();
  const parts = [];
  for (const s of allSections()) {
    const rows = by[s.id].flatMap(([id, l]) => exportRows(id, l));
    if (!rows.length) continue;
    parts.push({ id: s.id, col: s.column, html: `<div class="cl-sec" data-sec="${esc(s.id)}"><div class="cl-sh">${esc(secName(s.id))}</div>` + rows.map(r => `<div class="cl-r" data-break><span class="cl-q">${r.qty === "" ? "" : r.qty + " x"}</span><div class="cl-n"><b>${esc(r.name)}</b>${r.kids.map(t => `<div class="cl-k">${esc(t)}</div>`).join("")}${r.extra.map(t => `<div class="cl-x">${esc(t)}</div>`).join("")}</div>${sku ? `<span class="cl-s">${esc(r.sku).replace(/\//g, "/<wbr>")}</span>` : ""}</div>`).join("") + `</div>` });
  }
  const body = docArrange(parts, x => x.html, (L, R) => `<div class="cl-band"><div>${L.map(x => x.html).join("")}</div><div>${R.map(x => x.html).join("")}</div></div>`, o.measure ? "measure" : docCols() === "two" ? flowPlan(p) : null).join("");
  const info = infoRows(p), cols = crewCols(p);
  const line = r => `<div class="cl-i"><b>${esc(r.k)}:</b> <bdi>${esc(r.v)}</bdi></div>`;
  /* the details as a small table (Ofir, 24.11): the titles in a column at the left, the values held to the right, the table as narrow
     as its longest title and value with a fixed gap between them, in the middle */
  const kv = rows => rows.length ? `<div class="cl-kv">${rows.map(r => `<b>${esc(r.k)}</b><span class="v">${kvLines(r).map(t => `<bdi>${esc(t)}</bdi>`).join("<br>")}</span>`).join("")}</div>` : "";
  const coRow = cols ? info.filter(r => r.k === "Production company") : [], rest = cols ? info.filter(r => r.k !== "Production company") : info;
  const tee = !!cols && !rest.length && !p.notes;   // the crews end the details: their divider meets the rule (Ofir, 24.11)
  const infoHtml = info.length || cols || p.notes ? `<div class="cl-inf${tee ? " cl-tee" : ""}" data-break>${coRow.map(line).join("")}
      ${cols ? `<div class="cl-crew">${cols.map(c => `<div class="cl-col${c.dim ? " cl-dim" : ""}"><div class="cl-ch">${esc(c.name)}</div>${kv(c.rows)}</div>`).join("")}</div>` : ""}
      ${kv(rest)}
      ${p.notes ? `<div class="cl-i cl-notes">${ntHtml(ntModel(p), true, NT_PX.m)}</div>` : ""}</div><div class="cl-rule"></div>` : "";
  return `<div class="cl${docCols() === "two" ? " cl-two" : ""}" style="width:794px;box-sizing:border-box;padding:0 56px;background:#fff">
    <style>.cl{color:#111;font-family:${CLEAN_FONT};font-size:11.5px;line-height:1.3}.cl .cl-inf{margin:14px 0 0;text-align:center}.cl .cl-i{font-size:11px;line-height:1.4;color:#111}.cl .cl-i b{font-weight:700}.cl .cl-dim{color:#9a9a9a}.cl .cl-dim b{font-weight:600}.cl .cl-crew{display:grid;grid-template-columns:1fr 1fr;margin:6px auto 4px}.cl .cl-col{padding:2px 14px}.cl .cl-col+.cl-col{border-left:1px solid #ccc}.cl .cl-kv{display:grid;grid-template-columns:max-content max-content;column-gap:${KV_GAP}px;row-gap:1px;width:max-content;max-width:100%;margin:4px auto 0;text-align:left;font-size:11px;line-height:1.4}.cl .cl-kv .v{text-align:right}.cl .cl-col .cl-kv{margin-top:2px}.cl .cl-rule{border-top:2px solid #111;margin:10px 0 0}.cl .cl-rule+.cl-sec>.cl-sh,.cl .cl-rule+.cl-band>div>.cl-sec:first-child>.cl-sh{border-top:0;margin-top:0}.cl .cl-tee .cl-crew{margin-bottom:0}.cl .cl-tee .cl-col{padding-bottom:10px}.cl .cl-tee .cl-col+.cl-col{border-left-color:#111}.cl .cl-tee+.cl-rule{margin-top:0}.cl .cl-ch{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-bottom:2px}.cl .cl-dim .cl-i{color:#9a9a9a}.cl .cl-notes{white-space:pre-wrap;margin-top:5px;unicode-bidi:plaintext}.cl .cl-sh{border-top:1px solid #111;border-bottom:1px solid #111;margin-top:13px;padding:4px 0 3px;font-weight:700;font-size:11px}.cl .cl-r{display:flex;padding-top:4px}.cl .cl-q{width:38px;flex:none;font-weight:700;white-space:nowrap}.cl .cl-n{flex:1;min-width:0;font-size:11.5px}.cl .cl-n b{font-weight:700}.cl .cl-k{font-size:10.5px;padding-top:0}.cl .cl-x{font-size:10.5px;font-style:italic;color:#555;padding-top:0}.cl .cl-s{flex:none;width:96px;padding-left:10px;text-align:right;color:#777;font-size:10px;font-family:'Courier New',monospace;padding-top:2px;overflow-wrap:anywhere}.cl .cl-nt{margin-top:12px;border-top:1px solid #111;padding-top:6px}.cl .cl-band{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:26px;align-items:start}.cl .cl-band .cl-s{width:64px;font-size:9px}.cl .cl-band .cl-q{width:30px}.cl.cl-two .cl-sh{margin-top:9px;padding:3px 0 2px}.cl.cl-two .cl-r{padding-top:2px}.cl.cl-two .cl-inf{margin-top:8px}</style>
    ${o.pdf ? "" : `<div style="padding-top:4px">${cleanTitleHtml(p)}</div>`}
    ${infoHtml}
    ${body}
    ${o.pdf ? "" : `<div data-break class="cl-credit" style="margin-top:28px;text-align:center">${creditHtml()}</div>`}
    <div style="height:8px"></div>
  </div>`;
}
const exportHtml = (p, o) => layoutOf() === "table" ? exportHtmlTable(p) : exportHtmlClean(p, o);
/* Word, clean: the same, with the title line as the page header ("Mizrahi (1 out of 3)" … "Camera List") */
const xmlEsc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const wRun = (t, o = {}) => `<w:r><w:rPr>${o.b ? "<w:b/><w:bCs/>" : ""}${o.i ? "<w:i/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}${o.mono ? '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>' : ""}${o.caps ? "<w:caps/>" : ""}<w:sz w:val="${o.sz || 20}"/><w:szCs w:val="${o.sz || 20}"/>${hasHebrew(t) ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>`;
const W_TEXT = 9638;
/* a picture in a line of Word (sizes in px of the 794-px page) */
function wPic(rid, id, w, h, name, at, op = 1, behind = false) {   // at {x, y}: placed on the page there, over nothing (not in the line)
  const cx = Math.round(w * 7560000 / 794), cy = Math.round(h * 7560000 / 794), E = v => Math.round(v * 7560000 / 794);
  const pic = `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="pic${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}">${op < 1 ? `<a:alphaModFix amt="${Math.round(op * 100000)}"/>` : ""}</a:blip><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
  if (at) return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="2" behindDoc="${behind ? 1 : 0}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${E(at.x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${E(at.y)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${name}" descr="${name}"/><wp:cNvGraphicFramePr/>${pic}</wp:anchor></w:drawing></w:r>`;
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${id}" name="${name}" descr="${name}"/><wp:cNvGraphicFramePr/>${pic}</wp:inline></w:drawing></w:r>`;
}
/* the title lines: "Camera List" in the middle; the version, the save time and the page in gray at the left; the production; its unit.
   In Word they're the header of the pages after the first (Word shows a header grayed while you write), and the first page's own
   first lines, so there the title is black (Ofir, 24.11) */
function docxTitleParas(p, logoXml = "") {
  const fld = code => `<w:fldSimple w:instr="${code}"><w:r><w:rPr><w:color w:val="8A8A8A"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`;
  const unit = unitLine(p), gray = { sz: 16, color: "8A8A8A" };
  const P = (runs, jc, after = 0) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${after}" w:line="240" w:lineRule="auto"/>${jc ? `<w:jc w:val="${jc}"/>` : ""}</w:pPr>${runs}</w:p>`;
  const L = Math.round(W_TEXT / 4), C = W_TEXT - 2 * L, nb = ["top", "left", "bottom", "right", "insideH", "insideV"].map(v => `<w:${v} w:val="nil"/>`).join("");
  const cell = (w, inner) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${inner}</w:tc>`;
  // the date, then the version, then the page: three lines with nothing between them (Ofir, 24.11)
  const left = P(wRun("\u200E" + verStamp() + "\u200E", gray)) + P(wRun("Version " + docVer(p), gray)) + P(wRun("Page ", gray) + fld("PAGE") + wRun(" of ", gray) + fld("SECTIONPAGES"));
  const mid = P(wRun(docTitle(p), { sz: 28 }), "center") + P(wRun(p.name || "Production", { b: true, sz: 36 }), "center", unit ? 0 : 120) + (unit ? P(wRun(unit, { b: true, caps: true, sz: 17 }), "center", 120) : "");
  return (logoXml ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${logoXml}</w:p>` : "")
    + `<w:tbl><w:tblPr><w:tblW w:w="${W_TEXT}" w:type="dxa"/><w:tblBorders>${nb}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${L}"/><w:gridCol w:w="${C}"/><w:gridCol w:w="${L}"/></w:tblGrid><w:tr>${cell(L, left)}${cell(C, mid)}${cell(L, P(""))}</w:tr></w:tbl>`
    + P("");   // (a table can't end a header, and it keeps the next table apart)
}
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
function docxHeaderClean(p, media = {}) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W_NS}>${docxTitleParas(p, media.logo ? wPic("rIdLogo", 1, media.logo.w, media.logo.h, "Logo", media.logo, 1, false) : "")}</w:hdr>`;
}
function docxXmlClean(p) {
  const by = linesBySection(p), sku = skuOn();
  const para = (runs, o = {}) => `<w:p><w:pPr>${o.keep ? "<w:keepNext/>" : ""}${o.bdr ? `<w:pBdr><w:top w:val="single" w:sz="6" w:space="2" w:color="111111"/><w:bottom w:val="single" w:sz="6" w:space="2" w:color="111111"/></w:pBdr>` : ""}<w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 0}"/>${o.ind ? `<w:ind w:left="${o.ind}"/>` : ""}${o.right ? '<w:jc w:val="right"/>' : ""}</w:pPr>${runs}</w:p>`;
  const noBorders = `<w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(v => `<w:${v} w:val="nil"/>`).join("")}</w:tblBorders>`;
  const cell = (w, content) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${content || para("")}</w:tc>`;
  const table = (cols, rows, tw = W_TEXT) => `<w:tbl><w:tblPr><w:tblW w:w="${tw}" w:type="dxa"/>${noBorders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.join("")}</w:tbl>`;
  const info = infoRows(p), cols = crewCols(p), center = runs => `<w:p><w:pPr><w:spacing w:before="0" w:after="20"/><w:jc w:val="center"/></w:pPr>${runs}</w:p>`;
  const line = (r, dim) => center(wRun(r.k + ": ", { b: true, sz: 19, color: dim ? "9A9A9A" : "" }) + wRun(r.v, { sz: 19, color: dim ? "9A9A9A" : "" }));
  const half = W_TEXT / 2, edge = v => `<w:${v} w:val="nil"/>`;
  // the details as a small centered table: the titles at the left, the values held right, as narrow as the longest of each and a fixed gap
  const tw = (t, b) => { try { const c = tw.c || (tw.c = document.createElement("canvas").getContext("2d")); c.font = `${b ? "bold " : ""}9.5pt Arial`; return Math.ceil(c.measureText(String(t)).width * 15) + 40; } catch (e) { return String(t).length * 110 + 40; } };
  const kvXml = (rows, dim, max) => { if (!rows.length) return ""; const col = dim ? "9A9A9A" : "", K = Math.max(...rows.map(r => tw(r.k, true)));
    let L = K + KV_GAP * 12, V = Math.max(...rows.flatMap(r => kvLines(r).map(t => tw(t))));
    // in a unit's column (half the page) a long value would run past the column: the gap gets smaller first, then the value wraps
    if (max && L + V > max) { L = K + Math.max(120, Math.min(KV_GAP * 12, max - K - V)); V = Math.min(V, max - L); }
    const P = (runs, jc) => `<w:p><w:pPr><w:spacing w:before="0" w:after="10"/>${jc ? `<w:jc w:val="${jc}"/>` : ""}</w:pPr>${runs}</w:p>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${L + V}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(edge).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${L}"/><w:gridCol w:w="${V}"/></w:tblGrid>`
      + rows.map(r => `<w:tr><w:tc><w:tcPr><w:tcW w:w="${L}" w:type="dxa"/></w:tcPr>${P(wRun(r.k, { b: true, sz: 19, color: col }))}</w:tc><w:tc><w:tcPr><w:tcW w:w="${V}" w:type="dxa"/></w:tcPr>${P(kvLines(r).map((t, i) => (i ? "<w:r><w:br/></w:r>" : "") + wRun(t, { sz: 19, color: col })).join(""), "right")}</w:tc></w:tr>`).join("") + `</w:tbl>`; };
  const coRow = cols ? info.filter(r => r.k === "Production company") : [], rest = cols ? info.filter(r => r.k !== "Production company") : info;
  const tee = !!cols && !rest.length && !p.notes;   // the crews end the details: the table's bottom edge is the rule, its divider meets it
  const crew = cols ? `<w:tbl><w:tblPr><w:tblW w:w="${W_TEXT}" w:type="dxa"/><w:tblBorders>${["top", "left", "right", "insideH"].map(edge).join("")}${edge("bottom")}<w:insideV w:val="single" w:sz="${tee ? 6 : 4}" w:space="0" w:color="${tee ? "111111" : "CCCCCC"}"/></w:tblBorders><w:tblCellMar><w:bottom w:w="${tee ? 140 : 0}" w:type="dxa"/></w:tblCellMar><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="${half}"/><w:gridCol w:w="${half}"/></w:tblGrid><w:tr>${cols.map(c => `<w:tc><w:tcPr><w:tcW w:w="${half}" w:type="dxa"/></w:tcPr>${center(wRun(c.name, { b: true, caps: true, sz: 16, color: c.dim ? "9A9A9A" : "" }))}${kvXml(c.rows, c.dim, half - 260)}${center("")}</w:tc>`).join("")}</w:tr></w:tbl>` : "";
  let body = coRow.map(r => line(r)).join("") + crew + (rest.length ? (cols ? "" : '<w:p><w:pPr><w:spacing w:before="0" w:after="40"/></w:pPr></w:p>') + kvXml(rest) + '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>' : "")
    + (p.notes ? ntDocx(ntModel(p), { center: true }) : "")
    + (info.length || cols || p.notes ? `<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="16" w:space="0" w:color="111111"/></w:pBdr><w:spacing w:before="${tee ? 0 : 140}" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>` : "");   // a strong rule across the page under the details: the first headings hang from it
  // a section: its heading, then its rows. In a column (half the width) the count and the SKU take less room
  const GAP = 400, HALF = (W_TEXT - GAP) / 2;
  const secXml = (s, rows, tw) => { const S = sku ? (tw < W_TEXT ? 1050 : 1500) : 0, Q = tw < W_TEXT ? 520 : 640, N = tw - Q - S; let x = ""; const col = tw < W_TEXT, z = v => col ? v - 2 : v;   // in a column: a size smaller, and the rows don't hold together (Word splits the column across pages)
    x += para(wRun(secName(s.id), { b: true, sz: z(20) }), { bdr: true, keep: true, before: col ? 110 : 200, after: 30 });
    // every row but a section's last keeps with the next: Word moves a section that doesn't fit to the next page whole
    x += table(sku ? [Q, N, S] : [Q, N], rows.map((r, ri) => { const keep = col || rows.length > 32 ? ri === 0 : ri < rows.length - 1; /* a section longer than about a page isn't held together (Word would push it whole to a new page and leave this one empty) */ return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(Q, para(wRun(r.qty === "" ? "" : r.qty + " x", { b: true, sz: z(19) }), { keep }))}${cell(N, para(wRun(r.name, { b: true, sz: z(19) }), { keep }) + r.kids.map(t => para(wRun(t, { sz: z(17) }), { keep })).join("") + r.extra.map(t => para(wRun(t, { i: true, color: "555555", sz: z(17) }), { keep })).join(""))}${sku ? cell(S, para(wRun(r.sku, { color: "777777", sz: z(15), mono: true }), { right: true })) : ""}</w:tr>`; }), tw);
    return x; };
  const parts = allSections().map(s => ({ id: s.id, col: s.column, rows: by[s.id].flatMap(([id, l]) => exportRows(id, l)) })).filter(x => x.rows.length);
  const cellOf = (w, xml) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${xml}<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p></w:tc>`;
  const band = (L, R) => `<w:tbl><w:tblPr><w:tblW w:w="${W_TEXT}" w:type="dxa"/>${noBorders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${HALF}"/><w:gridCol w:w="${GAP}"/><w:gridCol w:w="${HALF}"/></w:tblGrid><w:tr>${cellOf(HALF, L.map(x => secXml(x, x.rows, HALF)).join(""))}${cellOf(GAP, "")}${cellOf(HALF, R.map(x => secXml(x, x.rows, HALF)).join(""))}</w:tr></w:tbl>`;
  const plan = docCols() === "two" ? flowPlan(p) : null;
  const blocks = docArrange(parts, x => secXml(x, x.rows, W_TEXT), band, plan);
  // the first headings (one in each column) take the strong rule above them as their top line: no line of their own (Ofir, 24.11)
  const noTop = x => x.replace(/<w:pBdr><w:top [^>]*\/>([\s\S]*?)w:before="\d+"/, '<w:pBdr>$1w:before="50"');
  if (blocks.length && (info.length || cols || p.notes)) blocks[0] = blocks[0].startsWith("<w:tbl>") && blocks[0].includes("<w:tc>") && /<w:gridCol w:w="\d+"\/><w:gridCol w:w="\d+"\/><w:gridCol/.test(blocks[0].slice(0, 900)) ? blocks[0].split("<w:tc>").map((c, i) => i ? noTop(c) : c).join("<w:tc>") : noTop(blocks[0]);
  body += blocks.join(plan && plan.length > 1 ? '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>' : "");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rIdHdr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="600" w:right="1134" w:bottom="1134" w:left="1134" w:header="560" w:footer="230" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
const docxXml = p => layoutOf() === "table" ? docxXmlTable(p) : docxXmlClean(p);

/* Word document in the user's two-column layout: Section | Qty | Item, twice */
function docxXmlTable(p) {
  const x = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const r = (t, o = {}) => `<w:r><w:rPr>${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}<w:sz w:val="${o.sz || 20}"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const para = (runs, o = {}) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${o.after ?? 60}"/>${o.center ? '<w:jc w:val="center"/>' : ""}</w:pPr>${runs}</w:p>`;
  const W = { lbl: 1420, qty: 400, item: 2680 };
  const by = linesBySection(p);
  const side = col => { const rows = []; for (const s of allSections().filter(s => s.column === col)) { let first = true; for (const [id, l] of by[s.id]) for (const er of exportRows(id, l)) { rows.push({ sec: secName(s.id), fill: secFill(s.id), first, er }); first = false; } } return rows; };
  const L = side("L"), R = side("R"), n = Math.max(L.length, R.length);
  const cell = (w, content, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.vmerge === "restart" ? '<w:vMerge w:val="restart"/>' : o.vmerge === "cont" ? "<w:vMerge/>" : ""}${o.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shade}"/>` : ""}<w:vAlign w:val="top"/></w:tcPr>${content || para("", { after: 0 })}</w:tc>`;
  const half = row => {
    if (!row) return cell(W.lbl, "") + cell(W.qty, "") + cell(W.item, "");
    const lbl = row.first ? cell(W.lbl, para(r(row.sec, { b: true }), { after: 0, center: true }), { vmerge: "restart", shade: row.fill }) : cell(W.lbl, "", { vmerge: "cont", shade: row.fill });
    const er = row.er;
    const item = para(r(er.name) + (skuOn() && er.sku ? r("  " + er.sku, { color: "7F7F7F", sz: 16 }) : ""), { after: 0 })
      + er.extra.map(t => para(r("– " + t, { i: true, color: "595959", sz: 18 }), { after: 0 })).join("")
      + er.kids.map(t => para(r("- " + t, { sz: 18 }), { after: 0 })).join("");
    return lbl + cell(W.qty, para(r(String(er.qty), { b: true }), { after: 0, center: true })) + cell(W.item, item);
  };
  let rows = "";
  for (let i = 0; i < n; i++) rows += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${half(L[i])}${half(R[i])}</w:tr>`;
  const border = v => `<w:${v} w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/>`;
  const table = n ? `<w:tbl><w:tblPr><w:tblW w:w="${2 * (W.lbl + W.qty + W.item)}" w:type="dxa"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(border).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${[W.lbl, W.qty, W.item, W.lbl, W.qty, W.item].map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows}</w:tbl>` : "";
  // compact top block: a small title, then shaded lines with no space between them, straight into the table
  const shaded = runs => `<w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="${DOC_HEAD_FILL}"/><w:spacing w:before="0" w:after="0" w:line="252" w:lineRule="auto"/></w:pPr>${runs}</w:p>`;
  const head = para(r(docTitle(p) + ":", { b: true }) + r("   Version " + docVer(p), { color: "7F7F7F", sz: 16 }), { after: 0 })
    + headerParts(p).map(ln => { const sz = ln.big ? 32 : 20; return shaded(ln.plain ? r(ln.plain, { sz }) : ln.segs.map(g => r(g.lbl + ": ", { b: true, sz }) + r(g.v, { sz })).join(r(" // ", { sz }))); }).join("")
    + `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p>`;
  const notes = p.notes ? para("", { after: 120 }) + para(r("Notes", { b: true, sz: 22 })) + ntDocx(ntModel(p), { scale: 1.67 }) : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${head}${table}${notes}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1453" w:bottom="1134" w:left="1453" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
async function buildDocx(p) {
  if (!window.JSZip) throw new Error("zip");
  const z = new JSZip();
  const clean = layoutOf() === "clean";
  z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>${clean ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>' : ""}</Types>`);
  z.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  z.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${clean ? '<Relationship Id="rIdHdr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : ""}</Relationships>`);
  z.file("word/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  let docXml = docxXml(p);
  // every Word file says it's for today's Word (no "Compatibility Mode")
  const parts = [["/word/settings.xml", "settings+xml"]], rels = [`<Relationship Id="rIdSet" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>`];
  z.file("word/settings.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  if (clean) {
    const R = (id, type, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
    const credit = await creditImage().catch(() => null), logo = docLogo(), hrels = [], media = {};
    let ext = "png";
    if (logo) { const op = logoOpacity(logo), url = op < 1 ? ((await logoFaded(logo, op)) || {}).url || logo.data : logo.data;   // its see-through-ness made into the picture (every Word reader shows it)
      ext = /^data:image\/jpeg/.test(url) ? "jpeg" : "png"; z.file("word/media/logo." + ext, url.split(",")[1], { base64: true }); hrels.push(R("rIdLogo", "image", "media/logo." + ext)); media.logo = logoBox(logo); }
    // the pages after the first: the title lines (and the logo) in the header
    if (hrels.length) z.file("word/_rels/header1.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hrels.join("")}</Relationships>`);
    const units = docPair(p) || [p];
    units.forEach((u, i) => { if (!i) return; if (hrels.length) z.file(`word/_rels/header${i + 2}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hrels.join("")}</Relationships>`);
      z.file(`word/header${i + 2}.xml`, docxHeaderClean(u, media)); parts.push([`/word/header${i + 2}.xml`, "header+xml"]); rels.push(R("rIdHdrU" + i, "header", `header${i + 2}.xml`)); });
    z.file("word/header1.xml", docxHeaderClean(units[0], media));
    // the first page: an empty header, the title lines in the page itself (black), the logo in front of the text
    z.file("word/header2.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W_NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p></w:hdr>`);
    parts.push(["/word/header1.xml", "header+xml"], ["/word/header2.xml", "header+xml"]);
    rels.push(R("rIdHdr", "header", "header1.xml"), R("rIdHdr1", "header", "header2.xml"));
    const first = u => (media.logo ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${wPic("rIdLogoB", 3, media.logo.w, media.logo.h, "Logo", media.logo, 1, false)}</w:p>` : "") + docxTitleParas(u);
    if (media.logo) rels.push(R("rIdLogoB", "image", "media/logo." + ext));
    let refs = '<w:headerReference w:type="default" r:id="rIdHdr"/><w:headerReference w:type="first" r:id="rIdHdr1"/>';
    // every page's foot: "Generated by" and the app's logo, in the middle
    if (credit) {
      z.file("word/media/credit.png", credit.data.split(",")[1], { base64: true });
      z.file("word/_rels/footer1.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${R("rIdCredit", "image", "media/credit.png")}</Relationships>`);
      z.file("word/footer1.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W_NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/></w:pPr>${wPic("rIdCredit", 4, credit.w, credit.h, "Generated by AC Cam List")}</w:p></w:ftr>`);
      parts.push(["/word/footer1.xml", "footer+xml"]); rels.push(R("rIdFtr", "footer", "footer1.xml"));
      refs += '<w:footerReference w:type="default" r:id="rIdFtr"/><w:footerReference w:type="first" r:id="rIdFtr"/>';
    }
    // each unit: its own section, from a new page, its first page's title in the page, its pages counted from 1
    const sec = (u, i) => { const x = (u === p ? docXml : docxXml(u)).replace("<w:body>", "<w:body>" + first(u)).replace(/<w:headerReference w:type="default" r:id="rIdHdr"\/>/, i ? refs.replace('r:id="rIdHdr"', `r:id="rIdHdrU${i}"`) : refs).replace("</w:sectPr>", '<w:pgNumType w:start="1"/><w:titlePg/></w:sectPr>');
      return { body: x.slice(x.indexOf("<w:body>") + 8, x.lastIndexOf("<w:sectPr>")), sect: x.slice(x.lastIndexOf("<w:sectPr>"), x.lastIndexOf("</w:sectPr>") + 11), head: x.slice(0, x.indexOf("<w:body>") + 8), tail: x.slice(x.lastIndexOf("</w:sectPr>") + 11) }; };
    const S = units.map(sec);
    docXml = (S[0].head + S.map((x, i) => i < S.length - 1 ? x.body + `<w:p><w:pPr>${x.sect}</w:pPr></w:p>` : x.body + x.sect).join("") + S[0].tail)
      .replace('xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">', 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">');
  }
  z.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.join("")}</Relationships>`);
  z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>${parts.map(([n, t]) => `<Override PartName="${n}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${t}"/>`).join("")}</Types>`);
  z.file("word/document.xml", docXml);
  return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
/* PDF: the same two-column layout, drawn as HTML and paged at row boundaries */
function exportHtmlTable(p) {
  const by = linesBySection(p);
  const side = col => { const rows = []; for (const s of allSections().filter(s => s.column === col)) { const rs = []; for (const [id, l] of by[s.id]) for (const er of exportRows(id, l)) rs.push(er); rs.forEach((er, i) => rows.push({ sec: secName(s.id), fill: secFill(s.id), span: i === 0 ? rs.length : 0, er })); } return rows; };
  const L = side("L"), R = side("R"), n = Math.max(L.length, R.length);
  const cellsFor = row => {
    if (!row) return `<td class="lb"></td><td></td><td></td>`;
    const er = row.er;
    const item = `${esc(er.name)}${skuOn() && er.sku ? ` <span class="sk">${esc(er.sku)}</span>` : ""}${er.extra.map(t => `<div class="ex">– ${esc(t)}</div>`).join("")}${er.kids.map(t => `<div class="kd">- ${esc(t)}</div>`).join("")}`;
    return (row.span ? `<td class="lb" rowspan="${row.span}" style="background:#${row.fill}">${esc(row.sec)}</td>` : "") + `<td class="q">${er.qty}</td><td>${item}</td>`;
  };
  // a row whose label cell was swallowed by a rowspan above gets no label cell
  let body = "";
  for (let i = 0; i < n; i++) body += `<tr data-break>${L[i] || i >= L.length ? cellsFor(L[i]) : ""}${R[i] || i >= R.length ? cellsFor(R[i]) : ""}</tr>`;
  return `<div style="width:794px;box-sizing:border-box;padding:0 48px;font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;font-size:12px;line-height:1.35">
    <style>.pdf{color:#000;font-size:12px;font-family:Arial,Helvetica,sans-serif}.pdf td{color:#000;border:1px solid #a6a6a6;padding:4px 6px;vertical-align:top;font-size:12px}.pdf .lb{font-weight:700;width:86px;text-align:center}.pdf .q{font-weight:700;text-align:center;width:24px}.pdf .ex{font-style:italic;color:#595959;font-size:11px}.pdf .kd{font-size:11px}.pdf .sk{color:#7f7f7f;font-size:10px;font-family:'Courier New',monospace;white-space:nowrap}</style>
    <div data-break style="padding-top:8px"><div style="font-size:13px;font-weight:700;line-height:1.3">${esc(docTitle(p))}: <span style="font-weight:400;color:#7f7f7f;font-size:11px">Version ${docVer(p)}</span></div>${(() => { const hp = headerParts(p); return hp.length ? `<div style="background:#${DOC_HEAD_FILL};padding:1px 6px 2px;line-height:1.3">${hp.map(ln => `<div style="font-size:${ln.big ? 21 : 13}px">${ln.plain ? esc(ln.plain) : ln.segs.map(g => `<b>${esc(g.lbl)}:</b> ${esc(g.v)}`).join(" // ")}</div>`).join("")}</div>` : ""; })()}<div style="height:7px"></div></div>
    ${n ? `<table class="pdf" style="width:100%;border-collapse:collapse;table-layout:fixed">${body}</table>` : ""}
    ${p.notes ? `<div data-break style="margin-top:14px"><b>Notes</b><div>${ntHtml(ntModel(p), true, 12)}</div></div>` : ""}
  </div>`;
}
/* preview: the export document on a page, scaled to the screen, with the export buttons under it */
function openPreview(p) {
  closePreview(true);
  const o = document.createElement("div");
  o.className = "preview"; o.id = "preview";
  o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Document preview");
  if (app.settings.exportLayout === "table") { app.settings.exportLayout = "clean"; touchSettings(); }  // one layout now
  o.innerHTML = `<div class="pv-bar"><b>Preview<span class="pv-pages" id="pvPages"></span></b><span class="hint">${esc(fileBase(p))}</span>
      <button class="x" type="button" data-act="preview-close" aria-label="Close preview">×</button></div>
    ${(() => { const m = mainOf(p), q = unit2Of(p); return q ? `<div class="pv-units"><span class="seg sm" role="group" aria-label="Unit">${[[m.id, "Main Unit"], [q.id, "2nd Unit"], ["both", "Both"]].map(([x, t]) => `<button type="button" data-act="pv-unit" data-id="${esc(x)}" aria-pressed="${x === "both" ? !!bothOn(p) : !bothOn(p) && x === p.id}" ${x === "both" ? 'aria-label="Both units in one document"' : ""}>${t}</button>`).join("")}</span></div>` : ""; })()}
    ${multicam(p) ? `<div class="pv-units pv-cams"><span class="seg sm" role="group" aria-label="Camera">${[...camKeys(p), "all"].map(k => `<button type="button" data-act="pv-cam" data-id="${k}" aria-pressed="${k === "all" ? !!app.settings.pvAllCams : !app.settings.pvAllCams && k === camActive(p)}" ${k === "all" ? 'aria-label="Every camera in one document"' : `aria-label="Camera ${k}"`}>${k === "all" ? "All" : k}</button>`).join("")}</span></div>` : ""}
    <div class="pv-scroll"><div class="pv-fit"><div class="pv-paper">${paperHtml(p)}</div></div></div>
    <div class="pv-actions${app.settings.pvFold ? " folded" : ""}" id="pvActions">
      <button class="pv-fold" type="button" data-act="pv-fold" aria-expanded="${!app.settings.pvFold}" aria-controls="pvEdit"><span>Edit document</span>${CHEV}</button>
      <div class="pv-edit" id="pvEdit">
        <div class="pv-row"><span class="pv-k" id="pv-fmt-l">Format</span>
          <span class="pv-mini" role="group" aria-labelledby="pv-fmt-l">${[["one", "1"], ["media", "2"], ["two", "3"]].map(([k, t], i) => `<button class="btn" type="button" data-act="pv-cols" data-id="${k}" aria-pressed="${docCols() === k}" aria-label="Format ${t}: ${["one column", "Media beside Camera and Lens", "two columns"][i]}">${t}</button>`).join("")}</span>
</div>
        <div class="pv-row"><span class="pv-k" id="pv-logo-l">Logo</span>
          <span class="pv-mini" role="group" aria-labelledby="pv-logo-l"><button class="btn" type="button" data-act="pv-logo" id="pvLogoBtn">${docLogo() ? "Change" : "Add"}</button><button class="btn" type="button" data-act="pv-logo-rm" id="pvLogoRm" aria-label="Remove the logo" ${docLogo() ? "" : "disabled"}>${TRASH_SM}</button><button class="btn" type="button" data-act="pv-logo-lock" id="pvLogoLock" aria-label="Lock the logo in place" aria-pressed="${logoLocked()}" ${docLogo() ? "" : "disabled"}>${LOCK_ICON(logoLocked())}</button></span>
</div>
        <label class="pv-row pv-op" id="pvLogoOpRow" ${docLogo() ? "" : "hidden"}><span class="pv-k">Opacity</span><input type="range" id="pvLogoOp" min="10" max="100" step="5" value="${Math.round(logoOpacity() * 100)}" aria-label="Logo opacity"><b id="pvLogoOpV">${Math.round(logoOpacity() * 100)}%</b></label>
        <input type="file" id="pvLogoFile" accept="image/png,image/jpeg,image/webp" hidden>
      </div>
      <div class="pv-go" role="group" aria-label="Save or send">
        <button class="btn" type="button" data-act="export-docx" aria-label="Save as Word">${SAVE_ICON}<span>Word</span></button><button class="btn" type="button" data-act="export-pdf" aria-label="Save as PDF">${SAVE_ICON}<span>PDF</span></button><i aria-hidden="true"></i><button class="btn" type="button" data-act="copy" aria-label="Copy the list as text">${COPY_ICON}<span>Copy</span></button><button class="btn" type="button" data-act="wa-send" id="waGo" aria-label="Send the file in WhatsApp">${WA_ICON}<span>WhatsApp</span></button><button class="btn primary" type="button" data-act="send-open" aria-label="Send the file by email">${MAIL_ICON}<span>Email</span></button>
      </div></div>`;
  document.body.appendChild(o);
  o.querySelector("#pvLogoOp")?.addEventListener("input", e => {   // the logo's opacity, seen on the paper as it moves
    const L = docLogo(); if (!L) return; const v = Math.min(100, Math.max(10, +e.target.value || 100));
    const b = logoBox(L); L.pos = { ...(L.pos || { x: Math.round(b.x), y: Math.round(b.y), h: Math.round(b.h) }), op: v / 100 };
    document.getElementById("pvLogoOpV").textContent = v + "%"; pvLogo();
  });
  o.querySelector("#pvLogoOp")?.addEventListener("change", () => touchSettings());
  o.querySelector("#pvLogoFile")?.addEventListener("change", async e => {   // the user's logo, for every list's document (top right)
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    try { app.settings.docLogo = await readLogo(f); touchSettings(); pvRepaint(p); toast("Logo added: it shows at the top right of every list's document."); }
    catch (err) { toast("That picture couldn't be read. Try a PNG or JPG."); }
  });
  document.body.style.overflow = "hidden";
  fitPreview();
  setTimeout(() => { if (document.getElementById("waGo")) waPrep(p); }, 250);
  o.querySelector(".x").focus();
  navSync();
}
/* the preview's paper: the list's document, or both units' (the 2nd one marked as starting on a new page) */
function paperHtml(p) {
  const pr = docPair(p); if (!pr) return exportHtml(p);
  return pr.map((u, i) => (i ? `<div class="pv-ubrk"><span>2nd Unit · from a new page</span></div>` : "") + `<div class="pv-u">${exportHtml(u)}</div>`).join("");
}
function pvRepaint(p) {   // the preview's paper and logo buttons, after a change to the document's look
  const paper = document.querySelector("#preview .pv-paper"); if (paper) paper.innerHTML = paperHtml(p);
  const b = document.getElementById("pvLogoBtn"), r = document.getElementById("pvLogoRm");
  if (b) b.textContent = docLogo() ? "Change" : "Add"; if (r) r.disabled = !docLogo();
  const lk = document.getElementById("pvLogoLock"); if (lk) { lk.disabled = !docLogo(); lk.setAttribute("aria-pressed", String(logoLocked())); lk.innerHTML = LOCK_ICON(logoLocked()); lk.setAttribute("aria-label", logoLocked() ? "Unlock the logo to move it" : "Lock the logo in place"); }
  const opr = document.getElementById("pvLogoOpRow"); if (opr) opr.hidden = !docLogo();
  document.querySelectorAll('#preview [data-act="pv-logo-layer"]').forEach(x => x.setAttribute("aria-pressed", String((x.dataset.id === "behind") === logoBehind())));
  const rg = document.getElementById("pvLogoOp"); if (rg) { rg.value = Math.round(logoOpacity() * 100); document.getElementById("pvLogoOpV").textContent = rg.value + "%"; }
  fitPreview();
}
function fitPreview() {
  const o = document.getElementById("preview");
  if (!o) return;
  if (o.classList.contains("rfv")) { rfvFit(); return; }
  const sc = o.querySelector(".pv-scroll"), fit = o.querySelector(".pv-fit"), paper = o.querySelector(".pv-paper");
  const k = Math.min(1, (sc.clientWidth - 24) / 794);
  paper.style.transform = `scale(${k})`; paper.style.setProperty("--pvk", String(1 / k));   // things on the paper meant for the finger keep their size
  fit.style.width = 794 * k + "px";
  fit.style.height = paper.offsetHeight * k + "px";
  pvPages(cur());
  pvLogo();
}
/* the logo on the preview's paper: drag it anywhere, drag its corner to size it. It sits there on every page of the PDF and Word */
function pvLogo() {
  const paper = document.querySelector("#preview .pv-paper"); if (!paper) return;
  let el = paper.querySelector(".pv-logo-box"); const l = docLogo(), b = logoBox(l);
  if (!b) { el?.remove(); return; }
  if (!el) {
    el = document.createElement("div"); el.className = "pv-logo-box"; el.setAttribute("aria-label", "Your logo: drag to move, drag the corner to size it");
    el.innerHTML = `<img alt="" draggable="false">${["nw", "ne", "sw", "se"].map(c => `<span class="pv-logo-c" data-c="${c}" aria-hidden="true"></span>`).join("")}`;
    paper.appendChild(el);
    el.addEventListener("pointerdown", e => {
      const L = docLogo(); if (!L || logoLocked(L)) return;
      e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
      const k = paper.getBoundingClientRect().width / 794, s = logoBox(L), cn = e.target.dataset && e.target.dataset.c, x0 = e.clientX, y0 = e.clientY, r = s.w / s.h;
      el.classList.add("on");
      const mv = ev => {
        const dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k;
        const keep = { op: L.pos && L.pos.op, behind: L.pos && L.pos.behind };
        if (cn) {   // a corner: the logo grows or shrinks from it, the opposite corner stays, its proportions kept
          const gx = cn.includes("e") ? dx : -dx, gy = cn.includes("s") ? dy : -dy, h = Math.max(12, s.h + Math.max(gy, gx / r)), w = h * r;
          L.pos = { x: cn.includes("w") ? s.x + s.w - w : s.x, y: cn.includes("n") ? s.y + s.h - h : s.y, h };
        } else L.pos = { x: s.x + dx, y: s.y + dy, h: s.h };
        const b2 = logoBox(L); L.pos = { x: Math.round(b2.x), y: Math.round(b2.y), h: Math.round(b2.h), ...keep }; place();
      };
      const up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.classList.remove("on"); touchSettings(); };
      el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    });
  }
  const place = () => { const q = logoBox(); if (!q) return; Object.assign(el.style, { left: q.x + "px", top: q.y + "px", width: q.w + "px", height: q.h + "px" }); };
  const img = el.querySelector("img"); if (img.getAttribute("src") !== l.data) img.src = l.data;
  img.style.opacity = logoOpacity(l); el.classList.toggle("behind", logoBehind(l)); el.classList.toggle("locked", logoLocked(l));
  place();
}
/* the preview moves to the other unit's list: the page slides out toward the side you came from, the other slides in, and its crew lines fade up */
function swapPreview(p, dir) {
  const o = document.getElementById("preview"); if (!o) { openPreview(p); return; }
  o.querySelector(".pv-bar .hint").textContent = fileBase(p);
  o.querySelectorAll('[data-act="pv-unit"]').forEach(x => x.setAttribute("aria-pressed", String(bothOn(p) ? x.dataset.id === "both" : x.dataset.id === p.id)));
  const paper = o.querySelector(".pv-paper"), still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const put = () => { paper.innerHTML = exportHtml(p); fitPreview(); };
  if (still || !paper.animate) { put(); return; }
  const k = (paper.style.transform.match(/scale\(([\d.]+)\)/) || [, 1])[1];
  paper.animate([{ opacity: 1, transform: `translateX(0) scale(${k})` }, { opacity: 0, transform: `translateX(${-dir * 28}px) scale(${k})` }], { duration: 150, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" })
    .onfinish = () => {
      put();
      const k2 = (paper.style.transform.match(/scale\(([\d.]+)\)/) || [, 1])[1];
      paper.getAnimations().forEach(a => a.cancel());
      paper.animate([{ opacity: 0, transform: `translateX(${dir * 28}px) scale(${k2})` }, { opacity: 1, transform: `translateX(0) scale(${k2})` }], { duration: 260, easing: "cubic-bezier(.2, .8, .2, 1)" });
      paper.querySelectorAll(".cl-inf > *").forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 80 + i * 45, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }));
    };
}
/* a saved or sent list: its version number is taken, and the preview says so */
function savedVer(p, sent) {
  const was = p.docSig === docSigOf(p);
  commitVer(p);
  if (sent) { toast(`✓ Sent · version ${p.docVer}`); buzz("done"); }
  else if (!was) toast(`Saved as version ${p.docVer}`);
  const paper = document.querySelector("#preview .pv-paper"); if (paper) { paper.innerHTML = paperHtml(p); fitPreview(); }
}
/* the app itself, to send to someone */
const APP_URL = "https://ofirkarl.github.io/ACCamList/";
/* Word files on Android: Chrome won't put them in the share menu, so a small helper app (AC Cam List Send) does.
   The file goes to it in an intent:// link; it opens the share menu with the file attached. Whether it's installed is per phone. */
const SEND_PKG = "com.ofirkarl.accamlist.send";
const HELPER_APK = "https://github.com/ofirkarl/ACCamList/releases/latest/download/ac-cam-list-send.apk";
const LS_HELPER = "accam-send-helper";
const isAndroid = () => { try { return /Android/i.test(navigator.userAgent); } catch (e) { return false; } };
const helperOn = () => { try { return localStorage.getItem(LS_HELPER) === "1"; } catch (e) { return false; } };
const setHelper = on => { try { if (on) localStorage.setItem(LS_HELPER, "1"); else localStorage.removeItem(LS_HELPER); } catch (e) {} };
const useHelper = fmt => fmt === "docx" && isAndroid() && helperOn();
const blobB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(blob); });
function helperUrl(name, mime, subject, text, b64) {
  const e = encodeURIComponent;
  return `intent://send#Intent;scheme=accamlist;package=${SEND_PKG};S.name=${e(name)};S.mime=${e(mime)};S.subject=${e(subject)};S.text=${e(text)};S.data=${e(b64)};S.browser_fallback_url=${e(APP_URL + "#send-app")};end`;
}
async function shareApp() { statCount("shares");
  const data = { title: "AC Cam List", text: "Camera equipment lists for camera assistants: pick the rental house, build the list, send it.", url: APP_URL };
  try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(APP_URL); toast("Link to the app copied"); } catch (e) { toast(APP_URL); }
}
// the preview, or a form open in the app (which goes back to its forms, unless something else is opening in its place)
function closePreview(quiet) {
  const o = document.getElementById("preview"); if (!o) return;
  const rf = o.classList.contains("rfv"), back = !quiet && o._back;
  o.remove(); if (rf) rfvClose(); document.body.style.overflow = ""; navSync();
  if (back) back();
}
/* Send: the file goes out through the phone's share menu (Gmail, WhatsApp…) with a subject and message the user can edit */
const LOAD_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14"/></svg>`;
/* a catalog file (Settings → Catalog → Save my catalog as a file) loaded on another phone, in the Claude version, or by a colleague */
async function importCatalog(file) {
  let d = null;
  try { d = JSON.parse(await file.text()); } catch (e) {}
  if (!d || typeof d.catalog !== "object" || Array.isArray(d.catalog) || !Object.keys(d.catalog).some(hid => houseById(hid))) { toast("That isn't an AC Cam List catalog file."); return; }
  const houses = Object.keys(d.catalog).filter(hid => houseById(hid)).map(hid => houseById(hid).name).join(" and ");
  const when = d.savedAt && !isNaN(Date.parse(d.savedAt)) ? verStamp(new Date(d.savedAt)) : "";
  pendingCatalog = d;
  showModal(`<div class="sheet"><h3 class="plain">Load this catalog?</h3><p class="hint">${esc(houses)} catalog${when ? `, saved ${esc(when)}` : ""}. It replaces your catalog for ${Object.keys(d.catalog).length > 1 ? "these houses" : "this house"}: order, names, colors and added items. Your lists stay as they are.</p>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="cat-import-go">Load catalog</button></div></div>`);
}
let pendingCatalog = null;
/* a lists file (Settings → My lists → Save all my lists as a file): a backup, or the way onto another phone without an account */
let pendingLists = null;
async function importLists(file) {
  let d = null;
  try { d = JSON.parse(await file.text()); } catch (e) {}
  const ok = d && d.kind === "lists" && Array.isArray(d.productions) && d.productions.every(r => r && typeof r === "object" && typeof r.id === "string" && r.id && r.items && typeof r.items === "object" && !Array.isArray(r.items));
  if (!ok) { toast("That isn't an AC Cam List lists file."); return; }
  const have = new Map(app.productions.map(x => [x.id, x])), add = d.productions.filter(r => !have.has(r.id)).length, upd = d.productions.filter(r => have.has(r.id) && (r.updatedAt || 0) > (have.get(r.id).updatedAt || 0)).length;
  const when = d.savedAt && !isNaN(Date.parse(d.savedAt)) ? verStamp(new Date(d.savedAt)) : "";
  pendingLists = d;
  showModal(`<div class="sheet"><h3 class="plain">Load these lists?</h3><p class="hint">${d.productions.length} list${d.productions.length === 1 ? "" : "s"} in the file${when ? `, saved ${esc(when)}` : ""}. ${add} new${upd ? `, ${upd} newer than yours` : ""}. Your other lists stay as they are.</p>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="lists-import-go"${add || upd ? "" : " disabled"}>Load lists</button></div></div>`);
}
const TRASH_SM = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`;
const SAVE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>`;
const FILE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M12 11v6M9 14l3 3 3-3"/></svg>`;
const COPY_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V4H4v13h4"/></svg>`;
const WA_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8z"/><path d="M9 9.5c0 3 2.5 5.500 5.500 5.500l1-1.500-2-1-.8.8c-.8-.3-1.700-1.200-2-2l.8-.8-1-2z"/></svg>`;
const MAIL_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>`;
const SEND_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>`;
const SEND_DEFAULT = { subject: "Camera list – {production}", message: "Hi,\n\nAttached is the camera list for {production}.\n\nThanks,\n{ac}", fmt: "pdf" };
const sendFill = (t, p) => String(t || "").replace(/\{production\}/g, p.name || "the production").replace(/\{ac\}/g, p.ac || "").replace(/\s+$/, "");
const sendUnfill = (t, p) => { let s = String(t || ""); if (p.name && p.name.length > 1) s = s.split(p.name).join("{production}"); if (p.ac && p.ac.length > 1) s = s.split(p.ac).join("{ac}"); return s; };
const sendJob = { key: "", blob: null, wait: null };
/* a file, once built, is kept while the list stays the same: saving or sending it again uses the same file straight away */
const fileCache = new Map();
/* a built file is used again only while nothing that shows in it changed: the list, its version, and the document's look (the format,
   the logo: where, how big, how see-through; Ofir 24.11: the Word file kept the logo where it first was) */
const logoSig = () => { const l = docLogo(); return l ? [l.data.length, l.data.slice(-24), JSON.stringify(l.pos || {})].join("~") : ""; };
const fileKey0 = (p, fmt) => [p.id, p.camKey || camActive(p), fmt, docSigOf(p), docVer(p), skuOn(), layoutOf(), docTitle(p), docCols(), logoSig()].join(":");
const fileKey = (p, fmt) => { const pr = docPair(p); return pr ? pr.map(x => fileKey0(x, fmt)).join("|") + ":both" : fileKey0(p, fmt); };
const docText = p => { const pr = docPair(p); return pr ? pr.map(listText).join("\n\n————————————\n\n") : listText(p); };
const fileReady = (p, fmt) => fileCache.has(fileKey(p, fmt)) && fileCache.get(fileKey(p, fmt)).done;
function getFile(p, fmt) {
  const k = fileKey(p, fmt), hit = fileCache.get(k);
  if (hit) return hit.job;
  const e = { done: false, job: null };
  e.job = (fmt === "pdf" ? buildPdf(p) : buildDocx(p)).then(b => { e.done = true; e.blob = b; return b; }).catch(err => { fileCache.delete(k); throw err; });
  fileCache.set(k, e);
  while (fileCache.size > 6) fileCache.delete(fileCache.keys().next().value);
  return e.job;
}
function sendDialog(p) {
  const s = { ...SEND_DEFAULT, ...(app.settings.send || {}) };
  showModal(`<form class="form dialog" id="sendForm" autocomplete="off">
    <h3 class="plain">Email the list</h3>
    <div class="field"><span class="lbl" id="sd-fmt">File</span><div class="seg" role="radiogroup" aria-labelledby="sd-fmt">${[["pdf", "PDF"], ["docx", "Word"]].map(([v, t]) => `<label><input type="radio" name="fmt" value="${v}" ${s.fmt === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></div>
    <div class="field"><label for="sd-subj">Subject</label><input data-sug="subject" id="sd-subj" name="subject" maxlength="200" value="${esc(sendFill(s.subject, p))}"></div>
    <div class="field"><label for="sd-msg">Message</label><textarea id="sd-msg" name="message" rows="6" maxlength="2000" dir="auto" placeholder="Write a message (optional)"></textarea></div>
    <p class="hint send-how" id="sendHow">${sendHowText(s.fmt)}</p>
    <div class="modal-actions"><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit" id="sendGo" disabled>Preparing…</button></div>
  </form>`);
  sendPrep(p, s.fmt);
}
/* can this browser put a file of this kind in the share menu? Chrome on Android shares PDFs but not Word files */
const SEND_MIME = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
/* some phones say they can share a Word file and then refuse when asked (Chrome on Android): once that happens, this phone saves it instead */
const LS_NODOCX = "accam-no-docx-share";
const noDocxShare = () => { try { return localStorage.getItem(LS_NODOCX) === "1"; } catch (e) { return false; } };
function canShareKind(fmt) {
  if (useHelper(fmt)) return true;
  if (fmt === "docx" && noDocxShare()) return false;
  try { return typeof File === "function" && !!navigator.canShare && navigator.canShare({ files: [new File(["x"], "x." + fmt, { type: SEND_MIME[fmt] })] }); } catch (e) { return false; }
}
const isTouch = () => { try { return matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } };
function sendHowText(fmt) {
  if (canShareKind(fmt)) return "This opens your phone's share menu with the file attached: pick Gmail, WhatsApp or any other app.";
  if (fmt === "docx" && canShareKind("pdf")) return "This phone can't attach Word files to the share menu (PDF can). Save & email puts the Word file in Downloads and opens an email: attach it there. To attach Word files straight away, get the helper app in Settings.";
  return "Sending with the file attached works from your phone. Here, Send saves the file and copies the message for you to paste.";
}
/* the file is built as soon as the dialog opens, so tapping Send shares it straight away (phones only open the share menu right after a tap) */
function sendPrep(p, fmt) {
  const key = fileKey(p, fmt);
  const how = document.getElementById("sendHow"); if (how) how.textContent = sendHowText(fmt);
  const go = document.getElementById("sendGo");
  const ready = () => { const g = document.getElementById("sendGo"); if (g && sendJob.key === key) { g.disabled = false; g.textContent = sendLabel(fmt); } };
  if (sendJob.key === key && sendJob.blob) { ready(); return; }
  if (go) { go.disabled = true; go.textContent = fmt === "pdf" ? "Preparing the PDF…" : "Preparing…"; }
  sendJob.key = key; sendJob.blob = null;
  sendJob.b64 = "";
  sendJob.wait = getFile(p, fmt).then(async b => { if (useHelper(fmt)) { const t = await blobB64(b); if (sendJob.key === key) sendJob.b64 = t; } if (sendJob.key === key) { sendJob.blob = b; ready(); } return b; })
    .catch(() => { if (sendJob.key === key) { sendJob.key = ""; const g = document.getElementById("sendGo"); if (g) g.textContent = "Couldn't build the file"; } });
}
/* WhatsApp: one tap. The file is built while the preview is open, so the tap goes straight to the share menu.
   Chrome on Android can't put a Word file in the share menu, so there it goes out as a PDF (or as Word through the helper app).
   A phone opens the share menu only within a few seconds of a tap: a tap while the file is still being built waits that long, then asks for one more tap */
const waFmt = () => { let f = (app.settings.send && app.settings.send.fmt) || "pdf"; if (f === "docx" && !useHelper("docx") && (isAndroid() || !canShareKind("docx"))) f = "pdf"; return f; };
const waSet = txt => { const btn = document.getElementById("waGo"), span = btn && btn.querySelector("span"); if (span) span.textContent = txt; return btn; };
function waReady(p, fmt) {
  return getFile(p, fmt).then(async b => {
    const hit = fileCache.get(fileKey(p, fmt));
    if (hit && useHelper(fmt) && !hit.b64) hit.b64 = await blobB64(b);
    return hit;
  });
}
function waPrep(p) { try { waReady(p, waFmt()).catch(() => {}); } catch (e) {} }
function waGoNow(p, fmt, hit, waited) {
  const name = fileBase(p) + (fmt === "pdf" ? ".pdf" : ".docx");
  waSet("WhatsApp");
  if (useHelper(fmt)) { location.href = helperUrl(name, SEND_MIME.docx, "", "", hit.b64); commitVer(p); return; }  // AC Cam List Send opens the share menu
  const file = typeof File === "function" ? new File([hit.blob], name, { type: SEND_MIME[fmt] }) : null;
  let can = false; try { can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
  if (!can) { saveFile(name, hit.blob).then(ok => { if (ok) { savedVer(p); toast("File saved. Attach it in WhatsApp."); } }); return; }
  navigator.share({ files: [file] }).then(() => savedVer(p, true)).catch(e => {
    if (e && e.name === "AbortError") return;  // the share menu was closed
    if (waited && e && e.name === "NotAllowedError") { waSet("Tap to send"); return; }  // the file took too long: the next tap sends it
    if (fmt === "docx") { try { localStorage.setItem(LS_NODOCX, "1"); } catch (x) {} waPrep(p); toast("This phone can't share Word files. Tap WhatsApp to send a PDF."); return; }
    toast("The share menu didn't open. Tap WhatsApp again.");
  });
}
function waSend(p) {
  const fmt = waFmt(), hit = fileCache.get(fileKey(p, fmt));
  if (hit && hit.blob && (!useHelper(fmt) || hit.b64)) { waGoNow(p, fmt, hit, false); return; }
  const t0 = Date.now(); waSet("Preparing…");
  waReady(p, fmt).then(h => {
    if (!document.getElementById("waGo")) return;
    if (Date.now() - t0 < 4000) waGoNow(p, fmt, h, true); else waSet("Tap to send");
  }).catch(() => { waSet("WhatsApp"); toast("Couldn't build the file. Try again."); });
}
const sendLabel = fmt => canShareKind(fmt) ? "Send…" : isTouch() ? "Save & email" : "Save file";
async function sendNow(p, f) {
  const fmt = f.elements.fmt.value || "pdf", subject = f.elements.subject.value.trim(), message = f.elements.message.value;
  app.settings.send = { subject: sendUnfill(subject, p), fmt }; touchSettings();
  const blob = sendJob.blob; if (!blob) return;
  const name = fileBase(p) + (fmt === "pdf" ? ".pdf" : ".docx");
  if (useHelper(fmt) && sendJob.b64) {  // AC Cam List Send opens the share menu with the Word file attached
    location.href = helperUrl(name, SEND_MIME.docx, subject, message, sendJob.b64);
    closeModal(); commitVer(p); toast("Opening the share menu…"); buzz("done");
    return;
  }
  const file = typeof File === "function" ? new File([blob], name, { type: blob.type || (fmt === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document") }) : null;
  let can = false; try { can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })) && !(fmt === "docx" && noDocxShare()); } catch (e) {}
  if (can) {
    try { await navigator.share({ files: [file], title: subject, text: message }); closeModal(); savedVer(p, true); }
    catch (e) {
      if (e && e.name === "AbortError") return;  // you closed the share menu
      if (fmt === "docx") {  // the phone won't attach Word files: remember it, and offer to save it instead (the next tap)
        try { localStorage.setItem(LS_NODOCX, "1"); } catch (x) {}
        const how = document.getElementById("sendHow"), go = document.getElementById("sendGo");
        if (how) { how.textContent = sendHowText("docx"); how.classList.add("warn"); }
        if (go) go.textContent = sendLabel("docx");
        return;
      }
      toast("The share menu didn't open. Try again.");
    }
    return;
  }
  // no sharing for this file here: save it, copy the message, and on a phone open an email with the subject and message filled in
  closeModal();
  try { await navigator.clipboard.writeText(subject + "\n\n" + message); } catch (e) {}
  if (await saveFile(name, blob)) savedVer(p);
  if (isTouch()) {
    setTimeout(() => { location.href = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(message); }, 700);
    toast(`${fmt === "docx" ? "Word file" : "PDF"} saved. Attach it to the email that opens.`);
  } else toast("File saved, and the message copied for your email.");
}
window.addEventListener("resize", fitPreview);
/* the dates bar (Shoot · Prep) stays one line (Ofir, 24.11): when it doesn't fit (a narrow phone, large text), a little tighter and smaller, nothing cut */
function fitDates() {
  document.querySelectorAll(".pdates1").forEach(b => { b.classList.remove("tight");
    if (b.scrollWidth > b.clientWidth + 1 || [...b.querySelectorAll(".pd1-t")].some(t => t.scrollWidth > t.clientWidth + 1)) b.classList.add("tight"); });
}
window.addEventListener("resize", domSoon);
/* the PDF helpers, from the CDN with their fingerprints (integrity): a changed file is refused. Loaded with CORS, so the service
   worker can keep them for offline use */
const CDN = "https://cdnjs.cloudflare.com/ajax/libs/";
const PDF_LIBS = [["html2canvas", "html2canvas/1.4.1/html2canvas.min.js", "sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H"],
  ["jspdf", "jspdf/2.5.1/jspdf.umd.min.js", "sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk"]];
function loadScript(src, integrity) { return new Promise((res, rej) => { const s = document.createElement("script"); if (integrity) { s.integrity = integrity; s.crossOrigin = "anonymous"; } s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error("offline")); }; document.head.appendChild(s); }); }
async function pdfLibs() { for (const [g, path, sri] of PDF_LIBS) if (!window[g]) await loadScript(CDN + path, sri); }
// the first PDF needs the helpers from the internet; after that they're kept on the phone
const pdfFail = () => toast(typeof navigator !== "undefined" && navigator.onLine === false ? "The first PDF needs an internet connection. Word and Text work offline." : "The PDF couldn't be built here. Use Word or Text.");
/* where the pages end. A page ends between sections: a section that won't fit in what's left of the page starts the next one,
   so a section is never split, unless it is longer than a whole page (then it ends at a row). Before the first section, the details. */
function pageEnds(node, usable) {
  const top0 = node.getBoundingClientRect().top, H = node.scrollHeight, bot = el => el.getBoundingClientRect().bottom - top0;
  const secs = [...node.querySelectorAll(".cl-band, .cl-sec")].filter(el => !el.parentElement.closest(".cl-band")), cuts = [];   // a band of side-by-side sections is one block
  for (const el of node.querySelectorAll("[data-break]")) if (!el.closest(".cl-sec")) cuts.push(bot(el));
  for (const sc of secs) {
    cuts.push(bot(sc));
    if (sc.offsetHeight > usable) {   // too long for one page: it may end at a row (in two columns, where no row of the other column is cut)
      const rs = [...sc.querySelectorAll("[data-break]")].map(r => { const q = r.getBoundingClientRect(); return [q.top - top0, q.bottom - top0]; });
      for (const [, b] of rs) if (!rs.some(([t, b2]) => t < b - .5 && b2 > b + .5)) cuts.push(b);
    }
  }
  if (!secs.length) for (const el of node.querySelectorAll("[data-break]")) cuts.push(bot(el));
  cuts.sort((a, b) => a - b);
  const ends = [];
  for (let start = 0; start < H - 1;) {
    const limit = start + usable;
    if (limit >= H) { ends.push(H); break; }
    let best = start;
    for (const c of cuts) if (c > start + 40 && c <= limit) best = c;
    if (best === start) best = limit;
    ends.push(best); start = best;
  }
  return ends;
}
/* Format 3, as a newspaper: the sections measured in a column, then laid out page by page. Each page takes, in order, what fits
   in its left column, then in its right one; a section never cut (one taller than a whole column has one to itself). When the
   rest fits in the page's two columns, it is shared so the columns end about level. Returns [{L: [ids], R: [ids]}, ...] */
function flowPlan(p) { try { return flowPlan0(p); } catch (e) { return null; } }   // nowhere to measure (no page): the sections side by side
function flowPlan0(p) {
  if (typeof document === "undefined" || !document.body) return null;
  const mk = html => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;background:#fff;visibility:hidden"; d.innerHTML = html; document.body.appendChild(d); return d; };
  const host = mk(exportHtmlClean(p, { pdf: true, measure: true })), head = mk(`<div style="box-sizing:border-box;width:794px;padding:0 56px">${cleanTitleHtml(p, "Page 9 of 9")}</div>`);
  try {
    const band = host.querySelector(".cl-band"); if (!band) return null;
    const col = band.firstElementChild, secs = [...col.querySelectorAll(":scope > .cl-sec")];
    if (secs.length < 2) return null;
    const top0 = band.getBoundingClientRect().top, y0 = top0 - host.firstElementChild.getBoundingClientRect().top;
    const tops = secs.map(el => el.getBoundingClientRect().top - top0), end = col.getBoundingClientRect().bottom - top0;
    const items = secs.map((el, i) => ({ id: el.dataset.sec, h: (i + 1 < secs.length ? tops[i + 1] : end) - tops[i] }));
    const usable = 1123 - (40 + head.firstElementChild.offsetHeight + 10) - PG_BOTTOM, SLACK = 14;
    const pages = []; let i = 0, cap = usable - y0 - SLACK;
    while (i < items.length) {
      const rest = items.slice(i), sum = a => a.reduce((t, x) => t + x.h, 0);
      // what's left fits in this page's two columns: share it out, level
      let best = null;
      for (let k = 1; k <= rest.length; k++) { const a = sum(rest.slice(0, k)), b = sum(rest.slice(k)); if (a <= cap && b <= cap && (!best || Math.max(a, b) < best.m)) best = { k, m: Math.max(a, b) }; }
      if (best) { pages.push({ L: rest.slice(0, best.k).map(x => x.id), R: rest.slice(best.k).map(x => x.id) }); break; }
      const fill = () => { const out = []; let t = 0; while (i < items.length && t + items[i].h <= cap) { t += items[i].h; out.push(items[i++].id); } return out; };
      let L = fill();
      if (!L.length && !pages.length && cap < usable - SLACK) { pages.push({ L: [], R: [] }); cap = usable - SLACK; continue; }   // nothing fits under the details: start on page 2
      if (!L.length) L = [items[i++].id];   // taller than a column: it has the column to itself
      let R = fill(); if (!R.length && i < items.length && items[i].h > cap) R = [items[i++].id];
      pages.push({ L, R }); cap = usable - SLACK;
    }
    return pages.filter(pg => pg.L.length || pg.R.length);
  } finally { host.remove(); head.remove(); }
}
/* how many pages the PDF comes to (the preview says it) */
function pagePlan(p) {
  const clean = layoutOf() === "clean";
  const mk = html => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;background:#fff;visibility:hidden"; d.innerHTML = html; document.body.appendChild(d); return d; };
  const host = mk(exportHtml(p, { pdf: true })), head = clean ? mk(`<div style="box-sizing:border-box;width:794px;padding:0 56px">${cleanTitleHtml(p, "Page 9 of 9")}</div>`) : null;
  try {
    const TOP = 40, BOTTOM = clean ? PG_BOTTOM : 44, headH = head ? head.firstElementChild.offsetHeight : 0, bodyTop = clean ? TOP + headH + 10 : TOP;
    return { ends: pageEnds(host.firstElementChild, 1123 - bodyTop - BOTTOM), H: host.firstElementChild.scrollHeight };
  } finally { host.remove(); head?.remove(); }
}
const pageCount = p => pagePlan(p).ends.length;
/* the preview shows where the printed pages end: a dashed line with "Page 2" … across the paper, and the count by the title */
function pvPages(p) {
  const el = document.getElementById("pvPages"), paper = document.querySelector("#preview .pv-paper"); if (!el || !paper) return;
  paper.querySelectorAll(".pv-brk").forEach(x => x.remove());
  const pr = docPair(p);
  if (pr) {   // both units: each one's pages, the count of the two
    let total = 0; const docs = [...paper.querySelectorAll(":scope > .pv-u > *")];
    pr.forEach((u, i) => { if (docs[i]) total += pvPagesOf(u, docs[i], paper); });
    el.textContent = total ? `${total} page${total === 1 ? "" : "s"}` : ""; return;
  }
  const n = pvPagesOf(p, paper.firstElementChild, paper); el.textContent = n ? `${n} page${n === 1 ? "" : "s"}` : "";
}
function pvPagesOf(p, doc, paper) {
  try {
    const { ends, H } = pagePlan(p), n = ends.length;
    const cr = doc.querySelector(".cl-credit"), dr0 = doc.getBoundingClientRect(), k0 = dr0.height / (doc.offsetHeight || 1) || 1, extra = cr ? cr.getBoundingClientRect().height / k0 + 28 : 0;   // the preview's "Generated by" at the end (the PDF has it in each page's foot)
    const off = doc.offsetTop + doc.scrollHeight - extra - H;   // the preview has the title over the body; the PDF prints it in each page's header
    // a band across the paper where each new page starts, put in between the blocks, so it covers nothing; a cut inside a
    // two-column block (a section longer than a page) gets a line over the paper instead
    const dr = doc.getBoundingClientRect(), k = dr.height / (doc.offsetHeight || 1) || 1, lift = doc.scrollHeight - extra - H;   // the paper is shown shrunk
    const blocks = [...doc.querySelectorAll(".cl-band, .cl-sec, [data-break]:not(.cl-credit)")], y = el => (el.getBoundingClientRect().top - dr.top) / k - lift;
    const at = ends.slice(0, -1).map(e => blocks.find(el => y(el) >= e - 3));
    let shift = 0;
    ends.slice(0, -1).forEach((e, i) => {
      const b = document.createElement("div"), el = at[i]; b.innerHTML = `<span>Page ${i + 2} starts here</span>`;
      if (el && !el.parentElement.closest(".cl-band")) { b.className = "pv-brk pv-brk-in"; el.before(b); shift += b.offsetHeight; }
      else { b.className = "pv-brk"; b.style.top = off + e + shift + 12 + "px"; paper.appendChild(b); }
    });
    return n;
  } catch (e) { return 0; }
}
async function buildPdf(p) {
  const pr = docPair(p); if (!pr) return buildPdf1(p);
  let pdf = null; for (const u of pr) pdf = await buildPdf1(u, pdf);   // the 2nd unit from a new page, its pages counted on their own
  return pdf.output("blob");
}
async function buildPdf1(p, into) {
  await pdfLibs();
  const clean = layoutOf() === "clean";
  const mk = html => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;background:#fff"; d.innerHTML = html; document.body.appendChild(d); return d; };
  const host = mk(exportHtml(p, { pdf: true }));
  // the clean layout repeats its title line at the top of every page: "Mizrahi (1 out of 3)" … "Camera List"
  const stamp = verStamp(), head = clean ? mk(`<div style="box-sizing:border-box;width:794px;padding:0 56px;background:#fff">${cleanTitleHtml(p, "Page 9 of 9", stamp)}</div>`) : null;
  try {
    const node = host.firstElementChild;
    const PAGE_PX = 1123, TOP = 40, BOTTOM = clean ? PG_BOTTOM : 44, headH = head ? head.firstElementChild.offsetHeight : 0, credit = clean ? await creditImage().catch(() => null) : null;
    const bodyTop = clean ? TOP + headH + 10 : TOP, USABLE = PAGE_PX - bodyTop - BOTTOM, H = node.scrollHeight;
    const SCALE = Math.min(2, Math.sqrt(14e6 / (794 * Math.max(H, 1))));  // stay under mobile canvas limits
    const canvas = await window.html2canvas(node, { scale: SCALE, backgroundColor: "#ffffff" });
    const ends = pageEnds(node, USABLE);
    const pdf = into || new window.jspdf.jsPDF({ unit: "pt", format: "a4" });
    const pw = pdf.internal.pageSize.getWidth(), k = pw / 794, n = ends.length, logo = docLogo(), lb = logoBox(logo);
    let s0 = 0;
    // the user's logo, where it was put, as see-through as set; in front of the text, or behind it (blended in under the type, so the type stays black)
    const op = logoOpacity(logo), behind = logoBehind(logo), lf = lb ? await logoFaded(logo, op) : null;
    const under = (cv, top, sc) => { if (!lf || !behind) return; const x = cv.getContext("2d"); x.globalAlpha = op; x.globalCompositeOperation = "multiply"; x.drawImage(lf.im, lb.x * sc, (lb.y - top) * sc, lb.w * sc, lb.h * sc); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; };
    const putLogo = () => lf && pdf.addImage(lf.url, op < 1 || /^data:image\/png/.test(logo.data) ? "PNG" : "JPEG", lb.x * k, lb.y * k, lb.w * k, lb.h * k);
    for (let i = 0; i < n; i++) {
      const e = ends[i], h = e - s0, c2 = document.createElement("canvas");
      c2.width = canvas.width; c2.height = Math.max(1, Math.round(h * SCALE));
      const ctx = c2.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c2.width, c2.height);
      ctx.drawImage(canvas, 0, Math.round(s0 * SCALE), canvas.width, c2.height, 0, 0, canvas.width, c2.height);
      under(c2, bodyTop, SCALE);
      if (i || into) pdf.addPage();
      if (behind) putLogo();   // in the margins, where no part of the page is drawn over it
      if (head) {
        head.firstElementChild.innerHTML = cleanTitleHtml(p, `Page ${i + 1} of ${n}`, stamp);
        const hc = await window.html2canvas(head.firstElementChild, { scale: 2, backgroundColor: "#ffffff" });
        under(hc, TOP, 2);
        pdf.addImage(hc.toDataURL("image/jpeg", 0.92), "JPEG", 0, TOP * k, pw, head.firstElementChild.offsetHeight * k);
      }
      pdf.addImage(c2.toDataURL("image/jpeg", 0.92), "JPEG", 0, bodyTop * k, pw, h * k);
      if (!behind) putLogo();
      if (credit) pdf.addImage(credit.data, "PNG", (794 - credit.w) / 2 * k, (PAGE_PX - 14 - credit.h) * k, credit.w * k, credit.h * k);   // "Generated by", at the foot of the page, in the middle
      s0 = e;
    }
    return into === undefined ? pdf.output("blob") : pdf;
  } finally { host.remove(); head?.remove(); }
}
let DL;
async function saveFile(filename, data) {
  if (DL === undefined) { try { DL = window.claude && typeof window.claude.use === "function" ? await window.claude.use("downloads") : null; } catch (e) { DL = null; } }
  if (!DL) {  // nowhere to save here: the text goes to the clipboard instead
    if (/\.txt$/.test(filename) && typeof data === "string") { copyText(data); return false; }
    toast("Files can't be saved in this view. Try Text."); return false;
  }
  try { await DL.save({ filename, data }); return true; }
  catch (e) {
    if (e && e.code === "declined") return false;
    toast(e && e.code === "rate_limited" ? "A download prompt is already open." : "The file couldn't be saved here. Try again, or Send it.");
    return false;
  }
}
function copyText(text, done) {
  const fallback = () => {
    const box = document.getElementById("copyFallback");
    if (!box) return;
    box.innerHTML = `<div class="field" style="padding-bottom:12px"><label for="copyArea">Copy this text</label><textarea class="copybox" id="copyArea" readonly></textarea></div>`;
    const ta = document.getElementById("copyArea"); ta.value = text; ta.focus(); ta.select();
  };
  try { navigator.clipboard.writeText(text).then(() => done ? done() : toast("List copied"), fallback); } catch (e) { fallback(); }
}

/* ---------- events ---------- */
function kidRef(p, ref) { const [lid, kid] = ref.split("|"); const l = p.items[lid]; const c = l && (l.children || []).find(k => k.id === kid); return { l, c }; }
function rerenderKeepScroll() { const y = window.scrollY; render(); window.scrollTo(0, y); }
/* press and hold (a production card): a menu instead of opening it */
const lp = { t: 0, h: 0, x: 0, y: 0, el: null, fired: false };
/* how it feels: a moment into the press the card sinks a little, as it is held; when the menu comes it springs back, with one soft tick */
const lpCard = el => el && el.closest && el.closest(".prod-card");
function lpRelease() { clearTimeout(lp.t); clearTimeout(lp.h); const c = lpCard(lp.el); if (c) c.classList.remove("lp-hold"); lp.el = null; }
function longPress(el) {
  const c = lpCard(el); if (c) { c.classList.remove("lp-hold"); replay(c, "lp-pop"); }
  buzz("hold");
  if (el.dataset.lp === "prod" && !app.sel) prodMenu(el.dataset.id);
}
document.addEventListener("pointerdown", e => {
  lp.fired = false; lpRelease();
  const el = e.target.closest && e.target.closest("[data-lp]");
  if (!el || e.button > 0 || app.sel) return;
  lp.el = el; lp.x = e.clientX; lp.y = e.clientY;
  lp.h = setTimeout(() => { const c = lpCard(lp.el); if (c && lp.el === el) c.classList.add("lp-hold"); }, 120);   // not on a quick tap or the start of a scroll
  lp.t = setTimeout(() => { if (lp.el === el && el.isConnected) { lp.fired = true; lpRelease(); longPress(el); } }, 480);
});
document.addEventListener("pointermove", e => { if (lp.el && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) lpRelease(); });
for (const t of ["pointerup", "pointercancel", "scroll"]) document.addEventListener(t, lpRelease, true);
document.addEventListener("contextmenu", e => {
  const el = e.target.closest && e.target.closest("[data-lp]"); if (!el || app.sel) return;
  e.preventDefault();
  if (!lp.fired) { clearTimeout(lp.t); lp.el = null; lp.fired = true; longPress(el); }
});
document.addEventListener("click", e => {
  if (lp.fired && e.target.closest && e.target.closest("[data-lp]")) { lp.fired = false; e.preventDefault(); return; }
  const b = e.target.closest("[data-act]");
  if (mcOpen && !(e.target.closest && e.target.closest(".mc-panel, [data-act='mc-open']"))) mcClose();
  if (txPop && !(e.target.closest && e.target.closest("#txPop, .q-sets"))) txClose();   // the wireless set's little drawer: a tap anywhere else closes it
  if (!b || b.disabled) return;
  const act = b.dataset.act, id = b.dataset.id, f = b.dataset.f;
  buzz("tap");
  if (act === "mfr-toggle") {  // a manufacturer heading: close or open it (not when its drag handle was tapped)
    if (e.target.closest("[data-drag]")) return;
    const m = app.settings.closedBrands || (app.settings.closedBrands = {}), k = b.dataset.k;
    if (m[k]) delete m[k]; else m[k] = true;
    touchSettings(); rerenderKeepScroll();
    return;
  }
  const p = cur();
  switch (act) {
    case "home": closePreview(); closeModal(); app.view = "home"; app.pid = null; app.editing = null; app.dupFrom = null; app.lq = ""; app.fq = ""; render(); window.scrollTo(0, 0); break;
    case "settings": if (app.view === "settings") { histPop(); break; } /* a second tap closes it: back to where you were */ closePreview(); closeModal(); app.setFrom = null; app.view = "settings"; app.adminSay = ""; render(); window.scrollTo(0, 0); adminCheck(false); break;
    case "theme": cycleTheme(); break;
    case "acct-in": if (window.AC_AUTH) window.AC_AUTH.signIn().catch(err => { console.warn(err); toast("Sign-in didn't go through. Try again."); }); break;
    case "acct-out": if (!window.AC_AUTH) break;
      // signing out clears this phone's copy: not while a change is still on its way to the account
      if (dirty.size || timers.size) { for (const x of [...timers.keys()]) { clearTimeout(timers.get(x)); flush(x); } toast("Some changes haven't reached your account yet. Connect to the internet, then sign out again."); break; }
      window.AC_AUTH.signOut(); break;
    case "browse": { const hid = b.dataset.house; if (!houseById(hid)) break; closeModal(); app.settings.catHouse = hid; touchSettings();
      app.browseP = { id: "browse", browse: true, name: "", houseId: hid, items: {} }; app.view = "browse"; app.tab = "add"; app.q = ""; app.cat = "all"; render(); window.scrollTo(0, 0); break; }
    case "rules-open": closePreview(); closeModal(); app.rulesTo = b.dataset.to === "clash" ? "clash" : "pkg"; app.view = "rules"; render(); window.scrollTo(0, 0); break;
    case "browse-new": app.formFor = null; app.dupFrom = null; app.formHouse = b.dataset.house; app.view = "form"; render(); app.formHouse = ""; window.scrollTo(0, 0); document.getElementById("f-name")?.focus(); break;
    case "new": app.formFor = null; app.dupFrom = null; app.view = "form"; render(); window.scrollTo(0, 0); document.getElementById("f-name")?.focus(); break;
    case "open": {
      const keep = b.dataset.keep === "1" && app.pid === id;
      app.pid = id; app.view = "production"; app.editing = null; app.dupFrom = null; app.setFrom = null;
      if (!keep) { app.editCat = false; app.tab = totals(cur() || { items: {} }).lines ? "list" : "add"; app.q = ""; app.lq = ""; app.fq = ""; app.cat = "all"; }
      render(); window.scrollTo(0, 0); break;
    }
    case "edit": app.formFor = app.pid; app.dupFrom = null; app.view = "form"; render(); window.scrollTo(0, 0); break;
    case "pick-house": {
      const wrap = document.getElementById("housePick");
      wrap.dataset.value = b.dataset.house;
      wrap.querySelectorAll(".house-opt").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      houseTheme(b.dataset.house);
      const err = document.getElementById("houseErr"); if (err) err.hidden = true;
      break;
    }
    /* the production's details panel under its name */
    case "pinfo": {
      const on = !app.open.has("prodfacts");
      if (on) app.open.add("prodfacts"); else app.open.delete("prodfacts");
      document.getElementById("pinfo")?.classList.toggle("open", on);
      document.querySelectorAll('[data-act="pinfo"]').forEach(x => x.setAttribute("aria-expanded", String(on)));
      break;
    }
    /* home: press-and-hold menu and selecting several */
    case "pm-dup": closeModal(); startDuplicate(id); break;
    case "pm-edit": closeModal(); app.pid = id; app.formFor = id; app.dupFrom = null; app.view = "form"; render(); window.scrollTo(0, 0); break;
    case "cam-open": app.camOpen = p.id; app.camAnim = true; rerenderKeepScroll(); app.camAnim = false; break;   // the button opens into the cameras: A and +
    case "cam-close": app.camOpen = null; rerenderKeepScroll(); break;
    case "cam-sw": if (id !== camActive(p)) { camSwitch(p, id); rerenderKeepScroll(); toast(`Camera ${id} list`); } break;
    case "cam-add": { const k = camAdd(p); if (!k) { toast("Up to 8 cameras."); break; } const from = camActive(p); camSwitch(p, k); rerenderKeepScroll(); camKitDialog(p, from); break; }
    case "cam-rm": {
      const k = camActive(p), n = Object.keys(p.items).length;
      if (n && !b.classList.contains("armed")) { b.classList.add("armed"); toast(`Tap the bin again to remove camera ${k} and its ${n} line${n === 1 ? "" : "s"}.`); setTimeout(() => b.classList.remove("armed"), 3000); break; }
      const keep = JSON.stringify({ items: p.items, cams: p.cams, cam: p.cam, camKeys: p.camKeys });
      camRemove(p, k); rerenderKeepScroll();
      undoable("Removed", "camera " + k, () => { const o = JSON.parse(keep); Object.assign(p, o); touch(p); rerenderKeepScroll(); }); break;
    }
    case "ck-dec": case "ck-inc": { const r = b.closest(".ck-row"), inp = r && r.querySelector("input[type=number]"); if (!inp) break; inp.value = Math.max(1, Math.min(99, (+inp.value || 1) + (act === "ck-inc" ? 1 : -1))); break; }
    case "ck-ok": {
      const m = b.closest(".ck-sheet"); if (!m) break;
      for (const r of m.querySelectorAll(".ck-row")) { const on = r.querySelector("input[type=checkbox]").checked, q = +r.querySelector("input[type=number]").value || 1; if (!on) continue;
        const src = camItems(p, m.dataset.from)[r.dataset.id]; if (!src) continue; p.items[r.dataset.id] = { ...JSON.parse(JSON.stringify(src)), qty: q, auto: 0, autoWhy: undefined }; }
      applyDefaults(p); touch(p); closeModal(); rerenderKeepScroll(); toast(`Camera ${camActive(p)}: ready to edit`); break;
    }
    case "ck-skip": closeModal(); toast(`Camera ${camActive(p)}: an empty list`); break;
    case "unit-sw": if (findProd(id) && id !== app.pid) { app.pid = id; app.editing = null; rerenderKeepScroll(); toast(findProd(id).mainOf ? "2nd Unit list" : "Main Unit list"); } break;
    case "cpf-open": cpfOpen(cur(), b.dataset.from || ""); break;
    case "cpf-src": if (app.cpf) { app.cpf.from = b.dataset.id || ""; const sp = findProd(app.cpf.from); app.cpf.cam = !sp ? "" : b.dataset.cam !== undefined && multicam(sp) ? b.dataset.cam || cpfCamPick(findProd(app.cpf.to), sp) : ""; cpfRender(); } break;
    case "cpf-cam": if (app.cpf) { app.cpf.cam = b.dataset.v; cpfRender(); } break;
    case "cpf-mode": if (app.cpf) { app.cpf.mode = b.dataset.v; document.querySelectorAll('[data-act="cpf-mode"]').forEach(x => x.setAttribute("aria-pressed", String(x === b))); } break;
    case "cpf-go": cpfGo(); break;
    case "u2-pull": {
      // the 2nd Unit's list takes the Main Unit's: straight in when it is empty, otherwise add what is missing or replace it all
      const q = findProd(id), m = q && findProd(q.mainOf); if (!q || !m) break;
      const nq = Object.keys(q.items || {}).length, nm = Object.keys(m.items || {}).length, mode = b.dataset.mode;
      if (!mode && nq) {
        const missing = Object.keys(m.items).filter(k => !q.items[k]).length;
        showModal(`<div class="sheet"><h3 class="plain">Copy from the Main Unit</h3><p class="hint">The Main Unit has ${nm} item${nm === 1 ? "" : "s"}; this list has ${nq}. ${missing ? `${missing} of the Main Unit's ${missing === 1 ? "is" : "are"} not on this list yet.` : "Everything on the Main Unit's list is already here."}</p>
          <div class="sheet-acts">${missing ? `<button class="btn primary" type="button" data-act="u2-pull" data-id="${esc(q.id)}" data-mode="add">Add what's missing (${missing})</button>` : ""}<button class="btn${missing ? "" : " primary"}" type="button" data-act="u2-pull" data-id="${esc(q.id)}" data-mode="replace">Replace this list</button><button class="btn ghost" type="button" data-act="modal-close">Cancel</button></div></div>`);
        break;
      }
      closeModal();
      const it = JSON.stringify(q.items || {}), ck = JSON.stringify(q.clashOk || {}); 
      if (mode === "add") { for (const k of Object.keys(m.items)) if (!q.items[k]) q.items[k] = clone(m.items[k]); }
      else { q.items = clone(m.items); applyDefaults(q); }
      touch(q); rerenderKeepScroll();
      undoable(mode === "add" ? "Added" : "Copied", "the Main Unit's gear", () => { q.items = JSON.parse(it); q.clashOk = JSON.parse(ck); touch(q); rerenderKeepScroll(); });
      break;
    }
    case "u2-copy": case "u2-empty": {
      const m = findProd(id), q = unit2Of(m); closeModal(); if (!m || !q) break;
      if (act === "u2-copy") { q.items = clone(m.items); applyDefaults(q); touch(q); }
      app.pid = q.id; app.tab = "list"; render(); window.scrollTo(0, 0);
      toast(act === "u2-copy" ? `2nd Unit list: a copy of the main list (${totals(q).lines} items)` : "2nd Unit list: empty");
      break;
    }
    case "back": closePreview(); closeModal(); histPop(); break;
    case "archive": closeModal(); app.sel = null; app.view = "archive"; render(); window.scrollTo(0, 0); break;
    case "mcalc": closeModal(); mcOpen = null; app.view = "mcalc"; render(); window.scrollTo(0, 0); break;
    case "tools": closePreview(); closeModal(); app.view = "tools"; render(); window.scrollTo(0, 0); break;
    case "favs": closeModal(); app.view = "favs"; app.openList = null; app.fq = ""; render(); window.scrollTo(0, 0); break;
    case "fav-house": if (app.settings.favHouse !== b.dataset.house) { app.settings.favHouse = b.dataset.house; touchSettings(); app.openList = null; render(); } break;
    case "list-start": {  // a saved list, outside a production: a new production of its rental house, started from it
      const L = savedLists().find(x => x.id === id); if (!L) break;
      closeModal(); app.formFor = null; app.dupFrom = null; app.formHouse = L.houseId; app.view = "form"; render(); app.formHouse = "";
      const st = document.getElementById("f-start"); if (st) st.value = L.id;
      window.scrollTo(0, 0); document.getElementById("f-name")?.focus(); break;
    }
    case "cams": closeModal(); app.view = "cams"; app.camCmp = false; render(); window.scrollTo(0, 0); break;
    case "lenscard": closeModal(); app.view = "lenscard"; render(); window.scrollTo(0, 0); break;
    case "prep": closeModal(); app.view = "prep"; app.pcNote = null; render(); window.scrollTo(0, 0); break;
    case "pc-tab": app.pcTab = b.dataset.v; app.pcNote = null; app.pcAtt = false; render(); break;
    case "pc-unit": if (findProd(b.dataset.id)) { app.settings.pcList = b.dataset.id; app.pcNote = null; touchSettings(); rerenderKeepScroll(); } break;
    case "pc-ok": pcToggle(b.dataset.id); break;
    case "pc-note": app.pcNote = app.pcNote === b.dataset.id ? null : b.dataset.id; rerenderKeepScroll(); if (app.pcNote) { const t = document.querySelector(".pc-note-in"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } } break;
    case "pc-note-done": app.pcNote = null; rerenderKeepScroll(); break;
    case "pc-hide": app.settings.pcHide = !app.settings.pcHide; touchSettings(); rerenderKeepScroll(); break;
    case "pc-att": app.pcAtt = !app.pcAtt; app.pcNote = null; rerenderKeepScroll(); break;
    case "pc-add": pcAdd(); break;
    case "pc-do": { const p = pcCur(), d = pcData(p), t = d.todo.find(x => x.id === b.dataset.id); if (!t) break; t.done = !t.done; buzz(t.done ? "tick" : "tap"); pcSave(p); rerenderKeepScroll(); break; }
    case "pc-reset": { const p = pcCur(), list = pcData(p).todo, was = list.filter(x => x.done); if (!was.length) break;
      was.forEach(x => { x.done = false; }); pcSave(p); rerenderKeepScroll();
      undoable("Reset", "the checklist", () => { was.forEach(x => { x.done = true; }); pcSave(p); rerenderKeepScroll(); }); break; }
    case "pc-clear": { const p = pcCur(), list = pcData(p).todo, was = list.splice(0); if (!was.length) break;
      pcSave(p); rerenderKeepScroll();
      undoable("Deleted", "the list", () => { list.unshift(...was); pcSave(p); rerenderKeepScroll(); }); break; }
    case "pc-del": { const p = pcCur(), d = pcData(p), i = d.todo.findIndex(x => x.id === b.dataset.id); if (i < 0) break;
      const [t] = d.todo.splice(i, 1); pcSave(p); rerenderKeepScroll(); undoable("Deleted", `"${t.t.slice(0, 24)}"`, () => { const dd = pcData(pcCur()); dd.todo.splice(Math.min(i, dd.todo.length), 0, t); pcSave(pcCur()); rerenderKeepScroll(); }); break; }
    case "lc-opt": { const o = lcOpts(); o[b.dataset.k] = b.dataset.v; touchSettings(); if (!lcUpdate()) rerenderKeepScroll(); break; }
    case "lc-add": { const i = document.getElementById("lc-add"), c = document.getElementById("lc-addcf"), nm = i && i.value.trim(); if (!nm) { i && i.focus(); break; }
      lcOwn().items[uid("own-")] = { qty: 1, name: nm.slice(0, 120), custom: true, cf: c ? c.value.trim().slice(0, 12) : "" }; lcPdfMade = null; touchSettings(); rerenderKeepScroll(); document.getElementById("lc-add")?.focus(); break; }
    case "lc-del": delete lcOwn().items[b.dataset.id]; lcPdfMade = null; touchSettings(); rerenderKeepScroll(); break;
    case "lc-k1": lcShowK(lcSetK(1)); setTimeout(() => lcPdfPrep(lcCur()), 400); break;
    case "lc-k": lcShowK(lcSetK(lcStepK(lcK(), +b.dataset.v))); setTimeout(() => lcPdfPrep(lcCur()), 400); break;
    case "lc-zoom": { app.lcZi = Math.max(0, Math.min(LC_Z.length - 1, (app.lcZi | 0) + (+b.dataset.v))); const z = lcZ(), pv = document.querySelector(".lc-prev");
      if (pv) { pv.classList.toggle("zoom", z > 1); lcShowK(lcK()); }
      const zl = document.getElementById("lc-zl"); if (zl) zl.textContent = z + "×";
      for (const x of document.querySelectorAll('[data-act="lc-zoom"]')) x.disabled = x.dataset.v < 0 ? app.lcZi <= 0 : app.lcZi >= LC_Z.length - 1;
      break; }
    case "lc-save": lcPdfGo(b, false); break;
    case "lc-share": lcPdfGo(b, true); break;
    case "cam-sel": app.camK = b.dataset.k; app.camU = undefined; app.camCmp = false; rerenderKeepScroll(); break;
    case "cam-u": { const w = !!b.dataset.v, l = camsOf(p); app.camU = w; app.camK = (l.find(x => !!x.u2 === w) || {}).k || app.camK; app.camCmp = false; rerenderKeepScroll(); break; }
    case "cam-fold": app.camFold = !app.camFold; if (app.camFold) app.camFoldOrder = mcLists().map(x => x.id); rerenderKeepScroll(); break;
    case "cam-add": { const list = camsOf(p); if (list.length >= 8) break; const c = camNew(list, ""); c.man = 1; if (b.dataset.u) c.u2 = 1; list.push(c); if (!p.browse) camAutoFill(p); app.camK = c.k; app.camU = undefined; app.camCmp = false; camSave(p); render(); camPicker("cam"); break; }
    case "cam-src": camSrcToggle(id); app.camK = null; app.camU = undefined; app.camCmp = false; rerenderKeepScroll(); break;
    case "cam-unit": { const c = camSel(p); if (!c) break; if (b.dataset.v) c.u2 = 1; else delete c.u2; app.camK = c.k; app.camU = undefined; camSave(p); rerenderKeepScroll(); camPicker("letter"); break; }
    case "cam-del": {
      closeModal(); const list = camsOf(p), c = camSel(p); if (!c) break;
      // the next camera of the same unit takes its place (the page stays on that unit)
      const i = list.indexOf(c), two = camTwo(p); list.splice(i, 1); const same = two ? list.filter(x => !!x.u2 === !!c.u2) : list;
      app.camK = (same.find(x => list.indexOf(x) >= i) || same[same.length - 1] || list[Math.min(i, list.length - 1)] || {}).k; app.camU = two ? !!c.u2 : undefined; camSave(p); rerenderKeepScroll();
      undoable("Removed", `camera ${c.L}`, () => { list.splice(Math.min(i, list.length), 0, c); app.camK = c.k; app.camU = undefined; camSave(p); rerenderKeepScroll(); });
      break;
    }
    case "cam-cmp": app.camCmp = !app.camCmp; rerenderKeepScroll(); break;
    case "cam-col": { const c = camSel(p); if (c) { c.col = b.dataset.v; camSave(p); rerenderKeepScroll(); if (document.getElementById("modal")) camPicker("letter"); } break; }
    case "cam-pick": camPicker(b.dataset.k); break;
    case "cam-set": { const c = camSel(p); if (!c) break; camSetVal(p, c, b.dataset.k, b.dataset.v); camSave(p); closeModal(); rerenderKeepScroll(); break; }
    case "cam-create": closeModal(); app.camLayoutEdit = false; app.view = "camprint"; render(); window.scrollTo(0, 0); break;
    case "cp-opt": { const o = camPrintOpts(); o[b.dataset.k] = b.dataset.v; touchSettings(); rerenderKeepScroll(); break; }
    case "cl-edit": app.camLayoutEdit = !app.camLayoutEdit; render(); window.scrollTo(0, 0); break;
    case "ct-zoom": app.ctZoom = !app.ctZoom; rerenderKeepScroll(); break;
    case "cl-hide": { const L = camLayout(); if (!L.hidden.includes(b.dataset.fk)) camLayoutSet(null, [...L.hidden, b.dataset.fk]); camPdfMade = null; rerenderKeepScroll(); break; }
    case "cl-show": { const L = camLayout(); camLayoutSet(null, L.hidden.filter(k => k !== b.dataset.fk)); camPdfMade = null; rerenderKeepScroll(); break; }
    case "cl-reset": { const was = app.settings.camLayout; delete app.settings.camLayout; touchSettings(); camPdfMade = null; rerenderKeepScroll();
      undoable("Reset", "the card layout", () => { app.settings.camLayout = was; touchSettings(); rerenderKeepScroll(); }); break; }
    case "cam-save": camPdfGo(b, false); break;
    case "cam-share": camPdfGo(b, true); break;
    case "cam-copy": {
      const c = camSel(p), from = camsOf(p).find(x => x.k === b.dataset.k); if (!c || !from) break;
      closeModal(); const und = camCopy(p, c, from); camSave(p); rerenderKeepScroll();
      undoable("Copied", `camera ${from.L}'s setup`, () => { und(); camSave(p); rerenderKeepScroll(); }); break;
    }
    case "cam-note-add": { const c = camSel(p); if (!c) break; (c.notes || (c.notes = [])).push({ t: "", v: "" }); camSave(p); rerenderKeepScroll();
      const ins = document.querySelectorAll(".cam-notes .cr-nt"); ins[ins.length - 1]?.focus(); break; }
    case "cam-note-del": { const c = camSel(p); if (!c || !c.notes) break; const i = Number(b.dataset.i), n = c.notes[i]; c.notes.splice(i, 1); camSave(p); rerenderKeepScroll();
      if (n && ((n.t || "").trim() || (n.v || "").trim())) undoable("Removed", "the note", () => { c.notes.splice(Math.min(i, c.notes.length), 0, n); camSave(p); rerenderKeepScroll(); }); break; }
    case "lensfind": closeModal(); fin().more = {}; app.view = "lensfind"; render(); window.scrollTo(0, 0); break;
    case "lens-house": if (app.settings.lensHouse !== b.dataset.house) { app.settings.lensHouse = b.dataset.house; touchSettings(); fin().more = {}; render(); } break;
    case "catalogs": { const hid = houseById(app.settings.catHouse) ? app.settings.catHouse : HOUSES[0].id; app.browseP = { id: "browse", browse: true, name: "", houseId: hid, items: {} }; app.view = "browse"; app.tab = "add"; app.q = ""; app.cat = "all"; render(); window.scrollTo(0, 0); break; }
    case "arch-toggle": app.archOpen = !app.archOpen; rerenderKeepScroll(); break;
    case "pm-arch": { const x = findProd(id); if (!x) break; const was = x.arch, to = isArchived(x) ? "off" : "on"; x.arch = to; touch(x); closeModal(); render(); undoable(to === "on" ? "Archived" : "Restored", `“${x.name || "production"}”`, () => { if (was === undefined) delete x.arch; else x.arch = was; touch(x); render(); }); break; }
    case "pm-select": closeModal(); app.sel = new Set([id]); render(); break;
    case "pm-del": {
      if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Confirm delete"; break; }
      const nm = app.productions.find(x => x.id === id)?.name || "Production";
      const und = snapProds([id]); closeModal(); deleteProductions([id]); render(); undoable("Deleted", nm, und);
      break;
    }
    case "fav-tab": app.openList = null; app.favTab = b.dataset.v === "lists" ? "lists" : "items"; rerenderKeepScroll(); break;
    case "list-save": saveListDialog(p); break;
    case "list-edit": editListDialog(id); break;
    case "list-open": app.openList = id; rerenderKeepScroll(); window.scrollTo(0, 0); break;
    case "list-back": app.openList = null; rerenderKeepScroll(); break;
    case "fav-cat": { const k = "favx/" + b.dataset.k; if (app.open.has(k)) app.open.delete(k); else app.open.add(k); rerenderKeepScroll(); break; }
    case "fav-all": { const open = b.dataset.open === "1", f2 = favoritesFor(p); for (const k of [...new Set(f2.starred.map(e => e.c.id)), "custom"]) { if (open) app.open.delete("favx/" + k); else app.open.add("favx/" + k); } rerenderKeepScroll(); break; }
    case "list-mul": { app.listMul = app.listMul || {}; app.listMul[id] = Math.max(1, Math.min(9, (app.listMul[id] || 1) + (+b.dataset.d || 0))); rerenderKeepScroll(); break; }
    case "list-add": {
      const L = savedLists().find(x => x.id === id); if (!L) break;
      const mult = (app.listMul || {})[id] || 1;
      if (listDupes(p, L).length) dupListDialog(p, L, mult); else runSavedList(p, id, mult, "add");
      break;
    }
    case "list-dup-add": case "list-dup-skip": { const pl = app.pendingList; if (pl) runSavedList(p, pl.id, pl.mult, act === "list-dup-add" ? "add" : "skip"); break; }
    case "list-del": {
      const arr = savedLists(), i = arr.findIndex(x => x.id === id); if (i < 0) break;
      const L = arr[i]; arr.splice(i, 1); touchSettings(); closeModal(); rerenderKeepScroll();
      undoable("Deleted", `“${L.name}”`, () => { savedLists().splice(Math.min(i, savedLists().length), 0, L); touchSettings(); rerenderKeepScroll(); });
      break;
    }
    case "prod-toggle": { app.openProds = app.openProds || new Set(); if (app.openProds.has(id)) app.openProds.delete(id); else app.openProds.add(id); rerenderKeepScroll(); break; }
    case "pick-prod": { if (!app.sel) break; if (app.sel.has(id)) app.sel.delete(id); else app.sel.add(id); rerenderKeepScroll(); break; }
    case "sel-cancel": app.sel = null; rerenderKeepScroll(); break;
    case "sel-dup": {
      const ids = [...(app.sel || [])]; if (!ids.length) break;
      for (const sid of ids) { const src = findProd(sid); if (src) dupWithUnit(src, { name: (src.name || "Production") + " (copy)" }); }
      app.sel = null; rerenderKeepScroll(); toast(`Duplicated ${ids.length} production${ids.length === 1 ? "" : "s"}`);
      break;
    }
    case "sel-del": {
      const ids = [...(app.sel || [])]; if (!ids.length) break;
      if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = `Tap again to delete ${ids.length}`; setTimeout(() => { if (b.isConnected) { b.classList.remove("armed"); b.textContent = "Delete"; } }, 4000); break; }
      const und = snapProds(ids), what = ids.length === 1 ? findProd(ids[0])?.name || "1 production" : `${ids.length} productions`;
      deleteProductions(ids); app.sel = null; rerenderKeepScroll(); undoable("Deleted", what, und);
      break;
    }
    /* the shoot dates calendar */
    case "u2-fold": u2Fold(b.getAttribute("aria-expanded") === "true"); break;
    case "cal-open": calOpen(b.dataset.mode, b.dataset.target); break;
    case "cal-day": calPick(b.dataset.d); break;
    case "cal-mode": { cal.pick = b.dataset.v === "days"; app.settings.calPick = cal.pick; touchSettings();
      if (!cal.pick && cal.stage === "end") cal.stage = "done";
      calRefresh(); document.querySelector(`#cal [data-act="cal-mode"][data-v="${b.dataset.v}"]`)?.focus(); break; }
    case "cal-prev": case "cal-next": { const d = act === "cal-next" ? 1 : -1; cal.m += d; if (cal.m < 1) { cal.m = 12; cal.y--; } if (cal.m > 12) { cal.m = 1; cal.y++; } calRefresh(); document.querySelector(`#cal [data-act="${act}"]`)?.focus(); break; }
    case "cal-clear": calClear(); calRefresh(); break;
    case "cal-done": calDone(); break;
    /* Cam list sections: close and open */
    case "sec-grip": toast("Drag to move this section. The page follows the order"); break;
    case "sec-toggle": {
      if (e.target.closest(".pen")) break;
      const k = "secx/" + b.dataset.k;
      if (app.open.has(k)) app.open.delete(k); else app.open.add(k);
      rerenderKeepScroll(); break;
    }
    case "sec-all": {
      const open = b.dataset.open === "1";
      for (const s of allSections()) { if (open) app.open.delete("secx/" + s.id); else app.open.add("secx/" + s.id); }
      rerenderKeepScroll(); break;
    }
    /* catalog: all subcategories of one category; every category and subcategory */
    case "deep-all": { e.preventDefault(); const d = b.closest("details"); if (d) deepSet(d, b.dataset.open === "1", false); break; }   // a category or a subcategory: all of it, to the last folder
    case "tree-all": { const open = b.dataset.open === "1", tree = document.getElementById("tree"); if (!tree) break;
      deepSet(tree, open, false);
      if (!open && app.cat !== "all") { const c = document.querySelector(`#tree details.cat[data-k="${CSS.escape(app.cat)}"]`); if (c) { c.open = true; app.open.add(app.cat); allTogSync(); } }   // a category picked in the chips stays open
      break; }
    /* catalog: open or close everything inside a subcategory */
    case "sub-all": {
      const sub = b.closest("details.sub"); if (!sub) break;
      const open = b.dataset.open === "1", m = app.settings.closedBrands || (app.settings.closedBrands = {});
      sub.querySelectorAll("details[data-k]").forEach(d => { if (open) app.open.add(d.dataset.k); else app.open.delete(d.dataset.k); });
      sub.querySelectorAll("li.mfr-head[data-k]").forEach(li => { if (open) delete m[li.dataset.k]; else m[li.dataset.k] = true; });
      touchSettings(); rerenderKeepScroll(); break;
    }
    case "dup-line": {
      const l = p.items[id]; if (!l) break;
      const e0 = ITEM.get(id), nid = uid("custom-"), c = JSON.parse(JSON.stringify(l));
      Object.assign(c, { custom: true, added: Date.now(), sku: l.sku || (e0 && e0.it.sku) || "", brand: l.brand || "", auto: 0, url: l.url || (e0 && e0.it.url) || "" });
      delete c.autoWhy; delete c.orig; delete c.pos;
      (c.children || []).forEach(k => { k.id = uid("k"); });
      p.items[nid] = c; moveLine(p, nid, l.section, id, true);
      app.editing = nid; touch(p); rerenderKeepScroll(); document.getElementById("en-" + nid)?.select();
      toast("Duplicated. Rename the copy if you like.");
      break;
    }
    case "send-open": sendDialog(p); break;
    case "wa-send": waSend(p); break;
    case "delete": {
      if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Confirm delete"; setTimeout(() => { if (b.isConnected) { b.classList.remove("armed"); b.textContent = "Delete production"; } }, 4000); break; }
      const delId = mainOf(findProd(app.formFor))?.id || app.formFor, und = snapProds([delId]), nm = findProd(delId)?.name || "the production";
      deleteProductions([delId]);
      app.view = "home"; app.pid = null; render(); undoable("Deleted", nm, und);
      break;
    }
    case "reset-gear": {
      // empties this list and keeps the production's details (name, company, crew, dates, notes)
      const lp = cur(), n = Object.keys(lp.items || {}).length;
      if (!n) { toast("The list is already empty"); break; }
      if (!b.classList.contains("armed")) { b.classList.add("armed"); toast("Tap the bin again to clear " + n + (n === 1 ? " item" : " items")); setTimeout(() => { if (b.isConnected) b.classList.remove("armed"); }, 4000); break; }
      // a cleared list starts over: its version number goes back to 1, and Undo brings the old number back with the gear
      const it = JSON.stringify(lp.items), ck = JSON.stringify(lp.clashOk || {}), dv = lp.docVer, dg = lp.docSig;
      lp.items = {}; lp.clashOk = {}; delete lp.docVer; delete lp.docSig; touch(lp);
      rerenderKeepScroll(); undoable("Cleared", "the list", () => { lp.items = JSON.parse(it); lp.clashOk = JSON.parse(ck); if (dv != null) lp.docVer = dv; if (dg != null) lp.docSig = dg; touch(lp); rerenderKeepScroll(); });
      break;
    }
    case "dup": startDuplicate(id || app.pid); break;
    case "tab": if (app.tab === b.dataset.tab) { window.scrollTo({ top: 0, behavior: "smooth" }); break; }  // tapping the page you're on goes to its top
      { const to = SWIPE_TABS.find(([k]) => k === b.dataset.tab), here = swHere(), there = SWIPE_TABS.indexOf(to);
        if (to && here >= 0 && !swCalm() && !app.sel) { swGhost(there > here ? 1 : -1, to); if (sw.ghost) { swMove(0, "none", sw.side); requestAnimationFrame(() => swGo(to, there > here ? 1 : -1)); break; } }
        tabSave(); app.tab = b.dataset.tab; app.editing = null; render(); window.scrollTo(0, tabSaved(app.tab, app.mcMode)); break; }
    case "fin-open": { const s = fin(); s.on = true; s.more = {}; if (b.dataset.mm) { s.f = b.dataset.mm; s.t = b.dataset.t || ""; s.kind = ""; s.mount = ""; s.cov = ""; s.brand = ""; }
      render(); const fe = document.querySelector(".finder"); if (fe) window.scrollTo(0, fe.getBoundingClientRect().top + window.scrollY - 8); break; }
    case "fin-close": fin().on = false; render(); break;
    case "fin-cf": { const s = fin(); s.cfOn = !s.cfOn; s.more = {}; const row = document.querySelector(".finder .f-cf"); if (row) row.outerHTML = cfRowHtml(s); refreshFinder(); break; }
    case "fin-brand": finBrandDialog(); break;
    case "fin-brand-pick": { const s2 = fin(); s2.brand = b.dataset.b || ""; s2.more = {}; closeModal(); const v = document.getElementById("fb-val"); v?.closest(".f-field")?.classList.toggle("set", !!s2.brand); if (v) v.textContent = s2.brand || "Any manufacturer"; refreshFinder(); break; }
    case "fin-short": { const mo = fin().more || (fin().more = {}); mo.short = !mo.short; refreshFinder(); break; }
    case "fin-recenter": { fin().f = b.dataset.mm; fin().more = {}; const inp = document.querySelector('[data-fin="f"]'); if (inp) inp.value = b.dataset.mm; refreshFinder(); break; }
    case "fin-narrow": { const s3 = fin(); s3.brand = b.dataset.b || ""; s3.more = {}; const v = document.getElementById("fb-val"); if (v) { v.textContent = s3.brand; v.closest(".f-field")?.classList.add("set"); } refreshFinder(); document.querySelector(".f-sum")?.scrollIntoView({ block: "start", behavior: "smooth" }); break; }
    case "fin-cmp": { const a = finCmp(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else { if (a.length >= 6) { toast("Six at a time: take one out first."); break; } a.push(id); }
      document.querySelectorAll(`.f-cmp[data-id="${CSS.escape(id)}"]`).forEach(x => x.setAttribute("aria-pressed", String(a.includes(id))));
      const bar = document.getElementById("fCmpBar"), html = cmpBarHtml(); if (bar) { if (html) bar.outerHTML = html; else bar.remove(); } else if (html) document.getElementById("fRes")?.insertAdjacentHTML("afterend", html); break; }
    case "fin-cmp-clear": fin().cmp = []; document.querySelectorAll('.f-cmp[aria-pressed="true"]').forEach(x => x.setAttribute("aria-pressed", "false")); document.getElementById("fCmpBar")?.remove(); break;
    case "fin-cmp-open": finCmpSheet(); break;
    case "fin-cmp-del": { const a = finCmp(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); finCmpSheet(); rerenderKeepScroll(); break; }
    case "fin-cmp-add": { const q = cur(); if (!q || !ITEM.has(id)) break; setQty(q, id, (q.items[id] ? lineQty(q.items[id]) : 0) + 1); touch(q); const m2 = document.getElementById("modal"); if (m2 && !m2.querySelector(".fc-sheet")) break; finCmpSheet(); rerenderKeepScroll(); toast("Added to the list"); break; }
    case "fv-row": {
      const rows = fin().rows || (fin().rows = {}), on = rows[id] = !rows[id], li = b.closest(".f-card");
      if (li) { li.classList.toggle("open", on); b.setAttribute("aria-expanded", String(on)); b.setAttribute("aria-label", b.getAttribute("aria-label").replace(/^(More|Less)/, on ? "Less" : "More")); }
      break;
    }
    case "fv-toggle": { const mo = fin().more, kk = "o" + b.dataset.mm; mo[kk] = !mo[kk]; refreshFinder(); break; }
    case "fin-more": { const mo = fin().more; mo[b.dataset.mm] = (+mo[b.dataset.mm] || 0) + 1; refreshFinder(b.dataset.mm); break; }
    case "chip": app.cat = b.dataset.cat; document.getElementById("tree").innerHTML = treeHtml(p, houseById(p.houseId));
      document.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(c === b))); break;
    /* catalog + favorites rows */
    case "sh-pub": sharedConfirm(b.dataset.house); break;
    case "sh-pub-go": closeModal(); sharedPublish(b.dataset.house); break;
    case "sh-undo": sharedUndo(b.dataset.house); break;
    case "card-noask": app.settings.noCardAsk = true; touchSettings(); closeModal(); toast("Cards won't be suggested. Turn it back on in Settings."); break;
    case "card-ask": delete app.settings.noCardAsk; touchSettings(); rerenderKeepScroll(); toast("Cards will be suggested after a camera"); break;
    case "pk-inc": case "pk-dec": {
      const inp = document.querySelector(`[data-pick="${CSS.escape(id)}"]`);
      if (inp) inp.value = Math.max(0, Math.min(9, (parseInt(inp.value, 10) || 0) + (act === "pk-inc" ? 1 : -1)));
      break;
    }
    case "ndpick": ndPicker(p, id); break;
    case "nd-tog": b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); ndCount(); break;
    case "nd-std": case "nd-all": case "nd-none": {
      const m = b.closest(".nd-sheet"), e = m && ITEM.get(m.dataset.id), std = new Set((e && e.it.ndstd) || []);
      m?.querySelectorAll(".nd-d").forEach(x => x.setAttribute("aria-pressed", String(act === "nd-all" || (act === "nd-std" && std.has(x.dataset.v)))));
      ndCount(); break;
    }
    case "nd-ok": case "nd-rm": {
      const m = b.closest(".nd-sheet"); const nd = act === "nd-rm" || !m ? [] : [...m.querySelectorAll('.nd-d[aria-pressed="true"]')].map(x => x.dataset.v);
      ndApply(p, id, nd); closeModal(); rerenderKeepScroll(); break;
    }
    case "cinc": case "cdec": {
      const l = p.items[id];
      const cur0 = l ? (f ? l[f] : lineQty(l)) : 0;
      const ids = setQty(p, id, cur0 + (act === "cinc" ? 1 : -1), l ? f : undefined);
      if (app.tab === "fav") rerenderKeepScroll(); else refreshRows(p, ids);
      if (l && f) txSync(); else txOpenFor(p, id, "c");
      popQty("c", id, l ? f : undefined);
      break;
    }
    case "star": {
      const key = b.dataset.key;
      toggleFav(key, { name: b.dataset.name, section: b.dataset.section });
      const on = isFav(key);
      document.querySelectorAll(`.star[data-key="${CSS.escape(key)}"]`).forEach(s => { s.setAttribute("aria-pressed", String(on)); s.textContent = on ? "★" : "☆"; s.setAttribute("aria-label", on ? "Remove from favorites" : "Add to favorites"); });
      toast(on ? "Added to favorites" : "Removed from favorites");
      if (app.tab === "fav") rerenderKeepScroll();
      break;
    }
    case "addfav": {
      const nid = uid("custom-");
      p.items[nid] = { qty: 1, note: "", name: b.dataset.name, brand: "", section: b.dataset.section, cat: "", sub: "", custom: true, added: Date.now(), children: [] };
      touch(p); rerenderKeepScroll();
      break;
    }
    /* gear list lines */
    case "linc": case "ldec": {
      const l = p.items[id]; if (!l) break;
      const cur0 = f ? l[f] : lineQty(l);
      listQty(p, () => setQty(p, id, cur0 + (act === "linc" ? 1 : -1), f));
      if (!f) txOpenFor(p, id, "l"); popQty("l", id, f);
      break;
    }
    case "remove": {
      const und = snapItems(p), name = p.items[id]?.name, gone = p.items[id];
      if (gone && gone.auto && /^for the .* cards$/.test(gone.autoWhy || "")) (p.readerOff || (p.readerOff = {}))[gone.autoWhy.slice(8, -6)] = true;
      delete p.items[id];
      if (app.editing === id) app.editing = null;
      applyDefaults(p); clashSettle(p); touch(p); rerenderKeepScroll(); undoable("Removed", name, und);
      break;
    }
    case "mc-open": if (p) mcToggle(p, id, b.dataset.k); break;
    case "mc-add": if (p) { const list = mcFreeList(p); list.push({ id: "", rec: {}, n: 2 }); touchSettings(); const nid = "free" + (list.length - 1); mcOpen = null; rerenderKeepScroll(); mcToggle(p, nid, "cam"); document.getElementById("mc-" + nid)?.scrollIntoView({ block: "start", behavior: "smooth" }); } break;
    case "mc-del": if (p) { const list = mcFreeList(p), i = Number(id.slice(4)); if (list.length > 1) { const was = list.splice(i, 1)[0]; touchSettings(); mcOpen = null; rerenderKeepScroll(); undoable("Removed", was.id ? itName(was.id) : "a camera", () => { list.splice(i, 0, was); touchSettings(); rerenderKeepScroll(); }); } } break;
    case "mc-mode": if (app.mcMode !== b.dataset.v) { const m = b.closest(".mc-mode"); if (m) { m.style.setProperty("--mcd", ".2s"); m.style.setProperty("--mcp", b.dataset.v === "free" ? 1 : 0); } tabSave(); app.mcMode = b.dataset.v; mcOpen = null; render(); window.scrollTo(0, tabSaved("media", app.mcMode)); } break;
    case "mc-pick": if (p) { const k = b.dataset.k, v = b.dataset.v; mcOpen = null;
      if (isFree(id) && k === "cam") { const F = mcFreeOf(p, id); if (F.id !== v) { F.id = v; F.rec = {}; } touchSettings(); mediaRedraw(p); document.getElementById("mc-" + id)?.scrollIntoView({ block: "nearest" }); break; }
      recApply(p, id, (l, e) => recSet(l, e, p, k, v)); document.getElementById("mc-" + id)?.querySelector(`[data-k="${k}"]`)?.scrollIntoView({ block: "nearest" }); } break;
    case "mq": if (p && isFree(id)) { const F = mcFreeOf(p, id); F.n = Math.max(0, Math.min(99, (F.n || 0) + Number(b.dataset.d))); touchSettings(); mediaRedraw(p); break; }
      if (p) { const R = mcRoute(p, id), q = R.p, l = q.items[R.id], c = l && l.rec && l.rec.card; if (c) { const now = q.items[c] ? lineQty(q.items[c]) : 0; setQty(q, c, Math.max(0, now + Number(b.dataset.d))); if (q !== p) touch(q); closeModal(); mediaRedraw(p); } } break;
    case "edit-line": app.editing = app.editing === id ? null : id; rerenderKeepScroll(); document.getElementById("en-" + id)?.focus(); break;
    case "edit-done": app.editing = null; rerenderKeepScroll(); break;
    case "rename-reset": { const l = p.items[id]; if (l && l.orig) { l.name = l.orig; touch(p); rerenderKeepScroll(); } break; }
    case "kinc": case "kdec": {
      const { l, c } = kidRef(p, id); if (!c) break;
      c.qty = clampQ((c.qty || 0) + (act === "kinc" ? 1 : -1));   // below 1: no quantity, just the sub-item's name (× removes it)
      touch(p); rerenderKeepScroll(); break;
    }
    case "krm": { const { l, c } = kidRef(p, id); if (c) { const und = snapItems(p); l.children = l.children.filter(k => k !== c); touch(p); rerenderKeepScroll(); undoable("Removed", c.name, und); } break; }
    case "undo": { const fn = undoFn; hideUndo(); if (fn) fn(); break; }
    /* editing the catalog and headings */
    case "cat-editmode": app.editCat = !app.editCat; rerenderKeepScroll(); break;
    case "cat-edit": catEditDialog(houseById(p.houseId), id); break;
    case "note": noteDialog(id); break;
    case "note-clear": setNote(id, ""); closeModal(); rerenderKeepScroll(); toast("Note deleted"); break;
    case "rename-mfr": e.preventDefault(); mfrDialog(houseById(p.houseId), b.dataset.k, b.dataset.b); break;
    case "new-folder": folderDialog(houseById(p.houseId), b.dataset.k); break;
    case "new-item": catEditDialog(houseById(p.houseId), null, b.dataset.k); break;
    case "cat-item-remove": {
      if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Tap again to remove"; break; }
      const h = houseById(p.houseId), name = ITEM.get(id)?.it.name || "";
      removeCatItem(h, id); closeModal(); rerenderKeepScroll(); toast(`Removed ${name}. Bring it back from Removed items.`);
      break;
    }
    case "cat-item-dup": {
      const h = houseById(p.houseId), nid = duplicateCatItem(h, id);
      if (!nid) break;
      rerenderKeepScroll(); catEditDialog(h, nid); document.getElementById("ci-name")?.select();
      toast("Copy made. Rename it here.");
      break;
    }
    case "to-catalog": if (p) { const l = id && p.items[id];
      toCatalog(p, l ? { name: l.name, section: l.section, lineId: id, favKey: favKeyCustom(l.name, l.section) } : { name: b.dataset.name, section: b.dataset.section, favKey: b.dataset.fav }); } break;
    case "ci-listonly": {  // a typed-in item that stays off the catalog
      const f2 = document.getElementById("catItemForm"), nm = (f2?.elements.name.value || "").trim();
      if (!nm) { f2?.elements.name.focus(); break; }
      addCustomLine(p, nm, b.dataset.to); closeModal(); rerenderKeepScroll(); toast("Added to this list only");
      document.querySelector(`form[data-custom="${CSS.escape(b.dataset.to)}"] input`)?.focus();
      break;
    }
    case "removed-list": removedDialog(houseById(b.dataset.house || p.houseId)); break;
    case "cat-item-restore": {
      const h = houseById(b.dataset.house || p.houseId); restoreCatItem(h, id);
      if (hiddenItems(h).length) removedDialog(h); else closeModal();
      rerenderKeepScroll(); toast("Back in the catalog");
      break;
    }
    case "cat-item-delete": {
      if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Confirm delete"; break; }
      deleteOwnItem(houseById(p.houseId), id); closeModal(); rerenderKeepScroll(); toast("Item deleted");
      break;
    }
    case "cat-item-reset": { const h = houseById(p.houseId); resetCatItem(h, id); closeModal(); rerenderKeepScroll(); toast("Back to the rental house's version"); break; }
    case "cat-reset-all": {
      if (!b.classList.contains("armed")) { b.classList.add("armed", "danger"); b.textContent = "Tap again to undo all"; setTimeout(() => { if (b.isConnected) rerenderKeepScroll(); }, 4000); break; }
      const hid = b.dataset.house || p.houseId, all = app.settings.catalog || (app.settings.catalog = {}); if (STARTER.catalog[hid]) all[hid] = clone(STARTER.catalog[hid]); else delete all[hid];
      applyCatalog(); touchSettings(); rerenderKeepScroll(); toast("Catalog back to the starting version");
      break;
    }
    case "rename-head": e.preventDefault(); headDialog("cat", houseById(p.houseId), b.dataset.k); break;
    case "rename-sec": headDialog("section", null, b.dataset.k); break;
    case "new-cat": newHeadDialog("cat", houseById(p.houseId)); break;
    case "new-sub": newHeadDialog("sub", houseById(p.houseId), b.dataset.c); break;
    case "new-section": newHeadDialog("section", null); break;
    case "head-delete": {
      if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Confirm delete"; break; }
      if (b.dataset.scope === "section") deleteSection(b.dataset.k);
      else if (isOwnGroup(houseById(p.houseId), b.dataset.k)) deleteFolder(houseById(p.houseId), b.dataset.k);
      else if (splitKey(b.dataset.k)[1] && !customDef(houseById(p.houseId), b.dataset.k)) { const ed = catEdits(p.houseId); (ed.hideSubs || (ed.hideSubs = [])).includes(b.dataset.k) || ed.hideSubs.push(b.dataset.k); applyCatalog(); touchSettings(); }
      else { deleteCustom(houseById(p.houseId), b.dataset.k); if (app.cat === b.dataset.k) app.cat = "all"; }
      closeModal(); rerenderKeepScroll(); toast("Deleted");
      break;
    }
    case "head-reset": setHead(b.dataset.scope, p ? houseById(p.houseId) : null, b.dataset.k, ""); closeModal(); rerenderKeepScroll(); break;
    /* modal */
    case "modal-close": closeModal(); break;
    case "modal-undo": {
      closeModal();
      if (p && p.items[id]) { delete p.items[id]; applyDefaults(p); touch(p); }
      if (app.tab === "add") refreshRows(p, Object.keys(p.items).concat(id)); else rerenderKeepScroll();
      toast("Removed");
      break;
    }
    /* settings */
    case "rinc": case "rdec": { const r = app.settings.rules.find(x => x.id === b.dataset.rid); if (r) { r.qty = Math.max(0, Math.min(99, r.qty + (act === "rinc" ? 1 : -1))); touchSettings(); rerenderKeepScroll(); } break; }
    case "rdel": app.settings.rules = app.settings.rules.filter(x => x.id !== b.dataset.rid); touchSettings(); rerenderKeepScroll(); break;
    case "rule-new": ruleDialog(); break;
    case "pkg-add": ruleDialog(id); break;
    case "pkg-del": { const w = b.dataset.id, old = app.settings.rules; app.settings.rules = old.filter(r => !(r.kind === "item" && r.when === w)); touchSettings(); closeModal(); rerenderKeepScroll();
      undoable("Deleted", "the package", () => { app.settings.rules = old; touchSettings(); rerenderKeepScroll(); }); break; }
    case "pk-more": { const k = "add" + Date.now().toString(36); dd[k] = b.dataset.text ? { text: "" } : {}; dd.q[k] = 1; dd.adds.push(k); document.getElementById("pk-adds").innerHTML = pkgAddsHtml(); document.getElementById("pk-" + k + (b.dataset.text ? "-t" : "-c"))?.focus(); break; }
    case "pkq-dec": case "pkq-inc": case "pkmq-dec": case "pkmq-inc": {
      const inp0 = x => x.parentElement.querySelector("input");
      const min = act.startsWith("pkq") && (dd.sub || {})[b.dataset.k] ? 0 : 1, v = parseInt(inp0(b).value, 10), inp = inp0(b), n = Math.max(min, Math.min(99, (isNaN(v) ? 1 : v) + (act.endsWith("inc") ? 1 : -1)));
      inp.value = n; if (act.startsWith("pkq")) dd.q[b.dataset.k] = n; else { const m = dd.media[b.dataset.type]; if (m) m.qty = n; }
      break; }
    case "pkg-edit": ruleDialog(b.dataset.id, true); break;
    case "pk-less": { dd.adds = dd.adds.filter(k => k !== b.dataset.k); delete dd[b.dataset.k]; document.getElementById("pk-adds").innerHTML = pkgAddsHtml(); break; }
    case "clash-new": clashDialog(); break;
    case "clash-edit": clashDialog(b.dataset.rid); break;
    case "clash-del": app.settings.clashes = clashRules().filter(x => x.id !== b.dataset.rid); touchSettings(); rerenderKeepScroll(); break;
    case "pk-wx": {
      if (dd.when.id === id) { const nx = (dd.also || []).shift(); const keep = { c: dd.when.c, s: dd.when.s }; dd.when = nx ? { ...keep, id: nx } : { ...keep, id: "" };
        dd.media = {}; const md = document.getElementById("pk-media"); if (md) md.innerHTML = pkgMediaHtml(); }
      else dd.also = (dd.also || []).filter(x => x !== id);
      document.getElementById("pk-when-chips").innerHTML = pkWhenChips(); document.getElementById("pk-when").innerHTML = pickerHtml("when"); break; }
    case "cx-x": { const k = b.dataset.k; cx[k] = cx[k].filter(x => x !== id); if (dd["c" + k]) dd["c" + k].id = ""; document.getElementById("cx-" + k).innerHTML = cxChips(k); const bx = document.getElementById("pk-c" + k); if (bx) bx.innerHTML = pickerHtml("c" + k); break; }
    case "clash-swap": case "clash-drop": case "clash-keep": {
      const q = cur(); closeModal(); if (!q) break;
      const rid = b.dataset.rid, r = clashRules().find(x => x.id === rid); let ids = [];
      if (act === "clash-keep") { (q.clashOk || (q.clashOk = {}))[rid] = true; touch(q); }
      else if (act === "clash-swap") { ids = clashSwap(q, rid); if (r) toast(`Swapped for ${shortName(itName(r.swap))}`); }
      else { const und = snapItems(q), names = (r ? r.b : []).filter(x => q.items[x]).map(x => shortName(itName(x))).join(", "); ids = clashDrop(q, rid); undoable("Removed", names, und); }
      if (app.tab === "add" && !(app.q || "").trim()) refreshRows(q, Object.keys(q.items).concat(ids)); else rerenderKeepScroll();
      break;
    }
    case "share-app": shareApp(); break;
    case "tool-share": closeModal(); shareApp(); break;
    case "pk-qdone": {   // done ticking: the matches close, the search empties, the keyboard goes
      const k = b.dataset.k, q = document.getElementById("pk-" + k + "-q"); if (q) { q.value = ""; q.blur(); } pkFind(k, ""); break; }
    case "pk-hit": {  // the match goes into the menus, as if picked there
      const k = b.dataset.k;
      if (pkMulti(k)) {   // several: a tap ticks it (or unticks it); the menus go to where it is, the matches stay
        const ids = pkChosen(k), hit = b.dataset.id, pk = pickOf(hit); dd[k].c = pk.c; dd[k].s = pk.s;
        pkSetChosen(k, ids.includes(hit) ? ids.filter(x => x !== hit) : [...ids, hit]);
        const wrap = document.getElementById("pk-" + k), q = document.getElementById("pk-" + k + "-q")?.value || "";
        if (wrap) { wrap.innerHTML = pickerHtml(k); const qi = document.getElementById("pk-" + k + "-q"); if (qi) { qi.value = q; pkFind(k, q); } }
        break;
      }
      dd[k] = pickOf(b.dataset.id);
      const wrap = document.getElementById("pk-" + k); if (!wrap) break;
      wrap.innerHTML = pickerHtml(k);
      const sel = document.getElementById("pk-" + k + "-i"); if (sel) { sel.value = b.dataset.id; sel.dispatchEvent(new Event("change", { bubbles: true })); }
      break; }
    case "lab-open": labShow(); break;
    case "home-auth-off": app.settings.signInHint = "off"; touchSettings(); rerenderKeepScroll(); break;
    case "look": lookPick(b.dataset.v); break;
    case "mail-copy": { const t = b.dataset.v === "json" ? MAIL_MANIFEST : MAIL_GS; (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(b.dataset.v === "json" ? "Settings copied" : "Code copied"), () => toast("Couldn't copy. Open tools/mail-forms.gs in the app's GitHub.")); break; }
    case "copy-uid": { const t = window.AC_STATS ? window.AC_STATS.uid : ""; (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Account ID copied"), () => toast(t)); break; }
    case "ids-show": { const t = Date.now(); app.idTaps = (app.idTaps || []).filter(x => t - x < 2500).concat(t); if (app.idTaps.length >= 5) { app.idTaps = []; app.showIds = !app.showIds; rerenderKeepScroll(); } break; }
    case "admin-check": app.adminSay = "Checking…"; rerenderKeepScroll(); adminCheck(true); break;
    case "admin-open": app.view = "admin"; app.adminData = null; render(); window.scrollTo(0, 0); adminLoad(); break;
    case "cov-ok": case "cov-un": { const q = cur(); if (!q) break; const on = act === "cov-ok", ok = q.covOk || (q.covOk = {});
      const line = coverageIssues(q, true).find(i => i.cam.id === id); if (!line) break;
      const keys = line.lenses.map(x => covKey(id, x.id)).filter(k => on ? !ok[k] : ok[k]); keys.forEach(k => { if (on) ok[k] = 1; else delete ok[k]; });
      if (!Object.keys(ok).length) delete q.covOk;
      touch(q); buzz(on ? "tick" : "tap"); rerenderKeepScroll();
      if (on) undoable("Checked", "the coverage note", () => { const o2 = q.covOk || (q.covOk = {}); keys.forEach(k => delete o2[k]); touch(q); rerenderKeepScroll(); });
      break; }
    case "ln-set": case "ln-ana": case "ln-sq": case "ln-mount": case "ln-row-add": case "ln-row-del": case "ln-fill": case "ln-unname": case "ln-reset": lnAct(act, b); break;
    case "cov-show": { const q = cur(); if (q) { app.covShow = app.covShow === q.id ? null : q.id; rerenderKeepScroll(); } break; }
    case "admin-reload": app.adminData = null; render(); adminLoad(); break;
    case "ad-sel": { const sel = new Set(adSel()), k = b.dataset.id; if (!k) break; if (sel.has(k)) sel.delete(k); else sel.add(k); app.settings.adminSel = [...sel]; touchSettings(); buzz(sel.has(k) ? "tick" : "tap"); rerenderKeepScroll(); break; }
    case "ad-lens-copy": { const L = adLenses(app.adminData), t = "Lenses to complete (AC Cam List):\n" + L.map(x => `- ${(houseById(x.h) || {}).name || x.h} · ${x.n} · missing: ${x.m}`).join("\n");
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(`${L.length} lens${L.length === 1 ? "" : "es"} copied: paste them into a chat with Claude`), () => toast("Copying didn't work here")); break; }
    case "ad-all": { const all = (Array.isArray(app.adminData) ? app.adminData : []).map(u => u.uid).filter(Boolean); app.settings.adminSel = all; touchSettings(); buzz("tick"); rerenderKeepScroll(); break; }
    case "ad-clear": app.settings.adminSel = []; touchSettings(); rerenderKeepScroll(); break;
    case "lists-export": {
      const d = new Date(), two = n => String(n).padStart(2, "0");
      const data = { app: "AC Cam List", kind: "lists", savedAt: d.toISOString(), productions: JSON.parse(JSON.stringify(app.productions, (k, v) => k === "_w" ? undefined : v)) };
      saveFile(`AC Cam List lists ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`, JSON.stringify(data)).then(ok => { if (ok) toast(`${app.productions.length} list${app.productions.length === 1 ? "" : "s"} saved to your Downloads`); });
      break;
    }
    case "lists-import-go": {
      const d = pendingLists; pendingLists = null; closeModal(); if (!d) break;
      let add = 0, upd = 0;
      for (const r of d.productions) upData(r, "production");   // checked before it's kept or drawn
      for (const r of d.productions) {
        const i = app.productions.findIndex(x => x.id === r.id);
        if (i < 0) { app.productions.push(r); add++; schedule(r.id); }
        else if ((r.updatedAt || 0) > (app.productions[i].updatedAt || 0)) { app.productions[i] = r; upd++; schedule(r.id); }
      }
      lsSave(); render(); toast(add || upd ? `${add} list${add === 1 ? "" : "s"} added${upd ? `, ${upd} updated` : ""}` : "Nothing new in that file: you already have these lists");
      break;
    }
    case "txrx": if (txPop === id) txClose(); else txOpenFor(p, id, b.closest("[data-row]") ? "c" : "l"); break;
    case "ac-toggle": { const ed = document.getElementById("acEdit"); if (!ed) break; const on = ed.hidden; ed.hidden = !on; b.setAttribute("aria-expanded", String(on)); b.closest(".ac-field")?.classList.toggle("open", on); if (on) document.getElementById("f-ac")?.focus(); break; }
    case "nt-tab": { const v = b.dataset.v; app.ntTab = v; b.parentNode.querySelectorAll("[role=tab]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
      document.getElementById("ntTodo").hidden = v !== "check"; document.getElementById("ntPad").hidden = v !== "pad"; if (v !== "pad") { ntPopClose(); ntFlush(); } break; }
    case "nt-add": ntTodoAdd(); break;
    case "nt-do": { const { p: tp, list } = ntTodo(), t = list.find(x => x.id === b.dataset.id); if (!t) break; t.done = !t.done; buzz(t.done ? "tick" : "tap"); pcSave(tp); ntTodoPaint(); break; }
    case "nt-clear": { const { p: tp, list } = ntTodo(), was = list.splice(0); if (!was.length) break;   // the same button, once nothing is ticked: the whole list goes
      pcSave(tp); ntTodoPaint();
      undoable("Deleted", "the list", () => { list.unshift(...was); pcSave(tp); ntTodoPaint(); }); break; }
    case "nt-reset": { const { p: tp, list } = ntTodo(), was = list.filter(x => x.done); if (!was.length) break;   // every line unticked; the lines stay
      was.forEach(x => { x.done = false; }); pcSave(tp); ntTodoPaint();
      undoable("Reset", "the checklist", () => { was.forEach(x => { x.done = true; }); pcSave(tp); ntTodoPaint(); }); break; }
    case "nt-del": { const { p: tp, list } = ntTodo(), i = list.findIndex(x => x.id === b.dataset.id); if (i < 0) break;
      const [t] = list.splice(i, 1); pcSave(tp); ntTodoPaint();
      undoable("Deleted", `"${t.t.slice(0, 24)}"`, () => { const r = ntTodo(); r.list.splice(Math.min(i, r.list.length), 0, t); pcSave(r.p); ntTodoPaint(); }); break; }
    case "notes": closeModal(); app.view = "notes"; render(); window.scrollTo(0, 0); break;
    case "me-toggle": { const on = !b.getAttribute("aria-expanded") || b.getAttribute("aria-expanded") === "false"; if (on) app.open.add("me"); else app.open.delete("me");
      b.setAttribute("aria-expanded", String(on)); b.closest(".me-group").classList.toggle("open", on); const f = document.getElementById("meForm"); if (f) f.hidden = !on; break; }
    case "cat-import-go": {
      const d = pendingCatalog; pendingCatalog = null; closeModal(); if (!d) break;
      const was = clone({ catalog: app.settings.catalog || {}, closedBrands: app.settings.closedBrands || {}, catColors: app.settings.catColors || {} });
      const all = app.settings.catalog || (app.settings.catalog = {});
      for (const hid of Object.keys(d.catalog)) if (houseById(hid)) all[hid] = clone(d.catalog[hid]);
      if (d.closedBrands && typeof d.closedBrands === "object") app.settings.closedBrands = clone(d.closedBrands);
      if (d.catColors && typeof d.catColors === "object") app.settings.catColors = { ...(app.settings.catColors || {}), ...clone(d.catColors) };
      applyCatalog(); touchSettings(); rerenderKeepScroll(); toast("Catalog loaded");
      undoable("Loaded", "a catalog", () => { Object.assign(app.settings, was); applyCatalog(); touchSettings(); rerenderKeepScroll(); });
      break;
    }
    case "cat-export": {  // the same shape as the app's built-in starting catalog
      const d = new Date(), two = n => String(n).padStart(2, "0");
      const data = { catalog: app.settings.catalog || {}, closedBrands: app.settings.closedBrands || {}, catColors: app.settings.catColors || {}, savedAt: d.toISOString() };
      saveFile(`AC Cam List catalog ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`, JSON.stringify(data)).then(ok => { if (ok) toast("Catalog saved to your Downloads"); });
      break;
    }
    case "notice-close": { const n = document.getElementById("notice"); if (n) { n.classList.remove("in"); n.hidden = true; } break; }
    /* exports */
    case "export-docx": getFile(p, "docx").then(blob => saveFile(fileBase(p) + ".docx", blob)).then(ok => { if (ok) savedVer(p); }).catch(() => toast("The Word file couldn't be built. Use PDF or Text.")); break;
    case "export-csv": saveFile(fileBase(p) + ".csv", csvText(p)); break;
    case "export-pdf": if (!fileReady(p, "pdf")) toast("Building the PDF…"); getFile(p, "pdf").then(blob => saveFile(fileBase(p) + ".pdf", blob)).then(ok => { if (ok) savedVer(p); }).catch(pdfFail); break;
    case "copy": copyText(docText(p), () => { commitVer(p); toast(`List copied · version ${p.docVer}`); }); break;
    case "export-txt": saveFile(fileBase(p) + ".txt", docText(p)).then(ok => { if (ok) savedVer(p); }); break;
    case "preview": openPreview(p); break;
    case "preview-close": closePreview(); break;
    case "rf-list": if (p) rfList(p); break;
    case "rf-open": { const f = formsOf(p).find(x => x.id === id); if (f) rfOpenFile(f); break; }
    case "rf-save": { const s = document.getElementById("rf-to"); if (s) rfSave(s.value); break; }
    case "rf-share": { const f = formsOf(p).find(x => x.id === id); if (f) rfShareFile(f); break; }
    case "rf-dl": { const f = formsOf(p).find(x => x.id === id); if (f) rfSaveFile(f); break; }
    case "rf-del": { const f = formsOf(p).find(x => x.id === id); if (!f) break; if (b.classList.contains("armed")) rfDelete(p, f); else { b.classList.add("armed"); b.title = "Tap again to delete"; toast("Tap the bin again to delete the form."); setTimeout(() => { if (b.isConnected) b.classList.remove("armed"); }, 3000); } break; }
    case "rf-skip": rfSkip(); break;
    case "pv-logo": document.getElementById("pvLogoFile")?.click(); break;
    case "pv-fold": {   // the editing tools fold down, to see the whole document; the save and send buttons stay
      app.settings.pvFold = !app.settings.pvFold; touchSettings();
      document.getElementById("pvActions")?.classList.toggle("folded", !!app.settings.pvFold); b.setAttribute("aria-expanded", String(!app.settings.pvFold));
      requestAnimationFrame(fitPreview); break;
    }
    case "pv-logo-lock": { const L = docLogo(); if (!L) break; const b0 = logoBox(L); const on = !logoLocked(L); L.pos = { ...(L.pos || { x: Math.round(b0.x), y: Math.round(b0.y), h: Math.round(b0.h) }), lock: on }; touchSettings(); pvRepaint(p); toast(on ? "Logo locked in place." : "Logo unlocked: drag it or its corners."); break; }
    case "pv-logo-layer": { const L = docLogo(); if (!L) break; const b0 = logoBox(L); L.pos = { ...(L.pos || { x: Math.round(b0.x), y: Math.round(b0.y), h: Math.round(b0.h) }), behind: id === "behind" }; touchSettings(); pvRepaint(p); break; }
    case "pv-logo-rm": { const keep = app.settings.docLogo; delete app.settings.docLogo; touchSettings(); pvRepaint(p); undoable("Removed", "your logo", () => { app.settings.docLogo = keep; touchSettings(); pvRepaint(p); }); break; }
    case "pv-cols": {   // the page layout: one column, Media beside Camera and Lens, or two columns; Word and PDF alike
      app.settings.docCols = id; touchSettings();
      document.querySelectorAll('#preview [data-act="pv-cols"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.id === docCols())));
      const paper = document.querySelector("#preview .pv-paper"); if (paper) { paper.innerHTML = paperHtml(p); fitPreview(); }
      break;
    }
    case "preview-sku": {
      app.settings.exportSku = !skuOn(); touchSettings();
      b.setAttribute("aria-pressed", String(skuOn()));
      const paper = document.querySelector("#preview .pv-paper"); if (paper) { paper.innerHTML = paperHtml(p); fitPreview(); }
      break;
    }
    case "pv-cam": {   // the camera to see, or every camera in one document
      if (id === "all") app.settings.pvAllCams = true; else { app.settings.pvAllCams = false; camSwitch(p, id); }
      touchSettings(); pvRepaint(p); fitPreview();
      document.querySelectorAll('#preview [data-act="pv-cam"]').forEach(x => x.setAttribute("aria-pressed", String(app.settings.pvAllCams ? x.dataset.id === "all" : x.dataset.id === camActive(p))));
      const h = document.querySelector("#preview .pv-bar .hint"); if (h) h.textContent = fileBase(p); break;
    }
    case "pv-unit":
      if (id === "both") { if (!bothOn(p)) { app.settings.pvBoth = true; touchSettings(); pvRepaint(p); fitPreview(); document.querySelectorAll('#preview [data-act="pv-unit"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.id === "both"))); const h = document.querySelector("#preview .pv-bar .hint"); if (h) h.textContent = fileBase(p); } break; }
      if (bothOn(p)) { app.settings.pvBoth = false; touchSettings(); if (id === app.pid) { pvRepaint(p); fitPreview(); document.querySelectorAll('#preview [data-act="pv-unit"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.id === id))); const h = document.querySelector("#preview .pv-bar .hint"); if (h) h.textContent = fileBase(p); break; } }
      if (findProd(id) && id !== app.pid) { const dir = findProd(id).mainOf ? 1 : -1; app.pid = id; app.editing = null; render(); swapPreview(cur(), dir); } break;
    case "preview-layout": {
      app.settings.exportLayout = b.dataset.v === "table" ? "table" : "clean"; touchSettings();
      document.querySelectorAll('[data-act="preview-layout"]').forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      const paper = document.querySelector("#preview .pv-paper"); if (paper) { paper.innerHTML = paperHtml(p); fitPreview(); }
      break;
    }
  }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && e.target.id === "bq") { e.preventDefault(); document.querySelector("#bpList li:not([hidden]) button")?.click(); return; } if (e.key === "Enter" && e.target && e.target.id === "pc-add") { e.preventDefault(); pcAdd(); return; } if (e.key === "Enter" && e.target && e.target.id === "nt-add") { e.preventDefault(); ntTodoAdd(); return; } if (e.key === "Enter" && e.target && (e.target.id === "lc-add" || e.target.id === "lc-addcf")) { e.preventDefault(); document.querySelector('[data-act="lc-add"]')?.click(); return; } if (e.key !== "Escape") return; if (document.getElementById("modal")) closeModal(); else closePreview(); });
document.addEventListener("toggle", e => {
  const k = e.target && e.target.dataset && e.target.dataset.k;
  if (!k || app.q.trim()) return;
  if (e.target.open) app.open.add(k); else app.open.delete(k);
  if (e.target.closest && e.target.closest("#tree")) allTogSoon();
}, true);
let qT = 0; const Q_WAIT = 180;   // ms after the last key
document.addEventListener("input", e => {
  const t = e.target, p = cur();
  if (t.dataset && (t.dataset.camf || t.dataset.camnote) && p) { camField(p, t); return; }
  if (t.dataset && t.dataset.cammeta) { camMeta()[t.dataset.cammeta] = t.value.slice(0, 60); touchSettings(); return; }
  if (t.hasAttribute && t.hasAttribute("data-camq")) {
    const toks = norm(t.value).split(/\s+/).map(camKey).filter(Boolean), list = document.querySelector("#modal .cs-list"); if (!list) return;
    const opts = [...list.querySelectorAll(".mc-opt[data-n]")], qq = toks.join(" "), strict = opts.filter(o => qHit(o.dataset.n, t.value)), loose = !strict.length;
    opts.forEach(o => { o.hidden = toks.length > 0 && !(loose ? qHit(o.dataset.n, qq, true) : strict.includes(o)); });
    let head = null, any = false; const close = () => { if (head) head.hidden = !any; };
    for (const el of list.querySelectorAll(".mc-grp, .mc-opt")) { if (el.classList.contains("mc-grp")) { close(); head = el; any = false; } else if (!el.hidden) any = true; }
    close(); return;
  }
  if (t.name === "colorHex" && t.form) { const r = t.form.querySelector('input[name="color"][value="custom"]'); if (r) r.checked = true; t.closest(".sw")?.style.setProperty("--sw", t.value); return; }
  if (t.matches && t.matches("[data-fin-cf]")) {  // the close focus slider: the figure and the results follow it
    const s = fin(), i = +t.value, n = CF_STEPS.length - 1; s.cfIn = CF_STEPS[i]; s.more = {};
    t.style.setProperty("--p", (i / n * 100).toFixed(1) + "%"); t.setAttribute("aria-valuetext", "up to " + inTxt(s.cfIn));
    const v = document.getElementById("cfVal"); if (v) v.textContent = "up to " + inTxt(s.cfIn);
    cancelAnimationFrame(cfRaf); cfRaf = requestAnimationFrame(() => refreshFinder()); return;
  }
  if (t.dataset && t.dataset.fin && p) { fin()[t.dataset.fin] = t.multiple ? [...t.selectedOptions].map(o => o.value).filter(Boolean).join("|") : t.value.trim(); fin().more = {}; if (t.tagName === "SELECT") t.closest(".f-field")?.classList.toggle("set", !!fin()[t.dataset.fin]); refreshFinder(); return; }
  // the search waits for a pause in the typing (a long catalog is drawn again on each search), so the keys never lag
  if (t.id === "q") { app.q = t.value; clearTimeout(qT); qT = setTimeout(() => { const tr = document.getElementById("tree"), cp = cur(); if (tr && cp) tr.innerHTML = treeHtml(cp, houseById(cp.houseId)); }, Q_WAIT); return; }
  if (t.id === "lq") { app.lq = t.value; clearTimeout(qT); qT = setTimeout(applyListFilter, Q_WAIT); return; }
  if (t.id === "fq") { app.fq = t.value; applyFavFilter(); return; }
  if (t.dataset && t.dataset.pkfind) { pkFind(t.dataset.pkfind, t.value); return; }
  if (t.id === "bq") { const q = norm(t.value.trim()); let n = 0; document.querySelectorAll("#bpList li").forEach(li => { const hit = !q || qHit(li.dataset.b, q, true); li.hidden = !hit; if (hit) n++; }); const none = document.getElementById("bpNone"); if (none) none.hidden = n > 0; return; }
  if (!p) return;
  if (t.dataset.note) { const l = p.items[t.dataset.note]; if (l) { l.note = t.value.slice(0, 200); touch(p); } return; }
  if (t.dataset.ename) { const l = p.items[t.dataset.ename]; if (l) { l.name = t.value.slice(0, 160) || l.orig || l.name; touch(p); } return; }
  if (t.dataset.kname) { const { c } = kidRef(p, t.dataset.kname); if (c) { c.name = t.value.slice(0, 120); touch(p); } return; }
});
document.addEventListener("change", e => {
  if (e.target && e.target.dataset && e.target.dataset.listsimport) { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) importLists(f); return; }
  if (e.target && e.target.dataset && e.target.dataset.rfimport) { const f = e.target.files && e.target.files[0], pid = e.target.dataset.rfimport; e.target.value = ""; if (f) { closeModal(); rfImport(f, pid); } return; }
  if (e.target && e.target.id === "rf-to") { rfRepHint(); return; }
  if (e.target && e.target.dataset && e.target.dataset.catimport) { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) importCatalog(f); return; }
  const t = e.target, p = cur();
  if (t.id === "lc-name") { lcOwn().name = t.value.trim(); lcPdfMade = null; touchSettings(); const h = document.querySelector(".lcard .lc-head b"); if (h) h.textContent = lcOwn().name || "Lenses"; return; }
  if (t.id === "nt-list") { ntFlush(); app.settings.ntList = t.value; touchSettings(); render(); return; }
  if (t.id === "pc-list") { app.settings.pcList = t.value; app.pcNote = null; touchSettings(); render(); return; }   // the checklist's list: kept for next time
  if (t.id === "lc-list") { app.settings.lcList = t.value; touchSettings(); render(); return; }  // the Lens card's list: kept for next time
  if (t.id === "mc-list") { app.settings.mcList = t.value || "none"; touchSettings(); mcOpen = null; render(); return; }  // the Media Calculator's list: kept for next time
  if (t.form && t.form.id === "catItemForm" && ["c", "s", "g"].includes(t.name)) { catDialogSync(t.name);
    if (t.name === "c") { const box = document.getElementById("lnBox"), h0 = cur() && houseById(cur().houseId); if (box) box.hidden = !(lnIsLensCat(h0, t.value) || (t.form.dataset.id && ITEM.get(t.form.dataset.id)?.it.lens)); }
    return; }
  if (t.dataset && (t.dataset.ln || t.dataset.lnr)) { lnInput(t); return; }
  if (t.id === "ci-name" && t.form && t.form.dataset.mode === "new" && lnDraft && !document.getElementById("lnBox")?.hidden && t.value.trim()) {   // a new lens: filled from its name, shown
    const v = t.value.trim(), go = () => { if (!lnDraft || lnDraft._nm === v) return;
      const ae = document.activeElement, sel = ae && ae.dataset && (ae.dataset.ln ? `[data-ln="${ae.dataset.ln}"]` : ae.dataset.lnr ? `[data-lnr="${ae.dataset.lnr}"][data-i="${ae.dataset.i}"]` : "");
      lnAct("ln-fill", null); lnDraft._nm = t.value.trim();
      const back = sel && document.querySelector("#lnIn " + sel); if (back && back !== ae) { back.focus(); try { back.setSelectionRange(back.value.length, back.value.length); } catch (_) { } }   // the field tapped keeps the typing
      const box = document.getElementById("lnBox"); if (box && lnDraft._filled.length) box.open = true; };
    // the name was left by a tap on the details (Anamorphic, a field): that tap first, then the fill (else the redraw swallows the tap)
    if (Date.now() - lnPress < 500) { let done = false; const fin = () => { if (done) return; done = true; document.removeEventListener("click", fin); setTimeout(go, 0); }; document.addEventListener("click", fin); setTimeout(fin, 700); }
    else go();
    return; }
  if (t.id === "nh-cat") {
    const f = t.form, isNew = t.value === "__new";
    f.elements.name.hidden = !isNew;
    const col = document.getElementById("nh-color"); if (col) col.hidden = !isNew;
    f.elements.sub.placeholder = isNew ? "Optional: leave empty for none" : "";
    if (isNew) f.elements.name.focus(); else f.elements.sub.focus();
    return;
  }
  if (t.dataset.rqty) { const r = app.settings.rules.find(x => x.id === t.dataset.rqty); if (r) { r.qty = Math.max(0, Math.min(99, parseInt(t.value, 10) || 0)); touchSettings(); } return; }
  if (t.name === "theme" && t.type === "radio") { setTheme(t.value); return; }
  if (t.dataset.rec && p) { const k = t.dataset.rec, v = t.value; recApply(p, t.dataset.id, (l, e) => recSet(l, e, p, k, v)); return; }
  if (t.name === "readers" && t.type === "checkbox") { app.settings.readers = t.checked; touchSettings(); for (const q of app.productions) { applyDefaults(q); touch(q); } toast(t.checked ? "Card readers added to your lists" : "Card readers taken off your lists"); return; }
  if (t.dataset && t.dataset.pksub !== undefined) { dd.sub = dd.sub || {}; dd.sub[t.dataset.pksub] = t.checked; const q = document.getElementById("rd-q-" + t.dataset.pksub); if (!t.checked && q && +q.value < 1) { q.value = 1; dd.q[t.dataset.pksub] = 1; } return; }
  if (t.name === "exportSku" && t.type === "checkbox") { app.settings.exportSku = t.checked; touchSettings(); return; }
  if (t.name === "helperOn" && t.type === "checkbox") { setHelper(t.checked); app.helperMissing = false; rerenderKeepScroll(); return; }
  if (t.name === "haptics" && t.type === "checkbox") { app.settings.haptics = t.checked; touchSettings(); buzz("tap"); return; }
  if (t.id === "f-u2on") { u2Fold(!t.checked ? null : false); if (t.checked) document.getElementById("f-u2dp")?.focus(); return; }
  if (t.id === "f-u2same") { document.getElementById("u2Dates").hidden = t.checked; return; }
  if (t.dataset.settitle) { app.settings.docTitle = t.value.trim().slice(0, 60); touchSettings(); toast("Title saved"); return; }
  if (t.dataset.pkq) { dd.q[t.dataset.pkq] = Math.max(1, Math.min(99, parseInt(t.value, 10) || 1)); return; }
  if (t.dataset.pkmedia) {
    const k = t.dataset.pkmedia, m = dd.media[t.dataset.type]; if (!m) return;
    if (k === "on") { m.on = t.checked; document.getElementById("pk-media").innerHTML = pkgMediaHtml(); }
    else if (k === "id") m.id = t.value; else m.qty = Math.max(1, Math.min(99, parseInt(t.value, 10) || 1));
    return;
  }
  if (t.dataset.rdhouse) {
    dd.house = t.value; cx.a = []; cx.b = [];
    if (dd.adds) { dd.adds.forEach(k => { dd[k] = {}; }); dd.media = {}; const ad = document.getElementById("pk-adds"); if (ad) ad.innerHTML = pkgAddsHtml(); const md = document.getElementById("pk-media"); if (md) md.innerHTML = pkgMediaHtml(); }
    ["when", "add", "ca", "cb", "cc"].forEach(k => { dd[k] = {}; const box = document.getElementById("pk-" + k); if (box) box.innerHTML = pickerHtml(k); });
    ["a", "b"].forEach(k => { const box = document.getElementById("cx-" + k); if (box) box.innerHTML = ""; });
    return;
  }
  if (t.dataset.pkfind) return;
  if (t.dataset.pkreader) { dd.reader = t.checked; t.closest(".pk-kind")?.classList.toggle("on", t.checked); return; }
  if (t.dataset.pkc || t.dataset.pks || t.dataset.pki) {
    const k = t.dataset.pkc || t.dataset.pks || t.dataset.pki, v = dd[k], prevWhen = k === "when" ? v.id : null;
    if (k === "when" && !dd.fixed) {   // the items picked stay picked while the menus move on
      dd.also = dd.also || [];
      if (t.dataset.pkc) { v.c = t.value; v.s = ""; if (isAnyCam(v.id)) v.id = ""; }
      else if (t.dataset.pks) { v.s = t.value; if (t.value === "*camera") { v.id = anyCamOf(dd.house); dd.also = []; } else if (isAnyCam(v.id)) v.id = ""; }
      else if (t.multiple) {   // ticks: what's ticked here, with what's ticked in other subcategories; the first one leads
        const here = new Set([...t.options].map(o => o.value).filter(Boolean)), on = [...t.selectedOptions].map(o => o.value).filter(Boolean);
        const before = [v.id, ...dd.also].filter(x => x && !isAnyCam(x)), all = [...before.filter(x => !here.has(x) || on.includes(x)), ...on.filter(x => !before.includes(x))];
        v.id = all[0] || ""; dd.also = all.slice(1);
      }
      else if (t.value) { if (!v.id || isAnyCam(v.id)) v.id = t.value; else if (v.id !== t.value && !dd.also.includes(t.value)) dd.also.push(t.value); }
      document.getElementById("pk-when-chips").innerHTML = pkWhenChips();
      if (t.dataset.pki && (t.multiple || prevWhen === v.id)) { if (!t.multiple) document.getElementById("pk-when").innerHTML = pickerHtml("when"); if (prevWhen === v.id) return; }
    }
    else if (pkMulti(k)) {   // what comes with it, and both sides of "doesn't work with": ticked items stay ticked while the menus move on
      if (t.dataset.pkc) { v.c = t.value; v.s = ""; }
      else if (t.dataset.pks) v.s = t.value;
      else if (t.multiple) {
        const here = new Set([...t.options].map(o => o.value).filter(Boolean)), on = [...t.selectedOptions].map(o => o.value).filter(Boolean), was = pkChosen(k);
        pkSetChosen(k, [...was.filter(x => !here.has(x) || on.includes(x)), ...on.filter(x => !was.includes(x))]); return;
      }
    }
    else if (t.dataset.pkc) { v.c = t.value; v.s = ""; v.id = ""; }
    else if (t.dataset.pks) { v.s = t.value; v.id = k === "when" && t.value === "*camera" ? anyCamOf(dd.house) : ""; }
    else v.id = t.value;
    if (t.dataset.pki && (k === "ca" || k === "cb") && t.multiple) {   // ticks: what's ticked here, with what's ticked in other subcategories
      const here = new Set([...t.options].map(o => o.value).filter(Boolean)), on = [...t.selectedOptions].map(o => o.value).filter(Boolean), list = cx[k[1]];
      cx[k[1]] = [...list.filter(x => !here.has(x) || on.includes(x)), ...on.filter(x => !list.includes(x))];
      v.id = ""; document.getElementById("cx-" + k[1]).innerHTML = cxChips(k[1]); return;
    }
    if (t.dataset.pki && (k === "ca" || k === "cb") && t.value) {  // picked: it joins the list above, and the picker is ready for another
      const list = cx[k[1]]; if (!list.includes(t.value)) list.push(t.value);
      v.id = ""; document.getElementById("cx-" + k[1]).innerHTML = cxChips(k[1]);
      document.getElementById("pk-" + k).innerHTML = pickerHtml(k); document.getElementById("pk-" + k + "-i")?.focus();
      return;
    }
    if (!t.dataset.pki && t.value) {  // chosen: the next menu opens by itself; a subcategory that's the only one is chosen too
      const box = document.getElementById("pk-" + k); box.innerHTML = pickerHtml(k);
      let next = box.querySelector(t.dataset.pkc ? "[data-pks]" : "[data-pki]");
      if (next && next.dataset.pks && next.options.length === 2 && next.options[1].value !== "*camera") { v.s = next.options[1].value; box.innerHTML = pickerHtml(k); next = box.querySelector("[data-pki]"); }
      pkOpen(next);
    } else if (!t.dataset.pki) { const box = document.getElementById("pk-" + k); box.innerHTML = pickerHtml(k); }
    if (k === "when" && prevWhen !== v.id) {
      dd.media = {}; const md = document.getElementById("pk-media"); if (md) md.innerHTML = pkgMediaHtml();
      const untouched = dd.adds.length === 1 && !(dd[dd.adds[0]] || {}).c;
      if (pkgKinds().length && untouched) { dd.adds = []; document.getElementById("pk-adds").innerHTML = ""; }
      else if (!pkgKinds().length && !dd.adds.length) { dd.adds = ["add0"]; dd.add0 = {}; dd.q.add0 = 1; document.getElementById("pk-adds").innerHTML = pkgAddsHtml(); }
    }
    if (t.dataset.pki && t.value && !t.multiple && k === "when" && dd.adds.length && !(dd[dd.adds[0]] || {}).c) pkOpen(document.getElementById("pk-" + dd.adds[0] + "-c"));  // then on to what comes with it
    return;
  }
  if (t.form && t.form.id === "meForm") { meSave(t.form); return; }
  if (t.form && t.form.id === "sendForm" && t.name === "fmt") { if (p) sendPrep(p, t.value); return; }
  if (!p) return;
  const f = t.dataset.f;
  if (t.dataset.cqty) { const ids = setQty(p, t.dataset.cqty, t.value, p.items[t.dataset.cqty] ? f : undefined); if (app.tab === "fav") rerenderKeepScroll(); else refreshRows(p, ids); return; }
  if (t.dataset.lqty) { listQty(p, () => setQty(p, t.dataset.lqty, t.value, f)); return; }
  if (t.dataset.kqty) { const { l, c } = kidRef(p, t.dataset.kqty); if (c) { c.qty = clampQ(t.value); touch(p); rerenderKeepScroll(); } return; }   // 0 or empty: a sub-item with no quantity (× removes it)
  if (t.dataset.ename) {  // a line renamed: its catalog item takes the name too, for the next lists
    const id = t.dataset.ename, l = p.items[id], e = ITEM.get(id);
    if (l && e && !l.custom) { const from = e.it.name; if (renameCatItem(e.h, id, l.name)) { syncLineNames(id, from, l.name); l.orig = l.name; toast(`Renamed in ${e.h.name}'s catalog too`); } }
    return;
  }
});
document.addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === "camDevOther") {  // a wireless video or focus system that isn't in the list, typed
    const p = cur(), c = p && camSel(p), n = f.elements.n.value.trim().slice(0, 60), k = f.dataset.k;
    if (c && n && (k === "vid" || k === "foc")) { c[k] = n; c[k + "U"] = 1; camSave(p); }
    closeModal(); rerenderKeepScroll(); return;
  }
  if (f.id === "camOther") {  // a camera that isn't in the catalog, by name
    const p = cur(), c = p && camSel(p), n = f.elements.n.value.trim().slice(0, 60);
    if (c && n) { c.id = ""; c.name = n; c.rec = {}; camSave(p); }
    closeModal(); rerenderKeepScroll(); return;
  }
  if (f.id === "welcomeForm") {
    const nm = f.elements.name.value.trim().slice(0, 80);
    app.settings.me = { ...(app.settings.me || {}), name: nm }; app.settings.welcomed = true; touchSettings();
    buzz("done"); app.view = "home"; app.justWelcomed = true; render(); window.scrollTo(0, 0); return;
  }
  if (f.id === "catItemForm") {
    const p = cur(), h = p && houseById(p.houseId);
    if (!h) return;
    const v = Object.fromEntries(new FormData(f).entries());
    if (!(v.name || "").trim()) { f.elements.name.focus(); return; }
    if (v.c === "__new") {
      const nm = (v.cnew || "").trim();
      if (!nm) { f.elements.cnew.focus(); return; }
      [v.c, v.s] = ensureCategory(h, nm, v.s === "__new" ? (v.snew || "").trim() || "General" : "", v.section);
    } else if (v.s === "__new") v.s = ensureSub(h, v.c, (v.snew || "").trim() || "General", v.section);
    let id = f.dataset.id;
    const was = id ? ITEM.get(id)?.it.name : "";
    // the lens's technical details: kept when the sheet showed them and they changed (or were put back to the catalog's)
    const lnOn = lnDraft && !document.getElementById("lnBox")?.hidden;
    if (lnOn) { const d = lnDraft, changed = lnSig(d) !== d._init;
      if (f.dataset.mode === "base") v.lens = d._reset && !changed ? null : changed ? lnToLens(d, (BITEM.get(id)?.lens || {}).note) : undefined;
      else if (changed || f.dataset.mode === "new") { const L = lnToLens(d); v.lens = Object.keys(L).length ? L : (f.dataset.mode === "own" ? null : undefined); } }
    lnDraft = null;
    if (f.dataset.mode === "new") id = createOwnItem(h, v); else { saveCatItem(h, id, v); syncLineNames(id, was, ITEM.get(id)?.it.name); }
    if (id) setNote(id, v.note);
    const e2 = id && ITEM.get(id);
    if (e2) { app.open.add(e2.c.id); app.open.add(e2.s.key); app.open.add(e2.s.key + "/" + grpOf(e2.it, e2.s)); }
    if (e2 && f.dataset.fromname) { closeModal(); fromCustomDone(p, { name: f.dataset.fromname, section: f.dataset.fromsec, favKey: f.dataset.fromfav, lineId: f.dataset.fromline }, id, true); return; }
    const addTo = f.dataset.addto;
    if (addTo && e2) { setQty(p, id, 1); if (p.items[id]) p.items[id].section = addTo; touch(p); }  // typed into the Cam list: it goes on the list too
    closeModal(); rerenderKeepScroll();
    if (e2 && !addTo) document.querySelector(`[data-row="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center" });
    if (addTo) document.querySelector(`form[data-custom="${CSS.escape(addTo)}"] input`)?.focus();
    toast(e2 ? `${f.dataset.mode === "new" ? "Added" : "Saved"} in ${e2.c.name}${e2.s.direct ? "" : " › " + e2.s.name}${addTo ? ", and on the list" : ""}` : "Saved");
    return;
  }
  if (f.id === "newHeadForm") {
    const p = cur(), h = p && houseById(p.houseId), v = Object.fromEntries(new FormData(f).entries());
    const name = (v.name || "").trim(), sub = (v.sub || "").trim();
    if (f.dataset.kind === "cat") {
      let cid, skey;
      if (v.cat === "__new") {
        if (!name) { f.elements.name.focus(); return; }
        const existed = h.categories.some(c => norm(c.name) === norm(name));
        [cid, skey] = ensureCategory(h, name, sub, v.section);
        const nc = h.categories.find(c => c.id === cid); if (nc && !existed) setCatColor(nc, pickedColor(f));
      } else {
        if (!sub) { f.elements.sub.focus(); return; }
        cid = v.cat; skey = ensureSub(h, cid, sub, v.section);
      }
      const sObj = subByKey(h, skey), c = sObj ? catOfSub(h, sObj) : null;
      app.open.add(cid); app.open.add(skey);
      if (app.cat !== "all") app.cat = cid;
      toast(sObj && !sObj.direct ? `Added ${c ? c.name : ""} › ${sObj.name}. Drag items onto it.` : `Added ${c ? c.name : ""}. Drag items onto its heading.`);
    } else {
      if (!name) { f.elements.name.focus(); return; }
      addSection(name, v.pos); toast(`Added ${name}`);
    }
    closeModal(); rerenderKeepScroll();
    return;
  }
  if (f.id === "cardForm") {
    const p = cur(); if (!p) return;
    const ids = []; let n = 0;
    for (const inp of f.querySelectorAll("[data-pick]")) {
      const k = Math.max(0, Math.min(9, parseInt(inp.value, 10) || 0)), mid = inp.dataset.pick;
      if (!k) continue;
      ids.push(...setQty(p, mid, (p.items[mid] ? p.items[mid].qty : 0) + k)); n += k;
    }
    closeModal();
    if (app.tab === "add" && !app.q.trim()) refreshRows(p, ids); else rerenderKeepScroll();
    if (n) toast(`Added ${n} card${n === 1 ? "" : "s"}`);
    return;
  }
  if (f.id === "motorForm") {
    const p = cur(); if (!p) return;
    const ids = []; let n = 0;
    for (const inp of f.querySelectorAll("[data-pick]")) {
      const k = Math.max(0, Math.min(9, parseInt(inp.value, 10) || 0)), mid = inp.dataset.pick;
      if (!k) continue;
      ids.push(...setQty(p, mid, (p.items[mid] ? p.items[mid].qty : 0) + k)); n += k;
    }
    closeModal();
    if (app.tab === "add" && !app.q.trim()) refreshRows(p, ids); else rerenderKeepScroll();
    if (n) toast(`Added ${n} motor${n === 1 ? "" : "s"}`);
    clashPrompt(p, ids);
    return;
  }
  if (f.id === "mfrForm") {
    const p = cur(), h = p && houseById(p.houseId), name = (f.elements.name.value || "").trim();
    if (!h) return;
    if (!name) { f.elements.name.focus(); return; }
    const n = name === f.dataset.b ? 0 : renameBrandInGroup(h, f.dataset.k, f.dataset.b, name);
    closeModal(); rerenderKeepScroll();
    if (n) toast(`${n} item${n === 1 ? "" : "s"} now under ${name}`);
    return;
  }
  if (f.id === "folderForm") {
    const p = cur(), h = p && houseById(p.houseId), name = (f.elements.name.value || "").trim();
    if (!h) return;
    if (!name) { f.elements.name.focus(); return; }
    const parent = f.dataset.parent, key = addFolder(h, parent, name, f.elements.section ? f.elements.section.value : undefined);
    if (!key) return;
    if (parent.includes("/")) { const [pc, ps] = splitKey(parent); app.open.add(pc); app.open.add(pc + "/" + ps); app.open.add(parent); app.open.add(key); }
    else { app.open.add(parent); app.open.add(key); }
    closeModal(); rerenderKeepScroll(); toast(`Added folder ${name}. Drag items into it.`);
    return;
  }
  if (f.id === "noteForm") {
    setNote(f.dataset.id, f.elements.note.value);
    closeModal();
    if (app.tab === "add" && !app.q.trim()) refreshRows(cur(), [f.dataset.id]); else rerenderKeepScroll();
    return;
  }
  if (f.id === "headForm") {
    const p = cur();
    const name = (f.elements.name.value || "").trim();
    if (!name) { f.elements.name.focus(); return; }
    setHead(f.dataset.scope, p ? houseById(p.houseId) : null, f.dataset.k, name);
    if (f.elements.color && p) { const c = houseById(p.houseId).categories.find(x => x.id === f.dataset.k); if (c) setCatColor(c, pickedColor(f)); }
    if (f.elements.split && p) setBrandSplit(houseById(p.houseId), f.dataset.k, f.elements.split.checked);
    if (f.elements.flat && p) setFlat(houseById(p.houseId), f.dataset.k, f.elements.flat.checked);
    closeModal(); rerenderKeepScroll();
    return;
  }
  if (f.id === "saveListForm") {
    const p = cur(); if (!p) return;
    const name = f.elements.name.value.trim(); if (!name) return;
    const arr = savedLists(), ex = arr.find(x => x.houseId === p.houseId && x.name.toLowerCase() === name.toLowerCase());
    const note = f.elements.note.value.trim();
    if (ex) { ex.items = listItemsOf(p); ex.name = name; if (note) ex.note = note; } else arr.push({ id: uid("sl-"), name, note, houseId: p.houseId, items: listItemsOf(p) });
    touchSettings(); closeModal(); toast(ex ? `Updated “${name}”` : `Saved “${name}” to Favorites › Lists`);
    return;
  }
  if (f.id === "editListForm") {
    const L = savedLists().find(x => x.id === f.dataset.id); if (!L) return;
    const name = f.elements.name.value.trim(); if (name) L.name = name;
    L.note = f.elements.note.value.trim();
    L.items = L.items.map((it, i) => ({ ...it, qty: Math.max(0, Math.min(999, parseInt(f.elements["q" + i].value, 10) || 0)) })).filter(it => it.qty > 0);
    touchSettings(); closeModal(); rerenderKeepScroll();
    return;
  }
  if (f.id === "prodForm") {
    const v = Object.fromEntries(new FormData(f).entries());
    const json = t => { try { return JSON.parse(t || "{}") || {}; } catch (err) { return {}; } };
    const fields = { name: v.name.trim(), company: v.company.trim(), dp: v.dp.trim(), ac: v.ac.trim(), acPhone: v.acPhone.trim(),
      prep: v.prep, shootStart: v.shootStart, shootEnd: v.shootEnd && v.shootEnd >= v.shootStart ? v.shootEnd : v.shootStart,
      shootDays: v.shootDays ? String(Math.max(0, parseInt(v.shootDays, 10) || 0)) : "", days: json(v.days),
      notes: (v.notes || "").trim(), notesRich: (() => { try { const m = JSON.parse(v.notesRich || "[]"); return Array.isArray(m) ? m : []; } catch (err) { return []; } })(), notesBold: false, notesSize: "m",
      houseId: document.getElementById("housePick").dataset.value };
    if (!fields.name) { document.getElementById("f-name").focus(); return; }
    if (!houseById(fields.houseId)) { const err = document.getElementById("houseErr"); if (err) err.hidden = false; document.querySelector("#housePick .house-opt")?.focus(); return; }
    let p = app.formFor ? mainOf(findProd(app.formFor)) : null;
    const src = !p && app.dupFrom && findProd(app.dupFrom);
    const u2on = !!v.u2on, oldQ = p ? unit2Of(p) : null;
    // switching the 2nd Unit off takes its list away: ask first when it has items
    if (!u2on && oldQ && totals(oldQ).lines && f.dataset.u2drop !== "1") {
      f.dataset.u2drop = "1"; const err = document.getElementById("u2Err");
      if (err) { err.textContent = `Tap Save again to remove the 2nd Unit and its ${totals(oldQ).lines} items.`; err.hidden = false; u2Fold(false); document.getElementById("u2Body").hidden = false; }
      return;
    }
    const was = app.pid;
    if (p) { Object.assign(p, fields); toast("Details saved"); }
    else if (src) { p = copyProduction(src, fields); delete p.unit2; if (p.mainOf) { delete p.mainOf; p.unit = ""; } app.productions.push(p); app.tab = "list"; toast(`Made ${p.name} with ${totals(p).lines} items`); }
    else {
      p = newProduction(fields); app.productions.push(p); app.tab = "add";
      const sl = v.startList && savedLists().find(x => x.id === v.startList);
      if (sl) { if (sl.houseId === p.houseId) { const r = applySavedList(p, sl, 1, "add"); app.tab = "list"; toast(`Started from “${sl.name}” · ${r.n} items`); } else toast(`“${sl.name}” is for another rental house, so the list starts empty.`); }
    }
    // the 2nd Unit: the same production and house; its own camera crew, and the main dates or its own
    let ask = false;
    if (u2on) {
      const same = !!v.u2_same, sd = json(v.u2_days);
      const qf = { name: p.name, company: p.company, houseId: p.houseId, dp: (v.u2_dp || "").trim(), ac: (v.u2_ac || "").trim(), acPhone: (v.u2_acPhone || "").trim(),
        unit: "2nd Unit", mainOf: p.id, sameDates: same, notes: p.notes, notesRich: clone(p.notesRich || []), notesBold: p.notesBold, notesSize: p.notesSize,  // the notes are the production's, on both lists
        ...(same ? { prep: p.prep, shootStart: p.shootStart, shootEnd: p.shootEnd, days: clone(p.days), shootDays: p.shootDays }
          : { prep: v.u2_prep || "", shootStart: v.u2_shootStart || "", shootEnd: v.u2_shootEnd && v.u2_shootEnd >= v.u2_shootStart ? v.u2_shootEnd : v.u2_shootStart || "", days: sd, shootDays: "" }) };
      let q = oldQ;
      const srcQ = src ? unit2Of(src) : null;
      if (q) Object.assign(q, qf);
      else { q = srcQ ? copyProduction(srcQ, qf) : newProduction(qf); app.productions.push(q); ask = !srcQ && totals(p).lines > 0; }
      p.unit2 = q.id; p.unit = "Main Unit"; touch(q);
    } else if (oldQ) {
      const unitWas = p.unit; deleteProductions([oldQ.id]); delete p.unit2; p.unit = "";
      undoable("Removed", "the 2nd Unit", () => { if (!findProd(oldQ.id)) app.productions.push(oldQ); p.unit2 = oldQ.id; p.unit = unitWas || "Main Unit"; touch(oldQ); touch(p); render(); });
    }
    else if (p.unit && !p.mainOf) p.unit = "";
    app.dupFrom = null;
    touch(p);
    // saved with shoot days that have all passed: it goes to the Archive by itself, so say where it is
    if (isArchived(p) && !(p.arch === "on")) setTimeout(() => toast("Its shoot days have passed, so it's in the Archive (Home › Archive)."), 1600);
    const stay = was && findProd(was) && mainOf(findProd(was)) === p ? was : p.id;
    app.pid = stay; app.view = "production"; app.q = ""; app.lq = ""; app.fq = ""; app.cat = "all"; render(); window.scrollTo(0, 0);
    if (ask) unit2StartDialog(p);
    return;
  }
  if (f.id === "sendForm") { const p = cur(); if (p) sendNow(p, f); return; }
  if (f.id === "clashForm") {
    const err = document.getElementById("rdErr"), say = m => { err.textContent = m; err.hidden = false; };
    if (!cx.a.length) return say("Choose the item.");
    if (!cx.b.length) return say("Choose what it doesn't work with.");
    if (cx.a.some(x => cx.b.includes(x))) return say("An item can't be on both sides.");
    const swap = (dd.cc && dd.cc.id) || "";
    if (swap && (cx.b.includes(swap) || cx.a.includes(swap))) return say("Choose a different item to use instead.");
    const why = (f.elements.why.value || "").trim().slice(0, 120), list = clashRules(), r = cx.id && list.find(x => x.id === cx.id);
    const v = { house: dd.house, a: [...cx.a], b: [...cx.b], swap, why };
    if (r) Object.assign(r, v); else list.push({ id: uid("x-"), ...v });
    touchSettings(); closeModal(); rerenderKeepScroll(); toast("Rule saved");
    return;
  }
  if (f.id === "ruleForm") {
    const err = document.getElementById("rdErr"), say = m => { err.textContent = m; err.hidden = false; };
    const when = dd.when.id;
    if (!when) return say("Choose the item you add.");
    const items = [];
    for (const m of Object.values(dd.media || {})) if (m.on && m.id) items.push([m.id, m.qty]);
    for (const k of dd.adds) {
      const sub = !!(dd.sub || {})[k], q = dd.q[k] ?? 1, qty = sub ? Math.max(0, q) : Math.max(1, q);
      if (dd[k] && dd[k].text !== undefined) { const t = dd[k].text.trim(); if (t) items.push(["", qty, t, sub]); }
      else if (dd[k]) for (const id of pkChosen(k)) items.push([id, qty, "", sub]);
    }
    if (!items.length) return say("Choose what comes with it.");
    if (items.some(([id]) => id && (id === when || (dd.also || []).includes(id)))) return say("Choose a different item to come with it.");
    if (dd.edit) app.settings.rules = app.settings.rules.filter(r => !(r.kind === "item" && r.when === dd.edit));  // the package as it now stands replaces the old one
    for (const [add, qty, text, sub] of items) {
      const ex = app.settings.rules.find(r => r.kind === "item" && r.when === when && (text ? r.text === text : r.add === add && !r.text) && !!r.sub === sub);
      if (ex) ex.qty = qty; else app.settings.rules.push({ id: uid("r-"), kind: "item", house: dd.house, when, add, qty, ...(text ? { text } : {}), ...(sub ? { sub: true } : {}) });
    }
    const sib = (app.settings.rules.find(r => r.kind === "item" && r.when === when && r.also) || {}).also || [];   // "Add to the package": the package keeps its items
    const also = isAnyCam(when) ? [] : [...new Set((dd.fixed ? sib : dd.also || []).filter(x => x && x !== when))];
    for (const r of app.settings.rules) if (r.kind === "item" && r.when === when) { if (also.length) r.also = also; else delete r.also; }
    for (const q of app.productions) if (applyDefaults(q).length) touch(q);   // lists already holding the item take the package as it now is
    const pr = app.settings.pkReaders || (app.settings.pkReaders = {}), hadR = !!pr[when] || !!(dd.edit && pr[dd.edit]);
    if (dd.edit && dd.edit !== when) delete pr[dd.edit];
    delete pr[when];
    if (hadR !== !!pr[when]) for (const q of app.productions) { applyDefaults(q); touch(q); }
    touchSettings(); closeModal(); rerenderKeepScroll(); toast(dd.edit ? "Package updated" : dd.fixed ? "Added to the package" : "Package saved"); dd.edit = "";
    return;
  }
  const p = cur();
  if (!p) return;
  if (f.dataset.custom) {
    const name = (f.elements.name.value || "").trim().slice(0, 120), sec = f.dataset.custom, h = houseById(p.houseId);
    if (!name) return;
    const g = h ? catalogGuess(h, name, sec) : { none: true };
    if (g.match) {  // it's already in the catalog: add that item
      const had = p.items[g.match];
      setQty(p, g.match, (had ? lineQty(had) : 0) + 1);
      if (!had && p.items[g.match]) p.items[g.match].section = sec;
      touch(p); rerenderKeepScroll(); toast(`Added ${ITEM.get(g.match).it.name} from ${h.name}'s catalog`);
    } else if (g.sub && g.sure) {  // a clear home in the catalog: save it there and add it
      const id = createOwnItem(h, { name, brand: g.brand || "", s: g.sub.key, g: g.group, section: sec });
      if (!id) return;
      setQty(p, id, 1); if (p.items[id]) p.items[id].section = sec;
      touch(p); rerenderKeepScroll();
      const e2 = ITEM.get(id); toast(`Added, and saved in ${h.name}'s catalog › ${e2 ? e2.c.name + (e2.s.direct ? "" : " › " + e2.s.name) : g.sub.name}`);
    } else if (g.sub || (!g.none && h)) {  // not sure where it goes in the catalog: ask, with a best guess picked
      catEditDialog(h, null, g.sub ? g.sub.key + (g.group ? "/" + g.group : "") : null, { name, addTo: sec, brand: g.brand });
      return;
    } else {  // nothing like it in the catalog (AKS…): just a line on this list
      addCustomLine(p, name, sec); rerenderKeepScroll();
    }
    document.querySelector(`form[data-custom="${CSS.escape(sec)}"] input`)?.focus();
    return;
  }
  if (f.dataset.kadd) {
    const name = (f.elements.name.value || "").trim(), l = p.items[f.dataset.kadd];
    if (!name || !l) return;
    (l.children = l.children || []).push({ id: uid("k"), name: name.slice(0, 120), qty: 1 });
    touch(p); rerenderKeepScroll();
    document.querySelector(`form[data-kadd="${CSS.escape(f.dataset.kadd)}"] input`)?.focus();
  }
});

/* ---------- drag to move: catalog items onto headings, gear list lines within and between sections ---------- */
function moveLine(p, id, sec, ref, after) {
  const l = p.items[id];
  if (!l || !allSections().some(s => s.id === sec)) return false;
  const from = l.section;
  const rows = (linesBySection(p)[sec] || []).map(([i]) => i).filter(i => i !== id);
  let at = ref ? rows.indexOf(ref) : -1;
  at = at < 0 ? rows.length : at + (after ? 1 : 0);
  rows.splice(at, 0, id);
  l.section = sec;
  rows.forEach((i, n) => { p.items[i].pos = n; });
  touch(p);
  return from !== sec;
}
const drag = { pending: false, on: false };
function dragTarget(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  if (drag.kind === "cat") {
    const t = el.closest("#tree [data-drop]"); if (!t) return null;
    if (t.matches("li[data-row]")) {  // over another item: land before or after it
      if (t.dataset.row === drag.id) return { el: t, self: true };
      const r = t.getBoundingClientRect();
      return { el: t, key: t.dataset.drop, ref: t.dataset.row, after: y > r.top + r.height / 2, brand: t.dataset.brand };
    }
    return looseZone(t, y) || { el: t, key: t.dataset.drop, brand: t.dataset.brand };
  }
  if (drag.kind === "cmfr") {
    const mh = el.closest("#tree .mfr-head[data-list]");
    if (mh) {
      if (mh.dataset.list === drag.id && mh.dataset.brand === drag.brand) return { el: mh, self: true };
      const r = mh.getBoundingClientRect();
      return { el: mh, list: mh.dataset.list, ref: mh.dataset.brand, after: y > r.top + r.height / 2 };
    }
    const gd = el.closest("#tree details.brand");
    if (gd) return gd.dataset.k === drag.id ? null : { el: gd.querySelector(":scope > summary"), list: gd.dataset.k, ref: null };
    const sd = el.closest("#tree details.sub");
    if (sd) return sd.dataset.k === drag.id ? null : { el: sd.querySelector(":scope > summary"), list: sd.dataset.k, ref: null };
    return null;
  }
  if (drag.kind === "cgrp") {
    const d = el.closest("#tree details.brand");
    if (d) {   // a folder: by its heading's top or bottom third, beside it; its middle, or anywhere in it open, inside it
      if (d.dataset.k === drag.id || d.dataset.k.startsWith(drag.id + GSEP)) return { el: d, self: true };
      const sm = d.querySelector(":scope > summary"), r = sm.getBoundingClientRect(), e = Math.max(12, r.height * .3), g = splitKey(d.dataset.k)[2], sub = d.closest("details.sub").dataset.k;
      if (y >= r.top && y < r.top + e) return { el: d, sub, ref: g, after: false };
      if (y <= r.bottom && y > r.bottom - e && !d.open) return { el: d, sub, ref: g, after: true };
      return { el: sm, sub, into: g };
    }
    const sd = el.closest("#tree details.sub");
    if (sd) {
      const r = sd.querySelector(":scope > summary").getBoundingClientRect(), e = Math.max(14, r.height * .3), cat = sd.closest("details.cat").dataset.k;
      if (y < r.top + e) return { el: sd, promote: true, cat, refSub: sd.dataset.k, after: false, side: "before" };
      if (y > r.bottom - e && y <= r.bottom) return { el: sd, promote: true, cat, refSub: sd.dataset.k, after: true, side: "after" };
      return { el: sd.querySelector(":scope > summary"), sub: sd.dataset.k, ref: null };
    }
    const cd = el.closest("#tree details.cat");   // on a category: a subcategory of it, at its end
    return cd ? { el: cd.querySelector(":scope > summary"), promote: true, cat: cd.dataset.k, refSub: null, after: true } : null;
  }
  if (drag.kind === "ccat") {
    const d = el.closest("#tree details.cat"); if (!d) return null;
    if (d.dataset.k === drag.id) return { el: d, self: true };
    const r = d.querySelector(":scope > summary").getBoundingClientRect();
    return { el: d, ref: d.dataset.k, after: y > r.top + r.height / 2 };
  }
  if (drag.kind === "csub") {
    const ul = el.closest("#tree .cat-body > ul.items.direct");   // a block of the category's own items: above it or below it
    if (ul) {
      const r = ul.getBoundingClientRect(), prev = ul.previousElementSibling, ids = [...ul.querySelectorAll("li[data-row]")].map(li => li.dataset.row);
      return { el: ul, cat: ul.closest("details.cat").dataset.k, block: true, ref: "_", anchor: prev && prev.matches("details.sub") ? prev.dataset.k : "", ids, after: y > r.top + r.height / 2 };
    }
    const d = el.closest("#tree details.sub");
    if (d) {
      if (d.dataset.k === drag.id) return { el: d, self: true };
      const r = d.querySelector(":scope > summary").getBoundingClientRect();
      return { el: d, cat: d.closest("details.cat").dataset.k, ref: d.dataset.k, after: y > r.top + r.height / 2 };
    }
    const c = el.closest("#tree details.cat");
    if (!c) return null;
    const cs = c.querySelector(":scope > summary"), r = cs.getBoundingClientRect(), e = Math.max(14, r.height * .3);
    if (y >= r.top && y < r.top + e) return { el: c, toCat: true, refCat: c.dataset.k, after: false, side: "before" };   // a category's heading, top or bottom third: a category of its own there
    if (y <= r.bottom && y > r.bottom - e) return { el: c, toCat: true, refCat: c.dataset.k, after: true, side: "after" };
    return { el: cs, cat: c.dataset.k, ref: null };
  }
  if (drag.kind === "sec") {
    const sc = el.closest("#listSecs .section[data-sec]"); if (!sc) return null;
    if (sc.dataset.sec === drag.id) return { el: sc, self: true };
    const r = sc.getBoundingClientRect(), col = (allSections().find(x => x.id === sc.dataset.sec) || {}).column || "L";
    return { el: sc, ref: sc.dataset.sec, after: y > r.top + r.height / 2, col };
  }
  const line = el.closest("[data-line]");
  if (line) {
    if (line.dataset.line === drag.id) return { el: line, self: true };
    const r = line.getBoundingClientRect();
    return { el: line, sec: line.closest("[data-sec]").dataset.sec, ref: line.dataset.line, after: y > r.top + r.height / 2 };
  }
  const sec = el.closest("[data-sec]");
  return sec ? { el: sec, sec: sec.dataset.sec, ref: null } : null;
}
/* where a drop would land, in words, for the label that follows the finger */
function dropLabel(t) {
  const p = cur(), h = p && houseById(p.houseId);
  if (!h) return "";
  const at = name => (t.after ? "after " : "before ") + name;   // a move within its own list says where in it
  if (drag.kind === "cat" && t.side) return t.side + " " + t.label;
  if (drag.kind === "cat" && t.ref) {
    const e = ITEM.get(drag.id), r = ITEM.get(t.ref);
    if (e && r && e.s === r.s && grpOf(e.it, e.s) === grpOf(r.it, r.s) && (!t.brand || t.brand === e.it.brand)) return at(r.it.name);
  }
  if (drag.kind === "cat" && t.key) {
    const [c, s, g] = splitKey(t.key), sub = subOf(h, c, s);
    if (!sub) return "";
    const into = t.ref ? "" : "into ";
    if (sub.direct) return into + (catOfSub(h, sub)?.name || "");
    return into + sub.name + (g && g !== NOFOLDER ? " › " + headLabel(h, sub.key + "/" + g, g) : "") + (t.brand ? " › " + t.brand : "");
  }
  if (drag.kind === "csub" && t.toCat) return `category ${t.after ? "after" : "before"} ${h.categories.find(c => c.id === t.refCat)?.name || ""}`;
  if (drag.kind === "csub" && t.block) { const n = t.ids[t.after ? t.ids.length - 1 : 0]; return at(ITEM.get(n)?.it.name || ""); }
  if (drag.kind === "csub" && t.ref && catOfSub(h, subByKey(h, drag.id))?.id === t.cat) return at(subByKey(h, t.ref)?.name || "");
  if (drag.kind === "csub" && t.cat) return h.categories.find(c => c.id === t.cat)?.name || "";
  if (drag.kind === "cgrp" && t.promote) return t.refSub ? `subcategory ${t.after ? "after" : "before"} ${subByKey(h, t.refSub)?.name || ""}` : `subcategory of ${h.categories.find(c => c.id === t.cat)?.name || ""}`;
  if (drag.kind === "cgrp" && t.into) return "into " + headLabel(h, t.sub + "/" + t.into, t.into);
  if (drag.kind === "cgrp" && t.ref && splitKey(drag.id).slice(0, 2).join("/") === t.sub) return at(headLabel(h, t.sub + "/" + t.ref, t.ref));
  if (drag.kind === "cgrp" && t.sub) return subByKey(h, t.sub)?.name || "";
  if (drag.kind === "ccat" && t.ref) return at(h.categories.find(c => c.id === t.ref)?.name || "");
  if (drag.kind === "cmfr") {
    if (t.list === drag.id && t.ref) return (t.after ? "after " : "before ") + t.ref;
    const [c, sId, g] = splitKey(t.list || ""), sub = subOf(h, c, sId);
    return sub ? sub.name + (g ? " › " + headLabel(h, t.list, g) : "") : "";
  }
  if (drag.kind === "line" && t.ref && p.items[drag.id] && p.items[t.ref] && t.sec === p.items[drag.id].section) return at(p.items[t.ref].name || ITEM.get(t.ref)?.it.name || "");
  if (drag.kind === "line" && t.sec) return secName(t.sec);
  if (drag.kind === "sec" && t.ref) return `${t.col === "R" ? "right" : "left"} column, ${t.after ? "after" : "before"} ${secName(t.ref)}`;
  return "";
}
function paintTarget(t) {
  document.querySelectorAll(".drop-on, .drop-before, .drop-after").forEach(n => n.classList.remove("drop-on", "drop-before", "drop-after"));
  if (t && !t.self) t.el.classList.add(t.side ? "drop-" + t.side : t.ref ? (t.after ? "drop-after" : "drop-before") : "drop-on");
}
/* an item held by a folder's heading: its top edge puts the item just above that folder, its bottom edge (or the foot of the open
   folder) just below it, the middle in it. The same below the last folder, and between them. Where the folder sits among
   others: a subcategory among its category's, a folder among its type-grouped subcategory's. */
function looseZone(t, y) {
  const h = houseById(cur().houseId), at = (d, side) => {
    const sub = d.classList.contains("sub"), sd = !sub && d.closest("details.sub");
    if (!sub && !(d.classList.contains("brand") && !d.classList.contains("fmt") && sd && subByKey(h, sd.dataset.k)?.groupBy)) return null;
    const boxId = sub ? d.closest("details.cat").dataset.k : sd.dataset.k, folder = sub ? d.dataset.k : splitKey(d.dataset.k)[2];
    const label = sub ? subByKey(h, folder)?.name || "" : headLabel(h, d.dataset.k, folder);
    return { el: d, key: sub ? boxId + "/_" : boxId + "/" + NOFOLDER, side, boxId, folder, label };
  };
  const fd = t.closest("details.brand, details.sub, details.cat"); if (!fd) return null;
  const sm = fd.querySelector(":scope > summary");
  if (sm && (t === sm || sm.contains(t)) && !fd.classList.contains("cat")) {
    const r = sm.getBoundingClientRect(), e = Math.max(16, r.height * .3);   // the heading's top and bottom thirds: beside the folder; its middle: into it
    return y < r.top + e ? at(fd, "before") : !fd.open && y > r.bottom - e ? at(fd, "after") : null;
  }
  if (t !== fd) return null;   // an empty folder's "drag here", a manufacturer's heading: in it
  if (!fd.classList.contains("cat") && y > fd.getBoundingClientRect().bottom - 14) return at(fd, "after");
  // in an open category or type-grouped subcategory, below its folders (by "+ New item"): after the last one above
  const kids = [...fd.querySelectorAll(fd.classList.contains("cat") ? ":scope > .cat-body > details.sub" : ":scope > details.brand")].filter(d => d.getBoundingClientRect().bottom <= y + 1);
  return kids.length ? at(kids[kids.length - 1], "after") : null;
}
/* the part of the screen the list shows in: below the bar at the top, above the tab bar at the bottom */
function dragBounds() {
  const bar = document.querySelector(".bar"), nav = document.querySelector(".navbar");
  const top = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0, H = window.innerHeight;
  const bot = nav && !nav.hidden && nav.offsetHeight ? Math.min(H, nav.getBoundingClientRect().top) : H;
  return { top, bot: bot > top + 40 ? bot : H };
}
/* the label that follows the finger: what is moved, and where it would land. It rides above the finger, so the place it would
   land (under the finger) stays in sight */
function ghostSet(dest) {
  const g = drag.ghost; if (!g) return;
  g.innerHTML = `<b>${esc(drag.label0)}</b>${dest ? `<span>→ ${esc(dest)}</span>` : ""}`;
  const w = g.offsetWidth, hh = g.offsetHeight;
  g.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, drag.x - w / 2)))}px, ${Math.round(Math.max(4, drag.y - hh - 44))}px)`;
}
function moveDrag() {
  const chip = drag.kind !== "line" ? document.elementFromPoint(drag.x, drag.y)?.closest(".chip[data-cat]") : null;
  if (chip) {
    paintTarget(null); drag.target = null;
    const name = chip.dataset.cat === "all" ? "all categories" : chip.textContent.replace(/\d+/g, "").trim();
    ghostSet("show " + name);
    if (drag.chip !== chip.dataset.cat) {
      clearTimeout(drag.ct); drag.chip = chip.dataset.cat;
      drag.ct = setTimeout(() => { if (drag.on && drag.chip === chip.dataset.cat) showCategoryWhileDragging(chip.dataset.cat); }, 450);
    }
    return;
  }
  clearTimeout(drag.ct); drag.chip = null;
  // a finger over the bar at the top or the tab bar at the bottom (where the page scrolls) drops at the list's edge
  const { top, bot } = dragBounds(), y = Math.min(Math.max(drag.y, top + 2), bot - 2);
  drag.target = dragTarget(drag.x, y);
  paintTarget(drag.target);
  ghostSet(drag.target && !drag.target.self ? dropLabel(drag.target) : "");
  // hovering a closed heading opens it, so an item can travel into a collapsed group
  const sum = drag.kind === "ccat" ? null : document.elementFromPoint(drag.x, y)?.closest(drag.kind === "csub" ? "#tree details.cat > summary" : drag.kind === "cgrp" || drag.kind === "cmfr" ? "#tree details.cat > summary, #tree details.sub > summary" : "#tree summary");
  const d = sum && !(drag.target && drag.target.side) && sum.parentElement;   // not by a heading's edge: that's above or below it
  if (d && !d.open) {
    const moved = drag.hx === undefined || Math.hypot(drag.x - drag.hx, drag.y - drag.hy) > 24;
    if (drag.hover !== d || moved) {
      clearTimeout(drag.ht); drag.hover = d; drag.hx = drag.x; drag.hy = drag.y;
      drag.ht = setTimeout(() => { if (drag.on && drag.hover === d) { d.open = true; moveDrag(); } }, d.classList.contains("cat") ? 600 : 800);
    }
  } else { clearTimeout(drag.ht); drag.hover = null; drag.hx = undefined; }
}
function showCategoryWhileDragging(cat) {
  const p = cur(), h = p && houseById(p.houseId);
  if (!h || app.cat === cat) return;
  app.cat = cat;
  if (cat !== "all") app.open.add(cat);
  // keep the element the finger started on in the page, or a phone stops sending the drag and scrolls instead
  const tree = document.getElementById("tree");
  if (drag.origin && tree.contains(drag.origin)) {
    let hold = document.getElementById("dragHold");
    if (!hold) { hold = document.createElement("div"); hold.id = "dragHold"; hold.setAttribute("aria-hidden", "true"); hold.style.cssText = "position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;"; document.body.appendChild(hold); }
    hold.appendChild(drag.origin);
  }
  tree.innerHTML = treeHtml(p, h);
  document.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(c.dataset.cat === cat)));
  const bar = document.querySelector(".bar");
  window.scrollTo(0, Math.max(0, tree.getBoundingClientRect().top + window.scrollY - (bar ? bar.getBoundingClientRect().height : 0) - 8));
  drag.row = document.querySelector(`[data-row="${CSS.escape(drag.id)}"]`) || drag.row;
}
function startDrag() {
  drag.on = true;
  const g = document.createElement("div");
  drag.label0 = drag.label || drag.row?.querySelector(".nm")?.textContent.trim() || "";
  g.className = "drag-ghost"; g.textContent = drag.label0;
  document.body.appendChild(g); drag.ghost = g;
  drag.row?.classList.add("dragging"); document.body.classList.add("is-dragging");
  if (drag.kind === "sec") {  // the sections fold to their headings while one is moved, with the page's two columns marked; the one held stays under the finger
    const wrap = document.getElementById("listSecs"), t0 = drag.row ? drag.row.getBoundingClientRect().top : 0;
    if (wrap) { wrap.classList.add("sec-drag"); if (drag.row) window.scrollBy(0, drag.row.getBoundingClientRect().top - t0); }
  }
  if (["ccat", "csub", "cgrp", "cmfr"].includes(drag.kind)) {  // the same in the catalog: while a heading is moved, every list folds to its headings, the one held stays under the finger
    const tree = document.getElementById("tree"), t0 = drag.row ? drag.row.getBoundingClientRect().top : 0;
    if (tree) { tree.classList.add("fold-" + drag.kind); if (drag.row) window.scrollBy(0, drag.row.getBoundingClientRect().top - t0); }
  }
  const loop = () => {
    if (!drag.on) return;
    const { top, bot } = dragBounds();
    const m = 44, H = bot, y = drag.y;   // a narrow band at each edge, so the rows next to the tab bar can still be dropped by
    // nothing above the catalog takes a drop, so once its top is in view, stop scrolling up
    const tree = drag.kind !== "line" && document.getElementById("tree");
    const atTop = tree && tree.getBoundingClientRect().top >= top;
    const v = y < top ? 0 : y < top + m ? (atTop ? 0 : -Math.min(18, Math.ceil((top + m - y) / 5))) : y > H - m ? Math.min(18, Math.ceil((y - (H - m)) / 5)) : 0;
    if (v) { window.scrollBy(0, v); moveDrag(); }
    drag.raf = requestAnimationFrame(loop);
  };
  drag.raf = requestAnimationFrame(loop);
}
/* after a drop in the catalog: what was moved shows where the finger let it go and lights up a moment, so even a move of one place is seen */
function dropFlash(sel, y0) {
  const el = document.querySelector(sel); if (!el) return;
  const r = el.getBoundingClientRect(), { top, bot } = dragBounds();
  if (y0 != null) window.scrollBy(0, r.top + r.height / 2 - y0);
  else if (r.top < top || r.bottom > bot) window.scrollBy(0, r.top - (top + bot - r.height) / 2);
  const r2 = el.getBoundingClientRect();   // all of it in sight, clear of the bars
  if (r2.bottom > bot - 6) window.scrollBy(0, r2.bottom - bot + 6); else if (r2.top < top + 6) window.scrollBy(0, r2.top - top - 6);
  replay(el, "flash");
}
function endDrag(drop) {
  const { on, target: t, kind, id, brand: dragBrand } = drag;
  cancelAnimationFrame(drag.raf); clearTimeout(drag.ht); clearTimeout(drag.ct); drag.chip = null; drag.origin = null;
  document.getElementById("dragHold")?.remove();
  drag.ghost?.remove(); drag.row?.classList.remove("dragging"); document.body.classList.remove("is-dragging"); paintTarget(null);
  document.getElementById("listSecs")?.classList.remove("sec-drag");
  // the catalog opens back up around the heading that was held, which stays where the finger left it
  const tree = document.getElementById("tree"), held = drag.row, heldY = tree && /\bfold-c/.test(tree.className) && held && held.isConnected ? held.getBoundingClientRect().top : null;
  if (tree) tree.classList.remove("fold-ccat", "fold-csub", "fold-cgrp", "fold-cmfr");
  if (heldY !== null) window.scrollBy(0, held.getBoundingClientRect().top - heldY);
  const eb = dragBounds(), dropY = Math.min(Math.max(drag.y, eb.top + 2), eb.bot - 2);   // where it was let go: what moved shows there
  Object.assign(drag, { pending: false, on: false, ghost: null, target: null, hover: null, row: null });
  if (!on) {
    if (drop && kind === "cat" && cur()) catEditDialog(houseById(cur().houseId), id);
    return;
  }
  drag.until = Date.now() + 400; drag.ux = drag.x; drag.uy = drag.y;  // swallow the click that follows the drop, at the drop point
  const p = cur();
  if (!drop || !t || t.self || !p) return;
  if (kind === "cat") {
    const h = houseById(p.houseId);
    const e0 = ITEM.get(id), before = e0 && e0.s.key + "/" + grpOf(e0.it, e0.s);
    let moved = moveCatItem(h, id, t.key);
    if (t.side) moved = placeLoose(h, id, t) || moved;
    else {
      if (t.ref) moved = reorderItem(h, id, t.ref, t.after) || moved;
      if (t.brand && t.brand !== ITEM.get(id)?.it.brand) moved = setItemBrand(h, id, t.brand) || moved;
      moved = syncLoose(h, id, t.ref) || moved;
    }
    if (moved) {
      const e = ITEM.get(id), g = grpOf(e.it, e.s);
      app.open.add(e.c.id); app.open.add(e.s.key); app.open.add(e.s.key + "/" + g);
      rerenderKeepScroll(); dropFlash(`#tree li[data-row="${CSS.escape(id)}"]`, dropY);
      if (t.brand) toast(`Moved to ${t.brand}`);
      else if (before !== e.s.key + "/" + g) toast(e.s.direct ? `Moved to ${e.c.name}` : `Moved to ${e.s.name}${g ? " › " + headLabel(h, e.s.key + "/" + g, g) : ""}`);
    }
  } else if (kind === "cmfr") {
    const h = houseById(p.houseId);
    if (moveBrand(h, id, dragBrand, t.list, t.ref, t.after)) {
      const [c, sId, g] = splitKey(t.list), sub = subOf(h, c, sId);
      if (sub) { app.open.add(catOfSub(h, sub)?.id); app.open.add(sub.key); if (g) app.open.add(t.list); }
      rerenderKeepScroll(); dropFlash(`#tree li.mfr-head[data-list="${CSS.escape(t.list)}"][data-brand="${CSS.escape(dragBrand)}"]`, dropY);
      if (t.list !== id && sub) toast(`${dragBrand} moved to ${sub.name}${g ? " › " + headLabel(h, t.list, g) : ""}`);
    }
  } else if (kind === "cgrp" && t.promote) {
    const h = houseById(p.houseId), snap = clone((app.settings.catalog || {})[h.id] || {}), r = promoteGroup(h, id, t.cat, t.refSub, t.after);
    if (r) {
      app.open.add(t.cat); rerenderKeepScroll(); dropFlash(`#tree details.sub[data-k="${CSS.escape(r.key)}"] > summary`, dropY);
      undoable(r.removed ? `Made a subcategory; removed the empty ${r.removed}:` : "Made a subcategory:", r.name, () => { (app.settings.catalog || (app.settings.catalog = {}))[h.id] = snap; applyCatalog(); touchSettings(); rerenderKeepScroll(); });
    }
  } else if (kind === "cgrp") {
    const h = houseById(p.houseId), nk = placeGroup(h, id, t.sub, t.into ? t : t.ref ? t : { into: "", ref: null });
    if (nk) {
      const to = subByKey(h, t.sub);
      app.open.add(t.sub); if (to) app.open.add(catOfSub(h, to).id);
      for (let x = gParent(splitKey(nk)[2]); x; x = gParent(x)) app.open.add(t.sub + "/" + x);   // the folders it is now in, open
      rerenderKeepScroll(); dropFlash(`#tree details.brand[data-k="${CSS.escape(nk)}"] > summary`, dropY);
      if (splitKey(id)[0] + "/" + splitKey(id)[1] !== t.sub && to) toast(`Moved to ${to.name}`);
    }
  } else if (kind === "sec") {
    if (moveSection(id, t.ref, t.after, t.col)) {
      rerenderKeepScroll();
      const el = document.querySelector(`#listSecs [data-sec="${CSS.escape(id)}"]`), bar = document.querySelector(".bar");
      if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - (bar ? bar.getBoundingClientRect().height : 0) - 12));
      replay(el, "sec-moved");
      toast(`${secName(id)}: ${t.col === "R" ? "right" : "left"} column of the page`);
    } else rerenderKeepScroll();
  } else if (kind === "ccat") {
    if (moveCat(houseById(p.houseId), id, t.ref, t.after)) { rerenderKeepScroll(); dropFlash(`#tree details.cat[data-k="${CSS.escape(id)}"] > summary`, dropY); }
  } else if (kind === "csub") {
    const h = houseById(p.houseId);
    if (t.toCat) {
      const snap = clone((app.settings.catalog || {})[h.id] || {}), r = promoteSub(h, id, t.refCat, t.after);
      if (r) { app.open.add(r.id); rerenderKeepScroll(); dropFlash(`#tree details.cat[data-k="${CSS.escape(r.id)}"] > summary`, dropY); undoable("Made a category:", r.name, () => { (app.settings.catalog || (app.settings.catalog = {}))[h.id] = snap; applyCatalog(); touchSettings(); rerenderKeepScroll(); }); }
      return;
    }
    const from = catOfSub(h, subByKey(h, id))?.id;
    if (t.block ? subByBlock(h, id, t) : moveSub(h, id, t.cat, t.ref, t.after)) { app.open.add(t.cat); rerenderKeepScroll(); dropFlash(`#tree details.sub[data-k="${CSS.escape(id)}"] > summary`, dropY); if (from !== t.cat) toast(`Moved to ${h.categories.find(c => c.id === t.cat)?.name || ""}`); }
  } else {
    const moved = moveLine(p, id, t.sec, t.ref, t.after);
    rerenderKeepScroll();
    if (moved) toast(`Moved to ${secName(t.sec)}`);
  }
}
const press = { t: 0 };
function cancelPress() { clearTimeout(press.t); press.t = 0; }
document.addEventListener("pointerdown", e => {
  const row = !e.target.closest("[data-drag], button:not(.nm-btn), a, input, select, textarea, summary") && e.target.closest("#tree li.item[data-row]");
  if (row && e.button <= 0) {
    cancelPress();
    Object.assign(press, { x: e.clientX, y: e.clientY, row });
    press.t = setTimeout(() => {
      press.t = 0;
      if (!row.isConnected) return;
      press.fired = Date.now();  // the click that ends this press must not open the note
      if (!row.classList.contains("edit")) { toast("To move items, tap ✎ Edit catalog first"); return; }
      Object.assign(drag, { kind: "cat", id: row.dataset.row, brand: undefined, label: "", row, origin: row, x0: press.x, y0: press.y, x: press.x, y: press.y, pending: true, on: false, target: null });
      startDrag(); moveDrag();
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (err) {}
    }, 420);
  }
  const hd = e.target.closest("[data-drag]");
  if (!hd || e.button > 0) return;
  e.preventDefault();
  const k = hd.dataset.drag;
  Object.assign(drag, { kind: k, id: hd.dataset.id, brand: hd.dataset.b, label: hd.dataset.label || "", origin: hd.closest("li, details") || hd, row: ["ccat", "csub", "cgrp"].includes(k) ? hd.closest("details") : k === "sec" ? hd.closest(".section") : hd.closest("li"), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pending: true, on: false, target: null });
  try { hd.setPointerCapture(e.pointerId); } catch (err) {}
});
document.addEventListener("pointermove", e => {
  if (press.t && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) cancelPress();  // it's a scroll, not a long press
  if (!drag.pending) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (!drag.on) { if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 6) return; startDrag(); }
  e.preventDefault();
  moveDrag();
}, { passive: false });
document.addEventListener("pointerup", () => { cancelPress(); if (drag.pending) endDrag(true); });
// once a long-press drag is on, the finger moves the item, not the page
document.addEventListener("touchmove", e => { if (drag.on) e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", e => { if (drag.on || (press.t && e.target.closest && e.target.closest("#tree li.item"))) e.preventDefault(); });
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("summary [data-drag]")) e.preventDefault(); }, true);
document.addEventListener("pointercancel", () => { cancelPress(); if (drag.pending) endDrag(false); });
document.addEventListener("click", e => { if (press.fired && Date.now() - press.fired < 1500) { press.fired = 0; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("click", e => { if (drag.until && Date.now() < drag.until && Math.hypot(e.clientX - drag.ux, e.clientY - drag.uy) < 16) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('span[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
});
/* keyboard: arrow keys on a category's or subcategory's handle move it */
document.addEventListener("keydown", e => {
  const hd = e.target.closest && e.target.closest('[data-drag="ccat"], [data-drag="csub"], [data-drag="cgrp"], [data-drag="cmfr"]');
  if (!hd || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const p = cur(), h = p && houseById(p.houseId), id = hd.dataset.id, up = e.key === "ArrowUp";
  if (!h) return;
  if (hd.dataset.drag === "cmfr") {
    const names = brandsIn(h, id), i = names.indexOf(hd.dataset.b);
    if (up && i > 0) moveBrand(h, id, hd.dataset.b, id, names[i - 1], false); else if (!up && i < names.length - 1) moveBrand(h, id, hd.dataset.b, id, names[i + 1], true); else return;
    rerenderKeepScroll();
    document.querySelector(`[data-drag="cmfr"][data-id="${CSS.escape(id)}"][data-b="${CSS.escape(hd.dataset.b)}"]`)?.focus();
    return;
  } else if (hd.dataset.drag === "cgrp") {
    const [c, sId, g] = splitKey(id), sub = subOf(h, c, sId); if (!sub) return;
    const gs = subGroupNames(h, sub), i = gs.indexOf(g);
    if (up && i > 0) moveGroup(h, id, sub.key, gs[i - 1], false); else if (!up && i < gs.length - 1) moveGroup(h, id, sub.key, gs[i + 1], true); else return;
  } else if (hd.dataset.drag === "ccat") {
    const ids = h.categories.map(c => c.id), i = ids.indexOf(id);
    if (up && i > 0) moveCat(h, id, ids[i - 1], false); else if (!up && i < ids.length - 1) moveCat(h, id, ids[i + 1], true); else return;
  } else {
    const sub = subByKey(h, id), c = sub && catOfSub(h, sub); if (!c) return;
    const keys = c.subcategories.map(x => x.key), i = keys.indexOf(id), ci = h.categories.indexOf(c);
    if (up && i > 0) moveSub(h, id, c.id, keys[i - 1], false);
    else if (!up && i < keys.length - 1) moveSub(h, id, c.id, keys[i + 1], true);
    else if (up && ci > 0) { const pc = h.categories[ci - 1]; moveSub(h, id, pc.id, null); app.open.add(pc.id); }
    else if (!up && ci < h.categories.length - 1) { const nc = h.categories[ci + 1]; moveSub(h, id, nc.id, nc.subcategories[0]?.key || null, false); app.open.add(nc.id); }
    else return;
  }
  rerenderKeepScroll();
  document.querySelector(`[data-drag="${hd.dataset.drag}"][data-id="${CSS.escape(id)}"]`)?.focus();
});
/* keyboard: arrow keys on a section's grip move it up or down (past the last of the left column it goes to the right column) */
document.addEventListener("keydown", e => {
  const hd = e.target.closest && e.target.closest('[data-drag="sec"]');
  if (!hd || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const AS = allSections(), i = AS.findIndex(s => s.id === hd.dataset.id), up = e.key === "ArrowUp", nb = AS[up ? i - 1 : i + 1];
  if (i < 0 || !nb) return;
  if (moveSection(hd.dataset.id, nb.id, !up, nb.column)) { rerenderKeepScroll(); document.querySelector(`[data-drag="sec"][data-id="${CSS.escape(hd.dataset.id)}"]`)?.focus(); }
});
/* keyboard: arrow keys on a line's handle move it up or down, across sections at the ends */
document.addEventListener("keydown", e => {
  const hd = e.target.closest && e.target.closest('[data-drag="line"]');
  if (!hd || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const p = cur(), id = hd.dataset.id, l = p && p.items[id];
  if (!l) return;
  const by = linesBySection(p), ids = by[l.section].map(([i]) => i), i = ids.indexOf(id), up = e.key === "ArrowUp";
  const AS = allSections(), si = AS.findIndex(s => s.id === l.section);
  if (up && i > 0) moveLine(p, id, l.section, ids[i - 1], false);
  else if (!up && i < ids.length - 1) moveLine(p, id, l.section, ids[i + 1], true);
  else if (up && si > 0) moveLine(p, id, AS[si - 1].id, null);
  else if (!up && si < AS.length - 1) { const nx = AS[si + 1].id, first = by[nx][0]; moveLine(p, id, nx, first ? first[0] : null, false); }
  else return;
  rerenderKeepScroll();
  document.querySelector(`[data-drag="line"][data-id="${CSS.escape(id)}"]`)?.focus();
});

/* the duplicates review of 26.11 (Utopia): what the user chose, done once on his own catalog. True when it changed something */
function migrateDups1() {
  const st = app.settings; if ((st.migr || {}).dups1) return false;
  const ed = (st.catalog || {}).utopia; (st.migr || (st.migr = {})).dups1 = 1;
  if (!ed) return true;
  const cat = n => (ed.cats || []).find(c => c.name.trim().toLowerCase() === n);
  const grip = cat("grip"), aks = cat("aks");
  if (Array.isArray(ed.newItems)) {
    ed.newItems = ed.newItems.filter(d => !(grip && d.c === grip.id && ["Danna Dolly", "Apple Box 10", "Apple Box 20", "Mafer"].includes(d.name)));
    for (const d of ed.newItems) {
      const m = /^Metallini (Long|Short)$/.exec(d.name);
      if (m) Object.assign(d, { name: "Matthews Matthellini " + m[1], brand: "Matthews", sku: "LA-MET", c: "grip", s: "clamps", section: "grip" });
    }
  }
  const io = ed.items || (ed.items = {});
  for (const n of ["5", "10", "20", "30", "40"]) io["utopia:utopia-apple-box-50x30x" + n] = { ...(io["utopia:utopia-apple-box-50x30x" + n] || {}), name: "Utopia Apple Box " + n };
  (ed.hidden || (ed.hidden = {}))["utopia:matthews-matthellini-clamp"] = true;
  if (aks) io["utopia:utopia-magliner-cart"] = { ...(io["utopia:utopia-magliner-cart"] || {}), c: aks.id, s: "_", section: "accessories" };
  return true;
}

/* ---------- start ---------- */
app.productions = lsGet(LS_KEY, []);
if (!Array.isArray(app.productions)) app.productions = [];
for (const pr of app.productions) { upData(pr, "production"); prodPrevReset(pr); }
unitRepair();
{
  const s = lsGet(LS_SET, null);
  if (s && typeof s === "object") app.settings = { favorites: {}, rules: [], ...s };
  else Object.assign(app.settings, { catalog: clone(STARTER.catalog), closedBrands: clone(STARTER.closedBrands), catColors: clone(STARTER.catColors) });  // first open: the starting catalog
  if (!app.settings.mediaSeeded) { app.settings.mediaSeeded = true; lsPut(LS_SET, app.settings); }
  upData(app.settings, "settings");
  if (migrateDups1()) { if (s && typeof s === "object") touchSettings(); else lsPut(LS_SET, app.settings); }   // a first open only takes the result, it changes nothing to send
  setPrevReset();
  applyCatalog();
  const ui = lsGet(LS_UI, {}), recent = ui.at && Date.now() - ui.at < RESUME_MS;
  if (recent && ui.view === "production" && app.productions.some(p => p.id === ui.pid)) { app.view = "production"; app.pid = ui.pid; app.tab = ["add", "fav", "list", "media"].includes(ui.tab) ? ui.tab : "add"; }
  else if (needsWelcome()) app.view = "welcome";
  sendAppBack(false);
}
/* back from a Send the helper app didn't pick up (Chrome opens #send-app instead): it isn't installed here, so Settings shows where to get it */
function sendAppBack(draw) {
  if (typeof location === "undefined" || location.hash !== "#send-app") return;
  setHelper(false); app.helperMissing = true; closeModal(); app.setFrom = app.view === "production" ? app.pid : null; app.view = "settings";
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  if (draw) render();
  setTimeout(() => document.getElementById("sendAppGroup")?.scrollIntoView({ block: "center" }), 150);
}
if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("hashchange", () => sendAppBack(true));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") uiSave(); });

/* ---------- App colors. Every user picks the app's colors in Settings: one of the ready palettes (each a color and its opposite), or
   their own (Custom) in a small panel at the bottom of the screen whose sliders recolor the real pages as they move. The choice is
   kept with the user's settings (on every phone signed in to the account). The maker opens the same panel from the Control room,
   with a short code to copy. Sea is the app's own palette: choosing it removes every override. ---------- */
const LOOK_DEF = { h: 198, s: 52, l: 39, cm: "same", ch: 200, hm: "comp", hh: 18, pt: 0, bg: 22, fade: 96 };
const LOOKS = [["sea", "Sea", { h: 198, l: 39 }], ["blue", "Blue", { h: 220, l: 42 }], ["indigo", "Indigo", { h: 245, l: 42 }], ["violet", "Violet", { h: 270, l: 42 }],
  ["rose", "Rose", { h: 335, l: 42 }], ["clay", "Clay", { h: 18, l: 42 }], ["green", "Green", { h: 140, l: 33 }], ["teal", "Teal", { h: 175, l: 32 }]];
let lookUi = { open: false, min: false }, look = null;   // the panel; the colors being tried in it (custom), before they are kept
const labHsl = (h, s, l) => `hsl(${Math.round(((h % 360) + 360) % 360)} ${Math.round(s)}% ${Math.round(l)}%)`;
/* black or white on a color, whichever reads better (relative luminance of the hsl color) */
function labFg(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const lin = v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4), L = .2126 * lin(f(0)) + .7152 * lin(f(8)) + .0722 * lin(f(4));
  return 1.05 / (L + .05) >= 3.2 ? "#fff" : "#18171d";
}
/* the colors in force: those being tried in the panel, else the user's choice, else none (the app's own) */
function lookParams() {
  if (look) return look;
  const c = app.settings.look; if (!c || !c.id || c.id === "sea") return null;
  if (c.id === "custom") return { ...LOOK_DEF, ...c };
  const pr = LOOKS.find(x => x[0] === c.id); return pr ? { ...LOOK_DEF, ...pr[2] } : null;
}
const lookId = () => look ? "custom" : (app.settings.look && app.settings.look.id) || "sea";
const labCode = () => { const x = lookParams() || LOOK_DEF; return `B${x.h}-${x.s}-${x.l} C${x.cm === "same" ? "=" : x.ch} H${x.hm === "same" ? "=" : x.hm === "comp" ? "~" : x.hh} P${x.pt} G${x.bg} F${x.fade}`; };
const lookDark = () => document.documentElement.dataset.theme === "dark" || (document.documentElement.dataset.theme !== "light" && !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches));
/* a palette's two colors, as its swatch shows them */
const lookSw = p => { const x = { ...LOOK_DEF, ...p }; return [labHsl(x.h, x.s, x.l), labHsl(x.h + 180, Math.min(x.s + 10, 100), 60)]; };
function lookApply() {
  if (typeof document === "undefined" || !document.head || !document.createElement) return;
  let st = document.getElementById("look-style"); const x = lookParams();
  if (!x) { if (st) st.remove(); return; }
  if (!st) { st = document.createElement("style"); st.id = "look-style"; document.head.appendChild(st); }
  const dk = lookDark(), I = " !important";  // over the rental house's color and the dark theme's, set on the same element
  const l = dk ? Math.max(x.l, 64) : x.l, P = labHsl(x.h, x.s, l), ch = x.cm === "same" ? x.h : x.ch, C = labHsl(ch, x.s, l);
  const Ci = dk ? labHsl(ch, x.s, 80) : labHsl(ch, x.s, Math.max(16, Math.min(x.l, 46) - 12));
  const hh = x.hm === "same" ? x.h : x.hm === "comp" ? x.h + 180 : x.hh, hs = x.hm === "same" ? x.s : Math.min(x.s + 10, 100), hl = x.hm === "same" ? l : Math.max(l, 60), H = labHsl(hh, hs, hl), Hf = labFg(hh, hs, hl);
  const t = x.pt, bg = dk ? `color-mix(in srgb, ${labHsl(x.h, Math.min(x.s, 60), 24)} ${t}%, #0f0f14)` : `color-mix(in srgb, ${labHsl(x.h, Math.min(x.s, 70), 82)} ${t}%, #f8f7f4)`;
  const css = `:root{--accent:${P}${I};--accent-fg:${labFg(x.h, x.s, l)}${I};--accent-soft:color-mix(in srgb,${P} 10%,var(--surface))${I};--bg:${bg}${I};--bars-bg:${(x.bg / 100 * .6).toFixed(3)}${I};--bars-mid:${(1 - x.fade / 100).toFixed(2)}${I};--sf:${C}${I};--sf-ink:${Ci}${I};--sf-tint:color-mix(in srgb,${C} 9%,var(--surface))${I};--sf-line:color-mix(in srgb,${C} 28%,var(--line))${I};--sf-on:color-mix(in srgb,${C} 17%,var(--surface))${I};--comp:${H}${I};--comp-fg:${Hf}${I};}
body,.app{background:${bg}} .finder{--accent:${P} !important}`;
  if (st.textContent !== css) st.textContent = css;
}
/* Settings: the palettes, and Custom */
function lookPickerHtml() {
  const cur = lookId();
  return `<div class="set-group"><h3 class="look-h"><span>App colors</span><button class="btn sm" type="button" data-act="look" data-v="sea"${cur === "sea" ? " disabled" : ""}>Reset</button></h3><div class="look-sw" role="radiogroup" aria-label="App colors">${LOOKS.map(([id, name, p]) => { const [a, b] = lookSw(p);
    return `<button type="button" class="look-dot" role="radio" data-act="look" data-v="${id}" aria-checked="${cur === id}" aria-label="${name}" title="${name}" style="--a:${a};--b:${b}"><span></span></button>`; }).join("")}
    <button type="button" class="look-dot custom" role="radio" data-act="look" data-v="custom" aria-checked="${cur === "custom"}" aria-label="Custom: set your own" title="Custom"><span></span></button></div>
    <span class="hint">Custom opens sliders over the page, so you see the colors as you set them.</span></div>`;
}
function lookPick(v) {
  if (v === "custom") { look = { ...(lookParams() || LOOK_DEF), id: "custom" }; lookUi = { open: true, min: false }; }
  else { look = null; lookUi.open = false; app.settings.look = v === "sea" ? null : { id: v }; touchSettings(); }
  lookApply(); labDraw(); if (app.view === "settings") rerenderKeepScroll();
}
function lookKeep() { if (!look) return; app.settings.look = { ...look, id: "custom" }; touchSettings(); }
/* the panel */
function labHtml() {
  const x = look || { ...LOOK_DEF };
  const r = (k, label, min, max, cls) => `<label class="lab-r"><span>${label}</span><input type="range" min="${min}" max="${max}" value="${x[k]}" data-lab="${k}" class="${cls || ""}"><b id="lab-${k}">${x[k]}</b></label>`;
  const seg = (k, opts) => `<span class="lab-seg">${opts.map(([v, t]) => `<button type="button" data-labset="${k}" data-v="${v}" aria-pressed="${x[k] === v}">${t}</button>`).join("")}</span>`;
  if (lookUi.min) return `<button type="button" class="lab-pill" data-labact="open" aria-label="Open the colors panel">Colors</button>`;
  return `<div class="lab-card" style="--h:${x.h};--s:${x.s}%;--l:${x.l}%;--ch:${x.ch};--hh:${x.hh}"><div class="lab-top"><b>Custom colors</b>${app.isAdmin ? `<span class="lab-code" id="lab-code">${labCode()}</span><button type="button" data-labact="copy">Copy</button>` : `<span class="grow"></span>`}<button type="button" data-labact="min" aria-label="Minimize">▾</button><button type="button" class="lab-done" data-labact="done">Done</button></div>
    <div class="lab-h">Buttons</div>${r("h", "Hue", 0, 360, "t-hue")}${r("s", "Color", 10, 100, "t-sat")}${r("l", "Light", 20, 70, "t-lig")}
    <div class="lab-h">Choices ${seg("cm", [["same", "Same"], ["own", "Own hue"]])}</div>${x.cm === "own" ? r("ch", "Hue", 0, 360, "t-hue") : ""}
    <div class="lab-h">Result block ${seg("hm", [["same", "Same"], ["comp", "Opposite"], ["own", "Own hue"]])}</div>${x.hm === "own" ? r("hh", "Hue", 0, 360, "t-hue") : ""}
    <div class="lab-h">Page</div>${r("pt", "Tint", 0, 100, "t-tint")}${r("bg", "Bars", 0, 100, "t-bars")}${r("fade", "Fade", 0, 100, "t-fade")}
    <div class="lab-foot"><button type="button" data-labact="reset">Reset to the app's own colors</button></div></div>`;
}
function labDraw() {
  if (typeof document === "undefined" || !document.body || !document.body.appendChild) return;
  let el = document.getElementById("lab");
  if (!lookUi.open) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("div"); el.id = "lab"; document.body.appendChild(el);
    el.addEventListener("input", e => { const k = e.target.dataset.lab; if (!k || !look) return; look[k] = +e.target.value; const o = document.getElementById("lab-" + k); if (o) o.textContent = look[k];
      const card = el.querySelector(".lab-card"); if (card) { card.style.setProperty("--h", look.h); card.style.setProperty("--s", look.s + "%"); card.style.setProperty("--l", look.l + "%"); }
      const c = document.getElementById("lab-code"); if (c) c.textContent = labCode(); lookApply(); });
    el.addEventListener("change", e => { if (e.target.dataset.lab) lookKeep(); });
    el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const a = b.dataset.labact;
      if (b.dataset.labset && look) { look[b.dataset.labset] = b.dataset.v; lookKeep(); }
      else if (a === "open") lookUi.min = false; else if (a === "min") lookUi.min = true;
      else if (a === "done") { lookKeep(); look = null; lookUi.open = false; if (app.view === "settings") rerenderKeepScroll(); }
      else if (a === "reset") { look = null; lookUi.open = false; app.settings.look = null; touchSettings(); if (app.view === "settings") rerenderKeepScroll(); }
      else if (a === "copy") { const t = labCode(); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Copied: " + t), () => toast(t)); return; }
      lookApply(); labDraw(); });
  }
  el.innerHTML = labHtml();
}
function labShow() { lookPick("custom"); }
function labInit() { if (typeof document === "undefined" || !document.body || !document.body.appendChild) return; try { lookApply(); if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", lookApply); } catch (e) {} }

/* ---------- how much the app is used, for its maker (the installed app only; nothing of the lists themselves).
   Each phone keeps its own counts (minutes with the app in front and in use, exports, shares of the app, lists made, days used)
   and sends them now and then with the user's name. The Control room (Settings, the maker's account only) adds them up. ---------- */
const LS_STATS = "accam-stats-v1";
const stats = Object.assign({ dev: uid("d"), first: Date.now(), mins: 0, exports: 0, shares: 0, seen: {}, days: {} }, lsGet(LS_STATS, null) || {});
let statsDirty = false, statsAct = 0, statsSent = 0, statsOn = false;
function statCount(k) { stats[k] = (stats[k] || 0) + 1; statsDirty = true; lsPut(LS_STATS, stats); }
function statsSend(force) {
  const S = typeof window !== "undefined" && window.AC_STATS; if (!S || !statsDirty || (!force && Date.now() - statsSent < 5 * 60000)) return;
  statsSent = Date.now(); statsDirty = false;
  const u = window.AC_AUTH && window.AC_AUTH.user ? window.AC_AUTH.user() : null;
  S.write({ name: String((app.settings.me || {}).name || "").slice(0, 100), account: u ? String(u.name || "").slice(0, 100) : "", signedIn: !!u, lists: app.productions.filter(p => !p.mainOf).length, updated: Date.now(),
    lenses: (() => { try { return ownLensesReport(); } catch (e) { return []; } })(),
    dev: { [stats.dev]: { mins: stats.mins, exports: stats.exports, shares: stats.shares, made: Object.keys(stats.seen).length, days: Object.keys(stats.days).length, first: stats.first, last: Date.now(), ver: String(window.AC_BUILD || "").slice(0, 40), errs: stats.errs || 0, err: stats.err ? { t: stats.err.t || 0, m: String(stats.err.m || "").slice(0, 280), view: String(stats.err.view || "").slice(0, 50) } : null } } });
}
function statsTick() {
  if (document.visibilityState === "visible" && Date.now() - statsAct < 120000) { stats.mins++; stats.days[todayIso()] = 1; }
  for (const p of app.productions) if (!p.mainOf) stats.seen[p.id] = 1;
  statsDirty = true; lsPut(LS_STATS, stats); statsSend();
}
if (typeof document !== "undefined" && document.addEventListener) {
  const act = () => { statsAct = Date.now(); if (!statsOn) { statsOn = true; setInterval(statsTick, 60000); setTimeout(() => { statsTick(); statsSend(true); }, 20000); } };
  document.addEventListener("pointerdown", act, { passive: true, capture: true }); document.addEventListener("keydown", act, { passive: true, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && statsOn) statsSend(true); });
}
/* the Control room */
const adNum = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
const adminSum = u => { const o = { mins: 0, exports: 0, shares: 0, made: 0, days: 0, errs: 0, err: null, first: 0, last: 0, ver: "", devs: 0 };
  // stats/ is written by every user's own device: take numbers as numbers, so nothing in it reaches the page as markup
  for (const d of Object.values(u && typeof u.dev === "object" && u.dev || {})) { if (!d || typeof d !== "object") continue; o.devs++; for (const k of ["mins", "exports", "shares", "made", "days", "errs"]) o[k] += adNum(d[k]);
    const first = adNum(d.first), last = adNum(d.last), err = d.err && typeof d.err === "object" ? { t: adNum(d.err.t), m: String(d.err.m ?? ""), view: String(d.err.view ?? "") } : null;
    if (err && (!o.err || err.t > o.err.t)) o.err = err; if (first && (!o.first || first < o.first)) o.first = first; if (last > o.last) { o.last = last; o.ver = String(d.ver ?? ""); } }
  return o; };
const fmtMins = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
const fmtAgo = t => { if (!t) return "never"; const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
// when a user was last in the app, with the hour (the phone's own time); a report in the last few minutes: in the app now
const AD_NOW = 6 * 60000;
function fmtSeen(t) {
  if (!t) return "never";
  if (Date.now() - t < AD_NOW) return "in the app now";
  const d = new Date(t), hm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const days = Math.round((t0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return days <= 0 ? `today ${hm}` : days === 1 ? `yesterday ${hm}` : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(d.getFullYear() !== t0.getFullYear() ? { year: "numeric" } : {}) })} ${hm}`;
}
const adSel = () => Array.isArray(app.settings.adminSel) ? app.settings.adminSel : [];
// every user's lenses to complete, once each (by house and name), with how many have it
function adLenses(rows) {
  const by = new Map();
  for (const u of Array.isArray(rows) ? rows : []) for (const y of u && Array.isArray(u.lenses) ? u.lenses : []) { if (!y || typeof y !== "object") continue; const x = { h: String(y.h ?? ""), n: String(y.n ?? ""), m: String(y.m ?? "") }, k = x.h + "|" + qKey(x.n); const o = by.get(k) || { ...x, u: 0 }; o.u++; by.set(k, o); }
  return [...by.values()].sort((a, b) => b.u - a.u || a.n.localeCompare(b.n));
}
function adminLoad() {
  const S = window.AC_STATS; if (!S) return;
  S.list().then(rows => { app.adminData = rows; }, () => { app.adminData = "error"; }).then(() => { if (app.view === "admin") rerenderKeepScroll(); });
}
function viewAdmin() {
  const head = pageHead("Control room", "", `<button class="iconbtn" type="button" data-act="admin-reload" aria-label="Load again" title="Load again">↻</button>`), d = app.adminData;
  if (!d) return `${head}<section class="pad"><p class="hint">Loading…</p></section>`;
  if (d === "error") return `${head}<section class="pad"><p class="hint warn">The usage numbers couldn't be read. Check the connection, and that the database rules are published.</p></section>`;
  const us = d.map(u => ({ u, s: adminSum(u) })).sort((a, b) => b.s.last - a.s.last), wk = Date.now() - 7 * 864e5;
  // ticked users: the summary counts only them (none ticked: everyone)
  const picked = new Set(adSel().filter(id => us.some(x => x.u.uid === id))), inSum = picked.size ? us.filter(x => picked.has(x.u.uid)) : us;
  const tot = inSum.reduce((t, x) => ({ lists: t.lists + adNum(x.u.lists), mins: t.mins + x.s.mins, exports: t.exports + x.s.exports }), { lists: 0, mins: 0, exports: 0 });
  const stat = (v, l) => `<div class="ad-stat"><b class="num">${v}</b><span>${l}</span></div>`;
  const cell = (l, v) => `<div><span>${l}</span><b class="num">${v}</b></div>`;
  return `${head}<section class="pad ad">
    <div class="ad-stats">${stat(inSum.length, "users")}${stat(inSum.filter(x => x.s.last > wk).length, "active this week")}${stat(tot.lists, "lists now")}${stat(tot.exports, "exports")}${stat(fmtMins(tot.mins), "in the app")}</div>
    ${us.length ? `<div class="ad-selrow${picked.size ? " on" : ""}"><span>${picked.size ? `<b class="num">${picked.size}</b> of ${us.length} selected · the summary counts them only` : "Tick users to count only them in the summary"}</span>
      <span class="ad-selbtns"><button class="btn sm" type="button" data-act="ad-all"${picked.size === us.length ? " disabled" : ""}>Select all</button><button class="btn sm" type="button" data-act="ad-clear"${picked.size ? "" : " disabled"}>Unselect all</button></span></div>` : ""}
    ${us.length ? us.map(({ u, s }) => `<div class="ad-user${picked.has(u.uid) ? " on" : ""}"><div class="ad-top"><button class="ad-ck" type="button" data-act="ad-sel" data-id="${esc(u.uid || "")}" role="checkbox" aria-checked="${picked.has(u.uid)}" aria-label="Count ${esc(u.name || u.account || "this user")} in the summary">${PC_CK}</button>
        <span class="ad-who"><b class="ad-nm" dir="auto">${esc(u.name || u.account || "No name")}</b>${u.account && u.name && u.account !== u.name ? `<span class="ad-sub" dir="auto">${esc(u.account)}</span>` : ""}</span></div>
      <div class="ad-meta">${u.uid === window.AC_STATS.uid ? `<span class="ad-tag">you</span>` : ""}<span class="ad-tag${u.signedIn ? " on" : ""}">${u.signedIn ? "signed in" : "no account"}</span><span class="ad-last${Date.now() - s.last < AD_NOW ? " now" : ""}">${fmtSeen(s.last)}</span></div>
      <div class="ad-grid">${cell("Lists now", adNum(u.lists))}${cell("Lists made", s.made)}${cell("Exports", s.exports)}${cell("Shared the app", s.shares ? `${s.shares}×` : "no")}${cell("Time in the app", fmtMins(s.mins))}${cell("Days used", s.days)}</div>
      ${s.errs ? `<div class="ad-err"><b>${s.errs} error${s.errs === 1 ? "" : "s"}</b> · last ${fmtAgo(s.err && s.err.t)}${s.err && s.err.view ? ` on ${esc(s.err.view)}` : ""}${s.err ? `<code dir="ltr">${esc(s.err.m)}</code>` : ""}</div>` : ""}
      <div class="ad-sub">Since ${s.first ? new Date(s.first).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "?"}${s.devs > 1 ? ` · ${s.devs} devices` : ""}${s.ver ? ` · version ${esc(s.ver)}` : ""}</div></div>`).join("") : `<p class="hint">No one has reported yet. Numbers arrive once each user opens the updated app with a connection.</p>`}
    ${(() => { const L = adLenses(d); return L.length ? `<div class="set-group ad-lens"><h3 class="look-h"><span>Lenses to complete</span><button class="btn sm" type="button" data-act="ad-lens-copy">${COPY_ICON}<span>Copy</span></button></h3>
      <ul class="ad-ll">${L.map(x => `<li><b dir="auto">${esc(x.n)}</b><span>${esc((houseById(x.h) || {}).name || x.h)} · missing ${esc(x.m)}${x.u > 1 ? ` · ${x.u} users` : ""}</span></li>`).join("")}</ul>
      <span class="hint">Lenses users added by hand that the app can't fill in. Copy the list into a chat with Claude: the details are looked up from the makers' specs and come to everyone's copy of the lens with the next update.</span></div>` : ""; })()}
    <p class="hint">Counted from the day each user got this version. "Shared the app" counts the app's own Share button only.</p>
    <div class="set-group"><h3>Tools</h3><button class="btn" type="button" data-act="lab-open">Color lab · try colors on the real pages</button></div></section>`;
}
/* ---------- production notes, formatted like in a word processor: bold, italic, underline, three sizes, a font, text color, a
   highlighter marker and bullets. Kept as paragraphs of runs (p.notesRich) beside the plain text (p.notes) that the text exports,
   the search and older versions use. Every export draws them the same way: the PDF as HTML, Word as its own runs. ---------- */
const NT_PX = { s: 10.5, m: 12, l: 14.5, xl: 18 };          // on the page (PDF); Word in half points
const NT_ED = { s: 13, m: 16, l: 20, xl: 24 };              // in the editor
const NT_FONTS = { sans: ["Sans", "Arial, Helvetica, sans-serif", "Arial"], serif: ["Serif", "Georgia, 'Times New Roman', serif", "Georgia"], mono: ["Mono", "'Courier New', Courier, monospace", "Courier New"] };
const NT_COLORS = [["#18171d", "Black"], ["#2f7593", "Blue"], ["#c0392b", "Red"], ["#d35400", "Orange"], ["#1e8449", "Green"], ["#7d3c98", "Purple"], ["#7f8c8d", "Grey"]];
const NT_AL = { l: "left", c: "center", r: "right" };
const NT_AL_ICON = { l: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', c: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', r: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>' };
const ntAlSvg = k => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${NT_AL_ICON[k]}</svg>`;
const NT_MARKS = [["#fff176", "Yellow"], ["#b9f6ca", "Green"], ["#ffcdd2", "Pink"], ["#bbdefb", "Blue"], ["#ffe0b2", "Orange"]];
/* the notes as paragraphs of runs: the formatted ones, or the plain text with the older whole-note size and bold */
function ntModel(p) {
  if (p && Array.isArray(p.notesRich) && p.notesRich.length) return p.notesRich;
  const t = String((p && p.notes) || ""); if (!t.trim()) return [];
  return t.split(/\n/).map(line => ({ runs: line ? [{ t: line, ...(p.notesBold ? { b: 1 } : {}), ...(p.notesSize && p.notesSize !== "m" ? { s: p.notesSize } : {}) }] : [] }));
}
const ntPlain = m => m.map(pg => (pg.li ? "• " : "") + pg.runs.map(r => r.t).join("")).join("\n").replace(/\s+$/, "");
const ntHex = v => { const m = String(v || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); if (m) return m[4] !== undefined && +m[4] === 0 ? "" : "#" + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, "0")).join(""); return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : /^#[0-9a-f]{3}$/i.test(v) ? "#" + v.slice(1).split("").map(c => c + c).join("").toLowerCase() : ""; };
const ntSizeOf = v => { v = String(v || "").trim(); const k = { "x-small": "s", small: "s", "xx-small": "s", medium: "m", large: "l", "x-large": "xl", "xx-large": "xl", "xxx-large": "xl" }[v]; if (k) return k; const px = parseFloat(v); if (!px) return ""; return px <= 14 ? "s" : px <= 17.5 ? "m" : px <= 21.5 ? "l" : "xl"; };
const ntFontOf = v => { v = String(v || "").toLowerCase(); return !v ? "" : /mono|courier|consol/.test(v) ? "mono" : /(^|[^-])serif|georgia|times/.test(v) ? "serif" : /sans|arial|helvetica|rubik|inter|system/.test(v) ? "sans" : ""; };
/* the editor's content as paragraphs of runs (the browser's own markup, cleaned: only what the toolbar makes is kept) */
function ntRead(root) {
  const paras = []; let cur = null;
  const open = (li, al) => { cur = { runs: [] }; if (li) cur.li = 1; if (al) cur.al = al; paras.push(cur); };
  const alOf = v => ({ left: "l", center: "c", right: "r" })[String(v || "").trim()] || "";
  const same = (a, b) => ["b", "i", "u", "c", "h", "s", "f"].every(k => (a[k] || "") === (b[k] || ""));
  const walk = (n, st, li, al) => {
    if (n.nodeType === 3) {
      const t = n.nodeValue.replace(/\u00a0/g, " ").replace(/[\r\n]+/g, " "); if (!t) return;
      if (!cur) open(li, al); const last = cur.runs[cur.runs.length - 1];
      if (last && same(last, st)) last.t += t; else cur.runs.push({ t, ...st });
      return;
    }
    if (n.nodeType !== 1) return;
    const tag = n.tagName, css = n.style || {}, s2 = { ...st };
    if (tag === "BR") { if (!cur) open(li, al); cur = null; return; }   // a line break ends the paragraph; one on its own is an empty line
    if (/^(B|STRONG)$/.test(tag) || css.fontWeight === "bold" || +css.fontWeight >= 600) s2.b = 1; else if (css.fontWeight === "normal" || (+css.fontWeight && +css.fontWeight < 600)) delete s2.b;
    if (/^(I|EM)$/.test(tag) || css.fontStyle === "italic") s2.i = 1; else if (css.fontStyle === "normal") delete s2.i;
    if (tag === "U" || /underline/.test(css.textDecoration || css.textDecorationLine || "")) s2.u = 1;
    const c = ntHex(css.color || (tag === "FONT" ? n.getAttribute("color") : "") || ""); if (c) { if (c === "#18171d" || c === "#000000") delete s2.c; else s2.c = c; }
    if (css.backgroundColor) { const h = ntHex(css.backgroundColor); if (h && h !== "#ffffff") s2.h = h; else delete s2.h; }
    const sz = ntSizeOf(css.fontSize) || (tag === "FONT" && n.getAttribute("size") ? ({ 1: "s", 2: "s", 3: "m", 4: "l", 5: "l", 6: "xl", 7: "xl" })[n.getAttribute("size")] : ""); if (sz) { if (sz === "m") delete s2.s; else s2.s = sz; }
    const fo = ntFontOf(css.fontFamily || (tag === "FONT" ? n.getAttribute("face") : "") || ""); if (fo) { if (fo === "sans") delete s2.f; else s2.f = fo; }
    const block = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|UL|OL)$/.test(tag), al2 = block ? alOf(css.textAlign || n.getAttribute("align")) || al : al;   // a block's alignment, else its parent's
    if (block) cur = null;
    if (tag === "LI") open(true, al2);
    for (const k of n.childNodes) walk(k, s2, tag === "LI" || li, al2);
    if (block) cur = null;
  };
  for (const k of root.childNodes) walk(k, {}, false, "");
  while (paras.length && !paras[0].runs.length) paras.shift(); while (paras.length && !paras[paras.length - 1].runs.length) paras.pop();
  return paras;
}
/* runs as HTML: in the editor (px for the screen) or on the page (the PDF's sizes) */
function ntRunHtml(r, page) {
  const st = []; if (r.c) st.push(`color:${r.c}`); if (r.h) st.push(`background-color:${r.h}`); if (r.s && r.s !== "m") st.push(`font-size:${(page ? NT_PX : NT_ED)[r.s]}px`); if (r.f && NT_FONTS[r.f]) st.push(`font-family:${NT_FONTS[r.f][1]}`);
  let h = esc(r.t); if (r.u) h = `<u>${h}</u>`; if (r.i) h = `<i>${h}</i>`; if (r.b) h = `<b>${h}</b>`;
  return st.length ? `<span style="${st.join(";")}">${h}</span>` : h;
}
function ntHtml(m, page, base) {
  let out = "", inList = false;
  for (const pg of m) {
    const body = pg.runs.map(r => ntRunHtml(r, page)).join("") || "<br>";
    if (pg.li && !inList) { out += `<ul${page ? ` style="margin:2px 0;padding:0 18px;text-align:start;display:inline-block"` : ""}>`; inList = true; }
    if (!pg.li && inList) { out += "</ul>"; inList = false; }
    const ta = pg.al && NT_AL[pg.al] ? `text-align:${NT_AL[pg.al]}` : "", st = [ta, page && base ? `font-size:${base}px` : ""].filter(Boolean).join(";");
    out += pg.li ? `<li dir="auto"${ta ? ` style="${ta}"` : ""}>${body}</li>` : `<div dir="auto"${st ? ` style="${st}"` : ""}>${body}</div>`;
  }
  return out + (inList ? "</ul>" : "");
}
/* Word: each paragraph its runs, each run its own format */
function ntDocx(m, o = {}) {
  return m.map(pg => {
    const txt = pg.runs.map(r => r.t).join(""), rtl = hasHebrew(txt);
    const runs = (pg.li ? [{ t: "• " }] : []).concat(pg.runs).map(r => `<w:r><w:rPr>${r.f && NT_FONTS[r.f] ? `<w:rFonts w:ascii="${NT_FONTS[r.f][2]}" w:hAnsi="${NT_FONTS[r.f][2]}" w:cs="${NT_FONTS[r.f][2]}"/>` : ""}${r.b ? "<w:b/><w:bCs/>" : ""}${r.i ? "<w:i/><w:iCs/>" : ""}${r.u ? '<w:u w:val="single"/>' : ""}${r.c ? `<w:color w:val="${r.c.slice(1).toUpperCase()}"/>` : ""}<w:sz w:val="${Math.round(NT_PX[r.s || "m"] * 1.5 * (o.scale || 1.22))}"/><w:szCs w:val="${Math.round(NT_PX[r.s || "m"] * 1.5 * (o.scale || 1.22))}"/>${r.h ? `<w:shd w:val="clear" w:color="auto" w:fill="${r.h.slice(1).toUpperCase()}"/>` : ""}${hasHebrew(r.t) ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${xmlEsc(r.t)}</w:t></w:r>`).join("");
    const jc = pg.al === "c" ? "center" : pg.al === "l" ? (rtl ? "right" : "left") : pg.al === "r" ? (rtl ? "left" : "right") : o.center ? "center" : "";
    return `<w:p><w:pPr>${rtl ? "<w:bidi/>" : ""}<w:spacing w:before="0" w:after="0"/>${jc ? `<w:jc w:val="${jc}"/>` : ""}</w:pPr>${runs}</w:p>`;
  }).join("");
}
/* the editor: its toolbar, and the box itself (a page: dark text on light, as it prints) */
const NT_ICONS = {
  b: `<b class="nt-gl">B</b>`, i: `<i class="nt-gl nt-it">I</i>`, u: `<u class="nt-gl">U</u>`,
  s: `<span class="nt-a nt-a1">A</span>`, m: `<span class="nt-a nt-a2">A</span>`, l: `<span class="nt-a nt-a3">A</span>`,
  font: `<span class="nt-gl nt-ff">Aa</span>`,
  color: `<span class="nt-gl nt-col">A<i class="nt-bar" style="background:var(--nt-c, #c0392b)"></i></span>`,
  mark: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4.5l5 5-8.5 8.5H6v-5z"/><path d="M12 7l5 5"/></svg><i class="nt-bar" style="background:var(--nt-h, #fff176)"></i>`,
  list: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor" stroke="none"/></svg>`,
  align: `<span class="nt-al">${ntAlSvg("r")}</span>`,
  clear: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 6h11M10.5 6l-3 12M15 14l5 5M20 14l-5 5"/></svg>` };
function ntBarHtml() {
  const b = (k, lab, more) => `<button type="button" class="nt-btn" data-nt="${k}" aria-label="${lab}" title="${lab}"${more || ""}>${NT_ICONS[k]}</button>`;
  return `<div class="nt-bar-row" role="toolbar" aria-label="Text format">
    <span class="nt-grp">${b("b", "Bold", ' aria-pressed="false"')}${b("i", "Italic", ' aria-pressed="false"')}${b("u", "Underline", ' aria-pressed="false"')}</span>
    <span class="nt-grp">${b("s", "Small text", ' aria-pressed="false"')}${b("m", "Normal text", ' aria-pressed="false"')}${b("l", "Large text", ' aria-pressed="false"')}</span>
    <span class="nt-grp">${b("font", "Font", ' aria-haspopup="true"')}${b("color", "Text color", ' aria-haspopup="true"')}${b("mark", "Highlighter", ' aria-haspopup="true"')}</span>
    <span class="nt-grp">${b("align", "Align", ' aria-haspopup="true"')}${b("list", "Bullets", ' aria-pressed="false"')}${b("clear", "Clear the format")}</span></div>`;
}
let ntPop = null;
function ntPopClose() { if (ntPop) { const el = ntPop; ntPop = null; el.classList.remove("open"); setTimeout(() => el.remove(), 260); } }
function ntPopOpen(btn, k) {
  if (ntPop && ntPop.dataset.k === k) { ntPopClose(); return; }
  ntPopClose();
  const el = document.createElement("div"); el.className = "nt-pop"; el.dataset.k = k; el.setAttribute("role", "menu");
  el.innerHTML = `<div class="nt-pop-in">${k === "align" ? [["l", "Align left"], ["c", "Center"], ["r", "Align right"]].map(([v, n]) => `<button type="button" class="nt-alb" data-ntv="align:${v}" aria-label="${n}" title="${n}">${ntAlSvg(v)}</button>`).join("")
    : k === "font" ? Object.entries(NT_FONTS).map(([v, f]) => `<button type="button" class="nt-fo" data-ntv="font:${v}" style="font-family:${f[1]}">${f[0]}</button>`).join("")
    : k === "color" ? NT_COLORS.map(([c, n]) => `<button type="button" class="nt-sw" data-ntv="color:${c}" style="--sw:${c}" aria-label="${n}" title="${n}"></button>`).join("")
    : NT_MARKS.map(([c, n]) => `<button type="button" class="nt-sw mk" data-ntv="mark:${c}" style="--sw:${c}" aria-label="${n} marker" title="${n}"></button>`).join("") + `<button type="button" class="nt-sw none" data-ntv="mark:none" aria-label="No marker" title="None">×</button>`}</div>`;
  document.body.appendChild(el); ntPop = el;
  const r = btn.getBoundingClientRect(), w = el.offsetWidth;
  el.style.top = (r.bottom + 4) + "px"; el.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
  void el.offsetWidth; el.classList.add("open");
}
const ntEd = () => document.getElementById("f-notes");
function ntSync() {   // the hidden fields the form sends, and the toolbar's pressed buttons
  const ed = ntEd(); if (!ed) return;
  ed.querySelectorAll("div, p, li").forEach(x => { if (!x.hasAttribute("dir")) x.setAttribute("dir", "auto"); });   // each line right to left when it's Hebrew (the bullet too)
  const m = ntRead(ed), f = ed.closest("form");
  if (f) { f.elements.notesRich.value = JSON.stringify(m); f.elements.notes.value = ntPlain(m); }
  ed.classList.toggle("empty", !m.length);
  ntState();
}
function ntState() {
  const ed = ntEd(), sel = document.getSelection(); if (!ed || !sel || !sel.anchorNode || !ed.contains(sel.anchorNode)) return;
  const q = c => { try { return document.queryCommandState(c); } catch (e) { return false; } };
  const at = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode, cs = at && getComputedStyle(at);
  const sz = cs ? ntSizeOf(cs.fontSize) || "m" : "m";
  const blk = at && at.closest && at.closest("div, p, li"), al = blk && blk !== ed ? getComputedStyle(blk).textAlign : "", rtl = blk && getComputedStyle(blk).direction === "rtl";
  const alK = al === "center" ? "c" : al === "left" ? "l" : al === "right" ? "r" : al === "end" ? (rtl ? "l" : "r") : rtl ? "r" : "l";
  const alb = document.querySelector('.nt-btn[data-nt="align"] .nt-al'); if (alb && alb.dataset.k !== alK) { alb.dataset.k = alK; alb.innerHTML = ntAlSvg(alK); }
  for (const [k, on] of [["b", q("bold")], ["i", q("italic")], ["u", q("underline")], ["list", q("insertUnorderedList")], ["s", sz === "s"], ["m", sz === "m"], ["l", sz === "l" || sz === "xl"]]) document.querySelector(`.nt-btn[data-nt="${k}"]`)?.setAttribute("aria-pressed", String(!!on));
}
/* where the caret is, as a count of characters from the start, and back (the markup changes under it) */
function ntCaret(ed) { const sl = getSelection(); if (!sl.rangeCount || !ed.contains(sl.anchorNode)) return null; const r = document.createRange(); r.selectNodeContents(ed); r.setEnd(sl.anchorNode, sl.anchorOffset); return r.toString().length; }
function ntCaretTo(ed, n) {
  const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let t, last = null;
  while ((t = w.nextNode())) { last = t; if (n <= t.nodeValue.length) break; n -= t.nodeValue.length; }
  const r = document.createRange(); if (t) r.setStart(t, n); else if (last) r.setStart(last, last.nodeValue.length); else r.setStart(ed, 0); r.collapse(true);
  const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r);
}
function ntDo(k, v) {
  const ed = ntEd(); if (!ed) return;
  if (document.activeElement !== ed) ed.focus();
  const ex = (c, a) => { try { document.execCommand(c, false, a); } catch (e) {} };
  ex("styleWithCSS", true);
  // nothing selected: the format is for the whole note, at once (bullets stay with the line the caret is on)
  const sl = getSelection(), none = !sl.rangeCount || sl.isCollapsed || !ed.contains(sl.anchorNode);
  let back = null;
  if (none && k !== "list" && ed.textContent.trim()) { back = ntCaret(ed); const r = document.createRange(); r.selectNodeContents(ed); sl.removeAllRanges(); sl.addRange(r); }
  if (k === "b") ex("bold"); else if (k === "i") ex("italic"); else if (k === "u") ex("underline");
  else if (k === "s" || k === "m" || k === "l") {   // the browser's biggest size marks the words, then each mark takes our own size
    ex("fontSize", "7");
    ed.querySelectorAll("font[size='7']").forEach(x => { const sp = document.createElement("span"); sp.style.fontSize = NT_ED[k] + "px"; while (x.firstChild) sp.appendChild(x.firstChild); x.replaceWith(sp); });
    ed.querySelectorAll("[style*='font-size']").forEach(x => { if (/xxx-large|-webkit-xxx-large/.test(x.style.fontSize)) x.style.fontSize = NT_ED[k] + "px"; });
  }
  else if (k === "list") ex("insertUnorderedList");
  else if (k === "clear") { ex("removeFormat"); ex("hiliteColor", "transparent"); }
  else if (k === "align" && NT_AL[v]) ex({ l: "justifyLeft", c: "justifyCenter", r: "justifyRight" }[v]);
  else if (k === "font") ex("fontName", NT_FONTS[v] ? NT_FONTS[v][1] : NT_FONTS.sans[1]);
  else if (k === "color") { ex("foreColor", v); document.querySelector(".nt-btn[data-nt=color]")?.style.setProperty("--nt-c", v); }
  else if (k === "mark") { ex("hiliteColor", v === "none" ? "transparent" : v); if (v !== "none") document.querySelector(".nt-btn[data-nt=mark]")?.style.setProperty("--nt-h", v); }
  if (back !== null) ntCaretTo(ed, back);   // the caret back where it was
  buzz("tap"); ntSync();
}
if (typeof document !== "undefined" && document.addEventListener) {
  // the toolbar keeps the editor's selection: its buttons act on pointerdown and never take the focus
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest && e.target.closest(".nt-btn, .nt-pop button"); if (!b) { if (ntPop && !(e.target.closest && e.target.closest(".nt-pop"))) ntPopClose(); return; }
    e.preventDefault();
    if (b.dataset.ntv) { const [k, v] = b.dataset.ntv.split(":"); ntPopClose(); ntDo(k, v); return; }
    const k = b.dataset.nt; if (k === "font" || k === "color" || k === "mark" || k === "align") { ntPopOpen(b, k); return; }
    ntDo(k);
  }, true);
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest(".nt-btn, .nt-pop")) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("input", e => { if (e.target && e.target.id === "f-notes") ntSync(); });
  document.addEventListener("selectionchange", () => { const ed = ntEd(); if (ed && document.activeElement === ed) ntState(); });
  // pasted text comes in plain (no foreign fonts or colors from another app)
  document.addEventListener("paste", e => { if (!(e.target && e.target.closest && e.target.closest("#f-notes"))) return; const t = (e.clipboardData || window.clipboardData)?.getData("text/plain"); if (t == null) return; e.preventDefault(); document.execCommand("insertText", false, t); });
}
/* ---------- a text line is confirmed with Enter (the keyboard's ✓) or with the small ✓ at the line's end: either one keeps what was
   typed and closes the keyboard (a field marked "next" goes on to the next one). A line with its own button (Add, Use) keeps it:
   Enter there still adds. In a form of several fields Enter never sends the whole form by surprise. ---------- */
const OK_TEXT = /^(text|tel|email|url|number)$/;
const OK_OWN = "#bq, #pc-add, #lc-add, #lc-addcf, .pc-addrow input, .lc-addrow input";
const okFields = f => [...f.querySelectorAll("input")].filter(x => OK_TEXT.test(x.type) || x.type === "search");
/* the form sends itself on Enter only when the line is its only field and it has a button for it (Add, Use) */
const okFormSends = el => !!(el.form && el.form.querySelector('button[type="submit"], button:not([type])') && okFields(el.form).length === 1);
function okLine(el) {   // does this field get the ✓?
  if (!el || el.tagName !== "INPUT" || !OK_TEXT.test(el.type) || el.readOnly || el.disabled) return false;
  if (el.closest(".stepper, .nsel, .tx-pop, .ln-grid, .ln-chips") || el.matches(OK_OWN) || okFormSends(el)) return false;
  // only a long line gets it: a short field (a serial number, a channel, a name in half a row) needs no ✓ (Enter still closes it)
  if (el.getBoundingClientRect().width < 200 || (el.maxLength > 0 && el.maxLength <= 12)) return false;
  return true;
}
function okNext(el) {   // the next line to type in, below this one (in the same form, dialog or page)
  const box = el.form || el.closest(".dialog, .modal-card, .sheet, section, #view") || document.body;
  const all = [...box.querySelectorAll("input, textarea")].filter(x => !x.disabled && !x.readOnly && x.offsetParent && (x.tagName === "TEXTAREA" || OK_TEXT.test(x.type)));
  return all[all.indexOf(el) + 1] || null;
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.isComposing || !(e.key === "Enter" || e.keyCode === 13)) return;
    const el = e.target; if (!el || el.tagName !== "INPUT" || !(OK_TEXT.test(el.type) || el.type === "search")) return;
    if (el.matches(OK_OWN) || okFormSends(el)) return;   // Add / Use: its own button's job
    e.preventDefault();
    if (el.getAttribute("enterkeyhint") === "next") { const nx = okNext(el); if (nx) { nx.focus(); return; } }
    el.blur();
  });
  // the small ✓: one button that sits at the end of the line being typed in, and goes when the line is left
  let okEl = null, okFor = null, okRaf = 0;
  const okPlace = () => {
    if (!okEl || !okFor) return;
    const r = okFor.getBoundingClientRect(), rtl = getComputedStyle(okFor).direction === "rtl" || (okFor.dir === "auto" && /[\u0590-\u05FF\u0600-\u06FF]/.test(okFor.value || okFor.placeholder || ""));
    if (!r.width || r.bottom < 0 || r.top > innerHeight) { okEl.hidden = true; return; }
    const sz = Math.min(20, Math.max(16, r.height - 16)); okEl.style.width = okEl.style.height = sz + "px";
    okEl.style.top = (r.top + (r.height - sz) / 2) + "px"; okEl.style.left = (rtl ? r.left + 6 : r.right - sz - 6) + "px"; okEl.hidden = false;
    okFor.classList.toggle("ok-rtl", rtl);
  };
  const okFollow = () => { if (okRaf || !okFor) return; okRaf = requestAnimationFrame(() => { okRaf = 0; okPlace(); }); };
  // while a line is being typed in, the ✓ keeps to it frame by frame (a sheet still sliding up, the keyboard opening, the page settling)
  let okLoop = 0, okLast = "";
  const okWatch = () => { cancelAnimationFrame(okLoop); const step = () => { if (!okFor) return; const r = okFor.getBoundingClientRect(), k = `${r.left},${r.top},${r.width},${r.height}`; if (k !== okLast) { okLast = k; okPlace(); } okLoop = requestAnimationFrame(step); }; okLoop = requestAnimationFrame(step); };
  document.addEventListener("focusin", e => {
    const el = e.target; if (!okLine(el)) return;
    if (!okEl) {
      okEl = document.createElement("button"); okEl.type = "button"; okEl.className = "ok-tick"; okEl.setAttribute("aria-label", "Done"); okEl.hidden = true;
      okEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
      // a tap: the ring fills for a moment, then the next line below takes the typing (or, the last one, the keyboard closes)
      okEl.addEventListener("pointerdown", ev => { ev.preventDefault(); const f = okFor; if (!f || okEl.classList.contains("on")) return; buzz("tap"); okEl.classList.add("on");
        setTimeout(() => { okEl.classList.remove("on"); if (okFor !== f) return; const nx = okNext(f); if (nx) nx.focus(); else f.blur(); }, 170); });
      document.body.appendChild(okEl);
    }
    if (okFor && okFor !== el) okFor.classList.remove("ok-pad", "ok-rtl");
    okFor = el; if (getComputedStyle(el).boxSizing === "border-box") el.classList.add("ok-pad");
    okLast = ""; okPlace(); okWatch();
  });
  document.addEventListener("focusout", e => { if (e.target !== okFor) return; okFor.classList.remove("ok-pad", "ok-rtl"); okFor = null; cancelAnimationFrame(okLoop); if (okEl) okEl.hidden = true; });
  if (typeof window !== "undefined" && window.addEventListener) { window.addEventListener("scroll", okFollow, { passive: true, capture: true }); window.addEventListener("resize", okFollow); if (window.visualViewport) window.visualViewport.addEventListener("resize", okFollow); }
  document.addEventListener("input", e => { if (e.target === okFor && e.target.dir === "auto") okFollow(); });
}
/* ---------- Rental forms, reading: a page's words (as the PDF reader gives them: text, where it sits, which way it reads, its font)
   become lines, the table's columns are found by its header row (כמות · דגם · תכולה פיסית · הערות · מספר אוטופי, right to left),
   and each row with a quantity starts an item. Utopia's forms (any of its kinds: issue, credit, gear with the client) share this table ---------- */
const RF_HEAD = { "כמות": "qty", "דגם": "model", "תכולה": "cont", "הערות": "note", "מספר": "nums" };
// a page's words in lines, top to bottom; each line's words right to left (the order a Hebrew line reads)
function rfLines(items) {
  const lines = [];
  for (const it of [...items].sort((a, b) => b.y - a.y)) {
    const L = lines.find(l => Math.abs(l.y - it.y) <= 2.2);
    if (L) L.items.push(it); else lines.push({ y: it.y, items: [it] });
  }
  for (const l of lines) l.items.sort((a, b) => (b.x + b.w) - (a.x + a.w));
  return lines.sort((a, b) => b.y - a.y);
}
// a line's words as text: Hebrew words in their right-to-left order, a run of Latin words and numbers read left to right
function rfText(items) {
  const out = []; let run = [];
  const flush = () => { if (run.length) { out.push(run.reverse().map(i => i.s.trim()).join(" ")); run = []; } };
  for (const it of items) { if (it.r) { flush(); out.push(it.s.trim()); } else run.push(it); }
  flush();
  return out.join(" ").replace(/\s+/g, " ").replace(/\s+([:;,.])/g, "$1").trim();
}
const rfNum = s => { const m = /^\s*(\d+(?:\.\d+)?)\s*$/.exec(s || ""); return m ? +m[1] : null; };
// dd/mm/yy (hh:mm) → yyyy-mm-dd
const rfIso = s => { const m = /(\d{2})\/(\d{2})\/(\d{2,4})/.exec(s || ""); return m ? `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2]}-${m[1]}` : ""; };
function rfParse(pages) {
  const f = { house: "", title: "", no: "", nos: [], project: "", client: "", out: "", outIso: "", rows: [], pages: pages.length };
  const all = pages.flat(), first = rfLines(pages[0] || []);
  if (all.some(i => /אוטופי/.test(i.s))) f.house = "utopia";
  // the head: the title on top; a label (word + ":") with its value to its left, on the right half of the page
  if (first.length) f.title = rfText(first[0].items.filter(i => i.x > 250));
  const valueOf = re => {
    for (const l of first) {
      // a label is a word with its colon right after it (to its left)
      const lab = l.items.find(i => i.r && re.test(i.s.trim()) && i.x > 300 && l.items.some(c => c.s.trim() === ":" && Math.abs(c.x + c.w - i.x) < 6)); if (!lab) continue;
      const v = rfText(l.items.filter(i => i.x + i.w < lab.x - 1 && i.x > 300 && i.s.trim() !== ":"));
      if (v) return v;
    }
    return "";
  };
  f.project = valueOf(/^פרויקט$/); f.client = valueOf(/^לקוח$/);
  for (const l of first) {   // the rental number(s): on the line of השכרה / השכרות
    if (!l.items.some(i => /^השכר(ה|ות)$/.test(i.s.trim()))) continue;
    for (const i of l.items) for (const m of i.s.matchAll(/\b\d{3}\/\d{5,7}\b/g)) if (!f.nos.includes(m[0])) f.nos.push(m[0]);
  }
  f.no = f.nos[0] || "";
  const outLine = first.find(l => l.items.some(i => /^Date Out:?$/.test(i.s.trim()))) || first.find(l => l.items.some(i => /^הנפקה$/.test(i.s.trim())));
  const dt = outLine && outLine.items.find(i => /\d{2}\/\d{2}\/\d{2}/.test(i.s));
  if (dt) f.out = (/\d{2}\/\d{2}\/\d{2,4}(?: \d{1,2}:\d{2})?/.exec(dt.s) || [""])[0];
  else { const asOf = first.find(l => l.items.some(i => /^לתאריך$/.test(i.s.trim()))), d2 = asOf && asOf.items.find(i => /\d{2}\/\d{2}\/\d{2}/.test(i.s)); if (d2) f.out = (/\d{2}\/\d{2}\/\d{2,4}/.exec(d2.s) || [""])[0]; }
  f.outIso = rfIso(f.out);
  // the table: its header row gives each column's right edge (the columns are right-aligned, as the page reads right to left)
  let cols = null, catFont = "", catSize = 0, row = null, cat = "", done = false;
  for (let pi = 0; pi < pages.length && !done; pi++) {
    const lines = rfLines(pages[pi]); let on = false;
    for (const l of lines) {
      const txt = rfText(l.items);
      if (/טבלת עזר|הסכם חתימה|^סה"כ/.test(txt)) { done = true; break; }
      const hd = l.items.filter(i => RF_HEAD[i.s.trim()]);
      if (hd.length >= 3 && hd.some(i => i.s.trim() === "כמות")) {
        if (!cols) { cols = hd.map(i => ({ k: RF_HEAD[i.s.trim()], R: i.x + i.w })).sort((a, b) => a.R - b.R); const q = hd.find(i => i.s.trim() === "כמות"); catFont = q.f; catSize = q.h; }
        on = true; continue;
      }
      if (!cols) continue;
      if (!on) { if (/המשך/.test(txt)) on = true; continue; }   // a later page: its own head first, then "המשך..." and the rows go on
      if (l.y < 40 || (l.items.some(i => i.s.trim() === "עמוד") && l.items.some(i => i.s.trim() === "מתוך"))) continue;   // the page number
      const cell = {};
      for (const it of l.items) { const r = it.x + it.w, c = cols.find(c => c.R + 14 >= r) || cols[cols.length - 1]; (cell[c.k] || (cell[c.k] = [])).push(it); }
      const q = cell.qty ? rfNum(rfText(cell.qty)) : null;
      const model = cell.model ? rfText(cell.model) : "";
      if (q !== null) { row = { cat, qty: q, model, cont: [], note: "", nums: "" }; f.rows.push(row); }
      else if (cell.model && !cell.cont && !cell.nums && !cell.note && cell.model.every(i => i.f === catFont || Math.abs((i.h || 0) - catSize) < .05)) { cat = model; row = null; continue; }
      else if (row && model) row.model = (row.model + " " + model).trim();
      if (!row) continue;
      if (cell.cont) row.cont.push(rfText(cell.cont));
      if (cell.note) row.note = (row.note + " " + rfText(cell.note)).trim();
      if (cell.nums) row.nums = (row.nums + " " + rfText(cell.nums)).trim();
    }
  }
  f.ok = !!(cols && f.rows.length);
  return f;
}

/* ---------- Rental forms: the house's own form for the gear that actually went out (Utopia sends it as a PDF, by WhatsApp or mail,
   once prep is done). It comes in by Share (from WhatsApp or the mail app, to AC Cam List) or from the production's Forms sheet; the app
   reads its head when it can (rental no., project, date out) to know which production it belongs to, and keeps it there as it is:
   the file in this browser and, in pieces, in the account; what it read of it with the production ---------- */
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/";
let pdfjsP = null;
function pdfLib() {
  return pdfjsP || (pdfjsP = import(PDFJS + "pdf.min.mjs").then(m => { m.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs"; return m; })
    .catch(e => { pdfjsP = null; throw e; }));
}
const RF_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>`;
const rfClean = s => String(s || "").replace(/\s*(["'״׳])\s*/g, "$1").replace(/\s+-\s+/g, "-").trim();
const rfHouseName = f => (houseById(f.house) || {}).name || "Rental house";
const rfDate = iso => { const q = parseDate(iso); return q ? `${q.d}.${q.m}.${String(q.y).slice(2)}` : ""; };
const formsOf = p => (p && Array.isArray(p.forms) ? p.forms : []);

/* the file itself: in this browser (IndexedDB), and in the account in pieces small enough for one database document each */
const RF_PART = 180000;   // characters of base64 in one piece
let FCOL = null;
function rfIdb() {
  return new Promise((res, rej) => { const r = indexedDB.open("accam-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function rfLocal(op, id, val) {
  const db = await rfIdb();
  return new Promise((res, rej) => {
    const t = db.transaction("f", op === "get" ? "readonly" : "readwrite"), st = t.objectStore("f");
    const q = op === "get" ? st.get(id) : op === "put" ? st.put(val, id) : st.delete(id);
    t.oncomplete = () => res(q.result); t.onerror = () => rej(t.error);
  });
}
const rfB64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const rfUnB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function rfUp(f, bytes) {
  if (!FCOL) return false;
  const b = rfB64(bytes), n = Math.max(1, Math.ceil(b.length / RF_PART));
  for (let i = 0; i < n; i++) await FCOL.doc(f.id + "_" + i).set({ d: b.slice(i * RF_PART, (i + 1) * RF_PART), i, n, type: f.type });
  f.parts = n; f.up = true; return true;
}
async function rfBytes(f) {
  try { const r = await rfLocal("get", f.id); if (r && r.bytes) return r.bytes; } catch (e) {}
  if (!FCOL || !f.up) return null;
  let s = "";
  for (let i = 0; i < (f.parts || 1); i++) { const d = await FCOL.doc(f.id + "_" + i).get(); if (!d || !d.exists) return null; s += d.data().d || ""; }
  const bytes = rfUnB64(s);
  try { await rfLocal("put", f.id, { bytes, type: f.type }); } catch (e) {}
  return bytes;
}
async function rfDropFile(f) {
  try { await rfLocal("del", f.id); } catch (e) {}
  if (FCOL) for (let i = 0; i < (f.parts || 1); i++) FCOL.doc(f.id + "_" + i).delete().catch(() => {});
}
// forms saved while the account couldn't be reached go up once it can
async function rfSyncUp() {
  if (!FCOL) return;
  for (const p of app.productions) for (const f of formsOf(p)) {
    if (f.up) continue;
    try { const r = await rfLocal("get", f.id); if (r && r.bytes && await rfUp(f, r.bytes)) touch(p); } catch (e) {}
  }
}

/* reading: the PDF's words, page by page (text, where it sits, which way it reads, its font and size) */
async function rfRead(bytes) {
  const L = await pdfLib();
  const doc = await L.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise, pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    pages.push(tc.items.filter(it => it.str && it.str.trim()).map(it => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width, r: it.dir === "rtl", f: it.fontName, h: Math.abs(it.transform[0]) })));
  }
  return { doc, pages };
}

/* which production a form is for, best first: the same rental number already there, the project's name, the date it went out
   (from three days before prep to the last shoot day), the rental house */
const rfNorm = s => String(s || "").toLowerCase().replace(/[֑-ׇ]/g, "").replace(/["'״׳`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function rfMatch(f) {
  const ft = rfNorm(f.project).split(" ").filter(Boolean), out = f.outIso;
  const back = (iso, n) => { const q = parseDate(iso); if (!q) return ""; const d = new Date(Date.UTC(q.y, q.m - 1, q.d - n)); return d.toISOString().slice(0, 10); };
  return app.productions.filter(p => !p.browse).map(p => {
    let sc = 0; const pt = rfNorm(p.name).split(" ").filter(Boolean);
    if (ft.length && pt.length) { sc += 6 * ft.filter(t => pt.includes(t)).length / Math.max(ft.length, pt.length); if (rfNorm(p.name) === rfNorm(f.project)) sc += 4; }
    const a = p.prep || p.shootStart, z = p.shootEnd || p.shootStart || p.prep;
    if (out && a && out >= back(a, 3) && out <= z) sc += 3;
    if (f.house && p.houseId === f.house) sc += 1;
    if (f.no && formsOf(p).some(x => x.no === f.no)) sc += 10;
    return { p, sc };
  }).sort((a, b) => b.sc - a.sc || (b.p.updatedAt || 0) - (a.p.updatedAt || 0));
}

/* a form comes in: read, matched, then a short sheet says what it is and which list it goes to */
var rfPending = null;   // var: closeModal (far above) asks about it
async function rfImport(file, pid) {
  if (!file) return;
  const pdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name || ""), img = /^image\//.test(file.type);
  if (!pdf && !img) { toast("That file isn't a PDF or a photo."); return; }
  if (file.size > 12e6) { toast("That file is too large (over 12 MB)."); return; }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const f = { id: uid("rf"), name: file.name || (pdf ? "form.pdf" : "form.jpg"), type: pdf ? "application/pdf" : file.type || "image/jpeg", size: bytes.length, at: Date.now(), house: "", title: "", no: "", project: "", out: "", outIso: "", pages: 1 };
  if (pdf) {
    try { const r = rfParse((await rfRead(bytes)).pages); Object.assign(f, { house: r.house, title: r.title, no: r.no, project: rfClean(r.project), client: rfClean(r.client), out: r.out, outIso: r.outIso, pages: r.pages, read: r.ok }); }
    catch (e) { errNote(e, "rf-read"); }
  }
  const m = rfMatch(f), best = pid ? app.productions.find(x => x.id === pid) : m.length && m[0].sc >= 3 ? m[0].p : cur() && !cur().browse ? cur() : m.length ? m[0].p : null;
  if (rfPending && rfPending.f.mail) rfInboxDone.delete(rfPending.f.id), rfInboxQ.unshift({ id: rfPending.f.id, name: rfPending.f.name, type: rfPending.f.type, size: rfPending.f.size, at: rfPending.f.at, parts: rfPending.f.parts });
  rfPending = { f, bytes };
  rfConfirm(best, m);
}
/* versions: a production's forms from one rental house are versions of its form, in the order they came in (the first is version 1).
   The newest leads, marked Latest; the earlier ones stay under it, newest first. Nothing is replaced or thrown away */
const rfWhen = f => +f.filed || +f.at || 0;
function rfVersions(p) {   // [[newest, …, first], …] a list per house, the house with the newest form first; ver: form → its number
  const g = new Map(), ver = new Map();
  for (const f of formsOf(p)) { const k = f.house || ""; if (!g.has(k)) g.set(k, []); g.get(k).push(f); }
  const lists = [...g.values()].map(l => { const up = l.slice().sort((a, z) => rfWhen(a) - rfWhen(z)); up.forEach((f, i) => ver.set(f, i + 1)); return up.reverse(); });
  return { lists: lists.sort((a, z) => rfWhen(z[0]) - rfWhen(a[0])), ver };
}
const rfNextVer = (p, f) => formsOf(p).filter(x => (x.house || "") === (f.house || "") && x.id !== f.id).length + 1;
function rfFormLine(f) {
  const t = [f.house ? rfHouseName(f) : "", f.no].filter(Boolean).join(" · ") || f.name;
  const s = [f.outIso ? "Out " + rfDate(f.outIso) : "", f.pages > 1 ? f.pages + " pages" : "", f.mail ? "by mail" : "", f.title].filter(Boolean).join(" · ");
  return { t, s };
}
function rfConfirm(best, m) {
  const { f } = rfPending, L = rfFormLine(f);
  if (!app.productions.length) { toast("Make a list first; the form goes into it."); rfPending = null; return; }
  const order = [...new Set([...(best ? [best] : []), ...m.map(x => x.p)])];
  const opt = p => `<option value="${esc(p.id)}"${p === best ? " selected" : ""}${listDir(p.name)}>${esc((p.name || "Untitled production") + (p.mainOf ? " · 2nd Unit" : "") + (p.prep || p.shootStart ? " · " + fmtDM(p.prep || p.shootStart) : ""))}</option>`;
  showModal(`<div class="sheet rf-sheet"><h3 class="plain">${f.mail ? "Rental form from your mail" : "Rental form"}</h3>
    <div class="rf-card"><span class="rf-ic">${RF_ICON}</span><span class="rf-ct"><b>${esc(L.t)}</b><span>${esc(L.s)}</span>${f.project ? `<span>Project <bdi dir="auto">${esc(f.project)}</bdi></span>` : ""}</span></div>
    <div class="field"><label for="rf-to">Goes into</label><select id="rf-to"${listDir(best && best.name)}>${order.map(opt).join("")}</select></div>
    <p class="hint" id="rf-rep" hidden></p>
    <div class="modal-actions">${f.mail ? `<button class="btn" type="button" data-act="rf-skip">Leave out</button>` : `<button class="btn" type="button" data-act="modal-close">Cancel</button>`}<span class="grow"></span><button class="btn primary" type="button" data-act="rf-save">Save the form</button></div></div>`);
  rfRepHint();
}
function rfRepHint() { const s = document.getElementById("rf-to"), h = document.getElementById("rf-rep"); if (!s || !h || !rfPending) return; const p = app.productions.find(x => x.id === s.value), v = p ? rfNextVer(p, rfPending.f) : 1; h.hidden = v < 2; if (v > 1) h.textContent = `That list has this house's form already: this one goes in as version ${v}, and the earlier ones stay.`; }
async function rfSave(pid) {
  const pend = rfPending, p = app.productions.find(x => x.id === pid); if (!pend || !p) return;
  rfPending = null; closeModal();
  await rfFile(p, pend.f, pend.bytes);
  rfInboxRun();
}
async function rfFile(p, f, bytes) {
  const same = formsOf(p).find(x => x.id !== f.id && (x.house || "") === (f.house || "") && x.no === f.no && +x.size === +f.size && (x.pages || 1) === (f.pages || 1) && (f.no || x.name === f.name));
  if (same) {   // the very same file again (sent twice): nothing new
    if (f.mail && ICOL) ICOL.doc(f.id).delete().catch(() => {});
    toast(`This form is already in ${p.name || "the list"}.`); return; }
  try { await rfLocal("put", f.id, { bytes, type: f.type }); } catch (e) { errNote(e, "rf-store"); }
  const v = rfNextVer(p, f); f.filed = Date.now();
  p.forms = [f, ...formsOf(p).filter(x => x.id !== f.id)];   // a form already there stays: this one is its next version
  touch(p);
  const where = (v > 1 ? `version ${v} in ` : "in ") + (p.name || "the list");
  toast(f.mail ? `Rental form ${f.no || ""} came by mail: ${where}.`.replace("  ", " ") : `Form saved: ${where}.`);
  if (app.view === "production" && app.pid === p.id) rerenderKeepScroll();
  if (f.mail) { if (ICOL) ICOL.doc(f.id).delete().catch(() => {}); app.settings.mailAt = Date.now(); touchSettings(); }
  if (!f.up) try { if (await rfUp(f, bytes)) touch(p); } catch (e) { /* the account can't be reached now: it goes up later (rfSyncUp) */ }
}

const MAIL_GS = String.raw`/* AC Cam List · rental forms from your mail
   Every 10 minutes this looks in your Gmail for new mail from Utopia with a rental form (a PDF whose name has "טופס") and
   puts the form in your AC Cam List account. The app files it into its production the next time it opens (or right away,
   if it's open). It runs in your own Google account and only reads mail; nothing is sent anywhere else.
   To start it: choose "setup" in the bar above and press ▶ Run, then allow it (Advanced → Go to ...). That's all. */

const PROJECT = "ac-cam-list";
const FROM = "utopiacam.com";
const PART = 180000;   // characters of base64 in one database document (the app reads the same pieces)
const FS = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/";

function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("check").timeBased().everyMinutes(10).create();
  const P = PropertiesService.getScriptProperties();
  if (!P.getProperty("since")) P.setProperty("since", String(Math.floor(Date.now() / 1000) - 3 * 86400));   // the last 3 days too
  P.deleteProperty("uid");
  const n = check();
  Logger.log("Ready. Your AC Cam List account: " + uid_() + ". Forms brought in now: " + n + ". From now on every 10 minutes.");
}

function check() {
  const P = PropertiesService.getScriptProperties();
  const since = +(P.getProperty("since") || Math.floor(Date.now() / 1000) - 86400);
  const seen = JSON.parse(P.getProperty("seen") || "[]");
  const res = Gmail.Users.Messages.list("me", { q: "from:" + FROM + " has:attachment filename:pdf after:" + since, maxResults: 20 });
  let n = 0;
  (res.messages || []).forEach(function (ref) {
    if (seen.indexOf(ref.id) >= 0) return;
    const m = Gmail.Users.Messages.get("me", ref.id);
    const head = {}; (m.payload.headers || []).forEach(function (h) { head[h.name.toLowerCase()] = h.value; });
    parts_(m.payload).forEach(function (part, k) {
      const name = part.filename || "";
      if (!/\.pdf$/i.test(name) || !/טופס/.test(name) || !part.body || !part.body.attachmentId) return;
      const att = Gmail.Users.Messages.Attachments.get("me", ref.id, part.body.attachmentId);
      const b64 = typeof att.data === "string" ? att.data.replace(/-/g, "+").replace(/_/g, "/") : Utilities.base64Encode(att.data);
      put_("mail-" + ref.id + "-" + k, b64, { name: name, size: part.body.size || 0, at: +m.internalDate || Date.now(), subject: head.subject || "" });
      n++;
    });
    seen.push(ref.id);
  });
  P.setProperty("seen", JSON.stringify(seen.slice(-300)));
  return n;
}

// the form into the account: its pieces (users/<uid>/files/<id>_<i>), then a note that it came (users/<uid>/inbox/<id>)
function put_(id, b64, meta) {
  const u = uid_(), n = Math.max(1, Math.ceil(b64.length / PART));
  for (let i = 0; i < n; i++) fs_("users/" + u + "/files/" + id + "_" + i, { d: { stringValue: b64.slice(i * PART, (i + 1) * PART) }, i: { integerValue: String(i) }, n: { integerValue: String(n) }, type: { stringValue: "application/pdf" } });
  fs_("users/" + u + "/inbox/" + id, { name: { stringValue: meta.name }, type: { stringValue: "application/pdf" }, size: { integerValue: String(meta.size) }, parts: { integerValue: String(n) }, at: { integerValue: String(meta.at) }, subject: { stringValue: meta.subject }, src: { stringValue: "mail" } });
}

// your account in the app: the one listed as the app's maker (admins/<uid>)
function uid_() {
  const P = PropertiesService.getScriptProperties();
  let u = P.getProperty("uid");
  if (u) return u;
  const r = JSON.parse(UrlFetchApp.fetch(FS + "admins?pageSize=5", { headers: auth_(), muteHttpExceptions: true }).getContentText());
  if (!r.documents || !r.documents.length) throw new Error("No account found under admins/ in the app's database: " + JSON.stringify(r).slice(0, 300));
  u = r.documents[0].name.split("/").pop();
  P.setProperty("uid", u);
  return u;
}

function fs_(path, fields) {
  const r = UrlFetchApp.fetch(FS + path, { method: "patch", contentType: "application/json", headers: auth_(), payload: JSON.stringify({ fields: fields }), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error("Couldn't save to the app's database (" + r.getResponseCode() + "): " + r.getContentText().slice(0, 300));
}

function auth_() { return { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Goog-User-Project": PROJECT }; }

function parts_(p) { const out = []; (function walk(x) { if (!x) return; out.push(x); (x.parts || []).forEach(walk); })(p); return out.filter(function (x) { return x.filename; }); }
`;
const MAIL_MANIFEST = String.raw`{
  "timeZone": "Asia/Jerusalem",
  "runtimeVersion": "V8",
  "exceptionLogging": "STACKDRIVER",
  "dependencies": {
    "enabledAdvancedServices": [{ "userSymbol": "Gmail", "serviceId": "gmail", "version": "v1" }]
  },
  "oauthScopes": [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/datastore",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/script.scriptapp"
  ]
}
`;
/* forms that come by mail: a small script in the user's own Google account (tools/mail-forms.gs) finds the house's form in Gmail
   and leaves it in the account (its pieces under files/, a note under inbox/). Each is read here and filed into its production: by
   itself when the production is clear (the rental number already there, or the project's name), else the sheet asks */
let ICOL = null, rfInboxQ = [], rfInboxBusy = false, rfInboxOn = false;
const rfInboxDone = new Set();
function rfInboxWatch() {
  if (!ICOL || rfInboxOn) return; rfInboxOn = true;
  try { ICOL.onSnapshot(s => { rfInboxQ = s.docs.filter(d => !rfInboxDone.has(d.id)).map(d => Object.assign({ id: d.id }, d.data())); rfInboxRun(); }, () => {}); } catch (e) { errNote(e, "rf-inbox"); }
}
async function rfInboxRun() {
  if (rfInboxBusy || rfPending) return; rfInboxBusy = true;
  try { while (rfInboxQ.length && !rfPending) { const m = rfInboxQ.shift(); if (rfInboxDone.has(m.id)) continue; rfInboxDone.add(m.id); await rfFromMail(m); } }
  catch (e) { errNote(e, "rf-inbox"); }
  finally { rfInboxBusy = false; }
}
const rfSure = m => !!(m[0] && m[0].sc >= 6 && (!m[1] || m[0].sc - m[1].sc >= 2));
async function rfFromMail(m) {
  if (app.productions.some(p => formsOf(p).some(x => x.id === m.id))) { ICOL.doc(m.id).delete().catch(() => {}); return; }   // filed already (another phone)
  const f = { id: m.id, name: m.name || "form.pdf", type: m.type || "application/pdf", size: +m.size || 0, at: +m.at || Date.now(), parts: +m.parts || 1, up: true, mail: true, house: "", title: "", no: "", project: "", out: "", outIso: "", pages: 1 };
  const bytes = await rfBytes(f).catch(() => null);
  if (!bytes) { rfInboxDone.delete(m.id); return; }   // not all of it up yet: next time
  try { const r = rfParse((await rfRead(bytes)).pages); Object.assign(f, { house: r.house, title: r.title, no: r.no, project: rfClean(r.project), client: rfClean(r.client), out: r.out, outIso: r.outIso, pages: r.pages, read: r.ok }); }
  catch (e) { errNote(e, "rf-read"); }
  const mt = rfMatch(f);
  if (rfSure(mt)) { await rfFile(mt[0].p, f, bytes); return; }
  rfPending = { f, bytes };
  rfConfirm(mt.length ? mt[0].p : null, mt);
}
// a form from mail the user leaves out: gone from the app (it stays in the mail)
function rfSkip() {
  const pend = rfPending; rfPending = null; closeModal();
  if (pend && pend.f.mail) { if (ICOL) ICOL.doc(pend.f.id).delete().catch(() => {}); rfDropFile(pend.f); toast("Left out. It's still in your mail."); }
  rfInboxRun();
}

/* the production's Forms sheet: its forms by version (the newest leads, marked Latest; the earlier ones under it), and a way to add one */
function rfList(p) {
  const fs = formsOf(p), V = rfVersions(p);
  const row = (f, n, latest) => { const L = rfFormLine(f), vt = n ? `Version ${V.ver.get(f)}${latest ? " · Latest" : ""}` : ""; return `<div class="rf-row${n && !latest ? " old" : ""}"><button type="button" class="rf-open" data-act="rf-open" data-id="${esc(f.id)}" aria-label="Open the form ${esc(L.t)}${vt ? ", " + vt : ""}"><span class="rf-ic">${RF_ICON}</span><span class="rf-ct">${vt ? `<i class="rf-v${latest ? " on" : ""}">${vt}</i>` : ""}<b>${esc(L.t)}</b><span>${esc(L.s)}</span></span></button><button class="iconbtn" type="button" data-act="rf-share" data-id="${esc(f.id)}" aria-label="Share the form" title="Share">${SHARE_ICON}</button><button class="iconbtn rf-del" type="button" data-act="rf-del" data-id="${esc(f.id)}" aria-label="Delete the form" title="Delete">${TRASH_ICON}</button></div>`; };
  showModal(`<div class="sheet rf-sheet"><div class="cs-head"><h3 class="plain">Rental forms</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    ${fs.length ? V.lists.map(l => `<div class="rf-rows">${row(l[0], l.length > 1, true)}${l.length > 1 ? `<span class="rf-vh">Earlier versions</span>${l.slice(1).map(f => row(f, true, false)).join("")}` : ""}</div>`).join("") : `<p class="hint">The rental house's form for the gear that went out. Share it to AC Cam List from WhatsApp or your mail, or add it here.</p>`}
    <label class="btn rf-add"><input type="file" accept="application/pdf,.pdf,image/*" data-rfimport="${esc(p.id)}" hidden>+ Add a form</label></div>`);
}

/* a form opens right here, in the app, as it is: its pages one under the other, the width of the screen. Pinch to zoom in on it,
   or double-tap (again: back to the whole width). Share at the top sends the file itself (WhatsApp, mail, Drive); back or ×
   returns to the forms. Delete asks twice */
async function rfFileOf(f) {
  const bytes = await rfBytes(f).catch(() => null);
  if (!bytes) toast("This form isn't on this phone, and the account can't be reached now.");
  return bytes ? new Blob([bytes], { type: f.type }) : null;
}
const rfv = { tok: 0, doc: null, pages: [], z: 1, fitW: 0, url: "", busy: false, paintT: 0 };
const RFV_MAX = 4, RFV_PX = 2560;   // the most it zooms; the widest a page is drawn, in pixels (what a phone's memory holds well)
async function rfOpenFile(f) {
  const blob = await rfFileOf(f); if (!blob) return;
  const p = cur(), L = rfFormLine(f);
  closeModal(); closePreview(true);
  const o = document.createElement("div");
  o.className = "preview rfv"; o.id = "preview";
  o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "The form: " + L.t);
  o.innerHTML = `<div class="pv-bar"><span class="rfv-t"><b>${esc(L.t)}</b>${L.s ? `<span class="hint">${esc(L.s)}</span>` : ""}</span><button class="iconbtn" type="button" data-act="rf-share" data-id="${esc(f.id)}" aria-label="Share the form" title="Share">${SHARE_ICON}</button><button class="x" type="button" data-act="preview-close" aria-label="Close the form">×</button></div>
    <div class="pv-scroll rfv-scroll"><div class="rfv-pages"><p class="hint rfv-wait">Opening the form…</p></div></div>`;
  o._back = p ? () => { if (app.view === "production" && cur() === p && formsOf(p).length) rfList(p); } : null;   // back: to the forms
  document.body.appendChild(o); document.body.style.overflow = "hidden";
  o.querySelector(".x").focus(); navSync();
  const tok = ++rfv.tok, box = o.querySelector(".rfv-pages");
  Object.assign(rfv, { doc: null, pages: [], z: 1 });
  try {
    if (/^image\//.test(f.type)) { rfv.url = URL.createObjectURL(blob); box.innerHTML = `<img class="rfv-page rfv-img" src="${rfv.url}" alt="The form">`; }
    else {
      const lib = await pdfLib(), doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
      if (tok !== rfv.tok) { doc.destroy(); return; }
      rfv.doc = doc; box.innerHTML = "";
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i); if (tok !== rfv.tok) return;
        const vp = pg.getViewport({ scale: 1 }), el = document.createElement("div");
        el.className = "rfv-page"; el.style.aspectRatio = `${vp.width} / ${vp.height}`; el.setAttribute("aria-label", `Page ${i} of ${doc.numPages}`);
        box.appendChild(el); rfv.pages.push({ pg, el, w: 0 });
      }
    }
    rfvFit(); rfvWire(o);
  } catch (e) {
    errNote(e, "rf-view"); if (tok !== rfv.tok) return;
    box.innerHTML = `<div class="rfv-fail"><p class="hint">The form can't be shown here right now.</p><button class="btn" type="button" data-act="rf-dl" data-id="${esc(f.id)}">${SAVE_ICON}<span>Save it to this ${isTouch() ? "phone" : "computer"}</span></button></div>`;
  }
}
// the pages the width of the screen (on a computer, a comfortable reading width), times the zoom
function rfvFit() {
  const o = document.getElementById("preview"); if (!o || !o.classList.contains("rfv")) return;
  const sc = o.querySelector(".rfv-scroll"), box = o.querySelector(".rfv-pages");
  rfv.fitW = Math.max(200, Math.min(sc.clientWidth - 24, 980));
  box.style.width = Math.round(rfv.fitW * rfv.z) + "px";
  rfvPaint();
}
/* each page drawn sharp for how big it is on the screen now: the ones in view first, sharp at the zoom; the rest at the whole width */
function rfvPaint() { clearTimeout(rfv.paintT); rfv.paintT = setTimeout(rfvPaintNow, 40); }
async function rfvPaintNow() {
  if (rfv.busy || !rfv.doc) return;
  rfv.busy = true; const tok = rfv.tok;
  try {
    for (let guard = 0; guard < 60; guard++) {
      const sc = document.querySelector("#preview.rfv .rfv-scroll"); if (!sc || tok !== rfv.tok) break;
      const r = sc.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
      const todo = rfv.pages.map(P => {
        const b = P.el.getBoundingClientRect(), near = b.bottom > r.top - r.height * .5 && b.top < r.bottom + r.height * .5;
        const want = near ? Math.min(RFV_PX, Math.round(b.width * dpr)) : Math.min(1400, Math.round(rfv.fitW * Math.min(dpr, 2)));
        return { P, want, d: Math.abs(b.top + b.height / 2 - (r.top + r.height / 2)) };
      }).filter(x => !x.P.w || Math.abs(x.P.w - x.want) / x.want > .12).sort((a, b) => a.d - b.d);
      if (!todo.length) break;
      const { P, want } = todo[0], vp = P.pg.getViewport({ scale: want / P.pg.getViewport({ scale: 1 }).width });
      const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await P.pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
      if (tok !== rfv.tok) break;
      const old = P.el.querySelector("canvas"); if (old) { old.width = old.height = 0; old.remove(); }   // the old drawing let go of right away
      P.el.appendChild(cv); P.w = want;
    }
  } catch (e) { errNote(e, "rf-draw"); }
  finally { rfv.busy = false; }
}
/* zoom to z, keeping the point (cx, cy) on the screen where it is */
function rfvZoom(z, cx, cy) {
  const o = document.getElementById("preview"); if (!o || !o.classList.contains("rfv")) return;
  const sc = o.querySelector(".rfv-scroll"), box = o.querySelector(".rfv-pages"), r = sc.getBoundingClientRect();
  z = Math.min(RFV_MAX, Math.max(1, z));
  const mx = cx - r.left, my = cy - r.top, px = (sc.scrollLeft + mx - box.offsetLeft) / box.offsetWidth, py = (sc.scrollTop + my - box.offsetTop) / box.offsetHeight;
  box.style.transition = box.style.transform = "";
  rfv.z = z; box.style.width = Math.round(rfv.fitW * z) + "px";
  sc.scrollLeft = box.offsetLeft + px * box.offsetWidth - mx; sc.scrollTop = box.offsetTop + py * box.offsetHeight - my;
  rfvPaint();
}
// the same, gliding there (a double-tap)
function rfvGlide(z, cx, cy) {
  const o = document.getElementById("preview"), sc = o && o.querySelector(".rfv-scroll"), box = o && o.querySelector(".rfv-pages"); if (!box) return;
  z = Math.min(RFV_MAX, Math.max(1, z));
  if (swCalm()) { rfvZoom(z, cx, cy); return; }
  const r = sc.getBoundingClientRect();
  box.style.transformOrigin = `${sc.scrollLeft + cx - r.left - box.offsetLeft}px ${sc.scrollTop + cy - r.top - box.offsetTop}px`;
  box.style.transition = `transform .22s ${swEase}`; box.style.transform = `scale(${z / rfv.z})`;
  setTimeout(() => rfvZoom(z, cx, cy), 230);
}
function rfvWire(o) {
  const sc = o.querySelector(".rfv-scroll"), box = o.querySelector(".rfv-pages");
  let pin = null, tap = null, last = null, touchAt = 0, scrollT = 0;
  sc.addEventListener("touchstart", e => {
    touchAt = Date.now();
    if (e.touches.length === 2) {   // pinch: the pages scale around the point between the fingers; let go, and they're drawn sharp at that size
      const [a, b] = e.touches, r = sc.getBoundingClientRect(), cx = (a.clientX + b.clientX) / 2, cy = (a.clientY + b.clientY) / 2;
      pin = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, cx, cy, s: 1 }; tap = null;
      box.style.transition = ""; box.style.transformOrigin = `${sc.scrollLeft + cx - r.left - box.offsetLeft}px ${sc.scrollTop + cy - r.top - box.offsetTop}px`;
      e.preventDefault(); return;
    }
    if (e.touches.length === 1) { const t = e.touches[0]; tap = { x: t.clientX, y: t.clientY, t: Date.now() }; }
  }, { passive: false });
  sc.addEventListener("touchmove", e => {
    if (pin && e.touches.length === 2) {
      e.preventDefault();
      const [a, b] = e.touches, z = Math.min(RFV_MAX * 1.15, Math.max(.8, rfv.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pin.d));
      pin.s = z / rfv.z; box.style.transform = `scale(${pin.s})`; return;
    }
    if (tap && e.touches.length === 1) { const t = e.touches[0]; if (Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 10) tap = null; }
  }, { passive: false });
  sc.addEventListener("touchend", e => {
    touchAt = Date.now();
    if (pin) { if (e.touches.length < 2) { const P = pin; pin = null; tap = null; last = null; rfvZoom(rfv.z * P.s, P.cx, P.cy); } return; }
    if (!tap || e.touches.length || Date.now() - tap.t > 300) { tap = null; return; }
    const here = { x: tap.x, y: tap.y, t: Date.now() }; tap = null;
    if (last && here.t - last.t < 320 && Math.hypot(here.x - last.x, here.y - last.y) < 36) { last = null; e.preventDefault(); rfvGlide(rfv.z > 1.05 ? 1 : 2.5, here.x, here.y); return; }
    last = here;
  }, { passive: false });
  sc.addEventListener("touchcancel", () => { if (pin) { const P = pin; pin = null; rfvZoom(rfv.z * P.s, P.cx, P.cy); } tap = null; });
  sc.addEventListener("dblclick", e => { if (Date.now() - touchAt < 800) return; rfvGlide(rfv.z > 1.05 ? 1 : 2.5, e.clientX, e.clientY); });   // a mouse
  sc.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); rfvZoom(rfv.z * Math.exp(-e.deltaY * .01), e.clientX, e.clientY); }, { passive: false });   // a trackpad's pinch, ctrl + wheel
  sc.addEventListener("scroll", () => { clearTimeout(scrollT); scrollT = setTimeout(rfvPaint, 120); }, { passive: true });
}
function rfvClose() {
  rfv.tok++; clearTimeout(rfv.paintT);
  if (rfv.doc) { try { rfv.doc.destroy(); } catch (e) {} }
  if (rfv.url) URL.revokeObjectURL(rfv.url);
  Object.assign(rfv, { doc: null, pages: [], url: "", z: 1 });
}
// when it can't be shown here: the file saved to the phone (Downloads), as it is
async function rfSaveFile(f) {
  const blob = await rfFileOf(f); if (!blob) return;
  const url = URL.createObjectURL(blob), a = document.createElement("a"); setTimeout(() => URL.revokeObjectURL(url), 120000);
  a.href = url; a.download = f.name || "form.pdf"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => toast(isAndroid() ? "The form is in Downloads: tap Open." : "The form was saved to Downloads."), 400);
}
async function rfShareFile(f) {
  const blob = await rfFileOf(f); if (!blob) return;
  const name = f.name || "form.pdf";
  try { const file = new File([blob], name, { type: f.type }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  rfSaveFile(f);   // no sharing here (most computers): saved to Downloads instead
}
function rfDelete(p, f) {
  p.forms = formsOf(p).filter(x => x !== f); rfDropFile(f); touch(p);
  toast("Form deleted."); if (formsOf(p).length) rfList(p); else closeModal();
  if (app.view === "production") rerenderKeepScroll();
}

/* Share → AC Cam List: the service worker keeps the shared files for a moment and opens the app with ?shared; they're taken here */
async function rfTakeShared() {
  if (typeof location === "undefined" || !/[?&]shared=/.test(location.search) || typeof caches === "undefined") return;
  try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
  try {
    const c = await caches.open("accam-share"), keys = await c.keys(), files = [];
    for (const k of keys) { const r = await c.match(k); if (r) files.push(new File([await r.blob()], decodeURIComponent(r.headers.get("x-name") || "form.pdf"), { type: r.headers.get("content-type") || "" })); await c.delete(k); }
    if (!files.length) { toast("Nothing came with the share. Try again from the file itself."); return; }
    for (const f of files.slice(0, 1)) await rfImport(f);
  } catch (e) { errNote(e, "rf-share-in"); }
}

render();
initAccount();
labInit();
rfTakeShared();
/* is this the maker's account? Asked once the installed app's sign-in has answered, again each time Settings opens, and on demand
   (then it says why not: no admin mark for this account, rules not published, or no connection) */
const ADMIN_SAY = { ok: "Control room is open for this account.", missing: "Firebase has no document in 'admins' named with this Account ID. Check the Document ID (not an auto-ID, no spaces).",
  denied: "Firebase refused to answer: the new database rules aren't published yet.", offline: "No connection. Try again when online." };
function adminCheck(say) {
  const S = typeof window !== "undefined" && window.AC_STATS; if (!S || !S.check) { if (say) { app.adminSay = "The app hasn't connected to Firebase yet. Try again in a moment."; rerenderKeepScroll(); } return; }
  S.check().then(r => { app.isAdmin = r === "ok"; app.adminWhy = r; if (say) app.adminSay = ADMIN_SAY[r] || `Couldn't check (${r}).`; if (app.view === "settings" && !typing()) rerenderKeepScroll(); });
}
if (typeof window !== "undefined" && window.claude && typeof window.claude.use === "function") Promise.resolve(window.claude.use("user")).then(() => adminCheck(false)).catch(() => {});

/* ---------- the catalog for everyone: load the published layers; the maker publishes his and can take the last one back ---------- */
function sharedSave() { try { localStorage.setItem(LS_SHARED, JSON.stringify(SHARED)); } catch (e) {} }
async function loadShared() {
  const A = typeof window !== "undefined" && window.AC_SHARED; if (!A) return;
  let all; try { all = await A.all(); } catch (e) { return; }
  if (!all || typeof all !== "object" || sameJ(all, SHARED)) return;
  SHARED = all; sharedSave(); applyCatalog();
  if (!typing() && !document.getElementById("modal")) rerenderKeepScroll();
}
if (typeof window !== "undefined" && window.AC_SHARED) {
  setTimeout(loadShared, 0);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") loadShared(); });
}
/* what the maker changed since his last publish of a house: his own edits against the published layer */
function sharedDiff(hid) {
  const a = (SHARED[hid] && SHARED[hid].data) || {}, b = peekEdits(hid), n = { renamed: 0, moved: 0, added: 0, removed: 0, order: 0, other: 0 };
  const ai = a.items || {}, bi = b.items || {};
  for (const id of new Set([...Object.keys(ai), ...Object.keys(bi)])) { const x = ai[id] || {}, y = bi[id] || {}; if (sameJ(x, y)) continue;
    if (x.name !== y.name) n.renamed++; else if (x.c !== y.c || x.s !== y.s || x.g !== y.g) n.moved++; else n.other++; }
  const an = new Map((a.newItems || []).map(d => [d.id, d])), bn = new Map((b.newItems || []).map(d => [d.id, d]));
  for (const [id, d] of bn) if (!an.has(id)) n.added++; else if (!sameJ(an.get(id), d)) n.other++;
  for (const id of an.keys()) if (!bn.has(id)) n.removed++;
  for (const id of Object.keys(b.hidden || {})) if (!(a.hidden || {})[id]) n.removed++;
  for (const id of Object.keys(a.hidden || {})) if (!(b.hidden || {})[id]) n.added++;
  for (const k of ["subOrder", "groupOrder", "itemOrder", "brandOrder"]) for (const x of new Set([...Object.keys(a[k] || {}), ...Object.keys(b[k] || {})])) if (!sameJ((a[k] || {})[x], (b[k] || {})[x])) n.order++;
  if (!sameJ(a.catOrder || [], b.catOrder || [])) n.order++;
  for (const k of ["heads", "subMoves", "groups", "brandSplit", "flat", "looseAt"]) for (const x of new Set([...Object.keys(a[k] || {}), ...Object.keys(b[k] || {})])) if (!sameJ((a[k] || {})[x], (b[k] || {})[x])) n.other++;
  for (const k of ["cats", "subs"]) if (!sameJ(a[k] || [], b[k] || [])) n.other++;
  n.total = n.renamed + n.moved + n.added + n.removed + n.order + n.other;
  return n;
}
const sharedWhen = at => { const d = new Date(at); return isNaN(d) ? "" : `${d.getDate()}.${d.getMonth() + 1} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
function sharedHtml() {
  if (!(typeof window !== "undefined" && window.AC_SHARED && app.isAdmin)) return "";
  const rows = HOUSES.map(h => { const sh = SHARED[h.id], n = sharedDiff(h.id).total;
    const st = !sh ? (n ? `${n} change${n === 1 ? "" : "s"}, never published` : "Nothing to publish") : n ? `${n} change${n === 1 ? "" : "s"} since ${sharedWhen(sh.at)}` : `Up to date · published ${sharedWhen(sh.at)}`;
    return `<div class="sh-row"><div><b>${esc(h.name)}</b><div class="hint">${esc(st)}</div></div><button class="btn sm${n ? " primary" : ""}" type="button" data-act="sh-pub" data-house="${h.id}"${n ? "" : " disabled"}>Publish</button></div>`; }).join("");
  const last = HOUSES.map(h => [h, SHARED[h.id]]).filter(([, x]) => x && x.at).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)))[0];
  const undo = last ? `<div class="sh-undo"><button class="btn sm ghost" type="button" data-act="sh-undo" data-house="${last[0].id}">Undo last publish (${esc(last[0].name)}, ${esc(sharedWhen(last[1].at))})</button></div>` : "";
  return `<div class="set-group"><h3>Catalog for everyone</h3><p class="hint">Your catalog changes (order, names, moves, added and removed items) reach every user only when you publish them. Each user's own changes stay on top.</p>${rows}${undo}</div>`;
}
function sharedConfirm(hid) {
  const h = houseById(hid), n = sharedDiff(hid);
  const li = [[n.renamed, "renamed"], [n.moved, "moved to another place"], [n.added, "added"], [n.removed, "removed"], [n.order, "new order"], [n.other, "other changes (headings, folders)"]].filter(x => x[0]).map(x => `<li>${x[0]} ${x[1]}</li>`).join("");
  showModal(`<div class="sheet"><h3 class="plain">Publish ${esc(h.name)} to everyone?</h3><p class="hint">Every user gets these on their next open:</p><ul class="hint sh-list">${li}</ul>
    <p class="hint">A user's own changes stay as they are. You can undo this publish.</p>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="sh-pub-go" data-house="${hid}">Publish</button></div></div>`);
}
const SH_FAIL = "Couldn't publish. If it says it isn't allowed, the Firebase rules need the shared part (tools/firestore.rules).";
async function sharedPublish(hid) {
  const A = window.AC_SHARED; if (!A) return;
  const data = clone(peekEdits(hid)); delete data.gone;
  let r; try { r = await A.publish(hid, data); } catch (e) { toast(SH_FAIL + (e && e.code ? ` (${e.code})` : "")); return; }
  SHARED[hid] = { data, at: r.at, prevAt: r.prevAt || "" }; sharedSave();
  const all = app.settings.catalog || (app.settings.catalog = {}); all[hid] = {};   // the maker's edits are the published layer now
  applyCatalog(); touchSettings(); rerenderKeepScroll(); toast(`${houseById(hid).name} published to everyone`);
}
async function sharedUndo(hid) {
  const A = window.AC_SHARED; if (!A) return;
  const was = SHARED[hid]; let r;
  try { r = await A.undo(hid); } catch (e) { toast("Couldn't undo the publish" + (e && e.code ? ` (${e.code})` : "")); return; }
  if (r) SHARED[hid] = r; else delete SHARED[hid];
  sharedSave();
  if (was && was.data) { const all = app.settings.catalog || (app.settings.catalog = {}); all[hid] = clone(was.data); }   // what was taken back stays as the maker's own edits
  applyCatalog(); touchSettings(); rerenderKeepScroll(); toast(`Last publish of ${houseById(hid).name} taken back`);
}
