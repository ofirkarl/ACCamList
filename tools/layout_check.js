// The layout check: run before every push of a visual change (Ofir, 17.12: "nothing off-centre, nothing asymmetric, nothing cut,
// nothing jumps"). It opens the built page in a real browser at phone widths and text sizes, and measures:
//   1. the page never scrolls sideways;
//   2. every text in a button, a chip, a tab or a row keeps its ink inside its own box (not just "one line");
//   3. what should sit in the middle does: equal space above and below, equal space left and right (SYM below);
//   4. what should match does: siblings of one role share one height (SAME below);
//   5. blocks stacked in a column keep one rhythm: the same space between every two, none sitting on the next (STACK below);
//   6. on every screen, no framed block sits on a framed block of another kind (Ofir 19.12: the empty list's card sat on the
//      first section). Blocks of one kind may touch: that is a sheet (the sections, the categories, the rows of a list).
//   7. OVERLAP (Ofir 22.12: "+ Add" sat over the last word of a name): no control's box (a button, an icon, the star, the globe,
//      a counter, a chip) covers another element's text ink, no two controls cover each other, and no two texts run into each other
//      (Ofir 23.12: a Camera List heading over its count). On every screen, and on Add Gear
//      and the Camera List of every rental house with every folder open, so every real name is measured, borderline ones included.
// Usage:  node tools/layout_check.js [src/build/ac-cam-list.html]
// Needs playwright-core (npm i playwright-core, or NODE_PATH to a folder that has it) and Chrome or Edge (CHROME=path to override).
const path = require("path"), fs = require("fs");
let chromium; try { ({ chromium } = require("playwright-core")); } catch (e) { console.error("playwright-core is not installed: npm i playwright-core (or set NODE_PATH)"); process.exit(2); }
const PAGE = (() => {   // the built page has no charset line (the published one gets it from build.py): a busy browser then guessed the encoding wrong
  // and the Hebrew regexes broke ("Range out of order", 29.12). A copy beside it, with the line first, is what is loaded
  const src = path.resolve(process.argv[2] || path.join(__dirname, "../src/build/ac-cam-list.html")), html = require("fs").readFileSync(src, "utf8");
  if (/<meta charset/i.test(html.slice(0, 1024))) return src;
  const out = src.replace(/\.html$/, "") + ".lc.html"; require("fs").writeFileSync(out, '<meta charset="utf-8">\n' + html); return out;
})();
const BROWSERS = [process.env.CHROME, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
const exe = BROWSERS.find(p => { try { return fs.existsSync(p); } catch (e) { return false; } });
const WIDTHS = [400, 360, 320], SIZES = [1, 1.3, 1.5];
// the page ready to measure: its script has run (a busy machine can take longer than a fixed wait) and its fonts are in
const ready = async pg => { const up = t => pg.waitForFunction(() => typeof app === "object" && typeof render === "function", null, { timeout: t });   // a busy machine: one reload and a longer wait before giving up (29.12: a 38-minute run lost to one slow page)
  try { await up(30000); } catch (e) { await pg.goto(pg.url()); await up(90000); } await pg.evaluate(() => document.fonts.ready.then(() => 0)); await pg.waitForTimeout(250); };
// the screens, each set up in the page (a production with a few items, the views by name)
const SCREENS = {
  home: `app.view = "home"; render();`,
  form: `app.formFor = null; app.view = "form"; render();`,
  // Start from with a saved list and Import a list in its menu (Ofir 20.12, option A)
  formimp: `app.isAdmin = true; app.settings.lists = [{ id: "L1", name: "רשימה בסיסית לפרסומת של יום אחד", houseId: "utopia", items: [] }]; app.formFor = null; app.view = "form"; render();`,
  addgear: `app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; render();`,
  // Copy to (Ofir 23.12, option C): the copy sheet's direction toggle on Copy from; Copy to one of my lists; Copy to a new list; the check
  cvfrom: `cvOn = true; app.pid = P.id; app.view = "production"; app.tab = "list"; render(); cpfOpen(P);`,
  cvold: `cvOn = true; for (const [n, h] of [["סדרה - דרמה עונה 2", "different"], ["Short film, night exteriors", "ag"]]) { const x = newProduction({ name: n, houseId: h }); app.productions.push(x); } app.pid = P.id; app.view = "production"; app.tab = "list"; render(); cpfOpen(P); app.cpf.dir = "to"; app.cpf.tgt = "old"; cpfRender();`,
  cvnew: `cvOn = true; app.pid = P.id; app.view = "production"; app.tab = "list"; render(); cpfOpen(P); app.cpf.dir = "to"; app.cpf.tgt = "new"; app.cpf.house = "different"; cpfRender();`,
  cvrev: `cvOn = true; const T = newProduction({ name: "סדרה - דרמה עונה 2", houseId: "different" }); app.productions.push(T); app.pid = P.id; app.view = "production"; app.tab = "list"; render(); cpfOpen(P); app.cpf.dir = "to"; cpfRender(); cvPick(T.id);`,
  // Preview & export on a phone (Ofir 23.12: "Tap to send" ran out of the WhatsApp button at 360px; the phone preview was never measured)
  preview: `app.pid = P.id; app.view = "production"; app.tab = "list"; render(); openPreview(P);`,
  camlist: `app.pid = P.id; app.view = "production"; app.tab = "list"; render();`,
  camqa: `app.pid = P.id; app.view = "production"; app.tab = "list"; render(); { const r = document.querySelector("#listSecs .qa"); r.scrollIntoView({ block: "center" }); qaOpen(r); }`,   // the add row open: Item | Sub-item | Note (Ofir 28.12)
  camqasub: `app.pid = P.id; app.view = "production"; app.tab = "list"; render(); { const r = document.querySelector("#listSecs .qa"); r.scrollIntoView({ block: "center" }); qaOpen(r); qaField(r, "sub"); }`,   // its Sub-item field: the item's chip, the word
  // the line's editor with its ⋯ open (Ofir 28.12): Replace…, Move to…, Duplicate, then Remove apart; and the two sheets
  edmenu: `app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = true; app.editing = Object.keys(P.items)[0]; render(); { const b = document.querySelector(".editor .ed-more"); b.scrollIntoView({ block: "center" }); addMenuOpen(b); document.activeElement.blur(); }`,
  rep: `app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = true; app.editing = Object.keys(P.items)[0]; P.items[app.editing].note = "A cam"; render(); repOpen(app.editing);`,
  mov: `app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = true; app.editing = Object.keys(P.items)[0]; render(); movOpen(app.editing);`,
  // the Camera List's ⋯ menu open (Ofir 25.12): Edit, Copy to/from, Save as a list, then Clear list apart
  camenu: `app.pid = P.id; app.view = "production"; app.tab = "list"; render(); addMenuOpen(document.querySelector(".tabpane .lt-more")); document.activeElement.blur();`,   // (as a finger leaves it: no keyboard focus ring on its first row)
  camempty: `Object.keys(P.items).forEach(k => delete P.items[k]); app.pid = P.id; app.view = "production"; app.tab = "list"; render();`,
  // an empty list with everything that can sit over its sections: a coverage warning, checked notes, the old-sections note
  camstack: `Object.keys(P.items).forEach(k => delete P.items[k]); P.byCat = false; const all = [...ITEM.keys()], cam = all.filter(id => { const c = ITEM.get(id).it.camera; return c && c.lensCheck && COV_RANK[c.sensor] === 4; }), len = all.filter(id => { const l = ITEM.get(id).it.lens; return l && COV_RANK[l.coverage] === 3; });
    if (cam.length && len.length > 1) { setQty(P, cam[0], 1); setQty(P, len[0], 1); setQty(P, len[1], 1); const i = coverageIssues(P)[0]; if (i) { P.covOk = { [covKey(i.cam.id, i.lenses[0].id)]: true }; } }
    app.pid = P.id; app.view = "production"; app.tab = "list"; render();`,
  homeempty: `app.productions.length = 0; app.view = "home"; render();`,
  homefail: `app.productions.length = 0; app.readFailed = true; app.view = "home"; render();`,   // the account can't be read and the phone has no lists (Build, ACC Boss 29.12)
  favs: `app.pid = P.id; app.view = "production"; app.tab = "fav"; render();`,
  addnone: `app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; app.q = "zzqqxx"; render();`,
  prep: `app.pid = P.id; app.view = "prep"; render();`,
  mcalc: `app.pid = P.id; app.view = "mcalc"; render();`,
  // the Media calculator's Compare (Ofir 31.12): its button under "+ Add camera to compare", and its page with 2 cameras, 4 (one camera twice,
  // cards of three sizes) and long names
  mcbtn: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["Sony Venice 2 Digital Motion Picture Camera (8K)", "utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render();`,
  mccmp2: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["Sony Venice 2 Digital Motion Picture Camera (8K)", "utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmp4: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["ARRI Alexa 35", "utopia"], ["Sony PXW-FX6", "utopia"], ["RED Komodo", "different"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmplong: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Blackmagic Design Pyxis 6K Cinema Box Camera (Leica L)"], ["Sony Venice 2 Digital Motion Picture Camera (8K)", "utopia"], ["RED DSMC3 V-Raptor 8K VV Digital Camera", "different"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  // Compare, round 2 (Ofir 1.1, B): with the pencil on (a grip on every row), and with rows folded and moved (the way back showing)
  mccmpedit: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["ARRI Alexa 35", "utopia"], ["Sony PXW-FX6", "utopia"], ["RED Komodo", "different"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; app.editCmp = true; render();`,
  mccmpfold: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["ARRI Alexa 35", "utopia"], ["Sony PXW-FX6", "utopia"], ["RED Komodo", "different"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.settings.mccShut = ["cs", "sensor", "file", "per"]; app.settings.mccOrder = ["total", "per", "codec"]; app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  // Compare scrolled down (Ofir 1.1, heading option 2): the slim line at the top, with normal and long names
  mccmpdown: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["ARRI Alexa 35", "utopia"], ["Sony PXW-FX6", "utopia"], ["RED Komodo", "different"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  // Compare's short names (Ofir 2.1, 3a): the longest short names, 4 and 2 cameras, at the top and scrolled (the slim line), light and dark
  mccmplong4: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Blackmagic Design Ursa Mini Pro 4.6K G2","utopia"],["Blackmagic Design Micro Cinema Camera","utopia"],["RED Komodo Monochrome 6K RF/EF/PL-Mount","utopia"],["Insta360 One RS 1-Inch 360 Edition","utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmplong2: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Insta360 One RS 1-Inch 360 Edition","utopia"],["Blackmagic Design Micro Cinema Camera","utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmpdarklong4: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Blackmagic Design Ursa Mini Pro 4.6K G2","utopia"],["Blackmagic Design Micro Cinema Camera","utopia"],["RED Komodo Monochrome 6K RF/EF/PL-Mount","utopia"],["Insta360 One RS 1-Inch 360 Edition","utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } theme.pref = "dark"; applyTheme(); app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmpdownlong4: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Blackmagic Design Ursa Mini Pro 4.6K G2","utopia"],["Blackmagic Design Micro Cinema Camera","utopia"],["RED Komodo Monochrome 6K RF/EF/PL-Mount","utopia"],["Insta360 One RS 1-Inch 360 Edition","utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmpdownlong2: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Insta360 One RS 1-Inch 360 Edition","utopia"],["Blackmagic Design Micro Cinema Camera","utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmpdowndark4: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Blackmagic Design Ursa Mini Pro 4.6K G2","utopia"],["Blackmagic Design Micro Cinema Camera","utopia"],["RED Komodo Monochrome 6K RF/EF/PL-Mount","utopia"],["Insta360 One RS 1-Inch 360 Edition","utopia"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } theme.pref = "dark"; applyTheme(); app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  mccmpdownlong: `app.settings.mcList = "none"; app.mcP = null; { const f = (n, h) => [...ITEM.keys()].find(k => ITEM.get(k).it.name === n && (!h || k.startsWith(h))); app.settings.mcFree = { any: [["Blackmagic Design Pyxis 6K Cinema Box Camera (Leica L)"], ["Sony Venice 2 Digital Motion Picture Camera (8K)", "utopia"], ["RED DSMC3 V-Raptor 8K VV Digital Camera", "different"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) }; } app.view = "mcalc"; render(); app.view = "mccmp"; render();`,
  cams: `app.pid = P.id; app.view = "cams"; render();`,
  lenscard: `app.pid = P.id; app.view = "lenscard"; render();`,
  archive: `app.view = "archive"; render();`,
  // the Archive with past productions, one starred (Ofir 22.12): the star on each card, the starred first; and a card's menu with Save as a list
  archlist: `P.arch = "on"; P.star = true; for (const [n, h] of [["פרסומת קפה - יום צילום ארוך", "different"], ["Short film, night exteriors", "ag"]]) { const x = newProduction({ name: n, houseId: h }); x.arch = "on"; app.productions.push(x); } app.view = "archive"; render();`,
  archsel: `P.arch = "on"; app.view = "archive"; app.sel = new Set([P.id]); render();`,   // the Archive while selecting (the long press's menu is gone, Ofir 23.12)
  homeone: `const mk = (n, h) => { const x = newProduction({ name: n, houseId: h }); app.productions.push(x); return x; }; const Q = [mk("Night exteriors - short film", "ag"), mk("סדרה - דרמה עונה 2", "different"), mk("Glikson test day", "glikson"), mk("Old list", "gone")]; app.view = "home"; app.sel = new Set([P.id]); render();`,   // selecting, one: every action of the bar
  homesel: `const mk = (n, h) => { const x = newProduction({ name: n, houseId: h }); app.productions.push(x); return x; }; const Q = [mk("Night exteriors - short film", "ag"), mk("סדרה - דרמה עונה 2", "different"), mk("Glikson test day", "glikson"), mk("Old list", "gone")]; app.view = "home"; app.sel = new Set([P.id, Q[1].id]); render();`,   // selecting, several: the one-only actions dimmed in place
  rules: `app.view = "rules"; render();`,
  browse: `app.browseP = { id: "browse", browse: true, name: "", houseId: "different", items: {} }; app.view = "browse"; app.tab = "add"; app.cat = "all"; render();`,   // until 23.12 this opened Home (no browseP)
  favout: `app.view = "favs"; render();`,
  favlists: `savedLists().push({ id: "lc-sl", name: "Ronin 4D", houseId: "utopia", note: "גיבוי", items: H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 50 === 0).slice(0, 9).map(it => ({ id: it.id, name: it.name, qty: 2 })) }, { id: "lc-sl2", name: "סט עדשות קומפקטי לצילומי יד", houseId: "utopia", items: [] }); app.pid = P.id; app.view = "production"; app.tab = "fav"; app.favTab = "lists"; render();`,   // Favorites > Lists in a production: each list names its house (ACC Boss 29.12)
  favoutlists: `savedLists().push({ id: "lc-sl", name: "Ronin 4D", houseId: "utopia", items: H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).slice(0, 9).map(it => ({ id: it.id, name: it.name, qty: 2 })) }); app.settings.favHouse = "utopia"; app.favTab = "lists"; app.view = "favs"; render();`,   // the same from Home   // Favorites from Home, with the house picker
  // Add Gear's edit mode three deep (Ofir 24.12, option B): Diff-e-rent's Filters › Diffusers › Black Pro-Mist open, each open block ending in
  // one "+" with its folder's name; and the same with the folder's "+" menu open (New item / New folder in Black Pro-Mist), floating
  editdeep: `const E = newProduction({ name: "T", houseId: "different" }); app.productions.push(E); app.pid = E.id; app.view = "production"; app.tab = "add"; app.editCat = true; app.open = new Set(["filters", "filters/diffusers", "filters/diffusers/Black Pro-Mist"]); render();`,
  editmenu: `const E = newProduction({ name: "T", houseId: "different" }); app.productions.push(E); app.pid = E.id; app.view = "production"; app.tab = "add"; app.editCat = true; app.open = new Set(["filters", "filters/diffusers", "filters/diffusers/Black Pro-Mist"]); render(); const pb = document.querySelector('details[data-k="filters/diffusers/Black Pro-Mist"] > ul.items > li.add-plus .add-pl'); pb.scrollIntoView({ block: "center" }); addMenuOpen(pb); document.activeElement.blur();`,   // (its choices at rest: the first one's focus tint is a state, not a frame)
  // the tool row stuck at the top while the list scrolls (Ofir 22.12): measured scrolled down, below
  camstuck: `app.pid = P.id; app.view = "production"; app.tab = "list"; render();`,
  camshut: `app.pid = P.id; app.view = "production"; app.tab = "list"; allSections(P).forEach(s => app.open.add("secx/" + s.id)); render();`,
  // the Camera List in edit mode (Ofir 24.12, one model with Add Gear): each line's end-cap (the product page over Edit), Clear list in Copy's place; then a line's editor open
  camedit: `app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = true; render();`,
  camsearch: `app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = false; render(); sbarOpen(document.querySelector(".sbar"));`,   // the field stretched to Cancel (Ofir 24.12, S2)
  addsearch: `app.pid = P.id; app.view = "production"; app.tab = "add"; app.editCat = false; render(); sbarOpen(document.querySelector(".sbar"));`,
  cameditor: `app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = true; app.editing = Object.keys(P.items)[0]; render();`,
  lensfind: `app.lensFrom = null; app.view = "lensfind"; render();`,
  apk: `app.view = "home"; render(); showModal(apkSheetHtml(57));`,
  impopen: `app.isAdmin = true; app.formFor = null; app.view = "form"; render(); const hp = document.getElementById("housePick"); if (hp) hp.dataset.value = "utopia"; impOpen();`,
  // dictation, recording (Ofir 22.12, A): the mic pressed, the box ringed; nothing moves
  impmic: `app.isAdmin = true; app.formFor = null; app.view = "form"; render(); const hp = document.getElementById("housePick"); if (hp) hp.dataset.value = "utopia"; impOpen(); const m = document.querySelector('[data-act="imp-mic"]'); if (m) m.setAttribute("aria-pressed", "true");`,
  impog: `app.formFor = null; app.view = "form"; render(); impState = { hid: "utopia", rows: impParse("2x Alexa Mini", "utopia"), ready: false, text: ["2x Alexa Mini", "רשימת ציוד ליום צילום ארוך מאוד עם שם ארוך", "Cooke S4 25mm"].join(String.fromCharCode(10)), src: "רשימת ציוד - יום צילום 1" }; impReview(); impOg();`,
  // Check the import, a part that came with its item (Ofir 21.12, option A): "+ USB HUB (with this item)", Own line, ×
  // a wireless set's TX / RX in the review (Ofir 21.12, option B)
  imptx: `app.view = "home"; render(); impState = { hid: "utopia", text: "", rows: impParse(["1* סט בולט 750 משדר + 2* מקלטים", "Easyrig"].join(String.fromCharCode(10)), "utopia"), ready: false }; impReview();`,
  // a filter set: what it holds, one panel (Ofir 21.12, option C)
  impset: `app.view = "home"; render(); impState = { hid: "utopia", text: "", rows: impParse(["2* set TIFFEN black satin", "Black Pro-Mist SETS", "Easyrig"].join(String.fromCharCode(10)), "utopia"), ready: false }; impReview(); impState.rows[0].set.on = [1]; impReview();`,
  // a saved list made at Fitussi, picked for a Utopia production (Ofir 22.12): the same Check the import
  implist: `app.view = "home"; render(); impState = { hid: "utopia", text: "", rows: impParse({ items: [{ id: "fitussi:arri-alexa-mini", qty: 2, note: "A cam" }, { id: "fitussi:easyrig-mini", qty: 1 }, { name: "שום פלפל ושמן זית", section: "Other", qty: 3 }] }, "utopia"), ready: false, src: "My Alexa list", list: "L" }; impReview();`,
  // screw-in filters for the list's lenses (Ofir 21.12, option B): a size button each, the lens key under them, one size let go
  impscr: `app.view = "home"; render(); impState = { hid: "utopia", text: "", rows: impParse(["1* Cooke SP3 Full-Frame 6-Lens Prime Set", "1* Sony FE 14mm f/1.8 GM", "פילטרים מתברגים:", "2* POLA", "Easyrig"].join(String.fromCharCode(10)), "utopia"), ready: false }; impReview(); impState.rows.find(r => r.scr).scr.on = [1]; impReview();`,
  impkid: `app.view = "home"; render(); impState = { hid: "utopia", text: "", rows: impParse(["MacBook Pro + USB HUB", "Slate + Marker", "Alexa Mini"].join(String.fromCharCode(10)), "utopia"), ready: false, showFound: true }; impReview();`,
  // Check the import, one line split in 3 (Ofir 21.12): each row with its Split, the parts together under the line
  impsplit: `app.view = "home"; render(); impState = { hid: "utopia", text: "", rows: impParse(["2x Alexa Mini", "24v Brick for Alexa Mini + Charger x4", "משהו שלא קיים", "Easyrig"].join(String.fromCharCode(10)), "utopia"), ready: false }; impReview(); impSplit(1); impSplit(1);`,
  // the lens editor (a lens's Edit item): its Mount chips, 14 since 28.12 (Catalog added RF, Z, F, X), wrap inside the sheet
  lnedit: `app.pid = P.id; app.view = "production"; app.tab = "add"; render(); catEditDialog(H, "utopia:dzofilm-vespid-40mm-t2-1-lens-ff-pl-mount");`,
  lfdrop: `app.lensFrom = { browse: true, houseId: "different" }; lf.cur = 85; app.view = "lensfind"; render(); lfOpen();`,
  lenslist: `app.pid = P.id; app.lensFrom = P; app.view = "lensfind"; render();`,
  // a lens's card, its front (Ofir 23.12): figures that differ in Lens by lens (SP3: a THREAD row; Radiance: a Ø row), a single lens on its own row (Filter thread 67 mm)
  lfsp3: `app.lensFrom = { browse: true, houseId: "utopia" }; app.view = "lensfind"; render(); lfSheet("utopia:cooke-sp3-full-frame-6-lens-prime-set");`,
  lfthr: `app.lensFrom = { browse: true, houseId: "utopia" }; app.view = "lensfind"; render(); lfSheet("utopia:thypoch-simera-c-100mm-t1-9-ff-e-mount");`,
  lfrad: `app.lensFrom = { browse: true, houseId: "utopia" }; app.view = "lensfind"; render(); lfSheet("utopia:zeiss-supreme-prime-radiance-diamond-6-lens-set-pl-mount");`,
  notes: `app.view = "notes"; render();`,
  settings: `app.view = "settings"; render();`,
  settingsrm: `for (const hid of ["utopia", "different"]) { const H = houseById(hid), ids = [...ITEM].filter(([, e]) => e.h === H).slice(0, 2).map(([id]) => id); for (const id of ids) catEdits(hid).hidden[id] = true; } applyCatalog(); app.view = "settings"; render();`,   // Settings › Catalog with the "<house> removed (n)" buttons (every user, 29.12)
  help: `app.view = "help"; render();`,
  tools: `app.view = "tools"; render();`,
  // an account for everyone (Ofir 20.12): the sign-in screen (first open, and a guest from before), Privacy, Your details
  signin: `window.AC_CONFIG = { firebase: {} }; window.AC_AUTH = { user: () => null, emailIn() {} }; app.productions.length = 0; app.view = "welcome"; render();`,
  signback: `window.AC_CONFIG = { firebase: {} }; window.AC_AUTH = { user: () => null, emailIn() {} }; app.view = "welcome"; render();`,
  mailwait: `window.AC_CONFIG = { firebase: {} }; window.AC_AUTH = { user: () => ({ name: "", email: "noa.levi@example.com", verified: false }), emailIn() {} }; app.productions.length = 0; app.view = "welcome"; render();`,
  signand: `Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile" }); window.AC_CONFIG = { firebase: {} }; window.AC_AUTH = { user: () => null, emailIn() {} }; app.productions.length = 0; app.view = "welcome"; render();`,
  authsheet: `window.AC_CONFIG = { firebase: {} }; window.AC_AUTH = { user: () => null, emailIn() {} }; app.productions.length = 0; app.view = "welcome"; render(); authSheet(true);`,
  privacy: `window.AC_CONFIG = { firebase: {} }; window.AC_AUTH = { user: () => ({ name: "N" }), emailIn() {} }; app.view = "privacy"; render();`,
  meask: `app.view = "home"; render(); setTimeout(meAskDialog, 30);`,
  // an item straight in a category, at its top (Ofir 25.12: "Monitor Wheel Stand" sat in a frame on the block's frame), under a long category name (its open-all arrow beside the name)
  catdirect: `const c = DATA.rental_houses.find(h => h.id === "utopia").categories.find(c => c.name === "Camera Accessories"), it0 = c.subcategories[0].items[0], t = Object.assign({}, it0, { id: "utopia:lc-direct", name: "Monitor Wheel Stand" }); if (!c.direct.items.some(x => x.id === t.id)) { c.direct.items.push(t); ITEM.set(t.id, { it: t, h: DATA.rental_houses.find(h => h.id === "utopia"), c, s: c.direct }); } app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; app.open.add(c.id); render(); document.querySelectorAll('#tree details.cat[data-k="' + c.id + '"] details[data-k]').forEach(d => app.open.add(d.dataset.k)); render(); const sm = document.querySelector('#tree details.cat[data-k="' + c.id + '"] > summary'); window.scrollTo(0, scrollY + sm.getBoundingClientRect().top - 140);`,
  // Share AC CamList: which phone the link goes to (Ofir 24.12, option B)
  share: `app.view = "home"; render(); showModal(shareAskHtml());`,
  // + a camera, its sheet (Ofir 29.12, from his phone: "FXLion BM-HV300 B-Mount Battery – 28.8V / 293Wh" ran over its row, and no way back):
  // the ×, each name inside its row with equal space above and below
  camkit: `app.pid = P.id; app.view = "production"; app.tab = "list"; { const f = re => [...ITEM.keys()].find(id => ITEM.get(id).h.id === "utopia" && re.test(ITEM.get(id).it.name)); setQty(P, f(/BM-HV300 B-Mount/i), 4); setQty(P, f(/^ARRI Alexa Mini LF$/), 1); } render(); camAddStart(P);`,
  // states EDGE adds (Code review, 29.12): a picked item in Add Gear's edit mode, the undo bar, a 2nd Unit, Multicam with 3 cameras (and one on the 2nd Unit), the admin page
  addsel: `const E = newProduction({ name: "T", houseId: "different" }); app.productions.push(E); app.pid = E.id; app.view = "production"; app.tab = "add"; app.editCat = true; app.open = new Set(["filters", "filters/diffusers"]); render(); const r = document.querySelector("#tree li.item.edit[data-row]"); if (r) catSel.add(r.dataset.row); selMode.on = true; selPaint();`,
  undo: `app.view = "home"; render(); undoable("Removed", "ARRI Alexa Mini LF", () => {});`,
  unit2: `const Q = copyProduction(P, { name: P.name, mainOf: P.id }); app.productions.push(Q); P.unit2 = Q.id; app.pid = P.id; app.view = "production"; app.tab = "list"; render();`,
  multicam: `P.cams = []; for (let i = 0; i < 3; i++) P.cams.push(camNew(P.cams, "")); app.pid = P.id; app.view = "cams"; render();`,
  multicam2: `const Q = copyProduction(P, { name: P.name, mainOf: P.id }); app.productions.push(Q); P.unit2 = Q.id; P.cams = []; for (let i = 0; i < 3; i++) { const c = camNew(P.cams, ""); if (i === 2) c.u2 = 1; P.cams.push(c); } app.pid = P.id; app.view = "cams"; render();`,
  admin: `app.isAdmin = true; app.adminData = []; app.view = "admin"; render();`,
  adminwarn: `app.isAdmin = true; window.AC_STATS = Object.assign(window.AC_STATS || {}, { uid: "me", refused: { at: Date.now() - 3600e3, code: "permission-denied" } }); app.adminData = [{ uid: "u2", name: "דנה כהן", account: "dana@example.com", signedIn: true, lists: 3, lenses: [{ n: "Old lens" }, { n: "Another" }], dev: { d1: { mins: 40, exports: 2, made: 3, days: 4, first: Date.now() - 9e8, last: Date.now() - 864e5 } } }]; app.view = "admin"; render();`,   // the Control room with a user, its warning line and old lens names (from Build 29.12)
};
// things that sit in the middle of their space: [screen, selector, what is above it, what is below it]
//   "prev" = the element before it; "parentEnd" = the inner bottom edge of its parent section
// the screens whose writing fields FL measures (their line's contrast, nothing moving on focus)
const FL_SCREENS = ["form", "formimp", "cameditor", "addgear", "camlist", "camsearch", "impopen", "notes", "settings", "lensfind", "lnedit", "authsheet", "meask", "cvnew", "rep", "edmenu", "prep"];
// and New production in each rental house's tint (the page wears the house picked): its fields' line on each tinted page
const FL_EXTRA = Object.fromEntries(["utopia", "fitussi", "different", "ag", "glikson"].map(h => [`form-${h}`, `app.formFor = null; app.view = "form"; render(); document.querySelector('.house-opt[data-house="${h}"]').click();`]));
const SYM = [
  ["camlist", "#listSecs .sec-body > .qa", "prev", "#listSecs .section"],
  ["share", "#modal .share-ask .modal-actions.pair", "prev", ".modal-card"],   // the two answers as far under the title as above the sheet's end
];
// rows that must match from one screen to the next (Ofir 18.12: swiping Add Gear -> Camera List, the rows and the gap under the
//   tool row must not change): [screen, row selector, icon in the row, tool row]; every screen in ROWS is measured and compared
const ROWS = [
  ["addgear", "#tree > details.cat:not([open])", "summary .tape", ".tabpane > .bar.pad"],
  ["camshut", "#listSecs .section.closed", "h3 .tape", ".tabpane .list-tools"],
];
// something with equal space to the thing above and the thing below: [screen, above, it, below]
const BETWEEN = [
  ["form", ".prod-head", ".ac-head", ".ac-edit:not([hidden]), #house-lbl"],   // open (no name yet): the same 16 to the name field
  ["editdeep", ".tabpane > .bar.pad", "#tree .ed-tools", "#tree > details.cat"],   // edit mode's tools line (+ Category), as far from the bar as from what follows (Ofir 24.12)
];
// blocks stacked in a column: [screen, column, its blocks, the space]; each block is measured by what you see of it (its frame,
//   or for a frameless block the frames inside it, such as the search box in the tool row); every gap must be the same
const STACK = [
  ["archlist", "#view .prod-list", ":scope > li", 12],   // the Archive's cards, one rhythm (Ofir 22.12)
  ["homesel", "#view .prod-list.home-list", ":scope > li", 12],   // the start page's blocks, one rhythm (option B, Ofir 23.12)
  ["cvrev", "#modal .imp-review .ck-list", ":scope > .imp-fold, :scope > .imp-found:not([hidden]), :scope > .imp-grp", 14], ["impsplit", "#modal .imp-review .ck-list", ":scope > .imp-fold, :scope > .imp-found:not([hidden]), :scope > .imp-grp", 14],   // the check, full screen: its blocks one rhythm (option C, Ofir 23.12)
  ["camempty", "section.pad:has(> #listSecs)", ":scope > .list-tools, :scope > .empty-state, :scope > #listSecs", 16],
  ["camstack", "section.pad:has(> #listSecs)", ":scope > .list-tools, :scope > .bycat-ask, :scope > .warnbox, :scope > .cov-done, :scope > #listSecs", 16],
];
// the lines inside a row keep one rhythm (Ofir 23.12): the space from the row's top line (its border, or a divider drawn by its
//   ::before) to its first line, between every two of its lines, and from its last line to its bottom are all the same: [screen,
//   rows, the space or null for "all the same as each other", the parts whose own children are lines when they wrap]. A line is
//   a band of what's in the row; things side by side are one band, and a wrapping group of chips stays one line
const LINES = [
  ["cvrev", "#modal .imp-review .imp-row", 12, ".imp-sub"], ["impsplit", "#modal .imp-review .imp-row", 12, ".imp-sub"], ["impset", "#modal .imp-review .imp-row", 12, ".imp-sub"], ["impkid", "#modal .imp-review .imp-row", 12, ".imp-sub"],   // the check's rows (option B)
  ["cvrev", "#modal .imp-review > .au-head", null], ["impsplit", "#modal .imp-review > .au-head", null],   // its head: as much above as below
];
// things in one column of a grid keep a mark at one x (Ofir 23.12, via ACC Boss: each house's dot in line with the dots above and
//   below it): [screen, the items, the mark in each]; items whose left edges match are a column, and a column of one (a house alone
//   on its row, centred) is not measured
const COLX = [
  ["browse", ".house-seg > button", ".hz-dot"], ["favout", ".house-seg > button", ".hz-dot"],
];
// things that sit at one x all down the screen, whatever row they are in (Ofir 24.12, via ACC Boss: edit mode's pencil in one column, at
//   every depth; the favorite and the product page each at one x on every row, his phone 24.12): [screen, selector]; every one's middle
//   within 1px of the others' (the every-name sweep checks the same in every house at every size)
const XLINE = [
  ["editdeep", "#tree li.item.edit > .cap > .ed-pen"], ["camedit", "#listSecs li.line.edit .cap > .ed-pen"], ["cameditor", "#listSecs li.line.edit .cap > .ed-pen"],
  ["addgear", "#tree li.item > .info > .tools > .star"], ["addgear", "#tree li.item > .info > .tools > :is(.ext, .ext-gap)"],
  ["camlist", "#listSecs li.line > .l-g2 > .tools > .star"], ["camlist", "#listSecs li.line > .l-g2 > .tools > :is(.ext, .ext-gap)"],
];
// things of one role that share one height: [screen, selector]
const SAME = [
  ["share", "#modal .share-ask .modal-actions.pair > .btn"],   // Android and iPhone, one height
  ["impopen", "#modal .imp-sheet .modal-actions > *, #modal .imp-voice > *, #modal .imp-lang > button"], ["impmic", "#modal .imp-sheet .modal-actions > *, #modal .imp-voice > *, #modal .imp-lang > button"],   // the dictation row, one height (Ofir 22.12, A)
  ["archlist", "#view .pc-star"],   // the Archive's stars, one size
  ["imptx", "#modal .imp-row .tx-pill, #modal .imp-split"], ["impset", "#modal .imp-gr"], ["impset", "#modal .imp-set-bar .btn"], ["impscr", "#modal .imp-gr"], ["impscr", "#modal .imp-set-bar .btn"],
  ["homeone", ".sel-dock .sel-b"], ["homesel", ".sel-dock .sel-b"], ["archsel", ".sel-dock .sel-b"],   // the selection's tiles, one height
  ["impkid", "#modal .imp-kid .btn, #modal .imp-kid .x"], ["impsplit", "#modal .imp-split"], ["impsplit", "#modal .imp-row .stepper"],
  ["impsplit", "#modal .imp-ctl > .icon-btn"], ["cvrev", "#modal .imp-ctl > .icon-btn"], ["impset", "#modal .imp-ctl > .icon-btn"],   // Split and Note, one square (option C)
  ["editdeep", "#tree li.item.edit > .cap > *"], ["camedit", "#listSecs li.line.edit .cap > *"], ["camedit", ".tabpane .list-tools > .lt-ico"], ["camlist", ".tabpane .list-tools > .lt-ico"], ["camenu", ".tabpane .lt-menu:not([hidden]) > button"],   // the end-cap's two icons one size; the bar's tools one size
  ["editdeep", "#tree .add-plus .add-pl"], ["editmenu", ".add-menu:not([hidden]) > button"],   // the "+" at every level one square; its menu's two choices one height (Ofir 24.12, B)
  ["form", "#prodForm .house-opt"], ["addgear", ".search-row > button:not(.gone)"], ["camqa", "#listSecs .qa.open .qa-w > button"], ["camqa", "#listSecs .sec-body > .qa"],
  ["lensfind", ".lf-tabs button"], ["lfdrop", "#lfDrop .lf-w"], ["apk", "#modal .modal-actions.pair .btn"], ["tools", ".tool-row"], ["help", ".help-page .tool-row"], ["signin", ".wl-sign .wl-in"], ["signback", ".wl-sign .wl-in"], ["mailwait", ".wl-sign .wl-in"],
];
// One look per role (Ofir 22.12, via ACC Boss: no pill buttons; the same look for every control of one role, all over the app).
// Every tappable control gets a role here, by its class (the first match wins); a control with no role fails, so a new kind of
// control is a decision. The allowed radii, the only ones a control may have:
//   12px (--r-ctl, the regular button) for a control 40px tall and up, 10px (--r-lg, as .btn.sm) below it;
//   50% for a true circle (width = height); 0 for the rows of a list; no frame at all for a bare control (text or icon only).
// EDGE (Ofir 29.12, via ACC Boss, from his phone: "Save as a list" filled its tile edge to edge): every button's words keep a margin
// inside it, not only "inside". Code review's measurement (its tools/btn_edge.js), on every screen at every width and text size: the words'
// distance from the button's inner edge (inside the border). A button: 8px left and right, 4px top and bottom. Any kind: nothing clipped,
// no word broken in its middle, no button running onto another in its layer. Icons (no letters) are left out; a bare control or a row
// (no frame, or start-aligned) is held to clipping and breaks only. Exceptions, each on purpose:
//   - a break right after a hyphen, a dash or a slash ("Pro-Mist", "sign-in", "4-Lens") is a warning, not a failure (ACC Boss 29.12:
//     those are fine; a focal range is kept whole where it is written, .zr in Add Gear, .nw in Find a lens);
//   - Find a lens's ruler labels (.lf-tk): numbers on a scale, not buttons with words (ACC Boss 29.12, point 8);
//   - the add row's item chip (.qa .qt) may end its item's name in … (approved 28.12; the whole name in its label and its sheet)
const EDGE = `(SEL) => {
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (!(r.width > 2 && r.height > 2 && cs.visibility !== "hidden")) return false; for (let a = el; a; a = a.parentElement) if (+getComputedStyle(a).opacity < 0.05) return false; return true; };   // a faded-out layer (the add row's words while a field is open) is not seen
  const els = [...document.querySelectorAll(SEL)].filter(vis), out = [];
  const sig = el => el.tagName.toLowerCase() + [...el.classList].map(c => "." + c).join("") + (el.dataset.act ? "[" + el.dataset.act + "]" : "");
  for (const el of els) {
    if (el.parentElement && el.parentElement.closest(SEL) && els.includes(el.parentElement.closest(SEL))) continue;   // a button inside a button: the outer one
    const rects = [], words = [];
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      if (!n.textContent.trim()) continue;
      const p = n.parentElement; if (!p || p.closest(".sr, [aria-hidden=true], svg")) continue;
      const pcs = getComputedStyle(p); if (pcs.visibility === "hidden" || pcs.display === "none") continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) if (r.width > 0.5 && r.height > 0.5) rects.push(r);
      for (const m of n.textContent.matchAll(/\\S+/g)) { const w = document.createRange(); w.setStart(n, m.index); w.setEnd(n, m.index + m[0].length);
        const tops = [...new Set([...w.getClientRects()].filter(r => r.width > 0.5).map(r => Math.round(r.top / 3)))]; if (tops.length > 1) { const ww = [...w.getClientRects()].reduce((a, r) => a + r.width, 0), ec = getComputedStyle(el), cw = el.getBoundingClientRect().width - parseFloat(ec.paddingLeft) - parseFloat(ec.paddingRight) - parseFloat(ec.borderLeftWidth) - parseFloat(ec.borderRightWidth); words.push(ww > cw - 1 ? "\u00a7" + m[0] : m[0]); } }   // \u00a7: the word alone is longer than its whole line, so it can only break inside
    }
    if (!rects.length) continue;   // icon only
    const b = el.getBoundingClientRect(), cs = getComputedStyle(el), txt = el.textContent.trim();
    // what is actually seen of it: inside every ancestor that clips (a closed folder's rows are there but not seen)
    let v = { l: b.left, r: b.right, t: b.top, b: b.bottom };
    for (let n = el, a = el.parentElement; a && a !== document.body; n = a, a = a.parentElement) { if (getComputedStyle(n).position === "fixed") break;   // a fixed bar escapes its ancestors' clipping
      const as = getComputedStyle(a), cx = as.overflowX !== "visible", cy = as.overflowY !== "visible"; if (!cx && !cy) continue;
      const ab = a.getBoundingClientRect(); if (cx) { v.l = Math.max(v.l, ab.left); v.r = Math.min(v.r, ab.right); } if (cy) { v.t = Math.max(v.t, ab.top); v.b = Math.min(v.b, ab.bottom); } }
    if (v.r - v.l < 2 || v.b - v.t < 2) continue;
    const bare = /rgba\\(0, 0, 0, 0\\)|transparent/.test(cs.backgroundColor) && cs.backgroundImage === "none" && !parseFloat(cs.borderLeftWidth) && !parseFloat(cs.borderTopWidth) && cs.boxShadow === "none";
    const kind = !/[\\p{L}\\p{N}]/u.test(txt) || (txt.length <= 2 && b.width <= 48) ? "icon" : bare ? "bare" : (!/center/.test(cs.textAlign + " " + cs.justifyContent + " " + cs.alignItems) || b.width > innerWidth * 0.6) && !/center/.test(cs.justifyContent + cs.textAlign) ? "row" : "button";
    if (kind === "icon") continue;
    const iL = b.left + parseFloat(cs.borderLeftWidth), iR = b.right - parseFloat(cs.borderRightWidth), iT = b.top + parseFloat(cs.borderTopWidth), iB = b.bottom - parseFloat(cs.borderBottomWidth);
    const L = Math.min(...rects.map(r => r.left)) - iL, R = iR - Math.max(...rects.map(r => r.right)), T = Math.min(...rects.map(r => r.top)) - iT, B = iB - Math.max(...rects.map(r => r.bottom));
    const lines = new Set(rects.map(r => Math.round(r.top / 4))).size;
    let clip = false; for (const x of [el, ...el.querySelectorAll("*")]) { const xs = getComputedStyle(x); if ((xs.overflow !== "visible" || xs.textOverflow === "ellipsis") && x.scrollWidth > x.clientWidth + 1 && x.clientWidth > 2) clip = true; /* (a 1px screen-reader text is not a clipped one) */ }
    let layer = null; for (let a = el; a; a = a.parentElement) { const ps = getComputedStyle(a).position; if (ps === "fixed" || ps === "sticky") { layer = a; break; } }
    out.push({ el, kind, vbox: v, layer, sig: sig(el), act: el.dataset.act || "", parent: el.parentElement ? sig(el.parentElement) : "", text: el.textContent.trim().replace(/\\s+/g, " ").slice(0, 50), L: +L.toFixed(1), R: +R.toFixed(1), T: +T.toFixed(1), B: +B.toFixed(1),
      w: Math.round(b.width), h: Math.round(b.height), pl: cs.paddingLeft, pr: cs.paddingRight, pt: cs.paddingTop, lines, clip, mid: words, box: b, ws: cs.whiteSpace });
  }
  for (const a of out) for (const c of out) if (a !== c && a.layer === c.layer && !a.el.contains(c.el) && !c.el.contains(a.el)) {   // a fixed or sticky bar over the page it scrolls over is not a collision

    const x = Math.min(a.vbox.r, c.vbox.r) - Math.max(a.vbox.l, c.vbox.l), y = Math.min(a.vbox.b, c.vbox.b) - Math.max(a.vbox.t, c.vbox.t);
    if (x > 1 && y > 1) (a.over = a.over || []).push(c.text.slice(0, 20));
  }
  return out.map(({ el, box, vbox, layer, ...r }) => r);
}`;
const EDGE_SEL = 'button, .btn, label.btn, a.btn, [role=button], [role=tab], [role=menuitem], .chip, .seg > *', EDGE_SKIP = ".lf-tk", EDGE_CLIP_OK = ".qt";
const edgeWhy = x => { const bad = [], warn = [], t = `"${x.text.slice(0, 28)}" in ${x.sig}`;
  if (x.kind === "button" && !x.cok) { const s = Math.min(x.L, x.R), v = Math.min(x.T, x.B); if (s < 8) bad.push(`words ${s}px from the side (8): ${t}`); if (v < 4) bad.push(`words ${v}px from the top or bottom (4): ${t}`); }
  else if (!x.cok && (x.L < 0 || x.R < 0)) bad.push(`words past the side: ${t}`);
  if (x.clip && !x.cok) bad.push(`words clipped: ${t}`);
  for (const m of x.mid) if (m[0] === "\u00a7") warn.push(`"${m.slice(1)}" longer than its whole line, broken inside (allowed): ${t}`); else (/[-–\/]/.test(m) ? warn : bad).push(`"${m}" broken ${/[-–\/]/.test(m) ? "at its hyphen or slash" : "in the middle"}: ${t}`);
  if (x.over) bad.push(`runs onto ${x.over.slice(0, 2).map(o => `"${o}"`).join(", ")}: ${t}`);
  return { bad, warn }; };
const BTN_R = h => (Math.round(h) >= 40 ? "12px" : "10px");
const ROLE = [
  ["circle", ".stepper button:not(.st-n), .mc-step button, .cx-x, .ub-btn, .lc-sw, .look-dot, .ch-sw, .nt-sw, .lc-line button, .pk-qdone, .cc-hide, .ok-tick"],
  ["bare", ".iconbtn:not(.theme-btn):not(.cb-cmp), .sl-head, .pv-fold, .handle, .sb-cancel, .star, .x, .au-x, .imp-pen, .nt-btn, .pc-nb, .pv-link, .mfr-name, .nav-tab, .nm-btn, .cov-ok, .room-ck, .cov-quiet, .st-n, .lf-flt, .lf-mk, .lf-w, .cr-pick, .pc-head, .cam-row, .ch-cam, .btn.ghost, .lf-tabs > button, .pc-star, .add-menu > button, .qa-tg, .qa-w > button, .qa .go, .mc-del, .mcmp .mc-go, .mcx-pin .mc-go, .mcx .bb-t"],   // .mc-del, .mc-go: the calculator's Remove, and the Compare page's camera names (31.12)   // .qa-*: the Camera List's add row, words in the row (Ofir 28.12)
  ["segment", ".seg > button, .pc-tabs > button"],
  ["row", ".lf-row"], ["scale", ".lf-tk"],
  ["primary", ".btn.primary, .btn.pri"],
  ["destructive", ".btn.danger, .btn.clear-list"],
  ["tool", ".btn.icon-btn.lt-ico:not(.primary), .search-row > .btn.icon-btn:not(.primary), .topbar .iconbtn.theme-btn, .cap > .btn.icon-btn.ed-pen, #tree .btn.icon-btn.add-pl, .cam-bar .iconbtn.cb-cmp:not([aria-pressed=\"true\"]), .imp-review .imp-ctl > .icon-btn, .btn.icon-btn.imp-mic:not([aria-pressed=\"true\"])"],   // the tool rows' small icons and the line editor's ⋯, bare (Ofir 28.12, A in the whole app): no frame, 44 square; a menu open gives its ⋯ a faint fill. Since 29.12 also the top bar's icons and edit mode's pencil (Ofir: "תוריד מסגרות"), the pencil of the line being edited with the faint fill; and the last four (ACC Boss 29.12): Add Gear's "+" in edit mode, Multicam's Compare and the import's mic (filled while on), the review's Split and Note (a note written or open: the faint fill)
  ["icon", ".btn.icon-btn, .iconbtn.theme-btn, .iconbtn.cb-cmp"],
  ["tile", ".house-opt, .hs-btn, .tool-row, .me-head, .mc-tile, .cam-fold, .imp-fold, .add-head, .pv-b, .cpf-src, .sel-b"],
  ["addcard", ".mc-add"],   // the calculator's "+ Add camera to compare": a dashed card at the cards' radius, the only one of its kind   // .sel-b: the selection's bar, an icon over its word   // .cpf-src: a list to copy from or to; .pv-b: Preview's save and send, an icon over its word
  ["target", ".qa .qt"],   // the add row's item chip: a faint fill of the accent, the item a sub-item or note goes to; short of room its name ends in … (approved 28.12 in its preview; the whole name in its label and its sheet)
  ["choice", ".chip, .imp-gr, .f-cmp, .cl-chip, .cam-chip, .cam-ring, .f-fold-btn"],
  ["field", ".nsel-btn, .date-btn"],
  ["plus", ".ctl > .add:not(.nd-on)"],   // the + at 0 (Ofir 25.12): the counter's + circle as an outline, 30px, its touch 44×36 ("plus" in the layout check)
  ["add", ".add"],
  ["inrow", ".tx-pill"],   // the TX/RX count in an item row: the row's own look, kept when the secondary role became a thin outline (29.12)
  ["secondary", ".btn, .pdates1, .ac-head, label.btn, select"],   // option 3, "thin outline" (Ofir 29.12): a thin line in the action colour, no fill, no shadow
];
const LOOK = { circle: { r: "circle", grad: true }, bare: { bare: true }, row: { r: "0px" }, scale: { r: "0px", grad: true },
  segment: { r: "btn" }, field: { r: "0px" }, tool: { bare: true, open: true }, primary: { r: "btn" }, destructive: { r: "btn" }, icon: { r: "btn" }, tile: { r: "btn" }, choice: { r: "btn" }, add: { r: "btn" }, plus: { r: "circle" }, secondary: { r: "btn" }, inrow: { r: "btn" }, target: { r: "btn" }, addcard: { r: "16px" } };
// one look per role (Ofir 22.12): border, background, shadows, text colour and weight the same for every control of a role, in each
// state (on: pressed or selected). What carries a meaning keeps its colour, left out of the look:
// (a camera's chip and ring are its colour, border included; the pressed house in the house picker, its border, ring ("sh") and name; a tile's words have their own weights, set by its parts)
const KEEP = [[".house-opt", ["bc"]], [".pdates1", ["bg"]], [".house-seg > button[data-house][aria-pressed=\"true\"]", ["bc", "sh", "col", "bg"]], [".house-seg > button[data-house]:not([aria-pressed=\"true\"])", ["bc", "col", "bg"]], [".cam-chip, .cam-ring", ["bw", "bs", "bc", "bg", "col", "fw"]], [".chip[aria-pressed=\"true\"]", ["bc", "bg", "col"]], [".add-head", ["bc", "bs", "bg"]],
  [".house-opt, .hs-btn, .tool-row, .me-head, .mc-tile, .cam-fold, .imp-fold, .add-head", ["fw"]]];
const STRICT = ["primary", "secondary", "inrow", "field", "icon", "destructive", "tile", "segment", "choice", "add"];
// one size per role (Ofir 22.12, approved from "Button sizes and wrapping"): a one-line control is 44px tall at text x1 (taller only with
// larger text, and then the same as the others of its role beside it), one line of words broken only at a space, never cut, its words
// in its middle, the same padding on both sides; an icon 44 square; tiles side by side one height; every framed field one look
const ONE = ["primary", "secondary", "inrow", "destructive", "segment", "choice", "add", "icon", "tool"], CENTRED = ".btn, .pdates1, .tx-pill, label.btn, .seg > button, .pc-tabs > button, .imp-gr, .f-cmp, .cl-chip, .add, .chip";
const INPUTS = "input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), select, textarea";
// the writing fields and what carries their line (look A, Ofir 28.12), and what keeps another look: the counter's number, the add row's
// field (its row is its frame), the Cams page's rows, the Media calculator's tiles, the lens search's boxes, a field inside a search (the
// search has the line), a quantity box, the import's box while it records (its own ring)
const FL_ALL = `${INPUTS}, .date-btn, .nsel-btn, label.search, .mc-search, .pk-search`;
const FL_SKIP = ".stepper *, .qa-f *, .cr-in, .mc-inp *, .search *, .mc-search *, .sl-row input, input[type=number], select, .imp-sheet:has(.imp-mic[aria-pressed=\"true\"]) #imp-text";
// info only, not tappable (Ofir 22.12): a small label with 6px corners (--r-sm), never a pill
const BADGE_R = "6px", BADGES = ".sel, .tab .num, .nav-tab .num, .mc-unit, .room-tag, .lf-tag";   // .lf-tag: a set's tag on Find a lens (Ofir 28.12)
// in the page: every text ink a control's box covers, and every two controls covering each other (the controls' own text, a control
// inside another, an overlay over the page and the text it scrolls past, hidden and clipped ink are not counted)
const OVERLAP = `(root) => {
  const CTL = "button, [role=button]:not(.nm-btn), a.btn, label.btn, a.ext, .stepper, select, input[type=checkbox], input[type=radio]", IGN = ".ph-camb", CORNER = [[".pc-star", ".pc-head"]];
  const cache = new Map();
  const seen = el => { if (cache.has(el)) return cache.get(el); let v = true; const c = getComputedStyle(el);
    const pe = el.parentElement; if (c.display === "none" || c.visibility === "hidden" || +c.opacity === 0 || pe && pe.tagName === "DETAILS" && !pe.open && el.tagName !== "SUMMARY") v = false; else if (el.parentElement && el !== root) v = seen(el.parentElement); cache.set(el, v); return v; };
  const ccache = new Map();
  const clip = el => { if (ccache.has(el)) return ccache.get(el); let r = el.parentElement && el !== root ? clip(el.parentElement) : { l: -1e9, t: -1e9, r: 1e9, b: 1e9 };
    const c = getComputedStyle(el); if (c.overflowX !== "visible" || c.overflowY !== "visible" || c.clipPath !== "none" || c.clip !== "auto") { const q = el.getBoundingClientRect(); r = { l: Math.max(r.l, q.left), t: Math.max(r.t, q.top), r: Math.min(r.r, q.right), b: Math.min(r.b, q.bottom) }; }
    ccache.set(el, r); return r; };
  const lcache = new Map();
  const layer = el => { if (lcache.has(el)) return lcache.get(el); const p = getComputedStyle(el).position; const v = /fixed|sticky/.test(p) ? el : el.parentElement && el !== root ? layer(el.parentElement) : null; lcache.set(el, v); return v; };
  const B = 40, txt = new Map(), out = [];
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let t;
  while ((t = tw.nextNode())) { const el = t.parentElement; if (!t.textContent.trim() || !el || !seen(el)) continue; const cp = clip(el); const rg = document.createRange(); rg.selectNodeContents(t);
    for (const x of rg.getClientRects()) { const r = { l: Math.max(x.left, cp.l), t: Math.max(x.top, cp.t), r: Math.min(x.right, cp.r), b: Math.min(x.bottom, cp.b), el, s: t.textContent.trim() };
      if (r.r - r.l < 2 || r.b - r.t < 2) continue; for (let y = Math.floor(r.t / B); y <= Math.floor(r.b / B); y++) (txt.get(y) || txt.set(y, []).get(y)).push(r); } }
  const ctls = [...root.querySelectorAll(CTL)].filter(e => seen(e) && !e.matches(IGN) && !e.closest(IGN)).map(e => { const q = e.getBoundingClientRect(), cp = clip(e); return { e, l: Math.max(q.left, cp.l), t: Math.max(q.top, cp.t), r: Math.min(q.right, cp.r), b: Math.min(q.bottom, cp.b) }; }).filter(c => c.r - c.l > 2 && c.b - c.t > 2);
  const name = e => e.tagName.toLowerCase() + (e.classList.length ? "." + [...e.classList].join(".") : "");
  const hit = (a, b, tol) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > tol && Math.min(a.b, b.b) - Math.max(a.t, b.t) > tol;
  const corner = (a, b) => CORNER.some(([x, y]) => a.matches(x) && b.matches(y) || a.matches(y) && b.matches(x));   // a control set on another's corner on purpose: the archive card's star (its name keeps clear of it)
  const ctlOf = el => el.closest(CTL);
  const done = new Set();
  for (const c of ctls) { const L = layer(c.e);
    for (let y = Math.floor(c.t / B); y <= Math.floor(c.b / B); y++) for (const r of txt.get(y) || []) {
      if (c.e.contains(r.el) || layer(r.el) !== L || !hit(c, r, 1)) continue; const rc = ctlOf(r.el); if (rc && corner(c.e, rc)) continue; const k = name(c.e) + "|" + r.s; if (done.has(k)) continue; done.add(k);
      out.push(\`overlap: \${name(c.e)} covers the words "\${r.s.slice(0, 40)}" (\${(Math.min(c.r, r.r) - Math.max(c.l, r.l)).toFixed(1)} x \${(Math.min(c.b, r.b) - Math.max(c.t, r.t)).toFixed(1)}px)\`); } }
  // text on text (Ofir 23.12: a Camera List heading's name ran over its count at 320 x1.5): the ink of two different texts never meets.
  // Two lines of one paragraph only graze (their boxes are a little taller than the line), so a real hit covers a third of the lower line
  const tdone = new Set();
  for (const rs of txt.values()) for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j];
    if (a.el === b.el && a.s === b.s) continue; const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    if (w <= 1 || h <= Math.max(2, Math.min(a.b - a.t, b.b - b.t) / 3) || layer(a.el) !== layer(b.el)) continue;
    const k = a.s + "|" + b.s; if (tdone.has(k)) continue; tdone.add(k);
    out.push(\`overlap: the words "\${a.s.slice(0, 30)}" and "\${b.s.slice(0, 30)}" run into each other (\${w.toFixed(1)} x \${h.toFixed(1)}px)\`); }
  ctls.sort((a, b) => a.t - b.t);
  for (let i = 0; i < ctls.length; i++) for (let j = i + 1; j < ctls.length && ctls[j].t < ctls[i].b; j++) { const a = ctls[i], b = ctls[j];
    if (a.e.contains(b.e) || b.e.contains(a.e) || layer(a.e) !== layer(b.e) || corner(a.e, b.e) || !hit(a, b, 1)) continue;
    out.push(\`overlap: \${name(a.e)} and \${name(b.e)} cover each other\`); }
  return out; }`;
const BIG = k => `(() => { const cs = getComputedStyle(document.documentElement); let s = ':root{'; for (const n of ['2xs','xs','sm','md','base','lg','xl','2xl','3xl','4xl','5xl','6xl','display']) s += '--fs-' + n + ':' + (parseFloat(cs.getPropertyValue('--fs-' + n)) * ${k}).toFixed(1) + 'px;'; const st = document.createElement('style'); st.textContent = s + '}'; document.head.appendChild(st); })()`;
(async () => {
  if (!exe) { console.error("no Chrome or Edge found: set CHROME"); process.exit(2); }
  const b = await chromium.launch({ executablePath: exe }), bad = [], rows = {}, LOOKS = [], WARN = new Set(), INL = [], TWOLINE = [];
  const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;   // ONLY=camlist,camstuck runs those screens alone (allnames: the every-name sweep; wide: the wide preview)
  for (const w of WIDTHS) for (const k of SIZES) for (const [name, setup] of Object.entries(SCREENS).filter(([n]) => !ONLY || ONLY.includes(n))) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true });
    const errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg);
    await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });   // measured at rest, not halfway through a fade
    const r = await pg.evaluate(async ({ setup, name, SYM, SAME, COLX, XLINE, ROWS, BETWEEN, STACK, LINES, ROLE, LOOK, BADGES, BADGE_R, KEEP, ONE, CENTRED, INPUTS, FL_ALL, FL_SKIP, OVERLAP, look, k1, BTN_R: btnR }) => {
      const BTN_R = eval(btnR);
      app.settings.welcomed = true; closeModal();
      const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "שמש של חורף בגליל העליון - פרק הפיילוט", houseId: "utopia" }); P.byCat = true;
      app.productions.push(P); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 60 === 0).forEach(it => setQty(P, it.id, 1));
      closeModal(); eval(setup); if (!/showModal|impReview|impOpen|prodMenu|cpfOpen|cvPick|repOpen|movOpen|camAddStart|undoable|selPaint/.test(setup)) closeModal(); window.scrollTo(0, 0);   // a screen that is a sheet keeps it open (until 22.12 every sheet was closed here and checked empty)
      await (document.fonts ? document.fonts.ready : Promise.resolve()); await new Promise(r => setTimeout(r, 120));
      if (name === "camstuck") { window.scrollTo(0, 700); await new Promise(r => setTimeout(r, 150)); }
      if (/^mccmpdown/.test(name)) { window.scrollTo(0, 420); await new Promise(r => setTimeout(r, 250)); }   // the heading gone under the top: its slim line shows
      const IGNORE = ".ph-camb, .qa .qt";   // the camera button's + badge sits on its corner on purpose; the add row's chip may end its item's name in … (approved 28.12 in its preview; the whole name in its label and its sheet)
      const out = [], vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
      // a picked row's name (the Camera B sheet's, Import's check): inside its row, the same space above and below (Ofir 29.12: a grid row stayed 54px and the name ran out)
      for (const r of document.querySelectorAll("#modal .ck-row:not(.imp-row)")) { const n = r.querySelector(".ck-n"); if (!n || !vis(r)) continue; const rb = r.getBoundingClientRect(), nb = n.getBoundingClientRect(), up = nb.top - rb.top, dn = rb.bottom - nb.bottom;
        if (up < 0.5 || dn < 0.5) out.push(`a row's name runs out of its row: "${n.textContent.slice(0, 40)}" (${up.toFixed(1)} / ${dn.toFixed(1)}px)`); else if (Math.abs(up - dn) > 1) out.push(`a row's name off centre: "${n.textContent.slice(0, 40)}" (${up.toFixed(1)} above, ${dn.toFixed(1)} below)`); }
      // text inside its own box (unseen text, a word faded out of the way, is not checked)
      const holders = document.querySelectorAll(":is(#view, #modal, #preview) :is(button, a.btn, .chip, .tok, [role=tab], .house-opt, .lf-row, .nsel-btn), #lfDrop .lf-w");   // a sheet's and the preview's buttons too (Ofir 23.12: every text sits inside its button)
      let n = 0;
      for (const h of holders) { if (!vis(h) || n > 400 || h.matches(IGNORE)) continue; n++;
        const hb = h.getBoundingClientRect(), cs = getComputedStyle(h), L = hb.left + parseFloat(cs.borderLeftWidth), R = hb.right - parseFloat(cs.borderRightWidth);
        const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let t;
        while ((t = walker.nextNode())) { if (!t.textContent.trim() || getComputedStyle(t.parentElement).visibility === "hidden") continue; const rg = document.createRange(); rg.selectNodeContents(t); const tb = rg.getBoundingClientRect(); if (!tb.width) continue;
          const el = t.parentElement, ecs = getComputedStyle(el), cut = el.scrollWidth > el.clientWidth + 1 && ecs.overflow !== "visible" && ecs.textOverflow === "ellipsis";
          if (tb.left < L - 0.5 || tb.right > R + 0.5 || cut) { out.push(`text out of its box: "${t.textContent.trim().slice(0, 28)}" in ${h.className || h.tagName}`); break; } } }
      // in the middle
      for (const [scr, sel, above, parentSel] of SYM) { if (scr !== name) continue;
        document.querySelectorAll(sel).forEach(el => { if (!vis(el)) return; const a = el.getBoundingClientRect(), prev = el.previousElementSibling, par = el.closest(parentSel);
          if (!prev || !par) return; const top = a.top - prev.getBoundingClientRect().bottom, pb = par.getBoundingClientRect(), bottom = pb.bottom - parseFloat(getComputedStyle(par).borderBottomWidth) - a.bottom;
          if (Math.abs(top - bottom) > 1) out.push(`not in the middle: ${sel} has ${top.toFixed(1)}px above and ${bottom.toFixed(1)}px below`); }); }
      for (const [scr, up, sel, dn] of BETWEEN) { if (scr !== name) continue; const [u, m, d] = [up, sel, dn].map(q => document.querySelector(q));
        if (!u || !m || !d) { out.push(`between: nothing found for ${sel}`); continue; } const t = m.getBoundingClientRect().top - u.getBoundingClientRect().bottom, b2 = d.getBoundingClientRect().top - m.getBoundingClientRect().bottom;
        if (Math.abs(t - b2) > 1) out.push(`not in the middle: ${sel} has ${t.toFixed(1)}px above and ${b2.toFixed(1)}px below`); }
      // the filter's scales read from the left (Ofir 18.12): the first mark starts under the section's title, the reading mark on its middle
      if (name === "lfdrop") document.querySelectorAll("#lfDrop .lf-scale").forEach(sc => { const tr = sc.querySelector(".lf-mtrack"), m0 = tr.querySelector(".lf-mk"), ix = sc.querySelector(".lf-midx").getBoundingClientRect(), h3 = sc.parentElement.querySelector("h3").getBoundingClientRect();
        tr.scrollLeft = 0; const a = m0.getBoundingClientRect(), mid = (ix.left + ix.right) / 2;
        if (Math.abs(a.left - h3.left) > 1) out.push(`scale not at the left: ${sc.dataset.k} starts ${(a.left - h3.left).toFixed(1)}px off the title`);
        if (Math.abs(mid - (a.left + a.right) / 2) > 1) out.push(`reading mark off its mark: ${sc.dataset.k} ${(mid - (a.left + a.right) / 2).toFixed(1)}px`); });
      // one rhythm down a column
      const framed = el => { const c = getComputedStyle(el); return parseFloat(c.borderTopWidth) > 0 || parseFloat(c.borderBottomWidth) > 0 || !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor); };
      // what you see of a block: its frame; a block with no frame and no words of its own (the tool row) by the frames inside it
      const seen = el => { if (framed(el) || [...el.querySelectorAll("*")].some(d => vis(d) && [...d.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()))) return el.getBoundingClientRect();
        let t = Infinity, b = -Infinity;
        for (const d of el.querySelectorAll("*")) if (vis(d) && framed(d)) { const q = d.getBoundingClientRect(); t = Math.min(t, q.top); b = Math.max(b, q.bottom); }
        return t < b ? { top: t, bottom: b } : el.getBoundingClientRect(); };
      for (const [scr, col, sel, gap] of STACK) { if (scr !== name) continue; const c = document.querySelector(col);
        if (!c) { out.push(`stack: nothing found for ${col}`); continue; }
        const bs = [...c.querySelectorAll(sel)].filter(vis);
        if (bs.length < 3) { out.push(`stack: only ${bs.length} block(s) in ${col}`); continue; }
        for (let i = 1; i < bs.length; i++) { const g = seen(bs[i]).top - seen(bs[i - 1]).bottom;
          if (Math.abs(g - gap) > 1) out.push(`not one rhythm: ${(bs[i - 1].className || bs[i - 1].id).split(" ")[0]} -> ${(bs[i].className || bs[i].id).split(" ")[0]} ${g.toFixed(1)}px, should be ${gap}px`); } }
      for (const [scr, rowSel, gap, split] of LINES) { if (scr !== name) continue; const rows = [...document.querySelectorAll(rowSel)].filter(vis);
        if (!rows.length) { out.push(`lines: nothing found for ${rowSel}`); continue; }
        for (const row of rows) { const rr = row.getBoundingClientRect(), rc = getComputedStyle(row), bf = getComputedStyle(row, "::before");
          const top = rr.top + parseFloat(rc.borderTopWidth) + (bf.content !== "none" && bf.position === "absolute" && parseFloat(bf.top) === 0 ? parseFloat(bf.height) || 0 : 0), bot = rr.bottom - parseFloat(rc.borderBottomWidth);
          const items = []; for (const c of row.children) { if (!vis(c)) continue; 
            if (split && c.matches(split)) { for (const d of c.children) if (vis(d)) items.push(d.getBoundingClientRect()); } else items.push(c.getBoundingClientRect()); }
          items.sort((x, y) => x.top - y.top); const bands = [];
          for (const q of items) { const l = bands[bands.length - 1]; if (l && q.top < l.b - .5) l.b = Math.max(l.b, q.bottom); else bands.push({ t: q.top, b: q.bottom }); }
          if (!bands.length) continue; const gs = [bands[0].t - top]; for (let i = 1; i < bands.length; i++) gs.push(bands[i].t - bands[i - 1].b); gs.push(bot - bands[bands.length - 1].b);
          const want = gap == null ? gs[0] : gap;
          if (gs.some(g => Math.abs(g - want) > 1)) out.push(`lines not one rhythm: ${rowSel} "${row.textContent.trim().slice(0, 24)}" ${gs.map(g => g.toFixed(1)).join(" / ")}${gap == null ? "" : `, should be ${gap}px`}`); } }
      // nothing framed sits on a framed block of another kind
      const edge = (el, side) => { const c = getComputedStyle(el); return parseFloat(c["border" + side + "Width"]) > 0 && c["border" + side + "Style"] !== "none" || !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor) || c.boxShadow !== "none"; };
      const kind = el => el.id === "listSecs" ? "section" : (el.classList[0] || el.tagName);
      const flow = el => { const c = getComputedStyle(el); return vis(el) && !/absolute|fixed|sticky/.test(c.position) && c.display !== "contents"; };
      // the frame you see at the top of a block: itself, or its first framed child (a wrapper with no frame of its own)
      const topOf = el => { for (let e = el, i = 0; e && i < 4; e = [...e.children].find(flow), i++) if (edge(e, "Top")) return e; return null; };
      const botOf = el => { for (let e = el, i = 0; e && i < 4; e = [...e.children].filter(flow).pop(), i++) if (edge(e, "Bottom")) return e; return null; };
      // only blocks that stand on their own: inside a framed card or list, rows and their headings touch on purpose
      const inFrame = el => { for (let e = el; e && e.id !== "view" && e.id !== "modal"; e = e.parentElement) if (edge(e, "Top") && edge(e, "Bottom") || !/rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(e).backgroundColor)) return true; return false; };
      for (const par of document.querySelectorAll("#view *, #modal *")) { if (!vis(par) || par.children.length < 2 || inFrame(par)) continue;
        const ks = [...par.children].filter(flow);
        for (let i = 1; i < ks.length; i++) { const a = ks[i - 1], z = ks[i]; if (kind(a) === kind(z)) continue;
          const A = botOf(a), Z = topOf(z); if (!A || !Z || kind(A) === kind(Z)) continue;
          if (A.getAttribute("aria-expanded") === "true" && A.getAttribute("aria-controls") && z.id === A.getAttribute("aria-controls")) continue;   // an open header and its panel: one card
          const ra = A.getBoundingClientRect(), rz = Z.getBoundingClientRect();
          if (Math.min(ra.right, rz.right) - Math.max(ra.left, rz.left) < 24) continue;   // side by side, not one above the other
          const g = rz.top - ra.bottom; if (g > -1.5 && g < 4) out.push(`sits on the next block: ${kind(A)} on ${kind(Z)} (${g.toFixed(1)}px)`); } }
      // one height
      for (const [scr, sel] of SAME) { if (scr !== name) continue; const hs = [...document.querySelectorAll(sel)].filter(vis).map(e => Math.round(e.getBoundingClientRect().height));
        if (hs.length > 1 && Math.max(...hs) - Math.min(...hs) > 1) out.push(`not one height: ${sel} ${[...new Set(hs)].join("/")}px`); }
      // a mark at one x down each column
      for (const [scr, sel, mk] of COLX) { if (scr !== name) continue; const cols = new Map();
        for (const e of [...document.querySelectorAll(sel)].filter(vis)) { const m = e.querySelector(mk); if (!m) { out.push(`no mark: ${sel} ${mk}`); continue; }
          const k = Math.round(e.getBoundingClientRect().left); if (!cols.has(k)) cols.set(k, []); cols.get(k).push(m.getBoundingClientRect().left); }
        if (!cols.size) out.push(`nothing to measure: ${sel}`);
        for (const [k, xs] of cols) if (xs.length > 1 && Math.max(...xs) - Math.min(...xs) > 0.5) out.push(`not in one column: ${mk} in ${sel} at ${k}px: ${xs.map(x => x.toFixed(1)).join("/")}`); }
      for (const [scr, sel] of XLINE) { if (scr !== name) continue; const xs = [...document.querySelectorAll(sel)].filter(vis).map(e => { const q = e.getBoundingClientRect(); return q.left + q.width / 2; });
        if (xs.length < 2) out.push(`nothing to measure: ${sel}`); else if (Math.max(...xs) - Math.min(...xs) > 1) out.push(`not at one x down the screen: ${sel}: ${[...new Set(xs.map(x => x.toFixed(1)))].join("/")}`); }
      // rows: one pitch, the icon in the middle, the same gap under the tool row
      let rows = null;
      for (const [scr, sel, ico, bar] of ROWS) { if (scr !== name) continue;
        const rs = [...document.querySelectorAll(sel)].filter(vis).slice(1, 4), tb = document.querySelector(bar);
        if (!rs.length || !tb) { out.push(`rows: nothing found for ${rs.length ? bar : sel}`); continue; }
        const ctls = [...tb.querySelectorAll("button, label.search")].filter(vis), btn = ctls.reduce((a, e) => (e.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? e : a), ctls[0]), first = ctls[0];   // the gap under the lowest row of controls, above the first (a narrow phone: two rows)
        rows = { h: rs.map(e => Math.round(e.getBoundingClientRect().height)), gap: Math.round(tb.getBoundingClientRect().bottom - btn.getBoundingClientRect().bottom) };
        rs.forEach(e => { const a = e.getBoundingClientRect(), i = e.querySelector(ico).getBoundingClientRect(), up = i.top - a.top - parseFloat(getComputedStyle(e).borderTopWidth), dn = a.bottom - parseFloat(getComputedStyle(e).borderBottomWidth) - i.bottom;
          if (Math.abs(up - dn) > 1) out.push(`row icon not in the middle: ${sel} ${up.toFixed(1)}px above, ${dn.toFixed(1)}px below`); });
        const top = first.getBoundingClientRect().top - tb.getBoundingClientRect().top;
        if (Math.abs(top - rows.gap) > 1) out.push(`tool row not in the middle: ${bar} ${top.toFixed(1)}px above, ${rows.gap}px below`); }

      // one look per role: every tappable control has a role, the role's shape, no gradient unless the role has one
      const looks = [], warn = [], INLOOKS = [], seeA = c => !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(c);
      if (look) {
        for (const el of document.querySelectorAll("button, [role=button], a.btn, label.btn, select")) {
          const c = getComputedStyle(el); if (!vis(el) || el.disabled || +c.opacity < 0.5) continue;
          const q = el.getBoundingClientRect(), cls = el.tagName.toLowerCase() + (el.classList.length ? "." + [...el.classList].join(".") : ""), role = (ROLE.find(([, s]) => el.matches(s)) || [])[0];
          if (!role) { out.push(`no role: ${cls} ("${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)}"): give it one in ROLE`); continue; }
          const L = LOOK[role], r = c.borderTopLeftRadius, bg = seeA(c.backgroundColor) || c.backgroundImage !== "none", bd = parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== "none" && seeA(c.borderTopColor), sh = c.boxShadow !== "none";
          if (L.bare) { const open = L.open && (el.getAttribute("aria-expanded") === "true" || el.getAttribute("aria-pressed") === "true");   // (a tool with its menu open: a faint fill at the button radius, no border, no shadow)
            if ((bg && !open) || bd || sh) out.push(`bare control with a frame: ${cls}`); else if (bg && r !== BTN_R(q.height)) out.push(`shape: ${cls} (open ${role}) has radius ${r}, should be ${BTN_R(q.height)}`); continue; }
          if (L.r === "circle") { if (Math.abs(q.width - q.height) > 1.5 || r !== "50%" && parseFloat(r) < q.height / 2 - 1) out.push(`not a circle: ${cls} ${Math.round(q.width)}x${Math.round(q.height)}, radius ${r}`); }
          else if (role === "segment" && el.parentElement.children.length > 1 && getComputedStyle(el.parentElement).columnGap === "0px") {   // joined choices (option 3, 29.12): the group's outer corners are the button's, the inner ones square
            const kids = [...el.parentElement.children], rtl = getComputedStyle(el).direction === "rtl", first = el === kids[0], last = el === kids[kids.length - 1], want = BTN_R(q.height);
            const [cs, ce] = rtl ? [[c.borderTopRightRadius, c.borderBottomRightRadius], [c.borderTopLeftRadius, c.borderBottomLeftRadius]] : [[c.borderTopLeftRadius, c.borderBottomLeftRadius], [c.borderTopRightRadius, c.borderBottomRightRadius]];
            const bad2 = cs.some(x => x !== (first ? want : "0px")) || ce.some(x => x !== (last ? want : "0px"));
            if (bad2) out.push(`shape: ${cls} (joined ${role}, ${Math.round(q.height)}px tall) has corners ${cs.join("/")} | ${ce.join("/")}, should be ${first ? want : 0} at the start and ${last ? want : 0} at the end`); }
          else { const want = L.r === "btn" ? BTN_R(q.height) : L.r; if (r !== want) out.push(`shape: ${cls} (${role}, ${Math.round(q.height)}px tall) has radius ${r}, should be ${want}${parseFloat(r) >= q.height / 2 - 1 && q.width > q.height + 3 ? ": a pill" : ""}`); }
          if (!L.grad && c.backgroundImage !== "none") out.push(`gradient on ${cls} (${role})`);
          const kept = KEEP.filter(([s]) => el.matches(s)).flatMap(([, k]) => k), v = (k, x) => (kept.includes(k) ? "kept" : x);
          looks.push({ role, on: el.getAttribute("aria-pressed") === "true" || el.getAttribute("aria-selected") === "true" || el.classList.contains("on"), cls, txt: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24),
            look: [v("bw", c.borderTopWidth), v("bs", c.borderTopStyle), v("bc", c.borderTopColor), v("bg", c.backgroundImage !== "none" ? c.backgroundImage : c.backgroundColor), v("sh", c.boxShadow), v("col", c.color), v("fw", c.fontWeight)].join(" | ") }); }
        for (const el of document.querySelectorAll(BADGES)) { if (!vis(el)) continue; const r = getComputedStyle(el).borderTopLeftRadius;
          if (r !== BADGE_R) out.push(`info badge: ${el.className} has radius ${r}, should be ${BADGE_R}`); } }
      // one size per role, at every width and text size
      { const lineCount = el => { const rs = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t;
          while ((t = tw.nextNode())) { if (!t.textContent.trim() || getComputedStyle(t.parentElement).visibility === "hidden") continue; const rg = document.createRange(); rg.selectNodeContents(t);
            for (const x of rg.getClientRects()) if (x.width > 1) rs.push([x.top, x.bottom]); }
          rs.sort((a, b) => a[0] - b[0]); let n = 0, bot = -1e9; for (const [tp, bt] of rs) { if (tp >= bot - 2) { n++; bot = bt; } else bot = Math.max(bot, bt); } return n; };
        const midWord = el => { const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t;
          while ((t = tw.nextNode())) { if (getComputedStyle(t.parentElement).visibility === "hidden") continue; const re = /[^\s\-\/\u2011]+/g; let m;
            while ((m = re.exec(t.textContent))) { const r2 = document.createRange(); r2.setStart(t, m.index); r2.setEnd(t, m.index + m[0].length); const rr = [...r2.getClientRects()].filter(x => x.width > 1).sort((a, b) => a.top - b.top);
              if (rr.length > 1 && rr[rr.length - 1].top >= rr[0].bottom - 2) return m[0]; } } return ""; };
        const groups = new Map();
        for (const el of document.querySelectorAll("button, [role=button], a.btn, label.btn")) {
          const c = getComputedStyle(el); if (!vis(el) || +c.opacity < 0.5) continue;
          const role = (ROLE.find(([, s]) => el.matches(s)) || [])[0]; if (!role || /circle|bare|row|scale/.test(role)) continue;
          const q = el.getBoundingClientRect(), cls = el.tagName.toLowerCase() + (el.classList.length ? "." + [...el.classList].join(".") : ""), txt = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28);
          const pl = parseFloat(c.paddingLeft), pr = parseFloat(c.paddingRight), af = getComputedStyle(el, "::after");
          const iconEnd = af.content !== "none" && af.position === "absolute" && Math.abs(parseFloat(af.right) - pl) < 1;   // a chevron drawn at the end, as far in as the start
          if (Math.abs(pl - pr) > 0.5 && !iconEnd) out.push(`padding not even: ${cls} ${pl}/${pr}px`);
          const mw = midWord(el); if (mw) out.push(`a word broken: "${mw}" in ${cls}`);
          if (role !== "target") for (const d of el.querySelectorAll("*")) { const dc = getComputedStyle(d); if (d.scrollWidth > d.clientWidth + 1 && (dc.textOverflow === "ellipsis" || dc.overflow === "hidden") && d.textContent.trim()) { out.push(`words cut: "${txt}" in ${cls}`); break; } }
          if (!ONE.includes(role)) continue;
          if (k1 && Math.round(q.height) !== 44) out.push(`not 44px tall: ${cls} "${txt}" is ${Math.round(q.height)}px`);
          if ((role === "icon" || role === "tool") && Math.abs(q.width - q.height) > 1) out.push(`icon not square: ${cls} ${Math.round(q.width)}x${Math.round(q.height)}`);
          if (txt && lineCount(el) > 1) out.push(`more than one line: "${txt}" in ${cls}`);
          if (el.matches(CENTRED) && role !== "icon" && role !== "tool" && txt) { let L = 1e9, R = -1e9; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t;
            while ((t = tw.nextNode())) { if (!t.textContent.trim() || getComputedStyle(t.parentElement).visibility === "hidden") continue; const rg = document.createRange(); rg.selectNodeContents(t); const b = rg.getBoundingClientRect(); if (b.width) { L = Math.min(L, b.left); R = Math.max(R, b.right); } }
            el.querySelectorAll("svg, .hz-dot, .hz-nm, .chip > .dot, .cam-useg i").forEach(sv => { const b = sv.getBoundingClientRect(); if (b.width) { L = Math.min(L, b.left); R = Math.max(R, b.right); } });   // an icon counts; so do the house picker's dot and its name's cell, and a category chip's colour dot (edit mode's chip row, first measured 24.12) (as wide as the column's widest name, Ofir 23.12)
            const cl = q.left + parseFloat(c.borderLeftWidth) + pl, cr = q.right - parseFloat(c.borderRightWidth) - pr;
            if (L < R && Math.abs((L + R) / 2 - (cl + cr) / 2) > 1.5 && R - L < cr - cl - 2) out.push(`words not in the middle: "${txt}" in ${cls} (${((L + R) / 2 - (cl + cr) / 2).toFixed(1)}px)`); }
          const g = el.parentElement, key = role; if (!groups.has(g)) groups.set(g, {}); (groups.get(g)[key] = groups.get(g)[key] || []).push([cls, Math.round(q.height)]); }
        for (const m of groups.values()) for (const [role, v] of Object.entries(m)) { const hs = new Set(v.map(x => x[1])); if (hs.size > 1) out.push(`${role} side by side, not one height: ${v.map(x => x[0] + " " + x[1]).join(", ")}`); }
        // the version line at the end of Settings (Ofir 22.12): one line, in the middle of its column
        if (name === "settings") { const v = document.querySelector("#view .set-ver"); if (!v || !vis(v)) out.push("no version line in Settings"); else {
          const rg = document.createRange(); rg.selectNodeContents(v); const ink = rg.getBoundingClientRect(), b = v.getBoundingClientRect();
          if ([...rg.getClientRects()].filter(x => x.width > 1).length > 1) out.push("the version line takes more than one line");
          if (Math.abs((ink.left + ink.right) / 2 - (b.left + b.right) / 2) > 1) out.push(`the version line is not in the middle (${((ink.left + ink.right) / 2 - (b.left + b.right) / 2).toFixed(1)}px)`); } }
        // every heading and title whole (Ofir 22.12: "MULTICAM MANAGEM…"): on the page and on a sheet, never cut, never an ellipsis or a
        // clamp, its ink inside its box, no word broken but at a hyphen
        for (const hd of document.querySelectorAll(":is(#view, #modal) :is(h1, h2, h3, h4, h5, h6, [role=heading]):not(.sr)")) { if (!vis(hd) || !hd.textContent.trim()) continue;   // .sr: for a screen reader only, unseen on purpose
          const t = hd.textContent.trim().replace(/\s+/g, " ").slice(0, 30);
          // its letters, line by line, inside every box that clips them (the heading and its parts; a tap area drawn round it is not text)
          const tw = document.createTreeWalker(hd, NodeFilter.SHOW_TEXT); let tn, cut = false, outBox = false; const hb = hd.getBoundingClientRect();
          while ((tn = tw.nextNode()) && !cut) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn);
            const rs = [...rg.getClientRects()].filter(x => x.width > 1);
            if (rs.some(x => x.left < hb.left - 0.5 || x.right > hb.right + 0.5)) outBox = true;
            for (let e = tn.parentElement; e && !cut; e = e === hd ? null : e.parentElement) { const c = getComputedStyle(e);
              if (c.overflowX === "visible" && c.overflowY === "visible" && c.webkitLineClamp === "none") continue;
              const q = e.getBoundingClientRect(), L = q.left + e.clientLeft, T = q.top + e.clientTop, R = L + e.clientWidth, B = T + e.clientHeight;
              if (rs.some(x => x.left < L - 0.5 || x.right > R + 0.5 || x.top < T - 1.5 || x.bottom > B + 1.5)) cut = true; } }
          if (cut) out.push(`title cut: "${t}"`); else if (outBox) out.push(`title out of its box: "${t}"`);
          const mw = midWord(hd); if (mw) out.push(`a word broken in a title: "${mw}" in "${t}"`); }
        // tiles side by side: one height
        const tiles = [...document.querySelectorAll(".house-opt, .hs-btn, .mc-tile")].filter(vis), rows = new Map();
        for (const e of tiles) { const q = e.getBoundingClientRect(), k = e.parentElement; if (!rows.has(k)) rows.set(k, new Map()); const r = rows.get(k), top = Math.round(q.top); (r.get(top) || r.set(top, []).get(top)).push(Math.round(q.height)); }
        for (const r of rows.values()) for (const [top, hs] of r) if (Math.max(...hs) - Math.min(...hs) > 1) out.push(`tiles side by side, not one height: ${[...new Set(hs)].join("/")}px`);
        // every writing field one look (Ofir 28.12, "A in the whole app"): no frame, no fill, square corners, one line under its text (a
        // search: under the field it sits in; a choice that opens a list or a calendar too); 44px tall at text x1. A field that is part of
        // something else keeps that look (FL_SKIP); a state (focused, filled on Find a lens, "Fill this in first.") is not the resting look
        const ins = [...document.querySelectorAll(FL_ALL)].filter(e => vis(e) && !e.matches(FL_SKIP) && getComputedStyle(e).display !== "none" && !e.matches(":focus, :focus-within, .kb-on, [aria-invalid=\"true\"], .ln-filled, .ln-filled *, .nsel.open *"));
        for (const e of ins) { const c = getComputedStyle(e), where = e.tagName.toLowerCase() + (e.className ? "." + String(e.className).trim().split(/\s+/)[0] : "") + (e.id ? "#" + e.id : "");
          const framed = parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== "none" && seeA(c.borderTopColor) || seeA(c.backgroundColor);
          if (framed) out.push(`field with a frame or a fill: ${where}`);
          if (!/inset/.test(c.boxShadow) || !/0px -1px 0px/.test(c.boxShadow)) out.push(`field without its line: ${where} (${c.boxShadow})`);
          if (k1) INLOOKS.push([c.borderTopColor, c.backgroundColor, c.boxShadow, c.borderTopLeftRadius].join(" | ") + " @ " + where);
          if (k1 && e.matches("input, textarea") && e.getBoundingClientRect().height < 43.5) out.push(`field under 44px: ${where} ${Math.round(e.getBoundingClientRect().height)}px`); } }
      // a field's placeholder whole (Ofir 22.12: "Search li"): its words as wide as the field's text box at most
      { const cv = document.createElement("canvas").getContext("2d");
        for (const e of document.querySelectorAll("input[placeholder]")) { if (!vis(e) || e.value || !e.placeholder.trim()) continue;
          const pc = getComputedStyle(e, "::placeholder"); if (/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(pc.color)) continue;
          const c = getComputedStyle(e); cv.font = `${pc.fontStyle} ${pc.fontWeight} ${pc.fontSize} ${pc.fontFamily}`;
          const room = e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), need = cv.measureText(e.placeholder).width;
          if (need > room + 0.5) out.push(`placeholder cut: "${e.placeholder.slice(0, 30)}" in input${e.id ? "#" + e.id : ""} (${need.toFixed(0)}px in ${room.toFixed(0)}px)`); } }
      // the Camera List's tool row, stuck at the top: at the top, the page's colour behind it, its controls in the middle of its band
      if (name === "camstuck") { const lt = document.querySelector(".tabpane .list-tools.lt-one");
        if (!lt) out.push("stuck tool row: none"); else { const r = lt.getBoundingClientRect(), bg = getComputedStyle(lt, "::before").backgroundColor, cs = [...lt.children].filter(vis).map(e => e.getBoundingClientRect());
          if (Math.abs(r.top) > 1) out.push(`stuck tool row: at ${r.top.toFixed(1)}px, not at the top`);
          if (/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(bg)) out.push("stuck tool row: no background while stuck");
          const up = Math.min(...cs.map(q => q.top)) - r.top, dn = r.bottom - Math.max(...cs.map(q => q.bottom));
          if (Math.abs(up - dn) > 1) out.push(`stuck tool row: controls not in the middle (${up.toFixed(1)}px above, ${dn.toFixed(1)}px below)`); } }
      // the WhatsApp button in every state it shows (WA_LBL): each word inside the button, on one line, at the small size or the button's width
      if (name === "preview") { const wa = document.getElementById("waGo"), lb = wa && wa.querySelector(".pv-l b"), was = lb && lb.textContent;
        if (!wa) out.push("preview: no WhatsApp button"); else { for (const t of Object.values(WA_LBL)) { lb.textContent = t; const a = wa.getBoundingClientRect(), c = getComputedStyle(wa), rg = document.createRange(); rg.selectNodeContents(lb); const q = rg.getBoundingClientRect();
          if (q.left < a.left + parseFloat(c.borderLeftWidth) - .5 || q.right > a.right - parseFloat(c.borderRightWidth) + .5 || rg.getClientRects().length > 1) out.push(`text out of its box: "${t}" in the WhatsApp button (${q.width.toFixed(0)}px in ${a.width.toFixed(0)}px)`);
          if (parseFloat(getComputedStyle(lb).fontSize) < 12) out.push(`preview: "${t}" under 12px`); } lb.textContent = was; } }
      // nothing covers words or another control (Ofir 22.12): on a sheet, the sheet; on the preview, the preview; else the page
      { const mo = document.getElementById("modal"), pv = document.getElementById("preview"); for (const x of eval(OVERLAP)(mo && vis(mo) ? mo : pv && vis(pv) ? pv : document.getElementById("view"))) out.push(x); }
      return { out, rows, looks, warn, inl: INLOOKS };
    }, { setup, name, SYM, SAME, COLX, XLINE, ROWS, BETWEEN, STACK, LINES, ROLE, LOOK, BADGES, BADGE_R, KEEP, ONE, CENTRED, INPUTS, FL_ALL, FL_SKIP, OVERLAP, look: w === 400 && k === 1, k1: k === 1, BTN_R: BTN_R.toString() });
    if (r.rows) rows[`@${w}px x${k}`] = Object.assign(rows[`@${w}px x${k}`] || {}, { [name]: r.rows });
    for (const x of [...new Set(r.out)]) bad.push(`${name} @${w}px x${k}: ${x}`);
    for (const x of r.looks || []) LOOKS.push({ scr: name, ...x }); for (const x of r.warn || []) WARN.add(x); for (const x of r.inl || []) INL.push(x);
    { const ex = await pg.evaluate(({ EDGE, SEL, SKIP, CLIP }) => { const r = eval(EDGE)(SEL); return r; }, { EDGE, SEL: EDGE_SEL, SKIP: EDGE_SKIP, CLIP: EDGE_CLIP_OK });   // EDGE: the words' margin in every button
      for (const x of ex) { if (new RegExp("(^|[ .])" + EDGE_SKIP.slice(1) + "(\\.|\\[|$)").test(x.sig)) continue; x.cok = new RegExp("(^|[ .])" + EDGE_CLIP_OK.slice(1) + "(\\.|\\[|$)").test(x.sig);
        const { bad: b2, warn: w2 } = edgeWhy(x); for (const y of b2) bad.push(`${name} @${w}px x${k}: edge: ${y}`); if (w2.length) WARN.add(`edge: words broken at a hyphen or slash, or longer than the whole line, in ${x.sig} (allowed)`); } }
    for (const e of errs) bad.push(`${name} @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // OVERLAP on every real name (Ofir 22.12): Add Gear with every folder open, and a Camera List holding every 6th item, for every house
  if (!ONLY || ONLY.includes("allnames")) for (const w of WIDTHS) for (const k of SIZES) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
    const r = await pg.evaluate(async ({ OVERLAP, TWO }) => { const out = [], tw = {}, f = eval(OVERLAP), wait = () => new Promise(r => setTimeout(r, 60));
      // an item's name takes at most 2 lines at 400px x1 (Ofir 24.12, via ACC Boss), in Add Gear (browsing and editing) and the Camera List;
      // REPORT ONLY for now: the count per view and house is printed, nothing fails, until the long names that remain are dealt with
      const lines = el => { const rg = document.createRange(); rg.selectNodeContents(el); const tops = []; for (const q of rg.getClientRects()) { if (!q.width || !q.height) continue; if (!tops.some(t => Math.abs(t - q.top) < 4 || (q.top > t && q.top < t + 6))) tops.push(q.top); } return tops.length; };
      const xline = (sel, tag) => { const xs = [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => { const q = e.getBoundingClientRect(); return Math.round((q.left + q.width / 2) * 2) / 2; });
        if (xs.length > 1 && Math.max(...xs) - Math.min(...xs) > 1) out.push(`${tag}: ${sel.split(" > ").pop()} not at one x: ${[...new Set(xs)].join("/")}`); };
      const two = (sel, tag) => { if (TWO) for (const el of document.querySelectorAll(sel)) { if (!el.getClientRects().length) continue; const n = lines(el); (tw[tag] = tw[tag] || [0, 0])[1]++; if (n >= 3) tw[tag][0]++; } };
      // ROWH (Ofir 24.12, via ACC Boss: "a row always keeps its proportion to its text"): an item row is its text block (the name with
      // the icons after it, the details and the note under it) plus 18px (9 above, 9 below); a name shorter than the 44px of its control
      // (Add, the counter's slot, the end-cap's slot) is centred in those 44px, and only that may add to it. And a row keeps one height
      // in both modes (where it sits at one x in both: browsing groups lenses by format, a folder level edit mode doesn't have)
      const HB = new Map(), box = (li, sel) => { let t = Infinity, b2 = -Infinity; for (const e of li.querySelectorAll(sel)) { if (!e.getClientRects().length) continue; const q = e.getBoundingClientRect(); if (!q.height) continue; t = Math.min(t, q.top); b2 = Math.max(b2, q.bottom); } return b2 > t ? b2 - t : 0; };
      const rowh = (rowSel, textSel, firstSel, tag, keep) => { for (const li of document.querySelectorAll(rowSel)) { if (!li.getClientRects().length || li.querySelector(".editor")) continue;
        const c = getComputedStyle(li), pad = parseFloat(c.paddingTop) + parseFloat(c.paddingBottom), q = li.getBoundingClientRect(), t = box(li, textSel), f = box(li, firstSel), nm = li.querySelector(".nm");
        if (Math.abs(pad - 18) > 0.5) out.push(`${tag}: a row's padding ${pad}px, not 9 + 9`);
        const cz = [...li.querySelectorAll(":scope > .ctl, :scope > .l-g2 > .l-right")].reduce((m, e) => Math.max(m, e.getBoundingClientRect().height), 0);   // a control taller than the counter's 36 (TX/RX on two lines) makes its row taller by as much
        if (q.height > t + pad + Math.max(0, 44 - f) + Math.max(0, cz - 36) + 1) out.push(`${tag}: a row taller than its text: "${nm.textContent.slice(0, 40)}" ${q.height.toFixed(0)}px for ${t.toFixed(0)}px of text`);
        const id = li.dataset.row || "L" + li.dataset.line, x = nm.getBoundingClientRect().left;
        if (keep) HB.set(id, [q.height, x]); else if (HB.has(id) && Math.abs(HB.get(id)[1] - x) < 0.5 && Math.abs(HB.get(id)[0] - q.height) > 0.5) out.push(`${tag}: a row changes height in edit mode: "${nm.textContent.slice(0, 40)}" ${HB.get(id)[0].toFixed(0)} -> ${q.height.toFixed(0)}px`); } };
      // INROW (Ofir 25.12, his phone: TX/RX ran out of its row; the checks had only rows at 0 or 1, never an uneven TX/RX): every control
      // of an item row stays inside its row, in every kind of row, with counts filled. GLOBE (Ofir 25.12): the globe's centre exactly over
      // the +'s (0.5px), at one x in every row
      const inrow = (rowSel, tag) => { for (const li of document.querySelectorAll(rowSel)) { if (!li.getClientRects().length) continue; const q = li.getBoundingClientRect(), nm = (li.querySelector(".nm") || li).textContent.trim().slice(0, 40);
        for (const e of li.querySelectorAll("button, a.ext, .stepper, .tx-pill, input, .ext-gap")) { if (e.closest("li") !== li || !e.getClientRects().length || getComputedStyle(e).visibility === "hidden" || e.closest(".kids, .editor, .l-sub") || e.matches(".handle, .gr-tab")) continue;   // (the grip's strip lies in the margin on purpose) const r = e.getBoundingClientRect(); if (!r.width) continue;
          if (r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5 || r.left < q.left - 0.5 || r.right > q.right + 0.5) out.push(`${tag}: a control leaves its row: "${nm}" ${e.className || e.tagName.toLowerCase()} ${r.top.toFixed(0)}–${r.bottom.toFixed(0)} / ${r.left.toFixed(0)}–${r.right.toFixed(0)} in a row ${q.top.toFixed(0)}–${q.bottom.toFixed(0)} / ${q.left.toFixed(0)}–${q.right.toFixed(0)}`); } } };
      // STAR (Ofir 28.12, the two traded places): the star's centre over the +'s and the globe (or its empty place) to its left; in Catalogs, with no star, the globe over the +
      const globe = (rowSel, plusSel, tag) => { for (const li of document.querySelectorAll(rowSel)) { if (!li.getClientRects().length) continue; const st = li.querySelector(".tools > .star"), gl = li.querySelector(".tools > :is(.ext, .ext-gap)"), p = [...li.querySelectorAll(plusSel)].find(e => e.closest("li") === li);
        const onStar = st && getComputedStyle(st).visibility !== "hidden" && st.getClientRects().length, g = onStar ? st : gl, nm = (li.querySelector(".nm") || li).textContent.trim().slice(0, 40);
        if (!g || !p || getComputedStyle(g.parentElement).visibility === "hidden") continue; const a = g.getBoundingClientRect(), c = p.getBoundingClientRect(), d = (a.left + a.width / 2) - (c.left + c.width / 2);
        if (Math.abs(d) > 0.5) out.push(`${tag}: the ${onStar ? "star" : "globe"} not over the +: "${nm}" ${d.toFixed(1)}px off`);
        if (onStar && gl && gl.getClientRects().length && gl.getBoundingClientRect().right > a.left + 0.5) out.push(`${tag}: the globe not left of the star: "${nm}"`); } };
      const AG = ["#tree li.item[data-row]", ":scope > .info > :is(.nm-row, .specs, .lens-line, .lt-row, .inote)", ":scope > .info > .nm-row"], CL = ["#listSecs li.line[data-line]", ":scope > .l-g2 > :is(.nm-col, .l-meta, .l-per), :scope > .kids", ":scope > .l-g2 > .nm-col"];
      app.settings.welcomed = true; closeModal();
      for (const h of DATA.rental_houses) { const P = newProduction({ name: "שמש של חורף בגליל העליון", houseId: h.id }); P.byCat = true; app.productions.push(P);
        app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; app.q = ""; render(); await wait();
        const all = document.querySelector('[data-act="tree-all"]'); if (all) all.click(); await wait();
        const tree = document.getElementById("tree"); if (!tree) { out.push(`addgear ${h.id}: no catalog`); continue; }
        for (const x of f(tree)) out.push(`addgear ${h.id}: ${x}`);
        two("#tree li.item .nm", `addgear ${h.id}`); rowh(...AG, `addgear ${h.id}`, true);
        xline("#tree li.item > .info > .tools > .star", `addgear ${h.id}`); xline("#tree li.item > .info > .tools > :is(.ext, .ext-gap)", `addgear ${h.id}`);   // the favorite and the product page, each at one x (Ofir 24.12)
        // edit mode, every folder still open (Ofir 24.12): each block's "+" and its folder's name beside it, on every real folder name
        app.editCat = true; render(); document.querySelectorAll("#tree details[data-k]").forEach(d => app.open.add(d.dataset.k)); render(); await wait();
        for (const x of f(document.getElementById("tree"))) out.push(`addgear edit ${h.id}: ${x}`); two("#tree li.item .nm", `addgear edit ${h.id}`); xline("#tree li.item.edit > .cap > .ed-pen", `addgear edit ${h.id}`); rowh(...AG, `addgear edit ${h.id}`, false); app.editCat = false;
        render(); await wait(); inrow("#tree li.item[data-row]", `addgear ${h.id}`); globe("#tree li.item[data-row]", ".ctl > .add:not(.nd-on)", `addgear ${h.id}`);
        h.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 6 === 0).forEach(it => setQty(P, it.id, 1));
        let odd = 0; for (const [id, l] of Object.entries(P.items)) if (l.tx !== undefined && odd++ % 2 === 0) { l.tx = 2; l.rx = 4; }   // TX/RX uneven on every other set: its "TX 2 RX 4" in the counter's place
        // Add Gear again, with the counts filled (counters, TX/RX, chosen filters): every control inside its row, the globe over the +
        app.tab = "add"; render(); closeModal(); await wait();
        inrow("#tree li.item[data-row]", `addgear filled ${h.id}`); globe("#tree li.item[data-row]", ".ctl > .add:not(.nd-on), .ctl .stepper > button:last-child", `addgear filled ${h.id}`);
        xline("#tree li.item > .info > .tools > :is(.ext, .ext-gap)", `addgear filled ${h.id}`);
        app.tab = "list"; allSections(P).forEach(s => app.open.delete("secx/" + s.id)); render(); closeModal(); await wait();   // every section open
        inrow("#listSecs li.line", `camlist ${h.id}`); globe("#listSecs li.line", ".l-right .stepper > button:last-child", `camlist ${h.id}`);
        for (const x of f(document.getElementById("view"))) out.push(`camlist ${h.id}: ${x}`); two("#listSecs li.line .nm", `camlist ${h.id}`); rowh(...CL, `camlist ${h.id}`, true);
        xline("#listSecs li.line > .l-g2 > .tools > .star", `camlist ${h.id}`); xline("#listSecs li.line > .l-g2 > .tools > :is(.ext, .ext-gap)", `camlist ${h.id}`);
        // the Camera List in edit mode (Ofir 24.12): every line's end-cap clear of its name, its icons at one x
        app.editList = true; render(); await wait();
        for (const x of f(document.getElementById("view"))) out.push(`camlist edit ${h.id}: ${x}`); xline("#listSecs li.line.edit .cap > .ed-pen", `camlist edit ${h.id}`); rowh(...CL, `camlist edit ${h.id}`, false); app.editList = false; }
      return { out, tw }; }, { OVERLAP, TWO: w === 400 && k === 1 });
    for (const x of new Set(r.out)) bad.push(`all names @${w}px x${k}: ${x}`);
    // report only for now (ACC Boss 24.12): it fails once the long names that remain are dealt with
    for (const [t, [n, all]] of Object.entries(r.tw)) if (n) TWOLINE.push(`${t}: ${n} of ${all} names in 3+ lines`);
    for (const e of errs) bad.push(`all names @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // LENSCARD (Ofir 25.12, via ACC Boss: Cooke SP3's card ran 8px past a 320px screen at large text): every set's lens card, in all five
  // houses, inside the screen and inside its own box; its lens table never scrolls sideways (where 6 a row doesn't fit, it has more rows)
  // FOLD (Ofir 29.12, via ACC Boss: "closing the whole list from the middle left an empty screen"): Close all, from the middle and from
  // the end of each page, brings the page to its top: the toolbar and a heading in view, scrollY 0, never only the spacer
  if (!ONLY || ONLY.includes("fold")) for (const w of [400, 320]) for (const k of [1.5]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    for (const pageName of ["list", "add", "browse", "fav"]) for (const at of ["middle", "end"]) {
      const r = await pg.evaluate(async ({ pageName, at }) => { const wait = (t = 150) => new Promise(r => setTimeout(r, t));
        app.settings.welcomed = true; closeModal(); const H = DATA.rental_houses.find(h => h.id === "utopia");
        let P = app.productions.find(x => x.name === "fold"); if (!P) { P = newProduction({ name: "fold", houseId: "utopia" }); P.byCat = true; app.productions.push(P); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 9 === 0).forEach(it => setQty(P, it.id, 1)); }
        app.open.clear(); app.q = ""; app.lq = ""; app.fq = ""; app.editList = false; app.editCat = false;
        if (pageName === "browse") { app.browseP = { id: "browse", browse: true, name: "", houseId: "utopia", items: {} }; app.view = "browse"; app.tab = "add"; app.cat = "all"; }
        else { app.pid = P.id; app.view = "production"; app.tab = pageName === "list" ? "list" : pageName === "fav" ? "fav" : "add"; app.cat = "all"; app.favTab = "items"; }
        if (pageName === "fav") { app.tab = "add"; render(); await wait(); document.querySelector('[data-act="tree-all"][data-open="1"]')?.click(); await wait(); [...document.querySelectorAll('#tree .star[aria-pressed="false"]')].filter((x, i) => i % 3 === 0).slice(0, 40).forEach(x => x.click()); app.tab = "fav"; }
        render(); closeModal(); await wait();
        const openBtn = document.querySelector('[data-act="tree-all"][data-open="1"], [data-act="sec-all"][data-open="1"], [data-act="fav-all"][data-open="1"]'); if (openBtn) { openBtn.click(); await wait(); }
        const H0 = document.documentElement.scrollHeight; window.scrollTo(0, at === "end" ? H0 : Math.round((H0 - innerHeight) / 2)); await wait();
        const y0 = window.scrollY, btn = document.querySelector('[data-act="tree-all"][data-open="0"], [data-act="sec-all"][data-open="0"], [data-act="fav-all"][data-open="0"]');
        if (!btn) return { skip: "no Close all" };
        btn.click(); await wait(300);
        const tb = document.querySelector(".tabpane .list-tools.lt-one, .tabpane > .bar, .fav-tools"), nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), floor = nav ? nav.getBoundingClientRect().top : innerHeight;
        const tr = tb && tb.getBoundingClientRect(), inView = tr && tr.top >= -1 && tr.bottom <= floor + 1;
        const heads = [...document.querySelectorAll("#listSecs .section > h3, #tree details[data-k] > summary, .fav-cat-h")].filter(h => { const q = h.getBoundingClientRect(); return q.height && q.top >= (tr ? tr.bottom - 1 : 0) && q.bottom <= floor + 1; });
        const mid = document.elementFromPoint(innerWidth / 2, ((tr ? tr.bottom : 0) + floor) / 2), real = !!(mid && mid !== document.body && mid !== document.documentElement && mid.id !== "keepSpacer" && mid.closest("#tabpane, #view"));
        return { y0, y: window.scrollY, inView, heads: heads.length + (real ? 1 : 0), what: mid ? (mid.className || mid.tagName) + "" : "", spacer: parseFloat(document.getElementById("keepSpacer")?.style.height || 0) || 0 };
      }, { pageName, at });
      const tag = `fold @${w}px x${k} ${pageName} from the ${at}`;
      if (r.skip) { bad.push(`${tag}: ${r.skip}`); continue; }
      if (r.y > 1) bad.push(`${tag}: Close all left the page at ${Math.round(r.y)}px, not at its top (was ${Math.round(r.y0)}; spacer ${Math.round(r.spacer)}px)`);
      if (!r.inView) bad.push(`${tag}: the toolbar not in view after Close all`);
      if (!r.heads) bad.push(`${tag}: nothing but the page under the toolbar after Close all (an empty screen; ${r.what})`);
    }
    for (const e of errs) bad.push(`fold @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // ANCHOR (Ofir 29.12, via ACC Boss: "I added a sub-item, pressed Done, and landed a category lower"): the row being worked on keeps its
  // top through Done, Back, opening another row's editor (one open above it closes), removing it (the row above stays), and Done while the
  // keyboard closes (the viewport grows between the field and Done)
  if (!ONLY || ONLY.includes("anchor")) for (const w of [400, 320]) for (const k of [1, 1.5]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    for (const cs of ["done", "deep", "other", "back", "remove", "keyboard"]) {
      const r = await pg.evaluate(async cs => { const wait = (t = 150) => new Promise(r => setTimeout(r, t));
        app.settings.welcomed = true; closeModal(); const H = DATA.rental_houses.find(h => h.id === "utopia");
        let P = app.productions.find(x => x.name === "anchor"); if (P) app.productions.splice(app.productions.indexOf(P), 1);
        P = newProduction({ name: "anchor", houseId: "utopia" }); P.byCat = true; app.productions.push(P); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 9 === 0).forEach(it => setQty(P, it.id, 1));
        app.open.clear(); app.lq = ""; app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = true; app.editing = null; render(); closeModal(); await wait();
        const lines = () => [...document.querySelectorAll("#listSecs li.line[data-line]")], ids = lines().map(l => l.dataset.line);
        const R = ids[14], Q = ids[10], sel = id => `#listSecs li.line[data-line="${CSS.escape(id)}"]`, top = id => document.querySelector(sel(id))?.getBoundingClientRect().top;
        const pen = id => document.querySelector(sel(id) + ' [data-act="edit-line"]');
        const place = async (id, y) => { window.scrollBy(0, top(id) - y); await wait(); };
        let watch = R, before, after;
        if (cs === "other") { pen(Q).click(); await wait(); await place(R, 420); before = top(R); pen(R).click(); await wait(300); }
        else {
          pen(R).click(); await wait(); await place(R, 260);
          if (cs === "done") { before = top(R); document.querySelector(sel(R) + ' [data-act="edit-done"]').click(); await wait(300); }
          if (cs === "deep") { await place(R, -120); before = Math.max(top(R), stickyBottom()); document.querySelector(sel(R) + ' [data-act="edit-done"]').click(); await wait(300); after = top(R); return { before: stickyBottom(), after, under: true }; }   // scrolled through its editor: Done brings the row back just under the toolbar
          if (cs === "back") { before = top(R); stepBack(); await wait(300); }
          if (cs === "remove") { const prev = ids[13]; watch = prev; before = top(prev); const rm = document.querySelector(sel(R) + ' [data-act="remove"]'); if (!rm) return { skip: "no Remove in the editor" }; rm.click(); await wait(300); }
          if (cs === "keyboard") { document.getElementById("en-" + R)?.focus(); return { kb: true, R, before: top(R) }; }
        }
        after = top(watch); return { before, after, sy: window.scrollY };
      }, cs);
      if (r.kb) {   // the keyboard: the viewport is short while the field has it, and grows back as Done takes it away
        await pg.setViewportSize({ width: w, height: 480 }); await pg.waitForTimeout(150);
        const b4 = await pg.evaluate(R => document.querySelector(`#listSecs li.line[data-line="${CSS.escape(R)}"]`).getBoundingClientRect().top, r.R);
        await pg.evaluate(R => document.querySelector(`#listSecs li.line[data-line="${CSS.escape(R)}"] [data-act="edit-done"]`).click(), r.R);
        await pg.setViewportSize({ width: w, height: 820 }); await pg.waitForTimeout(400);
        r.before = b4; r.after = await pg.evaluate(R => document.querySelector(`#listSecs li.line[data-line="${CSS.escape(R)}"]`).getBoundingClientRect().top, r.R);
      }
      const tag = `anchor @${w}px x${k} ${cs}`;
      if (r.skip) { bad.push(`${tag}: ${r.skip}`); continue; }
      if (r.after === undefined || (r.under ? r.after < r.before - 2 || r.after > r.before + 12 : Math.abs(r.after - r.before) > 2)) bad.push(`${tag}: the row moved from ${Math.round(r.before)} to ${r.after === undefined ? "gone" : Math.round(r.after)}px`);
    }
    for (const e of errs) bad.push(`anchor @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  if (!ONLY || ONLY.includes("lenscard")) for (const w of WIDTHS) for (const k of SIZES) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    const r = await pg.evaluate(() => { const out = []; let n = 0;
      for (const h of DATA.rental_houses) { app.lensFrom = { browse: true, houseId: h.id, items: {} }; app.view = "lensfind"; render();
        for (const x of lfLenses(h)) { if (!x.sp.per) continue; n++; lfSheet(x.id); const sh = document.querySelector("#modal .sheet"); if (!sh) { out.push(`${h.id}: no card for ${x.e.it.name}`); continue; }
          const q = sh.getBoundingClientRect(), mc = sh.closest(".modal-card"), nm = x.e.it.name.slice(0, 50);
          if (q.left < -0.5 || q.right > innerWidth + 0.5) out.push(`${h.id}: the lens card runs past the screen: "${nm}" ${Math.round(q.right - innerWidth)}px`);
          else if (mc && mc.scrollWidth > mc.clientWidth + 1) out.push(`${h.id}: the lens card is wider than its box: "${nm}" ${mc.scrollWidth - mc.clientWidth}px`);
          for (const lt of sh.querySelectorAll(".lt")) if (lt.scrollWidth > lt.clientWidth + 1) out.push(`${h.id}: the lens table scrolls sideways: "${nm}"`);
          closeModal(); } }
      if (!n) out.push("no sets found");
      return out; });
    for (const x of r) bad.push(`lenscard @${w}px x${k}: ${x}`);
    for (const e of errs) bad.push(`lenscard @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // LENSROW (27.12, via ACC Boss: ltFit had made Add Gear open twice as slow at Diff-e-rent): a set's lens table in Add Gear is not
  // measured while its folder is closed, and is fitted as the folder opens, before it is painted. Every folder holding a set opened here
  // by a real tap, from the outside in, then every folder at once by the catalog's "Open all"; a frame watcher (requestAnimationFrame,
  // which runs before each paint) looks at every frame in between: no lens table seen wider than its place, no row past the screen
  if (!ONLY || ONLY.includes("lensrow") || ONLY.includes("lenscard")) for (const w of WIDTHS) for (const k of SIZES) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    for (const hid of await pg.evaluate(() => DATA.rental_houses.map(h => h.id))) {
      const n = await pg.evaluate(hid => { app.settings.welcomed = true; closeModal(); app.productions.length = 0; const E = newProduction({ name: "T", houseId: hid }); app.productions.push(E);
        app.pid = E.id; app.view = "production"; app.tab = "add"; app.cat = "all"; app.q = ""; app.editCat = false; app.open = new Set(); app.settings.closedBrands = {}; render(); window.scrollTo(0, 0);
        window.__ltBad = new Set(); window.__ltOn = true;
        const look = () => { for (const lt of document.querySelectorAll("#tree .lt[data-lt]")) { if (lt.closest("details:not([open])") || !lt.clientWidth) continue;
            const li = lt.closest("li"), nm = (li && li.querySelector(".nm") || {}).textContent || "?", r = (li || lt).getBoundingClientRect();
            if (lt.scrollWidth > lt.clientWidth + 1) window.__ltBad.add(`a lens table wider than its place in a frame: "${nm.slice(0, 50)}"`);
            if (r.right > innerWidth + 0.5) window.__ltBad.add(`a set's row runs past the screen: "${nm.slice(0, 50)}"`); }
          if (window.__ltOn) requestAnimationFrame(look); };
        requestAnimationFrame(look);
        if (ltSkip !== document.querySelectorAll("#tree .lt[data-lt]").length) window.__ltBad.add(`ltFit measured a table in a closed folder (${ltSkip} of ${document.querySelectorAll("#tree .lt[data-lt]").length} left)`);
        return document.querySelectorAll("#tree .lt[data-lt]").length; }, hid);
      if (!n) continue;
      for (let i = 0; i < 400; i++) {   // the outermost closed folder over a set's table, tapped open
        const ok = await pg.evaluate(() => { const lt = [...document.querySelectorAll("#tree .lt[data-lt]")].find(x => x.closest("details:not([open])")); if (!lt) return false;
          let d = lt.closest("details:not([open])"); for (let u = d.parentElement && d.parentElement.closest("details:not([open])"); u; u = u.parentElement && u.parentElement.closest("details:not([open])")) d = u;
          document.querySelectorAll("[data-ltgo]").forEach(x => x.removeAttribute("data-ltgo")); const s = d.querySelector(":scope > summary"); s.setAttribute("data-ltgo", "1"); s.scrollIntoView({ block: "center" }); return true; });
        if (!ok) break;
        await pg.tap("[data-ltgo]", { position: { x: 12, y: 12 } }); await pg.waitForTimeout(40);
      }
      // close everything, then the catalog's Open all, by a tap
      const all = await pg.evaluate(() => { app.open = new Set(); render(); window.scrollTo(0, 0); allTogSync(); const t = document.querySelector(".tree-all"); return !!t && !t.classList.contains("gone"); });
      if (all) { await pg.tap(".tree-all"); await pg.waitForTimeout(150); }
      const r = await pg.evaluate(() => { window.__ltOn = false; const left = [...document.querySelectorAll("#tree .lt[data-lt]")].filter(x => x.closest("details:not([open])")).length; return [[...window.__ltBad], left]; });
      for (const x of r[0]) bad.push(`lensrow @${w}px x${k} ${hid}: ${x}`);
      if (r[1]) bad.push(`lensrow @${w}px x${k} ${hid}: ${r[1]} set tables still in closed folders after Open all`);
    }
    for (const e of errs) bad.push(`lensrow @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // a table that can never fit (Boss 27.12: the split loop could run for ever and freeze the app): a 9- and an 11-lens table squeezed to 40px,
  // inside a folder opened by a tap; ltFit ends, the page answers, the tables stop at 2 a row, and the folder watcher fires once (never itself)
  if (!ONLY || ONLY.includes("lensrow") || ONLY.includes("lenscard")) {
    const pg = await b.newPage({ viewport: { width: 400, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg);
    const hang = (p, what) => Promise.race([p, new Promise(r => setTimeout(() => r(`HANG: ${what}`), 6000))]);
    const r1 = await hang(pg.evaluate(() => { app.settings.welcomed = true; closeModal(); app.view = "home"; render();
      const per = n => Array.from({ length: n }, (_, i) => ({ f: 10 + i * 5, label: "T2.0", mod: "1'2\"" }));
      const v = document.getElementById("view"), box = document.createElement("div"); box.id = "ltSqueeze"; box.style.cssText = "width:40px;overflow:hidden";
      box.innerHTML = `<details id="ltSqD"><summary style="width:40px;height:44px;display:block">open</summary>${perTableHtml(per(9))}${perTableHtml(per(11))}</details>`; v.prepend(box);
      const t0 = performance.now(); ltFit(); window.__ltCalls = 0; const f0 = window.ltFit; window.ltFit = function (...a) { window.__ltCalls++; return f0.apply(this, a); };
      return `ok ${Math.round(performance.now() - t0)}ms`; }), "ltFit on the page");
    if (/^HANG/.test(r1)) bad.push(`lensrow squeeze: ${r1}`);
    else {
      await pg.evaluate(() => document.getElementById("ltSqD").scrollIntoView({ block: "center" }));
      await hang(pg.tap("#ltSqD > summary", { position: { x: 10, y: 10 } }), "the tap");
      const r2 = await hang(pg.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res([...document.querySelectorAll("#ltSqD .lt")].map(x => x.dataset.mx).join(",") + " calls " + window.__ltCalls))))), "after the folder opened");
      if (/^HANG/.test(r2)) bad.push(`lensrow squeeze: ${r2}`);
      else { const [mxs, , calls] = r2.split(" "); if (mxs !== "2,2") bad.push(`lensrow squeeze: the squeezed tables stop at ${mxs} a row, not 2`); if (calls !== "1") bad.push(`lensrow squeeze: the folder watcher ran ltFit ${calls} times for one folder opened (it may set itself off)`); }
      const r3 = await hang(pg.evaluate(() => 1 + 1), "the page after"); if (r3 !== 2) bad.push(`lensrow squeeze: the page doesn't answer (${r3})`);
    }
    for (const e of errs) bad.push(`lensrow squeeze: page error ${e}`);
    if (!/HANG/.test(r1)) await pg.close();
  }
  // Find a lens, Covers' "Only" tick (Ofir 28.12, option A): in the heading where the value was; its 44px touch inside the screen, clear of the
  //   heading's words and the scale's marks, its words inside it; ticking it (a real tap), changing the format while ticked, Any (disabled,
  //   unticked) and Reset move nothing in the filter; the counts under the marks are the lenses each mark would show with the tick
  if (!ONLY || ONLY.includes("lfonly")) for (const w of WIDTHS) for (const k of SIZES) for (const hid of ["different", "utopia"]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
    await pg.evaluate(hid => { app.settings.welcomed = true; closeModal(); Object.assign(fin(), { t: "", kind: "", mount: "", brand: "", cov: "", covOnly: false, cfOn: false }); app.lfq = ""; app.lensFrom = { browse: true, houseId: hid }; app.view = "lensfind"; render(); }, hid);
    await pg.waitForTimeout(300); await pg.tap(".lf-flt"); await pg.waitForTimeout(400);
    const look = () => pg.evaluate(() => { const d = document.getElementById("lfDrop"), ip = d.querySelector("#lfOnly"), lb = ip.closest("label"), sec = lb.closest(".lf-sec"), out = [];
      const R = e => e.getBoundingClientRect(), a = R(lb), hd = R(d.querySelector('[data-hd="cov"]')), mk = R(sec.querySelector(".lf-mk")), W = document.documentElement.clientWidth;
      if (a.height < 43.5) out.push(`the tick's touch is ${a.height.toFixed(1)}px high`);
      if (a.left < 0 || a.right > W + 0.5) out.push("the tick runs past the screen");
      if (a.left < hd.right) out.push(`the tick sits on the heading's words (${(hd.right - a.left).toFixed(1)}px)`);
      if (a.bottom > mk.top + 0.5) out.push(`the tick's touch reaches the scale's marks (${(a.bottom - mk.top).toFixed(1)}px)`);
      const rg = document.createRange(); rg.selectNodeContents(lb.querySelector("span")); const ink = rg.getBoundingClientRect();
      const one = (r, el) => r.height < parseFloat(getComputedStyle(el).fontSize) * 1.9;   // one line of text, not two
      if (ink.right > a.right + 0.5 || ink.left < a.left - 0.5 || ink.top < a.top || ink.bottom > a.bottom || !one(ink, lb)) out.push(`"${lb.textContent}" not on one line inside its box`);
      const hr = document.createRange(); hr.selectNodeContents(d.querySelector('[data-hd="cov"]')); if (!one(hr.getBoundingClientRect(), d.querySelector('[data-hd="cov"]'))) out.push("the Covers heading wraps");
      // nothing in the filter wider than it (Ofir 28.12: "Show 294 lenses" ran 28px past a 320px screen at x1.5); Show's words stay whole for a screen reader
      const cR = R(d).right - parseFloat(getComputedStyle(d).paddingRight), cL = R(d).left + parseFloat(getComputedStyle(d).paddingLeft), wide = [...d.querySelectorAll(".lf-df > *, .lf-sec > h3, .lf-sec > h3 > *, .lf-w, .lf-lensnote")].filter(e => R(e).width && (R(e).right > cR + 0.5 || R(e).left < cL - 0.5));
      if (d.scrollWidth > d.clientWidth + 1 || wide.length) out.push(`something in the filter is wider than it: ${wide.slice(0, 3).map(e => (e.id || e.className) + ' "' + e.textContent.trim().slice(0, 30) + '"').join(", ") || d.scrollWidth + " > " + d.clientWidth}`);
      const go = d.querySelector("#lfGo"); if (!/^Show \d+ lens(es)?$/.test(go.getAttribute("aria-label") || "")) out.push(`Show's words for a screen reader: "${go.getAttribute("aria-label")}"`);
      if (d.classList.contains("lf-short") && innerWidth >= 400 && parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fs-base")) < 17) out.push("Show is shortened at 400px with normal text");
      const pos = (d.classList.contains("lf-short") ? "short " : "full ") + [...d.querySelectorAll(".lf-sec")].map(s => { const r = R(s); return Math.round((r.top + d.scrollTop) * 10) / 10 + "/" + Math.round(r.height * 10) / 10; }).join(" ") + " " + Math.round(a.left * 10) / 10
        + " | " + [...d.querySelectorAll(".lf-w")].map(e => { const r = R(e), b = R(e.querySelector("small")); return [r.top + d.scrollTop, r.height, b.left, b.width].map(v => Math.round(v * 10) / 10).join("/"); }).join(" ");   // the words and their count boxes, measured in the filter's own scroll (the check scrolls to tap): counts change, nothing moves
      const s = fin(), p = cur(), L = lfLenses(houseById(p.houseId));
      // the words' counts follow the other filters (Ofir 28.12): each is lfPass with that word alone in its section; 0 is faint and in place; a ticked 0 stays ticked and tappable
      for (const e of d.querySelectorAll(".lf-w")) { const k = e.dataset.k, v = e.dataset.val, want = L.filter(y => lfPass({ ...s, [k]: v }, y)).length, n = +e.querySelector("small").textContent, on = e.getAttribute("aria-pressed") === "true";
        if (n !== want) out.push(`the count beside ${v} is ${n}, want ${want}`);
        if (e.classList.contains("zero") !== (!n && !on) || e.disabled !== (!n && !on)) out.push(`${v} at ${n}${on ? ", ticked," : ""} is ${e.disabled ? "" : "not "}faint`);
        const br = document.createRange(); br.selectNodeContents(e.querySelector("small")); const bi = br.getBoundingClientRect(), bb = R(e.querySelector("small")); if (bi.left < bb.left - 0.5 || bi.right > bb.right + 0.5) out.push(`the count beside ${v} runs out of its box`); }
      const marks = [...sec.querySelectorAll(".lf-mk")].map(m => { const want = L.filter(y => lfPass({ ...s, cov: m.dataset.val }, y)).length; return +m.querySelector("em").textContent === want ? "" : `${m.dataset.val || "Any"} shows ${m.querySelector("em").textContent}, want ${want}`; }).filter(Boolean);
      return { out: [...out, ...marks.map(x => "count under the mark: " + x)], pos, st: [lb.textContent, ip.disabled, ip.checked, d.querySelector('[data-hd="cov"]').textContent, lf.shown].join("|") }; });
    const at = `lfonly @${w}px x${k} ${hid}`, steps = [];
    const step = async (name, fn, want) => { if (fn) { await fn(); await pg.waitForTimeout(250); } const r = await look(); steps.push([name, r.pos]); for (const x of r.out) bad.push(`${at} ${name}: ${x}`);
      if (want && !want.test(r.st)) bad.push(`${at} ${name}: ${r.st}`); return r; };
    await step("Any", null, /^Only —\|true\|false\|Covers, and up\|/);
    const s35 = await step("S35", () => pg.evaluate(() => { lfSet("cov", "S35"); lfPaint(); }), /^Only S35\|false\|false\|Covers, and up\|/);
    const on = await step("S35 ticked", () => pg.tap("#lfDrop .lf-only"), /^Only S35\|false\|true\|Covers, only\|/);
    if (+on.st.split("|")[4] >= +s35.st.split("|")[4]) bad.push(`${at}: the tick didn't narrow the list (${s35.st.split("|")[4]} -> ${on.st.split("|")[4]})`);
    await step("FF ticked", () => pg.evaluate(() => { lfSet("cov", "FF"); lfPaint(); }), /^Only FF\|false\|true\|Covers, only\|/);
    await step("Any again", () => pg.evaluate(() => { lfSet("cov", ""); lfPaint(); }), /^Only —\|true\|false\|Covers, and up\|/);
    await step("S35 after Any", () => pg.evaluate(() => { lfSet("cov", "S35"); lfPaint(); }), /^Only S35\|false\|false\|/);
    // the words' counts change with the scales and the other words, and nothing moves; a word ticked and then brought to 0 stays ticked
    const wsel = (k, v) => `#lfDrop .lf-w[data-k="${k}"][data-val="${v}"]`, tapW = async (k, v) => { await pg.locator(wsel(k, v)).scrollIntoViewIfNeeded(); await pg.tap(wsel(k, v)); };
    await step("PL ticked", () => tapW("mount", "PL"));
    await step("Probe ticked", () => tapW("kind", "probe"));
    const z = await step("S35 only, Probe at 0", async () => { await pg.evaluate(() => { lfSet("cov", "S35"); fin().covOnly = true; lfPaint(); }); });
    const zs = await pg.evaluate(s => { const e = document.querySelector(s); return e ? [e.querySelector("small").textContent, e.getAttribute("aria-pressed"), e.disabled].join("|") : "gone"; }, wsel("kind", "probe"));
    if (!/^\d+\|true\|false$/.test(zs)) bad.push(`${at}: Probe, ticked, at S35 only: ${zs} (it must stay ticked and tappable)`);
    if (zs.startsWith("0|")) { await step("Probe unticked at 0", () => tapW("kind", "probe"));
      const zu = await pg.evaluate(s => { const e = document.querySelector(s); return [e.getAttribute("aria-pressed"), e.disabled, e.classList.contains("zero")].join("|"); }, wsel("kind", "probe"));
      if (zu !== "false|true|true") bad.push(`${at}: Probe unticked at 0: ${zu} (it should be faint)`); }
    else if (hid === "different") bad.push(`${at}: Probe isn't at 0 with S35 only (${zs}): the check lost its case`);
    await step("ticked, then Reset", async () => { await pg.tap("#lfDrop .lf-only"); await pg.waitForTimeout(200); await pg.tap('[data-act="lf-reset"]'); }, /^Only —\|true\|false\|Covers, and up\|/);
    for (const [name, pos] of steps.slice(1)) if (pos !== steps[0][1]) bad.push(`${at} ${name}: the filter moved (${(() => { const a = steps[0][1].split(" "), c = pos.split(" "), i = a.findIndex((x, j) => x !== c[j]); return `at ${i}: ${a[i]} -> ${c[i]}`; })()})`);
    const rz = await pg.evaluate(() => { const L = lfLenses(houseById(cur().houseId)); return [...document.querySelectorAll("#lfDrop .lf-w")].filter(e => { const k = e.dataset.k, v = e.dataset.val, n = k === "kind" ? L.filter(x => kindTest(v)(x.sp)).length : k === "mount" ? L.filter(x => x.sp.mounts.includes(v)).length : k === "set" ? L.filter(x => (x.sp.set ? "set" : "single") === v).length : L.filter(x => (x.e.it.brand || "Generic") === v).length; return +e.querySelector("small").textContent !== n; }).map(e => e.dataset.val).slice(0, 3).join(", "); });
    if (rz) bad.push(`${at}: after Reset, not the house totals: ${rz}`);
    for (const e of errs) bad.push(`${at}: page error ${e}`);
    await pg.close();
  }
  // Find a lens, a set's tag (Ofir 28.12, "C, with the colours of A"): "Set · 6", or "Set" alone in every row where the count would make one grow
  //   (one choice for the house, width and size, never row by row); its words on one line inside it; the count stays for a screen reader;
  //   in dark the same role's look; the rows that still grow with "Set" alone are reported, not failed
  if (!ONLY || ONLY.includes("lftag")) for (const w of WIDTHS) for (const k of SIZES) for (const hid of ["utopia", "fitussi", "different", "ag", "glikson"]) for (const dark of w === 400 && k === 1 ? [false, true] : [false]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true, colorScheme: dark ? "dark" : "light" }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.evaluate(({ hid, dark }) => { app.settings.welcomed = true; if (dark) app.settings.theme = "dark"; closeModal(); Object.assign(fin(), { t: "", set: "", kind: "", mount: "", brand: "", cov: "", covOnly: false, cfOn: false }); app.lfq = ""; app.lensFrom = { browse: true, houseId: hid }; app.view = "lensfind"; render(); }, { hid, dark });
    await pg.waitForTimeout(300);
    const r = await pg.evaluate(() => { const list = document.getElementById("fRes"), L = lfLenses(houseById(cur().houseId)), byId = new Map(L.map(x => [x.id, x])), out = [];
      const rows = [...list.querySelectorAll(".lf-row")].filter(e => byId.get(e.dataset.id).sp.set), short = list.classList.contains("lf-tag1");
      const tagless = rows.filter(e => !e.querySelector(".lf-tag")); if (tagless.length) out.push(`${tagless.length} sets without a tag`);
      if (L.some(x => !x.sp.set && list.querySelector(`.lf-row[data-id="${CSS.escape(x.id)}"] .lf-tag`))) out.push("a single lens has a set's tag");
      for (const e of rows) { const t = e.querySelector(".lf-tag"); if (!t) continue; const x = byId.get(e.dataset.id), rg = document.createRange(), vis = short ? t.firstChild : t; rg.selectNodeContents(vis); const ink = rg.getBoundingClientRect(), b = t.getBoundingClientRect();
        if (ink.left < b.left - 0.5 || ink.right > b.right + 0.5 || ink.top < b.top - 0.5 || ink.bottom > b.bottom + 0.5 || b.height > parseFloat(getComputedStyle(t).fontSize) * 1.9) out.push(`"${t.textContent}" not on one line inside its tag (${x.e.it.name})`);
        if (t.textContent !== `Set · ${lfSetN(x)}`) out.push(`the tag reads "${t.textContent}" for ${x.e.it.name} (the count is ${lfSetN(x)})`);
        if (!(lfSetN(x) >= 2)) out.push(`${x.e.it.name}: a set of ${lfSetN(x)}`); }
      const st = rows.length ? getComputedStyle(rows[0].querySelector(".lf-tag")) : null, look = st ? [st.backgroundColor, st.color, st.boxShadow, st.borderTopLeftRadius].join("|") : "";
      for (const e of rows.slice(1)) { const q = getComputedStyle(e.querySelector(".lf-tag")); if ([q.backgroundColor, q.color, q.boxShadow, q.borderTopLeftRadius].join("|") !== look) { out.push("two tags of different looks"); break; } }
      // which choice, and why: with the count, does any row grow? then all rows read "Set"
      list.classList.remove("lf-tag1"); const full = rows.map(e => e.offsetHeight); list.classList.add("lf-tag1"); const one = rows.map(e => e.offsetHeight);
      list.classList.add("lf-notag"); const st0 = document.createElement("style"); st0.textContent = ".lf-notag .lf-tag { display: none; }"; document.head.appendChild(st0); const none = rows.map(e => e.offsetHeight); st0.remove(); list.classList.remove("lf-notag"); list.classList.toggle("lf-tag1", short);
      const wantShort = rows.some((e, i) => full[i] > one[i] + 0.5); if (wantShort !== short) out.push(`the tags read "${short ? "Set" : "Set · N"}" but the count ${wantShort ? "makes rows grow" : "fits every row"}`);
      const grow = rows.filter((e, i) => (short ? one[i] : full[i]) > none[i] + 0.5).map(e => byId.get(e.dataset.id).e.it.name);
      return { out, short, grow, n: rows.length }; });
    const at = `lftag @${w}px x${k} ${hid}${dark ? " dark" : ""}`;
    for (const x of r.out) bad.push(`${at}: ${x}`); for (const e of errs) bad.push(`${at}: page error ${e}`);
    if (r.grow.length) TWOLINE.push(`${at}: ${r.grow.length} of ${r.n} set rows grow with "${r.short ? "Set" : "Set · N"}" (${r.grow.slice(0, 3).join(", ")})`);
    else if (r.short) TWOLINE.push(`${at}: "Set" alone, no row grows`);
    await pg.close();
  }
  // dragging with a finger (Ofir 23.12: "dragging an item in the Camera List doesn't work": option 3 hid the drop marks): a line dragged by
  // its handle onto another category shows where it lands while it moves, and lands there; a line dragged onto the trash arms it and goes
  if (!ONLY || ONLY.includes("drag")) for (const w of [400, 320]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg);
    const prep = () => pg.evaluate(() => { app.settings.welcomed = true; closeModal(); app.productions.length = 0;
      const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true; app.productions.push(P);
      H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 80 === 0).forEach(it => setQty(P, it.id, 1));
      app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = true; render(); closeModal(); window.scrollTo(0, 250); });   // drag is part of edit mode (Ofir 24.12)
    const cdp = await pg.context().newCDPSession(pg), T = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
    const go = async (from, to) => { await T("touchStart", from.x, from.y); await pg.waitForTimeout(60); for (let i = 1; i <= 12; i++) { await T("touchMove", from.x + (to.x - from.x) * i / 12, from.y + (to.y - from.y) * i / 12); await pg.waitForTimeout(25); } await pg.waitForTimeout(150); };
    await prep();
    // upward, from a line of a lower category onto the first line of the one above it: clear of the trash, which floats above the tab bar
    const a = await pg.evaluate(() => { const secs = [...document.querySelectorAll("#listSecs .section")].filter(x => x.querySelector(".line [data-drag='line']")), t = secs[0], src = secs[1];
      const h = src.querySelector(".line [data-drag='line']"); window.scrollTo(0, scrollY + h.getBoundingClientRect().top - 460);
      const tl = [...t.querySelectorAll(".line")].pop().getBoundingClientRect(), r = h.getBoundingClientRect();
      return { from: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, to: { x: tl.left + tl.width / 2, y: tl.top + 8 }, id: h.dataset.id, tsec: [...document.querySelectorAll("#listSecs .section")].indexOf(t) }; });
    await go(a.from, a.to);
    const mid = await pg.evaluate(() => { const el = document.querySelector("#listSecs .drop-before, #listSecs .drop-after, #listSecs .drop-on"); if (!drag.on) return "the drag didn't start";
      if (!el) return `no drop mark (target ${JSON.stringify(drag.target && { s: drag.target.side, r: !!drag.target.ref, self: drag.target.self, tr: drag.target.trash })})`; const c = getComputedStyle(el), acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
      const shows = /inset/.test(c.boxShadow) && !/0\.5px|-0\.5px/.test(c.boxShadow.split(",")[0]) || el.classList.contains("drop-on") && !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor);
      return shows ? "" : `the drop mark doesn't show (${c.boxShadow.slice(0, 60)})`; });
    if (mid) bad.push(`drag @${w}px: ${mid}`);
    await T("touchEnd"); await pg.waitForTimeout(300);
    const landed = await pg.evaluate(a => { const secs = [...document.querySelectorAll("#listSecs .section")], h = [...document.querySelectorAll("#listSecs [data-drag='line']")].find(x => x.dataset.id === a.id); return !!h && secs.indexOf(h.closest(".section")) === a.tsec; }, a);
    if (!landed) bad.push(`drag @${w}px: the line didn't land in the category it was dropped on`);
    await prep();
    const t0 = await pg.evaluate(() => { const h = document.querySelectorAll("#listSecs .line [data-drag='line']")[1], r = h.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, n: document.querySelectorAll("#listSecs .line").length }; });
    await T("touchStart", t0.x, t0.y); await pg.waitForTimeout(60); await T("touchMove", t0.x + 4, t0.y + 30); await pg.waitForTimeout(80);
    const tb = await pg.evaluate(() => { const b2 = document.getElementById("dragTrash"); if (!b2) return null; const r = b2.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    if (!tb) bad.push(`drag @${w}px: no trash while dragging a line`); else {
      for (let i = 1; i <= 10; i++) { await T("touchMove", t0.x + (tb.x - t0.x) * i / 10, t0.y + 30 + (tb.y - t0.y - 30) * i / 10); await pg.waitForTimeout(25); }
      await pg.waitForTimeout(120);
      if (!(await pg.evaluate(() => !!document.querySelector("#dragTrash.hot")))) bad.push(`drag @${w}px: the trash isn't armed under the finger`);
      await T("touchEnd"); await pg.waitForTimeout(300);
      if ((await pg.evaluate(() => document.querySelectorAll("#listSecs .line").length)) !== t0.n - 1) bad.push(`drag @${w}px: the line dropped on the trash is still there`); }
    for (const e of errs) bad.push(`drag @${w}px: page error ${e}`);
    await pg.close();
  }
  // the grip with a finger (Ofir 24.12, via ACC Boss): the dots are only the look; the strip is the 44px before where a row's name starts,
  // over its start padding, its rail and the page margin. A vertical swipe that starts in the margin beside the block drags the row; one
  // that starts on the name scrolls the page and drags nothing. In the Camera List and in Add Gear's edit mode
  if (!ONLY || ONLY.includes("drag") || ONLY.includes("grip")) for (const w of [400, 320]) for (const k of [1, 1.5]) for (const where of ["list", "edit"]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    const cdp = await pg.context().newCDPSession(pg), T = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
    const prep = () => pg.evaluate(where => { app.settings.welcomed = true; closeModal(); app.productions.length = 0; if (typeof drag !== "undefined") Object.assign(drag, { pending: false, on: false });
      const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true; app.productions.push(P);
      H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 40 === 0).forEach(it => setQty(P, it.id, 1));
      app.pid = P.id; app.view = "production";
      if (where === "list") { app.tab = "list"; app.editList = true; render(); closeModal(); }
      else { app.tab = "add"; app.editCat = true; app.cat = "all"; render(); closeModal(); document.querySelectorAll("#tree details[data-k]").forEach(d => app.open.add(d.dataset.k)); render(); closeModal(); }
      const rows = [...document.querySelectorAll(where === "list" ? "#listSecs li.line" : "#tree li.item.edit")], row = rows[Math.min(6, rows.length - 1)];
      window.scrollTo(0, scrollY + row.getBoundingClientRect().top - 380);
      const blk = row.closest(".section, details.cat").getBoundingClientRect(), tab = row.querySelector(".gr-tab").getBoundingClientRect(), nm = row.querySelector(".nm").getBoundingClientRect(), h = row.querySelector(":scope > .handle").getBoundingClientRect();
      return { margin: { x: Math.max(2, Math.min(blk.left - 4, h.right - 40)), y: tab.top + tab.height / 2 }, name: { x: nm.left + 24, y: nm.top + 8 }, strip: Math.round(h.right - Math.max(0, blk.left - 20)), y0: scrollY }; }, where);
    let a = await prep();
    await T("touchStart", a.margin.x, a.margin.y); await pg.waitForTimeout(60);
    for (let i = 1; i <= 8; i++) { await T("touchMove", a.margin.x, a.margin.y + i * 10); await pg.waitForTimeout(25); }
    const dragged = await pg.evaluate(() => !!(typeof drag !== "undefined" && drag.on)); await T("touchEnd"); await pg.waitForTimeout(250);
    if (!dragged) bad.push(`grip ${where} @${w}px x${k}: a vertical swipe from the page margin beside the block (x ${Math.round(a.margin.x)}) didn't drag the row`);
    a = await prep();
    await T("touchStart", a.name.x, a.name.y); await pg.waitForTimeout(60);
    for (let i = 1; i <= 10; i++) { await T("touchMove", a.name.x, a.name.y - i * 18); await pg.waitForTimeout(20); }
    const st = await pg.evaluate(() => ({ on: !!(typeof drag !== "undefined" && (drag.on || drag.pending)), y: scrollY })); await T("touchEnd"); await pg.waitForTimeout(250);
    if (st.on) bad.push(`grip ${where} @${w}px x${k}: a swipe on the name started a drag`);
    if (Math.abs(st.y - a.y0) < 40) bad.push(`grip ${where} @${w}px x${k}: a swipe on the name didn't scroll the page (${a.y0} -> ${st.y})`);
    // outside edit mode (Ofir 24.12: drag is edit mode's): the same swipe from the margin drags nothing, and a long press there neither
    a = await prep(); await pg.evaluate(where => { if (where === "list") app.editList = false; else app.editCat = false; render(); closeModal(); }, where); await pg.waitForTimeout(150);
    await T("touchStart", a.margin.x, a.margin.y); await pg.waitForTimeout(650);
    for (let i = 1; i <= 8; i++) { await T("touchMove", a.margin.x, a.margin.y + i * 10); await pg.waitForTimeout(25); }
    const off = await pg.evaluate(() => !!(typeof drag !== "undefined" && (drag.on || drag.pending))); await T("touchEnd"); await pg.waitForTimeout(250);
    if (off) bad.push(`grip ${where} @${w}px x${k}: outside edit mode a swipe (or a long press) from the margin started a drag`);
    for (const e of errs) bad.push(`grip ${where} @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // the bar at the top (Ofir 24.12, via ACC Boss): Add Gear's search row and the Camera List's tools stay pinned at the same top all
  // through the scroll, one height and one look in both; and on the edit toggle (a whole-screen mode switch) the pencil stays in place
  // and the row in the middle of what is seen stays where it was
  if (!ONLY || ONLY.includes("sticky")) for (const w of WIDTHS) for (const k of SIZES) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    const r = await pg.evaluate(async () => { const out = [], wait = () => new Promise(r => setTimeout(r, 80)), looks = {};
      app.settings.welcomed = true; closeModal(); app.productions.length = 0;
      const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true; app.productions.push(P);
      H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 9 === 0).forEach(it => setQty(P, it.id, 1));
      app.pid = P.id; app.view = "production";
      for (const [tab, barSel, pen, rowSel] of [["add", ".tabpane > .bar.pad", '[data-act="cat-editmode"]', "#tree li.item[data-row], #tree details[data-k] > summary"], ["list", ".tabpane .list-tools.lt-one", ".tabpane .list-tools .lt-slot", "#listSecs li.line[data-line], #listSecs .section > h3"]]) {
        app.tab = tab; app.editCat = false; app.editList = false; render(); closeModal(); await wait();
        if (tab === "add") { document.querySelectorAll("#tree details[data-k]").forEach(d => app.open.add(d.dataset.k)); render(); await wait(); }
        const bar = () => document.querySelector(barSel); if (!bar()) { out.push(`${tab}: no bar`); continue; }
        const tops = []; for (const y of [600, 1800, 3000]) { window.scrollTo(0, y); await wait(); tops.push(Math.round(bar().getBoundingClientRect().top)); }
        if (new Set(tops).size !== 1 || tops[0] !== 0) out.push(`${tab}: the bar doesn't stay at the top while scrolling (${tops.join("/")})`);
        // what it paints: Add Gear's row paints its own box; the Camera List's tools paint a layer under them across the column (::before)
        const c = getComputedStyle(bar(), "::before"), q = bar().getBoundingClientRect(); looks[tab] = { h: Math.round(q.height), bg: c.backgroundColor, sh: c.boxShadow };   // both panels are drawn on ::before (0cbe212)
        // its slots (Ofir 24.12, S2): the field's start and Edit at one x in both screens, everything 44px high (Open all moves: the Camera List's
        //   buttons are back in the order from before this week, Open all first, Ofir 24.12)
        const sb = bar().querySelector(".sbar") || bar(), fx = sb.querySelector(":scope > .search").getBoundingClientRect(), all = sb.querySelector('[data-act="tree-all"], [data-act="sec-all"]').getBoundingClientRect(), pn = sb.querySelector(pen).getBoundingClientRect();
        looks[tab].slots = [fx.left, fx.height, all.height, pn.left, pn.height, Math.round(fx.top - q.top)].map(v => v.toFixed(1)).join(" ");
        // the stretch: focus takes the field to Cancel over the buttons; nothing under the bar moves; Cancel folds it back
        { const below = () => { const e = document.querySelector(tab === "add" ? "#tree" : "#listSecs"); return e.getBoundingClientRect().top; }, y0 = below(), h0 = q.height, cn = sb.querySelector(".sb-cancel");
          { const fi = sb.querySelector("input"); kb.tap = fi; kb.at = Date.now(); fi.focus(); }   /* as a finger on the field: since 28.12 code alone may not open the keyboard (kbMay in 01-core.js) */ await new Promise(r => setTimeout(r, 120));
          const f1 = sb.querySelector(":scope > .search").getBoundingClientRect(), c1 = cn.getBoundingClientRect(), vis = [...sb.querySelectorAll(":scope > .btn")].filter(x => getComputedStyle(x).visibility !== "hidden" && x.getBoundingClientRect().top < f1.bottom && x.getBoundingClientRect().bottom > f1.top);   // beside it: on the field's row (under 360px the Camera List's buttons have a row of their own under it)
          if (Math.abs(f1.right - (c1.left - 8)) > 1 || getComputedStyle(cn).visibility === "hidden") out.push(`${tab}: focused, the field doesn't reach Cancel (${f1.right.toFixed(1)} / ${c1.left.toFixed(1)})`);
          if (vis.length) out.push(`${tab}: focused, a button still shows beside the field`);
          if (Math.abs(bar().getBoundingClientRect().height - h0) > 0.5 || Math.abs(below() - y0) > 0.5) out.push(`${tab}: the stretch moved the bar's height or what is under it`);
          cn.click(); await new Promise(r => setTimeout(r, 120));
          const f2 = sb.querySelector(":scope > .search").getBoundingClientRect();
          if (Math.abs(f2.right - fx.right) > 0.5 || sb.classList.contains("open") || document.activeElement === sb.querySelector("input")) out.push(`${tab}: Cancel doesn't fold the field back`); }
        // the edit toggle, from the middle of the list, there and back
        for (const step of ["on", "off"]) {
          // the row in the middle of what is seen of the list (Ofir 24.12: "stay exactly where I was"), never a floating title
          const top = () => bar().getBoundingClientRect().bottom, nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), mid = (top() + (nav ? nav.getBoundingClientRect().top : innerHeight)) / 2;
          const dist = e => { const g = e.getBoundingClientRect(); return g.top <= mid && g.bottom > mid ? 0 : Math.min(Math.abs(g.top - mid), Math.abs(g.bottom - mid)); };   // (or the nearest to it)
          const rows = [...document.querySelectorAll(rowSel)].filter(e => getComputedStyle(e).position !== "sticky" && e.getBoundingClientRect().height && !(e.matches("summary") ? e.parentElement.parentElement : e).closest("details:not([open])")), a = rows.reduce((m, e) => !m || dist(e) < dist(m) ? e : m, null);
          if (!a) { out.push(`${tab}: no row in the middle of the list`); break; }
          const nx = el => { const n = el && el.querySelector(".nm, .cat-nm, .sub-title > span, .bname, h3 > span .tape"); return n ? n.getBoundingClientRect().left : null; }, x0 = nx(a);
          const off = a.getBoundingClientRect().top - top(), id = a.dataset.row || a.dataset.line || (a.parentElement.dataset.k ? "k:" + a.parentElement.dataset.k : "s:" + a.parentElement.dataset.sec), p0 = document.querySelector(pen).getBoundingClientRect();
          document.querySelector(tab === "list" && step === "on" ? '.lt-menu [data-act="list-editmode"]' : pen).click(); await new Promise(r => setTimeout(r, 420));   // M3: out, the switch, in (the Camera List: Edit from the ⋯ menu, back with ✓ in its place)
          const b2 = id.startsWith("k:") ? document.querySelector(`#tree details[data-k="${CSS.escape(id.slice(2))}"] > summary`) : id.startsWith("s:") ? document.querySelector(`#listSecs .section[data-sec="${CSS.escape(id.slice(2))}"] > h3`) : document.querySelector(`[data-row="${CSS.escape(id)}"], [data-line="${CSS.escape(id)}"]`);
          const p1 = document.querySelector(pen).getBoundingClientRect();
          if (!b2) { out.push(`${tab} edit ${step}: the row in the middle is gone`); continue; }
          const off2 = b2.getBoundingClientRect().top - top();
          const x1 = nx(b2); if (x0 !== null && x1 !== null && Math.abs(x1 - x0) > 0.5) out.push(`${tab} edit ${step}: the name moved sideways (${x0.toFixed(1)} -> ${x1.toFixed(1)}): it starts at one x in both modes`);
          if (Math.abs(off2 - off) > 1) out.push(`${tab} edit ${step}: the row in the middle moved (${off.toFixed(1)} -> ${off2.toFixed(1)}px under the bar)`);
          if (Math.abs(p1.top - p0.top) > 0.5 || Math.abs(p1.left - p0.left) > 0.5) out.push(`${tab} edit ${step}: the pencil moved (${Math.round(p0.left)},${Math.round(p0.top)} -> ${Math.round(p1.left)},${Math.round(p1.top)})`);
        }
      }
      if (looks.add && looks.list) for (const key of ["h", "bg", "sh", "slots"]) if (looks.add[key] !== looks.list[key])   // one bar, one height, at every width (25.12: the Camera List has two buttons, as Add Gear three)
        out.push(`the bar isn't the same in both screens: ${key} ${looks.add[key]} (Add Gear) / ${looks.list[key]} (Camera List)`);
      return out; });
    for (const x of r) bad.push(`sticky @${w}px x${k}: ${x}`);
    for (const e of errs) bad.push(`sticky @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // a tap keeps the page where it was (Ofir 24.12, his phone, 400px with large text): with a real finger (touch events, not a call), deep
  // in the list with a subcategory's title floating under the bar, the pencil there and back keeps the row in the middle of the screen
  // where it was, and the pencil and the floating title too; a tap on the search field, at the top of the page and deep in it, then the
  // keyboard taking half the screen, scrolls nothing. And Open all / Close all (Ofir 24.12): anything open, and it closes everything;
  // only when everything is closed does it open it all, in both screens
  // the Camera List's ⋯ menu (Ofir 25.12, via ACC Boss), with a real finger: it opens under ⋯ inside the screen, each row 44px or more,
  // and nothing on the page moves; a tap elsewhere closes it (and does nothing else), so do Back and Escape; a choice closes it and acts;
  // Clear list's first tap arms it and keeps the menu open
  if (!ONLY || ONLY.includes("ltmenu")) for (const [w, k] of [[400, 1], [400, 1.5], [320, 1.5]]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = [], out = [], tag = `ltmenu @${w}px x${k}`; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    const tapOn = async sel => { const r = await pg.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel); if (!r) return false; await pg.touchscreen.tap(r.x, r.y); await pg.waitForTimeout(150); return true; };
    await pg.evaluate(() => { app.settings.welcomed = true; closeModal(); app.productions.length = 0; const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true; app.productions.push(P);
      H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 9 === 0).forEach(it => setQty(P, it.id, 1)); closeModal(); app.pid = P.id; app.view = "production"; app.tab = "list"; app.editList = false; render(); window.scrollTo(0, 600); });
    await pg.waitForTimeout(150);
    const snap = () => pg.evaluate(() => { const q = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => v.toFixed(1)).join(","); };
      const m = document.querySelector(".tabpane .lt-menu"), mo = m && !m.hidden, mb = document.querySelector(".tabpane .lt-more");
      return { sy: scrollY, bar: q(".tabpane .list-tools.lt-one"), more: q(".tabpane .lt-more"), line: q("#listSecs li.line"), open: mo, exp: mb && mb.getAttribute("aria-expanded"), ed: !!app.editList, modal: !!document.getElementById("modal"), foc: document.activeElement === mb,
        rows: mo ? [...m.querySelectorAll(":scope > button")].map(x => Math.round(x.getBoundingClientRect().height)) : [], box: mo ? (r => [r.left, r.top, r.right, r.bottom])(m.getBoundingClientRect()) : null, mbb: mb ? mb.getBoundingClientRect().bottom : 0,
        floor: (n => n ? n.getBoundingClientRect().top : innerHeight)(document.querySelector(".navbar:not([hidden]), .dock:not([hidden])")), armed: !!document.querySelector(".lt-menu [data-act='reset-gear'].armed") }; });
    const s0 = await snap(); await tapOn(".tabpane .lt-more"); const s1 = await snap();
    if (!s1.open || s1.exp !== "true") out.push("a tap on ⋯ doesn't open its menu");
    else { if (s1.rows.length !== 4 || s1.rows.some(h => h < 44)) out.push(`the menu's rows: ${s1.rows.join("/")}px (4 rows, each 44px or more)`);
      const [l, t, r, bo] = s1.box; if (l < 8 || r > w - 8 || t < s1.mbb || bo > s1.floor - 4) out.push(`the menu isn't under ⋯ inside the screen (${l.toFixed(0)},${t.toFixed(0)} – ${r.toFixed(0)},${bo.toFixed(0)}; ⋯ ends at ${s1.mbb.toFixed(0)}, the bottom bar at ${s1.floor.toFixed(0)})`); }
    for (const key of ["sy", "bar", "more", "line"]) if (s0[key] !== s1[key]) out.push(`opening the menu moved ${key} (${s0[key]} -> ${s1[key]})`);
    await pg.touchscreen.tap(4, 500); await pg.waitForTimeout(150); const s2 = await snap();
    if (s2.open || s2.exp !== "false") out.push("a tap elsewhere doesn't close the menu"); if (s2.ed || s2.modal || s2.sy !== s0.sy) out.push("a tap elsewhere did more than close the menu");
    await tapOn(".tabpane .lt-more"); await pg.evaluate(() => stepBack()); await pg.waitForTimeout(100); const s3 = await snap();
    if (s3.open) out.push("Back doesn't close the menu"); if (s3.ed || s3.modal) out.push("Back did more than close the menu");
    if (await pg.evaluate(() => app.view !== "production" || app.tab !== "list")) out.push("Back left the Camera List instead of closing the menu");
    await tapOn(".tabpane .lt-more"); await pg.keyboard.press("Escape"); await pg.waitForTimeout(100); const s4 = await snap();
    if (s4.open || !s4.foc) out.push("Escape doesn't close the menu and give ⋯ the focus back");
    await tapOn(".tabpane .lt-more"); await tapOn(".tabpane .lt-menu:not([hidden]) [data-act='reset-gear']"); const s5 = await snap();
    if (!s5.open || !s5.armed) out.push("Clear list's first tap should arm it and keep the menu open");
    await pg.keyboard.press("Escape"); await pg.waitForTimeout(100);
    await tapOn(".tabpane .lt-more"); await tapOn(".tabpane .lt-menu:not([hidden]) [data-act='cpf-open']"); const s6 = await snap();
    if (s6.open || !s6.modal) out.push("Copy to/from doesn't close the menu and open its sheet"); await pg.evaluate(() => closeModal());
    await tapOn(".tabpane .lt-more"); await tapOn(".tabpane .lt-menu:not([hidden]) [data-act='list-editmode']"); await pg.waitForTimeout(400); const s7 = await snap();
    if (s7.open || !s7.ed) out.push("Edit doesn't close the menu and turn edit mode on");
    for (const x of out) bad.push(`${tag}: ${x}`); for (const e of errs) bad.push(`${tag}: page error ${e}`);
    await pg.close();
  }
  // the + and the touch in item rows (Ofir 25.12, B62, via ACC Boss: "הפלוס לא נראה טוב"), with a real finger: the + at 0 is the
  // counter's own + circle, its glyph's ink in the middle (within 0.5px) at 0 and once filled; a tap on it fills it and opens the counter
  // to its left while the + stays at its x and y and the row keeps its height. In every item row (Add Gear, Favorites, the Camera List)
  // each control's touch is 44 wide or more (the counter's − and + in Add Gear 37–38, its button and 8px, as before) and no lower than B62's zones (the star and
  // the globe 26, Add and the counter 36), and no two touch areas overlap; and the star's centre exactly over the +'s, the globe to its left (Ofir 28.12; in Catalogs the globe), in search results too
  // TXPIN (Ofir 28.12, his recording: the TX/RX drawer trailed its row while scrolling): the drawer is part of the scrolled page, so its
  // distance to its control stays the same, to 0.5px, at every step of a scroll, measured right after each step with no frame for a
  // script to catch up; it lies over the rows below and under the sticky toolbar once its row passes beneath it. Add Gear, the Camera List and Catalogs
  if (!ONLY || ONLY.includes("txpin")) for (const [w, k] of [[400, 1], [320, 1.5]]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = [], tag = `txpin @${w}px x${k}`; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    const out = await pg.evaluate(async () => { const wait = (ms = 250) => new Promise(q => setTimeout(q, ms)), out = [];
      app.settings.welcomed = true; closeModal(); app.productions.length = 0; const P = newProduction({ name: "T", houseId: "glikson" }); P.byCat = true; app.productions.push(P); app.pid = P.id;
      const id = [...ITEM.keys()].find(x => x.startsWith("glikson:") && ITEM.get(x).it.txrx && WL_MULTI.test(ITEM.get(x).it.name)); if (!id) return ["no wireless video with a TX/RX drawer in Glikson"];   // (a Hollyland Cosmo: the Bolt kits' make-up is fixed now, no drawer)
      setQty(P, id, 1); P.items[id].tx = 1; P.items[id].rx = 2;
      for (const [tab, where] of [["add", "Add Gear"], ["list", "Camera List"], ["browse", "Catalogs"]]) {
        if (tab === "browse") { app.browseP = { id: "browse", browse: true, name: "", houseId: "glikson", items: {} }; setQty(app.browseP, id, 1); app.browseP.items[id].tx = 1; app.browseP.items[id].rx = 2; app.view = "browse"; app.tab = "add"; }
        else { app.view = "production"; app.tab = tab; } app.cat = "all"; render(); await wait();
        const pill = () => [...document.querySelectorAll(`.tx-pill[data-id="${CSS.escape(id)}"]`)].find(e => e.getClientRects().length);
        for (let d = (document.querySelector(`.tx-pill[data-id="${CSS.escape(id)}"]`) || {}).parentElement; d; d = d.parentElement) if (d.tagName === "DETAILS") d.open = true;
        let pl = pill(); if (!pl) { out.push(`${where}: no TX/RX control on screen`); continue; }
        window.scrollTo(0, Math.max(0, pl.getBoundingClientRect().top + scrollY - 300)); await wait(100); pl = pill(); pl.click(); await wait(700);
        const dr = document.getElementById("txPop"); if (!dr) { out.push(`${where}: the drawer did not open`); continue; }
        const gap = () => { const a = pill().getBoundingClientRect(), q = dr.getBoundingClientRect(); return [q.top - a.bottom, q.right - a.right]; }, g0 = gap();
        { const q = dr.firstElementChild.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!hit || !hit.closest("#txPop")) out.push(`${where}: something lies over the open drawer (${hit && hit.className})`); }
        let worst = 0; for (let i = 0; i < 12; i++) { window.scrollBy(0, i < 6 ? 37 : -23); const g = gap(); worst = Math.max(worst, Math.abs(g[0] - g0[0]), Math.abs(g[1] - g0[1])); }
        if (worst > 0.5) out.push(`${where}: the drawer drifts ${worst.toFixed(1)}px from its control while scrolling`);
        // scrolled under the sticky toolbar: the toolbar covers it
        const bar = document.querySelector(".tabpane .list-tools.lt-one, .bar.pad"); if (bar) { const br = bar.getBoundingClientRect(), q0 = dr.firstElementChild.getBoundingClientRect(); window.scrollBy(0, q0.top + q0.height / 2 - (br.top + br.height / 2));
          const q = dr.firstElementChild.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (hit && hit.closest("#txPop")) out.push(`${where}: the drawer shows over the sticky toolbar`); }
        txClose(true); }
      return out; });
    for (const x of out.concat(errs)) bad.push(`${tag}: ${x}`); await pg.close(); }
  // PIN (Design 28.12, Boss: the TX/RX drawer's way for every floating piece): the "+" menu in Add Gear's edit mode (in the page layer,
  // above the category block that would clip it), the Camera List's ⋯ menu (in the sticky toolbar), a field's suggestions and the line's ✓
  // keep their distance to what they belong to, to 0.5px, at every step of a scroll, with no frame for a script; nothing lies over them
  if (!ONLY || ONLY.includes("pin")) for (const [w, k] of [[400, 1], [320, 1.5]]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = [], tag = `pin @${w}px x${k}`; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    const out = await pg.evaluate(async () => { const wait = (ms = 250) => new Promise(q => setTimeout(q, ms)), out = [];
      app.settings.welcomed = true; closeModal(); app.productions.length = 0; const P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true; app.productions.push(P); app.pid = P.id;
      const H = DATA.rental_houses.find(h => h.id === "utopia"); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 9 === 0).forEach(it => setQty(P, it.id, 1)); closeModal();
      const probe = (where, anchor, el, open) => { if (!el || !el.getClientRects().length) { out.push(`${where}: it did not show`); return; }
        const gap = () => { const a = anchor().getBoundingClientRect(), q = el.getBoundingClientRect(); return [q.top - a.top, q.left - a.left]; }, g0 = gap();
        { const q = el.getBoundingClientRect(), hit = document.elementFromPoint(q.left + Math.min(q.width / 2, 30), q.top + Math.min(q.height / 2, 14)); if (open && (!hit || !el.contains(hit) && hit !== el)) out.push(`${where}: something lies over it (${hit && hit.className})`); }
        let worst = 0; for (let i = 0; i < 12; i++) { window.scrollBy(0, i < 6 ? 31 : -19); const g = gap(); worst = Math.max(worst, Math.abs(g[0] - g0[0]), Math.abs(g[1] - g0[1])); }
        if (worst > 0.5) out.push(`${where}: it drifts ${worst.toFixed(1)}px from what it belongs to while scrolling`); };
      // the "+" menu, Add Gear's edit mode
      app.view = "production"; app.tab = "add"; app.cat = "all"; app.editCat = true; render(); await wait(); document.querySelectorAll("#tree details").forEach(d => d.open = true); await wait();
      { const pl = [...document.querySelectorAll('#tree [data-act="add-menu"]')].filter(e => e.getClientRects().length)[3]; if (!pl) out.push("Add Gear: no \"+\" in edit mode"); else {
        window.scrollTo(0, Math.max(0, pl.getBoundingClientRect().top + scrollY - 260)); await wait(100); pl.click(); await wait(300);
        const m = addMenuEl(); probe("the \"+\" menu", () => pl, m, true);
        if (m && m.parentElement !== document.querySelector("body > .app")) out.push("the \"+\" menu is not in the page layer (a category block clips it)");
        addMenuClose(); if (m && !pl.parentElement.contains(m)) out.push("the \"+\" menu did not go back to its row when it closed"); } }
      app.editCat = false;
      // the Camera List's ⋯ menu, in the sticky toolbar: scrolled down first, so the toolbar is stuck
      app.tab = "list"; render(); await wait(); window.scrollTo(0, 400); await wait(100);
      { const mb = [...document.querySelectorAll('.list-tools [data-act="add-menu"]')].find(e => e.getClientRects().length); if (!mb) out.push("Camera List: no ⋯"); else { mb.click(); await wait(300); probe("the Camera List's ⋯ menu", () => mb, addMenuEl(), true); addMenuClose(); } }
      // a field's suggestions and the line's ✓: the Camera List's "+ Add item" line, tapped as a finger
      histAdd("item", "Pin check: a remembered line");
      { const qr = document.querySelectorAll("#listSecs .qa")[1]; if (qr) { window.scrollTo(0, Math.max(0, qr.getBoundingClientRect().top + scrollY - 260)); await wait(100); qaOpen(qr); qaField(qr, "item"); await wait(350); }
        const fi = qr && qr.querySelector(".qa-f input"); if (!fi) out.push("Camera List: no add row"); else {
        kb.tap = fi; kb.at = Date.now(); fi.focus(); fi.value = "Pin"; fi.dispatchEvent(new Event("input", { bubbles: true })); await wait(300);
        probe("the suggestions", () => fi, document.querySelector(".sug"), true);
        const ok = document.querySelector(".ok-tick:not([hidden])"); if (ok) probe("the line's ✓", () => fi, ok, false); fi.value = ""; fi.blur(); await wait(200); } }
      return out; });
    for (const x of out.concat(errs)) bad.push(`${tag}: ${x}`); await pg.close(); }
  // FL (Ofir 28.12, "A in the whole app"; ACC Boss: the line passes 3:1 in both themes, over the faint test-pattern bars and on tinted
  // blocks; nothing jumps on focus): every writing field's line, measured in the pixels on screen (what is really behind it, the bars
  // included), against the background just under the field and just above its line, at 400px in the light and the dark theme, where it
  // sits and again near the bottom of the screen where the bars are strongest; then each field focused: its line the accent, 2px, and
  // nothing in its sheet or page moves by a pixel
  if (!ONLY || ONLY.includes("fl")) for (const th of ["light", "dark"]) for (const [name, setup] of [...Object.entries(SCREENS).filter(([n]) => FL_SCREENS.includes(n)), ...Object.entries(FL_EXTRA)]) {
    const pg = await b.newPage({ viewport: { width: 400, height: 820 }, hasTouch: true, colorScheme: th }), tag = `fl ${name} ${th}`, errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg);
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }" });
    try { const cdp = await pg.context().newCDPSession(pg); await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true }); } catch (e) {}   // a page in the background shows its focus as the front one does
    const n = await pg.evaluate(({ setup, th, FL_ALL, FL_SKIP }) => { setTheme(th); app.settings.welcomed = true; closeModal();
      const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "שמש של חורף - פרק הפיילוט", houseId: "utopia" }); P.byCat = true;
      app.productions.push(P); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 60 === 0).forEach(it => setQty(P, it.id, 1));
      closeModal(); eval(setup); if (!/showModal|impReview|impOpen|prodMenu|cpfOpen|cvPick|Dialog|authSheet|lfSheet|repOpen|movOpen/.test(setup)) closeModal();
      const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
      window.__fl = [...document.querySelectorAll(FL_ALL)].filter(e => vis(e) && (!e.checkVisibility || e.checkVisibility({ checkVisibilityCSS: true })) && !e.matches(FL_SKIP) && !e.matches(".ln-filled, .ln-filled *"));
      return window.__fl.length; }, { setup, th, FL_ALL, FL_SKIP });
    for (let i = 0; i < n; i++) for (const at of ["center", "low"]) {
      const q = await pg.evaluate(([i, at]) => { const e = window.__fl[i], inSheet = !!e.closest("#modal");
        if (at === "low" && inSheet) return null;   // a sheet is opaque: where it sits on the screen doesn't change what's behind its fields
        if (at === "center") e.scrollIntoView({ block: "center" }); else { const nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), floor = nav ? nav.getBoundingClientRect().top : innerHeight; window.scrollBy(0, e.getBoundingClientRect().bottom - (floor - 24)); }
        const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.bottom > innerHeight - 4 || r.top < 0) return null;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - 2); if (!hit || !(hit === e || e.contains(hit))) return null;   // under a sheet, or scrolled out of its box: not what he sees
        return { x: r.left, b: r.bottom, w: r.width, bt: parseFloat(c.borderBottomWidth) || 0, name: e.tagName.toLowerCase() + (e.id ? "#" + e.id : e.className ? "." + String(e.className).trim().split(/\s+/)[0] : "") }; }, [i, at]);
      if (!q) continue;
      const y0 = Math.max(0, Math.floor(q.b) - 8), png = await pg.screenshot({ clip: { x: Math.max(0, Math.floor(q.x) + 2), y: y0, width: Math.max(8, Math.floor(q.w) - 4), height: 14 } });
      const res = await pg.evaluate(async ([b64, q, y0]) => { const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
        const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, cv.width, cv.height).data;
        const row = y => { const cs = []; for (let x = 0; x < cv.width; x += Math.max(1, Math.floor(cv.width / 40))) { const k = (y * cv.width + x) * 4; cs.push([d[k], d[k + 1], d[k + 2]]); }
          const med = j => cs.map(c => c[j]).sort((a, b) => a - b)[cs.length >> 1]; return [med(0), med(1), med(2)]; };
        const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const yb = Math.floor(q.b) - y0;   // the row just under the field
        const lines = [yb - 3, yb - 2, yb - 1].filter(y => y >= 0 && y < cv.height).map(row), under = row(Math.min(cv.height - 1, yb + 3)), above = row(Math.max(0, yb - 6));
        const best = bg => Math.max(...lines.map(l => cr(l, bg)));
        return { under: best(under), above: best(above) }; }, [png.toString("base64"), q, y0]);
      const worst = Math.min(res.under, res.above);
      if (worst < 3) bad.push(`${tag}: the line under ${q.name} is ${worst.toFixed(2)}:1 against what is behind it (${at === "low" ? "near the bottom of the screen" : "where it sits"}), under 3:1`);
    }
    // focused: the accent 2px, and nothing moves (a field to write in; a choice opens its list, so it is not focused here)
    const moved = await pg.evaluate(async () => { const out = []; const acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
      for (const e of window.__fl.filter(e => e.matches("input, textarea") && e.isConnected)) {
        e.scrollIntoView({ block: "center" }); const box = e.closest(".modal-card") || e.closest("#view") || document.body;
        const before = [...box.querySelectorAll("*")].filter(x => x.getClientRects().length).map(x => [x, x.getBoundingClientRect()]); const y = scrollY;
        kb.tap = e; kb.at = Date.now(); e.focus({ preventScroll: true }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // as a finger on the field
        const sh = getComputedStyle(e).boxShadow, nm = e.id || e.className || e.tagName;
        if (!/0px -2px 0px/.test(sh)) out.push(`${nm} focused: its line not 2px (${sh})`);
        for (const [x, r] of before) { if (!x.isConnected) continue; const q = x.getBoundingClientRect(), dy = q.top - r.top + (scrollY - y);
          if (Math.abs(q.left - r.left) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(q.width - r.width) > 0.5 || Math.abs(q.height - r.height) > 0.5) { out.push(`${nm} focused: ${x.tagName.toLowerCase()}.${[...x.classList].join(".")} moved`); break; } }
        if (document.activeElement !== e) out.push(`${nm}: a tap on it did not put the cursor in it`); e.blur(); kb.tap = null; await new Promise(r => requestAnimationFrame(r)); }
      return out; });
    for (const x of moved) bad.push(`${tag}: ${x}`);
    for (const x of errs) bad.push(`${tag}: ${x}`);
    await pg.close(); }
  // ICO (Ofir 29.12, "תוריד מסגרות"; ACC Boss): the bare icons (the tool role: the tool rows, the line editor's ⋯, the top bar, edit
  // mode's pencil) pass 3:1 against what is behind them, in the pixels on screen, in the light and the dark theme; a keyboard's focus on
  // each shows its 2px ring
  if (!ONLY || ONLY.includes("ico")) for (const th of ["light", "dark"]) for (const name of ["home", "addgear", "camlist", "editdeep", "camedit", "cameditor", "cams", "impopen", "impsplit", "impset"]) {
    const pg = await b.newPage({ viewport: { width: 400, height: 820 }, hasTouch: true, colorScheme: th }), tag = `ico ${name} ${th}`, errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg);
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    try { const cdp = await pg.context().newCDPSession(pg); await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true }); } catch (e) {}
    const sel = ROLE.find(([r]) => r === "tool")[1];
    const qs = await pg.evaluate(({ setup, th, sel }) => { setTheme(th); app.settings.welcomed = true; closeModal();
      const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true;
      app.productions.push(P); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 60 === 0).forEach(it => setQty(P, it.id, 1));
      closeModal(); eval(setup); if (!/impOpen|impReview|showModal/.test(setup)) closeModal(); window.scrollTo(0, 0);
      window.__ico = [...new Set(sel.split(", ").flatMap(s1 => [...document.querySelectorAll(s1)].filter(e => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility({ checkVisibilityCSS: true })) && !e.disabled).slice(0, 4)))];   // (up to four of each kind on a screen: the rest are the same control)
      return window.__ico.length; }, { setup: SCREENS[name], th, sel });
    if (!qs) bad.push(`${tag}: no bare icon on screen`);
    for (let i = 0; i < qs; i++) {
      const q = await pg.evaluate(i => { const e = window.__ico[i]; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 70) return null;
        const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(h === e || e.contains(h))) return null;
        e.dataset.icoSeen = "1"; return { x: r.left, y: r.top, w: r.width, h: r.height, nm: e.getAttribute("aria-label") || e.className }; }, i);
      if (!q) continue;
      const png = await pg.screenshot({ clip: { x: Math.max(0, Math.floor(q.x)), y: Math.max(0, Math.floor(q.y)), width: Math.ceil(q.w), height: Math.ceil(q.h) } });
      const c = await pg.evaluate(async b64 => { const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
        const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, cv.width, cv.height).data;
        const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const px = (x, y) => { const k = (y * cv.width + x) * 4; return [d[k], d[k + 1], d[k + 2]]; }, edge = [];
        for (let x = 0; x < cv.width; x++) edge.push(px(x, 1), px(x, cv.height - 2));
        const med = j => edge.map(c => c[j]).sort((a, b) => a - b)[edge.length >> 1], bg = [med(0), med(1), med(2)]; let best = 1;
        for (let y = 4; y < cv.height - 4; y++) for (let x = 4; x < cv.width - 4; x++) best = Math.max(best, cr(px(x, y), bg));
        return best; }, png.toString("base64"));
      if (c < 3) bad.push(`${tag}: the icon "${q.nm}" is ${c.toFixed(2)}:1 against what is behind it, under 3:1`); else if (process.env.ICO_LOG) console.log(`${tag}: ${q.nm} ${c.toFixed(2)}:1`);
    }
    const foc = await pg.evaluate(() => window.__ico.filter(e => e.dataset.icoSeen).map(e => { e.focus(); const s = getComputedStyle(e), ok = document.activeElement === e && s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2; e.blur(); return ok ? "" : `the icon "${e.getAttribute("aria-label") || e.className}" shows no 2px ring on a keyboard's focus`; }).filter(Boolean));
    for (const x of foc.concat(errs)) bad.push(`${tag}: ${x}`);
    await pg.close(); }
  // KBERR (Code review's c72117d, 28.12: Save or Add tapped with the field empty, on a touch screen): "Fill this in first." shows in the
  // field's hint, or laid over the space under it; nothing in the form moves, the keyboard doesn't open, the words sit inside their box
  // and over nothing else. On every screen that can show it, at 400 x1, 360 x1.3 and 320 x1.5; each Save tapped as a finger
  if (!ONLY || ONLY.includes("kberr")) for (const [w, k] of [[400, 1], [360, 1.3], [320, 1.5]]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true, isMobile: true }), errs = [], tag = `kberr @${w}px x${k}`; pg.on("pageerror", e => errs.push(e.message + (process.env.STACK ? " " + (e.stack || "").split("\n").slice(1, 9).join(" | ") : "")));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    await pg.evaluate(() => { app.settings.welcomed = true; closeModal(); app.productions.length = 0; const P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true; app.productions.push(P); app.pid = P.id;
      const H = houseById("utopia"); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 9 === 0).forEach(it => setQty(P, it.id, 1)); closeModal();
      window.__kbH = H; window.__kbSub = (() => { const c = H.categories.find(c => c.subcategories.length > 1), s = c.subcategories[1]; return { c, s, key: `${c.id}/${s.id}` }; })();
      const g = H.categories.flatMap(c => c.subcategories.flatMap(s => s.items.map(it => ({ c, s, it })))).find(x => x.it.brand); window.__kbMfr = g ? [`${g.c.id}/${g.s.id}/${grpOf(g.it, g.s)}`, g.it.brand] : null; });
    const SCR = [
      ["New production", "#f-name", "app.view = 'form'; render();"],
      ["Add item", "#ci-name", "catEditDialog(__kbH, null, __kbSub.key);"],
      ["New category", "#nh-name", "newHeadDialog('cat', __kbH);"],
      ["New folder", "#fd-name", "folderDialog(__kbH, __kbSub.key);"],
      ["Rename a brand", "#mf-name", "if (__kbMfr) mfrDialog(__kbH, __kbMfr[0], __kbMfr[1]);"],
      ["Rename a heading", "#hd-name", "headDialog('cat', __kbH, __kbSub.key);"],
      ["Save list as", "#sl-name", "app.view = 'production'; app.tab = 'list'; render(); saveListDialog(cur());"],
    ];
    for (const [nm, sel, open] of SCR) {
      await pg.evaluate(open => { closeModal(); app.view = "home"; render(); window.scrollTo(0, 0); (0, eval)(open); }, open); await pg.waitForTimeout(500);   // the sheet settled, its parts drawn
      const st = await pg.evaluate(([sel]) => {
        const f = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length); if (!f) return { none: true };
        f.value = ""; if (!document.getElementById("modal")) { f.scrollIntoView({ block: "center" }); }
        const form = f.form || f.closest("form"), btn = form && ([...form.querySelectorAll('button[type="submit"], button:not([type])')].find(e => e.getClientRects().length) || (form.id && document.querySelector(`button[form="${form.id}"]`)));
        if (!btn) return { nobtn: true };
        const box = f.closest(".modal-card") || form, q = btn.getBoundingClientRect();
        window.__kbF = f; window.__kbBox = box; window.__kbBefore = [...box.querySelectorAll("*")].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [e, r.left, r.top, r.width, r.height]; }); window.__kbY = scrollY;
        return { x: q.left + q.width / 2, y: q.top + q.height / 2, cov: (() => { const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return h === btn || btn.contains(h) ? "" : (h ? h.className || h.tagName : "nothing"); })() }; }, [sel, open]);
      if (st.none) { bad.push(`${tag}: ${nm}: the field ${sel} is not on screen`); continue; }
      if (st.nobtn) { bad.push(`${tag}: ${nm}: no Save button found`); continue; }
      if (st.cov) { bad.push(`${tag}: ${nm}: the Save button is covered by ${st.cov}`); continue; }
      await pg.touchscreen.tap(st.x, st.y); await pg.waitForTimeout(400);
      const res = await pg.evaluate(() => { const f = __kbF, out = []; if (!f.isConnected) return ["the form closed (it saved with the field empty?)"];
        const m = [...document.querySelectorAll(".hint.kb-on")].find(h => h.getClientRects().length), ph = f.classList.contains("kb-on") && /fill this in/i.test(f.placeholder);
        if (!m && !ph) out.push("no \"Fill this in first.\" by the field");
        if (ph) { const cs = getComputedStyle(f, "::placeholder"), c = document.createElement("canvas").getContext("2d"), fs = getComputedStyle(f); c.font = `${fs.fontWeight} ${fs.fontSize} ${fs.fontFamily}`;
          if (c.measureText(f.placeholder).width > f.clientWidth - parseFloat(fs.paddingLeft) - parseFloat(fs.paddingRight) + 0.5) out.push("the placeholder message is cut in the field");
          if (cs.color === getComputedStyle(document.body).color) out.push("the placeholder message is not in the danger colour"); }
        if (document.activeElement === f) out.push("the field took the focus (the keyboard would open)");
        { const t = document.createElement("span"); t.style.color = "var(--danger)"; document.body.appendChild(t); const dg = getComputedStyle(t).color; t.remove();   // its line in the danger colour, 2px (look A, Ofir 28.12)
          const sh = getComputedStyle(f).boxShadow; if (!sh.includes(dg) || !/0px -2px 0px/.test(sh)) out.push(`the field's line is not the danger colour, 2px (${sh})`); }
        if (Math.abs(scrollY - __kbY) > 0.5 && f.getBoundingClientRect().bottom < innerHeight && f.getBoundingClientRect().top > 0 && Math.abs(scrollY - __kbY) > 0) {}
        for (const [e, l, t, w, h] of __kbBefore) { if (!e.isConnected || e === m) continue; const r = e.getBoundingClientRect(), dy = r.top - t - (__kbY - scrollY); if (Math.abs(r.left - l) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(r.width - w) > 0.5 || Math.abs(r.height - h) > 0.5) { out.push(`${e.tagName.toLowerCase()}.${[...e.classList].join(".")} moved (${(r.left - l).toFixed(1)}, ${dy.toFixed(1)}, ${(r.width - w).toFixed(1)}×${(r.height - h).toFixed(1)})`); break; } }
        if (m && m.getClientRects().length) { const q = m.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(m); const t = rg.getBoundingClientRect();
          if (t.left < q.left - 0.5 || t.right > q.right + 0.5 || t.width > innerWidth - 8) out.push(`the message runs out of its box (${t.width.toFixed(0)} in ${q.width.toFixed(0)})`);
          if (t.right > innerWidth - 4 || t.left < 4) out.push("the message runs off the screen");
          for (const e of __kbBox.querySelectorAll("input, textarea, select, button, label, .hint, h3, p")) { if (e === m || m.contains(e) || e.contains(m) || !e.getClientRects().length || getComputedStyle(e).visibility === "hidden") continue; const r = e.getBoundingClientRect();
            const ox = Math.min(r.right, t.right) - Math.max(r.left, t.left), oy = Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top); if (ox > 0.5 && oy > 0.5) { out.push(`the message lies over ${e.tagName.toLowerCase()}.${[...e.classList].join(".")} by ${ox.toFixed(0)}×${oy.toFixed(0)}px`); break; } } }
        f.value = "x"; f.dispatchEvent(new Event("input", { bubbles: true })); if ((m && m.classList.contains("kb-on")) || f.classList.contains("kb-on") || f.getAttribute("aria-invalid") === "true") out.push("the message stays after typing");
        return out; });
      for (const x of res) bad.push(`${tag}: ${nm}: ${x}`);
    }
    for (const x of errs) bad.push(`${tag}: ${x}`); await pg.close(); }
  // QA (Ofir 28.12): the Camera List's add row. Open, a word's field, back and closed: the row keeps its height, nothing outside it moves
  // (every heading below to 0.5px), each word and the field's word keep their ink inside their box, an empty category offers Item only
  if (!ONLY || ONLY.includes("qa")) for (const [w, k] of [[400, 1], [360, 1.3], [320, 1.5]]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = [], tag = `qa @${w}px x${k}`; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    const out = await pg.evaluate(async () => { const wait = (ms = 120) => new Promise(q => setTimeout(q, ms)), out = [];
      app.settings.welcomed = true; closeModal(); app.productions.length = 0; const P = newProduction({ name: "T", houseId: "different" }); P.byCat = true; app.productions.push(P); app.pid = P.id;
      const ids = [...ITEM.keys()].filter(x => x.startsWith("different:")); [ids[0], ids[5]].forEach(i => setQty(P, i, 1)); closeModal(); app.view = "production"; app.tab = "list"; render(); await wait(300);
      const row = document.querySelector("#listSecs .qa"); row.scrollIntoView({ block: "center" }); await wait();
      const heads = () => [...document.querySelectorAll("#listSecs h3")].map(h => h.getBoundingClientRect().top.toFixed(1)).join(","), h0 = heads(), r0 = row.getBoundingClientRect().height;
      const cut = (e, what) => { if (e.scrollWidth > e.clientWidth + 1) out.push(`${what} is cut (${e.scrollWidth} in ${e.clientWidth})`); };
      const step = what => { if (heads() !== h0) out.push(`${what}: the headings below moved`); if (Math.abs(row.getBoundingClientRect().height - r0) > 0.5) out.push(`${what}: the row's height changed`); };
      qaOpen(row); await wait(); step("open"); for (const b of row.querySelectorAll(".qa-w button")) cut(b, `"${b.textContent}"`);
      for (const t of ["item", "sub", "note"]) { qaField(row, t); await wait(); step(t);
        const i = row.querySelector(".qa-f input"), c = document.createElement("canvas").getContext("2d"), cs = getComputedStyle(i); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        if (c.measureText(i.placeholder).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) > i.clientWidth + 0.5) out.push(`${t}: the field's word "${i.placeholder}" is cut`);
        if (t !== "item" && !row.querySelector(".qa-f .qt").textContent.trim()) out.push(`${t}: no item on its chip`);
        qaBack(row, true); await wait(); step(t + " back"); }
      qaClose(); await wait(); step("closed");
      const empty = [...document.querySelectorAll("#listSecs .section")].find(s => s.querySelector(".section-empty") && s.querySelector(".qa"));
      if (empty) { const r = empty.querySelector(".qa"); qaOpen(r); const off = [...r.querySelectorAll(".qa-w button")].filter(b => b.getAttribute("aria-disabled") === "true").map(b => b.dataset.t).join(",");
        if (off !== "sub,note") out.push(`an empty category offers more than Item (off: ${off})`); if (document.querySelectorAll(".qa.open").length !== 1) out.push("more than one row open"); qaClose(); }
      return out; });
    for (const x of out.concat(errs)) bad.push(`${tag}: ${x}`); await pg.close(); }
  if (!ONLY || ONLY.includes("plus")) for (const [w, k] of [[400, 1], [400, 1.3], [320, 1.5]]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = [], out = [], tag = `plus @${w}px x${k}`; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    await pg.evaluate(() => {
      window.__ink = el => { const tn = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!tn) return null;   // a glyph's ink, from its text box and the font's own metrics
        const rg = document.createRange(); rg.selectNodeContents(tn); const q = rg.getBoundingClientRect(), cs = getComputedStyle(el), cx = (window.__cx = window.__cx || document.createElement("canvas").getContext("2d"));
        cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = cx.measureText(tn.textContent.trim()), base = q.top + m.fontBoundingBoxAscent + (q.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
        return { x: (q.left - m.actualBoundingBoxLeft + q.left + m.actualBoundingBoxRight) / 2, y: (base - m.actualBoundingBoxAscent + base + m.actualBoundingBoxDescent) / 2 }; };
      window.__mid = el => { const q = el.getBoundingClientRect(), i = __ink(el); return i ? [i.x - (q.left + q.width / 2), i.y - (q.top + q.height / 2)] : null; };
      window.__reach = el => { const q = el.getBoundingClientRect(), a = getComputedStyle(el, "::after"); if (a.content === "none" || a.position !== "absolute") return q; const n = v => parseFloat(v) || 0;
        return { left: q.left + n(a.left), right: q.right - n(a.right), top: q.top + n(a.top), bottom: q.bottom - n(a.bottom), get width() { return this.right - this.left; }, get height() { return this.bottom - this.top; } }; };
      window.__rows = (rowSel, ag) => { const out = [];
        for (const li of document.querySelectorAll(rowSel)) { if (!li.getClientRects().length) continue; const nm = (li.querySelector(".nm") || li).textContent.trim().slice(0, 30), ctl = [];
          for (const [sel, mw, mh, k] of [[".tools > .star", 44, 26, "star"], [".tools > .ext", 44, 26, "globe"], [".ctl > .add:not(.nd-on)", 44, 36, "+ at 0"], [".stepper > button:first-child", ag ? 37 : 44, 36, "−"], [".stepper > button:last-child", ag ? 37 : 44, 36, "+"]])
            for (const e of li.querySelectorAll(sel)) { if (!e.getClientRects().length || getComputedStyle(e).visibility === "hidden" || e.closest("li") !== li.closest("li")) continue; const r = __reach(e);
              if (r.width < mw - 0.5 || r.height < mh - 0.5) out.push(`"${nm}": the ${k}'s touch ${r.width.toFixed(0)}×${r.height.toFixed(0)} (${mw}×${mh} at least)`); ctl.push([k, r]); }
          for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) { const [ka, a] = ctl[i], [kb, c] = ctl[j]; const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
            if (ox > 0.5 && oy > 0.5) out.push(`"${nm}": the ${ka}'s touch overlaps the ${kb}'s by ${ox.toFixed(1)}×${oy.toFixed(1)}px`); }
          { const st = li.querySelector(".tools > .star"), onStar = st && st.getClientRects().length && getComputedStyle(st).visibility !== "hidden", g = onStar ? st : li.querySelector(".tools > :is(.ext, .ext-gap)"), p = [...li.querySelectorAll(".ctl > .add:not(.nd-on), .ctl .stepper > button:last-child, .l-right .stepper > button:last-child")].find(e => e.closest("li") === li.closest("li"));
            if (g && p && getComputedStyle(g.parentElement).visibility !== "hidden") { const a = g.getBoundingClientRect(), c = p.getBoundingClientRect(), d = a.left + a.width / 2 - (c.left + c.width / 2); if (Math.abs(d) > 0.5) out.push(`"${nm}": the ${onStar ? "star" : "globe"} ${d.toFixed(1)}px off the +'s centre`); if (onStar && a.right > c.right + 0.5) out.push(`"${nm}": the star passes the +'s right edge`); } }   // the star over the + (Ofir 28.12; the globe in Catalogs)
          for (const e of li.querySelectorAll(".ctl > .add:not(.nd-on), .stepper > button:last-child")) { if (e.closest("li") !== li.closest("li")) continue; const m = __mid(e); if (m && (Math.abs(m[0]) > 0.5 || Math.abs(m[1]) > 0.5)) out.push(`"${nm}": the ${e.matches(".add") ? "+ at 0" : "counter's +"}'s glyph off its middle by ${m[0].toFixed(2)}, ${m[1].toFixed(2)}px`); } }
        return out; };
      app.settings.welcomed = true; closeModal(); app.productions.length = 0; const P = newProduction({ name: "T", houseId: "utopia" }); P.byCat = true; app.productions.push(P);
      const H = DATA.rental_houses.find(h => h.id === "utopia"); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 7 === 0).forEach(it => setQty(P, it.id, 1)); closeModal();
      app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; app.q = ""; app.editCat = false; render(); const all = document.querySelector('[data-act="tree-all"]'); if (all) all.click(); });
    await pg.waitForTimeout(200);
    for (const x of await pg.evaluate(() => __rows("#tree li.item", true))) out.push(`Add Gear: ${x}`);
    // three taps on a + at 0: it fills where it is
    for (let n = 0; n < 3; n++) {
      const a = await pg.evaluate(n => { const e = [...document.querySelectorAll("#tree li.item .ctl > .add:not(.nd-on)")].filter(x => x.getClientRects().length)[n * 25]; if (!e) return null; e.scrollIntoView({ block: "center" }); const li = e.closest("li"), q = e.getBoundingClientRect(), r = li.getBoundingClientRect();
        const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return { id: li.dataset.row, hit: hit === e || e.contains(hit) ? "" : (hit ? hit.tagName.toLowerCase() + "." + [...hit.classList].join(".") : "nothing"), x: q.left + q.width / 2, y: q.top + q.height / 2, b: [q.left, q.top, q.width, q.height], h: r.height, t: r.top }; }, n);
      if (!a) { out.push("no + at 0 to tap"); break; }
      if (a.hit) { out.push(`tap ${n + 1}: the + at 0 is covered by ${a.hit} at ${a.x.toFixed(0)},${a.y.toFixed(0)}`); continue; }
      await pg.touchscreen.tap(a.x, a.y); await pg.waitForTimeout(200); await pg.evaluate(() => closeModal());
      const z = await pg.evaluate(id => { const li = [...document.querySelectorAll("#tree li.item")].find(x => x.dataset.row === id); if (!li) return null; const e = li.querySelector(".stepper > button:last-child"); if (!e) return { none: true };
        const q = e.getBoundingClientRect(), r = li.getBoundingClientRect(); return { b: [q.left, q.top, q.width, q.height], h: r.height, t: r.top, m: __mid(e) }; }, a.id);
      if (!z) { out.push(`tap ${n + 1}: the row is gone after the tap`); continue; }
      if (z.none) { out.push(`tap ${n + 1}: a tap on the + at 0 didn't open the counter`); continue; }
      if (z.b.some((v, i) => Math.abs(v - a.b[i]) > 0.5)) out.push(`tap ${n + 1}: the + moved (${a.b.map(v => v.toFixed(1)).join(",")} -> ${z.b.map(v => v.toFixed(1)).join(",")})`);
      if (Math.abs(z.h - a.h) > 0.5 || Math.abs(z.t - a.t) > 0.5) out.push(`tap ${n + 1}: the row moved or changed height (${a.t.toFixed(1)}/${a.h.toFixed(1)} -> ${z.t.toFixed(1)}/${z.h.toFixed(1)})`);
      if (z.m && (Math.abs(z.m[0]) > 0.5 || Math.abs(z.m[1]) > 0.5)) out.push(`tap ${n + 1}: the filled +'s glyph off its middle by ${z.m[0].toFixed(2)}, ${z.m[1].toFixed(2)}px`); }
    // search results
    await pg.evaluate(() => { app.q = "Teradek"; render(); }); await pg.waitForTimeout(150);
    if (!(await pg.evaluate(() => document.querySelectorAll("#tree li.item").length))) out.push("search: no rows for Teradek");
    for (const x of await pg.evaluate(() => __rows("#tree li.item", true))) out.push(`search: ${x}`);
    await pg.evaluate(() => { app.q = ""; render(); });
    // Favorites and the Camera List
    await pg.evaluate(() => { const P = cur(), H = DATA.rental_houses.find(h => h.id === "utopia"); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 11 === 0).slice(0, 30).forEach(it => toggleFav(it.id, { name: it.name, section: it.section })); closeModal();
      app.tab = "fav"; app.favTab = "items"; render(); [...new Set(favoritesFor(P).starred.map(e => e.c.id))].forEach(k => app.open.delete("favx/" + k)); render(); });
    await pg.waitForTimeout(150);
    const nf = await pg.evaluate(() => document.querySelectorAll(".fav-list li.item").length); if (!nf) out.push("Favorites: no item rows to check");
    for (const x of await pg.evaluate(() => __rows(".fav-list li.item", true))) out.push(`Favorites: ${x}`);
    await pg.evaluate(() => { app.tab = "list"; app.editList = false; render(); allSections(cur()).forEach(s => app.open.delete("secx/" + s.id)); render(); }); await pg.waitForTimeout(150);
    for (const x of await pg.evaluate(() => __rows("#listSecs li.line > .l-g2", false))) out.push(`Camera List: ${x}`);
    for (const x of out.slice(0, 12)) bad.push(`${tag}: ${x}`); if (out.length > 12) bad.push(`${tag}: … and ${out.length - 12} more`); for (const e of errs) bad.push(`${tag}: page error ${e}`);
    await pg.close();
  }
  if (!ONLY || ONLY.includes("tap")) for (const [w, k] of [[400, 1.5], [400, 1], [320, 1.5]]) {
    const H0 = 820, pg = await b.newPage({ viewport: { width: w, height: H0 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
    const out = [], tag = `tap @${w}px x${k}`;
    const tapOn = async sel => { const r = await pg.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel); if (!r) return false; await pg.touchscreen.tap(r.x, r.y); return true; };
    // where things are: the row in the middle of the list (not a floating title), the pencil, the floating title, the page's scroll
    const where = (rowSel, pen) => pg.evaluate(({ rowSel, pen }) => { const bar = document.querySelector(".tabpane > .bar.pad, .tabpane .list-tools.lt-one").getBoundingClientRect().bottom, nav = document.querySelector(".navbar:not([hidden]), .dock:not([hidden])"), mid = (bar + (nav ? nav.getBoundingClientRect().top : innerHeight)) / 2;
      const dist = e => { const g = e.getBoundingClientRect(); return g.top <= mid && g.bottom > mid ? 0 : Math.min(Math.abs(g.top - mid), Math.abs(g.bottom - mid)); };
      const rows = [...document.querySelectorAll(rowSel)].filter(e => getComputedStyle(e).position !== "sticky" && e.getBoundingClientRect().height && !(e.matches("summary") ? e.parentElement.parentElement : e).closest("details:not([open])")), a = rows.reduce((m, e) => !m || dist(e) < dist(m) ? e : m, null);
      const st = [...document.querySelectorAll("#tree details.sub[open] > summary")].find(e => Math.abs(e.getBoundingClientRect().top - bar) < 2);
      return { id: a ? (a.dataset.row || a.dataset.line || (a.parentElement.dataset.k ? "k:" + a.parentElement.dataset.k : "s:" + a.parentElement.dataset.sec)) : null, y: a ? a.getBoundingClientRect().top : null, pen: document.querySelector(pen).getBoundingClientRect().top, stuck: st ? st.parentElement.dataset.k : "", sy: scrollY }; }, { rowSel, pen });
    const yOf = id => pg.evaluate(id => { const e = id.startsWith("k:") ? document.querySelector(`#tree details[data-k="${CSS.escape(id.slice(2))}"] > summary`) : id.startsWith("s:") ? document.querySelector(`#listSecs .section[data-sec="${CSS.escape(id.slice(2))}"] > h3`) : document.querySelector(`[data-row="${CSS.escape(id)}"], [data-line="${CSS.escape(id)}"]`); return e ? e.getBoundingClientRect().top : null; }, id);
    await pg.evaluate(() => { app.settings.welcomed = true; closeModal(); app.productions.length = 0;
      const H = DATA.rental_houses.find(h => h.id === "fitussi"), P = newProduction({ name: "T", houseId: "fitussi" }); P.byCat = true; app.productions.push(P);
      H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 5 === 0).forEach(it => setQty(P, it.id, 1)); closeModal();
      app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; app.q = ""; app.editCat = false; app.editList = false; render();
      for (let i = 0; i < 3; i++) { document.querySelectorAll("#tree details[data-k]").forEach(d => app.open.add(d.dataset.k)); render(); } });
    for (const [tab, pen, rowSel] of [["add", '[data-act="cat-editmode"]', "#tree li.item[data-row], #tree details[data-k] > summary"], ["list", ".tabpane .list-tools .lt-slot", "#listSecs li.line[data-line], #listSecs .section[data-sec] > h3"]]) {
      await pg.evaluate(tab => { app.tab = tab; app.editCat = false; app.editList = false; render(); closeModal();
        // deep in it: Add Gear with Support's Tripods & Heads floating under the bar, the Camera List at its Support section
        const bar = document.querySelector(".tabpane > .bar.pad, .tabpane .list-tools.lt-one").getBoundingClientRect().height;
        const t = tab === "add" ? [...document.querySelectorAll("#tree details.sub > summary")].find(x => /Tripods/i.test(x.textContent)) : [...document.querySelectorAll("#listSecs .section > h3")].find(x => /Support/i.test(x.textContent));
        window.scrollTo(0, scrollY + t.getBoundingClientRect().top - bar + (tab === "add" ? 120 : -40)); }, tab);
      await pg.waitForTimeout(120);
      for (const step of ["on", "off"]) {
        const a = await where(rowSel, pen); if (!a.id) { out.push(`${tab}: no row in the middle of the list`); break; }
        if (tab === "add" && step === "on" && !a.stuck) out.push("add: no subcategory title floating under the bar (the place to test)");
        if (tab === "list" && step === "on") { await tapOn(pen); await pg.waitForTimeout(120); await tapOn('.lt-menu:not([hidden]) [data-act="list-editmode"]'); } else await tapOn(pen); await pg.waitForTimeout(450);   // the Camera List: ⋯ then Edit; ✓ to leave
        const b2 = await where(rowSel, pen), y = await yOf(a.id);
        if (y === null) out.push(`${tab} edit ${step}: the row in the middle is gone`); else if (Math.abs(y - a.y) > 1) out.push(`${tab} edit ${step}, a finger's tap: the row in the middle of the screen moved ${(y - a.y).toFixed(1)}px`);
        if (Math.abs(b2.pen - a.pen) > 0.5) out.push(`${tab} edit ${step}, a finger's tap: the pencil moved`);
        if (a.stuck !== b2.stuck) out.push(`${tab} edit ${step}, a finger's tap: the floating title changed ("${a.stuck}" -> "${b2.stuck}")`); }
      // the search field: a finger's tap, then the keyboard (the screen half as high), at the top of the page and deep in the list
      for (const at of ["top", "deep"]) {
        if (at === "top") await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(80);
        const a = await where(rowSel, pen); await tapOn(".tabpane .sbar > .search input"); await pg.waitForTimeout(80);
        await pg.setViewportSize({ width: w, height: Math.round(H0 * 0.55) }); await pg.waitForTimeout(700);
        const b2 = await pg.evaluate(() => ({ sy: scrollY, open: document.querySelector(".tabpane .sbar").classList.contains("open"), f: document.activeElement && document.activeElement.matches(".sbar input") }));
        if (!b2.f || !b2.open) out.push(`${tab} search ${at}: a finger's tap didn't focus and stretch the field`);
        if (Math.abs(b2.sy - a.sy) > 0.5) out.push(`${tab} search ${at}: the tap and the keyboard scrolled the page ${(b2.sy - a.sy).toFixed(0)}px`);
        await pg.setViewportSize({ width: w, height: H0 }); await tapOn(".tabpane .sbar > .sb-cancel"); await pg.waitForTimeout(250);
        if (at === "top") await pg.evaluate(tab => { const bar = document.querySelector(".tabpane > .bar.pad, .tabpane .list-tools.lt-one").getBoundingClientRect().height; const t = tab === "add" ? [...document.querySelectorAll("#tree details.sub > summary")].find(x => /Tripods/i.test(x.textContent)) : [...document.querySelectorAll("#listSecs .section > h3")].find(x => /Support/i.test(x.textContent)); window.scrollTo(0, scrollY + t.getBoundingClientRect().top - bar + 40); }, tab); }
      // Open all / Close all: something open, so it closes; then all closed, so it opens all
      const all = tab === "add" ? '[data-act="tree-all"]' : '[data-act="sec-all"]', st = () => pg.evaluate(({ tab, all }) => { const b = document.querySelector(all);
        const seen = d => { for (let p = d.parentElement.closest("details"); p; p = p.parentElement.closest("details")) if (!p.open) return false; return true; };   // (a closed heading keeps its folders laid out, unseen)
        const open = tab === "add" ? [...document.querySelectorAll("#tree details[data-k]")].filter(seen).map(d => d.open) : [...document.querySelectorAll("#listSecs .section:has(li.line)")].map(s => !s.classList.contains("closed"));
        return { lbl: b.getAttribute("aria-label"), any: open.some(Boolean), every: open.length > 0 && open.every(Boolean) }; }, { tab, all });
      await pg.evaluate(tab => { window.scrollTo(0, 0); if (tab === "add") app.open = new Set(["support"]); else app.open.add("secx/" + document.querySelector("#listSecs .section:has(li.line)").dataset.sec); render(); }, tab); await pg.waitForTimeout(80);
      let s1 = await st(); if (!s1.any || s1.every) out.push(`${tab} all: the case to test isn't set up`); else if (!/^Close all/.test(s1.lbl)) out.push(`${tab} all: something is open, yet the button says "${s1.lbl}"`);
      await tapOn(all); await pg.waitForTimeout(150); s1 = await st();
      if (s1.any) out.push(`${tab} all: a tap with something open didn't close everything`); if (!/^Open all/.test(s1.lbl)) out.push(`${tab} all: everything closed, yet the button says "${s1.lbl}"`);
      await tapOn(all); await pg.waitForTimeout(150); s1 = await st();
      if (!s1.every) out.push(`${tab} all: a tap with everything closed didn't open it all`); if (!/^Close all/.test(s1.lbl)) out.push(`${tab} all: everything open, yet the button says "${s1.lbl}"`);
    }
    for (const x of new Set(out)) bad.push(`${tag}: ${x}`);
    for (const e of errs) bad.push(`${tag}: page error ${e}`);
    await pg.close();
  }
  // the start page with a finger (Ofir 23.12, option B): a long press selects that production and moves no card; a tap selects
  // another; held and moved on, the selected lift as a stack under the finger, the trash arms under it, and let go there they're gone
  if (!ONLY || ONLY.includes("drag")) for (const w of [400, 320]) for (const k of [1, 1.5]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.evaluate(() => { app.settings.welcomed = true; closeModal(); app.productions.length = 0;
      for (const [n, h] of [["שמש של חורף - פרסומת", "utopia"], ["Night exteriors", "ag"], ["סדרה - דרמה", "different"], ["קליפ", "fitussi"]]) app.productions.push(newProduction({ name: n, houseId: h }));
      app.productions.forEach((x, i) => { x.updatedAt = Date.now() - i * 1000; }); app.view = "home"; app.sel = null; render(); });
    await pg.waitForTimeout(300); await pg.evaluate(() => { closeModal(); window.scrollTo(0, 0); });
    const cdp = await pg.context().newCDPSession(pg), T = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
    const at = i => pg.evaluate(i => { const h = document.querySelectorAll(".prod-list.home-list .pc-head")[i]; h.scrollIntoView({ block: "center" }); const r = h.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 24 }; }, i);
    await pg.addStyleTag({ content: ".prod-card { transform: none !important; transition: none !important; animation: none !important; }" });   // the layout, not a press's little scale
    const tops = () => pg.evaluate(() => scrollY + "|" + [...document.querySelectorAll(".prod-list.home-list .prod-card")].map(c => { const r = c.getBoundingClientRect(); return Math.round(r.top + scrollY) + "," + Math.round(r.height); }).join(" "));
    const c1 = await at(1), t0 = await tops();
    await T("touchStart", c1.x, c1.y); await pg.waitForTimeout(650); await T("touchEnd"); await pg.waitForTimeout(250);
    const s1 = await pg.evaluate(() => [app.sel ? app.sel.size : 0, !!document.querySelector(".sel-dock"), document.querySelectorAll(".prod-card.picked").length].join());
    if (s1 !== "1,true,1") bad.push(`home drag @${w}px x${k}: a long press doesn't select that production (${s1})`);
    const t1 = await tops(); if (t1.split("|")[1] !== t0.split("|")[1]) bad.push(`home drag @${w}px x${k}: the cards move when selecting starts (${t0} -> ${t1})`);
    const c0 = await at(0); await pg.touchscreen.tap(c0.x, c0.y); await pg.waitForTimeout(200);
    if ((await pg.evaluate(() => app.sel ? app.sel.size : 0)) !== 2) bad.push(`home drag @${w}px x${k}: a tap doesn't select another`);
    await T("touchStart", c0.x, c0.y); await pg.waitForTimeout(650);
    for (let i = 1; i <= 6; i++) { await T("touchMove", c0.x, c0.y + i * 15); await pg.waitForTimeout(20); }
    const tb = await pg.evaluate(() => { const t = document.getElementById("dragTrash"); if (!t) return null; const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    if (!tb) bad.push(`home drag @${w}px x${k}: no trash while dragging what's selected`); else {
      for (let i = 1; i <= 10; i++) { await T("touchMove", c0.x + (tb.x - c0.x) * i / 10, c0.y + 90 + (tb.y - c0.y - 90) * i / 10); await pg.waitForTimeout(20); }
      const st = await pg.evaluate(() => [document.querySelector(".hd-ghost .hd-badge")?.textContent, !!document.querySelector("#dragTrash.hot")].join());
      if (st !== "2,true") bad.push(`home drag @${w}px x${k}: over the trash: the stack's count and the armed trash (${st})`);
      await T("touchEnd"); await pg.waitForTimeout(400);
      const end = await pg.evaluate(() => [app.productions.length, app.sel === null, !document.querySelector(".hd-ghost")].join());
      if (end !== "2,true,true") bad.push(`home drag @${w}px x${k}: let go on the trash: ${end}`); }
    for (const e of errs) bad.push(`home drag @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  // Find a lens, the matching block in the middle (Ofir 23.12, via ACC Boss): the lenses at the ruler's focal length (1, 2, 3, many, the
  //   nearest one when none, and the marks at both ends) have the middle of their block within 0.5px of the middle of the list's view; a
  //   block taller than the view starts at its top; the room around the list doesn't change as the ruler moves
  if (!ONLY || ONLY.includes("lfmid")) for (const w of [400, 320]) for (const k of [1, 1.5]) for (const hid of ["utopia", "different"]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 }, hasTouch: true, reducedMotion: "reduce" }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    await pg.evaluate(hid => { app.settings.welcomed = true; closeModal(); app.lensFrom = { browse: true, houseId: hid }; app.view = "lensfind"; render(); }, hid); await pg.waitForTimeout(600);
    const r = await pg.evaluate(async hid => { const out = [], M = lfMarks1(), rs = [...document.querySelectorAll("#fRes .lf-row")], n = m => rs.filter(x => x.dataset.hit === String(m)).length;
      const by = {}; for (const m of M) { const c = n(m), key = c > 3 ? "many" : String(c); (by[key] = by[key] || []).push(m); }
      const pick = new Set([M[0], M[M.length - 1]]); for (const key of ["0", "1", "2", "3", "many"]) if (by[key]) { pick.add(by[key][0]); pick.add(by[key][by[key].length - 1]); }
      if (hid === "utopia" && !["1", "2", "3", "many"].every(key => by[key])) out.push(`not every kind of block to measure: ${Object.keys(by).join(",")}`);
      let room = null;
      for (const mm of pick) { lf.drive = "ruler"; lf.cur = mm; lfGoRuler(mm, false); lfGoList(mm, false); await new Promise(q => setTimeout(q, 40));
        const v = lfView(), hs = [...document.querySelectorAll("#fRes .lf-row")].filter(x => !x.hidden && x.dataset.hit === String(mm)), t = hs.length ? hs : [document.querySelector(`#fRes .lf-row[data-id="${lf.tgt}"]`)];
        const a = t[0].getBoundingClientRect(), z = t[t.length - 1].getBoundingClientRect(), tall = z.bottom - a.top > v.bot - v.top, off = tall ? a.top - v.top : (a.top + z.bottom) / 2 - (v.top + v.bot) / 2;
        if (Math.abs(off) > .5) out.push(`${mm}mm (${hs.length} at it${tall ? ", taller than the view" : ""}): the block is ${off.toFixed(1)}px off the middle`);
        const m = getComputedStyle(document.getElementById("fRes")).marginTop; if (room == null) room = m; else if (m !== room) out.push(`${mm}mm: the room before the list moved, ${room} -> ${m}`); }
      lf.drive = null; return out; }, hid);   // Utopia has blocks of 1, 2, 3 and many
    for (const x of r) bad.push(`lens middle @${w}px x${k} ${hid}: ${x}`);
    for (const e of errs) bad.push(`lens middle @${w}px x${k} ${hid}: page error ${e}`);
    await pg.close();
  }
  // Preview & export on a wide screen (Ofir 21.12): the paper's top and the panel's first line (Document) on one line, the panel's
  // labels inside their buttons, and the line between them moving both: dragged to its end the panel is 340 and the paper grows
  if (!ONLY || ONLY.includes("wide")) for (const w of [1024, 1280, 1600]) for (const k of [1, 1.3]) {
    const pg = await b.newPage({ viewport: { width: w, height: 820 } }), errs = []; pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg); await pg.evaluate(BIG(k));
    const r0 = await pg.evaluate(() => { app.settings.welcomed = true; closeModal(); const P = newProduction({ name: "שמש של חורף", houseId: "different" });
      app.productions.push(P); app.pid = P.id; app.view = "production"; render(); delete app.settings.pvW; openPreview(P); });
    const d = await pg.$("#preview .pv-dvh"), db = d && await d.boundingBox();
    const at = async () => pg.evaluate(() => { const o = document.getElementById("preview"), R = s => o.querySelector(s).getBoundingClientRect();
      const out = [], pp = R(".pv-paper"), h = R(".pv-h-doc"), pa = R(".pv-actions");
      if (Math.abs(pp.top - h.top) > 1) out.push(`paper's top ${pp.top.toFixed(1)}px, the panel's Document ${h.top.toFixed(1)}px`);
      if (document.documentElement.scrollWidth > innerWidth) out.push("scrolls sideways");
      o.querySelectorAll(".pv-go .pv-b").forEach(btn => { const a = btn.getBoundingClientRect(); btn.querySelectorAll("b, small").forEach(t => { const x = t.getBoundingClientRect();
        const rg = document.createRange(); rg.selectNodeContents(t); const ink = rg.getBoundingClientRect();
        if (ink.width && (ink.left < a.left + 2 || ink.right > a.right - 2)) out.push(`"${t.textContent}" out of its button`); }); });
      return { out, pw: Math.round(pa.width), paper: pp.width }; });
    const a1 = await at();
    if (!db) a1.out.push("no line between paper and panel");
    else { await pg.mouse.move(db.x + db.width / 2, db.y + db.height / 2); await pg.mouse.down(); await pg.mouse.move(w - 5, db.y + db.height / 2, { steps: 4 }); await pg.mouse.up(); }
    const a2 = await at();
    const floor = a1.pw > 380;   // large text: the panel already at its narrowest, so WhatsApp keeps its button
    if (db && !floor && !(a2.pw < a1.pw)) a2.out.push(`dragged right, the panel stayed ${a2.pw}px`);
    if (db && !floor && !(a2.paper > a1.paper)) a2.out.push("dragged right, the paper didn't grow");
    for (const x of new Set([...a1.out, ...a2.out])) bad.push(`preview wide @${w}px x${k}: ${x}`);
    for (const e of errs) bad.push(`preview wide @${w}px x${k}: page error ${e}`);
    await pg.close();
  }
  await b.close();
  for (const [at, m] of Object.entries(rows)) { const [a, c] = ROWS.map(x => m[x[0]]); if (!a || !c) continue;
    // the one-line rows (the lowest) must match; a long name may wrap on one page and not the other, as the two rows carry different counts
    if (Math.abs(Math.min(...a.h) - Math.min(...c.h)) > 1) bad.push(`rows ${at}: ${ROWS[0][0]} ${a.h.join("/")}px, ${ROWS[1][0]} ${c.h.join("/")}px`);
    if (Math.abs(a.gap - c.gap) > 1) bad.push(`tool row ${at}: ${a.gap}px under it on ${ROWS[0][0]}, ${c.gap}px on ${ROWS[1][0]}`); }
  // the looks of each role: every control of a STRICT role has its role's look (the one most of them have)
  const byRole = {}; for (const x of LOOKS) { const k = x.role + (x.on ? " (on)" : ""); ((byRole[k] = byRole[k] || {})[x.look] = byRole[k][x.look] || new Set()).add(x.cls); }
  const NAMES = ["border width", "border style", "border colour", "background", "shadow", "text colour", "weight"];
  for (const [k, v] of Object.entries(byRole)) { if (!STRICT.includes(k.split(" ")[0]) || Object.keys(v).length < 2) continue;
    // the role's look: the one most of its controls have, those that keep nothing first; every other look is held to it, but for what it keeps
    const ls = Object.entries(v).map(([l, cs]) => [l.split(" | "), cs]).sort((a, b) => (a[0].includes("kept") - b[0].includes("kept")) || b[1].size - a[1].size), ref = ls[0][0];
    for (const [l, cs] of ls.slice(1)) { const off = l.map((x, i) => (x !== "kept" && ref[i] !== "kept" && x !== ref[i] ? `${NAMES[i]} ${x} (the role's: ${ref[i]})` : "")).filter(Boolean);
      if (off.length) bad.push(`not its role's look: ${[...cs].join(", ")} (${k}): ${off.join("; ")}`); } }
  // the icon role is the home tiles' frame (Ofir 24.12, option 1): the same border, background and shadow as a tile; only the icon's colour differs
  { const ref = r => { const v = byRole[r]; if (!v) return null; const ls = Object.entries(v).filter(([l]) => !l.includes("kept")).sort((a, b) => b[1].size - a[1].size); return ls.length ? ls[0][0].split(" | ") : null; };
    const ic = ref("icon"), tl = ref("tile");
    if (ic && tl) { const off = [0, 1, 2, 3, 4].filter(i => ic[i] !== tl[i]).map(i => `${NAMES[i]} ${ic[i]} (a tile's: ${tl[i]})`); if (off.length) bad.push(`icon role not the tiles' frame: ${off.join("; ")}`); } }
  // option 3, "thin outline" (Ofir 29.12): a secondary button is a thin line, no fill, no shadow; a choice the same line over a light tint
  { const ref = r => { const v = byRole[r]; if (!v) return null; const ls = Object.entries(v).filter(([l]) => !l.includes("kept")).sort((a, b) => b[1].size - a[1].size); return ls.length ? ls[0][0].split(" | ") : null; };
    const clear = x => /rgba\(\d+, \d+, \d+, 0\)|transparent/.test(x);
    for (const r of ["secondary", "segment"]) { const l = ref(r); if (!l) continue;
      if (r === "secondary" && !clear(l[3])) bad.push(`${r} role has a fill (${l[3]}): option 3 is a thin outline, no fill`);
      if (l[4] !== "none") bad.push(`${r} role has a shadow (${l[4]}): option 3 has none`);
      if (l[0] !== "1px") bad.push(`${r} role's outline is ${l[0]}, not 1px`); }
    // 2B (Ofir 29.12, no black or white block): an unchosen choice is a light tint of the accent, never a solid block; the chosen one is filled
    // as a primary button is, its words in the same colour as a primary's (one colour for words on the turquoise fill)
    const off = ref("segment"), on = ref("segment (on)"), pri = ref("primary"), alpha = x => { const m = x.match(/\/ ?([\d.]+)\)|rgba\([^)]*, ([\d.]+)\)/); return m ? +(m[1] || m[2]) : 1; };
    if (off && !(alpha(off[3]) > 0 && alpha(off[3]) <= .2)) bad.push(`an unchosen choice isn't a light tint (${off[3]}): 2B, no black or white block`);
    if (off && on && on[4] !== "none") bad.push(`the chosen choice has a shadow (${on[4]})`);
    if (on && pri && (on[3] !== pri[3] || on[5] !== pri[5])) bad.push(`the chosen choice isn't filled as a primary button: ${on[3]} / words ${on[5]} (a primary's: ${pri[3]} / ${pri[5]})`); }
  if (process.env.LOOK_OUT) fs.writeFileSync(process.env.LOOK_OUT, JSON.stringify(Object.fromEntries(Object.entries(byRole).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([l, c]) => [l, [...c]]))])), null, 1));
  // every writing field the same look
  { const byLook = {}; for (const x of INL) { const [l, where] = x.split(" @ "); (byLook[l] = byLook[l] || new Set()).add(where); }
    const ls = Object.entries(byLook).sort((a, b) => b[1].size - a[1].size);
    for (const [l, ws] of ls.slice(1)) bad.push(`field not the fields' look: ${[...ws].slice(0, 4).join(", ")}: ${l}; the fields' look is ${ls[0][0]}`); }
  for (const x of WARN) console.log("warning: " + x);
  if (TWOLINE.length) console.log("names in 3+ lines at 400px x1 (report only, not failing yet):\n  " + TWOLINE.join("\n  "));
  const uniq = [...new Set(bad)];
  console.log(uniq.length ? uniq.join("\n") + `\n\n${uniq.length} problem(s)` : "layout check: all clear");
  process.exit(uniq.length ? 1 : 0);
})();
