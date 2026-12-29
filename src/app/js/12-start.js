/* ---------- start ---------- */
/* used by inAppCheck, which the start below calls: declared before it, or the start stops there, in the Android app only (25.12) */
const SS_IN_APP = "accam-in-app";
const LS_APK_VER = "accam-apk-ver";
const LS_APK_AT = "accam-apk-at", LS_APK_LAST = "accam-apk-last", APK_EVERY = 36e5, APK_WAIT = 6e4, APK_RETRY = 3e5, APK_TRIES = 3;
let apkHave = 0, apkInApp = false, apkBusy = false, apkTries = 0;
/* a new version of the site, used by verRestore in the start below (ACC Boss 29.12): declared before it */
const LS_VER_AT = "accam-ver-at", LS_VER_TRY = "accam-ver-try", SS_VER = "accam-ver-go", VER_EVERY = 36e5, VER_FRESH = 6e4, VER_AWAY = 3e4, OUT_MAX = 6e5;
const VER_VIEWS = ["home", "production", "tools", "settings", "help"];
let verBusy = false, verNew = 0, verReady = false, verPrepping = false, verGoing = false, verHidAt = 0, outN = 0;
const outBusy = new Map();   // work that left the page (a sign-in, the share sheet, a file picker): id → when it began
const verNum = s => /^\d{12}$/.test(String(s || "")) ? +s : 0;   // a published version (yyyymmddhhmm); a local or test build has none
const verOf = sw => verNum((/const CACHE = 'accam-(\d{12})'/.exec(sw || "") || [])[1]);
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
  verRestore();
  inAppCheck();
  try { const av = apkVersion(); if (av) window.AC_APP_VERSION = av; } catch (e) {}   // the Android app's version, for Settings (Design 22.12)
  try { if (localStorage.getItem("accam-del-said")) { localStorage.removeItem("accam-del-said"); setTimeout(() => toast("Your data is deleted. To remove the sign-in too, sign in and delete once more."), 800); } } catch (e) {}
  sendAppBack(false);
}
/* opened from the Android app (a Trusted Web Activity: Chrome gives it as the referrer): the Word helper is inside it */
/* Chrome gives the referrer to the app's first page only; a reload in the app (after a sign-in, say) keeps the tab's sessionStorage,
   so that page knows it's in the app too (25.12) */
function inAppCheck() {
  if (typeof document === "undefined") return;
  let inApp = /^android-app:\/\/com\.ofirkarl\.accamlist\.send/.test(document.referrer || "");
  try { if (inApp) sessionStorage.setItem(SS_IN_APP, "1"); else inApp = sessionStorage.getItem(SS_IN_APP) === "1"; } catch (e) {}
  if (!inApp) return;
  setHelper(true); try { localStorage.setItem(LS_APP, "1"); } catch (e) {}
  if (typeof location === "undefined" || typeof fetch !== "function") return;
  let v = +((/[?&]apk=(\d+)/.exec(location.search || "") || [])[1] || 0);
  if (v) try { localStorage.setItem(LS_APK_VER, String(v)); } catch (e) {}   // the app opens the site with ?apk=<its version>; older ones without (0). For Settings: apkVersion()
  else try { v = +(localStorage.getItem(LS_APK_VER) || 0) || 0; } catch (e) {}
  apkHave = v; apkInApp = true;
  setTimeout(() => apkCheck(v), 2500);
}
/* the Android app: a newer version on GitHub → "Update needed", Later | Update (option A, Ofir 18.12). Update downloads it, Android asks to install.
   Later: not again that day */
const APK_URL = "https://github.com/ofirkarl/ACCamList/releases/latest/download/AC_CamList.apk", LS_APK_LATER = "accam-apk-later";
/* Update: the Android app downloads the new version into its own cache and opens the installer, so nothing piles up in Downloads
   (ACC Boss 22.12). An app from before that (no update screen in it) gets the old way: the browser downloads it */
const apkUpdateUrl = () => `intent://update?url=${encodeURIComponent(APK_URL)}#Intent;scheme=accamlist;package=${SEND_PKG};S.browser_fallback_url=${encodeURIComponent(APK_URL)};end`;
/* the Android app's version, as Android shows it ("1.42"), or "" outside the app: the app opens the site with ?apk=<its build>, kept
   here for the pages opened after (Design shows it in Settings, 22.12) */
function apkVersion() { if (!hasAndroidApp()) return ""; let v = ""; try { v = localStorage.getItem(LS_APK_VER) || ""; } catch (e) {} return /^\d+$/.test(v) ? "1." + v : ""; }
const apkLatest = tag => +((/^send-app-(\d+)$/.exec(tag || "") || [])[1] || 0);
const apkOffer = (have, latest, later, now) => latest > have && !(later && later.v === latest && now - later.at < 864e5);
const apkSheetHtml = latest => `<div class="sheet"><h3 class="plain">Update needed</h3><p class="hint">Version 1.${latest} is ready. Tap Update, then Install.</p>
  <div class="modal-actions pair"><button class="btn" type="button" data-act="apk-later" data-v="${latest}">Later</button><button class="btn primary" type="button" data-act="apk-update">Update</button></div></div>`;
/* the check, made reliable (ACC Boss 25.12): it ran once, 2.5 s after the app's first page, and gave up without a word on an open sheet,
   typing, no network or a GitHub refusal (60 an hour for each address, shared by everyone on one mobile network). Now:
   - coming back to the app (it stays open in the background) checks again, at most once an hour after a check that got an answer;
   - an open sheet or typing waits a minute and tries again; no answer tries again in 5 minutes, up to 3 times, then on the next return;
   - its last outcome is kept (accam-apk-last) to tell why an offer didn't show. "Later" still hides that version for 24 hours */
function apkNote(have, latest, r) { try { localStorage.setItem(LS_APK_LAST, JSON.stringify({ at: Date.now(), have, latest, r })); } catch (e) {} return r; }
async function apkCheck(have) {
  if (apkBusy) return "busy";
  apkBusy = true; let latest = 0;
  try { const r = await fetch("https://api.github.com/repos/ofirkarl/ACCamList/releases/latest", { cache: "no-store" }); if (r.ok) latest = apkLatest((await r.json()).tag_name); } catch (e) {}
  apkBusy = false;
  if (!latest) {   // no network, a refusal, or an answer without a version
    if (++apkTries < APK_TRIES) setTimeout(() => apkCheck(have), APK_RETRY);
    return apkNote(have, 0, "no answer");
  }
  apkTries = 0; try { localStorage.setItem(LS_APK_AT, String(Date.now())); } catch (e) {}
  if (!apkOffer(have, latest, lsGet(LS_APK_LATER, null), Date.now())) return apkNote(have, latest, latest > have ? "later" : "up to date");
  if (document.getElementById("modal") || typing()) { setTimeout(() => apkCheck(have), APK_WAIT); return apkNote(have, latest, "waiting"); }
  showModal(apkSheetHtml(latest));
  return apkNote(have, latest, "offered");
}
/* back in the app: checked again once an hour has passed since the last answer */
function apkBack(now) {
  if (!apkInApp || apkBusy) return false;
  let at = 0; try { at = +(localStorage.getItem(LS_APK_AT) || 0) || 0; } catch (e) {}
  if (now - at < APK_EVERY) return false;
  apkTries = 0; apkCheck(apkHave); return true;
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
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") uiSave(); else if (document.visibilityState === "visible") apkBack(Date.now()); });

/* ---------- a new version of the site (ACC Boss 29.12, read by Code review). A page kept open, or one a phone resumes after days, ran the
   code it was opened with until it was reloaded, and a slow open (over the service worker's 2 s) opened the copy saved on the phone.
   Now the app asks the site which version it has (sw.js names it) once after each open and on coming back to it (at most once an hour).
   A newer one is first made ready in the background: its service worker installed and in charge, so the reload opens the new copy at
   once, even on a slow network. It is loaded at a later return, at the moment of coming back (before anything else is drawn or touched:
   nothing jumps), and only when it is safe:
   - the page was away 30 s or more, and nothing that left it is still under way (a sign-in, the share sheet, a file picker);
   - no sheet, preview or panel open, no field focused, no drag, selection or edit mode, no Undo waiting;
   - every change saved (or kept on this phone when the account can't be reached), on a page it can come back to.
   Otherwise the next return. The page comes back on the same screen, tab, folders, back steps and scroll place. Never offline, no prompt,
   and no loop: the version tried is kept on the phone (accam-ver-try) and not tried again for an hour unless it came. */
/* work that leaves the page: verSafe holds the reload while any is under way (10 minutes at most, for a picker that never answers) */
function outStart() { const k = ++outN; outBusy.set(k, Date.now()); return () => { outBusy.delete(k); }; }
function outWrap(p) { const end = outStart(); return Promise.resolve(p).finally(end); }
const outOn = now => [...outBusy.values()].some(t => now - t < OUT_MAX);
function verSafe(now) {
  now = now || Date.now();
  if (typeof document === "undefined" || document.visibilityState === "hidden") return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  if (!VER_VIEWS.includes(app.view) || outOn(now) || undoFn) return false;
  if (document.getElementById("modal") || document.getElementById("preview") || lookUi.open) return false;
  const a = document.activeElement, kb = document.body && document.body.classList && document.body.classList.contains("kb-up"); if (typing() || (a && a.isContentEditable) || kb) return false;
  if (drag.pending || drag.on || selMode.on || app.sel || app.editCat || app.editList || app.editing) return false;
  if (ntPending || lsFailed) return false;   // the notepad's last words not yet kept; this phone's storage full (what it holds may be older)
  if (timers.size || (dirty.size && COL)) return false;   // a change still on its way to the account (with no account to reach, it is kept on this phone and goes up on the next open)
  return true;
}
async function verCheck(now, force) {
  if (verBusy || verNew || !verNum(window.AC_BUILD) || typeof fetch !== "function") return "";
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  if (!force) { let at = 0; try { at = +(localStorage.getItem(LS_VER_AT) || 0) || 0; } catch (e) {} if (now - at < VER_EVERY) return "recent"; }
  verBusy = true; let v = 0;
  try { const r = await fetch("sw.js", { cache: "no-store" }); if (r.ok) v = verOf(await r.text()); } catch (e) {}
  verBusy = false;
  if (!v) return "no answer";   // tried again on the next return
  try { localStorage.setItem(LS_VER_AT, String(now)); } catch (e) {}
  if (v <= verNum(window.AC_BUILD)) return "up to date";
  const t = lsGet(LS_VER_TRY, null); if (t && t.v === v && now - t.at < VER_EVERY) return "failed";   // a reload for it brought the old copy: not again this hour
  verNew = v; verPrep(); return "new";
}
/* made ready: the new service worker installed and in charge (it drops the old saved copy). Ready only when it really took charge (or
   there is no service worker to wait for); a failed install or no answer in 60 s: tried again on the next return */
function verSw() {
  const sw = typeof navigator !== "undefined" && navigator.serviceWorker; if (!sw || !sw.getRegistration) return Promise.resolve(true);
  const wait = new Promise(res => sw.getRegistration().then(reg => reg ? reg.update().then(() => {
    const w = reg.installing || reg.waiting; if (!w || w.state === "activated") return res(true);
    w.addEventListener("statechange", () => { if (w.state === "activated") res(true); else if (w.state === "redundant") res(false); });
  }) : res(true)).catch(() => res(false)));
  return Promise.race([wait, new Promise(res => setTimeout(() => res(false), 60000))]);
}
function verPrep() { if (verReady || verPrepping || !verNew) return; verPrepping = true; verSw().then(ok => { verPrepping = false; verReady = !!ok; }); }
const verStack = () => hist.stack.filter(x => !x.browseP && VER_VIEWS.includes(x.view)).map(x => ({ key: x.key, view: x.view, pid: x.pid, tab: x.tab, setFrom: x.setFrom, scroll: x.scroll || 0 }));
/* at the moment of coming back: the reload if the new version is ready and it is safe (at once, nothing awaited), else the check or the
   preparing, for the next return */
function verReturn(now) {
  const away = verHidAt ? now - verHidAt : 0; verHidAt = 0;
  if (verNew && verReady && away >= VER_AWAY && verSafe(now)) return verGo(now);
  if (verNew) { verPrep(); return "later"; }
  verCheck(now, false); return "check";
}
function verGo(now) {
  if (verGoing) return "going";   // a page restored from the back-forward cache says it twice (pageshow and visibility)
  verGoing = true;
  lsSave(); lsPut(LS_SET, app.settings); uiSave();
  if (lsFailed) { verGoing = false; return "kept"; }   // this phone couldn't keep the lists just now: no reload (the next open gets the new version)
  lsPut(LS_VER_TRY, { v: verNew, at: now });   // on the phone, not only in this tab: no loop even if the tab's memory is lost on the way
  if (lsFailed) { verGoing = false; return "kept"; }   // without that note, no reload (it could loop)
  try { sessionStorage.setItem(SS_VER, JSON.stringify({ v: verNew, at: now, view: app.view, pid: app.pid, tab: app.tab, cat: app.cat, q: app.q || "", lq: app.lq || "", fq: app.fq || "",
    open: [...app.open], setFrom: app.setFrom || null, scroll: window.scrollY || 0, stack: verStack() })); } catch (e) {}
  const q = (location.search || "").replace(/^\?/, "").split("&").filter(x => x && !/^shared=/.test(x)).join("&");
  // till the new page shows (up to 2 s), a tap does nothing rather than an edit that seems to vanish; given back if it never comes
  if (document.documentElement && document.documentElement.style) { document.documentElement.style.pointerEvents = "none"; setTimeout(() => { document.documentElement.style.pointerEvents = ""; verGoing = false; }, 5000); }
  // always this site's own page: the path as one absolute path on the same origin, never a //host
  const path = "/" + String(location.pathname || "").replace(/^[\/\\]+/, "") + (q ? "?" + q : "");
  let to = null; try { to = new URL(path, location.origin); } catch (e) {}
  if (to && to.origin !== location.origin) { verGoing = false; return "kept"; }
  location.replace(to ? to.href : path);
  return "go";
}
/* the first moments after that reload: the same screen, tab, search, open folders and scroll place (once, from this tab's memory) */
function verRestore() {
  const t = lsGet(LS_VER_TRY, null); if (t && verNum(window.AC_BUILD) >= t.v) try { localStorage.removeItem(LS_VER_TRY); } catch (e) {}   // it came
  let s = null; try { s = JSON.parse(sessionStorage.getItem(SS_VER) || "null"); sessionStorage.removeItem(SS_VER); } catch (e) {}
  if (!s || typeof s !== "object" || !(Date.now() - (s.at || 0) < VER_FRESH)) return null;
  if (!VER_VIEWS.includes(s.view) || (s.view === "production" && !app.productions.some(p => p.id === s.pid))) return s;
  Object.assign(app, { view: s.view, pid: s.pid, tab: ["add", "fav", "list", "media"].includes(s.tab) ? s.tab : "add", cat: s.cat || "all", q: String(s.q || ""), lq: String(s.lq || ""), fq: String(s.fq || ""), setFrom: s.setFrom || null });
  if (Array.isArray(s.open)) app.open = new Set(s.open.map(String));
  if (Array.isArray(s.stack)) hist.stack = s.stack.filter(x => x && VER_VIEWS.includes(x.view) && (x.view !== "production" || app.productions.some(p => p.id === x.pid)));
  verScroll(+s.scroll || 0);
  return s;
}
/* the scroll place, set again as the page settles (its fonts load after the first drawing and the browser's scroll anchoring moves it),
   until the user touches the page */
function verScroll(y) {
  if (typeof window === "undefined" || !window.scrollTo || !window.addEventListener) return;
  let user = false; const stop = () => { user = true; };
  for (const e of ["touchstart", "pointerdown", "wheel", "keydown"]) window.addEventListener(e, stop, { once: true, passive: true });
  const go = () => { if (!user && Math.abs((window.scrollY || 0) - y) > 1) window.scrollTo(0, y); };
  for (const ms of [0, 300, 900, 2000]) setTimeout(go, ms);
  if (typeof document !== "undefined" && document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(go, 0)).catch(() => {});
}
if (typeof window !== "undefined" && window.addEventListener) {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") verReturn(Date.now()); else verHidAt = verHidAt || Date.now(); });
  window.addEventListener("pagehide", () => { verHidAt = verHidAt || Date.now(); });
  window.addEventListener("pageshow", e => { if (e && e.persisted) verReturn(Date.now()); });
  // a file picker leaves the page: held until it answers (change, or cancel where the browser says so)
  document.addEventListener("click", e => {
    const t = e.target, i = t && t.closest && (t.closest('input[type="file"]') || (t.closest("label") && t.closest("label").querySelector('input[type="file"]')));
    if (!i) return; const end = outStart(); i.addEventListener("change", end, { once: true }); i.addEventListener("cancel", end, { once: true });
  }, true);
  setTimeout(() => verCheck(Date.now(), true), 15000);   // once after each open (a slow open may have opened the saved copy): made ready for the next return
}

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
/* the accent as ink on the light page (2B, 29.12): a choice's unchosen words and its outline are in it; a light accent (yellow, pink) is
   taken darker in its own hue until it reads at 4.5:1 on the page (#f8f7f4) */
function labInk(h, s, l) {
  const lum = k => { const S = s / 100, L = k / 100, q = n => (n + h / 30) % 12, a = S * Math.min(L, 1 - L), f = n => L - a * Math.max(-1, Math.min(q(n) - 3, 9 - q(n), 1)), lin = v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); return .2126 * lin(f(0)) + .7152 * lin(f(8)) + .0722 * lin(f(4)); };
  let k = l; while (k > 4 && (0.924 + .05) / (lum(k) + .05) < 4.6) k -= 2;
  return labHsl(h, s, k);
}
function labFg(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const lin = v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4), L = .2126 * lin(f(0)) + .7152 * lin(f(8)) + .0722 * lin(f(4));
  return 1.05 / (L + .05) >= 3.2 ? "#fff" : "#18171d";
}
/* the colors in force: those being tried in the panel, else the user's choice, else none (the app's own) */
function lookParams() {
  if (look) return look;
  const c = app.settings.look; if (!c || !c.id || c.id === "sea") return null;
  if (c.id === "custom") return lookSafe(c);
  const pr = LOOKS.find(x => x[0] === c.id); return pr ? { ...LOOK_DEF, ...pr[2] } : null;
}
// a custom palette as it goes into the page's style: numbers within their range, the two modes from their own words
function lookSafe(c) {
  const n = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d, D = LOOK_DEF;
  return { id: "custom", h: n(c.h, -360, 720, D.h), s: n(c.s, 0, 100, D.s), l: n(c.l, 0, 100, D.l), ch: n(c.ch, -360, 720, D.ch), hh: n(c.hh, -360, 720, D.hh),
    pt: n(c.pt, 0, 100, D.pt), bg: n(c.bg, 0, 100, D.bg), fade: n(c.fade, 0, 100, D.fade), cm: c.cm === "same" ? "same" : "own", hm: ["same", "comp"].includes(c.hm) ? c.hm : "own" };
}
const lookId = () => look ? "custom" : (app.settings.look && app.settings.look.id) || "sea";
const labCode = () => { const x = lookParams() || LOOK_DEF; return `B${x.h}-${x.s}-${x.l} C${x.cm === "same" ? "=" : x.ch} H${x.hm === "same" ? "=" : x.hm === "comp" ? "~" : x.hh} P${x.pt} G${x.bg} F${x.fade}`; };
const lookDark = () => document.documentElement.dataset.theme === "dark";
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
  const css = `:root{--accent:${P}${I};--accent-fg:${labFg(x.h, x.s, l)}${I};--accent-soft:color-mix(in srgb,${P} 10%,var(--surface))${I};--bg:${bg}${I};--bars-bg:${(x.bg / 100 * .6).toFixed(3)}${I};--bars-mid:${(1 - x.fade / 100).toFixed(2)}${I};--sf:${C}${I};--sf-ink:${Ci}${I};--sf-tint:color-mix(in srgb,${C} 9%,var(--surface))${I};--sf-line:color-mix(in srgb,${C} 28%,var(--line))${I};--sf-on:color-mix(in srgb,${C} 17%,var(--surface))${I};--comp:${H}${I};--comp-fg:${Hf}${I};${dk ? "" : `--sec-ink:${labInk(x.h, x.s, l)}${I};--ico-ink:${labInk(x.h, x.s, l)}${I};--sec-line:color-mix(in srgb,${labInk(x.h, x.s, l)} 85%,var(--line))${I};`}}
body,.app{background:${bg}}`;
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
/* an error as it is sent: its kind, the place in the code, and of its message only the words the browsers' own error messages
   use (Chrome, Safari, Firefox, Firestore); any other word, quoted text, other scripts, long numbers and addresses become "…",
   so nothing a list could have put in the message goes out */
const ERR_WORDS = new Set(("a an the of to in on at by for from with without into is are was were be been being not no can can't cannot could did does do " +
  "has have had must only this that it its and or as than too " +
  "undefined null object function constructor variable property properties value values type types reading setting evaluating " +
  "read set get call called defined find found initialization before after access assign assignment constant readonly " +
  "iterable iterator symbol array length index range order character class regular expression invalid valid illegal invocation " +
  "unexpected token end input identifier string number boolean bigint json parse stringify circular structure converting " +
  "maximum minimum call stack size exceeded quota memory out storage full " +
  "failed fail failure execute construct fetch load loaded loading import importing imported module script dynamically " +
  "network request response connection lost offline online timeout timed abort aborted operation insecure permission permissions denied missing insufficient " +
  "document element node child parent window worker blob url uri malformed encoding decode encode " +
  "time date first argument arguments parameter parameters right side left destructured destructure reduce empty initial " +
  "match matched pattern expected unknown error errors exception internal assertion unhandled promise rejection state client server " +
  "firestore resource exhausted unavailable deadline cancelled canceled transaction document's collection " +
  "one more less").split(/\s+/).filter(Boolean));
const errWords = m => String(m || "").replace(/https?:\/\/\S+/g, "…").replace(/(["'`])[^"'`]*\1/g, "$1…$1").replace(/[“‘«„][^”’»“]*[”’»“]/g, "…")
  .replace(/\d{3,}/g, "#").replace(/[^\x20-\x7E…]+/g, "…")
  .replace(/[A-Za-z][A-Za-z0-9_$']*/g, w => ERR_WORDS.has(w.toLowerCase()) ? w : "…")
  .replace(/…(\s*…)+/g, "…").replace(/\s+/g, " ").trim();
const errSafe = (m, k, w) => [String(k || "").replace(/[^A-Za-z]/g, "").slice(0, 30), errWords(m).slice(0, 200), w ? "@ " + String(w).replace(/[^\w.:-]/g, "").slice(0, 60) : ""]
  .filter(Boolean).join(" ").slice(0, 290);
function statsSend(force) {
  const S = typeof window !== "undefined" && window.AC_STATS; if (!S || !statsDirty || (!force && Date.now() - statsSent < 5 * 60000)) return;
  statsSent = Date.now(); statsDirty = false;
  const u = window.AC_AUTH && window.AC_AUTH.user ? window.AC_AUTH.user() : null;
  S.write({ name: String((app.settings.me || {}).name || "").slice(0, 100), account: u ? String(u.name || u.email || "").slice(0, 100) : "", signedIn: !!u, lists: app.productions.filter(p => !p.mainOf).length, updated: Date.now(),
    // lenses made by hand: their names only from the maker's own account (his catalog work); everyone else sends none.
    // Only the fields tools/firestore.rules allows for stats (statsOk, devOk, errOk): any other field and the server refuses the write
    lenses: (() => { try { return app.isAdmin ? ownLensesReport() : []; } catch (e) { return []; } })(),
    dev: { [stats.dev]: { mins: stats.mins, exports: stats.exports, shares: stats.shares, made: Object.keys(stats.seen).length, days: Object.keys(stats.days).length, first: stats.first, last: Date.now(), ver: String(window.AC_BUILD || "").slice(0, 40), errs: stats.errs || 0, err: stats.err ? { t: +stats.err.t || 0, m: errSafe(stats.err.m, stats.err.k, stats.err.w), view: String(stats.err.view || "").replace(/[^a-z0-9-]/gi, "").slice(0, 30) } : null } } });
}
function statsTick() {
  // a page left open out of sight (a desktop tab) counts and sends nothing: its numbers went up once, as it was hidden (ACC Boss 29.12)
  if (document.visibilityState !== "visible") return;
  if (Date.now() - statsAct < 120000) { stats.mins++; stats.days[todayIso()] = 1; }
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
/* accounts other than the maker's still holding hand-made lens names from before they were sent as none: each clears itself
   when it opens the app again; what's left is cleared in the Firebase console */
const adOldLens = (d, me) => (Array.isArray(d) ? d : []).filter(u => u && u.uid !== me && Array.isArray(u.lenses) && u.lenses.length)
  .map(u => ({ uid: String(u.uid || ""), who: String(u.name || u.account || "No name"), n: u.lenses.length, last: adminSum(u).last }));
function adminWarnHtml(d) {
  const S = window.AC_STATS || {}, r = S.refused, old = adOldLens(d, S.uid);
  return (r ? `<div class="set-group"><p class="hint warn">The server refused this account's own usage numbers (${esc(r.code)}, ${esc(fmtAgo(r.at))}). Other users' phones send the same fields, so the Control room may have stopped updating for everyone: check that the app sends only what the database rules allow.</p></div>` : "")
    + (old.length ? `<div class="set-group"><h3>Old lens names</h3><p class="hint">${old.length} account${old.length === 1 ? " still holds" : "s still hold"} the names of lenses added by hand, sent by an earlier version. Each one is cleared when that account opens the app again. Clear the rest in the Firebase console: stats, the account's document, lenses set to an empty list.</p>
      <ul class="room-ll">${old.map(x => `<li><b dir="auto">${esc(x.who)}</b><span>${x.n} name${x.n === 1 ? "" : "s"} · ${esc(fmtSeen(x.last))} · <code dir="ltr">${esc(x.uid)}</code></span></li>`).join("")}</ul></div>` : "");
}
function viewAdmin() {
  const head = pageHead("Control room", "", `<button class="iconbtn" type="button" data-act="admin-reload" aria-label="Load again" title="Load again">↻</button>`), d = app.adminData;
  if (!d) return `${head}<section class="pad"><p class="hint">Loading…</p></section>`;
  if (d === "error") return `${head}<section class="pad"><p class="hint warn">The usage numbers couldn't be read. Check the connection, and that the database rules are published.</p>${adminWarnHtml(null)}</section>`;
  const us = d.map(u => ({ u, s: adminSum(u) })).sort((a, b) => b.s.last - a.s.last), wk = Date.now() - 7 * 864e5;
  // ticked users: the summary counts only them (none ticked: everyone)
  const picked = new Set(adSel().filter(id => us.some(x => x.u.uid === id))), inSum = picked.size ? us.filter(x => picked.has(x.u.uid)) : us;
  const tot = inSum.reduce((t, x) => ({ lists: t.lists + adNum(x.u.lists), mins: t.mins + x.s.mins, exports: t.exports + x.s.exports }), { lists: 0, mins: 0, exports: 0 });
  const stat = (v, l) => `<div class="room-stat"><b class="num">${v}</b><span>${l}</span></div>`;
  const cell = (l, v) => `<div><span>${l}</span><b class="num">${v}</b></div>`;
  return `${head}<section class="pad room">${adminWarnHtml(d)}
    <div class="room-stats">${stat(inSum.length, "users")}${stat(inSum.filter(x => x.s.last > wk).length, "active this week")}${stat(tot.lists, "lists now")}${stat(tot.exports, "exports")}${stat(fmtMins(tot.mins), "in the app")}</div>
    ${us.length ? `<div class="room-selrow${picked.size ? " on" : ""}"><span>${picked.size ? `<b class="num">${picked.size}</b> of ${us.length} selected · the summary counts them only` : "Tick users to count only them in the summary"}</span>
      <span class="room-selbtns"><button class="btn sm" type="button" data-act="ad-all"${picked.size === us.length ? " disabled" : ""}>Select all</button><button class="btn sm" type="button" data-act="ad-clear"${picked.size ? "" : " disabled"}>Unselect all</button></span></div>` : ""}
    ${us.length ? us.map(({ u, s }) => `<div class="room-user${picked.has(u.uid) ? " on" : ""}"><div class="room-top"><button class="room-ck" type="button" data-act="ad-sel" data-id="${esc(u.uid || "")}" role="checkbox" aria-checked="${picked.has(u.uid)}" aria-label="Count ${esc(u.name || u.account || "this user")} in the summary">${PC_CK}</button>
        <span class="room-who"><b class="room-nm" dir="auto">${esc(u.name || u.account || "No name")}</b>${u.account && u.name && u.account !== u.name ? `<span class="room-sub" dir="auto">${esc(u.account)}</span>` : ""}</span></div>
      <div class="room-meta">${u.uid === window.AC_STATS.uid ? `<span class="room-tag">you</span>` : ""}<span class="room-tag${u.signedIn ? " on" : ""}">${u.signedIn ? "signed in" : "no account"}</span><span class="room-last${Date.now() - s.last < AD_NOW ? " now" : ""}">${fmtSeen(s.last)}</span></div>
      <div class="room-grid">${cell("Lists now", adNum(u.lists))}${cell("Lists made", s.made)}${cell("Exports", s.exports)}${cell("Shared the app", s.shares ? `${s.shares}×` : "no")}${cell("Time in the app", fmtMins(s.mins))}${cell("Days used", s.days)}</div>
      ${s.errs ? `<div class="room-err"><b>${s.errs} error${s.errs === 1 ? "" : "s"}</b> · last ${fmtAgo(s.err && s.err.t)}${s.err && s.err.view ? ` on ${esc(s.err.view)}` : ""}${s.err ? `<code dir="ltr">${esc(s.err.m)}</code>` : ""}</div>` : ""}
      <div class="room-sub">Since ${s.first ? new Date(s.first).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "?"}${s.devs > 1 ? ` · ${s.devs} devices` : ""}${s.ver ? ` · version ${esc(s.ver)}` : ""}</div></div>`).join("") : `<p class="hint">No one has reported yet. Numbers arrive once each user opens the updated app with a connection.</p>`}
    ${(() => { const L = adLenses(d); return L.length ? `<div class="set-group room-lens"><h3 class="look-h"><span>Lenses to complete</span><button class="btn sm" type="button" data-act="ad-lens-copy">${COPY_ICON}<span>Copy</span></button></h3>
      <ul class="room-ll">${L.map(x => `<li><b dir="auto">${esc(x.n)}</b><span>${esc((houseById(x.h) || {}).name || x.h)} · missing ${esc(x.m)}${x.u > 1 ? ` · ${x.u} users` : ""}</span></li>`).join("")}</ul>
      <span class="hint">Lenses users added by hand that the app can't fill in. Copy the list into a chat with Claude: the details are looked up from the makers' specs and come to everyone's copy of the lens with the next update.</span></div>` : ""; })()}
    <p class="hint">Counted from the day each user got this version. "Shared the app" counts the app's own Share button only.</p>
    <div class="set-group"><h3>Tools</h3><button class="btn" type="button" data-act="lab-open">Color lab</button><p class="hint">Try colors on the real pages.</p></div></section>`;
}
