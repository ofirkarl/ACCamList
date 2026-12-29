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
  showModal(`<div class="sheet nd-sheet" data-id="${esc(id)}"><div class="cs-head"><h3 class="plain">${esc(e.it.name)}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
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
  if (ok) { ok.textContent = n ? (had ? `Save · ${n} filter${n === 1 ? "" : "s"}` : `Add ${n} filter${n === 1 ? "" : "s"} to the list`) : "Choose filters"; ok.disabled = !n; }   // none picked: the red Remove is the one way off the list, not a second Remove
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
    : `<button class="add" type="button" data-act="ndpick" data-id="${esc(id)}" aria-label="Add: choose the filters in this set">+</button>`;
  if (!l) return `<button class="add" type="button" data-act="cinc" data-id="${esc(id)}" aria-label="Add">+</button>`;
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
/* where the drawer sits: right under the control, right edges in line; above it when there is no room below (the bottom bar).
   It is part of the scrolled page (absolute, in the page's own coordinates; Ofir 28.12, his recording: a fixed drawer moved by script
   trailed its row while scrolling), so the browser carries it with its row and nothing runs on scroll. Placed when it opens, after a
   redraw and on a resize; under the sticky toolbar and headings when it scrolls beneath them, over the rows below */
const TX_PAD = 10;  // room around the drawer for its shadow
function txPlace(opening) {
  const el = txEl(), a = txPop && txAnchor(); if (!el || !a) return false;
  const r = a.main.getBoundingClientRect(), vh = window.innerHeight, h = el.offsetHeight;
  const nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), floor = nav ? nav.getBoundingClientRect().top : vh;
  const bar = document.querySelector(".bar.pad"), br = bar ? bar.getBoundingClientRect() : null, roof = br && br.top <= 1 ? br.bottom : 0;
  if (opening && (r.top < roof - 4 || r.bottom > floor + 4)) return false;
  const up = opening ? r.bottom + 3 + h > floor - 4 && r.top - 3 - h > roof : el.classList.contains("up");
  el.classList.toggle("up", up);
  el.firstElementChild.style.minWidth = Math.ceil(r.width) + "px";
  // in the coordinates of its containing block, whatever it is: a first guess from the page's scroll, then corrected by what it measures
  const want = { right: r.right + TX_PAD, top: up ? r.top - 3 - el.offsetHeight : r.bottom + 3 };
  el.style.bottom = ""; el.style.left = "auto";
  el.style.right = (document.documentElement.clientWidth - want.right) + "px"; el.style.top = (want.top + window.scrollY) + "px";
  const q = el.getBoundingClientRect();
  if (Math.abs(q.right - want.right) > 0.25) el.style.right = (parseFloat(el.style.right) + q.right - want.right) + "px";
  if (Math.abs(q.top - want.top) > 0.25) el.style.top = (parseFloat(el.style.top) + want.top - q.top) + "px";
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
  el.innerHTML = txInner(l); (document.querySelector("body > .app") || document.body).appendChild(el);   // in the page layer (.app isolates it), so the sticky toolbar and headings pass over it
  const a = txAnchor(); if (a) a.btn.setAttribute("aria-expanded", "true");
  if (!txPlace(true)) { txClose(true); return; }
  void el.offsetHeight; el.classList.add("open");
}
let txRaf = 0;   // a resize (the phone turned, the text size changed) places it again; scrolling needs nothing
if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("resize", () => { if (!txPop || txRaf) return; txRaf = requestAnimationFrame(() => { txRaf = 0; if (txPop && !txPlace()) txClose(true); }); });
function rowHtml(p, it, q, extra) {
  const on = !!p.items[it.id], e = ITEM.get(it.id), link = linkHtml(it, e?.h), wl = on && p.items[it.id].tx !== undefined ? p.items[it.id] : null;
  /* a row keeps its proportion to its text (Ofir 24.12, via ACC Boss): the name; its favorite and product page side by side in a fixed
     column at the row's end, just before Add / the counter, at one x in every row (Ofir 24.12, his phone: not after the name's last word);
     the details (tags, close focus lens by lens, the note) under it all */
  const specs = specsHtml(it, extra, { q }), note = noteHtml(it.id);
  const name = `<span class="nm nm-btn" role="button" tabindex="0" data-act="note" data-id="${esc(it.id)}" title="${esc(it.name)} · tap to add a note">${nameHtml(rowName(it), q)}</span>`;
  return `<li class="item ${on ? "on" : ""}${link ? " has-link" : ""}${wl ? " has-tx" : ""}" data-row="${esc(it.id)}">
    <span class="info"><span class="nm-row">${name}</span>${ROW_TOOLS(starBtn(it.id, { name: it.name, section: it.section }), link)}${specs}${note}</span><span class="ctl">${ctlHtml(p, it.id)}</span></li>`;
}
const rowName = it => { const e = ITEM.get(it.id); return it.lens ? lensShortName(it, lensSpec(it, e?.s.id)) : it.name; };   // a lens by its short name, in both modes
/* the favorite and the product page after a name (the page's place kept when there is none, so every row's name wraps the same); in edit
   mode an unseen place of the same width, so a name wraps there as it does outside it and the row keeps its height */
const ROW_TOOLS = (star, link) => `<span class="tools">${star}${link || `<span class="ext-gap" aria-hidden="true"></span>`}</span>`;
const ROW_TOOLS_GAP = `<span class="tools tl-gap" aria-hidden="true"></span>`;

/* ----- Add Gear: the rental house catalog ----- */
function viewCatalog(p, h) {
  if (fin().on) return finderHtml(p, h);
  // no category row (Ofir, 18.12): the categories are the list itself; the row stays only while editing, where a dragged item is carried to another category over it
  app.cat = "all";   // the whole catalog, browsing and editing (Ofir 24.12: no category chips in edit mode either); app.cat is left to treeHtml's callers that draw one category
  /* the bar (Ofir 24.12, S2): [search][Lens][Open all][Edit], the same height and slots as the Camera List's (there the field takes
     Lens's slot); tapping the field stretches it over the buttons to Cancel (sbar in 10-events.js) */
  return `<div class="bar pad">
      <div class="search-row sbar${app.q.trim() ? " open" : ""}" style="--sbn: 3"><label class="search" for="q"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
      <input data-sug="search" id="q" type="search" placeholder="Search" aria-label="Search ${esc(h.name)}" autocomplete="off" value="${esc(app.q)}"></label>
      <button class="btn icon-btn spec-btn" type="button" data-act="fin-open" aria-label="Lens search: find a lens by focal length and stop" title="Lens search">${LENS_ICON}</button>
      <button class="btn icon-btn tree-all" type="button" data-act="tree-all" data-open="1" aria-label="Open all" title="Open all"${app.q.trim() ? " hidden" : ""}>${UNFOLD_ICON}</button><button class="btn icon-btn${app.editCat ? " primary" : ""}" type="button" data-act="cat-editmode" aria-pressed="${app.editCat}" aria-label="${app.editCat ? "Done editing the catalog" : "Edit the catalog"}" title="${app.editCat ? "Done editing" : "Edit the catalog"}">${app.editCat ? DONE_ICON : PEN_ICON}</button>${SB_CANCEL}</div>
    </div>

    <div class="pad" id="tree">${treeHtml(p, h)}</div>`;
}
/* the catalog's double arrows: open (or close) all subcategories of one category, or every category and subcategory at once.
   Each shows what a tap does now, from what is open on the screen (Ofir 24.12, as on the Camera List): anything open under it, and a
   tap closes it all; only when everything is closed does a tap open it all */
function allTogSync() {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  const set = (b, allOpen, what) => { if (!b) return; const v = allOpen ? "0" : "1"; if (b.dataset.open === v) return; b.dataset.open = v; b.innerHTML = allOpen ? FOLD_ICON : UNFOLD_ICON;
    const t = (allOpen ? "Close all" : "Open all"); b.title = t; b.setAttribute("aria-label", t + (what ? " of " + what : "")); };
  document.querySelectorAll("#tree .deep-all").forEach(b => { const d = b.closest("details"); set(b, !!d && anyOpen(d), b.getAttribute("aria-label").replace(/^(Open|Close) all of /, "")); });
  const tree = document.getElementById("tree"), top = document.querySelector(".tree-all");
  if (top && tree) {   // not needed: unseen but still in its place, so the search beside it never grows and nothing moves (audit 17.12)
    const off = tree.querySelectorAll("details[data-k]").length < 2 || !!app.q.trim();
    top.hidden = false; top.classList.toggle("gone", off); top.tabIndex = off ? -1 : 0; if (off) top.setAttribute("aria-hidden", "true"); else top.removeAttribute("aria-hidden");
    set(top, anyOpen(tree), ""); }
}
/* anything under a heading open and seen (a category, a subcategory, a folder, a manufacturer; one in a closed heading is not seen)? */
const seenIn = (root, el) => { for (let d = el.parentElement && el.parentElement.closest("details"); d && d !== root && root.contains(d); d = d.parentElement && d.parentElement.closest("details")) if (!d.open) return false; return true; };
const anyOpen = root => [...root.querySelectorAll("details[data-k]")].some(d => d.open && seenIn(root, d)) || [...root.querySelectorAll("li.mfr-head[data-k]:not(.closed)")].some(li => seenIn(root, li));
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
  else root.querySelectorAll("li.mfr-head:not(.closed)[data-k]").forEach(li => { if (seenIn(root, li)) { m[li.dataset.k] = true; mf = true; } });   // Close all closes the manufacturers seen too
  if (mf) { touchSettings(); rerenderKeepScroll(); }
  allTogSync();
}
let allTogT = 0;
const allTogSoon = () => { if (allTogT) return; allTogT = setTimeout(() => { allTogT = 0; allTogSync(); }, 0); };
const SB_CANCEL = `<button class="sb-cancel" type="button" data-act="sb-cancel">Cancel</button>`;   // the search bar's Cancel: shown while the field is stretched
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
/* the grip (Ofir 24.12, G1): iOS's reorder grip, three short lines in the quiet ink, in the middle of the row's height, shown in edit
   mode only. The button is the row's start padding (the touch strip, 44px with the page margin beside it: gripAt in 11-drag.js); the lines are its look */
const GRIP = `<span class="gr-tab" aria-hidden="true"><i></i><i></i><i></i></span>`;
/* the counter's place kept, unseen and without its actions, under Edit (Ofir 25.12): a TX/RX on two lines makes its row taller, and the
   row keeps that height when edit mode comes or goes */
const ctlGhost = (html, cls) => `<span class="${cls} ctl-ghost" aria-hidden="true" inert>${html.replace(/ (data-(act|txa|id|[a-z]+qty|f)|id)(="[^"]*")?/g, "")}</span>`;
/* an item in edit mode: the same name and details as outside it (Ofir 24.12: a row keeps one height in both modes), the grip, the end-cap */
function editRowHtml(it, kB, q, brand) {
  return `<li class="item edit${catSel.has(it.id) ? " picked" : ""}" data-drop="${esc(kB)}" data-row="${esc(it.id)}"${brand ? ` data-brand="${esc(brand)}"` : ""}><button class="handle" type="button" data-drag="cat" data-id="${esc(it.id)}" aria-label="Drag ${esc(it.name)} to another heading">${GRIP}</button>
    <span class="info"><span class="nm-row"><span class="nm">${nameHtml(rowName(it), q)}</span></span>${ROW_TOOLS_GAP}${specsHtml(it, "", { q })}${noteHtml(it.id)}</span>
    <span class="cap"><button class="btn icon-btn ed-pen" type="button" data-act="cat-edit" data-id="${esc(it.id)}" aria-label="Edit ${esc(it.name)}">${PEN_ICON}</button></span>${ctlGhost(ctlHtml(cur(), it.id), "ctl")}</li>`;   // the row's end-cap (Ofir 24.12, b in the category's colour): the product page over Edit, both bare, one column down the list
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
  const pen = (k, label) => ed ? `<button class="iconbtn pen" type="button" data-act="rename-head" data-k="${esc(k)}" aria-label="Rename ${esc(label)}">${PEN_ICON}</button>` : "";
  const dz = k => ed ? ` data-drop="${esc(k)}"` : "";
  /* edit mode's tools (Ofir 24.12): one line at the top of the list, not in the bar, so the bar keeps one height in both modes and both
     screens; only "+ Category" (a small labelled button: a bare "+" didn't say what it adds). No category chips: editing shows the whole
     catalog, as browsing does */
  const edTools = ed && !searching ? `<div class="ed-tools"><button class="btn sm ed-new" type="button" data-act="new-cat" aria-label="New category">${PLUS_ICON}<span>Category</span></button></div>` : "";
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
        // every folder, the house's own too, gets its own "+ New item", which lands in it (Ofir 23.12)
        const addHere = ed && !searching ? addPlus("li", "add-li", kB, kB, label) : "";   // folders inside folders, as deep as wanted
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
      const addItem = ed && !searching ? addPlus("div", "add-row inset", kS, kS, s.name) : "";
      // open or close everything inside at once, when there are a few headings to go through
      const nHeads = (brands.match(/<details class="brand|class="mfr-head/g) || []).length;
      const anyClosed = !(/<details class="brand[^>]*\bopen>/.test(brands) || /class="mfr-head(?! closed)/.test(brands));   // nothing open in it: a tap opens it all; anything open: a tap closes it all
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
    const addSub = ed ? addPlus("div", "add-row", c.direct.key, c.id, c.name) : "";
    out.push(`<details class="cat" data-k="${esc(c.id)}"${dz(c.direct.key)} style="--tape: ${catTape(c)}" ${open ? "open" : ""}><summary${dz(c.direct.key)}><span class="cat-title">${ed ? `<button class="handle" type="button" data-drag="ccat" data-id="${esc(c.id)}" data-label="${esc(c.name)}" aria-label="Move ${esc(c.name)}: drag, or use the arrow keys">${GRIP}</button>` : ""}${tapeIcon(c.merged || STD_BY_NAME[String(c.name || "").trim().toLowerCase()] || c.id, c.name)}<span class="cat-nm" lang="en"><span class="cat-nm-t">${esc(c.name)}</span><span class="nm-tools">${pen(c.id, c.name)}${!searching && subs.length >= 2 ? `<button class="iconbtn all-tog cat-all deep-all" type="button" data-act="deep-all" data-open="1" aria-label="Open all of ${esc(c.name)}" title="Open all">${UNFOLD_ICON}</button>` : ""}</span></span></span><span class="sumr">${selBadge(nSel, c.id)}<span class="cnt">${cn}</span>${CHEV}</span></summary><div class="cat-body">${direct}${subs.map((x, i) => x + dUl(dlb.get(subKeys[i]))).join("")}${addSub}</div></details>`);
  }
  const lq = searching ? parseLensQuery(app.q) : null;
  const banner = lq ? `<button class="f-banner" type="button" data-act="fin-open" data-mm="${esc(lq.f)}" data-t="${esc(lq.t)}">${RULER_ICON}<span><b>${esc(lq.f)}mm${lq.t ? " · T" + esc(lq.t) : ""}</b>See the exact lens and the closest ones on a ruler</span><span aria-hidden="true">→</span></button>` : "";
  const nHits = searching ? (out.join("").match(/<li class="item[ "]/g) || []).length : 0;
  const qsum = searching && out.length ? `<p class="q-sum"><b>${nHits}</b> result${nHits === 1 ? "" : "s"}</p>` : "";
  return edTools + banner + qsum + (out.length ? out.join("") : (app.q ? `<p class="empty">Nothing in ${esc(h.name)} matches "${esc(app.q)}". Try part of the model name, the brand, or a focal length like 35mm.</p>` : `<p class="empty">Nothing in this category yet.</p>`));
}
/* the end of an open category, subcategory or folder in edit mode (Ofir 24.12, option B): one "+" in the icon role's look, the
   folder's name beside it (info only), and a small menu under the "+" with New item and New folder in that folder. The menu is
   drawn hidden in the row and floats when open (fixed, under the "+"; above it near the bottom bar), so nothing around it moves;
   a tap elsewhere, Escape or Back closes it, the arrow keys move in it, and the focus goes back to the "+" */
const ADD_SVG = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLUS_ICON = ADD_SVG(`<path d="M12 5v14M5 12h14"/>`);
const DOC_PLUS_ICON = ADD_SVG(`<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11.5v6M9 14.5h6"/>`);
const FOLDER_PLUS_ICON = ADD_SVG(`<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v6M9 14h6"/>`);
const addPlus = (tag, cls, kItem, kFolder, label) => { const l = esc(label);
  return `<${tag} class="${cls} add-plus"><button class="btn icon-btn add-pl" type="button" data-act="add-menu" aria-haspopup="menu" aria-expanded="false" aria-label="Add to ${l}">${PLUS_ICON}</button><span class="add-in" aria-hidden="true">in <b>${l}</b></span>` +
    `<div class="add-menu" role="menu" aria-label="Add to ${l}" hidden><button type="button" role="menuitem" data-act="new-item" data-k="${esc(kItem)}">${DOC_PLUS_ICON}<span>New item in <b>${l}</b></span></button><button type="button" role="menuitem" data-act="new-folder" data-k="${esc(kFolder)}">${FOLDER_PLUS_ICON}<span>New folder in <b>${l}</b></span></button></div></${tag}>`; };
let addMenuBtn = null, addMenuHome = null;   // the "+" whose menu is open; while it floats in another layer, where its menu lives
const addMenuEl = () => addMenuHome ? addMenuHome.m : addMenuBtn && addMenuBtn.parentNode ? addMenuBtn.parentNode.querySelector(".add-menu") : null;
/* pinned to its button (Design 28.12): in the layer that carries the button (the sticky toolbar, or the page above the category blocks
   that would clip it), so it scrolls with it; placed when it opens and on a resize, nothing on scroll */
function addMenuPlace(opening) {
  const b = addMenuBtn, m = addMenuEl(); if (!m || !b.isConnected) return false;
  const r = b.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, h = m.offsetHeight, w = m.offsetWidth;
  const nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), floor = nav ? nav.getBoundingClientRect().top : vh;
  const bar = document.querySelector(".bar.pad"), br = bar ? bar.getBoundingClientRect() : null, roof = br && br.top <= 1 ? br.bottom : 0;
  if (opening && (r.bottom < roof + 4 || r.top > floor - 4)) return false;   // the "+" is out of sight: no menu
  const up = opening ? r.bottom + 6 + h > floor - 4 && r.top - 6 - h > roof : m.classList.contains("up");
  m.classList.toggle("up", up);
  pinAt(m, { left: Math.max(12, Math.min(r.left, vw - 12 - w)), top: up ? r.top - 6 - h : r.bottom + 6 });
  return true;
}
function addMenuClose(back) {
  const b = addMenuBtn; if (!b) return;
  const m = addMenuEl(); addMenuBtn = null; if (m) m.hidden = true;
  if (addMenuHome) { const h = addMenuHome; addMenuHome = null; if (h.at.isConnected) h.at.insertBefore(m, h.next && h.next.parentNode === h.at ? h.next : null); else m.remove(); }   // home again (or, its row drawn anew, gone)
  b.setAttribute("aria-expanded", "false");
  if (back && b.isConnected) b.focus({ preventScroll: true });
}
function addMenuOpen(b) {
  addMenuClose(); addMenuBtn = b;
  const m = addMenuEl(); if (!m) { addMenuBtn = null; return; }
  const host = pinHost(b, true); if (m.parentNode !== host) { addMenuHome = { m, at: m.parentNode, next: m.nextSibling }; host.appendChild(m); }
  m.hidden = false; b.setAttribute("aria-expanded", "true");
  if (!addMenuPlace(true)) { addMenuClose(); return; }
  const f = m.querySelector('[role="menuitem"]'); if (f) f.focus({ preventScroll: true });
  requestAnimationFrame(() => { if (addMenuBtn === b && !addMenuPlace()) addMenuClose(); });   // once more on the next frame, its words laid out in their font (its side kept)
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("keydown", e => {
    if (!addMenuBtn) return;
    if (!addMenuBtn.isConnected) { addMenuClose(); return; }   // the page was drawn again: its menus are closed
    const m = addMenuEl(), its = m ? [...m.querySelectorAll('[role="menuitem"]')] : [], i = its.indexOf(document.activeElement);
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); addMenuClose(true); return; }
    if (e.key === "Tab") { addMenuClose(); return; }
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: its.length - 1 }[e.key];
    if (to === undefined || !its.length) return;
    e.preventDefault(); its[(to + its.length) % its.length].focus({ preventScroll: true });
  }, true);
  window.addEventListener("resize", () => { if (addMenuBtn && !addMenuPlace()) addMenuClose(); });   // the phone turned, the text size changed; scrolling needs nothing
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
const MOUNTS = [["PL", "PL"], ["LPL", "LPL"], ["EF", "Canon EF"], ["E", "Sony E"], ["RF", "Canon RF"], ["L", "L-Mount"], ["M", "Leica M"], ["Z", "Nikon Z"], ["F", "Nikon F"], ["X", "Fujifilm X"], ["MFT", "Micro Four Thirds"], ["G", "Fujifilm G"], ["DL", "DJI DL"], ["B4", "B4 (2/3\")"], ["Other", "Other"]];
const CINE_SUBS = ["cine_sets", "cine_primes", "cine_zooms", "anamorphic", "specialty", "pl"];
/* which mounts a lens comes in: from its name ("PL/EF/E Mount", "LPL-Mount", "For Sony E"), else from where the rental house lists it */
function lensMounts(it, sub, sp) {
  if (it.lens && Array.isArray(it.lens.mounts) && it.lens.mounts.length) return [...it.lens.mounts];   // set in its technical details
  const n = it.name || "", m = new Set();
  if (/\bLPL\b/.test(n)) m.add("LPL");
  if (/\bPL\b/.test(n)) m.add("PL");
  if (/\bEF\b|\bEF(?=\d)|\bEF-S\b|\bZE\b/.test(n)) m.add("EF");   // ZEISS ZE is its EF line
  if (/\bRF(-S)?\b/.test(n)) m.add("RF");
  if (/\bNikon Z\b/i.test(n)) m.add("Z");
  if (/\bNikon F\b|\(Nikon Mount\)|\bFor Nikon\b|\bNikkor\b/i.test(n) && !/\bNikon Z\b|\bNikkor Z\b/i.test(n) && !m.has("EF")) m.add("F");   // (a Nikkor converted to EF is EF) Nikkor, Tokina AT-X / ATX-i for Nikon: the F mount
  if (/\b(Fujifilm|Fujinon) XF\b|\bXF ?\d/i.test(n)) m.add("X");
  if (/(^|[\s/\\(])E(?=[\s\-/\\)]|$)|\bFE\b/.test(n)) m.add("E");
  if (/\bL[- ]Mount\b|\bLumix S\b|\(Panasonic L\)|\bLumix 70-200\b/i.test(n)) m.add("L");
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
    else if (s === "rf_mount") m.add("RF");
    else if (s === "nikon_f") m.add("F");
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
  ["zeiss-lwz3", /\blwz\.?3\b|^zeiss 21-100mm t2\.9/i, {"21-100": "2'8\""}],
  ["zeiss-cz2", /\bcz\.?2\b|compact zoom/i, {"15-30": "1'10\"", "28-80": "2'8\"", "70-200": "5'"}],
  ["zeiss-super-speed-tls", /^zeiss high speed.*\btls\b/i, {"18": "10\"", "25": "10\"", "28": "11\"", "35": "1'2\"", "40": "10\"", "50": "2'4\"", "85": "3'", "100": "2'"}],
  ["zeiss-super-speed", /^zeiss high speed/i, {"18": "10\"", "25": "10\"", "35": "1'2\"", "50": "2'4\"", "85": "3'"}],
  ["cooke-anamorphic-i", /^cooke (s6i )?anamorphic/i, {"25": "2'9\"", "32": "2'9\"", "40": "2'9\"", "50": "2'9\"", "65": "1'6\"", "75": "3'3\"", "100": "3'8\"", "135": "4'8\"", "180": "6'6\"", "300": "10'"}],
  ["cooke-sp3", /^cooke sp3/i, {"25": "10\"", "32": "1'1\"", "50": "1'8\"", "75": "3'", "100": "3'", "18": "10\""}],
  ["cooke-panchro-ff", /^cooke panchro ?\/ ?i\b|panchro\/i classic/i, {"18": "11\"", "21": "11\"", "25": "1'1\"", "27": "1'1\"", "32": "1'1\"", "40": "1'1\"", "50": "1'4\"", "65": "1'1\"", "75": "2'6\"", "100": "2'", "135": "2'9\"", "152": "3'6\""}],
  ["cooke-s4i", /^cooke s4/i, {"12": "9\"", "14": "9\"", "16": "9\"", "18": "9\"", "21": "9\"", "25": "9\"", "27": "10\"", "32": "1'", "35": "1'2\"", "40": "1'4\"", "50": "1'8\"", "65": "2'3\"", "75": "2'6\"", "100": "3'", "135": "2'9\"", "150": "3'6\"", "180": "4'3\"", "300": "7'"}],
  ["leitz-summilux-c", /summilux[- ]c\b/i, {"16": "1'4\"", "18": "1'6\"", "21": "1'3\"", "25": "1'3\"", "29": "1'6\"", "35": "1'6\"", "40": "1'6\"", "50": "2'", "65": "1'6\"", "75": "2'6\"", "100": "3'3\"", "135": "4'1\""}],
  ["leitz-summicron-c", /summicron[- ]c\b/i, {"15": "1'", "18": "1'", "21": "1'", "25": "1'", "29": "1'", "35": "1'2\"", "40": "1'6\"", "50": "2'", "75": "2'7\"", "100": "3'3\"", "135": "4'6\""}],
  ["leica-m08", /\bm 0\.8\b/i, {"21": "2'3\"", "24": "2'3\"", "28": "2'3\"", "35": "2'3\"", "50": "2'3\"", "50 f/0.95": "3'3\"", "75": "2'3\"", "90": "3'3\""}],
  ["angenieux-optimo", /^angenieux optimo/i, {"15-40": "2'", "28-76": "2'", "45-120": "3'1\"", "24-290": "4'", "28-340": "4'1\"", "19.5-94": "2'1\"", "56-152": "2'1\"", "30-72": "2'2\"", "16-42": "2'", "30-80": "2'", "17-80": "2'"}],
  ["angenieux-ez", /^angenieux\b/i, {"30-90": "2'", "45-135": "2'", "15-40": "2'", "22-60": "2'", "45-165": "4'", "68-250": "4'"}],
  ["arri-alura", /\balura\b/i, {"15.5-45": "2'", "30-80": "2'", "18-80": "2'4\"", "45-250": "3'11\""}],
  ["fujinon-mk", /^fujinon mk\d/i, {"18-55": "2'9\"", "50-135": "3'11\""}, {"18-55": "1'3\"", "50-135": "2'9\""}],
  ["fujinon-xk", /^fujinon (xk|cabrio premier)/i, {"20-120": "3'7\""}, {"20-120": "1'4\""}],
  ["fujinon-zk", /^fujinon (zk|cine zoom cabrio|cabrio\b(?! premier))/i, {"14-35": "2'", "19-90": "2'9\"", "85-300": "3'11\"", "25-300": "3'11\""}, {"14-35": "1'1\"", "19-90": "1'3\"", "85-300": "3'2\"", "25-300": "1'11\""}],
  ["canon-cine-servo", /^canon cine zoom 17-120/i, {"17-120": "2'9\""}],
  ["sigma-cine-ff-hs", /^sigma (t1\.5 )?(cine )?ff high[- ]speed/i, {"14": "11\"", "20": "11\"", "24": "10\"", "28": "1'", "35": "1'", "40": "1'4\"", "50": "1'4\"", "85": "2'10\"", "105": "3'4\"", "135": "2'11\"", "65": "2'2\""}],
  ["tokina-cinema-macro", /^tokina cinema at-x 100/i, {"100": "1'"}],
  ["tokina-cinema-zoom", /^tokina (cinema 11-|vista 16-28)/i, {"11-20": "1'", "16-28": "11\"", "11-16": "1'2\""}],
  ["tokina-vista", /^tokina .*vista/i, {"18": "1'6\"", "21": "1'2\"", "25": "1'2\"", "29": "1'2\"", "35": "1'4\"", "40": "1'6\"", "50": "1'7\"", "65": "2'3\"", "85": "3'1½\"", "105": "3'9\"", "135": "4'7\""}],
  ["nisi-athena", /^nisi athena/i, {"14": "10\"", "25": "1'", "35": "1'", "50": "1'8\"", "85": "2'8\"", "135": "3'3\"", "18": "10\"", "40": "1'4\""}],
  ["dzofilm-vespid", /vespid/i, {"16": "10\"", "25": "1'", "35": "1'", "40": "1'", "50": "1'3\"", "75": "2'", "90": "10\"", "100": "2'4\"", "125": "2'7\"", "21": "11\""}],
  ["dzofilm-catta-ace", /catta ace/i, {"18-35": "1'8\"", "35-80": "2'5\"", "70-135": "2'6\""}],
  ["dzofilm-x-tract", /x-tract|^dzofilm 18-28mm t8/i, {"18-28": "1'7\""}],
  ["laowa-ranger", /^laowa (venus optics )?ranger/i, {"16-30": "1'1\"", "28-75": "1'7\"", "75-180": "2'11\""}],
  ["atlas-orion", /^atlas orion/i, {"18": "1'6\"", "21": "1'6\"", "25": "1'6\"", "28": "1'6\"", "32": "1'9\"", "40": "2'", "50": "2'6\"", "65": "2'9\"", "80": "3'", "100": "3'6\"", "135": "3'6\"", "200": "3'6\""}],
  ["laowa-nanomorph-prime", /^laowa nanomorph (s35 anamorphic (prime|lens set)|(blue|silver) \d)/i, {"27": "1'5\"", "35": "2'", "50": "2'4\"", "65": "2'4\"", "80": "2'4\""}],
  ["viltrox-epic", /^viltrox epic/i, {"25": "1'8\"", "35": "2'7\"", "50": "2'7\"", "65": "1'4\"", "75": "3'3\"", "100": "2'9\"", "135": "3'4\""}],
  ["sony-70-200-gm1", /^sony (e 70-200mm f\/2\.8 gm oss$|fe 2\.8\/70-200 gm oss|(fe )?70-200mm f\/2\.8 gm( oss)?( lens)?$)/i, {"70-200": "3'2\""}],
  ["sony-16-35-gm1", /^sony (fe )?16-35mm f\/2\.8 gm\b(?!.*\bii\b)/i, {"16-35": "11\""}],
  ["sony-e", /^sony (?!.*cinealta)/i, {"14": "10\"", "20": "7\"", "24": "9\"", "28": "10\"", "35 f/1.4": "10\"", "35 f/1.8": "9\"", "50 f/1.2": "1'4\"", "50 f/1.8": "1'6\"", "85 f/1.4": "2'9\"", "85 f/1.8": "2'7\"", "90": "11\"", "100": "2'9\"", "135": "2'4\"", "24-70": "1'3\"", "24-70 II": "8\"–1'", "24-105": "1'3\"", "28-70 f/2": "1'3\"", "28-70": "1'–1'6\"", "28-135": "1'4\"–3'1\"", "50-150": "1'4\"–2'5\"", "70-200 II": "1'4\"–2'8\"", "100-400": "3'3\"", "200-600": "7'10\"", "18-105": "1'6\"–3'1\"", "18-110": "1'4\"–3'1\"", "12-24 f/4": "11\"", "16 f/1.8": "6\"", "50 f/1.4": "1'4\"", "55": "1'8\"", "70-200 f/4": "3'3\"–4'11\"", "16-35 f/4": "11\"", "16-35 II": "9\"", "12-24 f/2.8": "11\"", "16-70": "1'2\""}, {"100": "1'10\""}],
  ["canon-rf-70-200-i", /^canon rf 70-200mm f\/2\.8 l is usm( lens)?$/i, {"70-200": "2'4\""}],
  ["canon-rf", /^canon rf(-s)? /i, {"100-500": "2'11\"–3'11\"", "100": "10\"", "15-35": "11\"", "16": "5\"", "24-105": "1'6\"", "24-70": "8\"–1'3\"", "28-70 f/2": "1'3\"", "28-70 f/2.8": "11\"", "35": "11\"", "50 f/1.2": "1'4\"", "50 f/1.8": "1'", "85 f/1.2": "2'9\"", "85 f/2": "1'2\"", "14-30": "6\"", "18-150": "7\"–1'6\"", "200-800": "2'7\"–10'10\""}],
  ["canon-ef-70-200-iii", /^canon ef 70-200mm f\/2\.8l is iii/i, {"70-200": "3'11\""}],
  ["canon-ef-70-200-nonis", /^canon ef 70-200mm f\/2\.8l usm/i, {"70-200": "4'11\""}],
  ["canon-ef", /^canon (ef|zoom)\b|^canon 100mm f\/2\.8l macro|^canon (10-22|16-35|17-55|24-70|24-105|70-200)mm f\//i, {"16-35 II": "11\"", "24-70 II": "1'3\"", "24-105 II": "1'6\"", "100 macro": "1'", "45": "1'4\"", "16-35": "11\"", "24-105": "1'6\"", "70-200 II": "3'11\"", "90": "1'8\"", "17-55": "1'2\"", "8-15": "6\"", "24 f/1.4": "10\"", "24-70": "1'3\"", "10-22": "9\""}],
  ["sigma-art", /^sigma (ef \d+mm f\/1\.[48] dg hsm art|dg hsm (\| )?art \d+mm f\/?1\.[48]|hsm art ef \d+mm f\/1\.4|art (lens )?set of \d|dg hsm 50mm f\/1\.4 e mount)/i, {"14": "11\"", "20": "11\"", "24": "10\"", "35": "1'", "50": "1'4\"", "85": "2'9½\"", "105": "3'3\"", "135": "2'10\"", "28": "11\""}],
  ["samyang", /^samyang (e-mount|ef)(?!.*\baf\b)|^samyang \d+mm [ft]\/?\d(\.\d)? (ef\b|vdslr|ed as umc tilt|rf-s)/i, {"8": "1'", "12": "8\"", "14": "11\"", "16": "8\"", "24": "10\"", "24 f/3.5": "8\"", "35": "1'", "50": "1'6\"", "85": "3'7\""}],
  ["zeiss-batis", /^zeiss batis/i, {"18": "10\"", "25": "8\"", "40": "9\"", "85": "2'7\"", "135": "2'10\""}],
  ["zeiss-loxia", /^zeiss loxia/i, {"21": "10\"", "25": "10\"", "35": "1'", "50": "1'6\"", "85": "2'7\""}],
  ["zeiss-milvus", /milvus/i, {"50 f/1.4": "1'6\"", "50 f/2": "9\"", "85": "2'7\"", "15": "10\"", "21": "9\"", "25": "10\"", "35": "1'", "100": "1'5\"", "135": "2'7\""}],
  ["zeiss-otus", /\botus\b/i, {"55": "1'8\""}],
  ["zeiss-ze", /^zeiss ef (distagon|planar|telephoto planar|makro-planar)|^(carl )?zeiss (distagon|planar|makro-planar) t\b|^carl zeiss ze classic lens set/i, {"25": "10\"", "50": "1'6\"", "85": "3'3\"", "100": "1'5\"", "15": "10\"", "18": "1'", "21": "9\"", "35": "1'", "135": "2'7\""}],
  ["laowa-vv", /^laowa .*\bvv cine/i, {"9": "5\"", "10": "5\"", "12": "6\""}],
  ["laowa-zero-d-12", /^laowa (prime zero-d cine 12|12mm t2\.9 zero-d cine)|^venus optics laowa 12mm f\/2\.8 zero-d/i, {"12": "7\""}],
  ["pana-leica-12-60", /^leica panasonic dg vario-elmarit 12-60/i, {"12-60": "8\"–9\""}],
  ["pana-g-12-60", /^panasonic zoom 12-60/i, {"12-60": "8\"–10\""}],
  ["panasonic", /^(panasonic|lumix|atlas leica|leica dg vario-elmarit)\b/i, {"20-60": "6\"–1'4\"", "24-70": "1'3\"", "12-35 II": "10\"", "14-42": "8\"–1'", "8-18": "9\"", "15": "8\"", "25 II": "1'", "10-25": "11\"", "35-100": "2'9\"", "24": "9\"", "35": "9\"", "100": "8\"", "18": "7\"", "24-105": "1'", "50 f/1.8": "1'6\"", "70-300": "1'9\"–2'5\"", "85 f/1.8": "2'7\"", "16-35": "10\"", "70-200 f/2.8": "3'1\"", "70-200 f/4": "3'", "9": "4\""}],
  ["fuji-gf", /^(fujinon gf|fujifilm (fujinon )?gf)/i, {"55": "1'8\"", "45-100": "2'2\"–2'8\"", "23": "1'3\""}],
  ["fuji-xf", /^(fujifilm|fujinon) xf\b/i, {"14": "1'", "23": "7\"", "30": "4\"", "35": "2'7\"", "90": "2'", "18-120": "2'"}, {"14": "7\"", "35": "11\""}],
  ["dji-dl", /^dji (dl\b|\d+(-\d+)?mm f)/i, {"18": "1'", "24": "2'2\"", "35": "2'9\"", "50": "3'1\"", "75": "2'11\"", "17-28": "7\"–10\""}],
  ["tribe7-blackwing7", /^tribe7 blackwing/i, {"20.7": "9\"", "27": "1'1\"", "37": "1'6\"", "47": "1'5½\"", "57": "1'7\"", "77": "2'2\"", "107": "2'3\"", "137": "2'8\""}],
  ["nisi-aureus", /^nisi aureus/i, {"18": "10\"", "24": "1'1\"", "35": "1'2\"", "50": "1'10\"", "85": "2'11\""}],
  ["dzofilm-linglung", /^dzofilm (10-24|20-70)mm t2\.9 mft/i, {"10-24": "2'", "20-70": "2'7\""}],
  ["thypoch-simera", /^(dzofilm )?thypoch simera/i, {"21": "9\"", "28": "1'4\"", "35": "1'6\"", "50": "1'6\"", "75": "1'10\"", "16": "6\"", "100": "2'10\""}],
  ["dzofilm-gnosis-24", /^dzofilm 24mm t2\.8 gnosis/i, {"24": "6\""}],
  ["dulens-apo-mini", /^dulens apo mini prime/i, {"21": "1'", "31": "1'3\"", "43": "1'10\"", "58": "2'3\"", "85": "2'9\""}],
  ["tokina-11-16-dx", /^tokina (ef 11-16|atx-i 11-16|at-x 116 pro dx|af 11-16|11-16mm f\/2\.8)/i, {"11-16": "1'"}],
  ["samyang-af-35", /^samyang e-mount 35mm f\/2\.8 af/i, {"35": "1'2\""}],
  ["viltrox-af-13", /^viltrox af 13mm/i, {"13": "9\""}],
  ["dzofilm-catta", /^dzofilm catta (35-80|70-135|18-35|zoom ff)/i, {"35-80": "2'5\"", "70-135": "2'6\"", "18-35": "1'8\""}],
  ["schneider-xenon-ff", /^schneider xenon ff/i, {"18": "1'4\"", "25": "1'", "35": "1'2\"", "50": "1'8\"", "75": "2'6\"", "100": "3'3\""}],
  ["samyang-v-af", /^samyang (cine )?v-af/i, {"20": "8\"", "24": "7½\"", "35": "11½\"", "45": "1'3\"", "75": "2'3\"", "100": "2'4\""}],
  ["zeiss-standard-speed", /^zeiss\b.*\bstandard (speed|prime)|^zeiss standard lens set/i, {"16": "10\"", "24": "1'2\"", "28": "11\"", "32": "2'", "40": "1'4\"", "50": "1'6\"", "85": "3'", "100": "3'4\"", "135": "5'", "180": "5'"}],
  ["blazar-remus", /^blaz[ae]r (lens )?remus/i, {"45": "2'3\"", "65": "2'3\"", "100": "2'4\"", "33": "1'7\"", "50": "2'5\""}],
  ["blazar-great-joy", /^blazar great joy/i, {"35": "2'3\"", "50": "2'4\"", "85": "2'4\""}],
  ["dzofilm-arles", /^dzofilm arles(?! lust)/i, {"14": "11\"", "18": "11½\"", "21": "1'1\"", "25": "1'2\"", "35": "1'2\"", "40": "1'4\"", "50": "1'7\"", "75": "2'6\"", "100": "2'11\"", "135": "3'3\"", "180": "3'6\"", "25-75": "1'8\"", "65-180": "2'11\""}],
  ["dzofilm-gnosis", /^(dzo|dzofilm) gnosis/i, {"24": "6\"", "32": "6½\"", "65": "9½\"", "90": "10\""}],
  ["dzofilm-pictor", /^(dzo|dzofilm) pictor/i, {"12-25": "1'4\"", "14-30": "2'", "20-55": "2'", "50-125": "2'8\""}],
  ["xeen-cf", /xeen cf/i, {"16": "1'", "24": "10\"", "35": "1'1\"", "50": "1'6\"", "85": "3'9\""}],
  ["veydra", /^veydra/i, {"16": "8\"", "50": "1'3\""}],
  ["sigma-hsm-zoom", /^sigma (dc hsm art 18-35|dg os hsm 24-70mm f2\.8 art)/i, {"18-35": "11\"", "24-70": "1'3\""}],
  ["sigma-dg-dn", /^sigma\b.*\bdg dn\b/i, {"17": "5\"", "20 f/2": "9\"", "20 f/1.4": "9\"", "24 f/2": "10\"", "24 f/1.4": "10\"", "35 f/2": "11\"", "35 f/1.4": "1'", "45": "9\"", "50 f/2": "1'6\"", "50 f/1.2": "1'4\"", "65": "1'10\"", "90": "1'8\"", "85": "2'9\"", "14-24": "11\"", "24-70": "7\"–1'3\"", "24-70 II": "7\"–1'1\"", "28-70": "7½\"–1'3\"", "28-105": "1'4\""}],
  ["tamron-e", /^tamron\b/i, {"17-28": "7½\"–10\"", "35-150": "1'1\"–2'9\""}],
  ["samyang-af-zoom", /^(samyang af 35-150|schneider-kreuznach lk samyang af 14-24)/i, {"35-150": "1'1\"–2'9\"", "14-24": "7\""}],
  ["laowa-misc", /^(venus optics )?laowa (?!.*(probe|pro2be))/i, {"100": "10\"", "15 f/4": "5\"", "33": "1'2\"", "60": "7\"", "7.5": "10\"", "15 T2.1": "6\"", "8-15": "6\"", "28-55": "1'5\"", "50-100": "2'7\""}],
  ["canon-s16-zoom", /^canon (super ?16 zoom|[\d.]+-\d+mm t[\d.]+ (s16|super ?16) zoom)/i, {"7-63": "2'", "8-64": "1'10\"", "10.6-180": "3'4\"", "11.5-138": "3'6\""}],
  ["slr-magic", /^slr magic/i, {"21 f/1.5": "1'8\""}],
  ["kowa-anamorphic", /^kowa\b/i, {"40": "3'", "50": "3'", "75": "3'", "100": "5'"}],
  ["canon-fd", /^canon fd (?!lens set of \d+ rehoused|prime \d+ lens set)/i, {"100": "3'3\"", "135": "4'11\"", "24": "1'", "35": "1'", "85": "2'11\"", "17": "10\""}],
  ["blazar-cato", /^blazar cato/i, {"40": "1'10\"", "55": "2'7\"", "85": "2'6\"", "125": "2'7\""}],
  ["sirui-133-aps-c", /^sirui (anamorphic prime lenses 1\.33x|(24|35|50|75)mm f\/?(1\.8|2\.8) (anamorphic )?(lens )?1\.33x)/i, {"24": "2'", "35": "2'9\"", "50": "2'9\"", "75": "3'11\""}],
  ["sirui-venus", /^sirui (venus )?(35|50|75|100)mm t2\.9 1\.6x/i, {"35": "2'11\"", "50": "2'6\"", "75": "2'9\"", "100": "2'11\""}],
  ["sirui-40-af", /^sirui 40mm t1\.8 1\.33x/i, {"40": "2'"}],
  ["sony-cinealta-4k", /^sony cinealta/i, {"20": "10\"", "25": "10\"", "35": "1'2\"", "50": "1'8\"", "85": "2'9\"", "135": "2'9\""}],
  ["zeiss-slr", /^(carl )?zeiss (ze (\d+ ?mm|macro)|\d+mm (f\/|macro)|distagon t\* 135mm|slr prime)/i, {"15": "10\"", "21": "9\"", "25": "10\"", "35": "1'", "50 f/1.4": "1'6\"", "50 f/2": "9\"", "50 macro": "9\"", "100": "1'5\"", "135": "2'7\""}],
  ["canon-ts-e", /^canon ts-e/i, {"45": "1'4\"", "90": "1'8\"", "90 macro": "1'3\""}],
  ["cooke-mini-s4i", /^cooke mini ?s4/i, {"18": "10\"", "21": "10\"", "25": "10\"", "32": "1'", "40": "1'4\"", "50": "1'8\"", "65": "2'3\"", "75": "2'6\"", "100": "3'", "135": "3'3\""}],
  ["leica-r", /^leica r (p\+s technik|elmarit ef|summicron ef|cinemod)/i, {"24": "1'", "28": "1'", "35 f/1.4": "1'8\"", "35 f/2": "1'", "50": "1'8\"", "80": "2'7\"", "90": "2'4\"", "135": "4'11\""}],
  ["zeiss-super-speed-mk2", /^zeiss super speed (mark|mk) ?ii\b/i, {"35": "1'2\""}],
  ["tokina-atx-pro-dx", /^tokina (50-135|16-50)mm f\/2\.8/i, {"50-135": "3'3\"", "16-50": "1'"}],
  ["contax-pbs-set", /^carl zeiss contax lens set of 6 - p\.bs/i, {"21": "9\"", "28": "10\"", "50": "2'", "85": "3'3\"", "135": "5'3\""}],
  ["mamiya-yb-set", /^mamiya sekor c y\.b lens set/i, {"35": "1'6\"", "55": "1'4\"", "80": "2'10\"", "150": "4'11\""}],
  ["sm-helios-set", /^s\.m helios set of 7/i, {"20": "7\"", "28": "8\"", "37": "1'2\"", "58": "1'6\"", "85": "2'7\"", "135": "3'9\"", "250": "11'6\""}],
  ["sigma-70-200-sports-ef", /^sigma dg os hsm 70-200mm f\/2\.8 ef mount/i, {"70-200": "3'11\""}],
  ["optex-canon-150-600", /^optex \/ canon 150-600mm/i, {"150-600": "10'"}],
  ["jupiter-36b-250", /^jupiter-36b 250mm/i, {"250": "11'6\""}]];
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
  ["slr-magic-apo-microprime", /^slr magic apo-? ?microprime/i, {"25": "85", "32": "85", "50": "85", "85": "85"}],
  ["sony-cinealta-4k", /^sony cinealta/i, {"20": "114", "25": "114", "35": "114", "50": "114", "85": "114", "135": "114"}],
  ["thypoch-simera-c", /^(dzofilm )?thypoch simera-c/i, {"16": "67", "21": "67", "28": "67", "35": "67", "50": "67", "75": "72"}],
  ["laowa-vv-cine", /^laowa .*\bvv cine/i, {"9": "80", "10": "80"}],
  ["laowa-7-5-cine", /^(venus optics )?laowa 7\.5mm t\/?2\.9 zero-d/i, {"7.5": "80"}],
  ["laowa-15-cine", /^(venus optics )?laowa 15mm t\/?2\.1 zero-d/i, {"15": "80"}],
  ["laowa-nanomorph-zoom", /^laowa nanomorph \d+-\d+mm/i, {"28-55": "80", "50-100": "80"}],
  ["zeiss-cz2", /\bcz\.?2\b|compact zoom/i, {"15-30": "114", "28-80": "95", "70-200": "95"}],
  ["dulens-apo-mini", /^dulens apo[- ]?mini/i, {"21": "80", "31": "80", "43": "80", "58": "80", "85": "80", "110": "80"}],
  ["ironglass-mkii", /^iron ?glass\b.*\bmk ?ii\b/i, {"16": "95", "20": "95", "28": "95", "35": "95", "37": "95", "50": "95", "58": "95", "85": "95", "135": "95"}],
  ["sirui-40-af", /^sirui 40mm t1\.8 1\.33x/i, {"40": "80"}],
  ["blazar-cato", /^blazar cato/i, {"40": "95", "55": "85", "85": "85", "125": "85"}],
  ["leica-r-ps", /^leica r p\+s technik/i, {"19": "110", "28": "110", "35": "110", "50": "110", "80": "110", "135": "110"}],
  ["minolta-rokkor-cinemod-set", /^minolta rokkor 11 lens set/i, {"16": "80", "20": "80", "24": "80", "28": "80", "35": "80", "50": "80", "58": "80", "85": "80", "100": "80", "135": "80", "200": "80"}],
  ["optar-14-fitussi", /^optar 14mm t1\.4/i, {"14": "87"}],
  ["arri-signature-zoom", /signature zoom/i, {"16-32": "156", "24-75": "114", "45-135": "114", "65-300": "156"}],
  ["arri-signature-prime", /signature prime/i, {"18": "114", "21": "114", "25": "114", "29": "114", "35": "114", "40": "114", "47": "114", "58": "114", "75": "114", "95": "114", "125": "114", "150": "114", "200": "114", "12": "134", "15": "156", "280": "134"}],
  ["arri-master-prime", /master prime/i, {"14": "114", "16": "114", "18": "114", "21": "114", "25": "114", "27": "114", "32": "114", "35": "114", "40": "114", "50": "114", "65": "114", "75": "114", "100": "114", "135": "114", "12": "156", "150": "134"}],
  ["ultra-prime", /^(?!.*super ?16).*ultra prime/i, {"16": "95", "20": "95", "24": "95", "28": "95", "32": "95", "40": "95", "50": "95", "65": "95", "85": "95", "100": "95", "135": "95", "8": "134", "12": "156", "14": "114", "180": "114"}],
  ["zeiss-supreme-radiance", /supreme (prime )?radiance/i, {"21": "95", "25": "95", "29": "95", "35": "95", "40": "95", "50": "95", "65": "95", "85": "95", "100": "95", "18": "114", "135": "114"}],
  ["zeiss-cp3", /\bcp\.?3\b/i, {"15": "95", "18": "95", "21": "95", "25": "95", "28": "95", "35": "95", "50": "95", "85": "95", "100": "95", "135": "95"}],
  ["zeiss-cp2", /\bcp\.?2\b|compact prime/i, {"18": "114", "21": "114", "25": "114", "28": "114", "35": "114", "50": "114", "85": "114", "100": "114", "50 macro": "134"}],
  ["zeiss-nano-prime", /nano prime/i, {"18": "95", "24": "95", "35": "95", "50": "95", "75": "95", "100": "95"}],
  ["zeiss-lwz3", /\blwz\.?3\b|^zeiss 21-100mm t2\.9/i, {"21-100": "114"}],
  ["zeiss-super-speed", /^zeiss high speed/i, {"18": "80", "25": "80", "35": "80", "50": "80", "65": "80", "85": "80"}],
  ["cooke-anamorphic-i", /^cooke (s6i )?anamorphic/i, {"32": "110", "40": "110", "50": "110", "75": "110", "100": "110", "135": "110", "180": "110", "25": "136", "65": "136", "300": "136"}],
  ["cooke-sp3", /^cooke sp3/i, {"18": "82", "25": "64", "32": "64", "50": "64", "75": "64", "100": "82"}],
  ["cooke-s4i", /^cooke s4/i, {"14": "110", "16": "110", "18": "110", "21": "110", "25": "110", "27": "110", "32": "110", "35": "110", "40": "110", "50": "110", "65": "110", "75": "110", "100": "110", "135": "110", "12": "156", "150": "125", "180": "136", "300": "136"}],
  ["leitz-summilux-c", /summilux[- ]c\b/i, {"16": "95", "18": "95", "21": "95", "25": "95", "29": "95", "35": "95", "40": "95", "50": "95", "65": "95", "75": "95", "100": "95", "135": "114"}],
  ["leitz-summicron-c", /summicron[- ]c\b/i, {"15": "95", "18": "95", "21": "95", "25": "95", "29": "95", "35": "95", "40": "95", "50": "95", "75": "95", "100": "95", "135": "95"}],
  ["angenieux-optimo", /^angenieux optimo/i, {"15-40": "114", "28-76": "114", "45-120": "114", "24-290": "162", "28-340": "162", "19.5-94": "136", "56-152": "114", "30-72": "114", "16-42": "114", "30-80": "114", "17-80": "136"}],
  ["angenieux-ez", /^angenieux\b/i, {"30-90": "114", "45-135": "114", "15-40": "114", "22-60": "114", "45-165": "114", "68-250": "114"}],
  ["arri-alura", /\balura\b/i, {"15.5-45": "114", "30-80": "114", "18-80": "134", "45-250": "134"}],
  ["fujinon-mk", /^fujinon mk\d/i, {"18-55": "85", "50-135": "85"}],
  ["fujinon-xk", /^fujinon (xk|cabrio premier)/i, {"20-120": "114"}],
  ["fujinon-zk", /^fujinon (zk|cine zoom cabrio|cabrio\b(?! premier))/i, {"14-35": "114", "19-90": "114", "85-300": "114", "25-300": "136"}],
  ["canon-cine-servo", /^canon cine zoom 17-120/i, {"17-120": "114"}],
  ["sigma-cine-ff-hs", /^sigma (t1\.5 )?(cine )?ff high[- ]speed/i, {"14": "95", "20": "95", "24": "95", "28": "95", "35": "95", "40": "95", "50": "95", "85": "95", "105": "95", "135": "95"}],
  ["tokina-cinema-macro", /^tokina cinema at-x 100/i, {"100": "85"}],
  ["tokina-cinema-zoom", /^tokina (cinema 11-|vista 16-28)/i, {"16-28": "114", "11-16": "85"}],
  ["tokina-vista", /^tokina .*vista/i, {"18": "114", "21": "114", "25": "114", "29": "114", "35": "114", "40": "114", "50": "114", "65": "114", "85": "114", "105": "114", "135": "114"}],
  ["nisi-athena", /^nisi athena/i, {"14": "80", "18": "80", "25": "80", "35": "80", "40": "80", "50": "80", "85": "80", "135": "80"}],
  ["dzofilm-vespid", /vespid/i, {"12": "80", "16": "80", "21": "80", "25": "80", "35": "80", "40": "80", "50": "80", "75": "80", "90": "80", "100": "80", "125": "80"}],
  ["dzofilm-catta-ace", /catta ace/i, {"18-35": "80", "35-80": "80", "70-135": "80"}],
  ["laowa-ranger", /^laowa (venus optics )?ranger/i, {"16-30": "80", "28-75": "80", "75-180": "80"}],
  ["atlas-orion", /^atlas orion/i, {"18": "136", "200": "114", "25": "136", "32": "114", "40": "114", "50": "114", "65": "114", "80": "114", "100": "114"}],
  ["laowa-nanomorph-prime", /^laowa nanomorph (s35 anamorphic (prime|lens set)|(blue|silver) \d)/i, {"27": "58", "35": "58", "50": "58", "65": "67", "80": "67"}],
  ["viltrox-epic", /^viltrox epic/i, {"25": "95", "35": "95", "50": "95", "65": "95", "75": "95", "100": "95", "135": "95"}],
  ["dzofilm-linglung", /^dzofilm (10-24|20-70)mm t2\.9 mft/i, {"10-24": "80", "20-70": "80"}],
  ["dzofilm-gnosis-24", /^dzofilm 24mm t2\.8 gnosis/i, {"24": "114"}],
  ["dzofilm-catta", /^dzofilm catta (35-80|70-135|18-35|zoom ff)/i, {"18-35": "80", "35-80": "80", "70-135": "80"}],
  ["schneider-xenon-ff", /^schneider xenon ff/i, {"18": "100", "25": "100", "35": "100", "50": "100", "75": "100", "100": "100"}],
  ["samyang-v-af", /^samyang (cine )?v-af/i, {"20": "70", "24": "70", "35": "70", "45": "70", "75": "70", "100": "70"}],
  ["blazar-remus", /^blaz[ae]r (lens )?remus/i, {"33": "80", "45": "80", "65": "80", "100": "80", "50": "80"}],
  ["dzofilm-arles", /^dzofilm arles(?! lust)/i, {"14": "95", "21": "95", "25": "95", "35": "95", "40": "95", "50": "95", "75": "95", "100": "95", "135": "95", "180": "95", "18": "95", "25-75": "95", "65-180": "95"}],
  ["dzofilm-gnosis", /^(dzo|dzofilm) gnosis/i, {"24": "114", "32": "114", "65": "114", "90": "114"}],
  ["dzofilm-pictor", /^(dzo|dzofilm) pictor/i, {"12-25": "95", "20-55": "95", "50-125": "95", "14-30": "95"}],
  ["xeen-cf", /xeen cf/i, {"16": "95", "24": "95", "35": "95", "50": "95", "85": "95"}],
  ["veydra", /^veydra/i, {"12": "80", "16": "80", "19": "80", "25": "80", "35": "80", "50": "80", "85": "80"}],
  ["canon-s16-zoom", /^canon (super ?16 zoom|[\d.]+-\d+mm t[\d.]+ (s16|super ?16) zoom)/i, {"7-63": "95", "8-64": "95", "10.6-180": "95", "11.5-138": "95"}],
  ["cooke-mini-s4i", /^cooke mini ?s4/i, {"18": "110", "21": "87", "25": "87", "32": "87", "40": "87", "50": "87", "65": "87", "75": "87", "100": "87", "135": "87"}],
  ["zeiss-super-speed-mk2", /^zeiss super speed (mark|mk) ?ii\b/i, {"18": "80", "25": "80", "35": "80", "50": "80", "85": "80"}]];
/* the screw-in filter thread by lens series, in mm ("rear": no front thread, it takes a rear sheet filter; "none": no screw-in thread), as each maker gives it */
const LENS_THREAD = [
  ["sony-cinealta-4k", /^sony cinealta/i, {"20": "none", "25": "95", "35": "95", "50": "95", "85": "95", "135": "95"}],
  ["thypoch-simera-c", /^(dzofilm )?thypoch simera-c/i, {"16": "62", "21": "62", "28": "62", "35": "62", "50": "62", "75": "67", "100": "67"}],
  ["sony-fe-14-gm", /^sony fe 14mm f\/1\.8 (ff )?gm/i, {"14": "rear"}],
  ["sony-fe-gm-f28-zoom", /^sony (fe |e-mount |zoom )?(16-35|24-70)mm f\/2\.8(?! za)/i, {"16-35": "82", "24-70": "82"}],
  ["canon-ef-70-200-f28l", /^canon (ef |zoom )?70-200mm f\/2\.8l/i, {"70-200": "77"}],
  ["laowa-zero-d-12-cine", /^laowa (prime zero-d cine 12|12mm t2\.9 zero-d cine)/i, {"12": "95"}],
  ["laowa-vv-cine", /^laowa .*\bvv cine/i, {"9": "none", "10": "77"}],
  ["laowa-7-5-cine", /^(venus optics )?laowa 7\.5mm t\/?2\.9 zero-d/i, {"7.5": "77"}],
  ["laowa-15-cine", /^(venus optics )?laowa 15mm t\/?2\.1 zero-d/i, {"15": "77"}],
  ["laowa-nanomorph-zoom", /^laowa nanomorph \d+-\d+mm/i, {"28-55": "77", "50-100": "77"}],
  ["zeiss-cz2", /\bcz\.?2\b|compact zoom/i, {"28-80": "none", "70-200": "none"}],
  ["dulens-apo-mini", /^dulens apo[- ]?mini/i, {"21": "72", "31": "72", "43": "72", "58": "72", "85": "72", "110": "72"}],
  ["sirui-133-aps-c", /^sirui (anamorphic prime lenses 1\.33x|(24|35|50|75)mm f\/?(1\.8|2\.8) (anamorphic )?(lens )?1\.33x)/i, {"24": "72", "35": "67", "50": "67", "75": "67"}],
  ["sirui-venus", /^sirui (venus )?(35|50|75|100)mm t2\.9 1\.6x/i, {"35": "82", "50": "82", "75": "82", "100": "82"}],
  ["sirui-40-af", /^sirui 40mm t1\.8 1\.33x/i, {"40": "77"}],
  ["slr-magic-cine", /^slr magic cine (ii )?\d/i, {"21": "62", "35": "52", "50": "52", "25 f/1.4": "52", "75 f/1.4": "52"}],
  ["blazar-cato", /^blazar cato/i, {"40": "86", "55": "82", "85": "82", "125": "82"}],
  ["minolta-rokkor-cinemod-set", /^minolta rokkor 11 lens set/i, {}],
  ["sony-fe-100-macro-gm", /^sony fe 100mm f\/2\.8 macro gm/i, {"100 f/2.8": "67"}],
  ["sony-gm-nimgo-set", /sony gm nimgo/i, {"14 f/1.8": "rear", "20 f/1.8": "67", "24 f/1.4": "67", "35 f/1.4": "67", "50 f/1.4": "67", "85 f/1.4": "77", "100 f/2.8": "67"}],
  ["canon-ef-16-35-ii-unnamed", /^canon 16-35mm f\/2\.8l$/i, {"16-35 f/2.8": "82"}],
  ["canon-ef-unnamed-version", /^canon zoom (16-35mm f\/2\.8l|lens ef24-105mm f\/4l)$/i, {"16-35 f/2.8": "82", "24-105 f/4": "77"}],
  ["canon-fd-simmod", /\bsimmod\b/i, {}],
  ["samyang-vdslr-unnamed", /^samyang (ef 14mm t3\.1 cine lens|16mm t2\.2 ef|ef prime set)$/i, {"14 f/3.1": "none", "24 f/1.5": "77", "35 f/1.5": "77", "50 f/1.5": "77", "85 f/1.5": "72"}],
  ["samyang-e-mount", /^samyang e-mount/i, {"35 f/2.8": "49"}],
  ["sigma-hsm-e", /^sigma dg hsm\b.*\be mount\b/i, {"50 f/1.4": "77", "14 f/1.8": "none", "85 f/1.4": "86"}],
  ["sigma-dg-dn-l", /^sigma .*dg dn.*(\bl mount\b|panasonic l)/i, {"28-105 f/2.8": "82", "14-24 f/2.8": "rear", "24-70 f/2.8": "82"}],
  ["tokina-11-16-unnamed", /^tokina af 11-16mm f\/2\.8$/i, {"11-16 f/2.8": "77"}],
  ["tokina-11-16-atx-i", /atx-i 11-16/i, {"11-16 f/2.8": "77"}],
  ["leica-r-ps-technik", /^leica r p\+s technik/i, {}],
  ["zeiss-slr-set-unnamed", /^carl zeiss slr prime lenses set$/i, {"21 f/2.8": "82", "35 f/2": "58"}],
  ["zeiss-ze-macro-100-unnamed", /^zeiss ze macro 100mm f\/2 ef$/i, {"100 f/2": "67"}],
  ["dji-mft-15", /^atlas dji prime 15mm/i, {}],
  ["canon-ef-300-f28l", /^canon tele prime ef 300mm f\/2\.8l/i, {"300 f/2.8": "rear"}],
  ["laowa-probe-f14", /laowa (ef |pl )?24mm (f\/14 )?(macro )?probe/i, {"24 f/14": "none"}],
  ["nikon-af-80-200-ed", /^nikon 80-200mm f\/2\.8 ed af/i, {"80-200 f/2.8": "77"}],
  ["nikon-nikkor-ai", /^nikon nikkor (ai set of 5|\d+mm f\/)/i, {"135 f/2.8": "52", "24 f/2.8": "52", "35 f/2": "52"}],
  ["sigma-70-200-sports-ef", /^sigma dg os hsm 70-200mm f\/2\.8 ef mount/i, {"70-200 f/2.8": "82"}],
  ["samyang-umc-photo", /^samyang umc lens set/i, {"24 f/1.4": "77", "35 f/1.4": "77", "50 f/1.4": "77", "85 f/1.4": "72"}],
  ["leica-m08-set", /^leica m0\.8 lens set/i, {"21 f/1.4": "77", "28 f/1.4": "77", "35 f/1.4": "77", "50 f/0.95": "77", "75 f/2": "77", "90 f/2": "77"}],
  ["cooke-sp3", /^cooke sp3/i, {"18": "77", "25": "58", "32": "58", "50": "58", "75": "58", "100": "77"}],
  ["leica-m08", /\bm 0\.8\b/i, {"21 f/1.4": "77", "24 f/1.4": "77", "28 f/1.4": "77", "35 f/1.4": "77", "50 f/1.4": "77", "75 f/2": "77", "90 f/2": "77"}],
  ["nisi-athena", /^nisi athena/i, {"14": "none", "18": "77", "25": "77", "35": "77", "40": "77", "50": "77", "85": "77", "135": "77"}],
  ["atlas-orion", /^atlas orion/i, {"25": "none", "32": "none", "40": "105", "50": "105", "65": "105", "80": "105", "100": "105"}],
  ["sony-70-200-gm1", /^sony (e 70-200mm f\/2\.8 gm oss$|fe 2\.8\/70-200 gm oss|(fe )?70-200mm f\/2\.8 gm( oss)?( lens)?$)/i, {"70-200 f/2.8": "77"}],
  ["sony-e", /^sony (?!.*cinealta)/i, {"18-110 f/4": "95", "24-105 f/4": "77", "24 f/1.4": "67", "28-135 f/4": "95", "35 f/1.4": "67", "50 f/1.2": "72", "70-200 f/4": "72", "85 f/1.4": "77", "18-105 f/4": "72", "28-70 f/3.5–f/5.6": "55", "28 f/2": "49", "100-400 f/4.5–f/5.6": "77", "100 f/2.8": "72", "12-24 f/2.8": "rear", "12-24 f/4": "none", "135 f/1.8": "82", "16 f/1.8": "67", "200-600 f/5.6–f/6.3": "95", "20 f/1.8": "67", "28-70 f/2": "86", "35 f/1.8": "55", "50-150 f/2": "95", "50 f/1.4": "67", "50 f/1.8": "49", "70-200 f/2.8": "77", "85 f/1.8": "67", "90 f/2.8": "62", "14 f/1.8": "rear", "24 f/1.8": "49", "55 f/1.8": "49", "16-70 f/4": "55", "16-35 f/4": "72", "24-70 f/4": "67", "100-400 f/4.5": "77"}],
  ["canon-rf-70-200-i", /^canon rf 70-200mm f\/2\.8 l is usm( lens)?$/i, {"70-200 f/2.8": "77"}],
  ["canon-rf", /^canon rf(-s)? /i, {"100-500 f/4.5–f/7.1": "77", "100 f/2": "67", "15-35 f/2.8": "82", "16 f/2.8": "43", "200-800 f/6.3–f/9": "95", "24-105 f/2.8": "82", "24-105 f/4": "77", "24-70 f/2.8": "82", "28-70 f/2": "95", "28-70 f/2.8": "67", "35 f/1.4": "67", "35 f/1.8": "52", "50 f/1.2": "77", "50 f/1.8": "43", "70-200 f/2.8": "77", "85 f/1.2": "82", "85 f/2": "67", "14-30 f/4–f/6.3": "58", "18-150 f/3.5–f/6.3": "55"}],
  ["canon-ef", /^canon (ef|zoom)\b|^canon 100mm f\/2\.8l macro|^canon (10-22|16-35|17-55|24-70|24-105|70-200)mm f\//i, {"10-22 f/3.5–f/4.5": "77", "100 f/2.8": "67", "17-55 f/2.8": "77", "24-105 f/4": "77", "24-70 f/2.8": "77", "24-70 f/2.8 II": "82", "16-35 f/2.8": "82", "24-70 f/2": "82", "24 f/1.4": "77", "45 f/2.8": "72", "70-200 f/2.8": "77", "8-15 f/4": "rear", "90 f/2.8": "58"}],
  ["sigma-art", /^sigma (ef \d+mm f\/1\.[48] dg hsm art|dg hsm (\| )?art \d+mm f\/?1\.[48]|hsm art ef \d+mm f\/1\.4|art (lens )?set of \d|dg hsm 50mm f\/1\.4 e mount)/i, {"20 f/1.4": "none", "28 f/1.4": "77", "35 f/1.4": "67", "50 f/1.4": "77", "85 f/1.4": "86", "135 f/1.8": "82", "14 f/1.8": "none", "105 f/1.4": "105", "24 f/1.4": "77"}],
  ["samyang", /^samyang (e-mount|ef)(?!.*\baf\b)|^samyang \d+mm [ft]\/?\d(\.\d)? (ef\b|vdslr|ed as umc tilt|rf-s)/i, {"12 f/2": "62", "14 f/2.8": "none", "24 f/1.5": "77", "24 f/3.5": "82", "35 f/1.5": "77", "50 f/1.5": "77", "85 f/1.5": "72"}],
  ["zeiss-batis", /^zeiss batis/i, {"18": "77", "25": "67", "40": "67", "85": "67", "135": "67"}],
  ["zeiss-loxia", /^zeiss loxia/i, {"21 f/2.8": "52", "25 f/2.4": "52", "35 f/2": "52", "50 f/2": "52", "85 f/2.4": "52"}],
  ["zeiss-milvus", /milvus/i, {"15": "95", "21": "82", "35 f/1.4": "72", "35 f/2": "58", "50": "67", "85": "77", "135": "77"}],
  ["zeiss-otus", /\botus\b/i, {"55 f/1.4": "77"}],
  ["zeiss-ze", /^zeiss ef (distagon|planar|telephoto planar|makro-planar)|^(carl )?zeiss (distagon|planar|makro-planar) t\b|^carl zeiss ze classic lens set/i, {"21 f/2.8": "82", "25 f/2": "67", "100 f/2": "67", "50 f/1.4": "58", "85 f/1.4": "72", "18 f/3.5": "82", "135 f/2": "77", "35 f/2": "58", "15 f/2.8": "95", "25 f/2.0": "67", "35 f/2.0": "58", "100 f/2.0": "67"}],
  ["laowa-zero-d-12", /^laowa (prime zero-d cine 12|12mm t2\.9 zero-d cine)|^venus optics laowa 12mm f\/2\.8 zero-d/i, {"12 f/2.8": "95"}],
  ["pana-leica-12-60", /^leica panasonic dg vario-elmarit 12-60/i, {"12-60 f/2.8": "62"}],
  ["pana-g-12-60", /^panasonic zoom 12-60/i, {"12-60 f/3.5": "58"}],
  ["panasonic", /^(panasonic|lumix|atlas leica|leica dg vario-elmarit)\b/i, {"10-25 f/1.7": "77", "8-18 f/2.8–f/4.0": "67", "24-70 f/2.8": "82", "12-35 f/2.8": "58", "15 f/1.7": "46", "25 f/1.4": "46", "9 f/1.7": "55", "8-18 f/2.8–f/4": "67", "70-200 f/4": "77", "200 f/2": "77", "35-100 f/2.8": "58", "14-42 f/3.5–f/5.6": "37", "100 f/2.8": "67", "18 f/1.8": "67", "20-60 f/3.5–f/5.6": "67", "24-105 f/4": "77", "24 f/1.8": "67", "35 f/1.8": "67", "50 f/1.8": "67", "70-300 f/4.5–f/5.6": "77", "85 f/1.8": "67", "16-35 f/4": "77", "70-200 f/2.8": "82"}],
  ["fuji-gf", /^(fujinon gf|fujifilm (fujinon )?gf)/i, {"45-100 f/4": "82", "23 f/4": "82", "55 f/1.7": "77"}],
  ["fuji-xf", /^(fujifilm|fujinon) xf\b/i, {"14 f/2.8": "58", "23 f/1.4": "58", "30 f/2.8": "43", "35 f/1.4": "52", "90 f/2": "62", "18-120 f/4": "72"}],
  ["dji-dl", /^dji (dl\b|\d+(-\d+)?mm f)/i, {"17-28 f/3.0": "67", "18 f/2.8": "55", "24 f/2.8": "46", "35 f/2.8": "46", "50 f/2.8": "46", "75 f/1.8": "55"}],
  ["dzofilm-linglung", /^dzofilm (10-24|20-70)mm t2\.9 mft/i, {"10-24": "none", "20-70": "77"}],
  ["dzofilm-gnosis-24", /^dzofilm 24mm t2\.8 gnosis/i, {"24": "105"}],
  ["tokina-11-16-dx", /^tokina (ef 11-16|atx-i 11-16|at-x 116 pro dx|af 11-16|11-16mm f\/2\.8)/i, {"11-16 f/2.8": "77"}],
  ["viltrox-af-13", /^viltrox af 13mm/i, {"13 f/1.4": "67"}],
  ["blazar-remus", /^blaz[ae]r (lens )?remus/i, {"33": "77", "50": "77"}],
  ["blazar-great-joy", /^blazar great joy/i, {"35": "82", "50": "82"}],
  ["dzofilm-arles", /^dzofilm arles(?! lust)/i, {"14": "none", "18": "86", "21": "86", "25": "86", "35": "86", "40": "86", "50": "86", "75": "86", "100": "86", "135": "86", "180": "86", "25-75": "86", "65-180": "86"}],
  ["dzofilm-gnosis", /^(dzo|dzofilm) gnosis/i, {"24": "105", "32": "105", "65": "105", "90": "105"}],
  ["dzofilm-pictor", /^(dzo|dzofilm) pictor/i, {"12-25": "86", "20-55": "86", "50-125": "86", "14-30": "86"}],
  ["sigma-hsm-zoom", /^sigma (dc hsm art 18-35|dg os hsm 24-70mm f2\.8 art)/i, {"18-35 f/1.8": "72", "24-70 f/2.8": "82"}],
  ["sigma-dg-dn", /^sigma\b.*\bdg dn\b/i, {"17 f/4": "55", "20 f/2": "62", "28-105 f/2.8": "82", "28-45 f/1.8": "82", "24-70 f/2.8": "82", "20 f/1.4": "82", "24 f/1.4": "72", "50 f/1.2": "72", "35 f/1.4": "67", "85 f/1.4": "77", "24 f/2": "62", "28-70 f/2.8": "67", "35 f/2": "58", "45 f/2.8": "55", "50 f/2": "58", "65 f/2": "62", "90 f/2.8": "55"}],
  ["tamron-e", /^tamron\b/i, {"17-28 f/2.8": "67", "35-150 f/2–f/2.8": "82"}],
  ["samyang-af-zoom", /^(samyang af 35-150|schneider-kreuznach lk samyang af 14-24)/i, {"35-150 f/2.0": "82", "14-24 f/2.8": "77"}],
  ["laowa-misc", /^(venus optics )?laowa (?!.*(probe|pro2be))/i, {"100 f/2.8": "67", "15 f/4": "77", "33 f/0.95": "62", "60 f/2.8": "62"}],
  ["canon-fd", /^canon fd (?!lens set of \d+ rehoused|prime \d+ lens set)/i, {"135 f/2.5": "58"}],
  ["zeiss-slr", /^(carl )?zeiss (ze (\d+ ?mm|macro)|\d+mm (f\/|macro)|distagon t\* 135mm|slr prime)/i, {"100 f/2": "67", "21 f/2.8": "82", "25 f/2.0": "67", "35 f/2.0": "58", "50 f/1.4": "58", "85 f/1.4": "72", "15 f/2.8": "95"}],
  ["canon-ts-e", /^canon ts-e/i, {"45 f/2.8": "72", "90 f/2.8": "77"}],
  ["cooke-mini-s4i", /^cooke mini ?s4/i, {"25": "82", "32": "82", "40": "82", "50": "82", "65": "82", "75": "82", "100": "82", "135": "82"}],
  ["leica-r", /^leica r (p\+s technik|elmarit ef|summicron ef|cinemod)/i, {"100 f/2.8": "60", "60 f/2.8": "55"}],
  ["tokina-atx-pro-dx", /^tokina (50-135|16-50)mm f\/2\.8/i, {"16-50 f/2.8": "77", "50-135 f/2.8": "67"}]];
/* @@END_FRONT */
/* @@LENS_WEIGHT: each lens's weight in grams by lens series, as its maker (or two agreeing rental houses) gives it (generated from src/catalog/weight/weight_data.json) */
const LENS_WEIGHT = [
  ["zeiss-cp2-50-macro", /^zeiss 50mm macro compact prime/i, {"50 T2.1": "1350"}],
  ["zeiss-high-speed-unnamed", /^zeiss high speed prime t1\.3 lens set$/i, {"25 T1.3": "900"}],
  ["thypoch-simera-e", /^(dzofilm )?thypoch simera-c.*(e-mount|5-lens kit)/i, {"21 T1.5": "491", "28 T1.5": "395", "35 T1.5": "402", "50 T1.5": "369", "75 T1.5": "453", "100 T1.9": "477", "16 T1.9": "490"}],
  ["sony-fe-100-macro-gm", /^sony fe 100mm f\/2\.8 macro gm/i, {"100 f/2.8": "646"}],
  ["sony-gm-nimgo-set", /sony gm nimgo/i, {"14 f/1.8": "460", "20 f/1.8": "373", "24 f/1.4": "445", "35 f/1.4": "524", "50 f/1.4": "516", "85 f/1.4": "820", "100 f/2.8": "646"}],
  ["canon-ef-16-35-ii-unnamed", /^canon 16-35mm f\/2\.8l$/i, {"16-35 f/2.8": "640"}],
  ["canon-ef-unnamed-version", /^canon zoom (16-35mm f\/2\.8l|lens ef24-105mm f\/4l)$/i, {}],
  ["samyang-vdslr-unnamed", /^samyang (ef 14mm t3\.1 cine lens|16mm t2\.2 ef|ef prime set)$/i, {}],
  ["samyang-e-mount", /^samyang e-mount/i, {"12 T2.2": "250", "24 T1.5": "640", "35 T1.5": "740", "50 T1.5": "600", "85 T1.5": "605", "35 f/2.8": "86"}],
  ["sigma-hsm-e", /^sigma dg hsm\b.*\be mount\b/i, {"50 f/1.4": "880", "14 f/1.8": "1170", "85 f/1.4": "1210"}],
  ["sigma-dg-dn-l", /^sigma .*dg dn.*(\bl mount\b|panasonic l)/i, {"28-105 f/2.8": "995", "14-24 f/2.8": "795", "24-70 f/2.8": "835"}],
  ["tokina-11-16-unnamed", /^tokina af 11-16mm f\/2\.8$/i, {}],
  ["tokina-11-16-atx-i", /atx-i 11-16/i, {"11-16 f/2.8": "555"}],
  ["leica-r-ps-technik", /^leica r p\+s technik/i, {"135 f/2.8": "1500", "19 f/2.8": "1000", "80 f/1.4": "1300", "19 T2.9": "1000", "80 T1.4": "1300", "135 T2.8": "1500"}],
  ["zeiss-slr-set-unnamed", /^carl zeiss slr prime lenses set$/i, {}],
  ["zeiss-ze-macro-100-unnamed", /^zeiss ze macro 100mm f\/2 ef$/i, {}],
  ["dji-mft-15", /^atlas dji prime 15mm/i, {"15 f/1.7": "115"}],
  ["canon-hj11x4.7b", /^canon hj11x4\.7b/i, {"4.7-52 T2.1": "2000"}],
  ["canon-hj14ex4.3b", /^canon hj14ex4\.3b/i, {"4.3-60": "1990"}],
  ["canon-hj18ex28b", /^canon hj18ex28b/i, {"28-504": "2560"}],
  ["canon-hj21x7.5b", /^canon hj21x7\.5b/i, {"7.5-158 T2.1": "2700"}],
  ["canon-hj21ex7.5b", /^canon hj21ex7\.5b/i, {"7.5-158": "2690"}],
  ["fujinon-a13x4.5", /^fujinon a13x4\.5/i, {"4.5-58": "1830"}],
  ["fujinon-a18x7.6", /^fujinon a18x7\.6/i, {"7.6-137": "1530"}],
  ["fujinon-a20x8.6", /^fujinon a20x8\.6/i, {"8.6-172": "1500"}],
  ["fujinon-a22x7.8", /^fujinon a22x7\.8/i, {"7.8-172": "1730"}],
  ["fujinon-ha13x4.5", /^fujinon ha13x4\.5/i, {"4.5-58": "1880"}],
  ["fujinon-za22x7.6", /^fujinon za22x7\.6/i, {"7.6-167 f/1.8": "1850"}],
  ["ironglass-mkii-ff", /^iron ?glass mkii ff/i, {"20 T3.6": "730", "28 T3.6": "930", "37 T2.9": "770", "58 T2.1": "750", "85 T2.1": "820", "135 T2.9": "1400"}],
  ["laowa-probe-f14", /laowa (ef |pl )?24mm (f\/14 )?(macro )?probe/i, {"24 f/14": "474"}],
  ["laowa-periprobe", /laowa 24mm (t14-40 ff 2x )?periprobe/i, {"24 T14": "770", "24 T14\u2013T40": "770"}],
  ["laowa-pro2be-35", /pro2be.*35°/i, {"24 T8": "1024"}],
  ["laowa-pro2be-periscope", /pro2be.*periscope/i, {"24 T8": "1068"}],
  ["laowa-pro2be-direct", /pro2be.*direct view/i, {"24 T8": "1038"}],
  ["petzval-tls", /^petzval (58|85)mm t2\.\d tls/i, {"58 T2.1": "920", "85 T2.3": "1410"}],
  ["leica-m08-set", /^leica m0\.8 lens set/i, {"21 f/1.4": "515", "28 f/1.4": "480", "35 f/1.4": "380", "50 f/0.95": "835", "75 f/2": "572", "90 f/2": "605"}],
  ["arri-signature-prime", /signature prime/i, {"18 T1.8": "2000", "25 T1.8": "1900", "35 T1.8": "1700", "47 T1.8": "1800", "58 T1.8": "2000", "75 T1.8": "1900", "95 T1.8": "1900", "125 T1.8": "2300", "15 T1.8": "2800"}],
  ["arri-master-zoom", /master zoom/i, {"16.5-110 T2.6": "12600"}],
  ["arri-master-prime", /master prime/i, {"14 T1.3": "2400", "18 T1.3": "2200", "25 T1.3": "2300", "35 T1.3": "2200", "50 T1.3": "2700", "75 T1.3": "2800", "100 T1.3": "2900"}],
  ["ultra-prime", /^(?!.*super ?16).*ultra prime/i, {"16 T1.9": "1200", "20 T1.9": "1200", "24 T1.9": "1000", "28 T1.9": "1000", "32 T1.9": "1100", "40 T1.9": "1000", "50 T1.9": "1000", "65 T1.9": "1100", "85 T1.9": "1200", "10 T2.1": "2900", "14 T1.9": "1800", "180 T1.9": "2600", "100 T1.9": "1200", "135 T1.9": "1600"}],
  ["zeiss-supreme-radiance", /supreme (prime )?radiance/i, {"100 T1.5": "1700", "29 T1.5": "1610", "40 T1.5": "1490", "65 T1.5": "1630", "18 T1.5": "2270", "25 T1.5": "1420", "35 T1.5": "1400", "50 T1.5": "1220", "85 T1.5": "1420", "135 T1.5": "2270"}],
  ["zeiss-cp3", /\bcp\.?3\b/i, {"18 T2.9": "860", "25 T2.1": "820", "35 T2.1": "800", "50 T2.1": "770", "85 T2.1": "880", "135 T2.1": "1150", "21 T2.1": "820"}],
  ["zeiss-cp2-superspeed", /compact prime super speed/i, {"35 T1.5": "1100", "50 T1.5": "900", "85 T1.5": "900"}],
  ["zeiss-cp2", /\bcp\.?2\b|compact prime/i, {"100 T2.1": "1490", "135 T2.1": "1600", "15 T2.9": "900", "21 T2.9": "1000", "25 T2.9": "900", "18 T3.6": "900", "35 T2.1": "1000", "50 T2.1": "900", "85 T2.1": "900"}],
  ["zeiss-nano-prime", /nano prime/i, {"100 T1.5": "1260", "18 T1.5": "1190", "24 T1.5": "870", "35 T1.5": "870", "50 T1.5": "920", "75 T1.5": "1130"}],
  ["zeiss-lwz3", /\blwz\.?3\b|^zeiss 21-100mm t2\.9/i, {"21-100 T2.9\u2013T3.9": "2000"}],
  ["zeiss-cz2", /\bcz\.?2\b|compact zoom/i, {"70-200 T2.9": "2800", "15-30 T2.9": "2600", "28-80 T2.9": "2500"}],
  ["zeiss-super-speed-tls", /^zeiss high speed.*\btls\b/i, {"18 T1.3": "1550", "25 T1.3": "1100", "35 T1.3": "1140", "40 T2.1": "846", "50 T1.3": "1130", "85 T1.3": "1460", "100 T2.1": "1452"}],
  ["zeiss-super-speed", /^zeiss high speed/i, {"25 T1.3": "900", "35 T1.3": "793", "50 T1.3": "793"}],
  ["cooke-anamorphic-i", /^cooke (s6i )?anamorphic/i, {"32 T2.3": "3200", "40 T2.3": "3400", "50 T2.3": "3600", "75 T2.3": "3200", "100 T2.3": "3400", "135 T2.3": "4200", "25 T2.3": "4200", "65 T2.6": "5200"}],
  ["cooke-sp3", /^cooke sp3/i, {"100 T2.4": "690", "25 T2.4": "575", "32 T2.4": "520", "50 T2.4": "500", "75 T2.4": "520", "18 T2.4": "688"}],
  ["cooke-s4i", /^cooke s4/i, {"14 T2": "2200", "18 T2": "1750", "25 T2": "1600", "32 T2": "1850", "40 T2": "2000", "50 T2": "1500", "75 T2": "1750", "100 T2": "2000", "35 T2": "1900", "16 T2": "2450", "180 T2": "4300", "21 T2": "2000", "27 T2": "1600", "65 T2": "1600", "135 T2": "2250"}],
  ["leitz-summilux-c", /summilux[- ]c\b/i, {"18 T1.4": "1600", "21 T1.4": "1600", "25 T1.4": "1800", "29 T1.4": "1700", "35 T1.4": "1600", "40 T1.4": "1600", "50 T1.4": "1800", "65 T1.4": "1700", "75 T1.4": "1600", "100 T1.4": "1600", "135 T1.4": "3400"}],
  ["leitz-summicron-c", /summicron[- ]c\b/i, {"18 T2": "1300", "25 T2": "1500", "35 T2": "1300", "50 T2": "1500", "75 T2": "1200", "100 T2": "1200"}],
  ["leica-m08", /\bm 0\.8\b/i, {"21 f/1.4": "515", "24 f/1.4": "505", "28 f/1.4": "480", "35 f/1.4": "380", "50 f/1.4": "466", "75 f/2": "572", "90 f/2": "605"}],
  ["angenieux-optimo", /^angenieux optimo/i, {"56-152 T4": "2200", "16-42 T2.8": "1900", "30-80 T2.8": "1900", "15-40 T2.6": "1920", "24-290 T2.8": "11000", "28-76 T2.6": "1920", "45-120 T2.8": "1950"}],
  ["angenieux-ez", /^angenieux\b/i, {"15-40 T2": "2100", "22-60 T3": "2100", "30-90 T2": "2100", "45-135 T3": "2100", "45-165 T2.3": "2600", "68-250 T3.5": "2600"}],
  ["arri-alura", /\balura\b/i, {"15.5-45 T2.8": "2200", "18-80 T2.6": "4700", "30-80 T2.8": "2200", "45-250 T2.6": "7500"}],
  ["fujinon-mk", /^fujinon mk\d/i, {"18-55 T2.9": "980", "50-135 T2.9": "980"}],
  ["fujinon-xk", /^fujinon (xk|cabrio premier)/i, {"20-120 T3.5": "2400"}],
  ["fujinon-zk", /^fujinon (zk|cine zoom cabrio|cabrio\b(?! premier))/i, {"14-35 T2.9": "2400", "19-90 T2.9": "2300"}],
  ["canon-cine-servo", /^canon cine zoom 17-120/i, {"17-120 T2.9": "2900"}],
  ["sigma-cine-ff-hs", /^sigma (t1\.5 )?(cine )?ff high[- ]speed/i, {"14 T2": "1400", "20 T1.5": "1300", "24 T1.5": "1100", "28 T1.5": "1300", "35 T1.5": "1100", "40 T1.5": "1500", "50 T1.5": "1200", "85 T1.5": "1400", "105 T1.5": "1700", "135 T2": "1500", "65 T1.5": "1500"}],
  ["tokina-cinema-macro", /^tokina cinema at-x 100/i, {"100 T2.9": "1310"}],
  ["tokina-cinema-zoom", /^tokina (cinema 11-|vista 16-28)/i, {"11-16 T3.0": "690", "11-20 T2.9": "1030", "16-28 T3": "1750"}],
  ["tokina-vista", /^tokina .*vista/i, {"21 T1.5": "2330", "29 T1.5": "2250", "40 T1.5": "2240", "65 T1.5": "2290", "18 T1.5": "2680", "25 T1.5": "2190", "50 T1.5": "2110", "85 T1.5": "2150", "105 T1.5": "2560", "135 T1.5": "2990"}],
  ["nisi-athena", /^nisi athena/i, {"14 T2.4": "793", "18 T2.2": "800", "25 T1.9": "781", "35 T1.9": "794", "40 T1.9": "800", "50 T1.9": "789", "85 T1.9": "792", "135 T2.2": "980"}],
  ["dzofilm-vespid", /vespid/i, {"16 T2.8": "930", "25 T2.1": "1021", "35 T2.1": "962", "50 T2.1": "857", "75 T2.1": "887", "90 T2.8": "839", "100 T2.1": "945", "125 T2.1": "981", "21 T2.1": "880", "40 T2.1": "905"}],
  ["dzofilm-catta-ace", /catta ace/i, {"18-35 T2.9": "1850", "35-80 T2.9": "1635", "70-135 T2.9": "1710"}],
  ["dzofilm-x-tract", /x-tract|^dzofilm 18-28mm t8/i, {"18-28 T8": "1090"}],
  ["laowa-ranger", /^laowa (venus optics )?ranger/i, {"28-75 T2.9": "1416", "16-30 T2.9": "799", "75-180 T2.9": "1339"}],
  ["atlas-orion", /^atlas orion/i, {"25 T2": "2800", "32 T2": "2100", "40 T2": "2400", "50 T2": "2300", "65 T2": "2300", "80 T2": "2700", "100 T2": "3000"}],
  ["laowa-nanomorph-prime", /^laowa nanomorph (s35 anamorphic (prime|lens set)|(blue|silver) \d)/i, {"27 T2.8": "313", "35 T2.4": "360", "50 T2.4": "390", "65 T2.4": "690", "80 T2.4": "710"}],
  ["viltrox-epic", /^viltrox epic/i, {"100 T2": "2690", "135 T2.4": "2098", "25 T2": "2024", "35 T2": "1980", "50 T2": "1980", "65 T2.8": "2000", "75 T2": "1980"}],
  ["sony-70-200-gm1", /^sony (e 70-200mm f\/2\.8 gm oss$|fe 2\.8\/70-200 gm oss|(fe )?70-200mm f\/2\.8 gm( oss)?( lens)?$)/i, {"70-200 f/2.8": "1480"}],
  ["sony-16-35-gm1", /^sony (fe )?16-35mm f\/2\.8 gm\b(?!.*\bii\b)/i, {"16-35 f/2.8": "680"}],
  ["sony-e", /^sony (?!.*cinealta)/i, {"18-110 f/4": "1105", "24-105 f/4": "663", "24-70 f/2.8": "886", "24-70 f/2.8 II": "695", "24 f/1.4": "445", "28-135 f/4": "1215", "35 f/1.4": "524", "50 f/1.2": "778", "70-200 f/4": "840", "85 f/1.4": "820", "85 f/1.4 II": "642", "18-105 f/4": "427", "28-70 f/3.5\u2013f/5.6": "295", "28 f/2": "200", "100-400 f/4.5\u2013f/5.6": "1395", "100 f/2.8": "700", "12-24 f/2.8": "847", "12-24 f/4": "565", "135 f/1.8": "950", "14 f/1.8": "460", "16-35 f/2.8": "680", "16-35 f/2.8 II": "547", "16 f/1.8": "304", "200-600 f/5.6\u2013f/6.3": "2115", "20 f/1.8": "373", "28-70 f/2": "918", "35 f/1.8": "280", "50-150 f/2": "1340", "50 f/1.4": "516", "50 f/1.8": "186", "70-200 f/2.8 II": "1045", "70-200 f/2.8": "1480", "85 f/1.8": "371", "90 f/2.8": "602", "24 f/1.8": "225", "55 f/1.8": "281", "16-70 f/4": "308", "16-35 f/4": "518", "24-70 f/4": "426", "100-400 f/4.5": "1395"}],
  ["canon-rf-70-200-i", /^canon rf 70-200mm f\/2\.8 l is usm( lens)?$/i, {"70-200 f/2.8": "1070"}],
  ["canon-rf", /^canon rf(-s)? /i, {"100-500 f/4.5\u2013f/7.1": "1370", "100 f/2": "685", "15-35 f/2.8": "840", "16 f/2.8": "165", "200-800 f/6.3\u2013f/9": "2050", "24-105 f/2.8": "1330", "24-105 f/4": "700", "24-70 f/2.8": "900", "28-70 f/2": "1430", "28-70 f/2.8": "495", "35 f/1.4": "555", "35 f/1.8": "305", "50 f/1.2": "950", "50 f/1.8": "160", "70-200 f/2.8": "1070", "85 f/1.2": "1195", "85 f/2": "500", "14-30 f/4\u2013f/6.3": "181", "18-150 f/3.5\u2013f/6.3": "310"}],
  ["canon-ef-70-200-iii", /^canon ef 70-200mm f\/2\.8l is iii/i, {"70-200 f/2.8": "1480"}],
  ["canon-ef-70-200-nonis", /^canon ef 70-200mm f\/2\.8l usm/i, {"70-200 f/2.8": "1310"}],
  ["canon-ef", /^canon (ef|zoom)\b|^canon 100mm f\/2\.8l macro|^canon (10-22|16-35|17-55|24-70|24-105|70-200)mm f\//i, {"10-22 f/3.5\u2013f/4.5": "385", "100 f/2.8": "625", "17-55 f/2.8": "645", "24-105 f/4": "670", "24-105 f/4 II": "795", "24-70 f/2.8": "950", "24-70 f/2.8 II": "805", "70-200 f/2.8": "1490", "16-35 f/2.8 II": "640", "16-35 f/2.8": "790", "24-70 f/2": "805", "24 f/1.4": "650", "45 f/2.8": "645", "8-15 f/4": "540", "90 f/2.8": "550"}],
  ["sigma-art", /^sigma (ef \d+mm f\/1\.[48] dg hsm art|dg hsm (\| )?art \d+mm f\/?1\.[48]|hsm art ef \d+mm f\/1\.4|art (lens )?set of \d|dg hsm 50mm f\/1\.4 e mount)/i, {"20 f/1.4": "950", "28 f/1.4": "865", "35 f/1.4": "665", "50 f/1.4": "815", "85 f/1.4": "1130", "135 f/1.8": "1130", "14 f/1.8": "1120", "105 f/1.4": "1645", "24 f/1.4": "665"}],
  ["samyang", /^samyang (e-mount|ef)(?!.*\baf\b)|^samyang \d+mm [ft]\/?\d(\.\d)? (ef\b|vdslr|ed as umc tilt|rf-s)/i, {"12 f/2": "213", "14 T3.1": "620", "14 f/2.8": "550", "24 f/3.5": "667", "50 f/1.5": "575", "50 T1.5": "575", "16 T2.2": "590"}],
  ["zeiss-batis", /^zeiss batis/i, {"135 f/2.8": "614", "18 f/2.8": "330", "25 f/2": "335", "25 f/2.0": "335", "40 f/2": "361", "40 f/2.0": "361", "85 f/1.8": "452"}],
  ["zeiss-loxia", /^zeiss loxia/i, {"21 f/2.8": "394", "25 f/2.4": "393", "35 f/2": "340", "50 f/2": "320", "85 f/2.4": "594"}],
  ["zeiss-milvus", /milvus/i, {"50 f/2": "730", "85 f/1.4": "1280", "135 f/2": "1123", "15 f/2.8": "947", "21 f/2.8": "851", "35 f/2": "702", "50 f/1.4": "922", "35 f/1.4": "1174"}],
  ["zeiss-otus", /\botus\b/i, {"55 f/1.4": "1030"}],
  ["zeiss-ze", /^zeiss ef (distagon|planar|telephoto planar|makro-planar)|^(carl )?zeiss (distagon|planar|makro-planar) t\b|^carl zeiss ze classic lens set/i, {"21 f/2.8": "600", "25 f/2": "600", "100 f/2": "680", "50 f/1.4": "380", "85 f/1.4": "670", "18 f/3.5": "510", "35 f/2": "530", "15 f/2.8": "820", "25 f/2.0": "600", "35 f/2.0": "530", "100 f/2.0": "680"}],
  ["laowa-vv", /^laowa .*\bvv cine/i, {"10 T2.9": "545", "9 T5.8": "430"}],
  ["laowa-zero-d-12", /^laowa (prime zero-d cine 12|12mm t2\.9 zero-d cine)|^venus optics laowa 12mm f\/2\.8 zero-d/i, {"12 T2.9": "675", "12 f/2.8": "675"}],
  ["pana-leica-12-60", /^leica panasonic dg vario-elmarit 12-60/i, {"12-60 f/2.8": "320"}],
  ["pana-g-12-60", /^panasonic zoom 12-60/i, {"12-60 f/3.5": "210"}],
  ["panasonic", /^(panasonic|lumix|atlas leica|leica dg vario-elmarit)\b/i, {"10-25 f/1.7": "690", "8-18 f/2.8\u2013f/4.0": "315", "24-70 f/2.8": "935", "12-35 f/2.8": "305", "15 f/1.7": "115", "25 f/1.4": "205", "9 f/1.7": "130", "8-18 f/2.8\u2013f/4": "315", "70-200 f/4": "985", "200 f/2": "1245", "35-100 f/2.8 II": "357", "14-42 f/3.5\u2013f/5.6": "95", "100 f/2.8": "298", "18 f/1.8": "340", "20-60 f/3.5\u2013f/5.6": "350", "24-105 f/4": "680", "24 f/1.8": "310", "35 f/1.8": "295", "50 f/1.8": "300", "70-300 f/4.5\u2013f/5.6": "790", "85 f/1.8": "355", "16-35 f/4": "500", "70-200 f/2.8": "1570"}],
  ["fuji-gf", /^(fujinon gf|fujifilm (fujinon )?gf)/i, {"45-100 f/4": "1005", "23 f/4": "845", "55 f/1.7": "780"}],
  ["fuji-xf", /^(fujifilm|fujinon) xf\b/i, {"14 f/2.8": "235", "23 f/1.4": "375", "30 f/2.8": "195", "35 f/1.4": "187", "90 f/2": "540", "18-120 f/4": "460"}],
  ["dji-dl", /^dji (dl\b|\d+(-\d+)?mm f)/i, {"17-28 f/3.0": "520", "18 f/2.8": "182", "24 f/2.8": "178", "35 f/2.8": "179", "50 f/2.8": "182", "75 f/1.8": "269"}],
  ["tribe7-blackwing7", /^tribe7 blackwing/i, {"20.7 T1.9": "1500", "27 T1.9": "1700", "37 T1.9": "1600", "47 T1.9": "1500", "57 T1.9": "1600", "77 T1.9": "1400", "107 T1.9": "1400", "137 T1.9": "1500"}],
  ["nisi-aureus", /^nisi aureus/i, {"18 T1.4": "1300", "24 T1.4": "1300", "35 T1.4": "1300", "50 T1.4": "1300", "85 T1.4": "1300"}],
  ["dzofilm-linglung", /^dzofilm (10-24|20-70)mm t2\.9 mft/i, {"10-24 T2.9": "1500", "20-70 T2.9": "1500"}],
  ["thypoch-simera", /^(dzofilm )?thypoch simera/i, {"16 T1.9": "467", "21 T1.5": "472", "28 T1.5": "377", "35 T1.5": "381", "50 T1.5": "353", "75 T1.5": "435"}],
  ["dzofilm-gnosis-24", /^dzofilm 24mm t2\.8 gnosis/i, {"24 T2.8": "1265"}],
  ["dulens-apo-mini", /^dulens apo mini prime/i, {"21 T2.6": "595", "31 T2.4": "545", "43 T2.4": "504", "85 T2.4": "537", "58 T2.4": "516"}],
  ["tokina-11-16-dx", /^tokina (ef 11-16|atx-i 11-16|at-x 116 pro dx|af 11-16|11-16mm f\/2\.8)/i, {"11-16 f/2.8": "560", "11-16 f/2.8 II": "550"}],
  ["viltrox-af-13", /^viltrox af 13mm/i, {"13 f/1.4": "415"}],
  ["dzofilm-catta", /^dzofilm catta (35-80|70-135|18-35|zoom ff)/i, {"18-35 T2.9": "1680", "35-80 T2.9": "1532", "70-135 T2.9": "1597"}],
  ["samyang-v-af", /^samyang (cine )?v-af/i, {"100 T2.3": "280", "20 T1.9": "296", "24 T1.9": "280", "35 T1.9": "280", "45 T1.9": "280", "75 T1.9": "280"}],
  ["zeiss-standard-speed", /^zeiss\b.*\bstandard (speed|prime)|^zeiss standard lens set/i, {"135 T2.1": "1020", "16 T2.1": "566", "24 T2.1": "566", "32 T2.1": "453", "40 T2.1": "453"}],
  ["blazar-remus", /^blaz[ae]r (lens )?remus/i, {"45 T2": "720", "65 T2": "782", "100 T2.8": "788", "33 T2": "880", "33 T2.0": "880", "45 T2.0": "720", "65 T2.0": "782", "33 T1.8": "880", "85 T2.8": "811", "50 T2.4": "716"}],
  ["blazar-great-joy", /^blazar great joy/i, {"35 T2.9": "1190", "50 T2.9": "1040", "85 T2.9": "1180"}],
  ["dzofilm-arles", /^dzofilm arles(?! lust)/i, {"18 T1.4": "1663", "25 T1.4": "1490", "35 T1.4": "1650", "50 T1.4": "1688", "75 T1.4": "1662", "100 T1.4": "1830", "25-75 T2.6": "1767", "65-180 T2.6": "1782"}],
  ["dzofilm-gnosis", /^(dzo|dzofilm) gnosis/i, {"24 T2.8": "1265", "32 T2.8": "1460", "65 T2.8": "1448", "90 T2.8": "1281"}],
  ["dzofilm-pictor", /^(dzo|dzofilm) pictor/i, {"12-25 T2.8": "1600", "14-30 T2.8": "1880", "20-55 T2.8": "1520", "50-125 T2.8": "1700"}],
  ["xeen-cf", /xeen cf/i, {"16 T2.6": "900", "24 T1.5": "900", "35 T1.5": "1100", "50 T1.5": "900", "85 T1.5": "1000"}],
  ["sigma-hsm-zoom", /^sigma (dc hsm art 18-35|dg os hsm 24-70mm f2\.8 art)/i, {"24-70 f/2.8": "1020"}],
  ["sigma-dg-dn", /^sigma\b.*\bdg dn\b/i, {"17 f/4": "220", "20 f/2": "370", "28-105 f/2.8": "990", "28-45 f/1.8": "950", "24-70 f/2.8": "830", "24-70 f/2.8 II": "735", "20 f/1.4": "630", "24 f/1.4": "510", "50 f/1.2": "740", "35 f/1.4": "640", "85 f/1.4": "625", "24 f/2": "360", "28-70 f/2.8": "470", "35 f/2": "325", "45 f/2.8": "230", "50 f/2": "345", "65 f/2": "405", "90 f/2.8": "295"}],
  ["tamron-e", /^tamron\b/i, {"17-28 f/2.8": "420", "35-150 f/2\u2013f/2.8": "1165"}],
  ["samyang-af-zoom", /^(samyang af 35-150|schneider-kreuznach lk samyang af 14-24)/i, {"35-150 f/2.0": "1231", "14-24 f/2.8": "445"}],
  ["laowa-misc", /^(venus optics )?laowa (?!.*(probe|pro2be))/i, {"100 f/2.8": "650", "15 f/4": "410", "33 f/0.95": "590", "60 f/2.8": "503", "28-55 T2.9": "1513", "50-100 T2.9": "1500", "8-15 T2.9": "590", "15 T2.1": "540", "7.5 T2.9": "610"}],
  ["slr-magic", /^slr magic/i, {"21 f/1.5": "500", "50 f/1.1": "400"}],
  ["blazar-cato", /^blazar cato/i, {"40 T2": "1020", "55 T2": "898", "85 T2.8": "927", "125 T4": "940"}],
  ["sirui-133-aps-c", /^sirui (anamorphic prime lenses 1\.33x|(24|35|50|75)mm f\/?(1\.8|2\.8) (anamorphic )?(lens )?1\.33x)/i, {"50 f/1.8": "560"}],
  ["sirui-40-af", /^sirui 40mm t1\.8 1\.33x/i, {"40 T1.8": "633"}],
  ["sony-cinealta-4k", /^sony cinealta/i, {"20 T2": "2300", "25 T2": "2200", "35 T2": "2100", "50 T2": "2000", "85 T2": "2000", "135 T2": "2400"}],
  ["zeiss-slr", /^(carl )?zeiss (ze (\d+ ?mm|macro)|\d+mm (f\/|macro)|distagon t\* 135mm|slr prime)/i, {"100 f/2": "680", "25 f/2.0": "600", "50 f/1.4": "380", "85 f/1.4": "670"}],
  ["canon-ts-e", /^canon ts-e/i, {"45 f/2.8": "645", "90 f/2.8": "915"}],
  ["cooke-mini-s4i", /^cooke mini ?s4/i, {"18 T2.8": "1300", "25 T2.8": "1400", "32 T2.8": "1600", "50 T2.8": "1500", "75 T2.8": "1600", "100 T2.8": "1600"}],
  ["leica-r", /^leica r (p\+s technik|elmarit ef|summicron ef|cinemod)/i, {"100 f/2.8": "760", "60 f/2.8": "400"}],
  ["zeiss-super-speed-mk2", /^zeiss super speed (mark|mk) ?ii\b/i, {"18 T1.3": "1360", "25 T1.3": "910", "35 T1.3": "910", "50 T1.3": "910", "85 T1.3": "1130"}],
  ["tokina-atx-pro-dx", /^tokina (50-135|16-50)mm f\/2\.8/i, {"16-50 f/2.8": "620", "50-135 f/2.8": "845"}]];
/* @@END_WEIGHT */
const LENS_MOD_OF = new WeakMap();
/* a lens's close focus as its maker marks it: one value (a prime or a zoom), or lens by lens for a set; null where it isn't known */
const lensMod = (it, sp) => lensTab(LENS_MOD, LENS_MOD_OF, it, sp);
/* a lens's front diameter (mm), the same way: one figure, or a set's lens by lens */
const LENS_FRONT_OF = new WeakMap();
const lensFront = (it, sp) => lensTab(LENS_FRONT, LENS_FRONT_OF, it, sp);
/* its screw-in filter thread (mm; "rear": no front thread, a rear sheet filter; "none": no screw-in thread), the same way: for screw-in filters and step rings */
const LENS_THREAD_OF = new WeakMap();
const lensThread = (it, sp) => lensTab(LENS_THREAD, LENS_THREAD_OF, it, sp);
/* its weight in grams (Ofir 23.12), the same way: one figure, or a set's lens by lens (LENS_WEIGHT, Data Research) */
const LENS_WEIGHT_OF = new WeakMap();
const lensWeight = (it, sp) => lensTab(LENS_WEIGHT, LENS_WEIGHT_OF, it, sp);
// a weight in words: 580 g under a kilo, 1.25 kg from there (to 10 g)
const wtFmt = g => +g < 1000 ? `${Math.round(+g)} g` : `${String(Math.round(+g / 10) / 100)} kg`;
// the weight to show: one figure, or a set's range (580 g–1.2 kg), and each lens's own (at)
function weightOf(it, sp) {
  const w = lensWeight(it, sp); if (!w) return null;
  const vals = w.one ? [+w.one] : Object.values(w.per || {}).map(Number); if (!vals.length) return null;
  const lo = Math.min(...vals), hi = Math.max(...vals);
  return { w, lo, hi, text: lo === hi ? wtFmt(lo) : `${wtFmt(lo)}–${wtFmt(hi)}`, at: f => w.one ? wtFmt(w.one) : w.per && w.per[f] ? wtFmt(w.per[f]) : "" };
}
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
  if (sp || out) CACHE.set(it, out);   // a call without the spec that found nothing is not kept: a later call with it still answers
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
// what the app shows for a lens's front (Ofir 23.12, "the thread is the only figure that matters"): a lens with a screw-in thread shows the thread (Ofir 23.12: "the thread is the only figure that matters"): Thread 58, never its Ø too;
// (Thread 58), never its Ø too; "rear" is a rear sheet filter, "none" no thread: the front Ø then, as before (frontOf), as for a clamp-on cine lens
const fdFig = (d, t) => t && t !== "none" ? { t: String(t) } : d ? { d: String(d) } : null;
const fdShort = g => g.t ? (g.t === "rear" ? "Rear filter" : `Thread ${g.t}`) : `Ø${g.d}`;
function frontShow(it, sp) {
  const fr = lensFront(it, sp), th = lensThread(it, sp); if (!fr && !th) return null;
  let one = null, per = null;
  if ((fr && fr.per) || (th && th.per)) { per = {}; const fs = [...new Set([...(sp && sp.per ? sp.per.map(x => String(x.f)) : []), ...Object.keys((fr && fr.per) || {}), ...Object.keys((th && th.per) || {})])];
    for (const f of fs) { const g = fdFig(fr && (fr.per ? fr.per[f] : fr.one), th && (th.per ? th.per[f] : th.one)); if (g) per[f] = g; }
    if (!Object.keys(per).length) per = null; }
  else one = fdFig(fr && fr.one, th && th.one);
  if (!one && !per) return null;
  const figs = one ? [one] : Object.values(per), kind = figs.some(g => g.t) ? "t" : "d";
  const at = f => { const g = one || (per && per[String(f)]); return g ? fdShort(g) : ""; };
  // its cell in Lens by lens: the thread (58, rear), or the Ø of a lens that has none (Ø110 beside threads; 114 in a set with no thread at all)
  const cellOf = f => { const g = one || (per && per[String(f)]); return !g ? "–" : g.t ? (g.t === "rear" ? "rear" : g.t) : kind === "t" ? "Ø" + g.d : g.d; };
  // lines: the set's usual figure, then each lens that differs on a line of its own ([focal, text])
  const lines = (() => { if (one) return [[null, fdShort(one)]]; const n = new Map(); for (const g of figs) { const k = fdShort(g); n.set(k, (n.get(k) || 0) + 1); }
    const main = [...n.entries()].sort((a, b) => b[1] - a[1])[0][0]; return [[null, main], ...Object.entries(per).filter(([, g]) => fdShort(g) !== main).map(([f, g]) => [f + "mm", fdShort(g)])]; })();
  if (kind === "t") {
    const ts = [...new Set(figs.filter(g => g.t).map(g => g.t))], nums = ts.filter(t => t !== "rear").map(Number).sort((a, b) => a - b);
    const text = nums.length ? (nums[0] === nums[nums.length - 1] ? `Thread ${nums[0]}` : `Thread ${nums[0]}–${nums[nums.length - 1]}`) : "Rear filter";
    return { fr, one, per, kind, at, cellOf, lines, same: lines.length === 1, need: false, label: "Filter thread", text, words: lines[0][1] + (lines.length > 1 ? "; " + lines.slice(1).map(([f, v]) => `${f}: ${v}`).join(", ") : "") };
  }
  const vals = figs.map(g => +g.d), lo = Math.min(...vals), hi = Math.max(...vals), need = vals.some(fdNeeds);
  return { fr, one, per, kind, at, cellOf, lines, same: lines.length === 1, lo, hi, need, label: "Front diameter", text: lo === hi ? `Ø${lo}` : `Ø${lo}–${hi}`,
    // in words, for the lens's facts: one figure; a set's usual one, and the lenses that differ
    words: (() => { if (one || lo === hi) return `${lo} mm`; const n = new Map(); for (const v of vals) n.set(v, (n.get(v) || 0) + 1); const main = [...n.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return `${main} mm; ${Object.entries(per).filter(([, g]) => +g.d !== main).map(([f, g]) => `${f}mm: ${g.d}`).join(", ")}`; })() };
}
/* the front in a lens's facts (Ofir 23.12): the whole set alike, its figure on its own row ("Filter thread 58 mm", or "Front diameter 95 mm" as before);
   figures that differ, "Lens by lens, below", where Lens by lens has a row of them (perTableHtml) */
const fdVal = g => g.t ? (g.t === "rear" ? "Rear filter" : `${g.t} mm`) : `${g.d} mm`;
const frontDd = fd => fd.same ? fdVal(fd.one || Object.values(fd.per)[0]) : "Lens by lens, below";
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
  const fd = frontShow(it, sp), fdG = fd && m.pos != null && fd.per ? fd.per[String(m.pos)] : null;
  if (fd) meta.push(fdG ? fdShort(fdG) : fd.text);
  const fdNeed = fd && (fdG ? !!fdG.d && fdNeeds(fdG.d) : fd.need);
  const facts = [["Covers", COV_LABEL[sp.cov] || sp.cov], ["Mount", sp.mounts.filter(x => x !== "Other").join(", ")],
    ["Stop", sp.label ? sp.label + (sp.per && m.type === "set" ? sp.zooms ? " (the kit)" : " (the set)" : "") : ""],
    ["Focal length", sp.zoom ? `${fmtN(sp.zoom[0])}–${fmtN(sp.zoom[1])}mm zoom` : sp.zooms ? `${sp.zooms.length} zooms, ${fmtN(sp.zooms[0][0])}–${fmtN(sp.zooms[sp.zooms.length - 1][1])}mm` : sp.per ? `${sp.focals.length} lenses, ${fmtN(sp.focals[0])}–${fmtN(sp.focals[sp.focals.length - 1])}mm` : `${fmtN(sp.focals[0])}mm`],
    ["Type", [sp.ana ? (sp.squeeze ? sp.squeeze + " anamorphic" : "Anamorphic") : "Spherical", sp.probe ? "probe" : sp.tilt ? "tilt and shift" : sp.macro ? "macro" : sp.fisheye ? "fisheye" : ""].filter(Boolean).join(", ")],
    ["Close focus", md ? md.one ? modText(md) : m.pos != null && md.per && md.per[m.pos] ? `${md.per[m.pos]} (the ${pn(m.pos)})` : md.per ? "Lens by lens, below" : "" : ""],
    [fd ? fdG ? fdG.t ? "Filter thread" : "Front diameter" : fd.label : "", fd ? (fdG ? `${fdVal(fdG)} (the ${pn(m.pos)})` : frontDd(fd)) + (fdNeed ? ` · ${MB_NEED}` : "") : ""]].filter(([, v]) => v);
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
      ${sp.per ? `<span class="f-set"><span class="f-set-h">${sp.zooms ? "Zoom by zoom" : "Lens by lens"}</span>${perTableHtml(per, m.pos, fd)}</span>` : ""}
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
  const L = ids.map(id => { const e = ITEM.get(id), sp = lensSpec(e.it, e.s.id); return { id, e, sp, md: sp ? lensMod(e.it, sp) : null, fd: sp ? frontShow(e.it, sp) : null }; }).filter(x => x.sp), n = L.length;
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
    [L.some(x => x.fd && x.fd.kind === "t") ? L.every(x => !x.fd || x.fd.kind === "t") ? "Filter thread" : "Thread / front" : "Front diameter", x => cell(x.fd ? esc(x.fd.same ? x.fd.kind === "t" ? x.fd.at(x.sp.per ? x.sp.per[0].f : null) : x.fd.words : "lens by lens below") : "", x.fd && x.fd.need ? MB_SHORT : "", false)]];
  // lens by lens: every focal length any of them has, each on its own line (a set's lens, a prime, a zoom covering it)
  const fs = [...new Set(L.flatMap(x => x.sp.zoom ? [] : x.sp.focals || []))].sort((a, b) => a - b).slice(0, 24);
  const at = (x, f) => { const sp = x.sp; if (sp.zoom) return null;
    if (sp.per) { const q = sp.per.find(y => y.f === f); if (!q) return null; return { t: q.label || sp.label || "", cf: x.md && x.md.per ? x.md.per[f] || "" : "", fd: x.fd && x.fd.per ? x.fd.at(f) : "" }; }
    return sp.focals && sp.focals[0] === f ? { t: sp.label || "", cf: x.md && x.md.one || "", fd: x.fd && x.fd.one ? x.fd.at() : "" } : null; };
  const perRows = fs.length && L.some(x => x.sp.per) ? fs.map(f => { const v = L.map(x => at(x, f)), bt = best(v.map(y => y && y.t ? parseFloat(y.t.replace(/^[^\d]*/, "")) : null), true);
    return `<tr class="band"><th colspan="${n}" scope="colgroup">${fmtN(f)}mm</th></tr><tr>${v.map(y => y ? cell(esc(y.t || "–"), esc([y.cf && "CF " + y.cf, y.fd].filter(Boolean).join(" · ")), bt >= 0 && parseFloat((y.t || "").replace(/^[^\d]*/, "")) === bt) : cell("")).join("")}</tr>`; }).join("") : "";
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
  const brandOpts = `<option value=""${sel("brand", "")}>Any</option>` + [...bn.entries()].sort((a, b) => brandSort(a[0], b[0])).map(([b, n]) => `<option value="${esc(b)}"${sel("brand", b)}>${esc(b)} (${n})</option>`).join("");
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
const LN_MOUNTS = ["PL", "LPL", "EF", "RF", "E", "L", "M", "Z", "F", "X", "MFT", "G", "DL", "B4"];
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
  const body = kind === "section"
    ? `<h3 class="plain">New Camera List section</h3>
      <div class="row2"><div class="field"><label for="nh-name">Section name</label><input id="nh-name" name="name" maxlength="60" required placeholder=""></div>
      <div class="field"><label for="nh-pos">Place it</label><select id="nh-pos" name="pos">${sectionSlots("R|aks")}</select></div></div>
      <p class="hint">Shows in every production and in the Word, PDF and CSV exports. Drag lines into it, or type items in.</p>`
    : `<h3 class="plain">Add a category or subcategory</h3>
      <div class="field"><label for="nh-cat">Category</label><select id="nh-cat" name="cat">${catOptions(h, cid || "__new")}</select>
        <input id="nh-name" name="name" maxlength="60" placeholder="New category name" aria-label="New category name" ${cid ? "hidden" : ""}></div>
      <div id="nh-color" ${cid ? "hidden" : ""}>${swatchField({ id: "__new", custom: true }, "nh-col")}</div>
      <div class="field"><label for="nh-sub">Subcategory</label><input id="nh-sub" name="sub" maxlength="60" placeholder="Optional: leave empty for none"></div>
      <p class="hint">Then drag items onto it, or pick it in an item's Edit. It shows on the Camera List under its category's name.</p>`;
  showModal(`<form class="form dialog" id="newHeadForm" data-kind="${kind === "section" ? "section" : "cat"}" autocomplete="off">${body}
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Add</button></div></form>`);
  document.getElementById(kind === "section" || !cid ? "nh-name" : "nh-sub")?.focus();
}
function folderDialog(h, parent) {
  const inCat = !parent.includes("/");
  const pg = splitKey(parent)[2], where = inCat ? h.categories.find(c => c.id === parent)?.name : pg ? headLabel(h, parent, pg) : subByKey(h, parent)?.name;
  showModal(`<form class="form dialog" id="folderForm" data-parent="${esc(parent)}" autocomplete="off">
    <h3 class="plain">New folder in ${esc(where || "")}</h3>
    <div class="field"><label for="fd-name">Folder name</label><input id="fd-name" name="name" maxlength="60" required placeholder=""></div>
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

