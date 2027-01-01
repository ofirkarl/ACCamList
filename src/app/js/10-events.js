/* ---------- events ---------- */
function kidRef(p, ref) { const [lid, kid] = ref.split("|"); const l = p.items[lid]; const c = l && (l.children || []).find(k => k.id === kid); return { l, c }; }
/* the row he is working on is the reference (Ofir 29.12, via ACC Boss): whatever opens, closes, is added or saved, that row stays in
   front of him. A tap on a row (its editor, its menu, a sheet opened from it) makes it the working row; a tap anywhere else outside a
   sheet ends that. A render that keeps the scroll keeps the working row's top where it was; one above the toolbar (he had scrolled
   through a tall editor) comes back just under it; a row gone (removed) leaves the row above it in place, else the one below */
let workRow = null, rowLast = null;
const ROW_SEL = "#listSecs li.line[data-line], #tree li.item[data-row], .fav-list li.item[data-row]";
const rowSelOf = r => r.dataset.line ? `#listSecs li.line[data-line="${CSS.escape(r.dataset.line)}"]` : `${r.closest("#tree") ? "#tree" : ".fav-list"} li.item[data-row="${CSS.escape(r.dataset.row)}"]`;
function rowMark(el) { const r = el && el.closest && el.closest(ROW_SEL); if (r) workRow = rowSelOf(r); return !!r; }
function rowBefore() {
  if (!workRow || typeof document === "undefined" || !document.querySelector) return null;
  const el = document.querySelector(workRow); if (!el) return null;
  const all = [...document.querySelectorAll(ROW_SEL)].filter(x => x.getClientRects().length), i = all.indexOf(el);
  const near = [...all.slice(Math.max(0, i - 3), i).reverse(), ...all.slice(i + 1, i + 4)];   // the rows above it first, then below
  return [el, ...near].map((x, j) => ({ sel: rowSelOf(x), top: x.getBoundingClientRect().top, main: !j }));
}
function rowAfter(a) {
  if (!a) return;
  const roof = stickyBottom();
  for (const c of a) { const el = document.querySelector(c.sel); if (!el || !el.getClientRects().length) continue;
    const want = c.main && c.top < roof ? roof + 4 : c.top;   // scrolled past its top: back just under the toolbar
    rowTo(el, want); rowLast = { sel: c.sel, want, t: Date.now() }; return; }
}
function rowTo(el, want) { const d = el.getBoundingClientRect().top - want; if (Math.abs(d) < 0.5) return; const over = window.scrollY + d - (docH() - window.innerHeight); if (over > 0) holdHeight(over); window.scrollBy(0, d); }
/* the keyboard closing right after (the visible area grows, the browser may move the page): the row is put back where it was set */
if (typeof addEventListener === "function") { const again = () => { const L = rowLast; if (!L || Date.now() - L.t > 1200) return; const el = document.querySelector(L.sel); if (el) rowTo(el, L.want); };
  addEventListener("resize", again); if (typeof visualViewport !== "undefined" && visualViewport && visualViewport.addEventListener) visualViewport.addEventListener("resize", again); }
function rerenderKeepScroll() { const y = window.scrollY, h0 = docH(), a = rowBefore(); render(); const lost = h0 - docH(); if (lost > 0) holdHeight(lost); window.scrollTo(0, y); rowAfter(a); trimSpacer(); noBlank(); }
/* never an empty screen (Ofir 29.12): after a render that kept the scroll, if what is seen between the toolbar and the bottom bar is only
   the spacer that holds lost height, the page comes back to where its real content ends */
function noBlank() {
  if (typeof document === "undefined" || !document.getElementById) return; const s = document.getElementById("keepSpacer"); if (!s || !s.style || !(parseFloat(s.style.height) > 0)) return;
  const end = s.getBoundingClientRect().top; if (end > stickyBottom() + 48) return;   // real content still in view under the toolbar
  const y = Math.max(0, window.scrollY + end - window.innerHeight * 0.6); s.style.height = "0px"; window.scrollTo(0, y); trimSpacer();
}
/* Close all (Ofir 29.12): the page goes to its top, the spacer cleared; never where it was, which may be far below everything left */
function foldTop() { if (typeof document === "undefined") return; const s = document.getElementById && document.getElementById("keepSpacer"); if (s && s.style) s.style.height = "0px"; scrollHold = null; rowLast = null; window.scrollTo(0, 0); }
/* one heading closed with all inside it (its own Close all): its title just under the toolbar if it had gone above it, else it stays */
function headInView(sum) { if (!sum || !sum.getBoundingClientRect) return; const t = sum.getBoundingClientRect().top, roof = stickyBottom(); if (t < roof) window.scrollBy(0, t - roof); noBlank(); }
/* the sticky bar of the page shown (Add Gear's search row, the Camera List's tools): its bottom is where the list starts to be seen */
function stickyBottom() {
  if (typeof document === "undefined" || !document.querySelectorAll) return 0;
  let b = 0; for (const el of document.querySelectorAll(".bar, .tabpane .list-tools.lt-one")) { if (!el.getClientRects || !el.getClientRects().length) continue; const r = el.getBoundingClientRect(); if (r.bottom > b && r.top < 200) b = r.bottom; }
  return Math.max(0, b);
}
/* a whole-screen mode switch (edit mode on or off, Ofir 24.12): a row keeps one height in both modes; the row in the middle of what is
   seen stays where it was on the screen, and the bar with its pencil stays in place */
/* edit mode on or off (Ofir 24.12, M3, one model in both screens): the controls of the mode being left fade and settle 4px toward their
   edge (120ms); then the page is drawn in the other mode, anchored on the row in the middle of the screen, and its controls come in the same way (160ms), all
   together. Reduced motion (or no page, in the tests): at once */
let edT = 0;
function edToggle(flag) {
  const flip = () => { app[flag] = !app[flag]; if (flag === "editList" && !app.editList) app.editing = null; rerenderAnchored(); };
  const B = typeof document !== "undefined" && document.body;
  if (!B || typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) { flip(); return; }
  if (edT) return;   // one change at a time
  B.classList.remove("ed-in"); B.classList.add("ed-out");
  edT = setTimeout(() => { B.classList.remove("ed-out"); flip(); B.classList.add("ed-in"); edT = setTimeout(() => { edT = 0; B.classList.remove("ed-in"); }, 180); }, 120);
}
function rerenderAnchored() {
  if (typeof document === "undefined" || !document.querySelectorAll) { render(); return; }
  /* the row in the middle of what is seen of the list (Ofir 24.12: "stay exactly where I was"): where his eyes are, not the row just
     under the bar, which may be far from them; a floating (sticky) title never moves, so it is never the anchor */
  const top = stickyBottom(), nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), floor = nav && nav.getClientRects().length ? nav.getBoundingClientRect().top : window.innerHeight, mid = (top + floor) / 2;
  const sticky = el => typeof getComputedStyle === "function" && getComputedStyle(el).position === "sticky";
  // (when no row is in sight, a warning filling the screen, the nearest one off it: what lies between stays put too; never one in a closed heading)
  const shut = el => { const host = el.matches("summary") ? el.parentElement.parentElement : el; return !!(host && host.closest("details:not([open])")); };
  const rows = [...document.querySelectorAll("#tree li.item[data-row], #tree details[data-k] > summary, #listSecs li.line[data-line], #listSecs .section[data-sec] > h3")].filter(el => el.getBoundingClientRect().height && !sticky(el) && !shut(el));
  const dist = el => { const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom > mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid)); };
  const a = rows.reduce((m, el) => !m || dist(el) < dist(m) ? el : m, null);
  const key = a && (a.dataset.row ? `#tree li.item[data-row="${CSS.escape(a.dataset.row)}"]` : a.dataset.line ? `#listSecs li.line[data-line="${CSS.escape(a.dataset.line)}"]`
    : a.parentElement.dataset.k ? `#tree details[data-k="${CSS.escape(a.parentElement.dataset.k)}"] > summary` : `#listSecs .section[data-sec="${CSS.escape(a.parentElement.dataset.sec)}"] > h3`);
  const y0 = a ? a.getBoundingClientRect().top : 0, h0 = docH();
  scrollHold = null;   // this scroll is the app keeping the row in place
  render();
  const lost = h0 - docH(); if (lost > 0) holdHeight(lost);
  const b = key && document.querySelector(key);
  if (b) { const d = b.getBoundingClientRect().top - y0, over = window.scrollY + d - (docH() - window.innerHeight); if (over > 0) holdHeight(over); window.scrollBy(0, d); }   // near the page's end: room held below, so the browser can't pull it back
  trimSpacer(); noBlank();
}
/* a tap keeps the page where it was (Ofir 24.12): for a moment after it, a scroll the app or the browser makes on its own (a field
   brought into view as the keyboard opens) is undone; the finger or the wheel moving the page ends the hold at once */
let scrollHold = null;
function holdScroll(ms) { if (typeof window === "undefined" || !window.addEventListener) return; scrollHold = { y: window.scrollY, until: Date.now() + ms }; }
if (typeof window !== "undefined" && window.addEventListener) {
  const free = () => { scrollHold = null; };
  for (const ev of ["touchmove", "wheel"]) window.addEventListener(ev, free, { passive: true });
  window.addEventListener("keydown", e => { if (/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown| )$/.test(e.key) && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) free(); });
  window.addEventListener("scroll", () => { const h = scrollHold; if (!h) return; if (Date.now() > h.until) { scrollHold = null; return; } if (Math.abs(window.scrollY - h.y) > 0.5) window.scrollTo(0, h.y); }, { passive: true });
}
/* closing a heading near the end of the page: the page gets shorter than where it is scrolled to and the browser pulls it all
   down (audit 17.12). A spacer at the very bottom holds the lost height, so the heading stays under the finger; it melts away
   as the page is scrolled back up. */
const docH = () => typeof document !== "undefined" && document.documentElement ? document.documentElement.scrollHeight : 0;
function keepSpacer() { let s = document.getElementById("keepSpacer"); if (!s) { s = document.createElement("div"); s.id = "keepSpacer"; s.setAttribute("aria-hidden", "true"); document.body.appendChild(s); } return s; }
function holdHeight(px) { if (!(px > 0) || typeof document === "undefined" || !document.body || !document.body.appendChild) return; const s = keepSpacer(); if (!s.style) return; s.style.height = ((parseFloat(s.style.height) || 0) + px) + "px"; }
function trimSpacer() {
  if (typeof document === "undefined" || !document.getElementById) return; const s = document.getElementById("keepSpacer"); if (!s || !s.style) return;
  const h = parseFloat(s.style.height) || 0; if (!h) return;
  const base = docH() - h, need = window.scrollY + window.innerHeight - base; s.style.height = Math.max(0, Math.min(h, Math.ceil(need))) + "px";
}
if (typeof addEventListener === "function") { let nbT = 0; addEventListener("scroll", () => { trimSpacer(); clearTimeout(nbT); nbT = setTimeout(noBlank, 180); }, { passive: true }); }   // and once the page rests: never left facing only the spacer
/* press and hold (a production card): selecting starts, with that production selected (Ofir 23.12; the menu it opened is gone,
   its actions are in the selection's bar). Held on while selecting, it is selected too; the finger moved on drags what's selected */
const lp = { t: 0, h: 0, x: 0, y: 0, el: null, fired: false };
/* how it feels: a moment into the press the card sinks a little, as it is held; when selecting starts it springs back, with one soft tick */
const lpCard = el => el && el.closest && el.closest(".prod-card");
function lpRelease() { clearTimeout(lp.t); clearTimeout(lp.h); const c = lpCard(lp.el); if (c) c.classList.remove("lp-hold"); lp.el = null; }
function longPress(el) {
  const c = lpCard(el); if (c) { c.classList.remove("lp-hold"); replay(c, "lp-pop"); }
  buzz("hold");
  if (el.dataset.lp === "prod") selStart(el, el.dataset.pid || el.dataset.id);
}
function selStart(el, id) {
  if (!findProd(id)) return;
  const fresh = !app.sel; if (fresh) { app.sel = new Set(); }
  app.sel.add(id);
  hdHold(el);   // the finger's own element stays in the page while it is drawn again, or a phone stops sending the drag
  app.selIn = fresh; rerenderKeepScroll();   // the marks and the bar come in once (render clears selIn)
  hdArm(id, lp.x, lp.y);
}
/* dragging what's selected to the trash (Ofir 23.12): after the long press, the finger moved on lifts the selected productions as a
   stack under it, with their count; the trash floats up; let go on it and they're deleted, with Undo. Let go anywhere else and they
   go back. With less motion asked for, nothing flies: the stack just follows the finger */
const hd = { armed: false, on: false, x0: 0, y0: 0, x: 0, y: 0, ghost: null, ids: [] };
function hdHold(el) {
  let hold = document.getElementById("dragHold");
  if (!hold) { hold = document.createElement("div"); hold.id = "dragHold"; hold.setAttribute("aria-hidden", "true"); hold.style.cssText = "position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;"; document.body.appendChild(hold); }
  if (el && el.isConnected) { el.replaceWith(el.cloneNode(true)); hold.appendChild(el); }   // the element itself, out of the page drawn again (a copy keeps its place till then): touch events keep coming to it
}
function hdArm(id, x, y) { Object.assign(hd, { armed: true, on: false, x0: x, y0: y, x, y, ids: [] }); }
function hdStart() {
  hd.on = true; hd.ids = [...(app.sel || [])].filter(findProd);
  const cards = hd.ids.map(i => document.querySelector(`#view .prod-card[data-id="${CSS.escape(i)}"]`)).filter(Boolean);
  const first = cards[0], r = first ? first.getBoundingClientRect() : { left: 16, top: hd.y - 40, width: innerWidth - 32 };
  const g = document.createElement("div"); g.className = "hd-ghost"; g.style.width = Math.round(Math.min(r.width, innerWidth - 32) * .72) + "px";
  cards.slice(0, 3).reverse().forEach((c, k, all) => { const k2 = c.cloneNode(true); k2.removeAttribute("data-id"); k2.querySelectorAll("[data-act], [data-lp], [id]").forEach(x => { x.removeAttribute("data-act"); x.removeAttribute("data-lp"); x.removeAttribute("id"); }); k2.style.setProperty("--k", all.length - 1 - k); g.appendChild(k2); });
  g.insertAdjacentHTML("beforeend", `<span class="hd-badge">${hd.ids.length}</span>`);
  g.setAttribute("aria-hidden", "true"); document.body.appendChild(g); hd.ghost = g;
  cards.forEach(c => c.classList.add("lifted")); document.body.classList.add("is-dragging");
  trashShow(true); buzz("hold"); hdMove();
}
function hdMove() {
  const g = hd.ghost; if (!g) return;
  const w = g.offsetWidth, hh = g.firstElementChild ? g.firstElementChild.offsetHeight : 60;
  g.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, hd.x - w / 2)))}px, ${Math.round(Math.max(4, hd.y - hh - 28))}px)`;   // above the finger: the trash under it stays in sight
  g.classList.toggle("over", trashOver(hd.x, hd.y));
}
function hdEnd(drop) {
  const was = hd.on, over = was && drop && trashOver(hd.x, hd.y), ids = hd.ids;
  Object.assign(hd, { armed: false, on: false, ids: [] });
  document.getElementById("dragHold")?.remove();
  if (!was) return;
  const g = hd.ghost; hd.ghost = null; document.body.classList.remove("is-dragging");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (over && ids.length) {
    if (g && !calm) { g.classList.add("into"); setTimeout(() => g.remove(), 260); } else g?.remove();
    trashHide(); hdSwallow();
    const und = snapProds(ids), what = ids.length === 1 ? findProd(ids[0])?.name || "1 production" : `${ids.length} productions`;
    deleteProductions(ids); app.sel = null; rerenderKeepScroll(); buzz("hold"); undoable("Deleted", what, und);
    return;
  }
  g?.remove(); trashHide(); hdSwallow();
  document.querySelectorAll("#view .prod-card.lifted").forEach(c => c.classList.remove("lifted"));
}
function hdSwallow() { drag.until = Date.now() + 400; drag.ux = hd.x; drag.uy = hd.y; }   // the click that follows the drop
document.addEventListener("pointermove", e => {
  if (!hd.armed) return;
  if (e.pointerType === "mouse" && !(e.buttons & 1)) { hdEnd(false); return; }   // a mouse: only while its button is held
  hd.x = e.clientX; hd.y = e.clientY;
  if (!hd.on) { if (Math.hypot(hd.x - hd.x0, hd.y - hd.y0) < 8) return; hdStart(); }
  e.preventDefault(); hdMove();
}, { passive: false });
document.addEventListener("pointerup", () => { if (hd.armed) hdEnd(true); });
document.addEventListener("pointercancel", () => { if (hd.armed) hdEnd(false); });
document.addEventListener("touchmove", e => { if (hd.armed) e.preventDefault(); }, { passive: false });   // after the long press the finger drags, not the page
document.addEventListener("pointerdown", e => {
  lp.fired = false; lpRelease();
  const el = e.target.closest && e.target.closest("[data-lp]");
  if (!el || e.button > 0) return;
  lp.el = el; lp.x = e.clientX; lp.y = e.clientY;
  lp.h = setTimeout(() => { const c = lpCard(lp.el); if (c && lp.el === el) c.classList.add("lp-hold"); }, 120);   // not on a quick tap or the start of a scroll
  lp.t = setTimeout(() => { if (lp.el === el && el.isConnected) { lp.fired = true; lpRelease(); longPress(el); } }, 480);
});
document.addEventListener("pointermove", e => { if (lp.el && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) lpRelease(); });
for (const t of ["pointerup", "pointercancel", "scroll"]) document.addEventListener(t, lpRelease, true);
document.addEventListener("contextmenu", e => {
  const el = e.target.closest && e.target.closest("[data-lp]"); if (!el) return;
  e.preventDefault();
  if (!lp.fired) { clearTimeout(lp.t); lp.el = null; lp.fired = true; longPress(el); }
});
document.addEventListener("click", e => {
  if (lp.fired && e.target.closest && e.target.closest("[data-lp]")) { lp.fired = false; e.preventDefault(); return; }
  const b = e.target.closest("[data-act]");
  if (mcOpen && !(e.target.closest && e.target.closest(".mc-panel, [data-act='mc-open']"))) mcClose();
  if (txPop && !(e.target.closest && e.target.closest("#txPop, .q-sets"))) txClose();
  if (addMenuBtn && !(e.target.closest && e.target.closest(".add-menu, [data-act='add-menu']"))) addMenuClose();   // the "+"'s menu: a tap anywhere else closes it   // the wireless set's little drawer: a tap anywhere else closes it
  if (!b || b.disabled) return;
  const act = b.dataset.act, id = b.dataset.id, f = b.dataset.f;
  if (!rowMark(b) && !(addMenuBtn && b.closest(".add-menu") && rowMark(addMenuBtn)) && !b.closest("#modal, #undoBar, #toast, .add-menu, #txPop")) workRow = null;   // the working row: the one tapped in (or whose menu or sheet this is)
  if (addMenuBtn && act !== "reset-gear" && b.closest && b.closest(".add-menu")) addMenuClose(true);   // a choice in a menu closes it first (Clear list keeps it open for its second tap)
  buzz("tap");
  if (act === "mfr-toggle") {  // a manufacturer heading: close or open it (not when its drag handle was tapped)
    if (e.target.closest("[data-drag]")) return;
    const m = app.settings.closedBrands || (app.settings.closedBrands = {}), k = b.dataset.k;
    if (m[k]) delete m[k]; else m[k] = true;
    touchSettings(); rerenderKeepScroll();
    return;
  }
  if (act !== "modal-close" && b.closest && b.closest(".help-sheet")) closeModal();   // a tool's button in How it works: the sheet closes, then the tool opens
  const p = cur();
  switch (act) {
    case "home": closePreview(); closeModal(); app.view = "home"; app.pid = null; app.editing = null; app.dupFrom = null; app.lq = ""; app.fq = ""; app.lfq = ""; render(); window.scrollTo(0, 0); break;
    case "settings": if (app.view === "settings") { histPop(); break; } /* a second tap closes it: back to where you were */ closePreview(); closeModal(); app.setFrom = null; app.view = "settings"; app.adminSay = ""; render(); window.scrollTo(0, 0); adminCheck(false); break;
    case "theme": cycleTheme(); break;
    case "acct-in": if (b.dataset.ask) { try { localStorage.setItem(LS_ASKME, "1"); } catch (e) {} }   // from the sign-in screen: your details come next
      if (window.AC_AUTH) { if (window.AC_AUTH.emailIn) authSheet(!b.dataset.mail); else authGoogle(); } else toast("Connecting… try again in a moment."); break;
    case "acct-google": if (b.dataset.ask) { try { localStorage.setItem(LS_ASKME, "1"); } catch (e) {} } authGoogle(); break;
    case "mail-resend": mailResend(); break;
    case "mail-other": if (window.AC_AUTH) { stopMailWatch(); window.AC_AUTH.signOut(); } break;   // start over: back to the sign-in screen
    case "privacy": closeModal(); app.view = "privacy"; render(); window.scrollTo(0, 0); break;
    case "acct-del": acctDelDialog(); break;
    case "acct-del-go": acctDelete(b); break;
    case "acct-forgot": authForgot(); break;
    case "acct-out": if (!window.AC_AUTH) break;
      // signing out clears this phone's copy: not while a change is still on its way to the account
      // (unsent: also a change kept on this phone while the account couldn't be read, ACC Boss 29.12)
      if (dirty.size || timers.size || unsent.size || rfUnsent()) { for (const x of [...timers.keys()]) { clearTimeout(timers.get(x)); flush(x); } toast(signOutBlockText()); break; }
      // forms deleted from this account go from its server copy first (their Undo ends with the sign-out); then nothing of this
      // account stays readable on the phone: its lists, settings and forms' files go with it
      { const A = window.AC_AUTH; rfDropNow(5000).then(left => { if (left) { toast(signOutBlockText()); return; } wipeLocal().then(() => A.signOut()); }); } break;
    case "browse": { const hid = b.dataset.house; if (!houseById(hid)) break; closeModal(); app.settings.catHouse = hid; touchSettings();
      app.browseP = { id: "browse", browse: true, name: "", houseId: hid, items: {} }; app.view = "browse"; app.tab = "add"; app.q = ""; app.cat = "all"; render(); window.scrollTo(0, 0); break; }
    case "rules-open": closePreview(); closeModal(); app.rulesTo = b.dataset.to === "clash" ? "clash" : "pkg"; app.view = "rules"; render(); window.scrollTo(0, 0); break;
    case "browse-new": impState = null; app.formFor = null; app.dupFrom = null; app.formHouse = b.dataset.house; app.view = "form"; render(); app.formHouse = ""; window.scrollTo(0, 0); document.getElementById("f-name")?.focus(); break;
    case "new": impState = null; app.formFor = null; app.dupFrom = null; app.view = "form"; render(); window.scrollTo(0, 0); break;   // no focus on the name: the rental house comes first (Ofir, 17.12)
    case "open": {
      const keep = b.dataset.keep === "1" && app.pid === id;
      app.pid = id; app.view = "production"; app.editing = null; app.dupFrom = null; app.setFrom = null;
      if (!keep) { app.editCat = false; app.editList = false; app.tab = totals(cur() || { items: {} }).lines ? "list" : "add"; app.q = ""; app.lq = ""; app.fq = ""; app.cat = "all"; }
      render(); window.scrollTo(0, 0); break;
    }
    case "edit": app.formFor = app.pid; app.dupFrom = null; app.view = "form"; render(); window.scrollTo(0, 0); break;
    case "pick-house": {
      const wrap = document.getElementById("housePick");
      wrap.dataset.value = b.dataset.house;
      wrap.querySelectorAll(".house-opt").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      houseTheme(b.dataset.house);
      const err = document.getElementById("houseErr"); if (err) err.hidden = true;
      impHouse(b.dataset.house);
      break;
    }
    case "imp-open": impOpen(); break;
    case "imp-read": impRead(); break;
    case "imp-mic": impMic(); break;
    case "imp-lang": impLang(b); break;
    case "imp-back": if (impState && impState.cv) { impState = null; cpfRender(); } else impOpen(); break;   // a copied list's check: Back is to the Copy sheet
    case "cpf-dir": if (app.cpf) { app.cpf.dir = b.dataset.v === "to" ? "to" : ""; cpfRender(); } break;   // Copy from | Copy to
    case "cv-pick": cvPick(b.dataset.id); break;
    case "cv-house": cvHouseTap(b); break;
    case "cv-tgt": cvTgt(b.dataset.v); break;
    case "cv-new": cvNew(); break;
    case "imp-use": impUse(); break;
    case "imp-split": impSplit(+b.dataset.i); break;
    case "imp-kid-own": impSplit(+b.dataset.i, +b.dataset.k); break;
    case "imp-kid-x": impKidX(+b.dataset.i, +b.dataset.k); break;
    case "imp-nm": impNm(+b.dataset.i); break;
    case "imp-nb": impNb(+b.dataset.i); break;
    case "imp-og": impOg(); break;
    case "imp-fold": impFoldToggle(b); break;
    case "imp-gr": impGrTap(b); break;
    case "imp-tx": impTxOpen(b); break;
    case "imp-txs": impTxStep(b); break;
    case "imp-gr-all": impGrTap(b, true); break;
    case "imp-og-back": impOgBack(); break;
    case "imp-dec": case "imp-inc": impStep(b, act === "imp-inc" ? 1 : -1); break;
    /* the production's details panel under its name */
    case "pinfo": {
      const on = !app.open.has("prodfacts");
      if (on) app.open.add("prodfacts"); else app.open.delete("prodfacts");
      document.getElementById("pinfo")?.classList.toggle("open", on);
      document.querySelectorAll('[data-act="pinfo"]').forEach(x => x.setAttribute("aria-expanded", String(on)));
      break;
    }
    /* home: press-and-hold menu and selecting several */
    case "pm-savelist": { const x = findProd(id); if (!x) break; closeModal(); app.sel = null; rerenderKeepScroll(); app.saveFor = x.id; saveListDialog(x); break; }   // a whole list, from the selection's bar (Ofir 22.12, 23.12)
    case "pm-star": { const x = findProd(id); if (!x) break; if (x.star) delete x.star; else x.star = true; touch(x); render(); break; }
    case "pm-edit": closeModal(); app.pid = id; app.formFor = id; app.dupFrom = null; app.view = "form"; render(); window.scrollTo(0, 0); break;
    case "cam-open": app.camOpen = p.id; app.camAnim = true; rerenderKeepScroll(); app.camAnim = false; break;   // the button opens into the cameras: A and +
    case "cam-close": app.camOpen = null; rerenderKeepScroll(); break;
    case "cam-sw": if (id !== camActive(p)) { camSwitch(p, id); rerenderKeepScroll(); toast(`Camera ${id} list`); } break;
    case "cam-add": {
      // two buttons share the name: the Cameras page's + (a card, made only when a camera is picked), and a production's + (a list for camera B)
      if (app.view === "cams") { if (camNewStart(p, !!b.dataset.u)) camPicker("cam"); break; }
      const r = camAddStart(p); if (!r) { toast("Up to 8 cameras."); break; } if (r === "empty") { rerenderKeepScroll(); toast(`Camera ${camActive(p)}: an empty list. Add its gear from Add Gear.`); } break; }   // with a sheet, nothing changes until its buttons (Ofir 29.12)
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
      const rows = [...m.querySelectorAll(".ck-row")].filter(r => r.querySelector("input[type=checkbox]").checked).map(r => ({ id: r.dataset.id, qty: Math.max(1, Math.min(99, +r.querySelector("input[type=number]").value || 1)) }));
      const k = camAddKeep(p, m.dataset.from, rows); closeModal(); if (!k) break; rerenderKeepScroll(); toast(`Camera ${k}: ready to edit`); break;
    }
    case "ck-skip": { const k = camAddGo(p); closeModal(); if (!k) break; rerenderKeepScroll(); toast(`Camera ${k}: an empty list`); break; }
    case "unit-sw": if (findProd(id) && id !== app.pid) { app.pid = id; app.editing = null; rerenderKeepScroll(); toast(findProd(id).mainOf ? "2nd Unit list" : "Main Unit list"); } break;
    case "cpf-open": if (addMenuBtn) addMenuClose(true); cpfOpen(cur(), b.dataset.from || ""); break;   // (from the Lists menu too)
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
    case "help": closePreview(); closeModal(); app.view = "help"; render(); window.scrollTo(0, 0); break;
    case "ios-help": iosSheet(); break;
    case "help-sheet": helpSheet(id); break;
    case "ios-done": app.settings.iosHint = b.dataset.v === "added" ? "added" : "later"; touchSettings(); closeModal(); break;
    case "ios-copy": { const u = location.origin + location.pathname; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast("Address copied. Paste it in Safari."), () => toast(u)); break; }
    case "favs": closeModal(); app.view = "favs"; app.openList = null; app.fq = ""; render(); window.scrollTo(0, 0); break;
    case "fav-house": if (app.settings.favHouse !== b.dataset.house) { app.settings.favHouse = b.dataset.house; touchSettings(); app.openList = null; render(); } break;
    case "list-start": {  // a saved list, outside a production: a new production of its rental house, started from it
      const L = savedLists().find(x => x.id === id); if (!L) break;
      closeModal(); impState = null; app.formFor = null; app.dupFrom = null; app.formHouse = L.houseId; app.view = "form"; render(); app.formHouse = "";
      const st = document.getElementById("f-startlist"); if (st) { st.value = L.id; impPrev = L.id; const w = st.closest(".nsel"); if (w) nselSync(w); }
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
    case "cam-set": { const c = app.camPend ? camNewKeep(p) : camSel(p); if (!c) { closeModal(); break; } camSetVal(p, c, b.dataset.k, b.dataset.v); camSave(p); closeModal(); rerenderKeepScroll(); break; }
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
    case "lensfind": closeModal(); app.lensFrom = null; fin().more = {}; lf.cur = null; lf.pv = null; app.view = "lensfind"; window.scrollTo(0, 0); render(); break;
    /* Find a lens: Filter opens and closes its sheet over the list; a lens opens its card; a word ticks and unticks */
    case "lf-filter": if (document.getElementById("lfDrop")) lfClose(); else lfOpen(); break;
    case "lf-lens": { lf.pv = id; lfPaint(); const x = lfLenses(houseById(cur().houseId)).find(y => y.id === id); if (x) { lf.drive = "list"; lf.cur = lfMarkOf([...document.querySelectorAll("#lfTrack .lf-tk")].map(t => +t.dataset.mm), x.k); lfGoRuler(lf.cur, true); setTimeout(() => { lf.drive = null; }, 900); } lfSheet(id); break; }
    case "lf-w": { const s = fin(), k = b.dataset.k, v = b.dataset.val, a = finList(s[k]), i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); s[k] = a.join("|"); s.more = {}; lf.pv = null; lfPaint(); lfRefocus(); break; }
    case "lf-reset": { const s = fin(); Object.assign(s, { t: "", set: "", kind: "", mount: "", brand: "", cov: "", covOnly: false, cfOn: false, more: {} }); lf.pv = null; lfPaint(); lfRefocus(); break; }
    case "lf-clearlens": lf.pv = null; lfPaint(); break;
    case "lens-house": if (app.settings.lensHouse !== b.dataset.house) { app.settings.lensHouse = b.dataset.house; touchSettings(); fin().more = {}; render(); } break;
    case "catalogs": { const hid = houseById(app.settings.catHouse) ? app.settings.catHouse : HOUSES[0].id; app.browseP = { id: "browse", browse: true, name: "", houseId: hid, items: {} }; app.view = "browse"; app.tab = "add"; app.q = ""; app.cat = "all"; render(); window.scrollTo(0, 0); break; }
    case "arch-toggle": app.archOpen = !app.archOpen; rerenderKeepScroll(); break;
    case "sel-arch": {   // to the Archive, or back from it: each selected one, with Undo
      const xs = [...(app.sel || [])].map(findProd).filter(Boolean); if (!xs.length) break;
      const was = xs.map(x => [x, x.arch]), to = app.view === "archive" ? "off" : "on";
      xs.forEach(x => { x.arch = to; touch(x); }); app.sel = null; render();
      undoable(to === "on" ? "Archived" : "Restored", xs.length === 1 ? `“${xs[0].name || "production"}”` : `${xs.length} productions`, () => { for (const [x, a] of was) { if (a === undefined) delete x.arch; else x.arch = a; touch(x); } render(); });
      break;
    }
    case "fav-tab": app.openList = null; app.favTab = b.dataset.v === "lists" ? "lists" : "items"; rerenderKeepScroll(); break;
    case "list-save": app.saveFor = null; if (addMenuBtn) addMenuClose(true); saveListDialog(p); break;   // (from the Lists menu)
    case "list-edit": editListDialog(id); break;
    case "list-open": app.openList = id; rerenderKeepScroll(); window.scrollTo(0, 0); break;
    case "list-back": app.openList = null; rerenderKeepScroll(); break;
    case "fav-cat": { const k = "favx/" + b.dataset.k; if (app.open.has(k)) app.open.delete(k); else app.open.add(k); rerenderKeepScroll(); break; }
    case "fav-all": { const open = b.dataset.open === "1", f2 = favoritesFor(p); for (const k of [...new Set(f2.starred.map(e => e.c.id)), "custom"]) { if (open) app.open.delete("favx/" + k); else app.open.add("favx/" + k); } if (open) rerenderKeepScroll(); else { render(); foldTop(); } break; }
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
      if (ids.length === 1) { startDuplicate(ids[0]); break; }   // one: its details first, as a new production
      for (const sid of ids) { const src = findProd(sid); if (src) dupWithUnit(src, { name: (src.name || "Production") + " (copy)" }); }
      app.sel = null; rerenderKeepScroll(); toast(`Duplicated ${ids.length} production${ids.length === 1 ? "" : "s"}`);
      break;
    }
    case "sel-del": {
      const ids = [...(app.sel || [])]; if (!ids.length) break;
      const w = b.querySelector("span") || b;   // its word, in the same box (nothing moves)
      if (!b.classList.contains("armed")) { b.classList.add("armed"); w.textContent = "Tap again"; setTimeout(() => { if (b.isConnected) { b.classList.remove("armed"); w.textContent = "Delete"; } }, 4000); break; }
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
      for (const s of allSections(cur())) { if (open) app.open.delete("secx/" + s.id); else app.open.add("secx/" + s.id); }
      if (open) rerenderKeepScroll(); else { render(); foldTop(); } break;
    }
    /* catalog: all subcategories of one category; every category and subcategory */
    case "deep-all": { e.preventDefault(); const d = b.closest("details"); if (d) { const op = b.dataset.open === "1", k = d.dataset.k; deepSet(d, op, false); if (!op) headInView((k && document.querySelector(`#tree details[data-k="${CSS.escape(k)}"] > summary`)) || d.querySelector(":scope > summary")); } break; }   // a category or a subcategory: all of it, to the last folder
    case "tree-all": { const open = b.dataset.open === "1", tree = document.getElementById("tree"); if (!tree) break;
      deepSet(tree, open, false); if (!open) foldTop();
      break; }
    /* catalog: open or close everything inside a subcategory */
    case "sub-all": {
      const sub = b.closest("details.sub"); if (!sub) break;
      const open = b.dataset.open === "1", m = app.settings.closedBrands || (app.settings.closedBrands = {});
      sub.querySelectorAll("details[data-k]").forEach(d => { if (open) app.open.add(d.dataset.k); else app.open.delete(d.dataset.k); });
      sub.querySelectorAll("li.mfr-head[data-k]").forEach(li => { if (open) delete m[li.dataset.k]; else m[li.dataset.k] = true; });
      const sk = sub.dataset.k; touchSettings(); rerenderKeepScroll(); if (!open) headInView(sk && document.querySelector(`#tree details[data-k="${CSS.escape(sk)}"] > summary`)); break;
    }
    case "ln-rep": repOpen(id); break;   // the line editor's ⋯ (Ofir 28.12)
    case "ln-mov": movOpen(id); break;
    case "rep-to": repTo(id); break;
    case "rep-sum": repApply(id); break;
    case "rep-typed": if (rep && rep.q.trim()) repApply(rep.q.trim(), true); break;
    case "mov-to": movTo(b.dataset.id, b.dataset.sec, b.dataset.u === "1"); break;
    case "dup-line": {
      const l = p.items[id]; if (!l) break;
      const e0 = ITEM.get(id), nid = uid("custom-"), c = JSON.parse(JSON.stringify(l));
      Object.assign(c, { custom: true, added: Date.now(), sku: l.sku || (e0 && e0.it.sku) || "", brand: l.brand || "", auto: 0, url: l.url || (e0 && e0.it.url) || "" });
      delete c.autoWhy; delete c.orig; delete c.pos;
      (c.children || []).forEach(k => { k.id = uid("k"); });
      p.items[nid] = c; moveLine(p, nid, lineSec(p, id, l), id, true);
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
      if (addMenuBtn) addMenuClose(true);   // (from the bar's menu)
      rerenderKeepScroll(); undoable("Cleared", "the list", () => { lp.items = JSON.parse(it); lp.clashOk = JSON.parse(ck); if (dv != null) lp.docVer = dv; if (dg != null) lp.docSig = dg; touch(lp); rerenderKeepScroll(); });
      break;
    }
    case "dup": startDuplicate(id || app.pid); break;
    case "tab": if (app.tab === b.dataset.tab) { window.scrollTo({ top: 0, behavior: "smooth" }); break; }  // tapping the page you're on goes to its top
      { const to = SWIPE_TABS.find(([k]) => k === b.dataset.tab), here = swHere(), there = SWIPE_TABS.indexOf(to);
        if (to && here >= 0 && !swCalm() && !app.sel) { swGhost(there > here ? 1 : -1, to); if (sw.ghost) { swMove(0, "none", sw.side); requestAnimationFrame(() => swGo(to, there > here ? 1 : -1)); break; } }
        tabSave(); app.tab = b.dataset.tab; app.editing = null; render(); window.scrollTo(0, tabSaved(app.tab, app.mcMode)); break; }
    /* Add Gear's lens button (and its "on a ruler" banner): the one Find a lens page, on this list's house (Ofir, 18.12) */
    case "fin-open": { const s = fin(); s.more = {}; lf.pv = null; lf.cur = b.dataset.mm ? numIn(b.dataset.mm) || null : null;
      if (b.dataset.mm) Object.assign(s, { t: b.dataset.t || "", set: "", kind: "", mount: "", cov: "", covOnly: false, brand: "", cfOn: false });
      app.lensFrom = p; closeModal(); app.view = "lensfind"; window.scrollTo(0, 0); render(); break; }
    case "lf-add": { const q = cur(); if (!q || q.browse || !ITEM.has(id)) break; const n = (q.items[id] ? lineQty(q.items[id]) : 0) + 1; setQty(q, id, n); touch(q);
      b.innerHTML = lfAddTxt(n); buzz("tick"); toast("Added to the list"); break; }
    case "fin-cmp": { const a = finCmp(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else { if (a.length >= 6) { toast("Six at a time: take one out first."); break; } a.push(id); }
      document.querySelectorAll(`.f-cmp[data-id="${CSS.escape(id)}"]`).forEach(x => x.setAttribute("aria-pressed", String(a.includes(id))));
      const bar = document.getElementById("fCmpBar"), html = cmpBarHtml(); if (bar) { if (html) bar.outerHTML = html; else bar.remove(); } else if (html) document.getElementById("fRes")?.insertAdjacentHTML("afterend", html); break; }
    case "fin-cmp-clear": fin().cmp = []; document.querySelectorAll('.f-cmp[aria-pressed="true"]').forEach(x => x.setAttribute("aria-pressed", "false")); document.getElementById("fCmpBar")?.remove(); break;
    case "fin-cmp-open": finCmpSheet(); break;
    case "fin-cmp-del": { const a = finCmp(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); finCmpSheet(); rerenderKeepScroll(); break; }
    case "fin-cmp-add": { const q = cur(); if (!q || !ITEM.has(id)) break; setQty(q, id, (q.items[id] ? lineQty(q.items[id]) : 0) + 1); touch(q); const m2 = document.getElementById("modal"); if (m2 && !m2.querySelector(".fc-sheet")) break; finCmpSheet(); rerenderKeepScroll(); toast("Added to the list"); break; }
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
    // Compare: a page of its own (Ofir 31.12); the calculator's place is kept, and back returns to it through the app's history
    case "mc-cmp": if (p) { mcOpen = null; closeModal(); app.editCmp = false; app.view = "mccmp"; render(); window.scrollTo(0, 0); } break;
    case "mcc-fold": mccFold(b); break;   // Compare: a row's title bar folds or opens it, for every camera
    case "mcc-grip": toast("Drag to move this row"); break;
    case "mcc-edit": edToggle("editCmp"); break;   // the pencil: the rows' grips, as Add Gear's and the Camera List's
    case "mcc-reset": delete app.settings.mccOrder; touchSettings(); rerenderKeepScroll(); break;   // the calculator's order again; folded rows stay folded
    case "mcc-go": { const k = b.dataset.k; histPop(); const go = () => { const c = document.getElementById("mc-" + k); if (c && app.view === "mcalc") c.scrollIntoView({ block: "start" }); }; go(); queueMicrotask(go); break; }   // a camera's name: back to its card (after histPop's own second scroll)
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
    case "undo": { const fn = undoFn; workRow = undoRow; hideUndo(); if (fn) fn(); break; }
    /* editing the catalog and headings */
    case "cat-editmode": edToggle("editCat"); break;
    case "list-editmode": edToggle("editList"); break;
    case "sb-cancel": { const bar = b.closest(".sbar"); if (bar) sbarClose(bar); break; }
    case "sel-clear": selClear(); break;
    case "sel-done": selDone(); break;
    case "list-bycat": { const m = mainOf(p); if (!m) break; m.byCat = true; touch(m); rerenderKeepScroll(); undoable("Laid out", "by Add Gear's categories", () => { delete m.byCat; touch(m); rerenderKeepScroll(); }); break; }
    case "cat-edit": catEditDialog(houseById(p.houseId), id); break;
    case "note": noteDialog(id); break;
    case "note-clear": setNote(id, ""); closeModal(); rerenderKeepScroll(); toast("Note deleted"); break;
    case "rename-mfr": e.preventDefault(); mfrDialog(houseById(p.houseId), b.dataset.k, b.dataset.b); break;
    case "add-menu": if (addMenuBtn === b) addMenuClose(true); else addMenuOpen(b); break;
    case "qa-tg": { const row = b.closest(".qa"); if (!row.classList.contains("open")) qaOpen(row); else if (row.classList.contains("field")) qaBack(row); else qaClose(); break; }   // the Camera List's add row
    case "qa-w": qaField(b.closest(".qa"), b.dataset.t); break;
    case "qa-pick": qaPick(); break;
    case "qa-to": qaTo(b.dataset.id); break;
    case "new-folder": addMenuClose(true); folderDialog(houseById(p.houseId), b.dataset.k); break;   // from the "+"'s menu: the focus is back on the "+", so the dialog returns it there
    case "new-item": addMenuClose(true); catEditDialog(houseById(p.houseId), null, b.dataset.k); break;
    case "cat-item-remove": {
      if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Tap again to remove"; break; }
      const h = houseById(p.houseId), name = ITEM.get(id)?.it.name || "";
      removeCatItem(h, id); closeModal(); rerenderKeepScroll(); toast(`Removed ${name}. To bring it back: Settings › Catalog › ${h.name} removed.`);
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
      else deleteCustom(houseById(p.houseId), b.dataset.k);
      closeModal(); rerenderKeepScroll(); toast("Deleted");
      break;
    }
    case "head-reset": setHead(b.dataset.scope, p ? houseById(p.houseId) : null, b.dataset.k, ""); closeModal(); rerenderKeepScroll(); break;
    /* modal */
    case "modal-close": closeModal(); break;
    case "apk-later": try { localStorage.setItem(LS_APK_LATER, JSON.stringify({ v: +b.dataset.v, at: Date.now() })); } catch (e) {} closeModal(); break;
    case "apk-update": closeModal(); location.href = apkUpdateUrl(); break;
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
    case "share-to": closeModal(); shareApp(b.dataset.os); break;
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
    case "move-off": moveCard.off = true; rerenderKeepScroll(); break;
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
    case "ad-lens-copy": { const L = adLenses(app.adminData), t = "Lenses to complete (AC CamList):\n" + L.map(x => `- ${(houseById(x.h) || {}).name || x.h} · ${x.n} · missing: ${x.m}`).join("\n");
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(`${L.length} lens${L.length === 1 ? "" : "es"} copied: paste them into a chat with Claude`), () => toast("Copying didn't work here")); break; }
    case "ad-all": { const all = (Array.isArray(app.adminData) ? app.adminData : []).map(u => u.uid).filter(Boolean); app.settings.adminSel = all; touchSettings(); buzz("tick"); rerenderKeepScroll(); break; }
    case "ad-clear": app.settings.adminSel = []; touchSettings(); rerenderKeepScroll(); break;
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
      paperRedraw(p);
      break;
    }
    case "pv-cam": {   // the camera to see, or every camera in one document
      if (id === "all") app.settings.pvAllCams = true; else { app.settings.pvAllCams = false; camSwitch(p, id); }
      touchSettings(); pvRepaint(p); fitPreview();
      document.querySelectorAll('#preview [data-act="pv-cam"]').forEach(x => x.setAttribute("aria-pressed", String(app.settings.pvAllCams ? x.dataset.id === "all" : x.dataset.id === camActive(p))));
      const h = document.querySelector("#preview .pv-bar .hint"); if (h) h.textContent = pvMeta(p); break;
    }
    case "pv-unit":
      if (id === "both") { if (!bothOn(p)) { app.settings.pvBoth = true; touchSettings(); pvRepaint(p); fitPreview(); document.querySelectorAll('#preview [data-act="pv-unit"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.id === "both"))); const h = document.querySelector("#preview .pv-bar .hint"); if (h) h.textContent = pvMeta(p); } break; }
      if (bothOn(p)) { app.settings.pvBoth = false; touchSettings(); if (id === app.pid) { pvRepaint(p); fitPreview(); document.querySelectorAll('#preview [data-act="pv-unit"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.id === id))); const h = document.querySelector("#preview .pv-bar .hint"); if (h) h.textContent = pvMeta(p); break; } }
      if (findProd(id) && id !== app.pid) { const dir = findProd(id).mainOf ? 1 : -1; app.pid = id; app.editing = null; render(); swapPreview(cur(), dir); } break;
    case "preview-layout": {
      app.settings.exportLayout = b.dataset.v === "table" ? "table" : "clean"; touchSettings();
      document.querySelectorAll('[data-act="preview-layout"]').forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      paperRedraw(p);
      break;
    }
  }
});
// Enter in the production form's DP goes on to the prep day, not to the note below (Ofir, 18.12)
document.addEventListener("keydown", e => { if (e.key !== "Enter" || !e.target || !["f-dp"].includes(e.target.id)) return;
  e.preventDefault(); e.target.blur(); document.getElementById("f-prepbtn")?.click(); });
// the phone keyboard's Next can move on by itself, past the date buttons to the next text box: send that on to the prep day too
document.addEventListener("focusin", e => { const from = e.relatedTarget; if (!from || !["f-dp"].includes(from.id) || !e.target || e.target.closest?.("#acEdit")) return;
  if (!document.getElementById("prodForm")?.contains(e.target) || !e.target.matches?.("input, textarea, [contenteditable=\"true\"]")) return;
  e.target.blur?.(); document.getElementById("f-prepbtn")?.click(); });
/* the search bar (Ofir 24.12, S2): focusing the field stretches it over the bar's buttons to Cancel (250ms, an iOS-like ease-out with no
   overshoot); Cancel or Escape empties it and folds it back (180ms), and so does leaving it empty. Only the field's width changes, inside the
   bar: the bar's height and everything under it stay. Reduced motion: at once (the CSS) */
function sbarOpen(bar) { const c = bar.querySelector(".sb-cancel"); if (c) bar.style.setProperty("--sbc", c.offsetWidth + "px"); bar.classList.add("open"); }
function sbarClose(bar) {
  const inp = bar.querySelector("input");
  if (inp && inp.value) { inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); }
  bar.classList.remove("open"); if (inp && document.activeElement === inp) inp.blur();
}
const sbarIn = t => t && t.matches && t.matches(".sbar > .search input") ? t.closest(".sbar") : null;
document.addEventListener("focusin", e => { const bar = sbarIn(e.target); if (bar) { holdScroll(900); sbarOpen(bar); } });   // the page stays where it was while the keyboard opens
document.addEventListener("focusout", e => { const bar = sbarIn(e.target); if (bar && !e.target.value.trim()) bar.classList.remove("open"); });
document.addEventListener("pointerdown", e => { if (e.target && e.target.closest && e.target.closest(".sb-cancel")) e.preventDefault(); });   // the field keeps focus until Cancel has done its work
document.addEventListener("keydown", e => { const bar = e.key === "Escape" && sbarIn(e.target); if (bar) { e.preventDefault(); e.stopImmediatePropagation(); sbarClose(bar); } }, true);
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && e.target.id === "pc-add") { e.preventDefault(); pcAdd(); return; } if (e.key === "Enter" && e.target && e.target.id === "nt-add") { e.preventDefault(); ntTodoAdd(); return; } if (e.key === "Enter" && e.target && (e.target.id === "lc-add" || e.target.id === "lc-addcf")) { e.preventDefault(); document.querySelector('[data-act="lc-add"]')?.click(); return; } if (e.key !== "Escape") return; if (document.getElementById("modal")) closeModal(); else closePreview(); });
document.addEventListener("click", e => {
  const sm = e.target && e.target.closest && e.target.closest("summary"), d = sm && sm.parentElement;
  if (d && d.open && d.matches && d.matches("details") && !e.target.closest("button, a, input")) holdHeight(d.offsetHeight - sm.offsetHeight);
}, true);
document.addEventListener("toggle", e => {
  subBackInView(e.target); trimSpacer();
  const k = e.target && e.target.dataset && e.target.dataset.k;
  if (!k || app.q.trim()) return;
  if (e.target.open) app.open.add(k); else app.open.delete(k);
  if (e.target.closest && e.target.closest("#tree")) allTogSoon();
}, true);
/* a sub-category closed from its floating title (the page was deep in its items): the page comes back to where it starts,
   its title right under the top bar, so what follows it is in view and nothing jumps out of sight */
function subBackInView(d) {
  if (!d || d.open || !d.matches || !d.matches("#tree details.sub")) return;
  const s = d.querySelector(":scope > summary"); if (!s) return;
  const top = s.getBoundingClientRect().top, roof = barH();
  if (top < roof) window.scrollBy(0, top - roof);
}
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
  // the search waits for a pause in the typing (a long catalog is drawn again on each search), so the keys never lag
  if (t.id === "q") { app.q = t.value; clearTimeout(qT); qT = setTimeout(() => { const tr = document.getElementById("tree"), cp = cur(); if (tr && cp) tr.innerHTML = treeHtml(cp, houseById(cp.houseId)); }, Q_WAIT); return; }
  if (t.id === "lq") { app.lq = t.value; clearTimeout(qT); qT = setTimeout(applyListFilter, Q_WAIT); return; }
  if (t.id === "fq") { app.fq = t.value; applyFavFilter(); return; }
  if (t.id === "lfq") { lfSearch(t.value); return; }   // Find a lens: the free search (Ofir 23.12)
  if (t.dataset && t.dataset.pkfind) { pkFind(t.dataset.pkfind, t.value); return; }
  if (t.dataset && (t.dataset.impNote !== undefined || t.dataset.impNm !== undefined) && impEdit(t)) return;   // a note or a name in Check the import, kept as it is typed
  if (!p) return;
  if (t.dataset.note) { const l = p.items[t.dataset.note]; if (l) { l.note = t.value.slice(0, 200); touch(p); } return; }
  if (t.dataset.ename) { const l = p.items[t.dataset.ename]; if (l) { l.name = t.value.slice(0, 160) || l.orig || l.name; touch(p); } return; }
  if (t.dataset.kname) { const { c } = kidRef(p, t.dataset.kname); if (c) { c.name = t.value.slice(0, 120); touch(p); } return; }
});
document.addEventListener("change", e => {
  if (e.target && e.target.id === "f-startlist") { impStartPick(e.target); return; }
  if (e.target && e.target.id === "imp-file") { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) impFile(f); return; }
  if (e.target && e.target.dataset && impEdit(e.target)) return;
  if (e.target && e.target.dataset && e.target.dataset.rfimport) { const f = e.target.files && e.target.files[0], pid = e.target.dataset.rfimport; e.target.value = ""; if (f) { closeModal(); rfImport(f, pid); } return; }
  if (e.target && e.target.id === "rf-to") { rfRepHint(); return; }
  if (e.target && e.target.id === "lfOnly") { const s = fin(); s.covOnly = e.target.checked && !!s.cov; s.more = {}; lf.pv = null; lfPaint(); lfRefocus(); return; }   // Find a lens: Covers, only this format (Ofir 28.12)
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
    f.elements.sub.placeholder = "Optional: leave empty for none";
    if (isNew) f.elements.name.focus(); else f.elements.sub.focus();
    return;
  }
  if (t.dataset.rqty) { const r = app.settings.rules.find(x => x.id === t.dataset.rqty); if (r) { r.qty = Math.max(0, Math.min(99, parseInt(t.value, 10) || 0)); touchSettings(); } return; }
  if (t.name === "theme" && t.type === "radio") { setTheme(t.value); return; }
  if (t.dataset.rec && p) { const k = t.dataset.rec, v = t.value; recApply(p, t.dataset.id, (l, e) => recSet(l, e, p, k, v)); return; }
  if (t.name === "readers" && t.type === "checkbox") { app.settings.readers = t.checked; touchSettings(); for (const q of app.productions) { applyDefaults(q); touch(q); } toast(t.checked ? "Card readers added to your lists" : "Card readers taken off your lists"); return; }
  if (t.dataset && t.dataset.pksub !== undefined) { dd.sub = dd.sub || {}; dd.sub[t.dataset.pksub] = t.checked; const q = document.getElementById("rd-q-" + t.dataset.pksub); if (!t.checked && q && +q.value < 1) { q.value = 1; dd.q[t.dataset.pksub] = 1; } return; }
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
    const p = cur(), n = f.elements.n.value.trim().slice(0, 60), c = p && (!n ? null : app.camPend ? camNewKeep(p) : camSel(p));
    if (c && n) { c.id = ""; c.name = n; c.rec = {}; camSave(p); }
    closeModal(); rerenderKeepScroll(); return;
  }
  if (f.id === "authForm") { authEmail(f, e.submitter && e.submitter.value === "up" ? "up" : "in"); return; }
  if (f.id === "meAskForm") {
    const nm = f.elements.name.value.trim().slice(0, 80); if (!nm) { f.elements.name.focus(); return; }
    app.settings.me = { ...(app.settings.me || {}), name: nm, phone: f.elements.phone.value.trim().slice(0, 30) }; app.settings.meFromGoogle = true; touchSettings();
    closeModal(); buzz("done"); if (app.view === "home" || app.view === "settings") render(); return;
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
        [cid, skey] = ensureCategory(h, name, sub, sectionByName(h, [sub, name]));
        const nc = h.categories.find(c => c.id === cid); if (nc && !existed) setCatColor(nc, pickedColor(f));
      } else {
        cid = v.cat;
        if (!sub) {   // a subcategory isn't needed: the category opens, ready for items and folders (Ofir, 2.12)
          app.open.add(cid);
          closeModal(); rerenderKeepScroll();
          document.querySelector(`#tree details.cat[data-k="${CSS.escape(cid)}"]`)?.scrollIntoView({ block: "start" }); window.scrollBy(0, -barH() - 8);
          toast(`${h.categories.find(c => c.id === cid)?.name || ""} is open: drag items onto it, or add a folder in it.`); return;
        }
        skey = ensureSub(h, cid, sub, sectionByName(h, [sub, h.categories.find(c => c.id === cid)?.name], cid));
      }
      const sObj = subByKey(h, skey), c = sObj ? catOfSub(h, sObj) : null;
      app.open.add(cid); app.open.add(skey);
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
    const ids = []; let n = 0, r = 0;
    for (const inp of f.querySelectorAll("[data-pick]")) {
      const k = Math.max(0, Math.min(9, parseInt(inp.value, 10) || 0)), mid = inp.dataset.pick;
      if (!k) continue;
      ids.push(...setQty(p, mid, (p.items[mid] ? p.items[mid].qty : 0) + k));
      if (inp.closest(".rd-grp")) r += k; else n += k;
    }
    closeModal();
    if (app.tab === "add" && !app.q.trim()) refreshRows(p, ids); else rerenderKeepScroll();
    const say = [n ? `${n} card${n === 1 ? "" : "s"}` : "", r ? `${r} reader${r === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ");
    if (say) toast(`Added ${say}`);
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
    const parent = f.dataset.parent, key = addFolder(h, parent, name, parent.includes("/") ? undefined : sectionByName(h, [name, h.categories.find(c => c.id === parent)?.name], parent));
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
    const p = (app.saveFor && findProd(app.saveFor)) || cur(); app.saveFor = null; if (!p) return;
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
      p = newProduction({ ...fields, byCat: true }); app.productions.push(p); app.tab = "add";   // a new list is laid out by the catalog's categories
      const sl = v.startList && savedLists().find(x => x.id === v.startList);
      if (sl) { if (sl.houseId === p.houseId) { const r = applySavedList(p, sl, 1, "add"); app.tab = "list"; toast(`Started from “${sl.name}” · ${r.n} items`); } else toast(`“${sl.name}” is for ${(houseById(sl.houseId) || {}).name || "another rental house"}: pick it again under Start from to check it against ${(houseById(p.houseId) || {}).name || "this house"}'s catalog.`); }
      const ir = impApply(p);   // an imported list, checked: its lines go in too
      if (ir) { app.tab = "list"; toast(`Imported ${ir.n} line${ir.n === 1 ? "" : "s"}${ir.typed ? ` · ${ir.typed} typed in, under Other` : ""}`); }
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
  if (f.dataset.custom && (f.dataset.qt === "sub" || f.dataset.qt === "note")) {   // the add row's Sub-item or Note, on its item; the field stays for the next one
    const v = (f.elements.name.value || "").trim(), l = p.items[f.dataset.target], sec = f.dataset.custom; if (!l) return;
    if (f.dataset.qt === "sub") { if (!v) return; (l.children = l.children || []).push({ id: uid("k"), name: v.slice(0, 120), qty: 1 }); }
    else { if (v === (l.note || "")) return; l.note = v.slice(0, 200); }
    touch(p); rerenderKeepScroll(); qaMark();
    const row = qaRow(sec); if (row) { qaChip(row); qaFilled(row); row.querySelector(".qa-f input")?.focus({ preventScroll: true }); }
    return;
  }
  if (f.dataset.custom) {
    const name = (f.elements.name.value || "").trim().slice(0, 120), sec = f.dataset.custom, h = houseById(p.houseId);
    if (!name) return;
    const had0 = new Set(Object.keys(p.items));   // what this adds becomes the row's item for a sub-item or note
    const mark = () => { const nw = Object.keys(p.items).find(k => !had0.has(k)); if (nw) qaLast[sec] = nw; else { const g2 = catalogGuess(h, name, sec); if (g2.match) qaLast[sec] = g2.match; } };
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
      qaLast[sec] = addCustomLine(p, name, sec); rerenderKeepScroll();
    }
    if (h) mark();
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

