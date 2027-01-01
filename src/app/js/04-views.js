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
  document.getElementById("lfDrop")?.remove();   // Find a lens's filters close with any new page
  if (needSignIn() && app.view !== "welcome" && app.view !== "privacy") app.view = "welcome";   // an account for everyone (Ofir, 20.12)
  if (app.view === "welcome" && !needsWelcome()) app.view = "home";
  // Compare with fewer than 2 cameras (a list changed on another phone): never an empty page, the calculator it came from
  if (app.view === "mccmp" && !(cur() && mcCmpCams(cur(), mcCmpFree()).length > 1)) app.view = "mcalc";
  if (app.view !== "mccmp") app.editCmp = false;   // leaving Compare ends its moving of rows (as leaving Add Gear ends editing)
  if (app.view === "welcome") wlDraw(v);
  else if (app.view === "form") v.innerHTML = viewForm();
  else if (app.view === "settings") v.innerHTML = viewSettings();
  else if (app.view === "rules") v.innerHTML = viewRules();
  else if (app.view === "privacy") v.innerHTML = viewPrivacy();
  else if (app.view === "production" && cur()) v.innerHTML = viewProduction();
  else if (app.view === "browse" && cur()) v.innerHTML = viewBrowse();
  else if (app.view === "archive") v.innerHTML = viewHome(true);
  else if (app.view === "mcalc" && cur()) v.innerHTML = viewMcalc();
  else if (app.view === "mccmp" && cur()) { const w0 = document.querySelector(".mc-cmp .cmp-wrap"), sl = w0 ? w0.scrollLeft : 0; v.innerHTML = viewMcCmp(); mccFit(); const w1 = sl && document.querySelector(".mc-cmp .cmp-wrap"); if (w1) w1.scrollLeft = sl; mccPin(); mccWords(); }   // a row moved or the pencil: the table stays swiped where it was
  else if (app.view === "lensfind" && cur()) { v.innerHTML = viewLensFind(); lfInit(); }
  else if (app.view === "tools") v.innerHTML = viewTools();
  else if (app.view === "help") { v.innerHTML = viewHelp(); helpEven(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (app.view === "help") helpEven(); }); }
  else if (app.view === "prep") v.innerHTML = viewPrep();
  else if (app.view === "notes") v.innerHTML = viewNotes();
  else if (app.view === "admin" && app.isAdmin) v.innerHTML = viewAdmin();
  else if (app.view === "favs" && cur()) v.innerHTML = viewFavsSolo();
  else if (app.view === "cams" && cur()) v.innerHTML = viewCams();
  else if (app.view === "camprint" && cur()) v.innerHTML = viewCamPrint();
  else if (app.view === "lenscard") { v.innerHTML = viewLensCard(); boxFit(); lcFit(); }  // fitted before it is painted: no flash of a card at the wrong size
  else { app.view = "home"; v.innerHTML = viewHome(); }
  if (app.view !== "home") { if (app.view !== "archive") app.sel = null; app.justWelcomed = false; }   // the Archive selects as the start page does
  app.selIn = false;   // the selection's marks come in once, as it starts; not again on every tap
  document.body.classList?.toggle("welcome-on", app.view === "welcome");
  document.body.classList?.toggle("form-on", app.view === "form" && !app.formFor);   // making a production (new, or a copy): the page wears the rental house picked
  document.body.classList?.toggle("nav-on", app.view === "production");
  document.body.classList?.toggle("browse-on", app.view === "browse" || app.view === "lensfind" || app.view === "favs");
  // a production wears its rental house's color (Utopia orange, Fitussi purple); home and settings stay indigo
  const hp = app.view === "form" ? document.getElementById("housePick") : null;
  houseTheme((app.view === "production" || app.view === "browse" || app.view === "mcalc" || app.view === "mccmp" || app.view === "lensfind" || app.view === "favs" || app.view === "lenscard" || ((app.view === "cams" || app.view === "camprint") && cur() && !cur().browse)) && cur() ? cur().houseId : hp ? hp.dataset.value : "");
  document.body.classList?.toggle("in-prod", ["production", "archive", "mcalc", "mccmp", "browse", "rules", "lensfind", "tools", "help", "favs", "cams", "camprint", "lenscard", "prep"].includes(app.view));
  if (app.view === "production" && app.tab === "list") applyListFilter();
  if (app.view === "form") acFit();
  if ((app.view === "production" && app.tab === "fav") || app.view === "favs") applyFavFilter();
  histTrack(); hist.last = pageSnap();
  uiSave(); navSync();
  document.querySelectorAll(".tx-pop:not(#txPop)").forEach(el => el.remove());
  lookApply();   // the user's colors (they may just have come from the account)
  iosMaybe();   // an iPhone in Safari: how to put the app on the Home Screen, once
  if (lookUi.open && app.view !== "settings" && app.view !== "admin") { lookKeep(); look = null; lookUi.open = false; labDraw(); }   // leaving Settings closes the colors panel (what was set is kept)   // a drawer still sliding shut doesn't linger over a page drawn anew
  txSync();   // a wireless set's open drawer follows its counter, or goes with it
  if (addMenuBtn && !addMenuBtn.isConnected) addMenuClose();   // a menu whose "+" was drawn anew goes with it
  boxFit(); barWatch(); selPaint(); ltFit(); ltWatch(); nmFit();
}
/* the page's top bar (search, category chips) stays at the top; an open sub-category's title floats right under it while its
   items scroll by (CSS: --bar-h), so it can be closed from anywhere in it */
let barRO = null, barEl = null;
function barH() { const b = [...document.querySelectorAll("#view .bar")].find(x => x.offsetHeight); return b && b.getBoundingClientRect ? Math.round(b.getBoundingClientRect().height) : 0; }
function barSet() { const r = document.documentElement; if (r && r.style) r.style.setProperty("--bar-h", barH() + "px"); }
function barWatch() {
  barSet();
  const b = [...document.querySelectorAll("#view .bar")].find(x => x.offsetHeight) || null;
  if (b === barEl || typeof ResizeObserver !== "function") return;
  if (barRO) barRO.disconnect();
  barEl = b; if (!b) return;
  barRO = new ResizeObserver(barSet); barRO.observe(b);
}

/* a list's gear by section, as a thin bar of their colors (how much camera, lens, support...) */
function mixBar(p) {
  const ps = Array.isArray(p) ? p : [p], bys = ps.map(linesBySection), parts = allSections(ps[0]).map(s => [s, bys.reduce((t, by) => t + by[s.id].reduce((a, [, l]) => a + lineQty(l), 0), 0)]).filter(([, n]) => n > 0);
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
const WELCOME_STEPS = [["camera", "Pick the rental house", "Utopia, Fitussi, Diff-e-rent, AG or Glikson, with its whole catalog"], ["lenses", "Add the gear", "Search, tap, set how many"], ["camera_accessories", "Send the list", "As a PDF or a Word file"]];
/* the welcome's Google sign-in: a clear second way in, beside typing a name. It appears as soon as the installed app's sign-in is
   ready (filled into its place, so it never interrupts typing); signed in, it says with which account */
function wlAuthHtml() {
  const a = window.AC_AUTH, u = a && a.user ? a.user() : null; if (!a) return "";
  if (u) return `<p class="hint wl-who">Signed in${u.name || u.email ? ` as <b dir="auto">${esc(u.name || u.email)}</b>` : ""}. Your lists are kept in your account.</p>`;
  return `<div class="wl-or" aria-hidden="true"><span>or</span></div>
      <button class="btn wl-in" type="button" data-act="acct-google">Continue with Google</button>
      <button class="btn wl-in" type="button" data-act="acct-in" data-mail="1">Continue with email</button>
      <span class="hint wl-why">Keeps your lists in your account: safe, and on every phone you sign in on. Already have lists there? They come right back.</span>`;
}
/* the move to its own address: on the old one (github.io), someone not signed in sees a card that asks to sign in with Google,
   since lists kept without an account can't follow to the new address. Its × hides it until the app is opened again. */
const NEW_HOST = "accamlist.ofiwan.com", moveCard = { off: false };
const moveDue = (host = (typeof location !== "undefined" ? location.hostname : "")) => /\.github\.io$/.test(host || "");
/* the home page, for someone not signed in: in the first-list card, Google as the other way in; with lists already, a small card
   that offers to keep them in the account (closed for good with its ×) */
function homeAuthHtml(empty) {
  const a = window.AC_AUTH, u = a && a.user ? a.user() : null; if (!a || u) return "";
  if (empty) return `<div class="wl-or" aria-hidden="true"><span>or</span></div><button class="btn wl-in" type="button" data-act="acct-google">Continue with Google</button><button class="btn wl-in" type="button" data-act="acct-in" data-mail="1">Continue with email</button>
      <span class="hint wl-why">Already have lists in your account? They come right back. New here? Your lists will be kept safe, on every phone.</span>`;
  if (moveDue()) return moveCard.off ? "" : `<div class="home-auth move"><div><b>AC CamList is moving</b><span>Soon at ${NEW_HOST}. Sign in with Google to take your lists with you. Without it, they stay here.</span></div>
    <button class="btn primary sm" type="button" data-act="acct-in">Sign in</button><button class="iconbtn" type="button" data-act="move-off" aria-label="Later">×</button></div>`;
  if (app.settings.signInHint === "off") return "";
  return `<div class="home-auth"><div><b>Keep your lists safe</b><span>Sign in: your lists are kept in your account, on every phone.</span></div>
    <button class="btn primary sm" type="button" data-act="acct-in">Sign in</button><button class="iconbtn" type="button" data-act="home-auth-off" aria-label="Not now">×</button></div>`;
}
/* the app's mark and its name on the welcome's color bars (Ofir, 20.12: option C, white lines; the name beside the mark, not in black
   under the bars). The mark is the icon's drawing, a camera whose body is a ticked list, as one white outline: the shapes' insides are
   cut out of their rim together (wlcut), so no line shows where they overlap */
const WL_MARK = `<svg class="wl-mark" viewBox="72 58 368 300" aria-hidden="true" focusable="false"><defs><mask id="wlcut" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><g fill="#000"><circle cx="184" cy="150" r="55"/><circle cx="292" cy="150" r="55"/><rect x="106" y="214" width="248" height="138" rx="22"/><path d="M330 258 h24 l68 -38 v126 l-68 -38 h-24z" stroke-linejoin="round"/></g></mask></defs>
<g transform="translate(-8 -19)"><g fill="#fff" stroke="#fff" stroke-width="20" mask="url(#wlcut)"><circle cx="184" cy="150" r="55"/><circle cx="292" cy="150" r="55"/><rect x="106" y="214" width="248" height="138" rx="22"/><path d="M330 258 h24 l68 -38 v126 l-68 -38 h-24z" stroke-linejoin="round"/></g>
<g fill="#fff"><circle cx="184" cy="124.2" r="13.2"/><circle cx="206.4" cy="162.9" r="13.2"/><circle cx="161.6" cy="162.9" r="13.2"/><circle cx="184" cy="150" r="7"/><circle cx="292" cy="124.2" r="13.2"/><circle cx="314.4" cy="162.9" r="13.2"/><circle cx="269.6" cy="162.9" r="13.2"/><circle cx="292" cy="150" r="7"/><rect x="178" y="238" width="136" height="12" rx="6"/><rect x="178" y="274" width="104" height="12" rx="6"/><rect x="178" y="310" width="120" height="12" rx="6"/></g>
<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M136 240 l9 9 l17 -19"/><path d="M136 276 l9 9 l17 -19"/><path d="M136 312 l9 9 l17 -19"/></g></g></svg>`;
const WL_BRAND = `<div class="wl-brand">${WL_MARK}<span class="wl-name">AC CamList</span></div>`;
/* a new email account, before its address is confirmed: what was sent where, send again, or start over with another address.
   The line under the buttons holds every message it can show, laid one over another unseen, so a new message never moves the page */
const MAIL_SAYS = ["No email? Look in spam, or send it again.", "Sent again. It can take a minute; look in spam too.", "Sent a moment ago. Wait a minute, then try again.", "Couldn't send. Try again in a moment."];
function mailWaitHtml(bars, mail) {
  return `<section class="welcome">${bars}
    <div class="wl-text"><h1 class="wl-title">Check your email</h1>
    <p class="wl-lead">We sent a link to ${mail ? `<b class="wl-mail" dir="ltr">${esc(mail)}</b>` : "your email address."} Tap it to confirm, and the app goes on by itself.</p></div>
    <div class="wl-form wl-sign">
      <div class="wl-ins"><button class="btn wl-in pri" type="button" data-act="mail-resend">Send the email again</button>
      <button class="btn wl-in" type="button" data-act="mail-other">Use another email</button></div>
      <span class="hint wl-why mail-say"><span id="mailSay" aria-live="polite">${MAIL_SAYS[0]}</span>${MAIL_SAYS.slice(1).map(t => `<span class="vs" aria-hidden="true">${t}</span>`).join("")}</span>
      <div class="wl-foot"><button class="pv-link" type="button" data-act="privacy">Privacy</button></div>
    </div>
  </section>`;
}
/* on Android in the browser (not in the app itself): a card under the logo that offers the app (Ofir 20.12, option 2; its text says nothing of Word files, which nobody knows of yet) */
const wantsAndroidApp = () => typeof document !== "undefined" && isAndroid() && !hasAndroidApp() && !/^android-app:/.test(document.referrer || "");
const wlAndroidHtml = () => wantsAndroidApp() ? `<div class="wl-andbar"><span><b>On Android?</b><small>Get the app for your phone.</small></span><a class="btn sm" href="${HELPER_APK}" rel="noopener">${SAVE_ICON}<span>Get it</span></a></div>` : "";
/* the welcome's bars rise once an open (Ofir, 20.12: they jumped two or three times on landing). The page is drawn again as sign-in and
   the lists load: the same page is left as it is, and a changed one comes in still, without its rise */
let wlShown = "", wlRose = false;
function wlDraw(v) {
  const h = viewWelcome(), on = v.firstElementChild && v.firstElementChild.classList.contains("welcome");
  if (on && h === wlShown) return;
  v.innerHTML = h; wlShown = h;
  if (wlRose) v.firstElementChild.classList.add("still"); else wlRose = true;
}
function viewWelcome() {
  const bars = `<div class="wl-bars" aria-hidden="true"><div class="wl-top">${[1, 2, 3, 4, 5, 6].map(n => `<i style="--c:var(--b${n});--i:${n - 1}"></i>`).join("")}</div><div class="wl-low">${[6, 5, 4, 3, 2, 1].map((n, i) => `<i style="--c:var(--b${n});--i:${i}"></i>`).join("")}</div>${WL_BRAND}</div>`;
  if (signInOn() && mailPending() !== null) return mailWaitHtml(bars, mailPending());
  if (signInOn()) {
    // signing in is the way in (Ofir, 20.12, option C): Google, or an email and a password; a guest from before brings their lists along
    const n = app.productions.filter(p => !p.mainOf).length, back = n > 0;
    return `<section class="welcome">${bars}
    ${wlAndroidHtml()}<div class="wl-text">${back ? `<h1 class="wl-title">Sign in to go on</h1>` : `<h1 class="sr">AC CamList</h1>`}
    <p class="wl-lead">${back ? `AC CamList now keeps every list in an account. Your ${n === 1 ? "list comes" : `${n} lists come`} with you.` : "Camera gear lists from the rental house catalog, ready to send."}</p></div>
    ${back ? "" : `<ol class="wl-steps">${WELCOME_STEPS.map(([k, t, s], i) => `<li style="--tape:var(--tape-${k});--i:${i}"><span class="wl-n">${i + 1}</span><span><b>${t}</b><small>${s}</small></span></li>`).join("")}</ol>`}
    <div class="wl-form wl-sign">${back ? "" : `<p class="wl-head">Sign in to start</p>`}
      <div class="wl-ins"><button class="btn wl-in pri" type="button" data-act="acct-google" data-ask="1">Continue with Google</button>
      <button class="btn wl-in" type="button" data-act="acct-in" data-mail="1" data-ask="1">Continue with email</button></div>
      <span class="hint wl-why">${back ? "Already have an account? Sign in, and this phone's lists join it." : "Your lists stay in your account, safe, on every phone you use."}</span>
      <div class="wl-foot"><button class="pv-link" type="button" data-act="privacy">Privacy</button></div>
    </div>
  </section>`;
  }
  const name = (app.settings.me || {}).name || "";
  return `<section class="welcome">${bars}
    <div class="wl-text"><h1 class="wl-title">AC CamList</h1>
    <p class="wl-lead">Camera gear lists from the rental house catalog, ready to send.</p></div>
    <ol class="wl-steps">${WELCOME_STEPS.map(([k, t, s], i) => `<li style="--tape:var(--tape-${k});--i:${i}"><span class="wl-n">${i + 1}</span><span><b>${t}</b><small>${s}</small></span></li>`).join("")}</ol>
    <form class="wl-form" id="welcomeForm" autocomplete="off">
      <div class="field"><label for="wl-name">What's your name?</label><input id="wl-name" name="name" maxlength="80" autocomplete="name" enterkeyhint="go" value="${esc(name)}"></div>
      <span class="hint">It goes on your lists as 1st AC.</span>
      <button class="btn primary wl-go" type="submit">Get started</button>
    </form>
  </section>`;
}
/* what the app keeps, where, and who sees it (Ofir, 20.12); and the way to delete it all */
function viewPrivacy() {
  const signed = signInOn() && signedIn();
  return `${pageHead("Privacy", "")}
    <section class="pad"><div class="settings pv-page">
      <div class="set-group"><h3>What the app keeps</h3><p>Your lists, your settings, the rental forms you add, and a few numbers about your use: how many lists you made, exported and shared, and your time in the app.</p></div>
      <div class="set-group"><h3>Where</h3><p>On Google Firebase, in its Tel Aviv data center, and on this phone.</p></div>
      <div class="set-group"><h3>Who sees it</h3><p>Only you. The app's maker sees your account's name or email and the numbers about your use, never what is in your lists.</p></div>
      <div class="set-group"><h3>Your account</h3><p>You sign in with Google, or with an email and a password. Your lists stay in your account and come with you to every phone you sign in on.</p></div>
      ${signed ? `<div class="set-group"><h3>Delete everything</h3><p>Removes your lists, settings, forms and numbers from the app's server and from this phone, and the account itself. It can't be undone.</p><div><button class="btn danger" type="button" data-act="acct-del">Delete my account</button></div></div>` : ""}
    </div></section>`;
}
/* your name and phone, asked once right after signing up: they go at the top of every list as the 1st AC */
function meAskDialog() {
  const me = app.settings.me || {}, a = window.AC_AUTH, u = a && a.user ? a.user() : null, nm = me.name || (u && u.name) || "";
  showModal(`<form class="form dialog" id="meAskForm" autocomplete="off"><h3 class="plain">Your details</h3>
    <p class="hint" style="margin:0">They go at the top of every gear list you make, as the 1st AC. You can change them later in Settings.</p>
    <div class="field"><label for="ma-name">Your name</label><input id="ma-name" name="name" maxlength="80" autocomplete="name" enterkeyhint="next" value="${esc(nm)}" required></div>
    <div class="field"><label for="ma-phone">Your phone <small>(optional)</small></label><input id="ma-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" enterkeyhint="done" value="${esc(me.phone || "")}"></div>
    <div class="modal-actions"><span class="grow"></span><button class="btn primary" type="submit">Save</button></div></form>`);
}
/* delete the account and everything in it, after a second look */
function acctDelDialog() {
  showModal(`<div class="form dialog"><h3 class="plain">Delete your account?</h3>
    <p class="hint" style="margin:0">Your lists, settings, rental forms and numbers are removed from the app's server and from this phone, and the account itself. It can't be undone.</p>
    <p class="hint warn" id="delSay" style="margin:0" aria-live="polite"></p>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn danger armed" type="button" data-act="acct-del-go">Delete everything</button></div></div>`);
}
async function acctDelete(b) {
  const a = window.AC_AUTH, say = t => { const el = document.getElementById("delSay"); if (el) el.textContent = t; };
  if (!a || !a.deleteAll) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) { say("No internet connection. Try again when you're online."); return; }
  b.disabled = true; say("Deleting…");
  try { const r = await outWrap(a.deleteAll()); await wipeLocal();   // and everything the app kept on this phone
    if (r === "relogin") { try { localStorage.setItem("accam-del-said", "1"); } catch (e) {} }
    location.reload(); }
  catch (e) { console.warn(e); b.disabled = false; say("It didn't go through. Try again."); }
}
/* a production whose last shoot day has passed goes to the Archive by itself, the morning after (nothing is deleted); "Move to Archive" / "Restore" in its menu overrides that */
function lastDayOf(p) { const q = unit2Of(p); return [p.shootEnd || p.shootStart, q && (q.shootEnd || q.shootStart)].filter(Boolean).sort().pop() || ""; }
function isArchived(p) {
  if (p.arch === "on") return true; if (p.arch === "off") return false;
  const e = lastDayOf(p); return !!e && dayGap(e, todayIso()) >= 1;
}
/* the Archive's order (Ofir 22.12): the starred first, then the rest; each as on the start page, the last changed first */
const archOrder = list => [...list.filter(p => p.star), ...list.filter(p => !p.star)];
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
    const group = !!q && !only2, openG = group && !!(app.openProds && app.openProds.has(p.id));   // selecting keeps a group open as it was: nothing moves
    const shown = only2 ? q : p, t = totals(shown);
    const act = sel ? "pick-prod" : group ? "prod-toggle" : "open", target = sel || group ? p.id : shown.id;
    const unitRow = (x, label) => `<span class="pc-u"><span class="pc-un">${label}</span><span class="pc-uc">${cnt(x)}</span></span>`;
    const head = `<button class="pc-head" type="button" data-act="${act}" data-lp="prod" data-id="${esc(target)}" data-pid="${esc(p.id)}"${sel ? ` aria-pressed="${on}"` : group ? ` aria-expanded="${openG}"` : ""}>
      <span class="pc-top"><b dir="auto">${esc(p.name || "Untitled production")}</b>${group ? `<span class="pc-chev${openG ? " open" : ""}" aria-hidden="true"></span>` : posInt(shown.docVer) ? `<span class="pc-ver">Version ${posInt(shown.docVer)}</span>` : ""}</span>
      ${st ? `<span class="pc-status ${st.k}">${esc(st.t)}</span>` : ""}<span class="meta">${h ? `<span class="pc-house" data-house="${esc(h.id)}">${esc(h.name)}</span>` : ""}${only2 ? `<span class="unit-tag">2nd Unit</span>` : ""}${when ? `<span>Shoot ${esc(when)}</span>` : ""}${group ? "" : `<span>${cnt(shown)}</span>`}</span>
      ${group && !openG ? `<span class="pc-units">${unitRow(p, "Main Unit")}${unitRow(q, "2nd Unit")}</span>` : ""}
      ${openG ? "" : mixBar(group ? [p, q] : shown)}${sel ? `<span class="pc-mark" aria-hidden="true"><i>${on ? "✓" : ""}</i></span>` : ""}</button>`;
    const sub = openG ? `<div class="pc-subs">${[[p, "Main Unit"], [q, "2nd Unit"]].map(([x, label]) => `<button class="pc-sub" type="button" data-act="open" data-id="${esc(x.id)}"><span class="pc-top"><b>${label}</b>${x.docVer ? `<span class="pc-ver">Version ${x.docVer}</span>` : ""}</span><span class="meta"><span>${cnt(x)}</span></span>${mixBar(x)}</button>`).join("")}</div>` : "";
    // the Archive: a star on each card (Ofir 22.12); the starred come first. Its place is kept whether on or off: nothing moves
    const star = archPage ? `<button class="pc-star" type="button" data-act="pm-star" data-id="${esc(p.id)}" aria-pressed="${!!p.star}" aria-label="${p.star ? "Unstar" : "Star"} ${esc(p.name || "Untitled production")}"${sel ? " hidden" : ""}>${p.star ? "★" : "☆"}</button>` : "";
    // the start page (Ofir 23.12, option B): each production its own block, a bar on top in its rental house's colour
    return `<li><div class="prod-card${archPage ? " has-star" : ""}${sel ? " picking" : ""}${on ? " picked" : ""}${group ? " grouped" : ""}${openG ? " expanded" : ""}" data-id="${esc(p.id)}" style="--hc:${prodHc(p)}">${head}${sub}${star}</div></li>`;
  };
  const active = list.filter(p => !isArchived(p)), archived = list.filter(isArchived);
  const cards = active.map(cardOf).join("");
  if (archPage) return `${pageHead("Archive", `<span><span class="num">${archived.length}</span> past production${archived.length === 1 ? "" : "s"} · nothing is deleted</span>`)}
    <section class="pad${sel ? " home-sel archive-sel" : ""}${sel && app.selIn ? " sel-in" : ""}">${archived.length ? `<ul class="prod-list">${archOrder(archived).map(cardOf).join("")}</ul><p class="hint lp-hint"${sel ? " hidden" : ""}>${LP_HINT}</p>` : `<p class="hint">When a production's shoot is over it moves here. Nothing is deleted.</p>`}</section>${selDockHtml(sel, true)}`;
  const archOpen = false;
  const archRow = archived.length ? `<button class="arch-row" type="button" data-act="archive"><span><b>Archive</b> <span class="num">${archived.length}</span></span><span class="hint">Past productions</span>${CHEV_R}</button>` : "";
  // selecting (Ofir 23.12, a long press): nothing on the page goes away or moves; what can't be used meanwhile dims (.home-sel),
  // the + Create list button keeps its place unseen under the hint
  return `<section class="pad${sel ? " home-sel" : ""}${sel && app.selIn ? " sel-in" : ""}">
    ${greetHtml()}
    ${homeShortcuts()}
    ${list.length ? `<div class="home-head"><h3 class="home-sec">Productions <span class="num">${active.length}</span></h3><span class="hh-end"><button class="btn primary" type="button" data-act="new"${sel ? ` tabindex="-1" aria-hidden="true"` : ""}>+ Create list</button>${sel ? `<span class="hint sel-hint">Tap to select</span>` : ""}</span></div>` : ""}
    ${list.length ? `${cards ? `<ul class="prod-list home-list">${cards}</ul>` : `<p class="hint">No current productions.</p>`}${archRow}<p class="hint lp-hint">${LP_HINT}</p>` :
    app.readFailed && !app.productions.length ? `<div class="empty-state" role="status"><h3>Your lists can't be loaded right now.</h3>
      <p>They are safe in your account and will appear when it's back.</p></div>` :
    `<div class="empty-state"><h3>Start your first equipment list</h3>
      <p>Create a production, pick the rental house you're working with, then add gear from their catalog with a quantity for each item. Send the finished list as a PDF or a Word file.</p>
      <button class="btn primary" type="button" data-act="new">+ Create list</button>${homeAuthHtml(true)}</div>`}
    ${list.length ? homeAuthHtml(false) : ""}
  </section>${selDockHtml(sel, false)}`;
}
/* the top of a page outside a production: back, the title, and a line under it (the same row as a production's) */
/* a page's head, the same on every page off the start page: back, the page's name, a small button at the end; one row
   (a short line under it only where it says something the page doesn't) */
const pageHead = (title, sub, end) => `<section class="pad" data-keep="head"><div class="cam-bar"><button class="iconbtn cb-back" type="button" data-act="back" aria-label="Back" title="Back">${BACK_ICON_L}</button><h2>${title}</h2>${end || "<span></span>"}</div>${sub ? `<p class="pg-sub">${sub}</p>` : ""}</section>`;
/* a rental house's catalog, to look through without a production: search, filters and stars work; nothing is added here */
// The house picker: two to a row, and each colour dot in line with the dot above and below it (Ofir 23.12, via ACC Boss). The name
//   sits in a cell as wide as the widest name of its column: every name of the column is stacked in it unseen, in the pressed
//   weight, so the dot+name pair is centred, its dot at one x down the column at any text size, and pressing moves nothing. One
//   house alone on the last row is centred on its own
const houseSeg = (act, hid) => { const nm = x => x.name.split(" ")[0], n = HOUSES.length, solo = n % 2 ? n - 1 : -1;
  return `<div class="seg sm house-seg" role="group" aria-label="Rental house">${HOUSES.map((x, i) => { const col = i === solo ? [x] : HOUSES.filter((y, j) => j !== solo && j % 2 === i % 2);
    return `<button type="button" data-act="${act}" data-house="${esc(x.id)}" aria-pressed="${x.id === hid}" style="--hc:var(--house-${esc(x.id)}, var(--accent))"><span class="hz-dot" style="background:var(--house-${esc(x.id)}, var(--muted))" aria-hidden="true"></span><span class="hz-nm"><span>${esc(nm(x))}</span>${col.map(y => `<span class="hz-sz" aria-hidden="true">${esc(nm(y))}</span>`).join("")}</span></button>`; }).join("")}</div>`; };
function viewBrowse() {
  const p = cur(), h = houseById(p.houseId);
  return `${pageHead("Catalogs", `<span>${esc(h.name)} · <span class="num">${houseCount(h)}</span> items · to look through</span>`)}
    <section class="pad solo-house">${houseSeg("browse", h.id)}</section>
    <div class="tabpane browse-pane">${viewCatalog(p, h)}</div>`;
}
/* Find a lens on its own, from the start page: one rental house's lenses at a time, to look up (nothing is added) */
/* Find a lens from Add Gear (a list or a catalog): that list's house, no house tabs, and a lens can be added to the list */
function lensCtx() { const q = app.lensFrom; return q ? (q.browse ? q : findProd(q.id) || lensSolo()) : lensSolo(); }
function lensSolo() { const hid = houseById(app.settings.lensHouse) ? app.settings.lensHouse : HOUSES[0].id; if (!app.lensP || app.lensP.houseId !== hid) app.lensP = { id: "lens", browse: true, name: "", houseId: hid, items: {} }; return app.lensP; }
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
/* a production's colour (Ofir 23.12): its rental house's, so a list's block says whose it is at a glance; a list whose house the
   app doesn't know is neutral, never another house's colour */
const prodHc = p => p && houseById(p.houseId) ? `var(--house-${p.houseId})` : "var(--field-line)";
const LP_HINT = "Press and hold a production to select it: then edit, duplicate, archive or delete.";
/* the selection's bar (Ofir 23.12, ACC Boss ruling): what the long press's menu did, for what's selected. One selected: Edit
   details, Duplicate, Save as a list, Move to Archive (Restore, in the Archive), Delete; several: what works on several, the rest
   dimmed in place (never taken away: nothing moves). Cancel always. Each an icon over its word; the row wraps to a second row only
   where the screen is too narrow for its words (320px, large text) */
const SEL_ICONS = {
  edit: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  dup: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>`,
  list: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h7M3 6h.01M3 12h.01M3 18h.01"/><path d="M19 15v6M16 18h6"/></svg>`,
  arch: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/></svg>`,
  del: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>`,
};
function selDockHtml(sel, archPage) {
  if (!sel) return "";
  const n = sel.size, one = n === 1, id = one ? [...sel][0] : "";
  const b = (act, ic, word, ok, more = "", cls = "") => `<button class="btn sel-b${cls}" type="button" data-act="${act}"${more}${ok ? "" : " disabled"}>${SEL_ICONS[ic]}<span>${word}</span></button>`;
  return `<div class="dock pad sel-dock"><div class="dock-in"><div class="sel-top"><span class="summary-line"><b class="num">${n}</b> selected</span><button class="btn ghost" type="button" data-act="sel-cancel">Cancel</button></div>
    <div class="sel-acts" role="group" aria-label="With what's selected">${b("pm-edit", "edit", "Edit details", one, ` data-id="${esc(id)}"`)}${b("sel-dup", "dup", "Duplicate", n > 0)}${b("pm-savelist", "list", "Save as a list", one, ` data-id="${esc(id)}"`)}${b("sel-arch", "arch", archPage ? "Restore" : "Archive", n > 0, ` aria-label="${archPage ? "Restore from Archive" : "Move to Archive"}"`)}${b("sel-del", "del", "Delete", n > 0, "", " sel-del")}</div></div></div>`;
}
function deleteProductions(ids) {
  const set = new Set(ids);
  for (const id of ids) { const x = findProd(id); if (x && x.unit2) set.add(x.unit2); }  // a production goes with its 2nd Unit
  rfDropLater(app.productions.filter(x => set.has(x.id)).flatMap(formsOf));   // its forms' files go once Undo is over (rfSweep)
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
  showModal(`<div class="sheet"><div class="cs-head"><h3 class="plain">Start the 2nd Unit list</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div><p class="hint">The main list has ${n} item${n === 1 ? "" : "s"}. The 2nd Unit's list is often close to it.</p>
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
/* signing in (Ofir, 18.12): Google, or an email and a password, for an account without Google. One sheet for both:
   Sign in to an account that exists, Create account for a new one, and a reset mail for a forgotten password */
function authSheetHtml(google = true, say = "") {
  return `<div class="sheet auth-sheet"><div class="au-head"><h3 class="plain">Sign in</h3><button class="au-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    <p class="hint">Your lists are kept in your account, on every phone you sign in on.</p>
    ${google ? `<button class="btn wl-in" type="button" data-act="acct-google">Continue with Google</button>
    <div class="wl-or" aria-hidden="true"><span>or</span></div>` : ""}
    <form id="authForm" class="auth-form" novalidate>
      <div class="field"><label for="au-mail">Email</label><input id="au-mail" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="120" dir="ltr"></div>
      <div class="field"><label for="au-pw">Password</label><input id="au-pw" name="pw" type="password" autocomplete="current-password" minlength="6" maxlength="100" dir="ltr"></div>
      <p class="hint auth-say" id="authSay" aria-live="polite">${esc(say || PW_RULE)}</p>
      <div class="auth-go"><button class="btn" type="submit" name="go" value="up">Create account</button><button class="btn primary" type="submit" name="go" value="in">Sign in</button></div>
      <button class="btn ghost sm auth-forgot" type="button" data-act="acct-forgot">Forgot password?</button>
    </form></div>`;
}
function authSheet(google = true) { showModal(authSheetHtml(google)); const m = document.getElementById("au-mail"); if (m && !matchMedia("(pointer: coarse)").matches) m.focus(); }
function authSayIt(t, bad) { const el = document.getElementById("authSay"); if (el) { el.textContent = t; el.classList.toggle("bad", !!bad); } }
/* what went wrong, in words: Firebase's codes */
function authErr(e) {
  const c = (e && e.code) || "";
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return "Wrong email or password.";
  if (/email-already-in-use|credential-already-in-use/.test(c)) return "This email already has an account. Tap Sign in.";
  if (/weak-password|password-does-not-meet/.test(c)) return "The password needs " + PW_RULE.charAt(0).toLowerCase() + PW_RULE.slice(1);
  if (/invalid-email|missing-email/.test(c)) return "That email doesn't look right.";
  if (/too-many-requests/.test(c)) return "Too many tries. Wait a few minutes, or reset the password.";
  if (/network/.test(c)) return "No internet connection. Try again when you're online.";
  if (/operation-not-allowed/.test(c)) return "Sign-in with a password isn't turned on yet.";
  return "Sign-in didn't go through. Try again.";
}
/* the password rule for a new account: one short line, in the line that's always under the password. The same as Firebase's
   Password policy, which Ofir set to 8+ characters with a lowercase and an uppercase letter (20.12): a password the app takes, Firebase takes */
const PW_RULE = "8+ characters, with a capital and a small letter (A–Z, a–z).";
const pwOk = pw => pw.length >= 8 && /[a-z]/.test(pw) && /[A-Z]/.test(pw);
async function authEmail(f, how) {
  const a = window.AC_AUTH; if (!a || !a.emailIn) return;
  const email = f.elements.email.value.trim(), pw = f.elements.pw.value;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { authSayIt("That email doesn't look right.", true); f.elements.email.focus(); return; }
  // a new account's password follows the rule (Ofir, 20.12); an account made before it still signs in with its own
  if (how === "up" ? !pwOk(pw) : pw.length < 6) { authSayIt(how === "up" ? PW_RULE : "Wrong email or password.", true); f.elements.pw.focus(); return; }
  for (const b of f.querySelectorAll("button")) b.disabled = true;
  authSayIt(how === "up" ? "Creating your account…" : "Signing in…");
  try { await outWrap(how === "up" ? a.emailUp(email, pw) : a.emailIn(email, pw)); }
  catch (e) { console.warn(e); authSayIt(authErr(e), true); for (const b of f.querySelectorAll("button")) b.disabled = false; }
}
async function authForgot() {
  const a = window.AC_AUTH, f = document.getElementById("authForm"); if (!a || !a.reset || !f) return;
  const email = f.elements.email.value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { authSayIt("Type your email above, then tap Forgot password.", true); f.elements.email.focus(); return; }
  try { await a.reset(email); authSayIt(`A link to set a new password is on its way to ${email}.`); }
  catch (e) { authSayIt(authErr(e), true); }
}
function authGoogle() { const a = window.AC_AUTH; if (!a) { toast("Connecting… try again in a moment."); return; } if (a) outWrap(a.signIn()).catch(err => { console.warn(err); toast("Sign-in didn't go through. Try again."); }); }
/* the standalone app's account line: who is signed in, or why to sign in (inside Claude there is nothing to show) */
/* the account, as one button in the corner of Settings: Sign out, or Sign in once signed out */
function accountHtml() {
  const a = window.AC_AUTH; if (!a) return "";
  const u = a.user();
  return u ? `<button class="btn sm" type="button" data-act="acct-out" title="${esc("Signed in as " + (u.name || u.email || "you"))}">Sign out</button>`
    : `<button class="btn sm" type="button" data-act="acct-in" title="Sign in to keep your lists on every device">Sign in</button>`;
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
// cameras A to H only: anything else a stored copy holds is left out
const camKeys = p => { const ks = p && Array.isArray(p.camKeys) ? [...new Set(p.camKeys.filter(camOk))].slice(0, 8) : []; return ks.length ? ks : ["A"]; };
const camActive = p => (p && camOk(p.cam) && camKeys(p).includes(p.cam)) ? p.cam : camKeys(p)[0];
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
/* the 1st AC on a production: one quiet framed line under the title, the name only (Ofir 18.12); its frame follows the name, centred.
   A tap opens the name and phone under it; with no name yet they start open */
const AC_CARD = n => `<span class="k">1st AC</span><b dir="auto">${esc((n || "").trim() || "Add your name")}</b>`;
/* the 1st AC line only ever widens, never grows taller (Ofir 18.12): one line, at most the page less 10px on each side; a name too
   long for that steps its letters down until it fits */
function acFit() {
  const h = document.querySelector(".ac-head"); if (!h) return;
  h.style.fontSize = ""; let fs = parseFloat(getComputedStyle(h).fontSize) || 16;
  while (h.scrollWidth > h.clientWidth + 1 && fs > 9) { fs -= 0.5; h.style.fontSize = fs + "px"; }
}
if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("resize", () => { if (app.view === "form") acFit(); boxFit(); });
/* text that would spill out of its box at this width and text size (Ofir 20.12), decided once a page is drawn, never by a value:
   Lens Cards' and the Media calculator's controls go one under the other (labels over the buttons; tiles one a row),
   and a camera's name shrinks, down to 70%, until it fits its one line (past that, a second line) */
function spills(box) {
  const b = box.getBoundingClientRect(); if (!b.width) return false;
  const c = getComputedStyle(box), px = v => parseFloat(v) || 0, L = b.left + px(c.borderLeftWidth) + px(c.paddingLeft), R = b.right - px(c.borderRightWidth) - px(c.paddingRight);   // inside its padding: words in the padding spill too (29.12)
  const tw = document.createTreeWalker(box, 4); let t;
  while ((t = tw.nextNode())) { if (!t.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(t); const q = r.getBoundingClientRect(); if (q.width && (q.left < L - .5 || q.right > R + .5)) return true; }
  return false;
}
function boxFit() {
  if (typeof document === "undefined" || !document.createTreeWalker) return;
  document.querySelectorAll(".sel-acts").forEach(g => { g.classList.remove("c3"); if ([...g.querySelectorAll(".sel-b")].some(spills)) g.classList.add("c3"); });   // five a row, or three over two
  document.querySelectorAll(".lc-opts").forEach(o => { o.classList.remove("stack"); if ([...o.querySelectorAll(".cp-seg button, .cr-l")].some(spills)) o.classList.add("stack"); });
  document.querySelectorAll(".media-cam").forEach(m => { const ps = [...m.querySelectorAll(".mc-pair:not(.one)")]; ps.forEach(x => x.classList.remove("stack")); m.classList.add("fit-m");
    const s = ps.some(x => [...x.querySelectorAll(".mc-tile .t-l, .mc-tile .t-v")].some(spills)); const cs = [...m.querySelectorAll(".mc-card")]; cs.forEach(c => c.classList.remove("stack")); m.classList.add("fit-m"); const cb = cs.filter(c => [...c.querySelectorAll(":scope > .mc-tile .t-v")].some(spills)); m.classList.remove("fit-m"); if (s) ps.forEach(x => x.classList.add("stack")); cb.forEach(c => c.classList.add("stack")); });   // a card whose value has a word wider than its tile: the stepper under it (29.12)
  document.querySelectorAll(".ch-md").forEach(t => { t.style.fontSize = ""; t.style.whiteSpace = ""; const f0 = parseFloat(getComputedStyle(t).fontSize); let f = f0;
    const over = () => { const r = document.createRange(); r.selectNodeContents(t); return r.getBoundingClientRect().width > t.getBoundingClientRect().width + .01; };
    while (over() && f > f0 * .7) { f -= .5; t.style.fontSize = f + "px"; }
    if (over()) t.style.whiteSpace = "normal"; });   // still too long at 70%: a second line, never cut
}
if (typeof document !== "undefined" && document.fonts && document.fonts.ready) document.fonts.ready.then(() => boxFit());
function acCardHtml(ac, ph) {
  const open = !(ac || "").trim();
  return `<div class="ac-field${open ? " open" : ""}">
    <button class="ac-head" type="button" data-act="ac-toggle" aria-expanded="${open}" aria-controls="acEdit">${AC_CARD(ac)}${CHEV}</button>
    <div class="row2 ac-edit" id="acEdit"${open ? "" : " hidden"}>
      <div class="field"><label for="f-ac">1st AC name</label><input data-sug="ac" id="f-ac" name="ac" dir="auto" value="${esc(ac)}" enterkeyhint="next"></div>
      <div class="field"><label for="f-acphone">Phone</label><input data-sug="phone" id="f-acphone" name="acPhone" type="tel" inputmode="tel" value="${esc(ph)}" enterkeyhint="next"></div></div></div>`;
}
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
const CK_PH = "Add a line";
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
      <div class="nt-pane nt-padpane" id="ntPad" role="tabpanel"${tab === "pad" ? "" : " hidden"}><div class="nt-box">${ntBarHtml()}
        <div class="nt-ed${m.length ? "" : " empty"}" id="f-notes" contenteditable="true" dir="auto" role="textbox" aria-multiline="true" aria-label="Notepad" spellcheck="true">${ntHtml(m, false)}</div></div>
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
  const houses = HOUSES.map(h => `<button class="house-opt" type="button" data-act="pick-house" data-house="${h.id}" aria-pressed="${h.id === p.houseId}" style="--hc:var(--house-${esc(h.id)}, var(--accent))" ${hasItems && h.id !== p.houseId ? "disabled" : ""}><b>${esc(h.name.split(" ")[0])}</b><span><span class="num">${houseCount(h)}</span> items</span></button>`).join("");   // all of one size, two to a row in a row: the short name, as elsewhere (Ofir, 17.12)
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
      ${acCardHtml(p.ac, p.acPhone)}
      <div class="field"><span class="lbl" id="house-lbl">Rental house</span><div class="house-pick" id="housePick" role="group" aria-labelledby="house-lbl" data-value="${esc(p.houseId || "")}">${houses}</div>
        <span class="err" id="houseErr" hidden>Pick the rental house this list is for.</span>
        ${hasItems ? `<span class="hint">The rental house is locked while the list has items, since each list uses that house's catalog.</span>` : ""}</div>
      ${!editing && !src ? impStartHtml(savedLists()) : ""}
      <div class="row2">
        <div class="field"><label for="f-name">Production</label><input data-sug="prod" id="f-name" name="name" required value="${esc(p.name)}"></div>
        <div class="field"><label for="f-company">Production company</label><input data-sug="company" id="f-company" name="company" value="${esc(p.company)}"></div>
      </div>
      <div class="field"><label for="f-dp">DP</label><input data-sug="dp" id="f-dp" name="dp" value="${esc(p.dp)}" enterkeyhint="next"></div>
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
        <div class="nt-box">${ntBarHtml()}
        <div class="nt-ed${docNote.length ? "" : " empty"}" id="f-notes" contenteditable="true" dir="auto" role="textbox" aria-multiline="true" aria-labelledby="docnote-lbl" data-ph="Write a note for the camera list…" spellcheck="true">${ntHtml(docNote, false)}</div></div>
        <span class="hint">Printed on the camera list, under the production's details.</span>
        <input type="hidden" name="notes" value="${esc(ntPlain(docNote))}"><input type="hidden" name="notesRich" value="${esc(JSON.stringify(docNote))}"></div>
      <div class="form-actions">
        <div class="grow"><button class="btn primary" type="submit">${editing ? "Save details" : "Create"}</button>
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
    tip = cal.one ? "Tap the day." : cal.start ? "Tap the prep day, then the shoot days. The shoot days show faintly." : "Tap the prep day, then the shoot days.";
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
  if (cal.mode === "prep" && cal.one) { cal.prep = cal.prep === s ? "" : s; calRefresh(s); return; }
  // the production's prep day: one tap keeps it and goes straight on to the shoot days (Ofir, 17.12)
  if (cal.mode === "prep") { cal.prep = s; const t = cal.target; calDone(); calOpen("shoot", t); return; }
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
    <section class="pad"><div class="seg sm house-seg rules-seg" role="group" aria-label="Packages or rules">${[["pkg", "Packages"], ["clash", "Conflicts"]].map(([v, t]) => `<button type="button" data-act="rules-open" data-to="${v}" aria-pressed="${(clash ? "clash" : "pkg") === v}">${t}</button>`).join("")}</div>
    <div class="settings rules-page">${rulesGroups(clash ? "clash" : "pkg")}</div></section>`;
}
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
    <div class="set-group"><h3>Privacy</h3><p class="hint" style="margin:0">What the app keeps, where, and who sees it.</p>
      <div class="cat-io"><button class="btn sm" type="button" data-act="privacy">Privacy</button>${signInOn() && signedIn() ? `<button class="btn sm danger" type="button" data-act="acct-del">Delete my account</button>` : ""}</div></div>
    ${app.settings.noCardAsk ? `<div class="set-group"><h3>Cards after a camera</h3><div class="cat-tools"><span class="hint">Off: adding a camera doesn't suggest its cards.</span><button class="btn sm" type="button" data-act="card-ask">Turn on</button></div></div>` : ""}
    ${(() => { const rows = `<div class="cat-dates">${HOUSES.map(h => `<b>${esc(h.name)}</b><span>Updated</span><span class="cd-d">${esc(catUpdated(h))}</span>`).join("")}</div>`;
      const maker = catMaker();   // the shared catalog is the maker's
      // the items taken out of a catalog, to bring back: everyone's own (ACC Boss 29.12; the maker's only before), shown only when there are some
      const removed = HOUSES.map(h => { const n = hiddenItems(h).length; return n ? `<button class="btn sm" type="button" data-act="removed-list" data-house="${h.id}">${esc(h.name)} removed (${n})</button>` : ""; }).join("");
      return `${maker ? sharedHtml() : ""}<div class="set-group"><h3>Catalog</h3>${rows}${removed ? `<div class="cat-io">${removed}</div>` : ""}</div>`; })()}
    ${window.AC_STATS && (app.isAdmin || app.showIds) ? `<div class="set-group"><h3>About your use</h3>
      <p class="hint" style="margin:0">The app tells its maker how much it is used: your name, how many lists you made, exported and shared, and your time in the app. Never what is in your lists.</p>
      ${app.isAdmin ? `<div><button class="btn primary" type="button" data-act="admin-open">Control room</button></div>` : ""}
      ${app.isAdmin || app.showIds ? `<div class="acct-id"><span class="hint">Account ID</span><code>${esc(window.AC_STATS.uid)}</code><button class="btn sm" type="button" data-act="copy-uid">Copy</button></div>` : ""}
      ${!app.isAdmin && app.showIds ? `<div class="acct-id"><button class="btn sm" type="button" data-act="admin-check">Check Control room access</button></div>${app.adminSay ? `<p class="hint${app.adminWhy === "ok" ? "" : " warn"}" style="margin:0">${esc(app.adminSay)}</p>` : ""}` : ""}</div>` : ""}
    ${app.isAdmin ? `<div class="set-group" id="mailForms"><h3>Forms from mail</h3>
      <p class="hint" style="margin:0">Utopia's rental forms that reach your Gmail come into the app by themselves, each into its production. A small script in your own Google account does it. To set it up, once, on a computer:</p>
      <ol class="mf-steps">
        <li><a class="btn sm" href="https://script.new" target="_blank" rel="noopener">Open a new Apps Script</a> and name it AC CamList.</li>
        <li>Delete what's there and paste the code. <button class="btn sm" type="button" data-act="mail-copy" data-v="gs">Copy the code</button></li>
        <li>In Project Settings (⚙), tick "Show appsscript.json". Back in the editor, open appsscript.json, delete what's there and paste the settings. <button class="btn sm" type="button" data-act="mail-copy" data-v="json">Copy the settings</button></li>
        <li>Pick <b>setup</b> at the top and press ▶ Run. Allow it: Advanced → Go to AC CamList.</li>
      </ol>
      <p class="hint" style="margin:0">${app.settings.mailAt ? `Last form by mail: ${esc(new Date(app.settings.mailAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}.` : "No form has come by mail yet."}</p></div>` : ""}
    ${(isAndroid() || helperOn()) && !hasAndroidApp() ? `<div class="set-group" id="sendAppGroup"><h3>Word files on Android</h3>
      <p class="hint" style="margin:0">Android won't attach a Word file from the website by itself. The AC CamList app for Android does: tap Send, and the share menu opens with the Word file attached, for WhatsApp, Gmail or any other app. Your lists come with you.</p>
      ${app.helperMissing ? `<p class="hint warn">The Android app isn't on this phone yet. Get it below.</p>` : ""}
      <div><a class="btn" href="${HELPER_APK}" rel="noopener">${SAVE_ICON}<span>Get the Android app</span></a></div>
      <label class="check"><input type="checkbox" name="helperOn" ${helperOn() ? "checked" : ""}> The Android app is installed on this phone</label>
      <span class="hint">Once downloaded, open the file to install it. Android asks once to allow installs from your browser.</span></div>` : ""}
    <p class="set-ver" dir="ltr">${esc(verLine())}</p>
  </section>`;
}
/* the app's version, the last line of Settings (Ofir 22.12): the site's build, and in the Android app its own version too */
const verLine = () => { const w = typeof window !== "undefined" ? window : {}, s = w.AC_BUILD || "dev", a = typeof apkVersion === "function" ? apkVersion() : "";   // apkVersion (Build): the Android app's own, "" in a browser
  return a ? `App ${a} · Site ${s}` : `Version ${s}`; };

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
/* + a camera (Ofir 29.12, "no way back from the add-a-camera page"; ACC Boss): the new camera is made only by the sheet's own buttons
   (Start empty, Add to camera B). The ×, the phone's Back, Escape and a pull down only close it: the production stays exactly as it
   was, the same camera active, the same layout, the same place. With nothing to suggest, the camera is added at once, as before */
function camAddStart(p) {
  if (camKeys(p).length >= 8) return null;
  const from = camActive(p);
  if (camKitDialog(p, from)) return "sheet";
  camAddGo(p); return "empty";
}
function camAddGo(p) { const k = camAdd(p); if (k) camSwitch(p, k); return k; }
// the sheet's Add: the new camera, then the ticked lines from the camera it was started from, with their counts ([{ id, qty }])
function camAddKeep(p, from, rows) {
  if (!camKeys(p).includes(from)) return null;
  const k = camAddGo(p); if (!k) return null;
  for (const r of rows || []) { const src = camItems(p, from)[r.id]; if (!src) continue; p.items[r.id] = { ...JSON.parse(JSON.stringify(src)), qty: r.qty, auto: 0, autoWhy: undefined }; }
  applyDefaults(p); touch(p); return k;
}
function camKitDialog(p, from) {
  const g = camKitGuess(p, from), k = String.fromCharCode(65 + camKeys(p).length);   // the letter it will get
  if (!g.length) return false;
  let last = "";
  showModal(`<div class="sheet ck-sheet" data-from="${esc(from)}"><div class="cs-head"><h3 class="plain">Camera ${esc(k)}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    <p class="hint">A start from camera ${esc(from)}'s list. Untick what it doesn't need and change the counts; add anything else from Add Gear.</p>
    <div class="ck-list">${g.map(x => { const head = x.why !== last ? `<div class="ck-h">${esc(x.why)}</div>` : ""; last = x.why;
      return head + `<label class="ck-row" data-id="${esc(x.id)}"><input type="checkbox" checked><span class="ck-n" dir="auto">${esc(x.name)}</span><span class="stepper sm"><button type="button" data-act="ck-dec" aria-label="Fewer">−</button><input type="number" min="1" max="99" value="${x.qty}" aria-label="How many"><button type="button" data-act="ck-inc" aria-label="More">+</button></span></label>`; }).join("")}</div>
    <div class="modal-actions"><button class="btn" type="button" data-act="ck-skip">Start empty</button><span class="grow"></span><button class="btn primary" type="button" data-act="ck-ok">Add to camera ${esc(k)}</button></div></div>`);
  return true;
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

  /* one row at the top, the same on every page (and it stays put on a swipe): back, the name with the company and where the production stands, Export.
     With two units, a unit without a company or status keeps the empty line, so switching units doesn't move the page */
  const ou2 = otherUnit(p), ost = ou2 ? prodStatus(ou2) : null;
  /* the name, centred (Ofir 28.12, option 2 without a bar): " - " reads as a title and a subtitle under it, in the house's ink (the text
     stays as typed); its size fitted to it (fitName) */
  const nm = p.name || "Untitled production", nmS = nm.match(/^(.+?)\s+[-–—]\s+(.+)$/), phDir = /[\u0590-\u05FF]/.test(nm) ? "rtl" : "ltr";
  const phName = `<h2 class="ph-name" dir="${phDir}"${nmS ? ` aria-label="${esc(nm)}"` : ""}><span class="t"${nmS ? ' aria-hidden="true"' : ""}${typeof phFit !== "undefined" && phFit.size && phFit.has(phKey(nm)) ? ` style="font-size: ${phFit.get(phKey(nm))}px"` : ""}><bdi>${esc(nmS ? nmS[1] : nm)}</bdi></span>${nmS ? `<span class="s" aria-hidden="true"><bdi>${esc(nmS[2])}</bdi></span>` : ""}</h2>`;   // a screen reader hears the name as typed
  const sub = (p.company ? `<span class="ph-co" dir="auto">${esc(p.company)}</span>` : "") + (st ? `<span class="ph-st ${st.k}">${esc(st.t)}</span>` : "");
  const head = `<div class="prod-head ph-stack">
      <div class="ph-nav"><button class="iconbtn ph-back" type="button" data-act="back" aria-label="Back" title="Back">${BACK_ICON_L}</button><span class="grow"></span><button class="btn icon-btn lt-ico ph-camb" type="button" data-act="cam-add" aria-label="Add a camera (multicam)" title="Add a camera">${CAM_SM}<b aria-hidden="true">+</b></button><button class="btn icon-btn lt-ico ph-forms" type="button" data-act="rf-list" aria-label="Rental forms${formsOf(p).length ? ": " + formsOf(p).length : ""}" title="Rental forms">${RF_ICON}${formsOf(p).length ? `<i class="num">${formsOf(p).length}</i>` : ""}</button><button class="btn primary sm ph-export" type="button" data-act="preview" ${t.lines ? "" : "disabled"}>Preview &amp; export</button></div>
      <div class="ph-blk" dir="${phDir}">${phName}
      ${sub ? `<p class="ph-sub">${sub}</p>` : ou2 && (ou2.company || ost) ? `<p class="ph-sub" aria-hidden="true">&nbsp;</p>` : ""}</div>
    </div>`;
  // shoot and prep on one slim row; tap it to change the dates
  const dPart = (icon, label, val, more) => `<span class="pd1"><span class="pd1-i">${icon}</span><span class="pd1-t"><b>${label} ${esc(val)}</b>${more ? `<span class="pd1-m"> ${more}</span>` : ""}</span></span>`;
  const shootTxt = p.shootStart ? dPart(CHIP_CAL, "Shoot", fmtSpan(p.shootStart, p.shootEnd), "") : "";
  const prepTxt = p.prep ? dPart(PREP_ICON, "Prep", fmtDM(p.prep), "") : "";
  const extra = `<section class="pad" data-keep="extra"><div class="prod-head ph-extra">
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
  <nav class="navbar" role="tablist" aria-label="Production"><div class="navbar-in">
    ${[["add", "Add Gear", ""], ["list", "Camera List", t.lines || ""], ["fav", "Favorites", nFav || ""]].map(([k, label, n]) =>
      `<button class="nav-tab" role="tab" type="button" data-act="tab" data-tab="${k}" aria-selected="${app.tab === k}"><span class="nt-i">${NAV_ICON[k]}${k === "list" || k === "fav" ? `<span class="num"${k === "list" ? ` id="tabCount"` : ""}>${n}</span>` : ""}</span><span class="nt-l">${label}</span></button>`).join("")}
  </div></nav>`;
}

