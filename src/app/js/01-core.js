const DATA = __DATA__;
// Utopia comes first wherever the houses are listed, and is the default wherever one is needed
DATA.rental_houses.sort((a, b) => (b.id === "utopia") - (a.id === "utopia"));
const HOUSES = DATA.rental_houses;
/* values that go into the page as numbers or camera letters, whatever a stored or synced copy holds */
const posInt = (v, max = 9999) => Math.max(0, Math.min(max, Math.floor(+v) || 0));
const camOk = k => typeof k === "string" && /^[A-H]$/.test(k);
const SECTIONS = DATA.sections;

/* ---------- the keyboard never opens by itself (Ofir 28.12: "ביטול פתיחה אוטומטית של מקלדת אלא אם אני לוחץ על שורת כתיבה").
   One central way for the whole app, not a rule at each of its ~45 focus() calls: on a touch screen, code may put the cursor in a
   text field only when he is already writing (a text field had it when the tap or key began: Next, adding one after another) or
   the tap was on that field itself. Otherwise the sheet's card takes the focus (a screen reader and Back still work), and
   select() / setSelectionRange() on a field without the cursor do nothing. A save with a required field left empty shows its
   message by the field and scrolls to it, without the keyboard. Buttons, lists and the calendar keep their focus moves; with a
   mouse and a real keyboard nothing changes. Never call focus() some other way (test_app.js checks). ---------- */
const kbText = el => !!el && el.nodeType === 1 && (el.tagName === "TEXTAREA" || el.isContentEditable || (el.tagName === "INPUT" && !/^(button|submit|reset|checkbox|radio|range|color|file|hidden|image)$/i.test(el.type || "")));
const kb = { tap: null, at: 0, writing: false, empty: null };
function kbTouch() { try { return matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } }
function kbMay(el) {
  if (!kbText(el) || !kbTouch()) return true;
  const ae = document.activeElement; if (ae === el || kbText(ae)) return true;            // the cursor is in a field already
  if (Date.now() - kb.at > 1500) return false;
  if (kb.writing) return true;                                                               // the tap or key began while he was writing
  const t = kb.tap, lb = t && t.closest && t.closest("label");
  const qw = t && t.closest && t.closest(".qa-w, .qa-tg, .qt");                              // the add row: a tap on Item, Sub-item or Note (or its chip) is a tap on its field (28.12)
  return !!t && (el.contains(t) || (lb && lb.control === el) || (!!el.id && t.id === el.id) || (!!qw && !!el.closest && qw.closest(".qa") === el.closest(".qa"))); // the tap was on this field (it may be drawn anew)
}
/* floating pieces pinned to what they belong to (Design 28.12, the TX/RX drawer's way, Ofir's recording): absolute inside the layer
   that carries their anchor (a sticky bar, a fixed sheet, a sheet that scrolls, else the page's .app), so the browser moves them with it
   and nothing runs on scroll. free: the piece reaches past its anchor (a menu, a list), so no layer clipped from above (a category block) */
function pinHost(a, free) {
  const app = document.querySelector("body > .app");
  const clipped = e => { for (let u = e.parentElement; u && u !== app && u !== document.body; u = u.parentElement) if (getComputedStyle(u).overflowY !== "visible") return true; return false; };
  for (let e = a && a.parentElement; e && e !== document.body; e = e.parentElement) {
    if (e === app) return e;
    const c = getComputedStyle(e), layer = c.position === "fixed" || c.position === "sticky" || (c.position !== "static" && /auto|scroll/.test(c.overflowY));
    if (layer && (!free || !clipped(e))) return e;
  }
  return app || document.body;
}
/* where it should be on screen now ({left or right, top}), set in its layer's own coordinates (its own transform, as it slides in, is left out) */
function pinAt(el, want) {
  const o = el.offsetParent || document.documentElement, r = o.getBoundingClientRect(), x = r.left + o.clientLeft - o.scrollLeft, y = r.top + o.clientTop - o.scrollTop;
  el.style.bottom = "";
  if ("right" in want) { el.style.left = "auto"; el.style.right = (r.left + o.clientLeft + o.clientWidth - want.right) + "px"; } else { el.style.right = "auto"; el.style.left = (want.left - x) + "px"; }
  el.style.top = (want.top - y) + "px";
}
function kbFlag(el) {   // a save with this field empty: say so by the field, no keyboard, and nothing moves (Design 28.12)
  el.setAttribute("aria-invalid", "true");
  const MSG = "Fill this in first.", box = el.closest && el.closest(".field"), shown = x => !!x && x.classList.contains("hint") && !x.hidden && x.offsetHeight > 0;
  let h = box && [...box.querySelectorAll(".hint")].find(shown); if (!h && box && shown(box.nextElementSibling)) h = box.nextElementSibling;
  let undo;
  if (h) {   // a hint he can see says it instead, in exactly its box (a hidden hint stays hidden)
    if (!h.classList.contains("kb-on")) { const was = h.textContent, mh = h.style.minHeight; h.style.minHeight = h.offsetHeight + "px"; h.textContent = MSG; h.classList.add("err", "kb-on"); h.setAttribute("role", "alert");
      undo = () => { h.textContent = was; h.style.minHeight = mh; h.classList.remove("err", "kb-on"); h.removeAttribute("role"); }; }
  } else if (!el.classList.contains("kb-on")) {   // or the empty field says it, in its own placeholder: no space taken anywhere
    const was = el.getAttribute("placeholder"); el.setAttribute("placeholder", MSG); el.classList.add("kb-on");
    undo = () => { if (was == null) el.removeAttribute("placeholder"); else el.setAttribute("placeholder", was); el.classList.remove("kb-on"); };
  }
  if (undo) { const off = () => { el.removeAttribute("aria-invalid"); undo(); el.removeEventListener("input", off); }; el.addEventListener("input", off); }
  try { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { el.scrollIntoView(false); }
}
if (typeof HTMLElement !== "undefined" && !HTMLElement.prototype.focus.kbGuard) {
  // what was empty in the form of the button tapped (Save, Add): a focus() on one of those right after is "fill this in", not "start writing"
  const note = e => { kb.tap = e.target; kb.at = Date.now(); kb.writing = kbText(document.activeElement); const f = !kbText(e.target) && e.target && e.target.closest && e.target.closest("form");
    kb.empty = new Set(f ? [...f.elements].filter(x => kbText(x) && !String(x.value || "").trim()) : []); };
  document.addEventListener("pointerdown", note, true); document.addEventListener("keydown", note, true);
  // the browser's own check of a required field focuses it (and opens the keyboard): on a touch screen the message goes by the field
  document.addEventListener("invalid", e => { if (!kbTouch() || !kbText(e.target) || kbText(document.activeElement)) return; e.preventDefault();
    const f = e.target.form, first = f && [...f.elements].find(x => x.willValidate && !x.validity.valid); if (!first || first === e.target) kbFlag(e.target); }, true);
  const focus0 = HTMLElement.prototype.focus;
  const focus = function (o) {
    const save = kbTouch() && kbText(this) && Date.now() - kb.at < 1500 && kb.empty && kb.empty.has(this) && !String(this.value || "").trim();
    if (!save && kbMay(this)) return focus0.call(this, o);
    if (save) kbFlag(this);
    const card = this.closest && this.closest(".modal-card");
    if (card) { if (!card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1"); focus0.call(card, { preventScroll: true }); }
  };
  focus.kbGuard = true; HTMLElement.prototype.focus = focus;
  for (const C of [HTMLInputElement, HTMLTextAreaElement]) {
    const sel0 = C.prototype.select, rng0 = C.prototype.setSelectionRange;
    C.prototype.select = function () { if (!kbTouch() || document.activeElement === this) return sel0.call(this); };
    C.prototype.setSelectionRange = function (...a) { if (!kbTouch() || document.activeElement === this) return rng0.apply(this, a); };
  }
}

/* ---------- when something breaks. The lists are written to this browser at every change, so an error never costs data:
   the page says so in a small note (with the way back to the start page, or a reload), and the error is kept for the
   Control room. Noise from the browser itself (a share that was cancelled, a resize warning) is let go. ---------- */
const LS_ERR = "accam-errors-v1", ERR_SKIP = /ResizeObserver loop|^Script error\.?$|AbortError|NotAllowedError|share (was )?cancel|The user aborted|Load failed|Failed to fetch|NetworkError/i;
let errLast = 0;
/* the same error again and again (a dead Firestore fails every call: 259,781 on Ofir's devices, 22.12) is counted once per open,
   and at most ERR_MAX different ones are; the rest are let go */
const errSeen = new Set(), ERR_MAX = 20, FS_FATAL = /FIRESTORE \([^)]*\) INTERNAL (ASSERTION FAILED|UNHANDLED ERROR)/;
function errText(e) { try { const x = e && e.reason !== undefined ? e.reason : e; return String((x && (x.message || x.name)) || x || "").replace(/\s+/g, " ").slice(0, 200); } catch (_) { return ""; } }
// what kind of error (TypeError, …) and where in the code it began (file:line:column of the first frame of its stack, else the given tag)
function errKind(e) { try { const x = e && e.reason !== undefined ? e.reason : e; return String((x && x.name) || "").replace(/[^A-Za-z]/g, "").slice(0, 30); } catch (_) { return ""; } }
function errPlace(e, where) {
  try { const x = e && e.reason !== undefined ? e.reason : e, st = String((x && x.stack) || ""), m = st.match(/([\w.-]+\.(?:m?js|html))(?:\?[^\s:)]*)?:(\d+):(\d+)/);
    if (m) return `${m[1]}:${m[2]}:${m[3]}`; } catch (_) {}
  return String(where || "").replace(/[^\w.:-]/g, "").slice(0, 60);
}
function errNote(e, where) {
  const m = errText(e); if (!m || ERR_SKIP.test(m)) return;
  if (FS_FATAL.test(m)) { try { fsDead(); } catch (_) {} }   // Firestore is dead in this page: stop using it (02-storage-sync.js)
  const key = m.replace(/\d+/g, "#").slice(0, 120); if (errSeen.has(key) || errSeen.size >= ERR_MAX) return; errSeen.add(key);
  let view = ""; try { view = app.view || ""; } catch (_) {}
  const rec = { t: Date.now(), m, w: String(where || "").slice(0, 120), view, v: (typeof window !== "undefined" && window.AC_BUILD) || "" };
  try { const list = JSON.parse(localStorage.getItem(LS_ERR) || "[]"); list.push(rec); localStorage.setItem(LS_ERR, JSON.stringify(list.slice(-20))); } catch (_) {}
  try { stats.errs = (stats.errs || 0) + 1; stats.err = { t: rec.t, m, view, k: errKind(e), w: errPlace(e, where) }; statsDirty = true; } catch (_) {}   // counted for the Control room (once the counters exist)
  if (typeof console !== "undefined") console.error("[AC CamList]", m, where || "");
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
  window.addEventListener("error", e => errNote(e.error || e.message, e.filename ? `${String(e.filename).split("/").pop()}:${e.lineno}:${e.colno || 0}` : ""));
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
    if (!m && !m2) { if (!ND_DENS.test(it.name) && !/\b\d+(?:\.\d+)?-stop\b|\bnd\s?(?:3|6|9|12|15|18|21)\b/i.test(it.name) && !/coral|colou?r|\d\/\d/i.test(it.name) && /\b\d+(?:\.\d+)?\s*["”]?\s*x\s*\d/i.test(it.name)) { it.ndset = ND_STD[kind].map(d => ({ d })); it.ndstd = ND_STD[kind]; } out.push(it); continue; }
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
const isCardSub = s => !!s && (!!s.card || s.id === "media");
const CARD_NAME = { "Codex Compact Drive": "Codex Compact Drive", "AXS": "AXS Memory Card", "RED Mini-Mag": "RED Mini-Mag", "DJI PROSSD": "DJI PROSSD", "SSD": "SSD Drive", "P2 / expressP2": "P2 Card" };
for (const h of HOUSES) {
  /* Media holds one subcategory per card kind (the standard layout, 20.12): a missing kind gets its own, with a generic card */
  const mcat = h.categories.find(c => c.id === "media") || (h.categories.splice(Math.min(4, h.categories.length), 0, { id: "media", name: "Media", subcategories: [] }), h.categories.find(c => c.id === "media"));
  const cardSubs = mcat.subcategories.filter(isCardSub);
  const have = new Set(cardSubs.flatMap(s => s.items.map(it => it.group))), need = [];
  for (const c of h.categories) for (const s of c.subcategories) for (const it of s.items) for (const t of (it.camera && !it.camera.film && it.camera.media) || []) if (!have.has(t) && !need.includes(t)) need.push(t);
  for (const t of need) {
    const sz = [].concat(CARD_SIZE[t] || "");
    let media = cardSubs.find(s => s.card === t);
    if (!media) { media = { id: "media-" + flatKey(t), name: t, card: t, items: [] }; mcat.subcategories.push(media); }
    sz.forEach((s, i) => media.items.push({ id: h.id + ":card-" + flatKey(t) + (i ? "-" + flatKey(s) : ""), name: (CARD_NAME[t] || t + " Card") + (s ? " " + s : ""), brand: "Generic", section: "media", group: t, generic: true }));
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
let undoFn = null, undoT = 0, undoRow = null;   // undoRow: the working row when it was done, the reference again on Undo
function undoable(verb, what, fn) {
  const u = document.getElementById("undoBar"); if (!u) return;
  const t = document.getElementById("toast"); if (t) t.hidden = true;
  undoFn = fn; undoRow = typeof workRow !== "undefined" ? workRow : null; buzz("warn");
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
/* a short last word is kept with the word before it (nameHtml's no-break space) where the pair fits a line. Where it doesn't (a narrow
   screen, large text) the pair would break inside a word, so that space becomes a plain one (Ofir 29.12, via ACC Boss: no word broken
   in the middle). Run as the page is drawn, as a folder opens and when the width changes; every pair is read first, then written,
   so the page is laid out once */
const NM_NB = new WeakMap();   // a text node given plain spaces -> its words as nameHtml wrote them
function nmFit(roots) {   // roots: the folders just opened, or rows just drawn (default: the whole page)
  if (typeof document === "undefined" || !document.createRange) return;
  const units = roots ? [...new Set(roots.flatMap(r => [...r.querySelectorAll(".nm .u")]))] : [...document.querySelectorAll(".nm .u")], nodes = [];
  for (const u of units) { if (u.closest("details:not([open])")) continue; const tw = document.createTreeWalker(u, 4); let t;
    while ((t = tw.nextNode())) { const o = NM_NB.get(t); if (o != null) { if (t.data !== o) t.data = o; NM_NB.delete(t); } if (t.data.includes("\u00a0")) nodes.push(t); } }
  const fix = [];
  for (const t of nodes) { const d = t.data; for (let i = d.indexOf("\u00a0"); i >= 0; i = d.indexOf("\u00a0", i + 1)) {
    const a = d.lastIndexOf(" ", i - 1) + 1, e0 = d.indexOf(" ", i + 1), e = e0 < 0 ? d.length : e0, r = document.createRange(); r.setStart(t, a); r.setEnd(t, e);
    if (new Set([...r.getClientRects()].filter(q => q.width > .5).map(q => Math.round(q.top))).size > 1) fix.push([t, i]); } }
  for (const [t, i] of fix) { if (!NM_NB.has(t)) NM_NB.set(t, t.data); t.data = t.data.slice(0, i) + " " + t.data.slice(i + 1); }
  return fix.length;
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
   At most 6 lenses a row; a bigger set in even rows (8: 4 + 4), the columns lined up from row to row. Where that is wider than its
   place (a phone, large text, a row of threads: Ofir 25.12), ltFit splits it into more rows, fewer lenses each, until it fits */
const LT_ARGS = new Map(); let ltSeq = 0;
function perTableHtml(per, hi, fd) {   // hi: the focal length looked for (Find a lens), its column marked; fd (frontShow): a row of threads, or fronts, where the set's differ
  if (!per || !per.length) return "";
  const id = ++ltSeq; LT_ARGS.set(id, [per, hi, fd]);
  return `<span class="lt-row">${ltHtml(per, hi, fd, 6, id)}</span>`;
}
function ltHtml(per, hi, fd, mx, id) {
  const n = per.length, rows = Math.ceil(n / mx), k = Math.ceil(n / rows), fr = !!(fd && fd.per && !fd.same);
  let out = "";
  for (let r = 0; r < rows; r++) {
    const part = per.slice(r * k, r * k + k), pad = k - part.length;
    // a row of the table: its label, a cell a lens (every other one shaded), empty cells where a shorter last row ends; the next rows' first line ruled off
    const line = (cls, head, val, first) => { const top = first && r ? " top" : "";
      return `<span class="lt-h r-${cls}${top}">${head}</span>` + part.map((x, i) => `<span class="${cls} r-${cls}${i % 2 ? " z" : ""}${hi != null && x.f === hi ? " on" : ""}${top}">${esc(val(x))}</span>`).join("") + `<span class="${cls} r-${cls} pad${top}"></span>`.repeat(pad); };
    out += line("mm", "MM", perMM, true) + line("t", "T", x => (x.label || "").replace(/^T\s*/i, "") || "–") + line("cf", "CF", x => x.mod || "–");
    if (fr) out += line("fd", fd.kind === "t" ? "THREAD" : "Ø", x => fd.cellOf(x.f));
  }
  return `<span class="lt${fr ? " x-fd" : ""}" style="--k:${k}" data-lt="${id}" data-mx="${mx}" title="Lens by lens: focal length, stop, close focus">${out}</span>`;
}
/* every lens table on the page at its widest that fits: drawn at 6 a row, split (5, 4, 3, 2) only where it is wider than its place.
   Run as the page or a sheet is drawn, before it is painted, and again when the screen's width changes. A table in a closed folder
   is not measured (Chrome lays out a closed <details> on demand, so measuring it costs as much as an open one: Add Gear at
   Diff-e-rent opened twice as slow, 27.12); it is fitted as its folder opens, before that is painted (ltWatch). All tables are
   measured first and then written, a round for each split, so the page is laid out once a round, not once a table */
let ltSkip = 0;   // tables left unmeasured in closed folders by the last ltFit (a test reads it)
function ltFit(roots) {   // roots: the folders just opened (default: the whole page)
  if (typeof document === "undefined" || !LT_ARGS.size) return;
  const all = roots ? [...new Set(roots.flatMap(r => [...r.querySelectorAll(".lt[data-lt]")]))] : document.querySelectorAll(".lt[data-lt]");
  if (!roots) { const seen = new Set(); for (const lt of all) seen.add(+lt.dataset.lt); for (const id of LT_ARGS.keys()) if (!seen.has(id)) LT_ARGS.delete(id); }   // tables no longer on the page
  const swap = (lt, a, mx) => { const t = document.createElement("span"); t.innerHTML = ltHtml(a[0], a[1], a[2], mx, +lt.dataset.lt); const nl = t.firstElementChild; lt.replaceWith(nl); return nl; };
  let todo = [];
  for (const lt of all) { const a = LT_ARGS.get(+lt.dataset.lt); if (a && !lt.closest("details:not([open])")) todo.push([+lt.dataset.mx !== 6 ? swap(lt, a, 6) : lt, a]); }   // a closed folder: not measured (ltSkip counts them)
  ltSkip = all.length - todo.length;
  while (todo.length) {
    const over = todo.filter(([lt]) => lt.clientWidth && lt.scrollWidth > lt.clientWidth + 1);   // measure them all (one layout) ...
    todo = [];
    for (const [lt, a] of over) {   // ... then write each that is too wide, a row more
      const mx = ltNext(a[0].length, +lt.dataset.mx);
      if (mx) todo.push([swap(lt, a, mx), a]);
    }
  }
  if (ltWatch.mo) ltWatch.mo.takeRecords();   // whatever this changed is never news to the folder watcher: it can't set itself off
}
/* the next size for a table too wide at mx lenses a row: one row more, and always fewer a row than now (9 lenses at 3 a row would
   come back to 3, and a table that never fits would loop for ever: Boss 27.12); 0 = it stays as it is (2 a row is the least) */
function ltNext(n, mx) {
  if (mx <= 2 || Math.ceil(n / Math.ceil(n / mx)) <= 2) return 0;
  return Math.max(2, Math.min(mx - 1, Math.ceil(n / (Math.ceil(n / mx) + 1))));
}
/* a folder opening, however it opens (a tap on its title, open/close all, a drag held over it, search): its tables fitted before it is
   painted (a MutationObserver runs before the next frame) */
function ltWatch() {
  if (typeof MutationObserver !== "function" || !document.body || ltWatch.on) return; ltWatch.on = true;
  ltWatch.mo = new MutationObserver(ms => { const ds = ms.map(m => m.target).filter(d => d.open && d.querySelector(".lt[data-lt]")); if (ds.length) ltFit(ds); nmFit(ms.map(m => m.target).filter(d => d.open)); });   // open all: every folder in one go
  ltWatch.mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
}
if (typeof addEventListener === "function") { let ltRaf = 0, ltW = 0; addEventListener("resize", () => { if (innerWidth === ltW || ltRaf) return; ltRaf = requestAnimationFrame(() => { ltRaf = 0; ltW = innerWidth; ltFit(); nmFit(); }); }); }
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
    { const fd = frontShow(it, sp); if (fd) out.push(`<span class="fd${fd.need ? " adapt" : ""}" title="${fd.kind === "t" ? "Screw-in filter" : "Front diameter"} ${esc(fd.words)}${fd.need ? ` · bigger than a standard ${MB_STD} mm matte box: ${MB_NEED}` : ""}">${fd.text}${fd.need ? ` · ${MB_SHORT}` : ""}</span>`); }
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
  editList: false,        // the Camera List in edit mode: the line editor, section names, Clear list (Ofir 24.12)
  storage: "local",
};
const selMode = { on: false };   // Add Gear edit mode: picking several items (11-drag.js), on from a long press until Done or Back
const cur = () => app.view === "prep" ? pcCur() : app.view === "notes" ? ntCur() : app.view === "browse" ? app.browseP : app.view === "mcalc" ? mcCur() : app.view === "mccmp" ? mcCur() : app.view === "lensfind" ? lensCtx() : app.view === "favs" ? favSolo() : app.view === "cams" || app.view === "camprint" ? camCur() : app.view === "lenscard" ? lcCur() : app.productions.find(p => p.id === app.pid);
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
/* the standard layout (Ofir 20.12): subcategories that moved out of Camera Accessories (and Grip's carts) into Support, Display, Media,
   and Power. Edits made before it, his published ones and everyone's own, name them by the old place: read them at the new one.
   A category order made before it gave way to the standard order (catStd marks one made after) */
const STD_KEYS = { "camera_accessories/tripods": "support/tripods", "camera_accessories/rigs_stabilizers": "support/rigs_stabilizers", "camera_accessories/car_mounts": "support/car_mounts",
  "camera_accessories/wireless_video": "display/wireless_video", "camera_accessories/monitors": "display/monitors", "camera_accessories/video_distribution": "display/video_distribution",
  "camera_accessories/card_readers": "media/card_readers", "camera_accessories/media": "media/_", "camera_accessories/power": "power/power", "grip/carts": "aks/carts" };
const STD_CATS = ["camera", "lenses", "support", "display", "camera_accessories", "media", "power", "filters", "aks", "grip", "sound"];
const STD_BY_NAME = { cameras: "camera", camera: "camera", lenses: "lenses", support: "support", display: "display", media: "media", "camera accessories": "camera_accessories", power: "power", grip: "grip", filters: "filters", sound: "sound", aks: "aks" };
const stdKey = k => { if (typeof k !== "string") return k; for (const [o, n] of Object.entries(STD_KEYS)) if (k === o || k.startsWith(o + "/")) return n + k.slice(o.length); return k; };
const stdCS = d => { if (!d || typeof d !== "object" || !d.c || !d.s) return d; const k0 = d.c + "/" + d.s, k = stdKey(k0); if (k === k0) return d; const i = k.indexOf("/"); return { ...d, c: k.slice(0, i), s: k.slice(i + 1) }; };
function stdEdits(e) {
  const o = { ...e }, mapKeys = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [stdKey(k), x]));
  for (const k of EDIT_DICTS) if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) o[k] = mapKeys(o[k]);
  if (o.subOrder) o.subOrder = Object.fromEntries(Object.entries(o.subOrder).map(([k, a]) => [k, Array.isArray(a) ? a.map(stdKey) : a]));
  if (o.looseAt) o.looseAt = Object.fromEntries(Object.entries(o.looseAt).map(([k, v]) => [k, v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([i, x]) => [i, stdKey(x)])) : v]));
  if (o.items && typeof o.items === "object") o.items = Object.fromEntries(Object.entries(o.items).map(([id, v]) => [id, stdCS(v)]));
  if (Array.isArray(o.newItems)) o.newItems = o.newItems.map(stdCS);
  if (Array.isArray(o.hideSubs)) o.hideSubs = o.hideSubs.map(stdKey);
  if (!o.catStd) o.catOrder = [];
  o.catStd = 1;
  return o;
}
/* the same data whatever order its keys are in: Firestore gives a map's keys back sorted, so a published layer read back
   from it lists them in another order than the maker's own edits (Ofir 18.12: 22 "Other changes" with nothing changed) */
const canonJ = v => Array.isArray(v) ? v.map(canonJ) : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => { if (v[k] !== undefined) o[k] = canonJ(v[k]); return o; }, {}) : v;
const sameV = (a, b) => JSON.stringify(canonJ(a)) === JSON.stringify(canonJ(b));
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
  out.catStd = 1;
  return out;
}
const userEdits = hid => (app.settings.catalog || {})[hid] || NO_EDITS;
/* every part of the edits there, of its own kind, whatever wrote them (an older version of the app, a partial document): a missing
   part crashed Add Gear on every open (launch audit B1, 19.12). The edits themselves are not changed */
const fullEdits = e => { const o = stdEdits(e || {}); for (const k of [...EDIT_DICTS, "items"]) if (!isObj(o[k])) o[k] = {}; for (const k of ["cats", "subs", "newItems", "catOrder"]) o[k] = Array.isArray(o[k]) ? o[k].filter(d => k === "catOrder" ? typeof d === "string" : isObj(d)) : []; return o; };
function peekEdits(hid) {
  const sh = SHARED[hid]; if (!sh || !sh.data) return fullEdits(userEdits(hid));
  if (!MERGED.has(hid)) MERGED.set(hid, fullEdits(mergeEdits(fullEdits(sh.data), fullEdits(userEdits(hid)), fullEdits(STARTER.catalog[hid] || {}))));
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
  if (!e.catStd) Object.assign(e, stdEdits(e));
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
// the standard layout's categories (20.12) take the colors of their Camera List sections: Support teal, Display pink, Media green, Power orange
const DEFAULT_PAL = { camera: "red", lenses: "amber", support: "teal", display: "pink", camera_accessories: "blue", media: "green", power: "orange", filters: "violet", grip: "olive", sound: "sky", aks: "indigo" };
/* a category of the standard layout has one color in every house (Ofir 20.12): one the user made with its name (his Utopia Display)
   takes the standard one's, kept under the standard id. STD_OF: the user's category id -> the standard id, made in applyCatalog */
const STD_OF = new Map();
const colorKey = c => c.merged || STD_OF.get(c.id) || STD_BY_NAME[String(c.name || "").trim().toLowerCase()] || c.id;
const defaultPal = c => DEFAULT_PAL[colorKey(c)] || "slate";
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
  const v = (app.settings.catColors || {})[colorKey(c)];
  if (isHex(v)) return v;
  if (PALETTE.some(([k]) => k === v)) return `var(--pal-${v})`;
  return `var(--pal-${defaultPal(c)})`;
}
function setCatColor(c, v) {
  const m = app.settings.catColors || (app.settings.catColors = {});
  const k = colorKey(c); delete m[c.id];
  if (!v || v === defaultPal(c)) delete m[k]; else m[k] = v;
  touchSettings();
}
/* the color choices in a dialog: palette swatches, then one swatch that opens the system color picker */
function swatchField(c, idp) {
  const cur = (app.settings.catColors || {})[colorKey(c)] || defaultPal(c), hex = isHex(cur);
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
      uc.subcategories.push(...b.subcategories); uc.merged = b.id; STD_OF.set(uc.id, b.id);
      h.categories.splice(h.categories.indexOf(uc), 1); h.categories.splice(h.categories.indexOf(b), 1, uc);
    }
    // a subcategory of the catalog with the name of one the user made in the same category (his own SD in his Media): one, the user's
    const nk = n => String(n || "").toLowerCase().replace(/[^a-z0-9֐-׿]/g, "");
    for (const c of h.categories) for (const us of c.subcategories.filter(x => x.custom)) {
      const b = c.subcategories.find(x => !x.custom && nk(x.name) === nk(us.name));
      if (!b) continue;
      c.subcategories.splice(c.subcategories.indexOf(us), 1); c.subcategories.splice(c.subcategories.indexOf(b), 1, us);
      us.card = us.card || b.card; subs.set(b.key, us);
    }
    for (const c of h.categories) if (c.custom && !c.merged && STD_BY_NAME[String(c.name).trim().toLowerCase()]) STD_OF.set(c.id, STD_BY_NAME[String(c.name).trim().toLowerCase()]);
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
    // no order of the user's own: the standard one, a category of his own with a standard name (Fitussi's Power) in its place too
    if (!(ed.catOrder || []).length) { const rk = c => { const i = STD_CATS.indexOf(c.merged || c.id), j = STD_CATS.indexOf(STD_BY_NAME[String(c.name).trim().toLowerCase()]); return i >= 0 ? i : j >= 0 ? j : 1e6; };
      h.categories = h.categories.map((c, n) => [c, n]).sort((a, b) => rk(a[0]) - rk(b[0]) || a[1] - b[1]).map(a => a[0]); }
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
    // rental house categories the user threw in the trash (one that has items again shows again)
    const goneC = ed.hideCats || [];
    if (goneC.length) h.categories = h.categories.filter(c => !goneC.includes(c.id) || c.direct.items.length || c.subcategories.length);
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
    const pen = ed ? `<button class="iconbtn pen" type="button" data-act="rename-mfr" data-k="${esc(renameKey ? renameKey(b) : kB)}" data-b="${esc(b)}" aria-label="Rename manufacturer ${esc(b)}">${PEN_ICON}</button>` : "";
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
/* accessories open as one list divided by manufacturer: Camera Accessories and what the standard layout (20.12) took out of it */
const FLAT_CATS = ["camera_accessories", "support", "display", "media", "power", "aks"];
const flatDefault = (h, s) => { const c = !s.groupBy && catOfSub(h, s); return !!c && FLAT_CATS.includes(c.merged || c.id); };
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
/* the items taken out of a house's catalog, to bring back (Ofir 16.12; every user, ACC Boss 29.12). The maker sees all of them;
   a user only what they removed themselves: what the maker removed for everyone (the starting catalog, the published layer) isn't his to bring back */
const APP_HID = { "utopia:matthews-matthellini-clamp": 1 };   // hidden by the app itself (migrateDups1, 2.12), never by the user
const catMaker = () => !window.AC_STATS || !!app.isAdmin;
const hiddenItems = h => { const ids = Object.keys(catMaker() ? peekEdits(h.id).hidden || {} : userEdits(h.id).hidden || {});
  const sh = catMaker() ? {} : { ...APP_HID, ...((STARTER.catalog[h.id] || {}).hidden || {}), ...((SHARED[h.id] && SHARED[h.id].data && SHARED[h.id].data.hidden) || {}) };
  return ids.filter(id => !sh[id]).map(id => BITEM.get(id)).filter(Boolean); };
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
const secName = id => (app.settings.sections || {})[id] || (String(id).startsWith("c:") ? catSecName(id) : allSections().find(s => s.id === id)?.name || id);
/* a list made since 2.12.2026 (byCat) is laid out by its rental house's catalog categories, as in Add Gear: same names, same order,
   and a category added there (Power, Display...) shows on the list too. Each line sits in its item's category (it follows the
   item when it moves in the catalog), unless the user dragged it to another; lines typed in by name sit in Other. Older lists keep
   the fixed sections of the Word layout (Ofir, 2.12) */
/* the fixed list section a new category or subcategory's items go to on an older list: the one its name says (Power, Display,
   Lenses...), else the one its category's items mostly go to, else Camera Accessories. No picker: the name is the place (Ofir, 2.12) */
function secOfName(n) {   // the fixed section a name says (Power, Batteries, Monitors...), or ""
  const k = norm(n || "");
  if (!k) return "";
  const s = SECTIONS.concat(app.settings.customSections || []).find(x => { const a = norm(secName(x.id)), b = norm(x.name); return k === a || k === b || k === a + "s" || k + "s" === a || k === b + "s" || k + "s" === b; });
  if (s) return s.id;
  const syn = [[/monitor|display|viewfinder/, "display"], [/power|batter|charger/, "power"], [/tripod|head|support|legs/, "support"], [/lens/, "lens"], [/filter|nd\b|diffus/, "filters"], [/media|card|ssd|drive/, "media"], [/grip/, "grip"], [/camera$|cameras/, "camera"]].find(([re]) => re.test(k));
  return syn ? syn[1] : "";
}
function sectionByName(h, names, cid) {
  for (const n of names.filter(Boolean)) { const s = secOfName(n); if (s) return s; }
  return cid ? typicalSection(h, cid, "_", "accessories") : "accessories";
}
const byCat = p => { const m = p && (typeof mainOf === "function" ? mainOf(p) : p); return !!(m && m.byCat); };
const CAT_OTHER = "c:_other";
function catSecName(id) {
  if (id === CAT_OTHER) return "Other";
  const cid = id.slice(2), p = cur(), hs = p ? [houseById(p.houseId), ...HOUSES] : HOUSES;
  for (const h of hs) { const c = h && h.categories.find(x => x.id === cid); if (c) return c.name; }
  return cid;
}
/* the section a line shows in */
function lineSec(p, id, l) {
  if (!byCat(p)) return l.section;
  const e = ITEM.get(id);
  if (e && !l.secSet && e.h.id === p.houseId) return "c:" + e.c.id;
  const s0 = String(l.section || "");
  if (s0.startsWith("c:")) return s0;
  const c = secCatOf(p.houseId, s0) || secCatByName(p.houseId, s0);   // a line typed in (or a card reader) with an old section: the category most of that section's items are in
  return c ? "c:" + c : CAT_OTHER;
}
/* a house with no items of that section (Fitussi has no batteries): the category whose name says it, e.g. a Power category
   added by hand, for batteries copied from another house's list (Ofir 22.12) */
function secCatByName(hid, sec) {
  const h = sec && houseById(hid);
  const c = h && h.categories.find(x => secOfName(x.name) === sec);
  return c ? c.id : "";
}
let secCatMemo = { key: "", map: new Map() };
function secCatOf(hid, sec) {
  if (!sec) return "";
  const key = hid + ":" + ITEM.size + ":" + (app.settings.catalog ? JSON.stringify((app.settings.catalog[hid] || {}).items || {}).length : 0);
  if (secCatMemo.key !== key) {
    const n = new Map();
    for (const e of ITEM.values()) if (e.h.id === hid) { const k = e.it.section + "|" + e.c.id; n.set(k, (n.get(k) || 0) + 1); }
    const best = new Map();
    for (const [k, v] of n) { const [s, c] = k.split("|"); if (!best.has(s) || best.get(s)[1] < v) best.set(s, [c, v]); }
    secCatMemo = { key, map: new Map([...best].map(([s, [c]]) => [s, c])) };
  }
  return secCatMemo.map.get(sec) || "";
}
function catSections(p) {
  const h = houseById(p.houseId), used = new Set(Object.entries(p.items || {}).map(([id, l]) => lineSec(p, id, l)));
  const cs = (h ? h.categories : []).filter(c => catCount(c) || used.has("c:" + c.id) || customDef(h, c.id)), half = Math.ceil(cs.length / 2);
  // in the catalog's order: its first half in the page's left column, the rest in the right (dragging a section changes that)
  const out = cs.map((c, i) => ({ id: "c:" + c.id, name: c.name, column: i < half ? "L" : "R", cat: c.id }));
  out.push({ id: CAT_OTHER, name: "Other", column: "R", cat: "_other" });
  return secOrdered(out, app.settings.catSecOrder);
}
/* the gear list sections: the built-in ones from the Word layout plus the user's own, each in the left or right column */
function allSections(p) {
  if (p && byCat(p)) return catSections(p);
  const out = SECTIONS.map(s => ({ ...s }));
  for (const c of app.settings.customSections || []) {
    const sec = { id: c.id, name: c.name, column: c.column === "R" ? "R" : "L", custom: true };
    const j = c.after ? out.findIndex(s => s.id === c.after) : out.findIndex(s => s.column === sec.column);
    out.splice(j < 0 ? out.length : c.after ? j + 1 : j, 0, sec);
  }
  // the order the user dragged the sections into on the Camera List (and each one's column on the page): the left column, then the
  // right, each top to bottom. A section the order doesn't know yet keeps its place after the ones it knows, in its column
  return secOrdered(out, app.settings.secOrder);
}
function secOrdered(out, ord) {
  if (Array.isArray(ord) && ord.length) {
    const at = new Map(ord.map(([id, col], i) => [id, { i, col: col === "R" ? "R" : "L" }]));
    out.forEach((s, i) => { const o = at.get(s.id); if (o) s.column = o.col; s._r = o ? o.i : 1e4 + i; });
    out.sort((a, b) => (a.column === b.column ? 0 : a.column === "L" ? -1 : 1) || a._r - b._r);
    out.forEach(s => delete s._r);
  }
  return out;
}
/* a section dragged before or after another (taking that one's column): the whole order is kept */
function moveSection(id, ref, after, col, p) {
  const AS = allSections(p), me = AS.find(s => s.id === id); if (!me || id === ref) return false;
  const rest = AS.filter(s => s.id !== id), j = rest.findIndex(s => s.id === ref); if (j < 0) return false;
  me.column = col === "R" ? "R" : "L";
  rest.splice(after ? j + 1 : j, 0, me);
  const next = rest.map(s => [s.id, s.column]);
  if (JSON.stringify(next) === JSON.stringify(AS.map(s => [s.id, s.column]))) return false;
  if (p && byCat(p)) app.settings.catSecOrder = next; else app.settings.secOrder = next;
  touchSettings(); return true;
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

