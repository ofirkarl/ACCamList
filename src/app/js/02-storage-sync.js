/* ---------- storage: browser copy always, account copy when available ---------- */
const LS_KEY = "accam-productions-v1", LS_UI = "accam-ui-v1", LS_SET = "accam-settings-v1";
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? d; } catch (e) { return d; } };
let lsFailed = false;
const lsPut = (k, v) => { if (leaving) return; try { localStorage.setItem(k, JSON.stringify(v)); lsFailed = false; } catch (e) {
  if (!lsFailed) { lsFailed = true; try { const live = app.storage === "cloud" && app.saveKind !== "offline" && !(typeof navigator !== "undefined" && navigator.onLine === false);
    toast(live ? "This phone's storage is full. Your lists are still saved to your account." : app.storage === "cloud" ? "This phone's storage is full and your account can't be reached: new changes may be lost when the app closes. Connect, or free some space." : "This phone's storage is full: new changes may not be kept. Free some space, or sign in to save to your account."); } catch (x) {} } } };
const lsSave = () => lsPut(LS_KEY, app.productions);
const uiSave = () => lsPut(LS_UI, { view: app.view === "production" ? "production" : "home", pid: app.pid, tab: app.tab, at: Date.now() });
const RESUME_MS = 15 * 60 * 1000;  // back within 15 minutes (say, after sending the list on WhatsApp): the same list; later: the home page
/* an account for everyone (Ofir, 20.12): where the app has its Firebase connection, it is used signed in, with Google or an email
   and a password; nobody uses it as a guest. Until sign-in has loaded, the last answer this phone saw stands (accam-signed), so a
   signed-in user never sees the sign-in screen flash by. A first open with no internet isn't held up: sign-in needs a connection */
const LS_SIGNED = "accam-signed", LS_ASKME = "accam-ask-me", LS_PEND = "accam-mail-pending", LS_SENT = "accam-mail-sent";
const signInOn = () => typeof window !== "undefined" && !!(window.AC_CONFIG && window.AC_CONFIG.firebase);
/* an email account counts once its address is confirmed (Ofir, 20.12): until then the sign-in screen says "Check your email"
   (mailPending, kept as accam-mail-pending so it shows at once on the next open, before sign-in has loaded) */
function signedIn() {
  const A = typeof window !== "undefined" && window.AC_AUTH;
  if (A && A.user) {
    const u = A.user(), ok = !!(u && u.verified !== false);
    try { if (ok) localStorage.setItem(LS_SIGNED, "1"); else localStorage.removeItem(LS_SIGNED);
      if (u && !ok) localStorage.setItem(LS_PEND, u.email || ""); else localStorage.removeItem(LS_PEND); } catch (e) {}
    return ok;
  }
  try { return localStorage.getItem(LS_SIGNED) === "1"; } catch (e) { return false; }
}
function mailPending() {
  const A = typeof window !== "undefined" && window.AC_AUTH;
  if (A && A.user) { const u = A.user(); return u && u.verified === false ? (u.email || "") : null; }
  try { return localStorage.getItem(LS_PEND); } catch (e) { return null; }
}
/* while "Check your email" is up: ask Firebase every few seconds, and when the app comes back to the front, whether the link was tapped */
let mailWatchT = null;
function mailWatch() {
  if (mailWatchT || typeof window === "undefined" || !window.AC_AUTH || !window.AC_AUTH.checkVerified) return;
  const A = window.AC_AUTH;
  // an account made before this check (or a mail lost): one mail goes out by itself, at most once an hour
  let sent = 0; try { sent = +localStorage.getItem(LS_SENT) || 0; } catch (e) {}
  if (Date.now() - sent > 3600e3) mailResend(true);
  const look = async () => {
    if (mailPending() === null) { stopMailWatch(); return; }
    let ok = false; try { ok = await A.checkVerified(); } catch (e) {}
    if (ok) { stopMailWatch(); try { localStorage.removeItem(LS_PEND); localStorage.setItem(LS_SIGNED, "1"); } catch (e) {} location.reload(); }
  };
  mailWatchT = setInterval(look, 5000);
  document.addEventListener("visibilitychange", mailWatchVis);
  mailWatchVis.look = look;
}
function mailWatchVis() { if (document.visibilityState === "visible" && mailWatchVis.look) mailWatchVis.look(); }
function stopMailWatch() { clearInterval(mailWatchT); mailWatchT = null; document.removeEventListener("visibilitychange", mailWatchVis); }
async function mailResend(quiet) {
  const A = window.AC_AUTH; if (!A || !A.sendVerify) return;
  try { await A.sendVerify(); try { localStorage.setItem(LS_SENT, String(Date.now())); } catch (e) {} if (!quiet) mailSay("Sent again. It can take a minute; look in spam too."); }
  catch (e) { console.warn(e); if (!quiet) mailSay(/too-many/.test((e && e.code) || "") ? "Sent a moment ago. Wait a minute, then try again." : "Couldn't send. Try again in a moment.", true); }
}
function mailSay(t, bad) { const el = document.getElementById("mailSay"); if (el) { el.textContent = t; el.classList.toggle("bad", !!bad); } }
const needSignIn = () => signInOn() && !signedIn() && !(typeof navigator !== "undefined" && navigator.onLine === false && !window.AC_AUTH);
const needsWelcome = () => needSignIn() || (!signInOn() && !app.settings.welcomed && !app.productions.length && !((app.settings.me || {}).name));

let COL = null;
const timers = new Map(), chains = new Map(), dirty = new Set(), tries = new Map(), rejectedSaid = new Set();
/* changes made on this phone that the account hasn't confirmed yet (ACC Boss 29.12), whatever COL says: kept in this browser, so
   signing out (which clears this phone's copy) waits for them even after a failed read or a reopen. Taken off when the account
   takes the change, or when the account's first answer shows it already has it (nothing left to send) */
const LS_UNSENT = "accam-unsent-v1";
const unsent = new Set((() => { const v = lsGet(LS_UNSENT, []); return Array.isArray(v) ? v.filter(x => typeof x === "string") : []; })());
const unsentSave = () => lsPut(LS_UNSENT, [...unsent]);
const unsentAdd = id => { if (!unsent.has(id)) { unsent.add(id); unsentSave(); } };
const unsentDel = id => { if (unsent.delete(id)) unsentSave(); };
/* what the app keeps on this phone, in two kinds. The phone's own: how this phone runs the app (the Android app's flags, the
   theme, the version and update notes), kept at sign-out. The user's: everything else (lists, settings, unsent marks, stats,
   errors, the shared catalog, the admin's notes), wiped at sign-out and by "Delete everything", with the forms' files
   (IndexedDB accam-files) and files shared to the app and not yet taken in (the accam-share cache). A new key counts as the
   user's unless it is put on PHONE_KEYS. accam-rf-drop (forms still to be deleted from an account) keeps other accounts' entries */
const PHONE_KEYS = ["accam-android-app", "accam-send-helper", "accam-in-app", "accam-no-docx-share", "acTheme", "accam-del-said",
  "accam-ver-at", "accam-ver-try", "accam-ver-go", "accam-apk-at", "accam-apk-last", "accam-apk-later", "accam-apk-ver"];
const USER_KEYS = ["accam-productions-v1", "accam-settings-v1", "accam-ui-v1", "accam-unsent-v1", "accam-stats-v1", "accam-errors-v1",
  "accam-shared-v1", "accam-signed", "accam-ask-me", "accam-imp-admin-v1", "accam-mail-pending", "accam-mail-sent",
  "accam-guest-to-google", "accam-rf-drop"];
const userKey = k => typeof k === "string" && (k.startsWith("accam") || k === "acTheme") && !PHONE_KEYS.includes(k);
let leaving = false;   // a sign-out or "Delete everything" under way: nothing more is kept on this phone
function wipeKeys() {
  const drop = lsGet("accam-rf-drop", []), others = Array.isArray(drop) ? drop.filter(e => e && e.u && e.u !== rfUid) : [];
  for (const st of [typeof localStorage !== "undefined" ? localStorage : null, typeof sessionStorage !== "undefined" ? sessionStorage : null]) {
    if (!st) continue;
    try { const ks = []; for (let i = 0; i < st.length; i++) ks.push(st.key(i)); ks.filter(userKey).forEach(k => st.removeItem(k)); } catch (e) {}
  }
  if (others.length) try { localStorage.setItem("accam-rf-drop", JSON.stringify(others)); } catch (e) {}
}
async function wipeLocal() {
  leaving = true; wipeKeys();
  // and once more as the page goes, for anything a timer wrote meanwhile
  try { if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("pagehide", wipeKeys); } catch (e) {}
  const tasks = [];
  try { if (typeof indexedDB !== "undefined") tasks.push(new Promise(res => { const r = indexedDB.deleteDatabase("accam-files"); r.onsuccess = r.onerror = r.onblocked = () => res(); })); } catch (e) {}
  try { if (typeof caches !== "undefined") tasks.push(caches.delete("accam-share").catch(() => {})); } catch (e) {}
  await Promise.race([Promise.all(tasks), new Promise(r => setTimeout(r, 3000))]);
  wipeKeys();
}
// a rental form whose file hasn't reached the account yet: signing out would leave it nowhere
const rfUnsent = () => app.productions.some(p => formsOf(p).some(f => f && !f.up));
// why signing out waits: a list the account refused (too big, say) can't go up at all; anything else goes once the account is reached
function signOutBlockText() {
  if (rfUnsent()) { if (typeof rfSyncUp === "function") rfSyncUp(); return "A rental form hasn't reached your account yet. Connect to the internet, then sign out again. If it still can't go up, share it from its list and delete it there, then sign out."; }
  if (rfDropDue().length) return "A deleted rental form is still being removed from your account. Connect to the internet, then sign out again.";
  const bad = [...unsent].find(id => rejectedSaid.has(id) && id !== SETTINGS_ID), pr = bad && app.productions.find(p => p.id === bad);
  if (pr) return `“${pr.name || "A list"}” couldn't be saved to your account. Export it or delete it, then sign out.`;
  if (acctRetry) acctRetry();   // the account couldn't be read: ask it again now
  return !fsDeadAt ? "Some changes haven't reached your account yet. Connect to the internet, then sign out again."
    : "Some changes haven't reached your account yet. Connect to the internet, close and open the app, then sign out again.";
}
/* productions deleted on purpose are remembered for 90 days (id → when), in the settings that travel with the account, so another
   phone that still holds a copy drops it instead of sending it back up */
const GONE_MS = 90 * 864e5;
function goneMerge(a, b) { const o = {}, now = Date.now(); for (const g of [a, b]) for (const [k, t] of Object.entries(g || {})) if (now - t < GONE_MS && !(o[k] >= t)) o[k] = t; return o; }
let prevRemote = new Set();
const SETTINGS_ID = "settings";
/* the settings travel as one document, but each setting in it carries the time it last changed (settings._t), so two phones that
   changed different things both keep their changes: for each setting the newer one wins, not the newer document */
const SET_META = new Set(["_t", "updatedAt", "gone", "v"]);
/* saved data carries the version of its shape (v). Older data is brought up to date as it is read (from this phone or the account); data saved by a newer version of the app is kept as it is, and the page asks for a reload to get that version */
const SCHEMA = 2;
let newerSaid = false;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
/* data from another phone, the account or a file is checked before it's drawn: a list always has its lines as an object, and a
   camera's color is a color (it goes into a style attribute) and its letter and key are text */
function dataFix(o, kind) {
  if (kind === "production") {
    if (!isObj(o.items)) o.items = {};
    for (const [id, l] of Object.entries(o.items)) if (!isObj(l)) delete o.items[id];
    // counts are whole numbers, cameras A to H: whatever a stored or synced copy holds goes into the page as such
    const nums = ls => { for (const l of Object.values(ls || {})) if (isObj(l)) for (const k of ["qty", "tx", "rx", "sets"]) if (l[k] !== undefined) l[k] = posInt(l[k]); };
    nums(o.items);
    if (o.docVer !== undefined) o.docVer = posInt(o.docVer);
    if (o.camKeys !== undefined) o.camKeys = Array.isArray(o.camKeys) ? [...new Set(o.camKeys.filter(camOk))].slice(0, 8) : [];
    if (o.cam !== undefined && !camOk(o.cam)) delete o.cam;
    if (isObj(o.cams)) for (const [k, v] of Object.entries(o.cams)) { if (!camOk(k) || !isObj(v)) delete o.cams[k]; else nums(v.items); }
  }
  const cams = o.cams;
  if (Array.isArray(cams)) {
    for (let i = cams.length - 1; i >= 0; i--) { const c = cams[i]; if (!isObj(c)) { cams.splice(i, 1); continue; } if (!isHex(c.col)) c.col = "#1e9be8"; c.k = String(c.k ?? ""); c.L = String(c.L ?? "A"); }
  }
}
// catalog names corrected by id (the id stays): a line still holding the old name takes the new one (Ofir 28.12: Diff-e-rent's Ultra Primes are T1.9)
const CAT_RENAME = Object.fromEntries([16, 24, 32, 50, 65, 85].map(f => [`different:zeiss-ultra-prime-${f}mm-t1-7`, [`Zeiss Ultra Prime ${f}mm T1.7`, `Zeiss Ultra Prime ${f}mm T1.9`]]));
function catRename(o) { for (const [id, l] of Object.entries(o.items || {})) { const r = CAT_RENAME[id]; if (!r) continue; if (l.name === r[0]) l.name = r[1]; if (l.orig === r[0]) l.orig = r[1]; } }
function upData(o, kind) {
  if (!o || typeof o !== "object") return o;
  dataFix(o, kind);
  if ((o.v || 0) > SCHEMA) { if (!newerSaid && typeof document !== "undefined" && document.getElementById && document.getElementById("toast")) { newerSaid = true; setTimeout(() => toast("Some of your lists were saved by a newer version of the app. Reload to update."), 800); } return o; }
  if (kind === "production") catRename(o);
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
  dirty.add(id); unsentAdd(id);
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
    let sent = false;
    const body = id === SETTINGS_ID ? app.settings : app.productions.find(x => x.id === id);
    // saved by a newer version of the app: this older one never writes over it (the page already asks for a reload)
    if (body && (body.v || 0) > SCHEMA) { dirty.delete(id); tries.delete(id); unsentDel(id); if (!dirty.size && !timers.size) setSaveState("saved"); return; }
    // a guest (anonymous) or an email not yet confirmed may not save to the account (rules, 20.12): its changes stay on this phone
    // and go up after sign-in (the page reloads and the first snapshot sends what the account lacks). Sending them anyway was
    // refused and sent again, 5 s, 15 s, then every minute for as long as the app was open (ACC Boss 22.12: ~160 Firestore requests)
    if (body && COL && !signedIn()) { tries.delete(id); dirty.delete(id); if (!dirty.size && !timers.size) setSaveState("saved"); return; }
    if (body && COL) {
      try { await COL.doc(id).set(JSON.parse(JSON.stringify(body, (k, v) => k === "_w" ? undefined : v))); sent = true; }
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
    // sent (or nothing to send: the list is gone from this phone); a change kept back (no account yet, or none to reach) stays unsent
    if (!body || sent) unsentDel(id);
    tries.delete(id);
    dirty.delete(id);
    if (!dirty.size && !timers.size) setSaveState(sent || !signedIn() || !body ? "saved" : "offline");
  });
  chains.set(id, run);
  return run;
}
/* the Firestore SDK failed an internal assertion: every later call fails too, until the page is opened again. The app stops using it
   (the lists stay saved in this browser, as offline) and the next open starts a fresh one, which sends up what the account lacks */
let fsDeadAt = 0;
function fsDead() {
  if (fsDeadAt) return; fsDeadAt = Date.now();
  if (app.storage !== "cloud") app.readFailed = true;   // before the account's first answer: Home says the lists can't be loaded
  COL = null; FCOL = null; ICOL = null; app.storage = "local";
  for (const t of timers.values()) clearTimeout(t); timers.clear();
  try { setSaveState("offline"); } catch (e) {}
}
async function removeRemote(id) {
  if (!COL) return;
  const run = (chains.get(id) || Promise.resolve()).then(() => COL.doc(id).delete()).catch(() => {});
  chains.set(id, run);
  await run;
}
/* signed in with Google, and no name typed yet: the Google account's name fills it in (once; the user can still change it).
   A guest who just signed in with Google: the account's full name replaces the name typed as a guest (the phone stays) */
/* right after signing up (or signed in with no name yet): the user's name and phone, which go at the top of every list as the 1st AC */
let meAsked = false;   // once an open
function meAskMaybe() {
  if (meAsked || !signedIn() || typeof document === "undefined" || document.getElementById("modal")) return;
  let ask = false; try { ask = localStorage.getItem(LS_ASKME) === "1"; localStorage.removeItem(LS_ASKME); } catch (e) {}
  if (!ask && ((app.settings.me || {}).name || "").trim()) return;
  meAsked = true; meAskDialog();
}
function meFromAccount() {
  const A = window.AC_AUTH, u = A && A.user ? A.user() : null, me = app.settings.me || {};
  const guest = !!(A && A.fromGuest && A.fromGuest());
  if (!u || !u.name || (!guest && ((me.name || "").trim() || app.settings.meFromGoogle))) return;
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
  document.addEventListener("input", e => { const t = e.target; if (t && (t.id === "f-ac" || t.id === "f-acphone")) { const h = document.querySelector(".ac-head"); if (h) { h.innerHTML = AC_CARD(document.getElementById("f-ac").value) + CHEV; acFit(); } } });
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
  // sign-in is ready now: a guest from before is asked to sign in to go on (their lists stay on this phone meanwhile, and signing in takes them along);
  // someone signed in leaves the sign-in screen
  if (needSignIn()) { if (app.view !== "welcome" && app.view !== "privacy") { closeModal(); app.view = "welcome"; } if (!typing()) render(); if (mailPending() !== null) mailWatch(); }
  else if (app.view === "welcome") { app.view = "home"; render(); }
  const me = await user.id();
  if (!me) return;
  rfUid = me;
  try { FCOL = db.collection("data/users/" + me + "/f/files"); ICOL = db.collection("data/users/" + me + "/f/inbox"); } catch (e) { FCOL = ICOL = null; }
  // the account is written to only once its first answer is in (ACC Boss 29.12): a change made before that, or while the account
  // can't be read, stays on this phone (unsent) and goes up with the merge of that first answer, never over lists it hasn't seen
  let settled = false, col = null;
  const slow = setTimeout(() => { if (!settled) setSaveState("offline"); }, 10000);
  const listen = () => {
    clearTimeout(acctRetryT); acctRetryT = 0;
    if (fsDeadAt) return;
    try { col = db.collection("data/users/" + me); } catch (e) { col = null; return; }
    acctTriedAt = Date.now();
    col.onSnapshot(onSnap, onErr);
  };
  // the account couldn't be read (its daily reads used up, say): the lists on this phone stay as they are, Home says so when it has
  // none, and the account is asked again after 30 s, 1 min, then every 5 min (and on coming back to the app)
  const onErr = () => {
    clearTimeout(slow); settled = false; COL = null; app.storage = "local"; app.readFailed = true; setSaveState("offline");
    acctRetryN++; clearTimeout(acctRetryT); if (!fsDeadAt) acctRetryT = setTimeout(listen, acctRetryN === 1 ? 30000 : acctRetryN === 2 ? 60000 : 300000);
    acctRetry = listen;
    if (app.view === "home" && !typing() && !(typeof document !== "undefined" && document.getElementById("modal"))) render();
  };
  const onSnap = snap => {
    const first = !snap.metadata.fromCache && !settled;
    const docs = snap.docs.filter(d => d.exists);
    const remote = docs.filter(d => d.id !== SETTINGS_ID).map(d => ({ ...d.data(), id: d.id }));
    const rset = docs.find(d => d.id === SETTINGS_ID);
    let changed = false;
    if (!snap.metadata.fromCache && !settled) {
      settled = true; clearTimeout(slow);
      COL = col; acctRetryN = 0; acctRetry = null;
      if (app.readFailed) { app.readFailed = false; changed = true; }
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
    // the account's first answer is merged: whatever this phone still has to send is being sent (dirty); the rest it already has
    if (first) for (const id of [...unsent]) if (!dirty.has(id) && !timers.has(id)) unsentDel(id);
    if (settled) { meFromAccount(); meAskMaybe(); if (!rfSynced) { rfSynced = true; rfSyncUp(); rfInboxWatch(); rfSweep(); } }
  };
  listen();
}
let acctRetryT = 0, acctRetryN = 0, acctTriedAt = 0, acctRetry = null;
if (typeof document !== "undefined" && document.addEventListener)
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && acctRetry && Date.now() - acctTriedAt > 60000) acctRetry(); });

