/* ---------- More tools: the tools that aren't on the start page, one row each ---------- */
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

/* ---------- How it works: the "?" on the start page. One row per tool, in four groups; a tap opens a sheet over the page with a few lines
   and a small button to the tool, so nothing on the page moves (option A, Ofir 17.12) ---------- */
Object.assign(TAPE_ICONS, { phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', send: '<path d="M4 12 20 4l-4.5 16-3.8-6.7z"/><path d="M11.7 13.3 20 4"/>' });
/* each tool: id, icon, title, its line on the row, the sheet's lines (a list, or [term, text] pairs), and its buttons (act, label, extra attributes) */
const HELP = [
  ["Your list", [
    ["prods", "list", "Productions", "One list per job and rental house", [
      "<b>+ Create list</b>: name, rental house, DP, 1st AC, prep and shoot days. Start empty or from a saved list.",
      "<b>Add 2nd Unit</b> for its own crew and dates; its list can start as a copy.",
      "Press and hold a production to edit, duplicate, archive or delete it. A delete can be undone for a few seconds.",
      "After the last shoot day it moves to the <b>Archive</b> by itself. Nothing is lost."], [["new", "Create list"]]],
    ["add", "box", "Add Gear", "Search the house's catalog and add", [
      "Search with any words, or open a category. <b>+ Add</b>, then − and + for the quantity.",
      "Type a focal length (<b>50mm</b>) to see that lens and the ones around it.",
      "A camera suggests its cards. A lens that doesn't cover the sensor gets a warning.",
      "☆ keeps an item in Favorites. Tap a name for a private note."], []],
    ["camlist", "file", "Camera List", "Arrange and edit the lines", [
      "Drag a line by its grip, also to another section. Drag a section to reorder.",
      "The pencil on a line: its name, sub-items, and a note printed after it.",
      "<b>Add to …</b> at the end of a section types in a line of your own.",
      "<b>Copy from another list</b>, <b>Save as a list</b>, <b>Clear list</b>."], []],
    ["send", "send", "Send", "Word, PDF, WhatsApp, Email", [
      "<b>Preview & export</b> at the top of a production: Word, PDF, Copy, WhatsApp or Email.",
      "<b>Main Unit</b>, <b>2nd Unit</b> or <b>Both</b>. With several cameras: one, or <b>All</b> added up.",
      "<b>Edit document</b>: three layouts and your logo.",
      "Each time a changed list is sent, its version goes up."], []]]],
  ["Shortcuts", [
    ["pkg", "box", "Packages", "Comes with · Doesn't work with", [
      ["Comes with", "Add an item, and the items you set come in with it. Remove it, and they go too."],
      ["Doesn't work with", "Two items that don't go together, and what to use instead. Adding one asks: swap, or keep both."]],
      [["rules-open", "Open Packages", ` data-to="pkg"`], ["rules-open", "Open Doesn't work with", ` data-to="clash"`]]],
    ["favs", "star", "Favorites", "Your usual items and lists", [
      "☆ any item to keep it here, per rental house.",
      "<b>Save as a list</b> keeps a whole set of gear; add it to a production in one tap."], [["favs", "Open Favorites"]]],
    ["cats", "book", "Catalogs", "Look through, and set your order", [
      "Each rental house's catalog, to look through. Nothing is added from here.",
      "The pencil sets your own order, names and colors; your lists follow it."], [["catalogs", "Open Catalogs"]]]]],
  ["Tools", [
    ["mcalc", "card", "Media calculator", "How long a card records", [
      "Pick a list, or <b>No list</b> for any camera.",
      "Codec, resolution and frame rate give the bit rate; the card gives the time.",
      "<b>+ Add camera to compare</b> puts cameras side by side."], [["mcalc", "Open Media calculator"]]],
    ["cams", "idcard", "Multicam", "Cameras A to H, channels, cards", [
      "The camera + at the top of a production adds a camera.",
      "Each camera's operator, focus puller, codec, media, video and focus channels.",
      "<b>Compare</b> marks a channel used twice. <b>Create cards</b> to print."], [["cams", "Open Multicam"]]],
    ["lens", "lens", "Find a lens", "Slide the ruler through the house's lenses", [
      "Slide the focal ruler and the list runs with it; the lens in the middle grows a little.",
      "<b>Filter</b>, above the list: slide the stop, coverage and close-focus scales; tick lens types, mounts and makers. The orange numbers say how many lenses each choice leaves.",
      "Tap a lens for its full card. <b>Compare</b> puts several side by side."], [["lensfind", "Open Find a lens"]]],
    ["prep", "list", "Prep Checklist", "Tick the gear on prep day", [
      "Opens on the production whose prep is nearest.",
      "Tick each item, with a note on what needs attention. Your own to-dos and notes too."], [["prep", "Open Prep Checklist"]]],
    ["lenscard", "file", "Lens Cards", "Close focus cards to print", [
      "From a list's lenses, or lenses you type in.",
      "Cards or a table, three designs, six colors. Print the PDF at 100%."], [["lenscard", "Open Lens Cards"]]],
    ["notes", "note", "Notes and forms", "To-dos, notepad, rental forms", [
      "<b>Checklist</b> and <b>Notepad</b>, for a production or on their own.",
      "<b>Rental forms</b>: keep the house's forms, as a PDF or photo, with their versions."], [["notes", "Open Notes"]]]]],
  ["App", [
    ["settings", "person", "Settings", "Your details, sign-in", [
      "Your name and phone go into every new production.",
      "<b>Sign in</b> with Google to have your lists on every phone.",
      "Not signed in: your lists stay on this phone only."], [["settings", "Open Settings"]]]]],
];
const helpAll = () => HELP.flatMap(([, rows]) => rows);
/* every row of How it works one height, across its four groups: the tallest one's (found by tools/layout_check.js, 17.12) */
function helpEven() {
  if (typeof document === "undefined" || !document.querySelectorAll) return; const rows = [...document.querySelectorAll(".help-page .tool-row")]; if (!rows.length) return;
  rows.forEach(r => r.style.minHeight = ""); const h = Math.max(...rows.map(r => r.getBoundingClientRect().height)); rows.forEach(r => r.style.minHeight = Math.ceil(h) + "px");
}
if (typeof addEventListener === "function") addEventListener("resize", () => { if (app.view === "help") helpEven(); });
function viewHelp() {
  const row = ([id, icon, t, sub]) => `<button class="tool-row" type="button" data-act="help-sheet" data-id="${id}">${tile(icon, "hs-i")}<span class="tl-t"><b>${t}</b><span>${sub}</span></span>${CHEV_R}</button>`;
  const ios = iosBrowser() ? `<button class="tool-row" type="button" data-act="ios-help">${tile("phone", "hs-i")}<span class="tl-t"><b>On your iPhone</b><span>Put it on your Home Screen</span></span>${CHEV_R}</button>` : "";
  return `${pageHead("How it works")}
    <section class="pad help-page">
      ${HELP.map(([g, rows], i) => `<h3 class="help-gh">${g}</h3><div class="help-rows">${rows.map(row).join("")}${i === HELP.length - 1 ? ios : ""}</div>`).join("")}
    </section>`;
}
function helpSheet(id) {
  const h = helpAll().find(x => x[0] === id); if (!h) return;
  const [, icon, t, , lines, go] = h;
  const body = Array.isArray(lines[0]) ? `<dl class="help-dl">${lines.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`
    : `<ul class="help-facts">${lines.map(f => `<li>${f}</li>`).join("")}</ul>`;
  showModal(`<div class="sheet help-sheet"><div class="help-sh">${tile(icon, "hs-i")}<h3 class="plain">${t}</h3><button class="icon-btn" type="button" data-act="modal-close" aria-label="Close">✕</button></div>
    ${body}${go.length ? `<div class="help-go">${go.map(g => `<button class="btn sm" type="button" data-act="${g[0]}"${g[2] || ""}>${g[1]}${CHEV_R}</button>`).join("")}</div>` : ""}</div>`);
}
/* iPhone and iPad in a browser (not the Home Screen app): how to add it to the Home Screen. Shown once, on the start page; "I've added it" or
   "Not now" is kept in the settings (an account keeps it too). Never in the app opened from its icon (Ofir, 16.12) */
const iosDevice = () => typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
const iosStandalone = () => typeof navigator !== "undefined" && (navigator.standalone === true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches));
const iosBrowser = () => iosDevice() && !iosStandalone();
const iosNotSafari = () => /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|WhatsApp|Line\//.test(navigator.userAgent || "");
const IOS_SHARE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg>`;
const IOS_ADD = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;
function iosSheet() {
  const other = iosNotSafari();
  showModal(`<div class="sheet ios-sheet"><h3 class="plain">Put AC CamList on your iPhone</h3>
    <p class="hint">It opens like an app, full screen, and your lists stay on the phone.</p>
    ${other ? `<p class="ios-other">This page is open in another app. Copy its address and open it in Safari first.</p><div><button class="btn" type="button" data-act="ios-copy">${COPY_ICON}<span>Copy the address</span></button></div>` : ""}
    <ol class="ios-steps"><li><span class="n">1</span><span>Tap <b>Share</b> ${IOS_SHARE} at the bottom of Safari.</span></li>
      <li><span class="n">2</span><span>Tap <b>Add to Home Screen</b> ${IOS_ADD}. Scroll down if you don't see it.</span></li>
      <li><span class="n">3</span><span>Tap <b>Add</b>. From now on, open AC CamList from its icon.</span></li></ol>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="ios-done" data-v="later">Not now</button><button class="btn primary" type="button" data-act="ios-done" data-v="added">I've added it</button></div></div>`);
}
function iosMaybe() {
  if (app.view !== "home" || !iosBrowser() || app.settings.iosHint || document.getElementById("modal")) return;
  setTimeout(() => { if (app.view === "home" && !app.settings.iosHint && !document.getElementById("modal")) iosSheet(); }, 400);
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
  for (const s of allSections(p)) { const ls = (by[s.id] || []).filter(([, l]) => lineQty(l) > 0); if (ls.length) out.push([s, ls]); }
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
      body = `<div class="pc-bar"><div class="pc-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${c.n}" aria-valuenow="${c.ok}" aria-label="Gear checked"><i style="transform:scaleX(${(c.ok / c.n).toFixed(3)})"></i></div>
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
    body = `<div class="nt-pane nt-padpane"><div class="nt-box">${ntBarHtml()}
      <div class="nt-ed${m.length ? "" : " empty"}" id="f-notes" contenteditable="true" dir="auto" role="textbox" aria-multiline="true" aria-label="Notes" spellcheck="true">${ntHtml(m, false)}</div></div>
      <span class="hint pc-saved"><b id="pcSaved" class="me-saved" hidden>✓ Saved</b></span></div>`;
  }
  return `${pageHead("Prep Checklist")}
    <section class="pad pc-page">
      <div class="field lc-top"><select id="pc-list" aria-label="Which list"${listDir(curL && curL.name)}>${opts}</select></div>
      ${unitSw}
      <div class="pc-tabs" role="tablist">${p ? tabBtn("gear", "Gear", `${c.ok}/${c.n}`) : ""}${tabBtn("todo", "To‑do", td.length ? `${tdOk}/${td.length}` : "")}${tabBtn("notes", "Notes", d.pad.trim() ? "•" : "")}</div>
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
  if (bar) { bar.setAttribute("aria-valuenow", c.ok); bar.firstElementChild.style.transform = `scaleX(${c.n ? (c.ok / c.n).toFixed(3) : 0})`; }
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
const LC_LAYOUTS = { compact: "Compact", one: "Table" };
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
    const md = lensMod(it, sp), nm = lensShortName(it, sp), fd = frontShow(it, sp);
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
      <div class="lc-addrow"><input class="lc-in" id="lc-add" type="text" dir="auto" maxlength="120" autocomplete="off" placeholder="Add a lens" aria-label="Lens to add"><input class="lc-in lc-cfin" id="lc-addcf" type="text" maxlength="12" autocomplete="off" placeholder="CF" aria-label="Close focus, if the app doesn't know it"><button type="button" class="btn primary lc-addbtn" data-act="lc-add" aria-label="Add the lens">+</button></div>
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
      <div class="co-acts"><button class="btn primary" type="button" data-act="lc-save" ${card.n ? "" : "disabled"}>PDF</button><button class="btn" type="button" data-act="lc-share" ${card.n ? "" : "disabled"}>Share</button></div>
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
    const cv = await h2c(node, { scale: 2.5, backgroundColor: "#ffffff" });
    const pdf = new window.jspdf.jsPDF({ unit: "mm", format: [W, H], orientation: W > H ? "landscape" : "portrait" });
    pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, W, H);
    return pdf.output("blob");
  } finally { host.remove(); }
}
async function lcPdfGo(b, share) {
  const p = lcCur(); if (!p) return;
  const key = lcPdfKey(p), was = b.textContent;
  let blob = lcPdfMade && lcPdfMade.key === key ? lcPdfMade.blob : null;
  if (!blob) { b.disabled = true; b.textContent = "Making the PDF…"; try { blob = await lcPdf(p); lcPdfMade = { key, blob }; } catch (err) { console.warn(err); pdfMadeFail(err); b.disabled = false; b.textContent = was; return; } b.disabled = false; b.textContent = was; }
  const nm = (p.name || "").replace(/[\\/:*?"<>|]+/g, " ").trim(), name = (nm ? `${nm} - Lens Cards` : "Lens Cards") + ".pdf";
  await pdfOut(blob, name, share);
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
    const it = (ITEM.get(id) || {}).it, hit = camDevOf(it?.name || l.name || "", k);
    if (!hit) continue;
    const units = k === "vid" && l.tx !== undefined ? l.tx : k === "vid" && it && it.wlk ? it.wlk.t * lineQty(l) : lineQty(l);   // a kit fixed by its name: its transmitters x the pieces (Ofir 28.12)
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
/* + a camera on the cards (Ofir 29.12, as Camera B; ACC Boss): the new card waits aside until a camera is picked or typed in its
   picker; closing the picker (×, Back, Escape, a pull down) drops it, and the cards stay as they were */
function camNewStart(p, u2) { const list = camsOf(p); if (list.length >= 8) return null; const c = camNew(list, ""); c.man = 1; if (u2) c.u2 = 1; app.camPend = { pid: p.id, c }; return c; }
function camNewKeep(p) {
  const pd = app.camPend; app.camPend = null; if (!pd || pd.pid !== p.id) return null;
  const list = camsOf(p); if (list.length >= 8) return null;
  list.push(pd.c); if (!p.browse) camAutoFill(p); app.camK = pd.c.k; app.camU = undefined; app.camCmp = false; return pd.c;
}
const camPicked = p => app.camPend && app.camPend.pid === p.id ? app.camPend.c : camSel(p);   // the picker's camera: the waiting one first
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
    v.codec = r.c.n; v.px = r.md[1] ? `${r.md[1]}×${r.md[2]}` : ""; v.fps = c.rec.fps;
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
  const head = pageHead("Multicam", "", list.length > 1 ? `<button class="iconbtn cb-cmp" type="button" data-act="cam-cmp" aria-pressed="${cmp}" aria-label="Compare the cameras" title="Compare">${COLS_ICON}</button>` : "");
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
