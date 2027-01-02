// Run the page script with DOM stubs, then exercise the model: batteries, TX/RX, sub-items, favorites, coverage, exports.
const DOC = process.argv[2] || require("path").join(__dirname, "../build/document.xml");
const fs = require("fs");
const builtHtml = fs.readFileSync(process.env.APP_HTML || require("path").join(__dirname, "../build/ac-cam-list.html"), "utf8");
// the feature tests run on a fixed starting catalog (the one they were written against); the app's real one is checked at the end
const STARTER_RE = /const STARTER = (.*?) \|\| \{ catalog: \{\}, closedBrands: \{\}, catColors: \{\} \};/s;
const realStarter = JSON.parse(builtHtml.match(STARTER_RE)[1]);
const html = builtHtml.replace(STARTER_RE, () => `const STARTER = ${fs.readFileSync(require("path").join(__dirname, "test_starter_fixture.json"), "utf8")} || { catalog: {}, closedBrands: {}, catColors: {} };`);
const js = html.split("<script>")[1].split("</script>")[0];
const el = () => ({ innerHTML: "", className: "", textContent: "", hidden: true, value: "", dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelectorAll: () => [], querySelector: () => null, focus() {}, setAttribute() {}, remove() {}, appendChild() {} });
const store = {};
let modals = [];
global.document = { getElementById: id => id === "modal" ? null : el(), addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], activeElement: null,
  createElement: () => { const m = el(); return m; }, body: { appendChild: m => modals.push(m.innerHTML) } };
global.window = { scrollTo() {}, scrollY: 0, addEventListener() {} };
global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
global.CSS = { escape: s => s };
global.setTimeout = () => 0; global.clearTimeout = () => {};
const A = new Function(js + `
;return { wlAndroidHtml, shareApp, waInvite, shareAskHtml, DL_URL, APP_URL, needSignIn, signedIn, mailPending, pwOk, viewPrivacy, viewSettings, impStartHtml, impApply, setImp: v => { impState = v; }, setMicOn: v => { impMicOn = v; }, setSrDead: v => { impSrDead = v; }, impLine, impRows, impParse, impItems, impDocxText, impXlsxText, impCsvText, impPdfText, impFormText, impSpoken, impMicHtml, impMic, impMicStop, impLang, impMicVis, impSeg, impToks, impMatch, impSearch, impSplit, impKidX, impRowHtml, impEdit, impHead, impOgHtml, impOgBtn, ndLineName, impRead, impReview, impLearn, impStateGet: () => impState, applySavedList, CAT_OTHER, pkgBrings, readersFor, cardPicker, apkLatest, apkOffer, apkSheetHtml, setShared: d => { SHARED = d; }, sameV, authSheetHtml, authErr, wlAuthHtml, sharedDiff, meFromAccount, inAppCheck, sendDialog, hasAndroidApp, mcCamList, moveDue, moveCard, homeAuthHtml, NEW_HOST, PDF_LIBS, H2C_COLOR, prodMerge, prodStamp, prodPrevReset, esc, adminSum, adLenses, upData, cpfCamPick, cpfCams, camKeys, camActive, camSwitch, camAdd, camRemove, camItems, camView, camKitGuess, docPair, unitLine, fileBase, multicam, skuPack, ndApply, exportRows, rfVersions, rfNextVer, startDuplicate, unitRepair, twinIn, cpfSources, cpfItems, ntSrc, ntModel, ntPlain, fmtDoc, shootSplit, fmtRuns, shootOn, shootWhenText, datesBtnHtml, lnHtml, setLnDraft: v => { lnDraft = v; }, lensParse, lnFromItem, lnToLens, cfNorm, lensFront, lensThread, frontOf, lensSpec, recKey, covKey, fmtSeen, covBoxHtml, ckListHtml, viewNotes, ntTodo, ntCur, pcData, viewForm, MAIL_GS, MAIL_MANIFEST, rfLines, rfText, rfParse, rfMatch, formsOf, copyProduction, wlEven, ctlHtml, ntModel, ntPlain, ntHtml, ntDocx, upData, SCHEMA, setMerge, setStamp, setPrevReset, stab, errText, pcListId, pcData, pcCount, viewPrep, lineQty, histAdd, histFor, viewRules, getUndo: () => undoFn, helperUrl, useHelper, helperFits, HELPER_MAX, sendHowText, canShareKind, csOf, recSet, cardLabel, setMcOpen: v => { mcOpen = v; }, REC, recRate, recResult, recProfile, cardBytes, pickCard, mediaCamHtml, viewMedia, recEnsure, pkgMediaHtml, pkgAddsHtml, fileKey, getFile, fileCache, viewWelcome, greetHtml, needsWelcome, uiSave, snapProds, clashIssues, clashSwap, clashDrop, clashPrompt, ruleDialog, docVer, commitVer, docSigOf, fileBase, STARTER, hasEdits, houseLenses, fin, lensSpec, parseLensQuery, catTape, setCatColor, favByCategory, headerParts, app, ITEM, exportHtml, newProduction, shootDays, countShootDays, catalogGuess, lensFormats, groupItems, copyProduction, duplicateCatItem, resolveReader, viewProduction, shootTrim, renameCatItem, syncLineNames, viewSettings, docxHeaderClean, pickerHtml, dd, dupWithUnit, deleteProductions, unit2Of, setQty, applyDefaults, coverageIssues, listText, csvText, docxXml, totals, viewList, viewCatalog, viewFavorites, viewSettings, treeHtml, viewHome, viewForm, houseById, favoritesFor, toggleFav, moveCatItem, saveCatItem, resetCatItem, applyCatalog, moveLine, setHead, secName, linesBySection, grpOf, lineFromCatalog, addCategory, addSubcategory, deleteCustom, addSection, deleteSection, allSections, docxXml, exportHtml, ensureCategory, ensureSub, moveSub, moveCat, createOwnItem, deleteOwnItem, saveCatItem, moveGroup, reorderItem, groupItems, headOrig, setNote, noteOf, rowHtml, exportRows, safeUrl, addFolder, deleteFolder, subGroupNames, splitByBrand, setBrandSplit, setItemBrand, renameBrandInGroup, motorsFor, isFlat, setFlat, moveBrand, brandsIn, shownOrder, dropLabel, drag, promoteGroup, promoteSub, placeGroup, GSEP, groupTree, subGroupNames, subByKey, placeLoose, syncLoose, looseBlocks, catRank, createOwnItem, removeCatItem, restoreCatItem, hasRec, toCatalog, fromCustomDone, addCustomLine, favKeyCustom, viewLensFind, lensCtx, lfAddTxt, lfLenses, lfMarks, lfMarkOf, lfPass, lfFails, lfWordCounts, lfSetN, lfN, viewHelp, HELP, viewHome, pageKey, viewBrowse, viewMcalc, mcListId, waFmt, savedLists, catEditDialog, viewTools, viewFavsSolo, favSolo, viewCams, camsOf, camCur, camVals, camCardHtml, camSetVal, camField, camNew, camPicker, viewCamPrint, camListId, camInk, CAM_COLORS, camCompareHtml, savedListsHtml, savedListOpenHtml, camCopy, camLayout, camLayoutSet, camTableHtml, camClash, camDevOnList, camSrcs, camSrcU2, camTwo, camSrcToggle, camWhen, camOrdered, camHome, camSel, camFormHtml, camScanOf, SCANS, camDevOf, camDevAt, qHit, mcFreeCams, mediaSizes, lensMod, specsHtml, lensCardHtml, lcRows, viewLensCard, lcOpts, lcStepK, cfInches, inTxt, CF_STEPS, addCustomLine, migrateDups1, mergeEdits, cardsFor, sectionByName, customDef, lineSec, catSections, byCat, logoShown, docLogoFor, dispGroup, secRows, trashDrop, itemsUnder, catEdits, catSel, selMode, selClear, selDone, selPaint, selBarHtml, pvPanelW, PV_W, flush, setCOL: v => { COL = v; }, getCOL: () => COL, SETTINGS_ID, errNote, statsGet: () => stats, apkUpdateUrl, apkVersion, apkCheck, apkBack, setApk: (h, i) => { apkHave = h; apkInApp = i; apkTries = 0; }, verOf, verNum, verSafe, verCheck, verGo, verRestore, verReturn, outStart, outWrap, verGet: () => ({ verNew, verBusy, verReady, verGoing }), setVer: (v, r) => { verNew = v; verReady = !!r; verGoing = false; }, setHidAt: t => { verHidAt = t; }, setUndo: f => { undoFn = f; }, dirtySet: dirty, timersMap: timers, setLsFailed: v => { lsFailed = v; }, hist, LS_KEY, modalsSeen: () => 0 };`)();

const FRESH = JSON.parse(JSON.stringify(A.app.settings));
// the earlier ready-made camera rules, as stored for lists made before: they keep working
A.app.settings.rules = [
  { id: "r-arri", match: { brand: "ARRI" }, label: "All ARRI cameras", qty: 6, battery: { label: "FXLion 250Wh V-Mount Battery", tokens: ["fxlion", "250wh"] } },
  { id: "r-fx6", match: { key: "fx6" }, label: "Sony FX6", qty: 4, battery: { label: "FXLion 150Wh V-Mount Battery", tokens: ["fxlion", "150wh"] } },
  { id: "r-media", kind: "media", match: { all: true }, label: "All cameras", qty: 5 }];
const find = (house, re) => { for (const [id, e] of A.ITEM) if (e.h.id === house && re.test(e.it.name)) return id; throw new Error("not found " + re); };
const ok = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); if (!cond) process.exitCode = 1; };

// --- default batteries
const p = A.newProduction({ name: "Mizrahi", company: "Keshet", houseId: "utopia", dp: "Daniel Gal", ac: "Noa Bar", acPhone: "0500000000", prep: "2026-03-16", shootStart: "2026-03-17", shootEnd: "2026-03-17" });
A.app.productions.push(p); A.app.pid = p.id;
const fx6 = find("utopia", /^Sony PXW-FX6$/), mini = find("utopia", /^ARRI Alexa Mini$/);
const b150 = find("utopia", /Nano Three.*150Wh/), b250 = find("utopia", /FXLion 250Wh V-Mount/);
A.setQty(p, fx6, 2);
ok(p.items[b150] && p.items[b150].qty === 8, `2x FX6 -> 8x 150Wh (${p.items[b150]?.qty})`);
A.setQty(p, mini, 3);
ok(p.items[b250] && p.items[b250].qty === 18, `3x Alexa Mini -> 18x 250Wh (${p.items[b250]?.qty})`);
A.setQty(p, b250, 20);  // two spares by hand
A.setQty(p, mini, 2);
ok(p.items[b250].qty === 14, `spares kept when cameras drop to 2: 12 auto + 2 spare = ${p.items[b250].qty}`);
A.setQty(p, fx6, 0);
ok(!p.items[b150], "removing FX6 removes its auto batteries");
// Fitussi has no batteries in its catalog -> custom line
const pf = A.newProduction({ name: "Fitussi test", houseId: "fitussi" }); A.app.productions.push(pf);
A.setQty(pf, find("fitussi", /^ARRI Alexa 35$/), 1);
const auto = Object.values(pf.items).find(l => l.custom && l.section === "power");
ok(auto && auto.qty === 6 && /250Wh/.test(auto.name), `Fitussi Alexa 35 -> custom "${auto?.name}" x${auto?.qty}`);

// --- memory cards per camera
const cfast = Object.keys(p.items).filter(id => A.ITEM.get(id)?.it.group === "CFast 2.0" && A.ITEM.get(id).s.card === "CFast 2.0");
ok(cfast.length === 1 && p.items[cfast[0]].qty === 10 && /256GB/.test(p.items[cfast[0]].name), `2x Alexa Mini -> 10x ${p.items[cfast[0]]?.name}`);
const cfa = Object.values(pf.items).find(l => l.section === "media");
ok(cfa && cfa.qty === 5, `Fitussi Alexa 35 -> 5x ${cfa?.name}`);


// --- the move to its own address: a card on the old address asks people not signed in to sign in with Google
ok(A.moveDue("ofirkarl.github.io") && !A.moveDue(A.NEW_HOST) && !A.moveDue("localhost") && !A.moveDue(""), "move: only the old github.io address shows the card");
{
  const keepAuth = global.window.AC_AUTH, keepHint = A.app.settings.signInHint;
  global.location = { hostname: "ofirkarl.github.io" };
  global.window.AC_AUTH = { user: () => null };
  A.app.settings.signInHint = "off";
  const h = A.homeAuthHtml(false);
  ok(/is moving/.test(h) && h.includes(A.NEW_HOST) && /data-act="acct-in"/.test(h), "move: not signed in, on the old address: the card names the new address and offers Sign in, even after the usual hint was closed");
  ok(!/is moving/.test(A.homeAuthHtml(true)), "move: no lists yet, nothing to take along: no move card");
  A.moveCard.off = true; ok(A.homeAuthHtml(false) === "", "move: its × hides it");
  A.moveCard.off = false;
  global.window.AC_AUTH = { user: () => ({ name: "O", email: "" }) };
  ok(A.homeAuthHtml(false) === "", "move: signed in with Google: no card");
  global.location = { hostname: A.NEW_HOST }; global.window.AC_AUTH = { user: () => null };
  ok(!/is moving/.test(A.homeAuthHtml(false)), "move: on the new address: no move card");
  delete global.location; global.window.AC_AUTH = keepAuth; A.app.settings.signInHint = keepHint;
}
// --- TX/RX
const bolt = find("utopia", /Bolt 6 LT 750/);
A.setQty(p, bolt, 1);
ok(p.items[bolt].tx === 1 && p.items[bolt].rx === 1, "wireless video starts at 1 TX / 1 RX");
A.setQty(p, bolt, 3, "rx");
ok(p.items[bolt].rx === 3 && p.items[bolt].qty === 1 && p.items[bolt].sets === 1, "RX set to 3: still 1 set");
A.setQty(p, bolt, 2); ok(p.items[bolt].sets === 2 && p.items[bolt].tx === 2 && p.items[bolt].rx === 4, "a second set brings one more TX and RX: 2 sets, 2 TX, 4 RX"); A.setQty(p, bolt, 1);
// wireless video: whole sets (as many TX as RX), or simply so many TX and so many RX
{ const w = A.newProduction({ houseId: "utopia" }); A.setQty(w, bolt, 1); A.setQty(w, bolt, 3);
  ok(w.items[bolt].tx === 3 && w.items[bolt].rx === 3 && A.lineQty(w.items[bolt]) === 3, "3 sets: 3 TX and 3 RX");
  A.setQty(w, bolt, 2); ok(w.items[bolt].tx === 2 && w.items[bolt].rx === 2, "a set less: 2 TX and 2 RX");
  A.setQty(w, bolt, 3, "rx"); ok(w.items[bolt].tx === 2 && w.items[bolt].rx === 3 && A.lineQty(w.items[bolt]) === 2, "one more receiver: 2 TX, 3 RX (no longer whole sets; 2 whole sets in it)");
  A.setQty(w, bolt, 2, "rx"); ok(w.items[bolt].tx === 2 && w.items[bolt].rx === 2 && A.lineQty(w.items[bolt]) === 2, "even again: 2 sets");
  A.setQty(w, bolt, 0, "tx"); ok(w.items[bolt] && w.items[bolt].tx === 0 && w.items[bolt].rx === 2 && A.lineQty(w.items[bolt]) === 1, "receivers only: the line stays (2 RX)");
  A.setQty(w, bolt, 0, "rx"); ok(!w.items[bolt], "no transmitter and no receiver: the line is gone (never sets without either)");
  A.setQty(w, bolt, 1); Object.assign(w.items[bolt], { sets: 3, qty: 3, tx: 0, rx: 0 });   // as an older version could leave it
  ok(A.lineQty(w.items[bolt]) === 3, "an older line with 3 sets and no TX or RX reads as 3 sets");
  A.setQty(w, bolt, 4); ok(w.items[bolt].tx === 4 && w.items[bolt].rx === 4, "and one more set makes it 4 TX and 4 RX"); }

// --- no wireless warning any more: 2 cameras, 1 TX is fine
modals = [];
A.setQty(p, bolt, 1, "tx");
ok(modals.length === 0, "no wireless video popup");
A.setQty(p, bolt, 2, "tx");

// --- sub-items + rename
const mbp = find("utopia", /Apple MacBook Pro/);
A.setQty(p, mbp, 1);
p.items[mbp].children.push({ id: "k1", name: "USB Hub", qty: 1 });
p.items[mbp].children.push({ id: "k2", name: "Charger", qty: 0 });   // a sub-item with no quantity
p.items[mbp].name = "MacBook Pro";

// --- coverage warning (popup + list box)
modals = [];
const ez2 = find("utopia", /Angenieux EZ-2/);
A.setQty(p, ez2, 1);  // Alexa Mini is S35: no warning
ok(modals.length === 0, "S35 zoom on Alexa Mini: no warning");
const venice = find("utopia", /^Sony Venice$/);
A.setQty(p, venice, 1);
ok(modals.length === 1 && /Coverage warning/.test(modals[0]) && !/Wireless video/.test(modals[0]), "adding Venice: one popup with the coverage warning, nothing about wireless");
ok(A.coverageIssues(p).length === 1, "one camera with a coverage issue");
ok(/Coverage warning/.test(A.viewList(p, A.houseById("utopia"))), "warning shown in the Cam list");
{ const i0 = A.coverageIssues(p)[0]; p.covOk = {}; for (const x of i0.lenses) p.covOk[A.covKey(i0.cam.id, x.id)] = 1;
  const v = A.viewList(p, A.houseById("utopia"));
  ok(!A.coverageIssues(p).length && A.coverageIssues(p, true).length === 1 && !/class="warnbox cov-box"/.test(v) && /1 coverage note checked/.test(v), "a coverage line marked checked: out of the warning, one quiet line for it");
  delete p.covOk; ok(/class="warnbox cov-box"[\s\S]*?data-act="cov-ok"/.test(A.viewList(p, A.houseById("utopia"))), "unchecked: the warning again, with its ✓"); }
{ const now = Date.now(), early = now - new Date().setHours(0, 0, 0, 0) < 8 * 60000;   // in the first minutes after midnight no earlier moment today is out of "now"
  ok(A.fmtSeen(now - 60000) === "in the app now" && (early || /^today \d\d:\d\d$/.test(A.fmtSeen(now - 7 * 60000))) && /^yesterday \d\d:\d\d$/.test(A.fmtSeen(new Date().setHours(0, 0, 0, 0) - 3600000)) && A.fmtSeen(0) === "never", "Control room: last in the app with the hour, or in the app now"); }

// --- recording data for more cameras: the Fujifilms, Panasonics, older Sonys; the FS700 isn't an FS7
{ const rate = (name, codec, mode, fps) => { const pf = A.recProfile(name), cd = pf.find(x => x.n === codec), md = cd.m.find(x => x[0] === mode); return A.recRate(cd, md, fps) * 8 / 1e6; };
  ok(Math.abs(rate("Fujifilm Gfx Eterna 55 Cinema Camera G-Mount", "ProRes 422 HQ", "8K 17:9", 24) - 3004) < 10 && Math.abs(rate("Fujifilm Gfx 100II Medium Format G-Mount", "ProRes 422 HQ", "8K 16:9", 29.97) - 3520) < 10, "Fujifilm ProRes at Fujifilm's own rates (8K DCI 24p HQ ≈ 3004 Mbps, 8K 16:9 29.97p ≈ 3520)");
  { const fx = "Sony FX5 Cinema Camera", xo = A.REC.fx5.find(x => x.n === "X-OCN LT"), md = xo.m.find(x => x[0] === "FF 5K 3:2 Open Gate"), lt = A.recRate(xo, md, 23.976) * 8 / 1e6;
    ok(A.recProfile(fx) === A.REC.fx5 && A.recProfile("Sony FX5 Full-Frame Cinema Camera") === A.REC.fx5 && Math.round(rate(fx, "XAVC S-I 4K (4:2:2 10-bit)", "FF 5K 17:9 → DCI 4K", 59.94)) === 600
      && rate(fx, "XAVC HS-L 422 4K High (4:2:2 10-bit)", "FFc 4.5K 16:9 → UHD", 119.88) === 280 && Math.abs(lt - 721) < 2 && Math.abs(A.recRate(xo, md, 59.94) * 8 / 1e6 - 1801) < 5, "the FX5's formats, by Sony (S-I 4K 59.94p 600 Mbps, HS-L 422 120p 280, X-OCN LT 5K 3:2 721 Mbps at 23.98p, 1,801 at 59.94p)"); }
  { const top = n => Math.max(...A.recProfile(n).flatMap(c => c.m.map(md => A.recRate(c, md, md[3]) * 8 / 1e6)));
    ok(top("Canon EOS 5D Mark IV DSLR Camera") === 500 && top("Canon EOS C100 Mark II") === 35 && top("Panasonic AG-CX10 4K Camcorder") === 200 && top("Panasonic HC-V800 Full HD Camcorder") === 50
      && top("Panasonic HDC-HS300 120GB Full HD Camcorder") === 17 && top("Panasonic HC-X920 3MOS Ultrafine Full HD Camcorder (Pal)") === 28 && top("Panasonic HC-VX981K 4K Ultra HD Camcorder") === 72
      && top("Panasonic HC-VXF1 4K UHD Camcorder") === 72 && top("Sony HDR-XR520VE Handycam") === 16 && top("Sony ZV-1 II Digital Camera") === 100 && top("DJI Osmo") === 60
      && top("DJI Pocket 2 Gimbal Camera") === 100 && Math.abs(top("PV-500 Evo 2U – Button Spy HD Camera(1080P)") - 13.3) < 0.01 && !A.recProfile("Sony ZV-1 II Digital Camera").some(c => /AVCHD/.test(c.n)),
      "AG's 13 cameras at the top rates of Ofir's table (19.12): 5D IV 500, C100 II 35, CX10 200, HC-V800 50, HS300 17, X920 28, VX981 / VXF1 72, XR520 16, ZV-1 II 100 (no AVCHD), Osmo 60, Pocket 2 100, PV-500 ≈13.3"); }
  { const rp = JSON.parse(fs.readFileSync(require("path").join(__dirname, "../catalog/rec_pending.json"), "utf8")), pend = new Set([...rp.pending, ...Object.keys(rp.noRecording)]), cams = new Set();
    for (const [, e] of A.ITEM) if (e.it.camera && !e.it.camera.film) cams.add(e.it.name);
    const fresh = [...cams].filter(n => !A.recProfile(n) && !pend.has(n)), stale = [...pend].filter(n => !cams.has(n) || A.recProfile(n));
    ok(!fresh.length, "every camera in the catalogs has its recording formats for the Media calculator, or is in rec_pending.json" + (fresh.length ? ": new: " + fresh.join(", ") : ""));
    ok(!stale.length, "rec_pending.json lists only cameras still in a catalog with no formats" + (stale.length ? ": take out: " + stale.join(", ") : "")); }
  { const near = (name, codec, mode, fps, want) => Math.abs(rate(name, codec, mode, fps) - want) <= Math.max(1, want * 0.002);
    ok(near("Sony a7 V Mirrorless Camera", "XAVC S-I 4K (4:2:2 10-bit)", "UHD", 59.94, 600) && near("Sony PXW-X400", "XAVC-I HD", "HD", 59.94, 233) && near("Fujifilm X-H2S Digital Cinema Camera", "H.265 All-Intra 720 Mbps (4:2:2 10-bit)", "4K DCI 17:9 high speed", 119.88, 720)
      && near("Fuji X-T30 II Digital Cinema Camera", "H.264 Long GOP 200 Mbps", "HD 16:9 high speed", 240, 200), "Sony and Fujifilm bodies at the makers' rates (a7 V S-I 4K 60p 600, PXW-X400 XAVC-I HD 60p 233, X-H2S H.265 720, X-T30 II 200)");
    ok(near("Panasonic Lumix S1II", "H.264 ALL-Intra 4K (4:2:2 10-bit)", "Full frame → C4K", 59.94, 800) && near("Panasonic Lumix GH6", "H.265 5.8K / 5.7K / 4.4K LongGOP (4:2:0 10-bit)", "Four Thirds 17:9 → 5.7K", 50, 300)
      && near("Panasonic AG-CX350 4K Camcorder", "HEVC LongGOP 4K (4:2:0 10-bit)", "UHD", 50, 200) && near("Panasonic TM900", "AVCHD HX 9 Mbps", "HD", 29.97, 9), "Panasonic at Panasonic's rates (S1II ALL-I C4K 60p 800, GH6 5.7K 50p 300, CX350 HEVC 50p 200, TM900 HX 9)");
    ok(near("Canon C50 Cinema Camera", "Cinema RAW Light HQ", "FF 7K", 25, 2420) && near("Canon EOS C300 Mark III Cinema Camera", "XF-AVC Intra 4K (4:2:2 10-bit)", "Super 35 → 4K DCI", 59.94, 810)
      && near("Canon EOS R6 Mark II Digital Camera", "IPB (Standard) HD (4:2:0 8-bit)", "Full frame → HD", 180, 180) && A.recProfile("Canon EOS R8 Mirrorless Camera") === A.REC.r6ii
      && A.recProfile("Canon EOS C300 Mark III Cinema Camera") !== A.REC.c300 && A.recProfile("Canon EOS R5 Mark II Mirrorless Camera") === A.REC.r5ii, "Canon at Canon's rates (C50 RAW HQ 7K 25p 2420, C300 III Intra 4K 60p 810, R6 II HD 180p 180; the R8 as the R6 II)");
    ok(near("GoPro HERO13 Black", "H.265 High", "16:9 4K", 120, 120) && near("GoPro Hero 11 Black", "H.265 High (4:2:0 8-bit)", "16:9 5.3K", 60, 120) && near("GoPro HERO11 Black Mini", "H.265 10-bit (4:2:0 10-bit)", "16:9 4K", 120, 120)
      && near("GoPro Hero 10 Black", "H.265 High", "16:9 1080p", 240, 78) && near("GoPro Hero 9 Black", "H.264 Standard", "16:9 1080p", 120, 60) && near("GoPro Mission 1 Pro Ils", "H.265 Max 240 Mbps", "16:9 8K", 60, 240)
      && near("DJI Osmo Pocket 3 Creator Combo", "H.264 / HEVC (max 130 Mbps)", "4K 16:9", 60, 130) && near("DJI Osmo 360 II 8K Action Camera", "HEVC (max 220 Mbps)", "360 8K", 30, 220)
      && near("Insta360 X4 360° 8K Camera", "H.264 / H.265 (max 200 Mbps)", "360 8K", 30, 200) && near("Insta360 Pro II Spherical Vr 360 8K Camera With FarSight Monitoring", "H.264, per lens (each lens on its own microSD, up to 120 Mbps)", "8K 3D", 30, 120)
      && A.recProfile("GOPRO Battery for HERO13 Black") == null && A.recProfile("INSTA360 Battery for X5") == null && A.csOf("H.265 High") === "" && A.csOf("H.265 High (4:2:0 8-bit)") === "4:2:0 · 8-bit",
      "action and 360 cameras at the makers' rates (GoPro per mode, DJI / Insta360 at the camera's maximum); their accessories get no formats; bit depth left blank where the maker doesn't give it");
    const vr = A.REC.vraptor.find(x => x.n === "REDCODE MQ"), vm = vr.m.find(x => x[0] === "8K 17:9");
    ok(Math.abs(A.recRate(vr, vm, 24) / 1e6 - 312) < 3, "RED V-Raptor 8K VV at RED's own write speed (REDCODE MQ 8K 24p ≈ 298 MB/s + 5%)"); }
  ok(A.recProfile("Fujifilm Gfx Eterna 55 Cinema Camera G-Mount").some(x => /^H\.265 All-Intra 720 Mbps/.test(x.n)), "the Eterna's H.265 bit rates");
  ok(rate("Panasonic Lumix DC-GH5S Mirrorless Micro Four Thirds Digital Camera", "LongGOP 4K (4:2:0 8-bit)", "Four Thirds → UHD", 60) === 150 && rate("Panasonic AU-EVA1", "ALL-I 2K / HD (4:2:2 10-bit)", "Super 35 5.7K → HD", 25) === 100, "Panasonic bit rates by frame rate (GH5S 4K 8-bit 60p 150, EVA1 HD ALL-I 25p 100)");
  ok(A.recKey("Sony NEX-FS700") === "fs700" && A.recKey("Sony PXW-FS7 II") === "fs7" && A.recKey("Sony FR7 Cinema Line PTZ Camera") === "fx6" && A.recKey("Sony PMW-F5 4K") === "f5" && A.recKey("Sony PMW-F55") === "f55", "the FS700 records AVCHD (not the FS7's XAVC); the FR7 as the FX6; F5 and F55 apart");
  ok(A.recKey("Sony PXW-X160") === "pxwx180" && A.recKey("SONY PXW-X160") === "pxwx180" && A.recKey("Sony NX30") === "nx30" && A.REC.nx30.map(f => f.n).join() === "AVCHD PS 28 Mbps,AVCHD FX 24 Mbps,AVCHD FH 17 Mbps,AVCHD HQ 9 Mbps,AVCHD LP 5 Mbps",
    "the PXW-X160 records as the X180 (one Sony spec sheet); the NX30 its AVCHD modes, PS 28 to LP 5 Mbps (Ofir 20.12)");
  ok(A.csOf("H.265 6K 200 Mbps (4:2:0 10-bit)") === "4:2:0 · 10-bit" && A.csOf("AVCHD PS 28 Mbps") === "4:2:0 · 8-bit", "a codec's colour sampling from its name"); }

// --- front diameter: by series and focal length; the matte box's back size marks the ones that need an adapter
{ const L = (name, sub, lens) => ({ name, lens });
  const sig15 = { name: "ARRI Signature Prime T1.8/15mm LPL-Mount", lens: { focals: "15mm", stop: "T1.8", coverage: "FF" } }, sig25 = { name: "ARRI Signature Prime T1.8/25mm LPL-Mount", lens: { focals: "25mm", stop: "T1.8", coverage: "FF" } };
  const f15 = A.frontOf(sig15, A.lensSpec(sig15, "primes")), f25 = A.frontOf(sig25, A.lensSpec(sig25, "primes"));
  ok(f15 && f15.text === "Ø156" && f15.need && f25 && f25.text === "Ø114" && !f25.need, "front diameter by focal length (Signature 15: 156, needs an adapter on a 114 matte box; 25: 114)");
  ok(/Ø156 · 6x6 matte box \/ adapter/.test(A.specsHtml(sig15, "", {})) && !/6x6/.test(A.specsHtml(sig25, "", {})) && !/Matte box|mb-size/.test(A.viewSettings()), "a lens bigger than a 114 mm matte box says it needs a 6x6 matte box or an adapter; no Matte box setting");
  const tls = { name: "Zeiss High Speed MKIII + S.S TLS", lens: { set: true, focals: "18, 25, 35, 50, 85mm", count: 5, stop: "T1.3" } }, stock = { name: "Zeiss High Speed Prime T1.3 Lens Set", lens: { set: true, focals: "18, 25, 35, 50, 85mm", count: 5, stop: "T1.3" } };
  ok(A.frontOf(tls, A.lensSpec(tls, "sets")).text === "Ø95" && A.frontOf(stock, A.lensSpec(stock, "sets")).text === "Ø80", "Super Speeds: TLS rehoused 95, stock 80");
  // the SP3 set (Cooke's 6-lens sheet): every lens has its front and its screw-in thread; the Simera-C and the Sony FE 14 GM their threads (Ofir 21.12, for the filters an imported list asks for)
  const sp3 = { name: "Cooke SP3 Full-Frame 6-Lens Prime Set", lens: { set: true, focals: "18, 25, 32, 50, 75, 100mm", count: 6, stop: "T2.4", coverage: "FF" } }, ssp3 = A.lensSpec(sp3, "sets");
  const f3 = A.frontOf(sp3, ssp3), t3 = A.lensThread(sp3, ssp3);
  ok(f3 && f3.text === "Ø64–82" && [18, 25, 32, 50, 75, 100].every(f => f3.fr.per[f]) && f3.fr.per[18] === "82" && f3.fr.per[100] === "82" && f3.fr.per[50] === "64"
    && t3 && t3.per[18] === "77" && t3.per[25] === "58" && t3.per[75] === "58" && t3.per[100] === "77", "Cooke SP3 set: every lens has a front (64; 18 and 100: 82) and a screw-in thread (58; 18 and 100: 77)");
  const sim = { name: "DZOFilm Thypoch Simera-C T1.5 Cine 5-Lens Kit", lens: { set: true, focals: "21, 28, 35, 50, 75mm", count: 5, stop: "T1.5", coverage: "FF" } }, s100 = { name: "Thypoch Simera-C 100mm T1.9 FF E-Mount", lens: { focals: "100mm", stop: "T1.9", coverage: "FF" } };
  const fs = A.frontOf(sim, A.lensSpec(sim, "sets")), ts = A.lensThread(sim, A.lensSpec(sim, "sets"));
  ok(fs && fs.fr.per[21] === "67" && fs.fr.per[75] === "72" && ts.per[50] === "62" && ts.per[75] === "67" && A.lensThread(s100, A.lensSpec(s100, "primes")).one === "67" && !A.frontOf(s100, A.lensSpec(s100, "primes")),
    "Simera-C: front 67 (75: 72), thread 62 (75 and 100: 67); the 100's front has no figure");
  const fe14 = { name: "Sony FE 14mm f/1.8 FF GM E-Mount", lens: { focals: "14mm", stop: "f/1.8", coverage: "FF" } };
  ok(A.lensThread(fe14, A.lensSpec(fe14, "primes")).one === "rear" && !A.frontOf(fe14, A.lensSpec(fe14, "primes")), "Sony FE 14 GM: no front thread (a rear sheet filter), no front diameter");
  const z = n => { const it = { name: n, lens: { focals: n.match(/\d+-\d+mm/i)[0].toLowerCase(), stop: "f/2.8", coverage: "FF" } }; return A.lensThread(it, A.lensSpec(it, "zooms")); };
  ok(["Sony FE 16-35mm f/2.8 GM II Lens (Sony E)", "Sony 16-35mm f/2.8 GM", "SONY FE 24-70MM F/2.8", "Sony E-Mount 24-70mm f/2.8 GM"].every(n => (z(n) || {}).one === "82") && !z("Sony 24-70mm f/2.8 ZA SSM"), "Sony FE 16-35 and 24-70 f/2.8 GM (I and II): 82 mm thread; the A-mount ZA is not one of them");
  const sp3b = { name: "Cooke SP3 FF 6 Lens Set", lens: { set: true, focals: "18, 25, 32, 50, 75, 100mm", count: 6, stop: "T2.4" } };
  ok(A.lensThread(sp3b) === null && A.lensThread(sp3b, A.lensSpec(sp3b, "sets")).per[18] === "77", "a call without the lens spec that finds nothing is not kept: the call with it still answers");
  const one = (n, f, stop) => { const it = { name: n, lens: { focals: f, stop, coverage: "FF" } }; return (A.lensThread(it, A.lensSpec(it, /-/.test(f) ? "zooms" : "primes")) || {}).one; };
  ok(one("Zeiss Batis 18mm f/2.8 E Mount", "18mm", "f/2.8") === "77" && one("Zeiss Batis 40mm f/2.0 CF E Mount", "40mm", "f/2") === "67" && one("Zeiss Milvus 15mm f/2.8 ZE Lens for Canon EF", "15mm", "f/2.8") === "95"
    && one("Zeiss Milvus 35mm f/1.4 ZE Lens for Canon EF", "35mm", "f/1.4") === "72" && one("Canon 70-200mm f/2.8L IS II", "70-200mm", "f/2.8") === "77", "photo lenses' screw-in threads from the makers: Batis 18 77, 40 67; Milvus 15 95, 35/1.4 72; Canon 70-200 f/2.8L 77");
  const set = (n, f) => { const it = { name: n, lens: { set: true, focals: f, count: f.split(",").length, stop: "T2" } }; const sp = A.lensSpec(it, "sets"); return [A.frontOf(it, sp), A.lensThread(it, sp)]; };
  const [orF, orT] = set("Atlas Orion Anamorphic 7 Lens Set", "25, 32, 40, 50, 65, 80, 100mm"), [igF] = set("Iron Glass MKII FF 8-Lens Prime Set", "16, 20, 28, 37, 50, 58, 85, 135mm"), [cmF] = set("IronGlass Cinemod Soviet Lens Set of 7", "16, 20, 28, 37, 58, 85, 135mm");
  ok(orF.fr.per[25] === "136" && orF.fr.per[100] === "114" && orT.per[32] === "none" && orT.per[40] === "105" && igF.text === "Ø95" && !cmF, "Atlas Orion: 25 136, the rest 114, a 105 thread from the 40 up; Iron Glass MKII 95 (not the Cinemod sets)"); }

// --- a lens's technical details: the name read into its fields (and left as the lens and its focal length)
{ const g = A.lensParse("Zeiss Standard 135mm T2.1 S35 PL CF 1.5m front 95");
  ok(g.name === "Zeiss Standard 135mm" && g.stop === "T2.1" && g.cov === "S35" && g.mounts.join() === "PL" && g.cf === "4'11\"" && g.fd === "95" && g.focal === 135, "the name's details go to their fields: Zeiss Standard 135mm · T2.1, S35, PL, CF 4'11\" (1.5 m), front 95");
  const s = A.lensParse("Cooke S4i 16/24/32/50/85mm T2 PL"), a = A.lensParse("Sirui 35mm 1.33x T1.8 E-mount"), pr = A.lensParse("Laowa 24mm 2x Probe");
  ok(s.set.join() === "16,24,32,50,85" && a.squeeze === "1.33x" && a.ana && a.mounts.join() === "E" && !pr.squeeze && pr.name === "Laowa 24mm 2x Probe", "a set by its focal lengths; a squeeze makes it anamorphic; a probe's 2x is not a squeeze");
  ok(A.cfNorm("35 cm") === "1'2\"" && A.cfNorm("14\"") === "1'2\"" && A.cfNorm("2'4") === "2'4\"", "close focus written as the makers mark it");
  const L = A.lnToLens({ ana: true, kind: "set", squeeze: "1.5x", cov: "FF", stop: "", mounts: ["PL"], focal: "", cf: "", fd: "", rows: [{ f: "35", stop: "T2", cf: "0.6m", fd: "95" }, { f: "50", stop: "T2", cf: "", fd: "95" }] });
  ok(L.set && L.count === 2 && L.focals === "35, 50mm" && L.stop === "T2" && L.squeeze === "1.5x" && L.cf["35"] === "2'" && L.fd["50"] === "95", "a set's details lens by lens, as the catalog keeps them");
  // the numbers: short fields side by side, left to right, no ✓ (12 characters at most)
  const d = A.lnFromItem(null); Object.assign(d, { focal: "85", stop: "T2.1", cf: "1'2\"", fd: "80" }); A.setLnDraft(d); const h1 = A.lnHtml();
  const ins = h1.match(/<input id="ln-(focal|stop|cf|fd)"[^>]*>/g) || [];
  ok(/class="ln-grid prime"/.test(h1) && ins.length === 4 && ins.every(x => /maxlength="12"/.test(x) && /dir="ltr"/.test(x)) && /value="1&#39;2&quot;"/.test(ins[2]) && !/maxlength="16"/.test(h1), "a prime's numbers: four short fields in one row, written left to right");
  Object.assign(d, { kind: "set", rows: [{ f: "35", stop: "T2", cf: "", fd: "95" }, { f: "50", stop: "T2", cf: "2'", fd: "95" }] }); const h2 = A.lnHtml();
  ok(/class="ln-grid set/.test(h2) && (h2.match(/data-lnr="/g) || []).length === 8 && (h2.match(/data-act="ln-row-del"/g) || []).length === 2 && /<span>Close focus<\/span>/.test(h2), "a set: the same columns, a row per lens");
  A.setLnDraft(null); }

// --- a package for any camera: one set for each camera on the list (a camera's own package adds on top)
{ const keep = A.app.settings.rules; const cams = [...A.ITEM].filter(([id, e]) => e.h.id === "utopia" && e.it.camera && !e.it.camera.film).slice(0, 2).map(x => x[0]);
  const addId = [...A.ITEM].find(([id, e]) => e.h.id === "utopia" && !e.it.camera && !e.it.lens)[0];
  A.app.settings.rules = [{ id: "r-any", kind: "item", house: "utopia", when: "utopia:*camera", add: addId, qty: 1 }];
  const q = A.newProduction({ name: "Any", houseId: "utopia" }); A.setQty(q, cams[0], 2); A.setQty(q, cams[1], 1); A.applyDefaults(q);
  ok(q.items[addId] && q.items[addId].auto === 3, "Any camera: one set for each camera on the list (2 + 1 = 3)");
  A.app.settings.rules.push({ id: "r-own", kind: "item", house: "utopia", when: cams[1], add: addId, qty: 1 }); A.applyDefaults(q);
  ok(q.items[addId].auto === 4, "a camera's own package adds on top"); A.app.settings.rules = keep; }

// --- favorites
A.toggleFav(ez2, { name: "x", section: "lens" });
A.toggleFav("c:applebox20:grip", { name: "Applebox 20", section: "grip" });
const other = A.newProduction({ name: "Other", houseId: "utopia" }); other.items[mini] = { qty: 1, section: "camera" }; A.app.productions.push(other);
const fv = A.favoritesFor(p);
ok(fv.starred.length === 1 && fv.custom.length === 1, "starred catalog item and custom item listed");
const fv2 = A.favoritesFor(A.newProduction({ houseId: "utopia" }));
ok(fv2.used.some(u => u.e.it.name === "ARRI Alexa Mini"), "items from other productions show under Used before");

// --- set specs and filters category
const ultra = A.ITEM.get(find("utopia", /Ultra Prime T1.9 Lens Set/)).it;
ok(ultra.lens.focals.startsWith("16, 20, 24") && ultra.lens.coverage === "S35" && ultra.sku === "LNS-UPK", "Ultra Prime set: focals, S35, SKU");
const fcats = A.houseById("utopia").categories.find(c => c.id === "filters").subcategories.map(s => s.name);
ok(fcats[0] === "ND" && fcats[1] === "ND Grad" && fcats.includes("Diffusers"), "filters subcategories: " + fcats.join(" | "));

// --- grouping by type / size and the camera badge
A.app.cat = "filters"; const ft = A.treeHtml(p, A.houseById("utopia")); A.app.cat = "all";
ok(/>4x4</.test(ft) && /Black Pro-Mist/.test(ft) && !/· \d+ sizes/.test(ft), "filters: ND by size, diffusers by type; no folder count on the heading");
const fm = A.houseById("utopia").categories.flatMap(c => c.subcategories).find(s => s.id === "card_readers");
ok(fm && fm.groupBy === "type", "card readers grouped by card type: " + fm.groups.join(", "));
ok(!/<span>Super 35<\/span>/.test(A.viewCatalog(p, A.houseById("utopia"))), "camera shows the S35 badge only, no repeated label");

// --- render all views
A.viewCatalog(p, A.houseById("utopia")); A.viewFavorites(p, A.houseById("utopia")); A.viewSettings(); A.viewHome(); A.viewForm();
A.app.q = "35mm"; const tree = A.treeHtml(p, A.houseById("utopia")); A.app.q = "";
ok((tree.match(/class="item/g) || []).length > 20, "search '35mm' also finds sets containing a 35");

// --- exports
const txt = A.listText(p);
console.log("\n" + txt);
ok(/\n(Teradek|[^\n\d]*Bolt) 6 LT 750[^\n]*\n   - 2x TX · 3x RX\n/.test(txt) && !/\dx [^\n]*Bolt 6 LT 750/.test(txt) && !/\(TX\)|\(RX\)/.test(txt), "a broken set (2 TX, 3 RX) exported with no count of sets, its TX and RX on one line under it");
{ const w = A.newProduction({ houseId: "utopia", name: "W" }); A.setQty(w, bolt, 2); ok(!/- \d+x [TR]X/.test(A.listText(w)), "whole sets exported as just the sets, no TX or RX under them"); }
ok(/- 1x USB Hub/.test(txt), "sub-items exported");
ok(/   - Charger\n/.test(txt) && !/\dx Charger/.test(txt), "a sub-item with no quantity: exported as just its name");
fs.writeFileSync(DOC, A.docxXml(p));
fs.writeFileSync(DOC.replace("document.xml", "pdf.html"), "<meta charset=utf-8>" + A.exportHtml(p));
console.log(A.csvText(p).split("\r\n").slice(0, 3).join("\n"));

// --- editing: catalog items, headings, gear list order
const U = A.houseById("utopia");
const lmd = find("utopia", /LMD-A240/);
const e0 = A.ITEM.get(lmd);
ok(A.moveCatItem(U, lmd, "display/wireless_video/SONY") && A.ITEM.get(lmd).s.id === "wireless_video" && A.grpOf(A.ITEM.get(lmd).it, A.ITEM.get(lmd).s) === "SONY", `drag LMD-A240 from ${e0.s.id} to Wireless › SONY`);
ok(A.app.settings.catalog.utopia.items[lmd].s === "wireless_video", "move stored in settings");
A.applyCatalog();
ok(A.ITEM.get(lmd).s.id === "wireless_video" && A.ITEM.get(lmd).it.edited, "move survives a rebuild");
const wsub = U.categories.find(c => c.id === "display").subcategories.find(x => x.id === "wireless_video");
ok(wsub.items.some(it => it.id === lmd), "item listed under its new subcategory");
const mbx = find("utopia", /^ARRI MB-14/);
A.saveCatItem(U, mbx, { name: "MB-14 Matte Box (Studio)", c: "filters", s: "filters/clear", g: "__new", gnew: "Matte boxes", section: "filters" });
const em = A.ITEM.get(mbx);
ok(em.it.name === "MB-14 Matte Box (Studio)" && em.c.id === "filters" && em.s.id === "clear" && A.grpOf(em.it, em.s) === "Matte boxes" && em.it.section === "filters", `edit dialog: rename + move to new group (${em.it.name}, ${em.s.name}, ${A.grpOf(em.it, em.s)})`);
ok(A.lineFromCatalog(mbx).name === "MB-14 Matte Box (Studio)", "new lines use the edited name");
A.resetCatItem(U, mbx);
ok(A.ITEM.get(mbx).it.name === "ARRI MB-14 Matte Box" && A.ITEM.get(mbx).s.id !== "clear", "undo edits restores the item: " + A.ITEM.get(mbx).it.name);
A.setHead("cat", U, "lenses", "Glass");
ok(U.categories.find(c => c.id === "lenses").name === "Glass", "category renamed");
A.setHead("cat", U, "lenses/cine_primes", "Primes");
A.setHead("cat", U, "lenses", "Lenses");
ok(U.categories.find(c => c.id === "lenses").name === "Lenses" && !A.app.settings.catalog.utopia.heads.lenses && U.categories.find(c => c.id === "lenses").subcategories.find(x => x.id === "cine_primes").name === "Primes", "renaming back to the original clears the edit; subcategory keeps its new name");
A.setHead("cat", U, "lenses/cine_primes", "");
A.app.cat = "display"; A.app.editCat = true; const et = A.treeHtml(p, U); A.app.editCat = false; A.app.cat = "all";
ok(/data-drag="cat"/.test(et) && /data-act="rename-head"/.test(et) && /data-drop="display\/wireless_video\/SONY"/.test(et), "edit mode tree has handles, rename buttons and drop targets");
// gear list: rename a section, reorder and move lines
A.setHead("section", null, "display", "Monitors");
ok(A.secName("display") === "Monitors" && /MONITORS/.test(A.listText(p)) && /Monitors/.test(A.csvText(p)), "section rename shows in text and CSV exports");
const camIds = A.linesBySection(p).camera.map(([i]) => i);
A.moveLine(p, camIds[camIds.length - 1], "camera", camIds[0], false);
ok(A.linesBySection(p).camera[0][0] === camIds[camIds.length - 1], "line dragged to the top of its section");
ok(A.moveLine(p, mbp, "aks", null) && p.items[mbp].section === "aks" && A.linesBySection(p).aks.at(-1)[0] === mbp, "line dragged into another section");
const txt2 = A.listText(p);
ok(txt2.indexOf("AKS") < txt2.indexOf("MacBook Pro"), "moved line exported under its new section");
if (process.argv[2]) fs.writeFileSync(process.argv[2].replace("document.xml", "edit_tree.html"), et);   // a page to look at, only when run by hand (GitHub runs it with no path)

// --- the user's own categories, subcategories and gear list sections
const [vv, vg] = A.addCategory(U, "Video Village", "Monitors", "display");
ok(U.categories.at(-1).name === "Video Village" && U.categories.at(-1).subcategories[0].name === "Monitors", "new category with its first subcategory");
const pvm = find("utopia", /Sony PVM-A174/);
A.moveCatItem(U, pvm, vg);
ok(A.ITEM.get(pvm).c.id === vv && A.ITEM.get(pvm).it.section === "display", "item dragged into the new category keeps the chosen gear list section");
const xs = A.addSubcategory(U, "lenses", "Vintage", "lens");
A.moveCatItem(U, find("utopia", /Canon FD Prime/), xs);
ok(A.ITEM.get(find("utopia", /Canon FD Prime/)).s.name === "Vintage", "new subcategory inside an existing category");
A.app.editCat = true; const t3 = A.treeHtml(p, U); A.app.editCat = false;
ok(/data-act="new-cat"/.test(t3) && /data-act="new-folder"/.test(t3) && /Video Village/.test(t3), "edit mode offers + New category and + New folder");
A.deleteCustom(U, vv);
ok(!U.categories.some(c => c.id === vv) && A.ITEM.get(pvm).s.id === "monitors", "deleting the category sends its items back to Monitors");
const vs = A.addSection("Video Village", "R|");
const order = A.allSections().map(s => s.id);
ok(order.indexOf(vs) === order.indexOf("media") - 1 && A.allSections().find(s => s.id === vs).column === "R", "new section at the top of the right column");
const vs2 = A.addSection("Spares", "L|lens");
ok(A.allSections().map(s => s.id).indexOf(vs2) === A.allSections().map(s => s.id).indexOf("lens") + 1, "new section placed after Lens");
A.moveLine(p, mbp, vs, null);
const t4 = A.listText(p);
ok(/VIDEO VILLAGE\n1x MacBook Pro/.test(t4) && A.docxXml(p).includes("Video Village") && A.exportHtml(p).includes("Video Village"), "line in the new section, in text, Word and PDF");
A.deleteSection(vs);
ok(A.linesBySection(p)[A.ITEM.get(mbp).it.section].some(([i]) => i === mbp), "deleting the section moves its lines back to their catalog section");

const nCats = U.categories.length;
const [ec, es] = A.ensureCategory(U, "lenses", "Vintage Glass", "lens");
ok(U.categories.length === nCats && ec === "lenses" && U.categories.find(c => c.id === "lenses").subcategories.some(x => x.key === es && x.name === "Vintage Glass"), "typing an existing category name adds the subcategory to it instead of a duplicate");
ok(A.ensureSub(U, "lenses", "vintage glass", "lens") === es, "same subcategory name is reused");

// --- drag categories and subcategories, the user's own items
const before = U.categories.map(c => c.id);
A.moveCat(U, "filters", "camera", false);
ok(U.categories[0].id === "filters" && U.categories.map(c => c.id).slice(1).join() === before.filter(i => i !== "filters").join(), "category dragged to the top: " + U.categories.map(c => c.name).join(", "));
A.moveSub(U, "display/wireless_video", "camera", "camera/cinema", false);
const camc = U.categories.find(c => c.id === "camera");
ok(camc.subcategories[0].key === "display/wireless_video" && !U.categories.find(c => c.id === "display").subcategories.some(x => x.key === "display/wireless_video"), "Wireless Video dragged into Cameras, first");
const bolt2 = A.ITEM.get(bolt);
ok(bolt2.c.id === "camera" && bolt2.s.key === "display/wireless_video", "its items came along");
ok(A.moveCatItem(U, lmd, "display/monitors") && A.ITEM.get(lmd).s.key === "display/monitors", "item drag still works by subcategory key");
A.applyCatalog();
ok(U.categories[0].id === "filters" && U.categories.find(c => c.id === "camera").subcategories[0].key === "display/wireless_video", "order and moves survive a rebuild");
A.moveSub(U, "display/wireless_video", "display", "display/monitors", true);
ok(!A.app.settings.catalog.utopia.subMoves["display/wireless_video"] && U.categories.find(c => c.id === "display").subcategories.findIndex(x => x.id === "wireless_video") === U.categories.find(c => c.id === "display").subcategories.findIndex(x => x.id === "monitors") + 1, "dragged back home, after Monitors");
const nid = A.createOwnItem(U, { name: "Tilta Nucleus-M Kit #2", brand: "Tilta", sku: "MY-01", s: "camera_accessories/mattebox", g: "__brand", section: "accessories" });  // a subcategory still split by manufacturer
const ne = A.ITEM.get(nid);
ok(ne && ne.it.own && ne.s.id === "mattebox" && A.grpOf(ne.it, ne.s) === "Tilta" && ne.it.sku === "MY-01", "new item of your own, grouped under its brand");
A.setQty(p, nid, 2);
ok(p.items[nid].qty === 2 && /2x Tilta Nucleus-M Kit #2 \[MY-01\]/.test(A.listText(p)), "your own item goes on the list with its SKU");
A.moveCatItem(U, nid, "filters/diffusers/Black Pro-Mist");
ok(A.ITEM.get(nid).s.id === "diffusers" && A.grpOf(A.ITEM.get(nid).it, A.ITEM.get(nid).s) === "Black Pro-Mist", "your own item dragged into a filter type group");
const [oc, osk] = A.ensureCategory(U, "My Stuff", "Bits", "aks");
A.saveCatItem(U, nid, { name: "Tilta Kit", brand: "Tilta", sku: "", s: osk, g: "__brand", section: "aks" });
ok(A.ITEM.get(nid).c.id === oc && A.ITEM.get(nid).it.name === "Tilta Kit" && !A.ITEM.get(nid).it.sku, "edit your own item: rename, clear SKU, move to your category");
A.deleteCustom(U, oc);
ok(!A.ITEM.get(nid) && p.items[nid] && /Tilta Nucleus-M Kit #2/.test(A.listText(p)), "deleting your category deletes your item in it; the list keeps its line");

// --- drag groups and reorder items (Fitussi: Rota Pola first in Polarizers)
const F = A.houseById("fitussi");
const pol = F.categories.flatMap(c => c.subcategories).find(x => x.id === "polarizers");
ok(A.groupItems(pol.items, pol).map(g => g[0]).join() === "Circular Polarizer,Pola,Rota Pola", "Polarizers groups before");
A.moveGroup(F, pol.key + "/Rota Pola", pol.key, "Circular Polarizer", false);
const pol2 = F.categories.flatMap(c => c.subcategories).find(x => x.id === "polarizers");
ok(A.groupItems(pol2.items, pol2).map(g => g[0]).join() === "Rota Pola,Circular Polarizer,Pola", "Rota Pola dragged to the top of Polarizers");
A.applyCatalog();
const pol3 = F.categories.flatMap(c => c.subcategories).find(x => x.id === "polarizers");
ok(A.groupItems(pol3.items, pol3)[0][0] === "Rota Pola", "group order survives a rebuild");
const sonyMon = U.categories.flatMap(c => c.subcategories).find(x => x.key === "display/monitors");
const sonyIds = sonyMon.items.filter(it => it.brand === "Sony").map(it => it.id);
A.reorderItem(U, sonyIds[sonyIds.length - 1], sonyIds[0], false);
const sonyMon2 = U.categories.flatMap(c => c.subcategories).find(x => x.key === "display/monitors");
ok(sonyMon2.items.filter(it => it.brand === "Sony")[0].id === sonyIds[sonyIds.length - 1], "item dragged to the top of its group");
const wv = "display/wireless_video";
A.moveGroup(U, wv + "/DJI", "camera_accessories/follow_focus", null);
ok(A.ITEM.get(find("utopia", /DJI Wireless Video Transmitter/)).s.key === "camera_accessories/follow_focus", "group dragged into another subcategory takes its items");

// --- renaming headings you made shows their names, not internal ids
const [mc, msk] = A.ensureCategory(U, "Video Village", "Director Monitors", "display");
ok(A.headOrig("cat", U, msk) === "Director Monitors" && A.headOrig("cat", U, mc) === "Video Village", "rename dialog starts from the real name");
A.setHead("cat", U, msk, "Client Monitors");
ok(A.headOrig("cat", U, msk) === "Client Monitors" && U.categories.find(c => c.id === mc).subcategories[0].name === "Client Monitors", "renamed subcategory you made");

// --- items straight in a category, no subcategory
const did = A.createOwnItem(U, { name: "Lens Cleaning Kit", s: "lenses/_", section: "lens" });
const de = A.ITEM.get(did);
ok(de && de.c.id === "lenses" && de.s.direct, "new item straight in Lenses");
A.app.cat = "lenses"; const lt = A.treeHtml(p, U); A.app.cat = "all";
ok(/class="items direct"/.test(lt) && lt.indexOf("Lens Cleaning Kit") < lt.indexOf('class="sub"'), "shown at the top of the category, above its subcategories");
ok(A.moveCatItem(U, find("utopia", /^Zeiss Ultra Prime 10mm/), "lenses/_") && A.ITEM.get(find("utopia", /^Zeiss Ultra Prime 10mm/)).s.direct, "rental house item dragged onto the category heading");
const [nc, nk] = A.ensureCategory(U, "Expendables", "", "aks");
ok(nk === nc + "/_" && U.categories.find(c => c.id === nc).subcategories.length === 0, "category made with no subcategory");
const eid = A.createOwnItem(U, { name: "Gaffer tape", s: nk, section: "aks" });
A.setQty(p, eid, 3);
ok(/3x Gaffer tape/.test(A.listText(p)) && !/· $/.test(A.lineFromCatalog(eid).sub || ""), "item from a category with no subcategory goes on the list");
A.deleteCustom(U, nc);
ok(!A.ITEM.get(eid), "deleting that category deletes your item in it");

// --- private notes on catalog items
const ap = find("utopia", /^ARRI Alexa 35$/);
A.setNote(ap, "Ask for the 2nd body with the LPL mount");
ok(A.rowHtml(p, A.ITEM.get(ap).it, "").includes("Ask for the 2nd body"), "note shows under the item in the catalog");
A.setQty(p, ap, 1);
ok(!A.listText(p).includes("Ask for the 2nd body") && !A.csvText(p).includes("Ask for the 2nd body") && !A.docxXml(p).includes("Ask for the 2nd body") && !A.exportHtml(p).includes("Ask for the 2nd body") && !(p.items[ap].note || "").includes("Ask"), "note stays out of the gear list and every export");
A.app.q = "lpl mount"; ok(A.treeHtml(p, U).includes('data-row="' + ap + '"'), "search finds items by their note"); A.app.q = "";
A.setNote(ap, ""); ok(!A.noteOf(ap), "note deleted");

// --- product page links
const am = find("utopia", /^ARRI Alexa Mini$/);
ok(A.ITEM.get(am).it.url === "https://utopiacam.com/shop/alexa-mini/" && A.rowHtml(p, A.ITEM.get(am).it, "").includes('href="https://utopiacam.com/shop/alexa-mini/"'), "Utopia item links to its product page");
ok(A.ITEM.get(find("fitussi", /^ARRI Alexa Mini$/)).it.url === "https://fitussi.co.il/product/alexa-mini/", "Fitussi item links to its product page");
// --- duplicating a production shown by its 2nd Unit (Main list empty): the whole production is copied, and a hidden copy comes back
{ const m = A.newProduction({ name: "Units", houseId: "utopia" }), q = A.newProduction({ name: "Units", houseId: "utopia", mainOf: m.id, unit: "2nd Unit" }); m.unit2 = q.id; m.unit = "Main Unit";
  const orphan = A.newProduction({ name: "Units (copy)", houseId: "utopia", mainOf: m.id, unit: "2nd Unit" });
  A.app.productions.push(m, q, orphan);
  try { A.startDuplicate(q.id); } catch (e) { }   // (it draws the form; the test page has no text selection)
  const dupOf = A.app.dupFrom; A.app.dupFrom = null; A.app.view = "home";
  const fixed = A.unitRepair();
  ok(dupOf === m.id && fixed === 1 && !orphan.mainOf && q.mainOf === m.id, "Duplicate on a production shown by its 2nd Unit copies the production; a copy left hidden as a 2nd Unit is a production again");
  A.app.productions.splice(A.app.productions.indexOf(m), 3); }
// --- a copy of a job whose shoot days have passed starts without its dates (kept, it would go straight to the Archive)
{ const old = A.newProduction({ name: "Old job", houseId: "utopia", shootStart: "2025-03-01", shootEnd: "2025-03-04" }); A.app.productions.push(old);
  A.app.dupFrom = old.id; A.app.formFor = null; const fh = A.viewForm(); A.app.dupFrom = null;
  ok(/name="shootStart" id="f-start" value=""/.test(fh) && /Old job<\/b> have passed, so the copy starts without them/.test(fh), "duplicating a past job: the copy's dates start empty, and it says why");
  A.app.productions.splice(A.app.productions.indexOf(old), 1); }
// --- Copy from another list: the other unit first; from another house each item matched to this house's catalog (or a typed line)
{ const fm = find("fitussi", /^ARRI Alexa Mini$/), um = find("utopia", /^ARRI Alexa Mini$/);
  ok(A.twinIn("utopia", fm) === um && A.twinIn("utopia", um) === um, "an item in another house's catalog: its match by name (the same house: itself)");
  const m = A.newProduction({ name: "CP", houseId: "utopia" }), q = A.newProduction({ name: "CP", houseId: "utopia", mainOf: m.id, unit: "2nd Unit" }), z = A.newProduction({ name: "Fz", houseId: "fitussi" });
  m.unit2 = q.id; q.items[um] = { qty: 2 }; z.items[fm] = { qty: 1 }; z.items["c1"] = { custom: true, name: "My own rig", section: "grip", qty: 1 };
  A.app.productions.push(m, q, z);
  const srcs = A.cpfSources(m), r = A.cpfItems(m, z);
  ok(srcs[0] === q && srcs.includes(z) && srcs.indexOf(z) > srcs.indexOf(q), "the lists to copy from: the other unit first, then the rest");
  ok(r.cross && r.items.some(it => it.id === um) && r.items.some(it => !it.id && it.name === "My own rig") && r.same === 1, "from Fitussi to Utopia: the same item found, a typed line stays a typed line");
  A.app.productions.splice(A.app.productions.indexOf(m), 3); }
// --- the note on the list (the production's form, printed) and the Notes page's notepad (not printed): two things
{ const pr = A.newProduction({ name: "N", houseId: "utopia", notes: "Pickup 7:00", pad: "Call Dana", padRich: [{ runs: [{ t: "Call Dana" }] }] });
  ok(A.ntPlain(A.ntModel(A.ntSrc(pr))) === "Call Dana" && A.ntPlain(A.ntModel(pr)) === "Pickup 7:00", "the Notes page's notepad keeps its own text; the note on the list is the production's notes"); }
// --- shoot days picked day by day: the days themselves, in runs, on the button, in the details and in the document
{ const days = { "2026-12-04": 1, "2026-12-06": 0, "2026-12-07": 0, "2026-12-08": 0, "2026-12-09": 0 }, a = "2026-12-03", z = "2026-12-10";
  ok(A.shootSplit(a, z, days) && !A.shootSplit("2026-12-06", "2026-12-17", {}) && A.fmtRuns(A.shootOn(a, z, days)) === "3–4.12, 10.12.26" && A.shootWhenText(a, z, days, A.fmtDoc) === "03–04.12, 10.12.26" && A.shootWhenText("2026-12-06", "2026-12-17", {}) === "6.12.26 – 17.12.26", "shoot days day by day: written as their runs (a plain range stays a range)");
  const pr = A.newProduction({ name: "Split", houseId: "utopia", shootStart: a, shootEnd: z, days });
  ok(A.headerParts(pr).some(x => x.plain === "- Shoot: 03–04.12, 10.12.26 // 3 shoot days total") && /3–4\.12<\/span>, <span class="nw">10\.12\.26/.test(A.datesBtnHtml(a, z, days)), "the document and the dates button show the days picked"); }
// --- Add Gear rows (Ofir 24.12, a row keeps its proportion to its text): the favorite and the globe after the name, Add at the row's end, the details under the name
{ const sig = find("utopia", /^ARRI Signature Prime T1\.8\/95mm/), h1 = A.rowHtml(p, A.ITEM.get(sig).it, ""), at = k => h1.indexOf(k);
  ok(/^<li class="item [^"]*has-link[^"]*"[^>]*>\s*<span class="info"><span class="nm-row"><span class="nm nm-btn"[^]*?<\/span><\/span><span class="tools"><button class="star"[^]*?<a class="ext"[^]*?<\/a><\/span><span class="specs"/.test(h1) && !h1.includes("ctl-sp") && /<\/span><\/span><span class="ctl">[\s\S]*<\/span><\/li>$/.test(h1), "a lens row: the name; its favorite and globe in their own column (Ofir 24.12); the details under it; Add at the row's end");
  const plain = [...A.ITEM].find(([id, e]) => e.h.id === "utopia" && !e.it.lens && !e.it.camera && !A.specsHtml(e.it, "", {}))[0], h2 = A.rowHtml(p, A.ITEM.get(plain).it, "");
  ok(/<span class="nm-row"><span class="nm nm-btn"[^]*?<\/span><\/span><span class="tools"><button class="star"[^]*?<span class="ext-gap" aria-hidden="true"><\/span><\/span><\/span><span class="ctl">/.test(h2.replace(/<a class="ext"[^]*?<\/a>/, '<span class="ext-gap" aria-hidden="true"></span>')) && !/class="specs"/.test(h2), "a row with no details: the name and its icons, then Add beside them"); }
const fitAll = [...A.ITEM.values()].filter(e => e.h.id === "fitussi"), utoAll = [...A.ITEM.values()].filter(e => e.h.id === "utopia" && !e.it.own);
console.log("links:", fitAll.filter(e => e.it.url).length + "/" + fitAll.length, "Fitussi,", utoAll.filter(e => e.it.url).length + "/" + utoAll.length, "Utopia");
ok(A.safeUrl("javascript:alert(1)") === "" && A.safeUrl("https://fitussi.co.il/product/מערכת/").startsWith("https://fitussi.co.il/product/%D7"), "only web links; Hebrew addresses encoded");
ok(!A.listText(p).includes("utopiacam.com") && !A.docxXml(p).includes("utopiacam.com"), "links stay out of the exports");
const oid = A.createOwnItem(U, { name: "My Rig", s: "support/rigs_stabilizers", url: "https://example.com/rig" });
ok(A.ITEM.get(oid).it.url === "https://example.com/rig", "your own item can carry a link");

// --- Follow Focus & Lens Control by product type
const ffU = U.categories.flatMap(c => c.subcategories).find(x => x.id === "follow_focus");
ok(ffU.groupBy === "type" && A.groupItems(ffU.items, ffU).map(g => g[0]).includes("Ultrasonic Distance Measurement"), "Follow Focus grouped by type: " + A.groupItems(ffU.items, ffU).map(g => g[0]).join(", "));
const tape = A.ITEM.get(find("utopia", /Cine Tape/));
ok(tape.s.id === "follow_focus" && A.grpOf(tape.it, tape.s) === "Ultrasonic Distance Measurement" && tape.it.sku && tape.it.url, "Cinetape under Ultrasonic Distance Measurement, SKU and link kept");
// --- empty folders
const gk = A.addFolder(U, ffU.key, "Spare Parts");
A.app.cat = "camera_accessories"; A.app.editCat = true; A.app.open.add(ffU.key); const ft2 = A.treeHtml(p, U); A.app.editCat = false; A.app.cat = "all";
ok(gk === ffU.key + "/Spare Parts" && ft2.includes("Empty folder. Drag items here."), "empty folder made inside a subcategory and shown in edit mode");
ok(A.addFolder(U, ffU.key, "spare parts") === gk, "same name is not made twice");
const ff4 = find("utopia", /Follow Focus FF-4/);
A.moveCatItem(U, ff4, gk);
ok(A.grpOf(A.ITEM.get(ff4).it, A.ITEM.get(ff4).s) === "Spare Parts", "item dragged into the folder");
A.moveGroup(U, gk, ffU.key, "Wireless Follow Focus", false);
ok(A.subGroupNames(U, U.categories.flatMap(c => c.subcategories).find(x => x.id === "follow_focus"))[0] === "Spare Parts", "folder dragged to the top");
A.deleteFolder(U, gk);
ok(A.grpOf(A.ITEM.get(ff4).it, A.ITEM.get(ff4).s) === "Mechanical Follow Focus", "deleting the folder sends its item back to Mechanical Follow Focus");
const sk2 = A.addFolder(U, "camera", "Rentals for B-cam", "camera");
ok(U.categories.find(c => c.id === "camera").subcategories.some(x => x.key === sk2 && x.name === "Rentals for B-cam"), "folder in a category is a subcategory");

// --- Wireless Follow Focus divided by manufacturer
const ffs = U.categories.flatMap(c => c.subcategories).find(x => x.id === "follow_focus");
ok(A.splitByBrand(U, ffs, "Wireless Follow Focus") && !A.splitByBrand(U, ffs, "Motors"), "Wireless Follow Focus is divided by manufacturer, other groups are not");
A.app.cat = "camera_accessories"; A.app.open.add(ffs.key + "/Wireless Follow Focus"); const wt = A.treeHtml(p, U);
const wpart = wt.slice(wt.indexOf('data-k="' + ffs.key + '/Wireless Follow Focus"'), wt.indexOf('data-k="' + ffs.key + '/Hand Units"'));
ok(/>Tilta<\/button><\/span><span class="sumr"><span class="cnt">4</.test(wpart) && />DJI<\/button>/.test(wpart), "manufacturer headings inside Wireless Follow Focus");
A.setBrandSplit(U, ffs.key + "/Motors", true);
ok(A.splitByBrand(U, ffs, "Motors"), "any group can be divided from its rename dialog");
A.setBrandSplit(U, ffs.key + "/Motors", false); A.app.cat = "all";

// --- manufacturers are editable
const bug = find("utopia", /Focus Bug/);
ok(A.setItemBrand(U, bug, "RT Motion") && A.ITEM.get(bug).it.brand === "RT Motion", "item moved under another manufacturer");
A.applyCatalog(); ok(A.ITEM.get(bug).it.brand === "RT Motion", "survives a rebuild");
const wk = "camera_accessories/follow_focus/Wireless Follow Focus";
ok(A.renameBrandInGroup(U, wk, "Teradek", "Teradek RT") === 2 && A.ITEM.get(find("utopia", /CTRL\.5/)).it.brand === "Teradek RT", "manufacturer heading renamed for its 2 items");
const mon = find("utopia", /^Sony PVM-A174$/);
A.saveCatItem(U, mon, { name: A.ITEM.get(mon).it.name, brand: "Sony Pro", s: A.ITEM.get(mon).s.key, g: "__brand", section: "display" });
ok(A.ITEM.get(mon).it.brand === "Sony Pro" && A.grpOf(A.ITEM.get(mon).it, A.ITEM.get(mon).s) === "Sony Pro", "Edit dialog: new manufacturer, and in Monitors the item follows it to its group");
A.app.cat = "camera_accessories"; A.app.editCat = true; const et3 = A.treeHtml(p, U); A.app.editCat = false; A.app.cat = "all";
ok(!/>Edited</.test(et3) && /data-act="rename-mfr"/.test(et3) && /class="mfr-head" data-act="mfr-toggle" data-k="[^"]*" data-drop=/.test(et3), "no Edited label; manufacturer headings take drops and have a rename pen");

// --- a hand unit asks for motors
console.log("Utopia motors:", A.motorsFor(U).map(e => e.it.name).join(", "));
console.log("Fitussi motors:", A.motorsFor(F).map(e => e.it.name).join(", "));
modals = [];
const hi5 = find("utopia", /Hi-5 Hand Unit/);
A.setQty(p, hi5, 1);
ok(modals.length === 1 && /Motors for ARRI Hi-5 Hand Unit/.test(modals[0]) && /cforce Mini Motor/.test(modals[0]) && /CLM-4/.test(modals[0]), "adding a Hi-5 asks which motors to add");
modals = []; A.setQty(p, hi5, 2); ok(modals.length === 0, "only asked when it's first added");
modals = []; A.setQty(pf, find("fitussi", /^ARRI WCU-4$/), 1); ok(modals.length === 1 && /ARRI cforce Mini/.test(modals[0]), "Fitussi WCU-4 asks too, with Fitussi's motors");
{ // motors already on the list (Ofir 21.12): not asked again; a saved or imported list asks once it is all in, and only with no motors
  const mot = A.motorsFor(U)[0].it.id, q1 = A.newProduction({ name: "M1", houseId: "utopia" });
  A.setQty(q1, mot, 2); modals = []; A.setQty(q1, hi5, 1);
  ok(modals.length === 0, "a hand unit on a list that has motors asks nothing");
  const q2 = A.newProduction({ name: "M2", houseId: "utopia" }); modals = [];
  A.applySavedList(q2, { items: [{ id: hi5, qty: 1 }, { id: mot, qty: 3 }] }, 1, "add");
  ok(modals.length === 0 && q2.items[mot] && q2.items[hi5], "an imported list with a hand unit and its motors (motors after it) asks nothing");
  const q3 = A.newProduction({ name: "M3", houseId: "utopia" }); modals = [];
  A.applySavedList(q3, { items: [{ id: hi5, qty: 1 }] }, 1, "add");
  ok(modals.length === 1 && /Motors for ARRI Hi-5/.test(modals[0]), "an imported list with a hand unit and no motors asks once, after it is in"); }

// --- Camera Accessories: one open list per subcategory, divided by manufacturer
const monS = U.categories.flatMap(c => c.subcategories).find(x => x.key === "display/monitors");
const lensS = U.categories.flatMap(c => c.subcategories).find(x => x.key === "lenses/cine_primes");
ok(A.isFlat(U, monS) && !A.isFlat(U, lensS) && !A.isFlat(U, ffs), "flat by manufacturer in Camera Accessories only (type folders stay)");
A.app.cat = "display"; A.app.open.add("display/monitors"); const mt = A.treeHtml(p, U);
const mpart = mt.slice(mt.indexOf('data-k="display/monitors"'), mt.indexOf('data-k="display/video_distribution"'));
ok(/class="items flat"/.test(mpart) && />SmallHD<\/button>/.test(mpart) && !/details class="brand" data-k="display\/monitors\/SmallHD"/.test(mpart), "Monitors: SmallHD is a heading in one list, not a folder");
A.setFlat(U, "display/monitors", false);
const mt2 = A.treeHtml(p, U); ok(/details class="brand" data-k="display\/monitors\/SmallHD"/.test(mt2), "switched back to folders from the subcategory's dialog");
A.setFlat(U, "display/monitors", true); A.app.cat = "all";

// --- drag manufacturers
const MK = "display/monitors";
const before2 = A.brandsIn(U, MK);
A.moveBrand(U, MK, "SmallHD", MK, before2[0], false);
ok(A.brandsIn(U, MK)[0] === "SmallHD", "SmallHD dragged to the top of Monitors: " + A.brandsIn(U, MK).slice(0, 3).join(", "));
A.applyCatalog(); ok(A.brandsIn(U, MK)[0] === "SmallHD", "order survives a rebuild");
const nZ = A.brandsIn(U, MK).includes("Zacuto") ? U.categories.flatMap(c => c.subcategories).find(x => x.key === MK).items.filter(x => x.brand === "Zacuto").length : 0;
A.moveBrand(U, MK, "Zacuto", "support/rigs_stabilizers", null);
const rigs = U.categories.flatMap(c => c.subcategories).find(x => x.key === "support/rigs_stabilizers");
ok(nZ > 0 && rigs.items.filter(x => x.brand === "Zacuto").length === nZ && !A.brandsIn(U, MK).includes("Zacuto"), `Zacuto (${nZ} items) dragged into Rigs & Stabilizers`);
A.moveBrand(U, wk, "Tilta", wk, "ARRI", false);
ok(A.brandsIn(U, wk)[0] === "Tilta", "manufacturer reordered inside Wireless Follow Focus");

// --- close the manufacturers you rarely use
A.app.settings.closedBrands = { "display/monitors|Astro": true };
A.app.cat = "display"; const ct = A.treeHtml(p, U);
const astroAt = ct.indexOf('data-k="display/monitors|Astro"'), nextHead = ct.indexOf('class="mfr-head', astroAt + 10);
ok(astroAt > 0 && !ct.slice(astroAt, nextHead).includes('class="item'), "a closed manufacturer shows only its heading");
A.app.q = "astro"; ok(A.treeHtml(p, U).includes("Astro DM-3105"), "search still finds items under a closed manufacturer"); A.app.q = ""; A.app.cat = "all";
A.app.settings.closedBrands = {};

// --- remove items from the catalog
const zv1 = find("utopia", /^Sony ZV-1/);
A.removeCatItem(U, zv1);
ok(!A.ITEM.get(zv1) && !A.treeHtml(p, U).includes("ZV-1"), "removed item is gone from the catalog");
A.restoreCatItem(U, zv1); ok(!!A.ITEM.get(zv1), "and can be brought back");
// --- batteries by type, then manufacturer
const pw = U.categories.flatMap(c => c.subcategories).find(x => x.key === "power/power");
ok(pw.groupBy === "type" && A.groupItems(pw.items, pw)[0][0] === "V-Mount Batteries" && A.splitByBrand(U, pw, "V-Mount Batteries"), "Batteries, Chargers & Power by type, each divided by manufacturer");
const fx6b = A.newProduction({ name: "FX6 test", houseId: "utopia" }); A.setQty(fx6b, find("utopia", /^Sony PXW-FX6$/), 1);
ok(Object.values(fx6b.items).some(l => /150Wh/.test(l.name) && l.qty === 4), "FX6 still gets its 4 batteries");

// --- straight in a subcategory, no folder (Fitussi: the Clear filter under Clear & Protectors)
const clr = find("fitussi", /^Clear 4X5\.65/);
const clrSub = A.ITEM.get(clr).s;
ok(A.moveCatItem(F, clr, clrSub.key + "/__none") && A.grpOf(A.ITEM.get(clr).it, A.ITEM.get(clr).s) === "", "Clear filter dropped on Clear & Protectors sits in no folder");
A.app.cat = "filters"; A.app.open.add("filters"); A.app.open.add(clrSub.key); const ct2 = A.treeHtml(pf, F); A.app.cat = "all";
const cpart = ct2.slice(ct2.indexOf('data-k="' + clrSub.key + '"'));
ok(/class="items loose"/.test(cpart) && !/data-k="[^"]*\/Clear"/.test(cpart.slice(0, 3000)), "listed straight under the heading; the empty Clear folder is gone");
A.applyCatalog(); ok(A.grpOf(A.ITEM.get(clr).it, A.ITEM.get(clr).s) === "", "survives a rebuild");

// --- category colors
const cam = U.categories.find(c => c.id === "camera");
ok(A.catTape(cam) === "var(--pal-red)", "Cameras starts on its red tape");
A.setCatColor(cam, "teal");
ok(A.catTape(cam) === "var(--pal-teal)" && A.app.settings.catColors.camera === "teal", "Cameras recolored teal");
A.app.cat = "camera"; const tt = A.treeHtml(A.newProduction({ name: "c", houseId: "utopia" }), U); A.app.cat = "all";
ok(tt.includes('style="--tape: var(--pal-teal)"'), "the catalog heading uses the new color");
ok(A.catTape(F.categories.find(c => c.id === "camera")) === "var(--pal-teal)", "same color at the other rental house");
const lp = A.newProduction({ name: "c2", houseId: "utopia" }); A.setQty(lp, find("utopia", /^ARRI Alexa Mini$/), 1);
ok(A.viewList(lp, U).includes('data-sec="camera" style="--tape: var(--pal-teal)"'), "the gear list Camera section follows its category");
A.setCatColor(cam, "#123abc"); ok(A.catTape(cam) === "#123abc", "any picked color works");
A.setCatColor(cam, "red"); ok(!("camera" in A.app.settings.catColors) && A.catTape(cam) === "var(--pal-red)", "picking the original color clears the change");
// --- exports: no rental house, compact top block in the user's colors
const xp = A.newProduction({ name: "Mizrahi", company: "Keshet", dp: "D", ac: "O", houseId: "utopia", prep: "2026-03-16", shootStart: "2026-03-17", shootEnd: "2026-03-17" });
A.setQty(xp, find("utopia", /^ARRI Alexa Mini$/), 1);
ok(!/Rental house|Utopia/.test(A.listText(xp)) && !/Rental house/.test(A.docxXml(xp)) && !/Rental house/.test(A.exportHtml(xp)), "rental house left out of text, Word and PDF");
A.app.settings.exportLayout = "table";
ok(/w:fill="FBE4D5"/.test(A.docxXml(xp)) && /w:fill="C5E0B3"/.test(A.docxXml(xp)), "Word, table layout: peach top block, green Camera label");
A.app.settings.exportLayout = "clean";
ok(/headerReference/.test(A.docxXml(xp)) && /<w:pBdr>/.test(A.docxXml(xp)) && !/w:fill="FBE4D5"/.test(A.docxXml(xp)) && /class="cl-sh">Camera</.test(A.exportHtml(xp)) && /class="cl-q">\d+ x</.test(A.exportHtml(xp)), "clean layout (default): page header, ruled section headings, \"1 x\" rows");
ok(A.headerParts(xp)[0].big && A.headerParts(xp)[0].segs.length === 2, "production line is the large one");
// --- favorites by category
const fvp = A.newProduction({ name: "fav", houseId: "utopia" });
const fids = [find("utopia", /^ARRI Alexa Mini$/), find("utopia", /SmallHD 703/)];
for (const id of fids) if (!A.app.settings.favorites[id]) A.toggleFav(id, { name: A.ITEM.get(id).it.name, section: A.ITEM.get(id).it.section });
const fh = A.viewFavorites(fvp, U);
ok(fh.indexOf('class="fav-cat"') >= 0 && fh.indexOf(">Cameras<") < fh.indexOf(">Display<") && /class="fav-head">Monitors/.test(fh), "favorites open by category, with subcategory headings");

// --- lens specs read from the catalog (the old finder is gone, 29.12; Find a lens has its own tests)
const spOf = re => { const e = A.ITEM.get(find("utopia", re)); return A.lensSpec(e.it, e.s.id); };
ok(spOf(/^Zeiss Ultra Prime T1\.9 Lens Set$/).focals.includes(50) && spOf(/^Zeiss Ultra Prime T1\.9 Lens Set$/).set, "a set lists its focal lengths");
ok(String(spOf(/^Sony Prime 50mm F1\.2/).stop) === "1.2,1.2" && spOf(/^Sony Prime 50mm F1\.2/).label === "f/1.2", "stop read from the name when the specs have none (a still lens in f/)");
ok(spOf(/Angenieux EZ-2 15-40mm/).zoom, "zooms keep their range");
const cp3 = spOf(/^Zeiss Compact Prime CP\.3 XD/);
ok(cp3.per.map(x => x.f + " " + x.label).join(", ") === "18 T2.9, 25 T2.1, 35 T2.1, 50 T2.1, 85 T2.1", "CP.3 XD set lens by lens");
ok(spOf(/^Zeiss 50mm Macro Compact Prime/).mounts.join("/") === "PL/EF/E" && spOf(/^ARRI Signature Prime T1\.8\/95mm/).mounts.join() === "LPL" && spOf(/^Sony FE 50mm f\/1\.8/).mounts.join() === "E", "mounts read from the name");
ok(spOf(/^Cooke S4i T2\/65mm$/).mounts.join() === "PL", "a cine lens with no mount in its name counts as PL");
ok(JSON.stringify(A.parseLensQuery("50mm t1.9")) === '{"f":"50","t":"1.9"}' && A.parseLensQuery("alexa") === null, "a search like 50mm t1.9 is recognised");
A.app.q = "50mm t1.9"; ok(/class="f-banner"/.test(A.treeHtml(A.newProduction({ name: "b", houseId: "utopia" }), U)), "the search offers the finder"); A.app.q = "";

// --- item rows: no SKU in the catalog (only in the gear list), globe link, short lens names
const rp = A.newProduction({ name: "rows", houseId: "utopia" });
A.app.cat = "lenses"; A.app.open.add("lenses"); A.app.open.add("lenses/cine_sets"); const ltr = A.treeHtml(rp, U); A.app.cat = "all";
ok(!/class="sku"/.test(ltr), "no SKU on catalog rows");
ok(/>Zeiss Compact Prime CP\.3 XD[\s\u00a0]Set</.test(ltr) && !/>Zeiss Compact Prime CP\.3 XD Lens Set PL-Mount</.test(ltr), "lens rows use the short name");
A.app.q = "lns-"; ok(/class="sku"><mark>/.test(A.treeHtml(rp, U)), "searching a SKU shows it"); A.app.q = "";
A.setQty(rp, find("utopia", /^Zeiss Compact Prime CP\.3 XD/), 1);
ok(!/class="sku"/.test(A.viewList(rp, U)) && !/l-meta"><span>Cameras/.test(A.viewList(rp, U)), "the Cam list shows no SKU and no category path");
ok(/<circle cx="12" cy="12" r="9"\/>/.test(ltr), "product link is a globe");

// --- the starting catalog: the owner's edits, nothing personal
ok(FRESH.catalog && FRESH.catalog.utopia && Object.keys(FRESH.catalog.utopia.newItems || []).length > 0, "a first open starts from the owner's edited Utopia catalog");
ok(!Object.keys(FRESH.notes || {}).length && !Object.keys(FRESH.favorites || {}).length, "the owner's notes and favorites are not part of it");
ok(!/notes|favorites|rules/.test(Object.keys(A.STARTER).join()), "starter holds only catalog, closed manufacturers and colors");

// --- batch 2: shoot days without Fridays and Saturdays, a day switched by hand, an old typed count
ok(A.countShootDays("2026-11-11", "2026-11-18", {}) === 6, "11.11–18.11: 6 shoot days (Fri and Sat off)");
ok(A.countShootDays("2026-11-11", "2026-11-18", { "2026-11-13": 1 }) === 7, "Friday switched on: 7");
ok(A.countShootDays("2026-11-11", "2026-11-18", { "2026-11-16": 0 }) === 5, "a Monday switched off: 5");
ok(A.shootDays({ shootStart: "2026-11-11", shootEnd: "2026-11-18", shootDays: "9" }) === 9, "an old list's typed count is kept");
ok(A.shootDays({ shootStart: "2026-11-11", shootEnd: "2026-11-18", days: {} }) === 6, "a new list counts from the dates");
ok(A.newProduction({}).houseId === "", "no rental house chosen by default");
// --- card reader with the cards
const rdr = Object.entries(p.items).find(([id]) => A.ITEM.get(id)?.s.id === "card_readers" && /CFast/.test(A.ITEM.get(id).it.name));
ok(rdr && rdr[1].qty === 1 && /CFast/.test(rdr[1].autoWhy || ""), `a CFast reader comes with the CFast cards (${rdr && rdr[1].name})`);
// --- production header and Cam list
A.app.pid = p.id; A.app.view = "production"; A.app.tab = "list";
const vp = A.viewProduction();
ok(/data-act="preview"/.test(vp) && /class="btn primary sm ph-export"[^>]*>Preview &amp; export</.test(vp) && !/data-act="dup"/.test(vp) && !/>Details</.test(vp) && !/data-act="copy"/.test(vp), "header: Preview & export at the top; no Details, Duplicate or Copy text");
ok(/class="ph-name"/.test(vp) && !/data-act="pinfo"/.test(vp) && !/class="pinfo/.test(vp) && /Camera List/.test(vp), "header: name and a slim dates bar, no Info panel; tab named Camera List");
ok(/id="lq"/.test(vp) && /data-act="sec-toggle"/.test(vp) && /data-act="sec-all"/.test(vp) && !/Wireless video/.test(vp), "Cam list: search, sections that close, no wireless box");
const vf = A.viewForm();
ok(!/e\.g\./.test(vf) && /data-act="cal-open"/.test(vf) && !/aria-pressed="true"/.test(vf) && !/name="shootDays" type="number"/.test(vf), "new production form: no e.g., dates in one calendar, no house picked, no typed day count");
// --- duplicate a production
const cp = A.copyProduction(p, { name: "Copy" });
ok(cp.id !== p.id && cp.name === "Copy" && Object.keys(cp.items).length === Object.keys(p.items).length, "a duplicate copies every item under a new id");
// --- typed into the Cam list: found in the catalog, or a guessed home
ok(A.catalogGuess(U, "ARRI Alexa Mini", "camera").match === mini, "an exact catalog name is the catalog item");
const gHat = A.catalogGuess(U, "Sachtler Hi Hat 100mm bowl", "support");
ok(gHat.sub && /tripod/i.test(gHat.sub.key), `a hi hat goes to ${gHat.sub && gHat.sub.key} (sure: ${gHat.sure})`);
ok(A.catalogGuess(U, "Magliner Pro", "zzz").none, "a section with nothing in the catalog: just a list line");
// --- lenses by format, then manufacturer
const cp1 = U.categories.find(c => c.id === "lenses").subcategories.find(s => s.id === "cine_primes");
const lf = A.lensFormats(A.groupItems(cp1.items, cp1), cp1);
ok(lf && lf.covs[0].cov === "FF" && lf.covs.some(x => x.cov === "S35"), `Cine Primes split by format: ${lf && lf.covs.map(x => x.cov + " " + x.its.length).join(", ")}`);
A.app.cat = "lenses"; A.app.editCat = false; A.app.open.add("lenses/cine_primes");
const tl = A.treeHtml(A.newProduction({ name: "l", houseId: "utopia" }), U);
ok(/class="brand fmt" data-k="lenses\/cine_primes#FF"/.test(tl) && /data-act="deep-all"/.test(tl), "the tree shows format folders and an Open all arrow");
A.app.cat = "all";
// --- duplicate a catalog item: an own copy right after it
const camRow = find("utopia", /^ARRI Alexa Mini$/), nd = A.duplicateCatItem(U, camRow);
ok(nd && A.ITEM.get(nd).it.own && A.ITEM.get(nd).s === A.ITEM.get(camRow).s && A.ITEM.get(nd).s.items.indexOf(A.ITEM.get(nd).it) === A.ITEM.get(camRow).s.items.indexOf(A.ITEM.get(camRow).it) + 1, "a duplicated catalog item sits right under the original");

// --- batch 3: real shoot days, renames kept, your details, settings
const tr = A.shootTrim("2026-11-11", "2026-11-21", { "2026-11-11": 0 });
ok(tr.a === "2026-11-12" && tr.b === "2026-11-19", `range trimmed to the real shoot days: ${tr.a} – ${tr.b}`);
const rn = find("utopia", /^ARRI Alexa Mini$/), rp2 = A.newProduction({ name: "rn", houseId: "utopia" }); A.app.productions.push(rp2); A.setQty(rp2, rn, 1);
ok(A.renameCatItem(U, rn, "Alexa Mini (body)") && A.ITEM.get(rn).it.name === "Alexa Mini (body)", "a line rename goes into the catalog");
A.syncLineNames(rn, "ARRI Alexa Mini", "Alexa Mini (body)");
ok(rp2.items[rn].name === "Alexa Mini (body)", "other lists that used the old name follow");
A.renameCatItem(U, rn, "ARRI Alexa Mini"); A.syncLineNames(rn, "Alexa Mini (body)", "ARRI Alexa Mini");
A.app.settings.me = { name: "Ofir K", phone: "050" }; A.app.formFor = null; A.app.dupFrom = null;
ok(/value="Ofir K"/.test(A.viewForm()) && /value="050"/.test(A.viewForm()), "a new production starts with your name and phone");
const vset = A.viewSettings();
ok(/id="meForm"/.test(vset) && /data-act="me-toggle"/.test(vset) && !/name="theme"/.test(vset) && !/name="haptics"/.test(vset) && !/name="readers"/.test(vset) && !/data-act="rule-new"/.test(vset) && /data-act="rule-new"/.test(A.viewRules(A.app.rulesTo = "pkg")) && !/Add a battery rule/.test(vset), "settings: your details (fold away); packages moved to their own page; no theme, vibration or reader switches (theme and share are up top)");
// --- your own defaults: when you add X, N x Y come with it, following X's quantity
const plate = find("utopia", /V-Mount Battery Plate|V-Mount Plate/i), dp = A.newProduction({ name: "d", houseId: "utopia" }); A.app.productions.push(dp);
const keepRules = A.app.settings.rules; A.app.settings.rules = [{ id: "r-x", kind: "item", house: "utopia", when: mini, add: plate, qty: 2 }];
A.setQty(dp, mini, 1); ok(dp.items[plate] && dp.items[plate].qty === 2 && dp.items[plate].auto === 2, `adding the camera brings 2x ${A.ITEM.get(plate).it.name}`);
A.setQty(dp, mini, 3); ok(dp.items[plate].qty === 6, "and follows its quantity (3 cameras -> 6)");
A.setQty(dp, plate, 7); A.setQty(dp, mini, 0); ok(dp.items[plate] && dp.items[plate].qty === 1, "extras you added by hand stay when the camera goes");
A.app.settings.rules = keepRules;
ok(/PAGE/.test(A.docxHeaderClean(xp)) && /SECTIONPAGES/.test(A.docxHeaderClean(xp)) && /Page /.test(A.docxHeaderClean(xp)) && /Camera List/.test(A.docxHeaderClean(xp)), "Word page header: Page n of N (the unit's own pages) and Camera List");

// --- batch 5: two versions of one rental item, title and unit on the list
const ezS = "utopia:angenieux-ez-2-15-40mm-t2-super35-22-60mm-t3-full-frame-pl-e-ef-mount", ezF = ezS + "-ff";
ok(A.ITEM.get(ezS) && A.ITEM.get(ezF) && A.ITEM.get(ezS).it.lens.coverage === "S35" && A.ITEM.get(ezF).it.lens.coverage === "FF" && /22-60mm T3 Full-Frame/.test(A.ITEM.get(ezF).it.name), "Angenieux EZ-2 listed as S35 and as FF");
ok(A.lensSpec(A.ITEM.get(ezF).it, "cine_zooms").zoom[0] === 22 && A.lensSpec(A.ITEM.get(ezF).it, "cine_zooms").zoom[1] === 60 && A.lensSpec(A.ITEM.get(ezF).it, "cine_zooms").cov === "FF", "the FF version reads as a 22–60 FF zoom");
const f22 = "utopia:cartoni-focus-22-fluid-head-150-100mm";
ok(A.ITEM.get(f22).it.name === "Cartoni Focus 22 Fluid Head 100mm" && A.ITEM.get(f22 + "-150mm").it.name === "Cartoni Focus 22 Fluid Head 150mm" && A.ITEM.get(f22 + "-150mm").it.sku === "POD-F22", "Cartoni Focus 22 listed with a 100mm and a 150mm bowl");
// --- a production with a 2nd Unit: two lists; each list names its unit and shows the other unit's crew on the same lines, quieter
const mu = A.newProduction({ name: "מזרחי", company: "Keshet", dp: "Daniel", ac: "Ofir", acPhone: "050", houseId: "utopia", notes: "איסוף ביום ראשון", notesBold: true, notesSize: "l" });
const su = A.newProduction({ name: "מזרחי", company: "Keshet", dp: "Yossi", ac: "Dana", houseId: "utopia", unit: "2nd Unit", mainOf: mu.id });
mu.unit2 = su.id; mu.unit = "Main Unit"; A.app.productions.push(mu, su); A.setQty(mu, mini, 1); A.setQty(su, mini, 1);
const hs = A.exportHtml(su);
ok(/<div class="cl-crew"><div class="cl-col"><div class="cl-ch">2nd Unit<\/div><div class="cl-i"><b>DP:<\/b> <bdi>Yossi<\/bdi>.*<div class="cl-col cl-dim"><div class="cl-ch">Main Unit<\/div><div class="cl-i"><b>DP:<\/b> <bdi>Daniel/s.test(hs) && />2nd Unit<\/div><\/div>\s*<div style="font-size:18px/.test(hs.replace(/\n/g, " ")) || /text-transform:uppercase;margin-top:3px">2nd Unit</.test(hs), "2nd Unit list: two crew columns, 2nd Unit (left, in full) and Main Unit (right, quieter); 2nd Unit under the name");
ok(!/class="cl-crew"/.test(A.exportHtml(mu)) && /<b>DP<\/b><span class="v"><bdi>Daniel/.test(A.exportHtml(mu)) && !/Yossi/.test(A.exportHtml(mu)) && /margin-top:3px">Main Unit</.test(A.exportHtml(mu)), "main list: only the Main Unit's crew, 'Main Unit' under the name");
ok(/<div style="font-size:18px;line-height:1.2;white-space:nowrap;text-align:center">Camera List<\/div>/.test(A.exportHtml(mu)) && /color:#8a8a8a;white-space:nowrap">\d+\.\d+\.\d\d · \d\d:\d\d<br>Version \d+</.test(A.exportHtml(mu)), "top of the list: Camera List centered, the save time, then the version, together at the top left");
ok(/cl-notes"><div dir="auto" style="font-size:12px"><span style="font-size:14.5px"><b>איסוף/.test(A.exportHtml(mu)) && !/class="cl-nt"/.test(A.exportHtml(mu)), "notes at the bottom of the details, bold and large (an older note, its whole-note size and bold)");
ok(/<w:rtl\/>/.test(A.docxXml(mu)) && /<w:bidi\/>/.test(A.docxXml(mu)) && /w:jc w:val="center"/.test(A.docxXml(mu)), "Word: centered details, Hebrew written right to left");
ok(!/viewHome/.test("") && !A.viewHome().includes(`data-id="${su.id}"`) && A.viewHome().includes("pc-units"), "the home screen shows the production once, grouped with a line per unit");
const dcp = A.dupWithUnit(mu, { name: "copy" }); ok(dcp.unit2 && A.app.productions.find(x => x.id === dcp.unit2).mainOf === dcp.id && Object.keys(A.app.productions.find(x => x.id === dcp.unit2).items).length > 0, "duplicating copies the 2nd Unit too");
const nBefore = A.app.productions.length; A.deleteProductions([dcp.id]); ok(A.app.productions.length === nBefore - 2, "deleting a production deletes its 2nd Unit");
A.app.settings.docTitle = "Equipment List"; const up2 = A.newProduction({ name: "x", houseId: "utopia" }); A.setQty(up2, mini, 1);
ok(/Equipment List/.test(A.exportHtml(up2)), "the title from Settings when the production has none"); A.app.settings.docTitle = "";
// --- the list's version number: counted when a changed list is saved; the same list saved again keeps its number
const vlist = A.newProduction({ name: "ver", houseId: "utopia" }); A.app.productions.push(vlist); A.setQty(vlist, mini, 1);
ok(A.docVer(vlist) === 1 && /Version 1</.test(A.exportHtml(vlist)) && / v1$/.test(A.fileBase(vlist)), "a new list is version 1 (on the page and in the file name)");
A.commitVer(vlist); ok(A.docVer(vlist) === 1, "saving it keeps 1");
A.commitVer(vlist); ok(vlist.docVer === 1, "saving the same list again (PDF after Word) keeps 1");
A.setQty(vlist, mini, 2); ok(A.docVer(vlist) === 2 && /VERSION 2/.test(A.listText(vlist)), "a change makes the next save version 2");
A.setQty(vlist, mini, 1); ok(A.docVer(vlist) === 1, "undoing the change goes back to 1");
A.setQty(vlist, mini, 2); A.commitVer(vlist); vlist.notes = "pickup sunday"; ok(A.docVer(vlist) === 3, "saved as 2, then a note: the next is 3");
ok(/Version \d/.test(A.docxHeaderClean(vlist)), "the Word header shows the version");
const vset3 = A.viewSettings(); ok(!/data-settitle/.test(vset3) && !/cat-reset-all/.test(vset3) && !/data-act="share-app"/.test(vset3) && /id="shareBtn"[^>]*data-act="share-app"/.test(builtHtml) && /id="themeBtn"[^>]*data-act="theme"/.test(builtHtml), "settings: no title field, no undo-all; share and theme are buttons up top");
// --- doesn't work together: ARRI Amira + cforce mini -> cforce mini RF
const amira = "utopia:arri-amira-premium", cfm = "utopia:arri-cforce-mini-motor", cfrf = "utopia:arri-cforce-mini-rf-motor";
A.app.settings.clashes = [{ id: "x-1", house: "utopia", a: [amira], b: [cfm], swap: cfrf, why: "No radio inside the camera" }];
const clp = A.newProduction({ name: "clash", houseId: "utopia" }); A.app.productions.push(clp);
A.setQty(clp, amira, 1); modals = []; A.setQty(clp, cfm, 2); clp.items[cfm].note = "focus + iris";
ok(/Doesn't work together/.test(modals.join("")) && /Swap for ARRI cforce Mini RF Motor/.test(modals.join("")) && /No radio inside/.test(modals.join("")), "adding a cforce mini to an Amira list says why, and offers the RF one");
ok(A.clashIssues(clp).length === 1 && /Doesn't work together/.test(A.viewList(clp, A.app.productions.length && { name: "Utopia" })), "the list shows it too, until you choose");
A.clashSwap(clp, "x-1"); ok(!clp.items[cfm] && clp.items[cfrf] && clp.items[cfrf].qty === 2 && clp.items[cfrf].note === "focus + iris" && !A.clashIssues(clp).length, "swap: 2x cforce mini RF in its place, with its note");
const clp2 = A.newProduction({ name: "clash2", houseId: "utopia" }); A.app.productions.push(clp2); A.setQty(clp2, amira, 1); A.setQty(clp2, cfm, 1);
clp2.clashOk = { "x-1": true }; ok(!A.clashIssues(clp2).length, "keep both: no more warning");
A.setQty(clp2, cfm, 0); ok(!clp2.clashOk["x-1"], "the cforce mini goes: keep-both is forgotten"); A.setQty(clp2, cfm, 1); ok(A.clashIssues(clp2).length === 1, "and adding it again warns again");
A.clashDrop(clp2, "x-1"); ok(!clp2.items[cfm] && clp2.items[amira], "no swap item: remove the one that doesn't work");
ok(/data-act="clash-new"/.test(A.viewRules(A.app.rulesTo = "clash")) && /doesn't work with <b>ARRI cforce Mini Motor/.test(A.viewRules(A.app.rulesTo = "clash")) && /Use instead: <b>ARRI cforce Mini RF Motor/.test(A.viewRules(A.app.rulesTo = "clash")), "the Packages & rules page lists the rule");
A.applyDefaults(clp2); ok(true, "defaults still run with rules of the new kind around");
modals = []; A.ruleDialog(); ok(/New package/.test(modals.join("")) && /Comes with<\/legend>.*<label for="rd-q-add0">Quantity<\/label>.*data-act="pk-more"/s.test(modals.join("")) && !/How many/.test(modals.join("")), "new package: Quantity with each item, and + Another item");
A.app.settings.clashes = [];
// --- undo: a line taken off, a production deleted
const undoP = A.newProduction({ name: "undo", houseId: "utopia" }); A.app.productions.push(undoP); A.setQty(undoP, mini, 2); undoP.items[mini].note = "keep me";
A.setQty(undoP, mini, 0); ok(!undoP.items[mini] && typeof A.getUndo() === "function", "taking a line to 0 offers Undo");
A.getUndo()(); ok(undoP.items[mini] && undoP.items[mini].qty === 2 && undoP.items[mini].note === "keep me", "Undo puts the line back, with its quantity and note");
const ordBefore = A.app.productions.map(x => x.id), undoProd = A.snapProds([undoP.id]); A.deleteProductions([undoP.id]); ok(!A.app.productions.some(x => x.id === undoP.id), "deleted");
undoProd(); ok(JSON.stringify(A.app.productions.map(x => x.id)) === JSON.stringify(ordBefore), "Undo brings the production back, in its place");
A.app.view = "production"; A.app.pid = undoP.id; const vlist2 = A.viewList(undoP, { name: "Utopia" });
ok(!/data-act="rename-sec" data-k="camera"/.test(vlist2), "the Camera List's own section titles can't be renamed");
// --- the app's starting catalog: the one Ofir saved on 6.11.26 (his order, his categories, the items he added)
{ const u = realStarter.catalog.utopia, names = (u.newItems || []).map(x => x.name), cats = (u.cats || []).map(c => c.name);
  ok(["Grip", "AKS", "Display"].every(c => cats.includes(c)) && ["Danna Dolly", "Orca bag 132", "Mafer", "ARRI LMB 4x5 Matte Box"].every(n => names.includes(n)) && u.subMoves["camera_accessories/monitors"] === u.cats.find(c => c.name === "Display").id,
    "starting catalog: Grip, AKS and Display; the added items; monitors under Display"); }

// --- Camera Accessories by what they're for
{ const H = A.houseById("utopia"), sub = id => H.categories.flatMap(c => c.subcategories).find(s => s.id === id);
  const gen = sub("general"), grp = (s, re) => { const it = s.items.find(i => re.test(i.name)); return it ? A.grpOf(it, s) : null; };
  ok(gen.groupBy === "type" && grp(gen, /MacBook Pro/) === "Laptops & Tablets" && grp(gen, /GoPro Max Lens/) === "GoPro & Action Cams" && !gen.items.some(i => /Clapper/.test(i.name)) && sub("slates").items.some(i => /Clapper/.test(i.name)), "General: Laptops & Tablets, GoPro & Action Cams; the clappers in AKS (Ofir 21.12)");
  ok(grp(sub("rigs_stabilizers"), /RS 4 Pro/) === "Gimbals" && grp(sub("rigs_stabilizers"), /Easyrig Vario 5$/) === "Easyrig & Support Vests" && grp(sub("tripods"), /Baby Legs 100mm/) === "Baby Legs" && grp(sub("car_mounts"), /Androokie Pro Magnet Kit #1/) === "Magnet Mounts", "rigs, tripods and car mounts by function");
  const rcu = gen.items.find(i => /RCU-4/.test(i.name)); ok(!rcu || A.grpOf(rcu, gen) !== "ARRI", "an item once filed under a manufacturer doesn't leave a stray maker folder"); }

// --- the first open, and the home page
{ const keep = { s: A.app.settings, p: A.app.productions, v: A.app.view };
  A.app.productions = []; A.app.settings = JSON.parse(JSON.stringify(FRESH)); delete A.app.settings.me; delete A.app.settings.welcomed;
  ok(A.needsWelcome() && /What's your name\?/.test(A.viewWelcome()) && /type="submit">Get started</.test(A.viewWelcome()), "a first open: what the app does, and your name");
  A.app.settings.me = { name: "Ofir Karl" }; ok(!A.needsWelcome(), "with a name, the welcome doesn't come back");
  // an account for everyone (Ofir, 20.12): with the Firebase connection, the way in is signing in, never a name alone
  { const kc = global.window.AC_CONFIG, ka = global.window.AC_AUTH; global.window.AC_CONFIG = { firebase: {} }; let who = null; global.window.AC_AUTH = { user: () => who, emailIn() {} };
    const w = A.viewWelcome();
    ok(A.needSignIn() && A.needsWelcome() && /Sign in to start/.test(w) && /data-act="acct-google" data-ask="1">Continue with Google/.test(w) && /data-act="acct-in" data-mail="1" data-ask="1">Continue with email/.test(w) && /data-act="privacy">Privacy</.test(w) && !/Get started|id="wl-name"/.test(w) && /class="wl-name">AC CamList</.test(w), "sign-in on: the welcome is Google or email, and Privacy; no name-only way in");
    A.app.productions = [{ id: "g1", items: {} }, { id: "g2", items: {} }];
    ok(/Sign in to go on/.test(A.viewWelcome()) && /Your 2 lists come with you/.test(A.viewWelcome()), "a guest from before: sign in to go on, the lists come along");
    ok(!/Delete my account/.test(A.viewPrivacy()) && /Tel Aviv/.test(A.viewPrivacy()) && /never what is in your lists/.test(A.viewPrivacy()), "privacy: what, where, who; no delete while not signed in");
    who = { name: "N", email: "n@x.y" };
    ok(!A.needSignIn() && !A.needsWelcome() && A.signedIn(), "signed in: straight into the app");
    ok(/data-act="acct-del">Delete my account</.test(A.viewPrivacy()) && /data-act="acct-del">Delete my account</.test(A.viewSettings()) && /data-act="privacy">Privacy/.test(A.viewSettings()) && /Removes your lists, settings, forms and numbers[^<]*and the account itself\. It can't be undone\./.test(A.viewPrivacy()), "signed in: Delete my account in Settings and on the Privacy page, which says lists, settings, forms, numbers and the account go, for good");
    who = null; ok(A.needSignIn() && !A.signedIn(), "signed out: the sign-in screen again");
    who = { name: "", email: "noa@x.y", verified: false };
    const mw = A.viewWelcome();
    ok(A.needSignIn() && !A.signedIn() && A.mailPending() === "noa@x.y" && /Check your email/.test(mw) && /noa@x\.y/.test(mw) && /data-act="mail-resend"/.test(mw) && /data-act="mail-other"/.test(mw) && !/acct-google/.test(mw), "an email account not yet confirmed: Check your email, send again or another address; the app stays shut");
    ok((mw.match(/class="vs" aria-hidden="true"/g) || []).length === 3 && /id="mailSay"/.test(mw), "Check your email: every message it can show is laid under the line unseen, so nothing moves");
    ok(/class="wl-mark"/.test(mw) && /class="wl-mark"/.test(A.viewWelcome.call(null)), "the welcome's color bars carry the app's mark");
    who = { name: "", email: "noa@x.y", verified: true }; ok(!A.needSignIn() && A.signedIn() && A.mailPending() === null, "once confirmed: into the app");
    who = null;
    A.app.productions = []; global.window.AC_CONFIG = kc; global.window.AC_AUTH = ka; }
  A.app.justWelcomed = true; ok(/Nice to meet you, <bdi>Ofir<\/bdi>/.test(A.greetHtml()), "right after: nice to meet you, by first name"); A.app.justWelcomed = false;
  ok(/>(Good (morning|afternoon|evening)|Working late), <bdi>Ofir<\/bdi></.test(A.greetHtml()) && /class="gr-date"/.test(A.greetHtml()), "home: the date, and hello by first name");
  A.app.view = "settings"; A.uiSave(); ok(JSON.parse(store["accam-ui-v1"]).view === "home" && JSON.parse(store["accam-ui-v1"]).at > 0, "the app never reopens on Settings");
  const hp = A.newProduction({ name: "home card", houseId: "fitussi", prep: "2099-01-01" }); A.app.productions.push(hp);
  ok(/class="pc-status soon">Prep in \d+ days</.test(A.viewHome()) && /class="pc-house" data-house="fitussi">/.test(A.viewHome()) && /Productions <span class="num">1</.test(A.viewHome()), "a production card: its status and its rental house's color");
  A.app.settings = keep.s; A.app.productions = keep.p; A.app.view = keep.v; }

// --- the Media tab: a camera's card, its format, how long a card lasts, and the cards on the list
{ const keepRules = A.app.settings.rules; A.app.settings.rules = [];
  const pc = A.newProduction({ name: "Cards", houseId: "utopia" }); A.app.productions.push(pc);
  const a35 = find("utopia", /^ARRI Alexa 35$/), cdx1 = find("utopia", /Codex Compact Drive 1TB/), cdx2 = find("utopia", /Codex Compact Drive 2TB/);
  A.setQty(pc, a35, 2);
  ok(Object.keys(pc.items).length === 1, "adding a camera adds no cards by itself");
  const l = pc.items[a35], e = A.ITEM.get(a35);
  A.recEnsure(l, e, pc);
  ok(l.rec.card === cdx1 && l.rec.codec === "ARRIRAW", "the Media tab starts an Alexa 35 on a Codex 1TB, in ARRIRAW");
  l.rec = { card: cdx1, codec: "ARRIRAW", mode: "4.6K 3:2 Open Gate", fps: 24 };
  ok(Math.floor(A.recResult(l, e).per / 60) === 28, "ARRIRAW 4.6K OG 24 fps on a 1TB drive: 28 min");
  l.rec.card = cdx2; ok(Math.floor(A.recResult(l, e).per / 60) === 56, "on a 2TB drive: 56 min");
  const html = A.mediaCamHtml(pc, a35);
  const tile = k => new RegExp(`data-act="mc-open" data-id="[^"]+" data-k="${k}"`);
  ok(tile("codec").test(html) && tile("fps").test(html) && tile("sensor").test(html) && tile("card").test(html) && /data-act="mq"/.test(html) && html.indexOf('data-k="card"') > html.indexOf('data-k="sensor"') && html.indexOf("mc-res") > html.indexOf('data-act="mq"'), "Media Calculator: the settings as tiles, then the card with how many, then the result");
  ok(/<span class="t-l">Per card<\/span><b>56 min<\/b><\/div><div><span class="t-l">Total<\/span>/.test(html) && !/class="mc-panel"/.test(html), "the result in two halves, per card and total; no choices open until a tile is tapped");
  ok(/<span class="t-l"><span>Media<\/span><\/span><span class="t-v(?: vs"><span|")>Codex Compact Drive <span class="t-b">2TB<\/span><\/span>/.test(html) && A.cardLabel("Sony 1TB AXS S66 Memory Card", "Sony Venice 2") === "AXS S66 · 1TB" && A.cardLabel("SanDisk 64GB SD Card V90", "Sony ILME-FX3") === "SanDisk SD · 64GB V90", "the card without the camera's own make, its size apart: Codex Compact Drive 2TB");
  ok(/<span class="mc-step"><button [^>]*data-d="-1"[^>]*>−<\/button><b>\d+<\/b><button [^>]*data-d="1"[^>]*>\+<\/button><\/span>/.test(html), "how many cards: two plain round buttons around the number");
  ok(/data-k="codec"[^>]*><span class="t-l"><span>Codec<\/span><\/span><span class="t-v(?: vs"><span|")>ARRIRAW<\/span>[^]*?<\/button><div class="mc-tile info"><span class="t-l"><span>Color sampling<\/span><\/span><span class="t-v(?: vs"><span|")>RAW · 13-bit<\/span>/.test(html) && /data-k="fps"[^>]*><span class="t-l"><span>Frame rate<\/span><\/span><span class="t-v(?: vs"><span|")>24 fps<\/span>[^]*?<\/button><div class="mc-tile info"><span class="t-l"><span>Bit rate<\/span><\/span><span class="t-v(?: vs"><span|")>[\d,]+ Mbps<\/span>/.test(html), "Format beside Color sampling, Frame rate beside Bit rate");
  l.rec = { card: cdx1, codec: "ProRes 422 HQ", mode: "4K 16:9 → UHD", fps: 25 }; const hp = A.mediaCamHtml(pc, a35);
  ok(/<div class="mc-pair"><button [^>]*data-k="sensor"[^>]*><span class="t-l"><span>Sensor coverage<\/span><\/span><span class="t-v(?: vs"><span|")>4K 16:9<\/span>[^]*?<\/button><button [^>]*data-k="mode"[^>]*><span class="t-l"><span>File resolution<\/span><\/span><span class="t-v(?: vs"><span|")>3840×2160 <span class="t-b">UHD<\/span>/.test(hp), "Sensor (4K 16:9) beside Recording resolution (3840×2160, UHD), a menu here because 4K 16:9 records four sizes");
  A.setMcOpen({ id: a35, k: "sensor" }); const ho = A.mediaCamHtml(pc, a35); A.setMcOpen(null);
  const og = ho.indexOf('<div class="mc-grp">4K 16:9</div>'), og2 = ho.indexOf('<div class="mc-grp">', og + 5);
  ok(/class="mc-panel"/.test(ho) && !/mc-grp/.test(ho) && (ho.match(/data-k="sensor" data-v=/g) || []).length === 8 && /data-v="4.6K 16:9"[^>]*><span class="t-a">4.6K 16:9<\/span><\/button>/.test(ho) && /class="mc-opt on"[^>]*data-v="4K 16:9"/.test(ho), "the Sensor list: only the sensor areas, one line each, no headings");
  A.setMcOpen({ id: a35, k: "mode" }); const hm = A.mediaCamHtml(pc, a35); A.setMcOpen(null);
  ok((hm.match(/data-k="mode" data-v=/g) || []).length === 4 && /class="mc-opt on"[^>]*data-v="4K 16:9 → UHD"[^>]*><span class="t-a">UHD<\/span><span class="t-b">3840×2160<\/span>/.test(hm), "the Recording resolution list: the sizes this sensor area makes (4K, UHD, 2K, HD)");
  A.setMcOpen({ id: a35, k: "fps" }); ok(/<div class="mc-chips">/.test(A.mediaCamHtml(pc, a35)), "frame rates open as a grid of small buttons"); A.setMcOpen(null);
  { const t = JSON.parse(JSON.stringify(l.rec)); A.recSet(l, e, pc, "fps", "120"); A.recSet(l, e, pc, "mode", "4K 16:9 → UHD"); ok(l.rec.mode === "4K 16:9 → UHD" && l.rec.fps <= 120, "choosing a value sets it on the camera's line"); l.rec = t; }
  l.rec = { card: cdx2, codec: "ARRIRAW", mode: "4.6K 3:2 Open Gate", fps: 24 };
  A.setQty(pc, cdx2, 8); ok(/<b>8<\/b>/.test(A.mediaCamHtml(pc, a35)) && /<span class="t-l">Total<\/span><b>7 h 28 min<\/b>/.test(A.mediaCamHtml(pc, a35)), "with 8 on the list: how long they record together");
  ok(/No cameras on this list yet/.test(A.viewMedia(A.newProduction({ name: "x", houseId: "utopia" }), A.houseById("utopia"))), "the Media tab with no camera says what to do");
  const lf = find("utopia", /^ARRI Alexa Mini LF$/); A.setQty(pc, lf, 1); const ll = pc.items[lf]; ll.rec = { card: cdx1, codec: "ProRes 4444", mode: "3.8K LF 16:9 → UHD", fps: 24 };
  ok(Math.floor(A.recResult(ll, A.ITEM.get(lf)).per / 60) === 121, "Mini LF ProRes 4444 UHD 24 fps: 2 h 1 min on 1TB, as ARRI's sheet says");
  const v2 = find("utopia", /^Sony Venice 2/), axs = find("utopia", /1TB AXS S66/);
  A.setQty(pc, v2, 1); const lv = pc.items[v2]; lv.rec = { card: axs, codec: "X-OCN LT", mode: "FF 8.6K 3:2", fps: 24 };
  const mv = Math.floor(A.recResult(lv, A.ITEM.get(v2)).per / 60);
  ok(mv >= 57 && mv <= 58, `VENICE 2 X-OCN LT 8.6K 3:2 24 fps on AXS 1TB: about 58 min, as Sony's table (${mv})`);
  const gopro = find("utopia", /GoPro HERO13/); A.setQty(pc, gopro, 1); const lg = pc.items[gopro]; A.recEnsure(lg, A.ITEM.get(gopro), pc); lg.rec.mbps = 120;
  const rg = A.recResult(lg, A.ITEM.get(gopro)); ok(rg.card && Math.floor(rg.per / 60) === Math.floor(A.cardBytes(rg.card) / (120e6 / 8) / 60), "a typed data rate gives the card time too");
  ok(/<label class="mc-tile tap mc-inp"><span class="t-l">Bit rate<\/span><span class="t-v"><input [^>]*data-rec="mbps"[^>]*value="120"><i>Mbps<\/i>/.test(A.mediaCamHtml(pc, gopro)), "...and the Media tab asks for it, in a Bit rate tile");
  // a list from the short-lived auto cards: they stay, as ordinary lines
  const old = A.newProduction({ name: "Old", houseId: "utopia" }); A.app.productions.push(old);
  old.items[a35] = { ...A.lineFromCatalog(a35), qty: 1, cards: { id: cdx1, n: 4 } }; old.items[cdx1] = { ...A.lineFromCatalog(cdx1), qty: 4, auto: 4, autoWhy: "4 per ARRI Alexa 35" };
  A.applyDefaults(old); ok(old.items[cdx1] && old.items[cdx1].qty === 4 && !old.items[cdx1].auto && !old.items[a35].cards, "cards added with a camera earlier stay on the list as ordinary lines");
  A.app.settings.rules = keepRules; }

// --- packages: an item and what comes with it; media from a tick box
{ const keepRules = A.app.settings.rules; A.app.settings.rules = [];
  const a35 = find("utopia", /^ARRI Alexa 35$/), cdx1 = find("utopia", /Codex Compact Drive 1TB/), b250 = find("utopia", /FXLion 250Wh V-Mount/);
  A.dd.house = "utopia"; A.dd.when = { id: a35 }; A.dd.media = {}; A.dd.adds = []; A.dd.q = {};
  ok(A.pkgMediaHtml() === "", "the camera's Media ticks were taken out of the package dialogs (23.11): cards are added as items");
  A.app.settings.rules.push({ id: "r-a", kind: "item", house: "utopia", when: a35, add: cdx1, qty: 4 }, { id: "r-b", kind: "item", house: "utopia", when: a35, add: b250, qty: 6 });
  const vs = A.viewRules(A.app.rulesTo = "pkg");
  ok(/<h3 id="rs-pkg">Packages<\/h3>/.test(vs) && (vs.match(/class="package"/g) || []).length === 1 && /data-act="pkg-add" data-id="[^"]+"/.test(vs) && /\+ Create a Package/.test(vs), "Packages page: one Alexa 35 package with both items, and + to add another");
  const pp = A.newProduction({ name: "Pkg", houseId: "utopia" }); A.app.productions.push(pp); A.setQty(pp, a35, 2);
  ok(pp.items[cdx1]?.qty === 8 && pp.items[b250]?.qty === 12, "adding two Alexa 35 brings the package: 8 cards, 12 batteries");
  { const q = A.newProduction({ name: "Pk2", houseId: "utopia" }); const ch = A.applyDefaults((q.items[a35] = A.lineFromCatalog(a35), q.items[a35].qty = 1, q));
    ok(A.pkgBrings(q, a35, ch).cards && !A.pkgBrings(q, a35, ch).reader, "a package that brings the camera's cards and no reader: only a reader is asked (Ofir 18.12)");
    const rd = A.readersFor(A.ITEM.get(a35)); ok(rd.length === 1 && /Codex Compact Drive Dock/.test(rd[0].it.name), "the Alexa 35's reader at Utopia: the Codex Compact Drive Dock");
    A.app.settings.rules.push({ id: "r-rd", kind: "item", house: "utopia", when: a35, add: rd[0].it.id, qty: 1 });
    const q1 = A.newProduction({ name: "Pk1", houseId: "utopia" }); q1.items[a35] = A.lineFromCatalog(a35); q1.items[a35].qty = 1; const h1 = A.pkgBrings(q1, a35, A.applyDefaults(q1));
    ok(h1.cards && h1.reader, "a package with cards and a reader: nothing is asked");
    A.app.settings.rules = A.app.settings.rules.filter(r => r.id !== "r-a"); const q2 = A.newProduction({ name: "Pk3", houseId: "utopia" }); q2.items[a35] = A.lineFromCatalog(a35); q2.items[a35].qty = 1; const h2 = A.pkgBrings(q2, a35, A.applyDefaults(q2));
    ok(!h2.cards && h2.reader, "a package with a reader and no cards: only cards are asked");
    A.app.settings.rules = A.app.settings.rules.filter(r => r.id !== "r-rd"); const q3 = A.newProduction({ name: "Pk4", houseId: "utopia" }); q3.items[a35] = A.lineFromCatalog(a35); q3.items[a35].qty = 1; const h3 = A.pkgBrings(q3, a35, A.applyDefaults(q3));
    ok(!h3.cards && !h3.reader, "a package with batteries only: cards and a reader are both asked"); }
  A.app.settings.rules = keepRules; }

// --- bit depth and sampling; SD cards
{ ok(A.csOf("ProRes 4444 XQ") === "4:4:4 · 12-bit" && A.csOf("ProRes 422 HQ") === "4:2:2 · 10-bit" && A.csOf("XAVC-L 4K") === "4:2:0 · 8-bit" && A.csOf("X-OCN ST") === "RAW · 16-bit" && A.csOf("Cinema RAW Light HQ") === "RAW · 12-bit", "colour sampling and bit depth by codec");
  const ps = A.newProduction({ name: "SD", houseId: "utopia" }); A.app.productions.push(ps);
  const fx3 = find("utopia", /^Sony ILME-FX3$/), sd64 = find("utopia", /SanDisk 64GB SD Card/); A.setQty(ps, fx3, 1); ps.items[fx3].rec = { card: sd64, codec: "XAVC S-I 4K", mode: "UHD", fps: 59.94 };
  const hx = A.mediaCamHtml(ps, fx3);
  ok(!/Speed class|Needs|data-rec="sdc"/.test(hx) && /<span class="t-l"><span>Resolution<\/span><\/span><span class="t-v(?: vs"><span|")>UHD<\/span>/.test(hx) && typeof A.sdClass === "undefined", "SD cards: no speed class of their own (it goes in the card's name); an FX3 shows its Resolution tile");
  const r4d = find("utopia", /Ronin 4D/); A.setQty(ps, r4d, 1); ok(A.ITEM.get(r4d).it.camera.media.includes("CFexpress Type B") && (A.setMcOpen({ id: r4d, k: "card" }), /<div class="mc-grp">CFexpress Type B<\/div>/.test(A.mediaCamHtml(ps, r4d))) && (A.setMcOpen(null), true), "the Ronin 4D takes CFexpress Type B cards too"); }

// --- sensor modes as the makers publish them (checked against their documents)
{ const modes = k => [...new Set(A.REC[k].flatMap(c => c.m.map(x => `${x[0]}=${x[1]}x${x[2]}`)))];
  ok(modes("pyxis6k").includes("Open Gate 3:2=6048x4032") && modes("pyxis6k").includes("1080 HD 16:9=1920x1080") && !modes("pyxis6k").some(x => /6080|4128|1984/.test(x)), "PYXIS 6K: Blackmagic's sizes (Open Gate 3:2 6048×4032)");
  ok(modes("mini").includes("S16 HD → HD=1920x1080") && modes("mini").includes("16:9 HD Ana. → HD=1920x1080") && !modes("mini").some(x => /1\.6K|0\.88|1\.19/.test(x)), "ALEXA Mini: ARRI's mode names (S16 HD, 16:9 HD Ana.)");
  ok(modes("miniLF").includes("4.5K LF 3:2 Open Gate=4448x3096") && modes("miniLF").includes("3.4K S35 3:2=3424x2202"), "Mini LF: LF / S35 in the names");
  ok(modes("burano").includes("S35 1.9K 16:9=1920x1080") && modes("burano").includes("FFc 3.8K 16:9=3840x2160") && modes("burano").includes("S35c 3.8K 16:9=3840x2160"), "BURANO: Sony's FF / FFc / S35 / S35c modes");
  ok(!modes("komodo").some(x => /3:2|6:5/.test(x)) && modes("dragon").includes("6K FF=6144x3160") && !modes("dragon").some(x => /4\.5K/.test(x)), "RED: only the formats RED lists; DRAGON-X 6K FF is 6144×3160");
  ok(!modes("ronin4d").some(x => /UHD/.test(x)) && modes("ronin4d").includes("2K=2048x1080"), "Ronin 4D: 6K, C4K and 2K, as DJI lists");
  ok(!modes("sonySI4K").some(x => /DCI/.test(x)) && modes("sonySI").some(x => /DCI/.test(x)) && A.recProfile("Sony a7 IV") === A.REC.sonySI4K && A.recProfile("Sony a7S III") === A.REC.sonySI, "DCI 4K on the FX3 and a7S III, not on the a7 IV");
  const pk = A.newProduction({ name: "K", houseId: "utopia" }); A.app.productions.push(pk);
  const kom = find("utopia", /komodo( monochrome)? 6k/i);  // Utopia's colour Komodo left its site (scan 15.12) if (kom) { A.setQty(pk, kom, 1); pk.items[kom].rec = { codec: "REDCODE HQ", mode: "6K 16:9", fps: 24 }; ok(/<span class="t-b">calculated<\/span>/.test(A.mediaCamHtml(pk, kom)), "a size RED gives only as a ratio says it's calculated"); }
}

// --- "Any camera": a calculation for a camera that isn't on the list
{ const pf = A.newProduction({ name: "F", houseId: "utopia" }); A.app.productions.push(pf);
  const h0 = A.mediaCamHtml(pf, "free0");
  ok(/data-k="cam"/.test(h0) && /Choose a camera/.test(h0) && !/mc-res/.test(h0), "Any camera starts with a Camera tile to choose from");
  const a35 = find("utopia", /^ARRI Alexa 35$/); A.app.settings.mcFree = { utopia: { id: a35, rec: {}, n: 3 } };
  const h1 = A.mediaCamHtml(pf, "free0");
  ok(/<span class="t-l"><span>Camera<\/span><\/span><span class="t-v">ARRI Alexa 35<\/span>/.test(h1) && /data-id="free0" data-d="1"/.test(h1) && /<b>3<\/b>/.test(h1) && /<span class="t-l">Total<\/span><b>(?!–)/.test(h1) && !Object.keys(pf.items).length, "...then the whole calculator for it, with its own card count, and nothing added to the list");
  ok(Array.isArray(A.app.settings.mcFree.utopia) && A.app.settings.mcFree.utopia[0].id === a35, "a single camera kept before becomes the first of a list");
  const fx9 = find("utopia", /fx9/i); A.app.settings.mcFree.utopia.push({ id: fx9, rec: {}, n: 1 });
  A.app.mcMode = "free"; const v = A.viewMedia(pf, A.houseById("utopia")); A.app.mcMode = "list";
  ok(/id="mc-free0"/.test(v) && /id="mc-free1"/.test(v) && /Camera 2<\/span><button [^>]*data-act="mc-del" data-id="free1"/.test(v) && /data-act="mc-add"/.test(v), "Any camera: two cameras side by side to compare, each numbered with Remove, and Add camera to compare under them");
  delete A.app.settings.mcFree; }

// --- Sony FX9, as Sony's brochure has it
{ const pf = A.newProduction({ name: "FX9", houseId: "utopia" }); A.app.productions.push(pf);
  const fx9 = find("utopia", /fx9/i); A.setQty(pf, fx9, 1); const l = pf.items[fx9], e = A.ITEM.get(fx9);
  const names = A.REC.fx9.map(c => c.n), modes = [...new Set(A.REC.fx9.flatMap(c => c.m.map(x => x[0])))];
  ok(["XAVC-I 4K", "XAVC-I HD", "XAVC-L 4K", "XAVC-L HD 50", "XAVC-L HD 35", "XAVC-L HD 25", "MPEG HD422"].every(n => names.includes(n)), "FX9: every format in Sony's brochure, XAVC-L HD 35 and 25 and MPEG HD422 too");
  const hdm = A.REC.fx9.find(c => c.n === "XAVC-I HD").m, top = sn => (hdm.find(x => x[0] === sn + " → HD") || [])[3];
  ok(["FF 6K → DCI 4K", "FFc 5K → DCI 4K", "S35 4K → UHD", "S16 2K → HD"].every(m => modes.includes(m)) && A.REC.fx9[0].m.find(x => x[0] === "FF 6K → DCI 4K")[3] === 30 && A.REC.fx9[0].m.find(x => x[0] === "FFc 5K → DCI 4K")[3] === 60 && top("FF 2K") === 180 && top("S35 2K") === 120 && top("S16 2K") === 180, "FX9: Sony's imager scan modes (FF 6K to 30p, FFc 5K and S35 4K to 60p, FF 2K to 180p, S35 2K to 120p, S16 2K)");
  l.rec = { codec: "XAVC-I 4K", mode: "FF 6K → DCI 4K", fps: 23.976 }; const qd = find("utopia", /128GB XQD/); l.rec.card = qd;
  const per = A.recResult(l, e).per / 60; ok(per >= 52 && per <= 56, `FX9 XAVC-I DCI 4K 23.98p on 128GB: about 54 min, as Sony's table (${Math.round(per)})`);
  for (const [fps, want] of [[23.976, 130], [25, 105], [59.94, 57]]) { l.rec = { codec: "XAVC-I HD", mode: "FF 6K → HD", fps, card: qd }; const m = A.recResult(l, e).per / 60; ok(Math.abs(m - want) <= 3, `FX9 XAVC-I HD ${fps}p on 128GB: about ${want} min, as Sony's table (${Math.round(m)})`); }
  for (const [c, want] of [["XAVC-L 4K", 125], ["XAVC-L HD 35", 305], ["MPEG HD422", 220]]) { l.rec = { codec: c, mode: c === "XAVC-L 4K" ? "FF 6K → UHD" : "FF 6K → HD", fps: 25, card: qd }; const m = A.recResult(l, e).per / 60; ok(Math.abs(m - want) <= want * 0.03, `FX9 ${c} 25p on 128GB: about ${want} min, as Sony's table (${Math.round(m)})`); }
  ok(A.csOf("XAVC-L HD 35") === "4:2:0 · 8-bit" && A.csOf("MPEG HD422") === "4:2:2 · 8-bit", "FX9 sampling for XAVC-L HD 35 and MPEG HD422"); }

// --- a matching card reader for each kind of card on the list
{ const keepRules = A.app.settings.rules, keepPR = A.app.settings.pkReaders;
  const cdx1 = find("utopia", /Codex Compact Drive 1TB/), cdx2 = find("utopia", /Codex Compact Drive 2TB/), dock = find("utopia", /Codex Compact Drive Dock/), sd = find("utopia", /SanDisk 64GB SD Card/), sdr = find("utopia", /Lexar SD\/CF Card Reader/);
  const cam = find("utopia", /^ARRI Alexa 35$/), cam2 = find("utopia", /^ARRI Alexa Mini LF$/);
  A.app.settings.rules = [{ id: "r1", kind: "item", house: "utopia", when: cam, add: cdx1, qty: 4 }, { id: "r2", kind: "item", house: "utopia", when: cam, add: sd, qty: 3 }, { id: "r3", kind: "item", house: "utopia", when: cam2, add: cdx2, qty: 2 }];
  A.app.settings.pkReaders = { [cam]: true, [cam2]: true };
  const pr = A.newProduction({ name: "Readers", houseId: "utopia" }); A.app.productions.push(pr);
  A.setQty(pr, cam, 1); A.setQty(pr, cam2, 1);
  ok(!pr.items[dock] && !pr.items[sdr], "the reader tick was taken out (23.11): an old tick brings no reader");
  A.app.settings.pkReaders = {}; A.applyDefaults(pr); ok(!pr.items[dock] && !pr.items[sdr], "tick off: the readers come off");
  A.app.settings.readers = true; A.applyDefaults(pr); ok(A.app.settings.readers === false && !pr.items[dock], "the old switch is cleared, and brings no reader");
  A.app.settings.rules = keepRules; A.app.settings.pkReaders = keepPR || {}; }

// --- a file once built is used again while the list stays the same
{ const pf2 = A.newProduction({ name: "File cache", houseId: "utopia" }); A.app.productions.push(pf2);
  A.setQty(pf2, find("utopia", /^Sony ILME-FX3$/), 1);
  const k1 = A.fileKey(pf2, "docx"); A.commitVer(pf2); const k2 = A.fileKey(pf2, "docx");
  ok(k1 === k2, "saving (and so numbering the version) keeps the same file");
  A.setQty(pf2, find("utopia", /^Sony ILME-FX3$/), 2); ok(A.fileKey(pf2, "docx") !== k2, "a change to the list makes a new file"); }

// --- Word files on Android go through the helper app
{ const u = A.helperUrl("Camera list - X v2.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Camera list – X", "Hi,\nAttached", "UEsDBA+/=");
  ok(/^intent:\/\/send#Intent;scheme=accamlist;package=com\.ofirkarl\.accamlist\.send;/.test(u) && /S\.data=UEsDBA%2B%2F%3D;/.test(u) && /S\.text=Hi%2C%0AAttached;/.test(u) && /S\.browser_fallback_url=https%3A%2F%2Faccamlist\.ofiwan\.com%2F%23send-app;end$/.test(u), "the helper link carries the file, its name and the message");
  ok(!A.useHelper("docx"), "the helper is off until it's switched on, on an Android phone");
  ok(!/S\.app=/.test(u) && /;S\.app=whatsapp;/.test(A.helperUrl("a.docx", "x", "", "", "QQ==", "whatsapp")) && /;S\.app=mail;/.test(A.helperUrl("a.docx", "x", "", "", "QQ==", "mail")), "WhatsApp and Email tell the Android app where the file goes"); }

// --- memory for typed text
{ A.app.settings.hist = {};
  A.histAdd("dp", "Daniel Gal"); A.histAdd("dp", "Avi Cohen"); A.histAdd("dp", "daniel gal"); A.histAdd("dp", "x"); A.histAdd("dp", "  Dana Levi ");
  ok(JSON.stringify(A.app.settings.hist.dp) === JSON.stringify(["Dana Levi", "daniel gal", "Avi Cohen"]), "typed names are remembered, newest first, without duplicates or one-letter entries");
  ok(A.histFor("dp", "").length === 0 && A.histFor("dp", "da").length === 2 && A.histFor("dp", "avi")[0] === "Avi Cohen", "nothing is suggested until typing starts, then suggestions narrow");
  ok(A.histFor("dp", "Avi Cohen").length === 0, "a field already showing the full name suggests nothing");
  ok(A.histFor("ac", "").length === 0, "each kind of field has its own memory");
  for (let i = 0; i < 20; i++) A.histAdd("search", "lens " + i);
  ok(A.app.settings.hist.search.length === 15 && A.app.settings.hist.search[0] === "lens 19", "the memory keeps the 15 most recent");
  A.app.settings.hist = {}; }

// --- round 12: Favorites without production info, slim saved list cards, categories that close, the item dialog's buttons, WhatsApp on Android
{ const U = A.houseById("utopia"), fp = A.newProduction({ name: "Fav", houseId: "utopia", shootStart: "2026-12-01", shootEnd: "2026-12-04" }); A.app.productions.push(fp); A.app.pid = fp.id;
  const ids = []; for (const [id, e] of A.ITEM) if (e.h.id === "utopia" && ids.length < 3 && !ids.some(x => A.ITEM.get(x).c === e.c)) ids.push(id);
  for (const id of ids) A.app.settings.favorites[id] = { name: A.ITEM.get(id).it.name, section: A.ITEM.get(id).it.section };
  A.app.view = "production"; A.app.tab = "fav"; A.app.favTab = "items";
  const vp = A.viewProduction();
  ok(!/class="pdates|ph-status|ph-add/.test(vp), "Favorites shows no production dates or status");
  A.app.tab = "list"; ok(/class="pdates/.test(A.viewProduction()), "the Camera List still shows the dates");
  A.app.tab = "fav";
  let fh = A.viewFavorites(fp, U);
  ok((fh.match(/data-act="fav-cat"/g) || []).length >= 6 && /data-act="fav-all" data-open="0" aria-label="Close all"/.test(fh), "favorite categories close one by one, or all at once");
  ok(!/fav-gh|summary-line/.test(fh), "no extra heading or count line at the top of Favorites");
  A.app.open.add("favx/" + A.ITEM.get(ids[0]).c.id); fh = A.viewFavorites(fp, U);
  ok(/class="fav-cat closed"/.test(fh) && /data-open="0" aria-label="Close all"/.test(fh), "a closed category is marked, Close all stays while others are open");
  const allK = [...new Set(A.favoritesFor(fp).starred.map(e => e.c.id)), "custom"]; for (const k of allK) A.app.open.add("favx/" + k);
  ok(/data-open="1" aria-label="Open all"/.test(A.viewFavorites(fp, U)), "all closed: Open all"); for (const k of allK) A.app.open.delete("favx/" + k);
  A.app.settings.lists = [{ id: "L1", name: "Doc kit", note: "Light", houseId: "utopia", items: [{ id: ids[0], qty: 2 }] }];
  A.app.favTab = "lists"; fh = A.viewFavorites(fp, U);
  ok(/sl-head/.test(fh) && /sl-add/.test(fh) && !/sl-mul/.test(fh) && /Light/.test(fh), "a saved list card: name, note, Add; the sets are chosen inside the list");
  A.app.openList = "L1"; fh = A.viewFavorites(fp, U);
  ok(/sl-back/.test(fh) && /sl-mul/.test(fh) && /Add to list/.test(fh) && !/sl-obar/.test(fh), "an opened list: back and edit beside the name, sets and Add to list");
  A.app.openList = null; A.app.favTab = "items";
  for (const id of ids) { delete A.app.settings.favorites[id]; A.app.open.delete("favx/" + A.ITEM.get(id).c.id); } A.app.settings.lists = [];
  modals.length = 0; A.catEditDialog(U, ids[0]); const dlg = modals.pop() || "";
  ok(/modal-actions quad">.*Remove from catalog.*Duplicate.*Cancel.*Save/s.test(dlg) && !/<select id="ci-sec"/.test(dlg) && /type="hidden" id="ci-sec"/.test(dlg), "Edit item: no section field; Remove, Duplicate, Cancel, Save two by two");
  const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { value: { userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile", canShare: () => true }, configurable: true });
  Object.defineProperty(globalThis, "navigator", { value: { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Brave", canShare: () => true }, configurable: true });
  A.app.settings.send = { fmt: "pdf" }; ok(A.waFmt() === "docx", "WhatsApp on a computer sends the Word file, even if PDF was picked before (Ofir 21.12)");
  Object.defineProperty(globalThis, "navigator", { value: { userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile", canShare: () => true }, configurable: true });
  A.app.settings.send = { fmt: "docx" }; ok(A.waFmt() === "pdf", "WhatsApp on an Android phone sends a PDF when Word is set (Chrome can't share Word files)");
  store["accam-send-helper"] = "1"; ok(A.waFmt() === "docx", "with the helper app on, WhatsApp sends the Word file");
  A.app.settings.send = { fmt: "pdf" }; ok(A.waFmt() === "docx", "with the Android app, WhatsApp sends Word even if PDF was picked before");
  { const pe = A.newProduction({ name: "E", houseId: "utopia" }); modals.length = 0; A.sendDialog(pe); const d = modals.pop() || "";
    ok(/type="hidden" name="fmt" value="docx"/.test(d) && !/value="pdf"/.test(d), "with the Android app, Email has no PDF choice: the Word file goes"); }
  delete store["accam-send-helper"]; { const pe = A.newProduction({ name: "E", houseId: "utopia" }); modals.length = 0; A.sendDialog(pe); const d = modals.pop() || "";
    ok(/value="pdf"/.test(d), "an Android browser without the app keeps the PDF choice (it can't attach Word)"); }
// --- the Android app: "Update needed" when GitHub has a newer version (option A, Ofir 18.12)
{ const fs = require("fs"), path = require("path"), and = path.join(__dirname, "..", "android", "app");
  const g = fs.readFileSync(path.join(and, "build.gradle"), "utf8"), m = fs.readFileSync(path.join(and, "src", "main", "AndroidManifest.xml"), "utf8"), h = A.apkSheetHtml(57), now = Date.now();
  ok(A.apkLatest("send-app-57") === 57 && A.apkLatest("v2") === 0 && A.apkOffer(0, 57, null, now) && A.apkOffer(56, 57, null, now) && !A.apkOffer(57, 57, null, now) && !A.apkOffer(58, 57, null, now)
    && !A.apkOffer(56, 57, { v: 57, at: now - 3600e3 }, now) && A.apkOffer(56, 57, { v: 57, at: now - 25 * 3600e3 }, now) && A.apkOffer(56, 58, { v: 57, at: now - 3600e3 }, now) && !A.apkOffer(0, 0, null, now)
    && /<h3 class="plain">Update needed<\/h3>/.test(h) && /Version 1\.57 is ready/.test(h) && /class="modal-actions pair"><button class="btn" type="button" data-act="apk-later" data-v="57">Later<\/button><button class="btn primary" type="button" data-act="apk-update">Update<\/button>/.test(h)
    && /manifestPlaceholders = \[apkVersion: /.test(g) && /DEFAULT_URL" android:value="https:\/\/accamlist\.ofiwan\.com\/\?apk=\$\{apkVersion\}"/.test(m),
    "Android app: a newer version on GitHub shows Update needed (Later | Update); Later hides that version for a day; the app opens the site with its version"); }
// --- the Android app's Email: the mail apps found one by one (a selector on the share menu showed "No apps can perform this action" on Samsung, Ofir 18.12)
{ const fs = require("fs"), path = require("path"), and = path.join(__dirname, "..", "android", "app", "src", "main");
  const j = fs.readFileSync(path.join(and, "java", "com", "ofirkarl", "accamlist", "send", "SendActivity.java"), "utf8"), m = fs.readFileSync(path.join(and, "AndroidManifest.xml"), "utf8");
  ok(!/setSelector/.test(j) && /mailto = new Intent\(Intent\.ACTION_SENDTO, Uri\.parse\("mailto:"\)\)/.test(j) && /queryIntentActivities\(mailto, 0\)/.test(j) && /resolveActivity\(mailto, PackageManager\.MATCH_DEFAULT_ONLY\)/.test(j) && /"com\.google\.android\.gm"/.test(j) && !/EXTRA_INITIAL_INTENTS/.test(j) && /<intent>\s*<action android:name="android\.intent\.action\.SENDTO" \/>\s*<data android:scheme="mailto" \/>/.test(m), "Android Email: straight into the default mail app (else Gmail, Outlook, the first found), no menu; the mail apps declared in the manifest; no selector"); }
  store["accam-send-helper"] = "1";
  delete store["accam-send-helper"]; const sg0 = /sendAppGroup/.test(A.viewSettings());
  delete store["accam-send-helper"]; document.referrer = "android-app://com.ofirkarl.accamlist.send/"; A.inAppCheck(); document.referrer = "";
  ok(sg0 && store["accam-send-helper"] === "1" && A.hasAndroidApp() && !/sendAppGroup/.test(A.viewSettings()), "opened from the Android app: Word goes through it, and Settings doesn't offer to get it");
  delete store["accam-send-helper"]; delete store["accam-android-app"];
  { const U = A.houseById("utopia"), cam = [...A.ITEM].find(([id, e]) => e.h === U && /^ARRI Alexa 35$/.test(e.it.name)), cx = [...A.ITEM].find(([id, e]) => e.h === U && /Codex Compact Drive 1TB/.test(e.it.name));
    const s0 = cx[1].s; cx[1].s = { ...s0, id: "ux-moved" };   // the catalog's own edit: the drive moved to a folder of its own
    const g = A.cardsFor(A.newProduction({ houseId: "utopia" }), cam[1]); cx[1].s = s0;
    ok(g.length === 1 && g[0][1].some(x => x === cx[1]), "Alexa 35 cards: Utopia's Codex drives are found after being moved in the catalog"); }
  delete store["accam-send-helper"]; if (nav) Object.defineProperty(globalThis, "navigator", nav); else delete globalThis.navigator;
  A.app.settings.send = undefined; A.app.view = "home"; }

// --- round 13: one header row, one dates row, search with its actions
{ const q = A.newProduction({ name: "Top", company: "Keshet", houseId: "utopia", prep: "2099-11-18", shootStart: "2099-11-20", shootEnd: "2099-11-25" }); A.app.productions.push(q); A.app.pid = q.id; A.app.view = "production"; A.app.tab = "list";
  for (const [id, e] of A.ITEM) if (e.h.id === "utopia") { A.setQty(q, id, 2); break; }
  const v = A.viewProduction();
  ok(/ph-stack/.test(v) && /data-act="back" aria-label="Back"/.test(v) && /ph-co" dir="auto">Keshet/.test(v) && /class="ph-st soon">Prep in/.test(v), "the top: back, Export, the name, company and status under it");
  ok(/class="pdates1"/.test(v) && /Shoot 20–25 Nov/.test(v) && !/pd1-m">/.test(v) && /Prep 18 Nov/.test(v) && !/class="pdates two"|class="ph-status/.test(v), "shoot and prep on one slim row");
  A.app.editList = true; const vE = A.viewProduction(); A.app.editList = false;
  ok(/placeholder="Search"/.test(v) && /data-act="sec-all" data-open="0" aria-label="Close all"/.test(v) && /data-act="list-save" aria-label="Save as a list/.test(v) && !/class="btn save-list"|summary-line/.test(v), "search with Close all beside it; Save as a list in the bar (Ofir 24.12: back as an icon button); no big Save button");
  q.shootStart = q.shootEnd = q.prep = ""; ok(/pdates1 ph-add/.test(A.viewProduction()), "no dates: Add dates in the same row");
  A.app.view = "home"; }
// --- the lens finder opens with the focal length empty
{ const keep = A.app.finder; A.app.finder = null; ok(A.fin().f === "" && A.fin().t === "", "Find a lens: focal length starts empty, not 50mm"); A.app.finder = keep; }

// --- round 16: each tool in one place. The work bar: Add Gear, Camera List, Favorites. The start page: Media Calculator, Catalogs, Packages
{ const q = A.newProduction({ name: "Linked", company: "Keshet", houseId: "utopia", shootStart: "2099-11-20", shootEnd: "2099-11-21" }); A.app.productions.push(q); q.updatedAt = Date.now() + 1e6;
  for (const [id, e] of A.ITEM) if (e.h.id === "utopia" && A.hasRec(e)) { A.setQty(q, id, 1); break; }
  A.app.pid = q.id; A.app.view = "production"; A.app.tab = "list"; const v = A.viewProduction();
  ok((v.match(/class="nav-tab" role="tab"/g) || []).length === 3 && !/data-act="tools"/.test(v), "the work bar: Add Gear, Camera List, Favorites, nothing else");
  ok([...v.matchAll(/data-tab="(\w+)"/g)].map(m => m[1]).join(",") === "add,list,fav", "the work bar's order, left to right: Add Gear, Camera List, Favorites (the swipe goes the same way)");
  ok(/class="prod-head ph-stack"/.test(v) && /class="ph-nav"><button class="iconbtn ph-back"[^]*?Preview &amp; export<\/button><\/div>\s*<div class="ph-blk" dir="(rtl|ltr)"><h2 class="ph-name"/.test(v) && /ph-co" dir="auto">Keshet/.test(v), "the production's top: back and Preview & export, the name on its own line in one centred block with the company under it (28.12)");
  A.app.tab = "media"; A.viewProduction(); ok(A.app.tab === "list", "a production never opens on the old Media tab");
  ok(A.pageKey() === "p:" + q.id, "a production is one page whatever its tab");
  A.app.view = "home"; const hm = A.viewHome();
  ok(/class="home-shorts"/.test(hm) && (hm.match(/class="hs-btn"/g) || []).length === 4 && !/data-act="mcalc"/.test(hm) && /data-act="notes"[\s\S]*data-act="catalogs"[\s\S]*data-act="favs"[\s\S]*data-act="tools"/.test(hm) && !/data-act="rules-open"|data-act="lensfind"|tool-favs|browse-head/.test(hm), "the start page: four tools, Notes, Catalogs, Favorites and More tools, above the productions");
  A.app.settings.mcList = undefined; A.app.view = "mcalc";
  ok(A.mcListId() === q.id, "the Media Calculator starts on the production worked on most recently");
  let mc = A.viewMcalc(); ok(/<select id="mc-list"/.test(mc) && /<option value="none">No list · any camera<\/option>/.test(mc) && new RegExp(`<option value="${q.id}" selected>Linked`).test(mc) && /media-cam/.test(mc), "one choice: which list, or none");
  A.app.settings.mcList = "none"; mc = A.viewMcalc(); ok(A.mcListId() === "" && /<option value="none" selected>/.test(mc) && /data-act="mc-add"/.test(mc), "no list: any camera, from every catalog");
  A.app.settings.mcList = undefined;
  A.app.browseP = { id: "browse", browse: true, name: "", houseId: "fitussi", items: {} }; A.app.view = "browse"; const br = A.viewBrowse();
  ok(/data-act="browse" data-house="fitussi" aria-pressed="true"/.test(br) && /data-act="browse" data-house="utopia" aria-pressed="false"/.test(br), "Catalogs: one page, the rental house a switch at its top");
  A.app.view = "home"; A.app.pid = null; }

// --- Find a lens from Add Gear (Ofir, 18.12): the same page, on the list's house, no house tabs, a lens can be added to the list
{ const P = A.newProduction({ name: "LF", houseId: "different" }); A.app.productions.push(P); A.app.lensFrom = P; A.app.view = "lensfind";
  const v = A.viewLensFind();
  ok(A.lensCtx() === P && /class="lf-gap"/.test(v) && !/data-act="lens-house"/.test(v) && /<div class="lf-stick" id="lfStick">[\s\S]*?Find a lens[\s\S]*?class="lf-gap"[\s\S]*?id="lfTrack"[\s\S]*?data-act="lf-filter"[\s\S]*?class="lf-list"/.test(v),
    "Find a lens from a list: that list's house, the same space in place of the house tabs, the title, the ruler and Filter pinned together");
  ok(/On the list · <b class="num">2<\/b>/.test(A.lfAddTxt(2)) && /Add to the list/.test(A.lfAddTxt(0)), "the lens card's Add: Add to the list, then how many are on it");
  A.app.lensFrom = null; A.app.productions.pop(); A.app.view = "home"; }
// --- Find a lens from the start page: a rental house switch, nothing added
{ A.app.settings.lensHouse = "fitussi"; A.app.lensP = null; A.app.view = "lensfind"; const v = A.viewLensFind();
  const FH = A.houseById("fitussi"), FL = A.lfLenses(FH), FM = A.lfMarks(FL), rows = v.match(/class="lf-row"/g) || [];
  ok(/data-act="lens-house" data-house="fitussi" aria-pressed="true"/.test(v) && /Find a lens/.test(v) && /id="lfTrack"/.test(v) && /data-act="lf-filter"/.test(v) && !/data-fin="f"/.test(v)
    && rows.length === FL.length && FL.length > 10 && FL.every((x, i) => !i || FL[i - 1].k <= x.k) && FM.length > 5 && (v.match(/class="lf-tk"/g) || []).length === FM.length
    && (v.match(/class="lf-gh"/g) || []).length === new Set(FL.map(x => A.lfMarkOf(FM, x.k))).size,
    "Find a lens (option 3, Ofir 17.12): the house as tabs, the focal ruler, Filter above the list, every lens of the house by focal length, banded by the ruler's marks");
  { const U2 = A.houseById("utopia"), UL = A.lfLenses(U2), base = { t: "", kind: "", mount: "", brand: "", cov: "", cfOn: false, cfIn: 24 }, n = s => UL.filter(x => A.lfPass({ ...base, ...s }, x));
    ok(n({}).length === UL.length && A.lfN(base) === 0, "Find a lens: no filter, every lens");
    ok(n({ t: "2" }).every(x => x.sp.stop && x.sp.stop[0] <= 2.05) && n({ t: "2" }).length < UL.length && n({ t: "1.5" }).length <= n({ t: "2" }).length, "the stop: this fast or faster");
    ok(n({ cov: "FF" }).every(x => ["FF", "LF", "MF"].includes(x.sp.cov)) && n({ cov: "S35" }).length >= n({ cov: "FF" }).length, "covers: this format and up");
    ok(n({ mount: "PL|E" }).every(x => x.sp.mounts.includes("PL") || x.sp.mounts.includes("E")) && n({ mount: "PL|E" }).length > n({ mount: "PL" }).length, "mounts: any of those ticked");
    ok(n({ brand: "Zeiss|Cooke" }).every(x => ["Zeiss", "Cooke"].includes(x.e.it.brand)) && n({ brand: "Zeiss|Cooke" }).length > 0, "makers: any of those ticked");
    ok(n({ kind: "ana" }).every(x => x.sp.ana) && n({ kind: "ana" }).length > 0, "lens type: anamorphic only");
    ok(n({ cfOn: true, cfIn: 12 }).length > 0 && n({ cfOn: true, cfIn: 12 }).length < n({ cfOn: true, cfIn: 36 }).length, "close focus: up to");
    ok(A.lfN({ ...base, t: "2", mount: "PL|E", cov: "FF", cfOn: true }) === 5, "Filter counts each choice"); }
  A.app.view = "home"; const hm = A.viewHome(); ok(!/data-act="lensfind"/.test(hm) && !/data-act="mcalc"/.test(hm) && /data-act="catalogs"/.test(hm), "the start page: Find a lens and Media calc moved to More tools");
  A.app.view = "tools"; const tl = A.viewTools(); ok((tl.match(/class="tool-row"/g) || []).length === 6 && /data-act="mcalc"[\s\S]*data-act="cams"/.test(tl) && /data-act="lensfind"/.test(tl) && /data-act="prep"/.test(tl) && /data-act="lenscard"/.test(tl) && /data-act="rules-open" data-to="pkg"/.test(tl), "More tools: Media calculator, Camera cards, Find a lens, Prep Checklist, Lens card and Packages, one row each"); A.app.view = "home"; }
// Prep Checklist: opens on the production whose prep is today (never asks for a list), keeps checks and notes with the production, a copy starts fresh
{ const t = new Date(), iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  const keep = A.app.productions.slice(), ks = A.app.settings.pcList; delete A.app.settings.pcList;
  const a = A.newProduction({ name: "A", houseId: "utopia", updatedAt: Date.now() + 5000, items: { y1: { qty: 1, name: "Gear" } } }), pr = A.newProduction({ name: "Prep today", houseId: "utopia", prep: iso, updatedAt: 1, items: { x0: { qty: 1, name: "Gear zero" } } });
  A.app.productions.push(a, pr); ok(A.pcListId() === pr.id, "Prep Checklist opens on the production whose prep is today");
  A.app.settings.pcList = "none"; ok(A.pcListId() === "", "No list: to-dos and notes only"); delete A.app.settings.pcList;
  pr.items.x1 = { qty: 2, name: "Gear one" }; pr.items.x2 = { qty: 1, name: "Gear two" }; const d = A.pcData(pr); d.ok.x1 = 1; d.note.x2 = "Battery plate loose";
  delete pr.items.x0; const c = A.pcCount(pr); ok(c.n === 2 && c.ok === 1 && c.att === 1, "gear counted: 2 items, 1 checked, 1 to look at");
  A.app.view = "prep"; const h = A.viewPrep(); ok(/Prep Checklist/.test(h) && /aria-checked="true"/.test(h) && /Battery plate loose/.test(h) && />To‑do</.test(h) && />Notes</.test(h), "the page shows the gear with its check and its note, and the To-do and Notes tabs");
  { d.todo.push({ id: "q1", t: "Call the house", done: true }); d.pad = "שורה ראשונה\nSecond line"; A.app.settings.pcList = pr.id;
    A.app.pcTab = "todo"; const ht = A.viewPrep(); ok(/data-act="pc-reset"[^>]*>[\s\S]*?Reset/.test(ht) && /placeholder="Add a line"/.test(ht), "the Prep Checklist's To-do: the Notes checklist's own rules (the same line to add, Reset under it)");
    d.todo[0].done = false; ok(/data-act="pc-clear"[^>]*>[\s\S]*?Delete list/.test(A.viewPrep()), "nothing ticked: the same button deletes the list");
    A.app.pcTab = "notes"; const hn = A.viewPrep(); ok(/class="nt-bar-row"/.test(hn) && /id="f-notes" contenteditable="true"/.test(hn) && /<div dir="auto">שורה ראשונה<\/div><div dir="auto">Second line<\/div>/.test(hn) && !/pc-pad/.test(hn), "its Notes: the Notes page's notepad (toolbar, each line its own direction), its text as it was");
    ok(/<div class="nt-box"><div class="nt-bar-row"[\s\S]*?<\/div>\s*<div class="nt-ed[^"]*" id="f-notes"/.test(hn), "the notepad: its tools and its page in one frame (option A, 21.12)");
    { const fv = A.viewForm(); ok(/<div class="nt-box"><div class="nt-bar-row"/.test(fv) && /id="f-notes"[^>]*data-ph="Write a note for the camera list…"/.test(fv), "the note on the list: tools and page in one frame, a hint while it's empty"); }
    d.padRich = [{ runs: [{ t: "Bold", b: 1 }], al: "c" }]; ok(/<div dir="auto" style="text-align:center"><b>Bold<\/b><\/div>/.test(A.viewPrep()), "its formatted notes kept as written");
    d.todo.length = 0; delete d.pad; delete d.padRich; A.app.pcTab = null; delete A.app.settings.pcList; }
  ok(!A.copyProduction(pr).check, "a copy of a production starts with a fresh checklist");
  const e = A.newProduction({ name: "Empty", houseId: "utopia", prep: iso, updatedAt: Date.now() + 9000 }); A.app.productions.push(e);
  ok(A.pcListId() === pr.id && !/>Empty</.test(A.viewPrep()), "empty lists stay out of the tools' pickers: the checklist skips an empty production, even with its prep today");
  A.app.productions.length = 0; A.app.productions.push(...keep); if (ks !== undefined) A.app.settings.pcList = ks; A.app.view = "home"; }

// --- round 18: a Camera List line like a Favorites row: the star before the name, the page, edit and remove in the corner
{ const q = A.newProduction({ name: "Rows", houseId: "utopia" }); A.app.productions.push(q); let id0; for (const [id, e] of A.ITEM) if (e.h.id === "utopia") { A.setQty(q, id, 1); id0 = id; break; }
  A.app.pid = q.id; A.app.view = "production"; A.app.tab = "list"; const v = A.viewProduction();
  ok(/<li class="line" [^>]*>\s*<div class="l-grid l-g2">\s*<span class="nm-col"><span class="nm">[^]*?<\/span><span class="tools"><button class="star"[^]*?<\/span><\/span>\s*<span class="l-right"><span class="l-bottom">[^]*?class="stepper/.test(v) && !/class="tools">[^]*?data-act="(remove|edit-line)"/.test(v), "Camera List line: the name and after it its favorite and product page; the counter at the line's end; the grip, Edit and Remove are in edit mode (Ofir 24.12)");
  A.app.view = "home"; }

// --- a typed-in item joins the catalog: the star and the line move to the catalog item, nothing left twice
{ const U = A.houseById("utopia"), q = A.newProduction({ name: "ToCat", houseId: "utopia" }); A.app.productions.push(q); A.app.pid = q.id; A.app.view = "production";
  A.app.settings.favorites[A.favKeyCustom("Gizmo Cart", "display")] = { name: "Gizmo Cart", section: "display" };
  A.addCustomLine(q, "Gizmo Cart", "display"); const lid = Object.keys(q.items).find(k => q.items[k].custom); q.items[lid].qty = 3; q.items[lid].note = "blue";
  A.app.tab = "fav"; A.app.favTab = "items"; ok(/data-act="to-catalog" data-fav=/.test(A.viewFavorites(q, U)), "a typed-in favorite offers Add to catalog");
  A.app.tab = "list"; ok(new RegExp('data-act="to-catalog" data-id="' + lid + '"').test(A.viewProduction()), "a typed-in line offers Add to catalog");
  modals.length = 0; A.toCatalog(q, { name: "Gizmo Cart", section: "display", favKey: A.favKeyCustom("Gizmo Cart", "display") }); const dlg = modals.pop() || "";
  ok(/data-fromname="Gizmo Cart"/.test(dlg) && /value="Gizmo Cart"/.test(dlg), "not in the catalog yet: the new-item dialog, its name filled in");
  const nid = A.createOwnItem(U, { name: "Gizmo Cart", s: [...A.ITEM.values()].find(e => e.h === U).s.key, section: "display" });
  A.fromCustomDone(q, { name: "Gizmo Cart", section: "display", favKey: A.favKeyCustom("Gizmo Cart", "display") }, nid, true);
  ok(!A.app.settings.favorites[A.favKeyCustom("Gizmo Cart", "display")] && A.app.settings.favorites[nid] && q.items[nid] && q.items[nid].qty === 3 && q.items[nid].note === "blue" && !q.items[lid], "saved: the star and the line (quantity and note kept) are the catalog item now");
  delete A.app.settings.favorites[nid]; A.app.view = "home"; }

// --- the item dialog never asks for a Camera List section (the category decides); Favorites says which rental house it shows
{ const U = A.houseById("utopia"); modals.length = 0; A.catEditDialog(U, null, null, { name: "X" }); const d = modals.pop() || "";
  ok(!/<select id="ci-sec"/.test(d) && /type="hidden" id="ci-sec" name="section"/.test(d), "New item: no Camera List section field, it follows the category");
  const q = A.newProduction({ name: "Note", houseId: "utopia" }); A.app.productions.push(q); A.app.pid = q.id; A.app.view = "production"; A.app.tab = "fav";
  ok(/Favorites are saved per rental house\./.test(A.viewFavorites(q, U)) && !/These are/.test(A.viewFavorites(q, U)), "Favorites: one line that favorites are kept per rental house (ACC Boss 29.12: the house is named on each list)"); A.app.view = "home"; }
// --- Favorites from the start page: a rental house switch, no house note, a saved list starts a production
{ A.app.settings.favHouse = "fitussi"; A.app.view = "favs"; A.app.favTab = "items"; const fp = A.favSolo();
  const h = A.viewFavsSolo();
  ok(fp.browse && fp.houseId === "fitussi" && /data-act="fav-house" data-house="fitussi" aria-pressed="true"/.test(h) && !/fav-house-note/.test(h) && /id="tabpane"/.test(h), "Favorites outside a production: one rental house at a time, picked with a switch");
  const L = { id: "sl-t", name: "Basic", houseId: "fitussi", items: [] }; A.savedLists().push(L);
  const sl = A.savedListsHtml(fp, A.houseById("fitussi"));
  ok(/data-act="list-start" data-id="sl-t"/.test(sl) && !/data-act="list-add"/.test(sl), "a saved list there starts a new production with it");
  A.savedLists().splice(A.savedLists().indexOf(L), 1); A.app.view = "home"; }
// --- Camera cards: a card for each camera body on the list, the Media Calculator's choices, typed fields, the printed card
{ const keepRules = A.app.settings.rules; A.app.settings.rules = [];
  const pc = A.newProduction({ name: "Multi", houseId: "utopia", shootStart: "2030-11-20", shootEnd: "2030-11-25" }); A.app.productions.push(pc); pc.updatedAt = Date.now() + 1e6;
  const a35 = find("utopia", /^ARRI Alexa 35$/), fx9 = find("utopia", /^Sony PXW-FX9$/i);
  A.setQty(pc, a35, 2); A.setQty(pc, fx9, 1);
  A.app.settings.camList = pc.id; A.app.view = "cams";
  ok(A.camListId() === pc.id && A.camCur() === pc, "Camera cards work on the list picked");
  const cs = A.camsOf(pc);
  ok(cs.length === 3 && cs.map(c => c.L).join("") === "ABC" && cs[0].id === a35 && cs[2].id === fx9 && cs[0].col !== cs[1].col, "a card for each camera body on the list: A, B, C, each its own color");
  const v = A.camVals(pc, cs[0]);
  ok(v.mk === "ARRI" && v.codec && v.sensor && /^\d+×\d+$/.test(v.px) && v.media && /min|h/.test(v.per), "a card's recording side comes from the Media Calculator: codec, sensor coverage, file resolution, media and its recording time");
  const vf = A.camVals(pc, cs[2]);
  ok(/FF 6K|FFc 5K|S35 4K/.test(vf.sensor) && /3840×2160|4096×2160/.test(vf.px), "an FX9: the sensor coverage (FF 6K) apart from the file it makes (UHD)");
  A.camSetVal(pc, cs[0], "codec", "ProRes 422 HQ"); A.camSetVal(pc, cs[0], "sensor", "4K 16:9"); A.camSetVal(pc, cs[0], "fps", "25");
  const v2 = A.camVals(pc, cs[0]);
  ok(v2.codec === "ProRes 422 HQ" && v2.sensor === "4K 16:9" && cs[0].rec.fps === 25, "choosing codec, sensor coverage and frame rate sets them on that camera only");
  const t = (f, val) => ({ dataset: { camf: f, k: cs[0].k }, value: val });
  A.camField(pc, t("op", "Yoni Cohen")); A.camField(pc, t("vid", "Teradek Bolt 6 XT 750")); A.camField(pc, t("sn", "SN 2210-4821")); A.camField(pc, t("fp", "Maya Bar")); A.camField(pc, t("foc", "ARRI Hi-5")); A.camField(pc, t("ch", "Ch 3"));
  ok(cs[0].op === "Yoni Cohen" && cs[0].sn === "4821" && cs[0].ch === "Ch 3", "typed fields are kept as typed; the serial keeps its last 4 digits, even pasted whole");
  A.camField(pc, t("snr", "RX-0099-1234")); ok(cs[0].snr === "1234" && /SN TX 4821 · RX 1234/.test(A.camCardHtml(pc, cs[0], false)) && /data-camf="snr"/.test(A.camFormHtml ? A.camFormHtml(pc, cs[0]) : A.viewCams()), "wireless video: the transmitter's and the receiver's serials, each its last 4 digits, on the card");
  { const f = A.camFormHtml(pc, cs[0]), ins = f.match(/<input class="cr-in[^>]*data-camf[^>]*>/g) || []; ok(ins.length > 0 && ins.every(x => /aria-label="[^"]+"/.test(x)), "Multicam: every typed field has its label for a screen reader (V15)"); }
  const card = A.camCardHtml(pc, cs[0], false);
  ok(/class="cc-ring">A</.test(card) && /Camera operator<\/div><div class="cc-v"><span dir="auto">Yoni Cohen/.test(card) && /Sensor coverage/.test(card) && /File resolution/.test(card) && /ProRes 422 HQ/.test(card) && /SN TX 4821/.test(card) && /Maya Bar/.test(card) && /ARRI Hi-5<\/span><\/div><div class="cc-s">Ch 3/.test(card) && /Multi/.test(card) && !/25 fps|Frame rate/.test(card), "the printed card: letter, camera, operator and focus puller, sensor coverage, file resolution with codec, media with time, wireless video with SN, focus with channel; no frame rate");
  ok(/style="--c:#18171d"/.test(A.camCardHtml(pc, cs[0], true)) && /class="ccard bw"/.test(A.camCardHtml(pc, cs[0], true)), "black and white: no color on the card");
  A.camSetVal(pc, cs[2], "letter", "A");
  ok(cs[2].L === "A" && cs[0].L === "C", "picking a letter another camera has: the two swap");
  A.camSetVal(pc, cs[2], "letter", "C"); A.camSetVal(pc, cs[0], "letter", "A");
  cs[1].foc = "arri hi-5"; cs[1].ch = "ch 3";
  const cmp = A.camCompareHtml(pc, cs);
  ok(/class="clash"/.test(cmp) && /Same as A!/.test(cmp) && /Same as B!/.test(cmp) && (cmp.match(/<th scope="col"/g) || []).length === 3, "Compare: a column per camera; two on the same focus channel are marked");
  const h = A.viewCams();
  ok(/<h2>Multicam<\/h2>/.test(h) && !/data-act="cam-print"/.test(h) && /data-act="cam-create"/.test(h) && /data-act="cam-fold"/.test(h) && (h.match(/class="cam-chip( on)?"/g) || []).length === 3 && /data-act="cam-cmp"/.test(h) && /data-camf="op"/.test(h) && /data-k="codec"/.test(h) && /Not printed/.test(h), "the page: Multicam management, the list, A B C, Compare, the camera's card to fill in, then Create cards");
  ok(/data-k="mode"/.test(h), "4K 16:9 in ProRes makes 4K, UHD, 2K or HD: there File resolution is a menu");
  A.camSetVal(pc, cs[0], "sensor", "4.6K 3:2 Open Gate"); const h1 = A.viewCams();
  ok(!/data-k="mode"/.test(h1) && /<span class="cr-l">File resolution<\/span>[\s\S]*?<span class="cr-pv cr-info">4.6K <span class="mono">4608×3164/.test(h1), "a sensor area that makes one file: File resolution is just shown");
  A.camSetVal(pc, cs[0], "sensor", "4K 16:9"); A.camSetVal(pc, cs[0], "mode", "4K 16:9 → UHD");
  modals.length = 0; A.camPicker("sensor"); const ms = modals.pop() || "";
  ok(!/→/.test(ms) && (ms.match(/data-k="sensor"/g) || []).length === 8, "the Sensor coverage list: each sensor area once, no arrows");
  A.app.camFold = true; const hf = A.viewCams(); A.app.camFold = false;
  ok(/class="cf-l">List<\/span>/.test(h) && /aria-expanded="false"/.test(h) && !/class="cam-fp"/.test(h) && /class="cam-fp"/.test(hf) && /<b>Shoot<\/b> 20–25 Nov 2030/.test(hf) && /data-act="cam-src"/.test(hf), "the list folded in one row; open, the lists to tick and the shoot (and prep) dates");
  ok((h.match(/class="cam-chip( on)?"/g) || []).length === 3 && /grid-template-columns|cam-chips/.test(h) && /class="iconbtn cb-cmp"/.test(h) && !/ph-sub/.test(h), "the letters in a row of their own; Compare a small button at the top, beside back");
  ok(A.CAM_COLORS.slice(0, 6).join() === "#3ee24b,#e8f20c,#ff2e93,#ff6a10,#e5484d,#1e9be8" && A.camInk("#e8f20c") === "#18171d" && A.camInk("#1e9be8") === "#fff", "colors: fluorescent green, yellow, pink, orange, then red and blue; a dark letter on the bright ones");
  A.app.view = "camprint"; const pr = A.viewCamPrint(); A.app.view = "cams";
  ok(/Camera cards/.test(pr) && (pr.match(/class="ccard/g) || []).length === 3 && /data-act="cam-save"[^>]*>PDF</.test(pr) && /data-act="cam-share"[^>]*>Share/.test(pr) && /8.6 × 5.7 cm/.test(pr) && /7.4 × 4.9 cm/.test(pr) && /Black &amp; white|Black & white/.test(pr), "Create cards: every camera's card, the size and colors, Save PDF and Share");
  A.app.settings.camList = "none"; const fp = A.camCur();
  ok(fp.browse && A.camsOf(fp).length >= 1 && A.camsOf(fp)[0].L === "A", "with no list: cameras of your own, starting with A");
  A.app.settings.camsMeta = { name: "Pilot", date: "2026-12-01" }; A.camsOf(fp)[0].id = a35;
  ok(/None<\/span> · <bdi>Pilot/.test(A.viewCams()) && !/id="cam-pn"/.test(A.viewCams()) && (A.app.camFold = true, /id="cam-pn"/.test(A.viewCams()) && /data-act="cal-open" data-mode="day"/.test(A.viewCams()) && /<span>1 Dec<\/span>/.test(A.viewCams())) && (A.app.camFold = false, true) && /Pilot/.test(A.camCardHtml(fp, A.camsOf(fp)[0])) && /1 Dec 2026/.test(A.camCardHtml(fp, A.camsOf(fp)[0])), "with no list: a production name, and the date on a small calendar button; both on the cards");
  A.app.settings.camList = pc.id; A.app.view = "home"; A.app.settings.rules = keepRules; A.app.productions.splice(A.app.productions.indexOf(pc), 1); }
// --- Multicam: wireless video and focus from lists, copying a camera's setup, notes on the card
{ const keepRules = A.app.settings.rules; A.app.settings.rules = [];
  const pc = A.newProduction({ name: "Copy", houseId: "utopia" }); A.app.productions.push(pc); pc.updatedAt = Date.now() + 2e6;
  const a35 = find("utopia", /^ARRI Alexa 35$/), bolt = find("utopia", /^Teradek Bolt 6 LT 750 3G-SDI\/HDMI Wireless Video Set$/);
  A.setQty(pc, a35, 2); A.setQty(pc, bolt, 1); A.app.settings.camList = pc.id; A.app.view = "cams";
  const cs = A.camsOf(pc); A.app.camK = cs[1].k;
  modals.length = 0; A.camPicker("vid"); const mv = modals.pop() || "";
  ok(/<div class="mc-grp">On the list<\/div><button[^>]*data-v="Teradek Bolt 6 LT 750"/.test(mv) && /<div class="mc-grp">Hollyland<\/div>/.test(mv) && /id="camDevOther"/.test(mv), "Wireless video: a list by maker, the one on the list first, and a way to type another");
  modals.length = 0; A.camPicker("foc"); const mf = modals.pop() || "";
  ok(/data-v="ARRI Hi-5"/.test(mf) && /data-v="Teradek RT CTRL.5"/.test(mf) && /data-v="Tilta Nucleus-M II"/.test(mf) && /data-v="DJI Focus Pro"/.test(mf), "Focus: ARRI, Teradek RT, Tilta, DJI and the rest, by maker");
  A.camSetVal(pc, cs[0], "vid", "Teradek Bolt 6 LT 750"); A.camSetVal(pc, cs[0], "foc", "ARRI Hi-5"); cs[0].op = "Yoni"; cs[0].sn = "1234"; cs[0].ch = "Ch 3";
  A.camSetVal(pc, cs[0], "codec", "ProRes 422 HQ");
  const und = A.camCopy(pc, cs[1], cs[0]);
  ok(cs[1].vid === "Teradek Bolt 6 LT 750" && cs[1].foc === "ARRI Hi-5" && cs[1].rec.codec === "ProRes 422 HQ" && !cs[1].op && !cs[1].sn && !cs[1].ch && cs[1].L === "B", "copying camera A's setup onto B: the camera, recording, media and systems; not the people, serial, channel or letter");
  und(); ok(cs[1].vid !== "Teradek Bolt 6 LT 750", "and it can be undone");
  cs[0].notes = [{ t: "Lens", v: "Fujinon Premista 28-100" }];
  const cd = A.camCardHtml(pc, cs[0], false);
  ok(/<div class="cc-f" data-fk="notes"><div class="cc-l">Lens<\/div><div class="cc-v"><span dir="auto">Fujinon Premista 28-100/.test(cd) && (cd.match(/class="cc-f" data-fk/g) || []).length === 8, "a note prints with its own title, in the two-column grid");
  A.app.camK = cs[0].k; const hf = A.viewCams();
  ok(/data-camnote="t"[^>]*value="Lens"/.test(hf) && /data-act="cam-note-add"/.test(hf), "the note's title and text are edited in place; one more line can be added");
  A.app.camK = cs[1].k; const hv = A.viewCams(); modals.length = 0; A.camPicker("copy"); const mc = modals.pop() || "";
  ok(/data-act="cam-pick" data-k="copy"/.test(hv) && /data-act="cam-del"/.test(hv) && /data-act="cam-copy" data-k="/.test(mc) && /class="cam-mini"[^>]*>A</.test(mc), "Copy setup: an icon on the camera's card opens the other cameras to pick; delete beside it");
  modals.length = 0; A.camPicker("letter"); const ml = modals.pop() || "";
  ok(/data-act="cam-col"/.test(ml) && !/data-act="cam-col"/.test(hv) && !/data-act="cam-del"/.test(ml), "the color is picked in the letter's sheet, not on the page");
  // the card's layout: one order for every card, fields can be hidden; arranging shows one card with handles to drag and × to hide
  const keys = c2 => [...c2.matchAll(/class="cc-f" data-fk="(\w+)"/g)].map(m => m[1]).filter((k, i, a) => a.indexOf(k) === i).join(",");
  ok(keys(A.camCardHtml(pc, cs[0])) === "op,fp,sensor,file,media,vid,foc,notes", "the card's fields in the usual order");
  A.camLayoutSet(["vid", "foc", "op", "fp", "sensor", "file", "media", "notes"], ["fp"]);
  ok(keys(A.camCardHtml(pc, cs[0])) === "vid,foc,op,sensor,file,media,notes" && keys(A.camCardHtml(pc, cs[1])) === "vid,foc,op,sensor,file,media", "a new layout: every card follows it, and a hidden field is left out");
  A.app.view = "camprint"; A.app.camLayoutEdit = true; const ce = A.viewCamPrint(); A.app.camLayoutEdit = false;
  ok((ce.match(/class="ccard[^"]*cc-edit/g) || []).length === 1 && /data-act="cl-hide" data-fk="vid"/.test(ce) && /data-act="cl-show" data-fk="fp"[^>]*>\+ Focus puller/.test(ce) && /data-act="cl-reset"/.test(ce) && /data-act="cl-edit"[^>]*>Done/.test(ce), "arranging: one card, × on each field, the hidden ones to bring back, Reset and Done");
  ok(/data-act="cl-edit"[^>]*>[\s\S]*?Edit layout/.test(A.viewCamPrint()), "the Camera cards page: Edit layout");
  delete A.app.settings.camLayout; A.app.view = "cams";
  // the table: every camera's data on one page, clashes marked
  cs[1].vid = cs[0].vid; cs[1].sn = cs[0].sn; cs[1].foc = cs[0].foc; cs[1].ch = cs[0].ch;
  const tb = A.camTableHtml(pc, false);
  ok(/<div class="ct-title">Camera setup<\/div>/.test(tb) && (tb.match(/<th class="ct-lc">/g) || []).length >= 9 && /<th class="ct-lc">Frame rate<\/th>/.test(tb) && (tb.match(/class="ct-ring"/g) || []).length === 2, "the table: a column for each camera, a row for each field, the frame rate too");
  ok((tb.match(/class="ct-clash"/g) || []).length === 4 && /same as B!/.test(tb) && /same as A!/.test(tb) && A.camClash(cs, cs[0], "vid") === "B", "two cameras on the same focus channel, or with the same video serial: marked in red, both of them");
  A.app.settings.camPrint = { size: "std", ink: "color", what: "table" }; A.app.view = "camprint"; const tp = A.viewCamPrint();
  ok(/Camera table/.test(tp) && /class="ct-prev[^"]*" data-act="ct-zoom"/.test(tp) && /data-act="cam-save"/.test(tp) && !/Edit layout/.test(tp) && /data-k="what" data-v="table" aria-pressed="true"/.test(tp), "Cards or Table: the table page, its preview to zoom, Save PDF and Share");
  A.app.settings.camPrint.what = "cards"; A.app.view = "cams";
  A.app.view = "home"; A.app.settings.rules = keepRules; A.app.productions.splice(A.app.productions.indexOf(pc), 1); }
// --- Multicam from a list: its cameras, wireless video and focus come in by themselves
{ const keepRules = A.app.settings.rules; A.app.settings.rules = [];
  const pc = A.newProduction({ name: "Auto", houseId: "utopia" }); A.app.productions.push(pc); pc.updatedAt = Date.now() + 3e6;
  const a35 = find("utopia", /^ARRI Alexa 35$/), fx9 = find("utopia", /^Sony PXW-FX9$/i), bolt = find("utopia", /^Teradek Bolt 6 LT 750 3G-SDI\/HDMI Wireless Video Set$/), hi5 = find("utopia", /^ARRI Hi-5 Hand Unit$/), ctrl5 = find("utopia", /^Teradek CTRL.5 Hand Unit$/);
  A.setQty(pc, a35, 2); A.setQty(pc, fx9, 1); A.setQty(pc, bolt, 1); pc.items[bolt].tx = 2; A.setQty(pc, hi5, 2); A.setQty(pc, ctrl5, 1);
  ok(A.camDevOnList(pc, "vid").join("|") === "Teradek Bolt 6 LT 750|Teradek Bolt 6 LT 750" && A.camDevOnList(pc, "foc").sort().join("|") === "ARRI Hi-5|ARRI Hi-5|Teradek RT CTRL.5", "on the list: two video transmitters (the set's TX count) and three focus hand units");
  A.app.settings.camList = pc.id; A.app.view = "cams";
  const cs = A.camsOf(pc);
  ok(cs.length === 3 && cs[0].vid === "Teradek Bolt 6 LT 750" && cs[1].vid === "Teradek Bolt 6 LT 750" && !cs[2].vid && cs.every(c => c.foc) && cs.filter(c => c.foc === "ARRI Hi-5").length === 2, "the cards come with them: A and B get the two transmitters, all three a focus unit");
  A.app.camFold = true; ok(/<b>On the list<\/b> 3 cameras · 2 wireless video · 3 focus/.test(A.viewCams()), "the page says what it found on the list (in the lists' row, opened)"); A.app.camFold = false;
  A.setQty(pc, a35, 3); const cs2 = A.camsOf(pc);
  ok(cs2.length === 4 && cs2[3].L === "D" && cs2[3].id === a35, "a camera added to the list later brings its card");
  cs2.splice(3, 1); ok(A.camsOf(pc).length === 3, "a card deleted here stays deleted");
  cs2[0].vid = "Hollyland Mars 4K"; ok(A.camsOf(pc)[0].vid === "Hollyland Mars 4K", "what was typed or picked stays as it is");
  A.app.view = "home"; A.app.settings.rules = keepRules; A.app.productions.splice(A.app.productions.indexOf(pc), 1); }
// --- Sensor coverage for the cameras whose formats name only the file: the scan mode, its area in mm, crops the frame rate forces
{ const keepList = A.app.settings.camList; A.app.settings.camList = "none"; const fp = A.camCur(), cs = A.camsOf(fp), c = cs[0], keep = { id: c.id, rec: c.rec, name: c.name };
  const fx6 = find("utopia", /^Sony PXW-FX6$/i), ronin = find("utopia", /^DJI Ronin 4D 4-Axis Cinema Camera 6K$/), c70 = find("utopia", /^Canon EOS C70/);
  A.camSetVal(fp, c, "cam", fx6); A.camSetVal(fp, c, "codec", "XAVC-I 4K"); A.camSetVal(fp, c, "mode", "UHD"); A.camSetVal(fp, c, "fps", 25);
  let v = A.camVals(fp, c);
  ok(v.sensor === "Full Frame" && v.sensorMm === "35.7 × 18.8 mm" && v.scans.length === 1 && /35\.7 × 18\.8 mm/.test(A.camCardHtml(fp, c)) && !/data-camf="sensorT"/.test(A.camFormHtml(fp, c)), "FX6 UHD 25p: Full Frame, 35.7 × 18.8 mm, on the card too (no typed field)");
  A.camSetVal(fp, c, "fps", 120); v = A.camVals(fp, c);
  ok(v.sensor === "Full Frame, 10% crop" && /≈32\.1 × 18\.1/.test(v.sensorMm), "FX6 UHD 120p: the 10% crop the frame rate forces");
  A.camSetVal(fp, c, "codec", "XAVC-I HD"); A.camSetVal(fp, c, "fps", 25); v = A.camVals(fp, c);
  ok(v.scans.length === 2 && /data-k="scan"/.test(A.camFormHtml(fp, c)), "FX6 HD: Full Frame or Super 35, a choice");
  A.camSetVal(fp, c, "scan", "Super 35"); v = A.camVals(fp, c); ok(v.sensor === "Super 35" && /≈23\.8 × 13\.4/.test(v.sensorMm), "Super 35 picked: its area");
  A.camSetVal(fp, c, "cam", ronin); A.camSetVal(fp, c, "mode", "C4K"); A.camSetVal(fp, c, "fps", 120); v = A.camVals(fp, c);
  ok(v.sensor === "Super 35" && /24\.5 × 12\.9/.test(v.sensorMm) && v.fileA === "C4K" && /data-k="mode"/.test(A.camFormHtml(fp, c)), "Ronin 4D C4K 120p: Super 35; the file chosen under File resolution");
  A.camSetVal(fp, c, "cam", c70); A.camSetVal(fp, c, "codec", "XF-AVC Intra HD"); A.camSetVal(fp, c, "fps", 120); v = A.camVals(fp, c);
  ok(/Super 16/.test(v.sensor) && /12\.3 × 6\.9/.test(v.sensorMm), "C70 HD 120p: the Super 16 crop");
  // every camera whose formats name only the file has something concrete to show
  const miss = []; for (const [id, e] of A.ITEM) { const prof = A.recProfile(e.it.name); if (!prof) continue; for (const cd of prof) for (const m of cd.m) { const key = m[0].split(" → ")[0]; if (!cd.m.every(x => /^(UHD|4K DCI|HD|C4K|2K)$/.test(x[0]))) continue; const sc = A.camScanOf(e, cd, key, Math.min(25, m[3] || 25)); if (!sc || !sc.length) miss.push(e.it.name + " · " + cd.n + " · " + key); } }
  ok(!miss.length, "every file-only format has its sensor coverage" + (miss.length ? ": missing " + [...new Set(miss)].slice(0, 60).join("; ") : ""));
  Object.assign(c, keep); A.app.settings.camList = keepList; }
const ITEM_NAME = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
// --- Media whose size the catalog doesn't give (Fitussi's "CFast Card"): its size is chosen, then the recording time shows
{ const keepList = A.app.settings.camList, made = [];
  const fm = A.newProduction({ houseId: "fitussi", name: "Mini" }); A.app.productions.push(fm); made.push(fm);
  const mini = find("fitussi", /^ARRI Alexa Mini$/); A.setQty(fm, mini, 1); A.app.settings.camList = fm.id;
  const c = A.camsOf(fm)[0]; let v = A.camVals(fm, c);
  ok(!v.gbAsk && v.per && /CFast Card (128|256|512)GB/.test(ITEM_NAME(c.rec.card)) && v.cards.length === 3, "Fitussi's CFast cards carry their sizes (128GB, 256GB, 512GB): the recording time shows right away (" + v.per + ")");
  const gx = A.ITEM.get("fitussi:card-microsd-64gb"), gc = A.ITEM.get("fitussi:card-axs");
  ok(gx && /microSD Card 64GB/.test(gx.it.name) && gc && /AXS Memory Card 1TB/.test(gc.it.name), "generic cards carry a size; microSD, one card per size");
  A.app.settings.camList = "none"; const fp = A.camCur(), b = A.camsOf(fp)[0], keep = { id: b.id, rec: b.rec };
  b.rec = {}; A.camSetVal(fp, b, "cam", mini); b.rec.card = undefined; v = A.camVals(fp, b);
  ok(v.per && !v.gbAsk && v.cards.length >= 3, "no list: cards from every house, starting on one whose size is known");
  Object.assign(b, keep); A.app.settings.camList = keepList; for (const x of made) A.app.productions.splice(A.app.productions.indexOf(x), 1); }
// --- Multicam follows the list: fewer of a camera takes its cards; wireless video and focus come and go with the list
{ const keepList = A.app.settings.camList, made = [];
  const fx6 = find("utopia", /^Sony PXW-FX6$/i), hi5 = find("utopia", /^ARRI Hi-5 Hand Unit$/), bolt = find("utopia", /^Teradek Bolt 6 LT 750 3G-SDI\/HDMI Wireless Video Set$/);
  const m = A.newProduction({ houseId: "utopia", name: "Sync" }); A.app.productions.push(m); made.push(m);
  A.setQty(m, fx6, 3); A.setQty(m, bolt, 1); m.items[bolt].tx = 2; A.app.settings.camList = m.id;
  let cs = A.camsOf(m);
  ok(cs.length === 3 && cs[0].vid && cs[1].vid && !cs[2].vid, "3 cameras, 2 transmitters: A and B get them");
  cs[1].op = "Dana"; A.setQty(m, fx6, 2); cs = A.camsOf(m);
  ok(cs.length === 2 && cs.map(c => c.L).join("") === "AB" && cs[1].op === "Dana", "one FX6 off the list: its card (the last) goes, the others stay as they are");
  A.camSetVal(m, cs[1], "vid", "Hollyland Mars 4K"); delete m.items[bolt]; cs = A.camsOf(m);
  ok(!cs[0].vid && cs[1].vid === "Hollyland Mars 4K", "the transmitters off the list: the one the list put in goes, the one picked by hand stays");
  A.setQty(m, hi5, 1); cs = A.camsOf(m);
  ok(cs[0].foc === "ARRI Hi-5" && !cs[1].foc, "a Hi-5 added to the list: the first camera with no focus gets it");
  A.camSetVal(m, cs[0], "cam", find("utopia", /^ARRI Alexa 35$/)); A.setQty(m, fx6, 0); cs = A.camsOf(m);
  ok(cs.length === 1 && cs[0].L === "A", "every FX6 off the list: their cards go, but not one whose camera was changed by hand");
  A.app.settings.camList = keepList; for (const x of made) A.app.productions.splice(A.app.productions.indexOf(x), 1); }
// --- One search rule everywhere: words in any order, spaces and hyphens aside, a letter off when nothing else fits
ok(A.qHit("Canon EOS C400 6K", "canon c400") && A.qHit("Sony PXW-FX6", "fx6") && A.qHit("Sony PXW FX6", "fx-6") && A.qHit("ARRI Alexa Mini", "mini alexa"), "\"canon c400\" finds the EOS C400; fx6 and fx-6 find both FX6 spellings; words in any order");
ok(!A.qHit("ARRI Alexa Mini", "alxea mini") && A.qHit("ARRI Alexa Mini", "alexx mini", true) && !A.qHit("ARRI Alexa Mini", "sony", true), "a letter off only when loose (after exact matches came up empty)");
{ const free = A.mcFreeCams("any").map(id => A.ITEM.get(id).it.name), n = re => free.filter(x => re.test(x)).length;
  ok(n(/fx6/i) === 1 && n(/fx3$/i) === 1 && n(/^sony venice( 6k)?$/i) === 1 && n(/ronin 4d/i) === 1 && n(/gopro hero ?(black ?)?7|hero7/i) === 1 && n(/^arri alexa 35( production|$)/i) === 1, "no list: one of each camera across the rental houses (FX6, FX3, Venice, Ronin 4D, GoPro 7, Alexa 35)"); }  // the two C300s (EF, PL) left Utopia's site (scan 15.12)
{ const h = A.mcCamList({ houseId: "different" }, { id: "" }, "free0"); ok(/data-mcs/.test(h) && !/data-sug/.test(h) && /Sony FX5/.test(h), "Media calculator camera search: no past-search box over the cameras (it hid the Sony FX5 under the field)"); }
// --- Wireless video and focus: only what the rental houses have; the catalog's wording read right
{ const u = A.camDevAt("vid", ["utopia"]), f = A.camDevAt("foc", ["fitussi"]);
  ok(u.has("Teradek Bolt 6 LT 750") && !u.has("Teradek Bolt 6 XT 750") && u.has("Teradek Bolt 4K LT 750") && u.has("Teradek Bolt 4K LT 1500"), "Utopia's wireless video: what its catalog has (no Bolt 6 XT); \"Bolt 4K 750 LT\" is the Bolt 4K LT 750, a transmitter-and-receiver set counts");
  ok(f.has("Tilta Nucleus-M") && f.has("ARRI Hi-5") && !f.has("Teradek RT CTRL.5"), "Fitussi's focus: a Nucleus without \"Tilta\" in its name is found; nothing it doesn't have");
  ok(!A.camDevOf("SmallHD Ultra 7 Bolt 6 RX 1500 Monitor", "vid") && !A.camDevOf("ARRI cforce Mini Motor", "foc") && A.camDevOf("RT Motion MK3.1 Remote Follow Focus", "foc").full === "Teradek RT MK3.1", "a monitor or a motor isn't a device; RT Motion is Teradek RT"); }
// --- Multicam across a production's two units, and across several lists
{ const keepRules = A.app.settings.rules, keepList = A.app.settings.camList; A.app.settings.rules = [];
  const a35 = find("utopia", /^ARRI Alexa 35$/), fx9 = find("utopia", /^Sony PXW-FX9$/i), hi5 = find("utopia", /^ARRI Hi-5 Hand Unit$/), ctrl5 = find("utopia", /^Teradek CTRL.5 Hand Unit$/), bolt = find("utopia", /^Teradek Bolt 6 LT 750 3G-SDI\/HDMI Wireless Video Set$/);
  const made = [], mk = f => { const x = A.newProduction({ houseId: "utopia", ...f }); A.app.productions.push(x); made.push(x); return x; };
  const m = mk({ name: "Units" }); m.updatedAt = Date.now() + 5e6;
  const q = mk({ name: "Units", unit: "2nd Unit", mainOf: m.id, shootStart: "2099-12-02", shootEnd: "2099-12-03" }); m.unit2 = q.id; m.unit = "Main Unit";
  A.setQty(m, a35, 2); A.setQty(m, hi5, 2); A.setQty(m, bolt, 1); m.items[bolt].tx = 2; A.setQty(q, fx9, 1); A.setQty(q, ctrl5, 1);
  A.app.settings.camList = m.id; A.app.view = "cams";
  const cs = A.camsOf(m);
  ok(cs.length === 3 && cs.filter(c => !c.u2).map(c => c.L).join("") === "AB" && cs.filter(c => c.u2).map(c => c.L).join("") === "C" && cs[2].id === fx9 && cs[2].src === q.id, "a production with a 2nd Unit: the Main Unit's cameras are A and B, the 2nd Unit's C");
  ok(cs[0].foc === "ARRI Hi-5" && cs[1].foc === "ARRI Hi-5" && cs[2].foc === "Teradek RT CTRL.5" && cs[0].vid && cs[1].vid && !cs[2].vid, "each unit's wireless video and focus go to its own cameras");
  A.app.camK = cs[0].k; A.app.camU = undefined; A.app.camFold = true; const h = A.viewCams(); A.app.camFold = false;
  ok(/class="seg cam-useg"/.test(h) && /data-act="cam-u" data-v="" aria-pressed="true">Main Unit<i class=""[^>]*>2<\/i>/.test(h) && /aria-pressed="false">2nd Unit<i class=""[^>]*>1<\/i>/.test(h) && (h.match(/class="cam-chip( on)?"/g) || []).length === 2 && /<b>Main Unit<\/b> 2 cameras · 2 wireless video · 2 focus/.test(h) && /<b>2nd Unit<\/b> 1 camera · 0 wireless video · 1 focus/.test(h), "the page: a tab for each unit (its cameras' number), the letters of the unit shown, and what each unit's list holds");
  A.app.camU = true; const h2 = A.viewCams(); ok(A.camSel(m) === cs[2] && /data-act="cam-add" data-u="2"/.test(h2) && (h2.match(/class="cam-chip( on)?"/g) || []).length === 1, "the 2nd Unit's tab: its letters, its camera shown, + adds to it"); A.app.camU = undefined;
  ok(/2nd Unit · 2–3 Dec 2099/.test(A.camCardHtml(m, cs[2])) && /Main Unit/.test(A.camCardHtml(m, cs[0])) && /<th class="ct-lc">Unit<\/th>/.test(A.camTableHtml(m)) && A.camOrdered(m).map(c => c.L).join("") === "ABC", "the card says its unit and that unit's dates; the table has a Unit row");
  cs[2].u2 = undefined; delete cs[2].u2; ok(A.camOrdered(m)[2] === cs[2] && !/2nd Unit ·/.test(A.camCardHtml(m, cs[2])), "a camera moved to the Main Unit"); cs[2].u2 = 1;
  // a 2nd Unit with nothing on its list: what is known comes in, and the 2nd Unit's row waits for its cameras
  q.items = {}; delete m.cams; delete m.camsSeen; delete m.camsAuto; const cs1 = A.camsOf(m);
  A.app.camFold = true; const hu1 = A.viewCams(); A.app.camFold = false; A.app.camU = true; const hu2 = A.viewCams(); A.app.camU = undefined;
  ok(cs1.length === 2 && cs1.every(c => !c.u2) && /<b>2nd Unit<\/b> nothing on its list yet/.test(hu1) && /2nd Unit<i class="zero"[^>]*>0<\/i>/.test(hu1) && /No 2nd Unit cameras yet/.test(hu2) && /data-u="2"/.test(hu2), "an empty 2nd Unit: the Main Unit's cameras come in, the 2nd Unit's tab is there to fill");
  // another list beside it: its cameras come in as the 2nd Unit's, and go when it is taken off
  const o = mk({ name: "Other" }); A.setQty(o, fx9, 2);
  A.camSrcToggle(o.id); const cs3 = A.camsOf(m);
  ok(A.camSrcs(m).includes(o) && cs3.filter(c => c.src === o.id).length === 2 && cs3.filter(c => c.src === o.id).every(c => c.u2), "a list picked beside: its cameras come in, as the 2nd Unit's");
  ok(/class="cf-l">Lists<\/span>/.test(A.viewCams()) && /<bdi>Units<\/bdi> \+ <bdi>Other<\/bdi>/.test(A.viewCams()), "the folded row names both lists");
  A.camSrcToggle(o.id); ok(!A.camSrcs(m).includes(o) && A.camsOf(m).every(c => c.src !== o.id), "taken off: its cards go");
  // the names tell the units: the first list called 2nd Unit, the other Main (in Hebrew too)
  const a = mk({ name: "Night 2nd unit" }), b = mk({ name: "Night main" }); A.setQty(a, fx9, 1); A.setQty(b, a35, 1);
  A.app.settings.camList = a.id; A.camSrcToggle(b.id); const cs4 = A.camsOf(a);
  ok(cs4.some(c => c.id === a35 && !c.u2) && cs4.some(c => c.id === fx9 && c.u2), "names tell the units: \"Night 2nd unit\" and \"Night main\"");
  const he = mk({ name: "צילומים יחידה ב'" }), he1 = mk({ name: "צילומים" });
  he.camFrom = [he1.id]; ok(A.camSrcU2(he, he) && !A.camSrcU2(he, he1), "and in Hebrew: \"יחידה ב'\"");
  // taking the first list off: the next list picked becomes the first
  A.camSrcToggle(a.id); ok(A.app.settings.camList === b.id, "the first list off: the other one takes its place");
  A.camSrcToggle(b.id); ok(A.app.settings.camList === "none" && A.camCur().browse, "the last list off: no list (a name and a date of your own)");
  A.app.view = "home"; A.app.settings.rules = keepRules; A.app.settings.camList = keepList; for (const x of made) A.app.productions.splice(A.app.productions.indexOf(x), 1); }


// --- the sizes of a card named without one
{ ok(A.mediaSizes("XQD Card", "XQD").join() === "64,120,128" && A.mediaSizes("SxS Card", "SxS").join() === "16,32,64,128", "XQD and SxS cards: their sizes");
  ok(A.mediaSizes("SD Memory Card", "SD").join() === "32,64,128,256" && A.mediaSizes("v90 SD Memory Card", "SD").join() === "128,256", "SD and V90 SD: their sizes");
  ok(A.mediaSizes("P2 Express Card 512G,256G", "P2 / expressP2").join() === "256,512" && A.cardLabel("P2 Express Card 512G,256G", "Panasonic VariCam") === "P2 Express", "a name with two sizes: those two to choose, and the label without them");
  ok(A.mediaSizes("Sony 128GB XQD Memory Card", "XQD") === null, "a card named with its size: nothing to choose");
  ok(A.cardBytes("P2 Express Card 512G,256G", 256) === 256 * 1e9 * 0.94, "the size chosen counts"); }

// --- close focus, as each maker marks it (feet and inches)
{ const L = (h, re) => { for (const [id, e] of A.ITEM) if (e.h.id === h && re.test(e.it.name)) return e; throw new Error("no " + re); };
  const md = e => A.lensMod(e.it, A.lensSpec(e.it, e.s.id));
  const sig = md(L("fitussi", /^ARRI Signature Prime Set$/));
  ok(sig && sig.per && sig.per[18] === "1'2\"" && sig.per[125] === "3'4\"", "a set: each lens's close focus (Signature 18mm 1'2\", 125mm 3'4\")");
  ok(md(L("utopia", /^Cooke S4i T2\/14mm$/)).one === "9\"", "a single prime: Cooke S4/i 14mm, 9\"");
  ok(md(L("utopia", /^Zeiss 25mm Compact Prime T2\.9/)).one === "7\"" && md(L("utopia", /^Zeiss 50mm Macro Compact Prime/)).one === "10\"", "the CP.2 25mm T2.9 and the 50mm macro have their own");
  const opt = md(L("utopia", /^Angenieux Optimo Zoom 24-290/)); ok(opt && opt.one === "4'", "a zoom: Optimo 24-290, 4'");
  const mk = md(L("utopia", /^Fujinon MK18-55/)); ok(mk && mk.one === "2'9\"" && mk.macro === "1'3\"", "a zoom with a macro setting: MK18-55 2'9\" (macro 1'3\")");
  ok(md(L("utopia", /Super16 ArriFlex And Ultra Primes Mix/)) === null, "a Super 16 set named with Ultra Primes isn't read as Ultra Primes");
  ok(md(L("utopia", /^Zeiss Master Macro 100/)).one === "1'1\u00be\"", "the Master Macro 100: 1'1\u00be\"");
  ok(md(L("utopia", /^DZOFilm Vespid 50mm/)).one === "1'3\"" && md(L("utopia", /^DZOFilm Vespid 21mm/)).one === "11\"", "the 2026-11 check: Vespid 50 1'3\" (0.37 m), the 21 11\"");
  ok(md(L("utopia", /^Sony E-Mount 18-105mm/)).one === "1'6\"–3'1\"" && md(L("utopia", /^Sony FE 24-70mm f\/2\.8 GM II/)).one === "8\"–1'" && md(L("utopia", /^Sony FE 100mm f\/2\.8 GM/)).one === "2'9\"" && md(L("utopia", /^Sony FE 100mm f\/2\.8 GM/)).macro === "1'10\"", "Sony: power zooms wide–tele, the 24-70 GM II 8\"–1', the 100 STF 2'9\" (macro 1'10\")");
  ok(md(L("utopia", /^Cooke Panchro Prime Lens Set/)) === null && md(L("utopia", /^Canon EF 70-200mm f\/2\.8L Is II/)).one === "3'11\"" && md(L("utopia", /^Zeiss EF Distagon T\* 21mm/)).one === "9\"" && md(L("utopia", /^Zeiss Ultra Prime 10mm/)).one === "1'3\"", "the vintage Speed Panchro set has no figure (not the Panchro/i FF); Canon 70-200 IS II, ZE 21, Ultra Prime 10 added");
  ok(!/@property\s+--k\s*\{/.test(builtHtml) && /@property\s+--lck\s*\{/.test(builtHtml), "Lens Cards' size has a name of its own (--lck): the cameras' color --k stays a color");
  ok(A.cfInches("1'1\u00be\"") === 13.75 && A.cfInches("1'6\"–3'1\"") === 18 && A.cfInches("9\"") === 9 && A.cfInches("4'") === 48 && A.inTxt(18) === "1'6\"" && A.inTxt(24) === "2'" && A.CF_STEPS[0] === 6, "close focus in inches (a zoom's nearest end) and back");
  { const d43 = md(L("utopia", /^Dulens APO Mini Prime 43mm/)), dset = L("utopia", /^Dulens APO Mini Prime T2\.4\/T2\.6 Set/); ok(d43 && d43.one === "1'10\"" && (!dset || /1'10/.test(JSON.stringify(md(dset)))), "Dulens APO Mini Prime: the 43 at 1'10\", the set too"); }
  ok(/class="mod"[^>]*>CF 9&quot;</.test(A.specsHtml(L("utopia", /^Cooke S4i T2\/14mm$/).it)), "the lens's line shows CF 9\"");
  const sh = A.specsHtml(L("fitussi", /^ARRI Signature Prime Set$/).it);
  ok(/<span class="lt-h r-cf">CF<\/span><span class="cf r-cf">1(&#39;|')2&quot;<\/span>/.test(sh) && /<span class="lt-h r-mm">MM<\/span><span class="mm r-mm">\d+<\/span>/.test(sh) && /<span class="lt-h r-t">T<\/span><span class="t r-t">1\.8<\/span>/.test(sh) && !/<span>T1\.8<\/span>/.test(sh), "a set: a small table, the same three rows always (MM, T, CF); its stop in the table, not with the tags");
  const noCf = [...A.ITEM.values()].find(e => e.it.lens && A.lensSpec(e.it, e.s.id)?.per && !A.lensMod(e.it, A.lensSpec(e.it, e.s.id)));
  ok(!noCf || /<span class="lt-h r-cf">CF<\/span><span class="cf r-cf">–<\/span>/.test(A.specsHtml(noCf.it)), "a set with no close focus known still has its CF row, with dashes");
  const big = A.specsHtml(L("utopia", /Signature Prime LPL-Mount Lens Set Of 8/).it);
  ok((big.match(/class="lt-h[^"]*">MM/g) || []).length === 2 && /--k:4/.test(big) && /class="lt-h r-mm top">MM/.test(big), "8 lenses: two even rows of 4, the second ruled off"); }
{ const L = (h, re) => { for (const [id, e] of A.ITEM) if (e.h.id === h && re.test(e.it.name)) return e; return null; };
  const md = e => e ? A.lensMod(e.it, A.lensSpec(e.it, e.s.id)) : undefined;
  const g1 = md(L("utopia", /^Sony E-Mount 24-70mm f\/2\.8 GM$/)), g2 = md(L("utopia", /^Sony FE 24-70mm f\/2\.8 GM II/));
  ok(g1 === undefined || (g1 && g2 && g1.one === "1'3\"" && g2.one === "8\"–1'"), "a version in the name picks its own close focus (24-70 GM 1'3\", GM II 8\"–1')");
  { const tls = md(L("fitussi", /High Speed MKIII \+ S\.S TLS/)), hs = md(L("utopia", /High Speed Prime T1\.3 Lens Set/i));
    ok(tls && tls.per[28] === "11\"" && tls.per[40] === "10\"" && tls.per[100] === "2'" && tls.per[50] === "2'4\"" && hs && hs.per[50] === "2'4\"" && !hs.per[28], "Fitussi's TLS High Speed set: its Standard Speeds 28, 40, 100 too (Ofir, on the lenses, 10.12); other High Speed sets as before"); }
  const af = L("utopia", /^Samyang E-Mount 35mm F\/2\.8 AF/); ok(!af || md(af).one === "1'2\"", "the Samyang AF 35 f/2.8: its own figure (0.35 m), not the cine 35's"); }

// --- The PDF helpers: from the site itself first (a network that blocks the CDN, Ofir 10.12), the CDN second; the service worker keeps the site's copies
{ const fs = require("fs"), path = require("path"), crypto = require("crypto"), root = path.join(__dirname, "..", "..");
  const swt = fs.readFileSync(path.join(root, "tools", "sw.template.js"), "utf8");
  ok(A.PDF_LIBS.length === 2 && A.PDF_LIBS.every(([g, p, sri, own]) => /^lib\//.test(own) && fs.existsSync(path.join(root, own)) && sri === "sha384-" + crypto.createHash("sha384").update(fs.readFileSync(path.join(root, own))).digest("base64") && swt.includes(`'${own}'`)), "the PDF helpers: the site's own copies, the same files as the CDN's (their fingerprints), kept by the service worker"); }
// --- PDFs on newer Chrome: html2canvas can't read color(srgb …) and the like, so every drawing goes through h2c, which turns them into rgb (Ofir, 10.12)
{ const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "js"), src = fs.readdirSync(dir).map(f => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
  ok(!/window\.html2canvas\((?!node, \{ \.\.\.opts)/.test(src) && (src.match(/await h2c\(/g) || []).length === 5 && A.H2C_COLOR.test("color(srgb 0.5 0.2 0.1)") && A.H2C_COLOR.test("0 0 3px oklch(0.6 0.1 200)") && !A.H2C_COLOR.test("rgb(26, 95, 180)") && !A.H2C_COLOR.test("rgba(0, 0, 0, 0)"), "every PDF drawing goes through h2c; a color html2canvas can't read is found, plain rgb is left alone"); }
// --- Lens card: the list's lenses with their close focus, three layouts
{ const m = A.newProduction({ houseId: "utopia", name: "Lens card test" }); A.app.productions.push(m); A.closeModal && A.closeModal();
  const add = re => { for (const [id, e] of A.ITEM) if (e.h.id === "utopia" && re.test(e.it.name)) { A.setQty(m, id, 1); return; } };
  add(/^ARRI Signature Prime LPL-Mount Lens Set Of 8$/); add(/^Cooke S4i T2\/14mm$/); add(/^Angenieux Optimo Zoom 24-290/); add(/^Fujinon MK18-55/); add(/^Zeiss Ultra Prime 10mm/);
  const R = A.lcRows(m);
  ok(R.sets.length === 1 && R.sets[0].lenses.length === 8 && R.sets[0].lenses[3].mm === "47" && R.sets[0].lenses[3].cf === "1'6\"", "the set: each lens with its close focus (47mm 1'6\")");
  ok(R.ones.length === 4 && R.ones.some(r => r.mm === "24–290" && r.cf === "4'") && R.ones.some(r => r.mm === "18–55" && r.macro === "1'3\"") && R.ones.some(r => r.mm === "10" && r.cf === "1'3\""), "single lenses and zooms: a row each, the macro too (the Ultra Prime 10 now 1'3\")");
  const o = { lay: "compact", ink: "color" }, c = A.lensCardHtml(m, o);
  ok(c.n === 12 && /class="lcard lc-lines lcc"/.test(c.html) && /<tr class="mm"><th>MM<\/th><td>18<\/td>/.test(c.html) && !/<tr class="t">/.test(c.html) && /class="lcc-g lcc-ones"><div class="lcc-n">Single lenses/.test(c.html), "compact: the set's name, its focal lengths over close focus, its one stop once; the single lenses a block of their own");
  ok(/<table class="lcc-o"><thead><tr><th>Lens<\/th><th class="n">MM<\/th><th class="n">T<\/th><th class="n">CF<\/th><th class="mac">Macro<\/th><\/tr><\/thead>/.test(c.html) && /<td class="nm">Angenieux Optimo[^<]*( <span class="lc-fd">Ø162 \(6x6 \/ adapter\)<\/span>)?<\/td><td class="n mm">24–290<\/td><td class="n">T2\.8<\/td><td class="n cf">4(&#39;|')<\/td>/.test(c.html), "compact, the single lenses: the same labels as the sets, the name, mm, stop and close focus each in a column");
  { const one = A.lensCardHtml(m, { lay: "one", style: "grid", col: "black" }).html;
    ok(/class="lcard lc-grid bw lct"/.test(one) && (one.match(/<tbody class="grp/g) || []).length === 2 && /<tbody class="grp ones">/.test(one) && /<tr class="h"><th colspan="2">mm<\/th><th class="n">Stop<\/th>/.test(one) && /<tr class="h"><th>Lens<\/th><th class="n">mm<\/th><th class="n">Stop<\/th>/.test(one) && !/lc-cols/.test(one), "one table: each set and the single lenses a block, its name above its column names; Grid design, black and white"); }
  ok(/--lc-a:#1a5fb4/.test(A.lensCardHtml(m, { lay: "compact", style: "bold", col: "blue" }).html) && /lc-bold/.test(A.lensCardHtml(m, { lay: "compact", style: "bold", col: "blue" }).html) && /lc-lines/.test(A.lensCardHtml(m, { lay: "one", style: "nope" }).html), "a design and a color of the card; an unknown one falls back to Lines, orange");
  ok(/style="--lck:1\.5;/.test(A.lensCardHtml(m, { lay: "compact", k: { compact: 1.5 } }).html) && /style="--lck:4;/.test(A.lensCardHtml(m, { lay: "one", k: { one: 9 } }).html) && /style="--lck:1;/.test(A.lensCardHtml(m, { lay: "one", k: { compact: 2 } }).html), "the size dragged: each layout its own, kept within 50%–400%");
  ok(A.lcStepK(1, 1) === 1.1 && A.lcStepK(1.37, 1) === 1.4 && A.lcStepK(1.37, -1) === 1.3 && Math.abs(A.lcStepK(1, -1) - .9) < 1e-9, "the size by − +: to the next tenth, up or down");
  A.app.settings.lcList = m.id; A.app.view = "lenscard"; const v = A.viewLensCard();
  ok((v.match(/data-act="lc-opt" data-k="lay"/g) || []).length === 2 && /id="lc-list"/.test(v) && /data-act="lc-save"/.test(v) && /Lens Cards/.test(v) && !/lc-grip/.test(v), "the page (Lens Cards): the list, two layouts, Save PDF; the card always fitted (no corner)");
  ok((v.match(/data-act="lc-k" data-v="-?1"/g) || []).length === 2 && (v.match(/data-act="lc-zoom" data-v="-?1"/g) || []).length === 2 && /id="lc-zl"[^>]*>1×</.test(v) && /data-act="lc-zoom" data-v="-1"[^>]*disabled/.test(v) && /class="lc-bar"/.test(v) && /data-act="lc-k1"[^>]*hidden/.test(v) && !/Actual size/.test(v), "under the card: its size with − +, back to the first size only once changed; the preview's zoom in steps, from 1×");
  A.app.productions.splice(A.app.productions.indexOf(m), 1); A.app.view = "home"; }

// --- AG (19.12): house #4: camera, lenses, accessories and all of grip; from sound only timecode and on-camera mics; a product page for every item
{ const g = A.houseById("ag"), all = h => h.categories.flatMap(c => c.subcategories.flatMap(s => s.items)), sub = (c, s) => ((g.categories.find(x => x.id === c) || {}).subcategories || []).find(x => x.id === s);
  const snd = g && g.categories.find(c => c.id === "sound");
  ok(g && g.name === "AG" && all(g).length > 700 && all(g).every(i => /^https:\/\/agcampro\.com\//.test(i.url || "") || i.generic), "AG: its catalog, every item with its page on agcampro.com (the generic cards the app adds aside)");
  ok(snd && snd.subcategories.map(s => s.id).join() === "sound_timecode,sound_camera_mics" && sub("grip", "fabrics_frames").items.length > 50, "AG: from sound only Timecode and On-camera Microphones; all of grip (fabrics and frames too)");
  ok(sub("display", "monitors").items.some(i => /Monitor Tray/i.test(i.name)) && !all(g).some(i => /^Key Features/i.test(i.name)) && all(g).some(i => i.brand === "Matthews") && !all(g).some(i => /Apple Box/.test(i.name) && i.brand === "Apple"), "AG: the monitor tray in Monitors (Ofir, 19.12), the broken name left out, makers read right (an apple box isn't Apple's)");
  const ls = sub("lenses", "cine_sets").items.find(i => /Cooke SP3/.test(i.name));
  ok(ls && ls.lens && ls.lens.count === 6 && ls.lens.stop === "T2.4", "AG: its lens sets with their lenses and stop (Cooke SP3: 6 lenses, T2.4)"); }
// --- Scan of 15.12, placed by Ofir (20.12): the Halow kit and its router in a Camera Control folder; a CPL is a polarizer; an Allure Mist Black filter in Allure
{ const it = (h, re) => { for (const [, e] of A.ITEM) if (e.h.id === h && re.test(e.it.name)) return e; return null; };
  const hal = it("different", /halow 1:2/i), rt = it("different", /mango travel router/i), cpl = it("utopia", /magmax jetmag pro true color cpl/i), al = it("different", /allure mist black diffusion/i), vm = it("different", /vertical camera mount for rs/i);
  ok(hal && hal.it.group === "Camera Control" && rt && rt.it.group === "Camera Control" && cpl && cpl.s.id === "polarizers" && al && al.it.group === "Allure Mist Black" && vm && vm.it.group === "Gimbal Accessories" && [...A.ITEM.values()].filter(e => /motor kit/i.test(e.it.name) && e.s.id === "follow_focus").every(e => e.it.group === "Wireless Follow Focus"), "scan 15.12: Camera Control folder, CPL in Polarizers, Allure in Allure Mist Black, the RS vertical mount with the gimbal accessories; a motor kit is a wireless follow focus, not a motor (Ofir 20.12)"); }
// --- Glikson (19.12): house #5, as AG: camera, lenses, accessories, all of grip; its timecode slate and intercom; no mics (Ofir's answers)
{ const g = A.houseById("glikson"), all = h => h.categories.flatMap(c => c.subcategories.flatMap(s => s.items)), sub = (c, s) => ((g.categories.find(x => x.id === c) || {}).subcategories || []).find(x => x.id === s);
  const snd = g && g.categories.find(c => c.id === "sound");
  ok(g && g.name === "Glikson" && all(g).length > 350 && all(g).every(i => /^https:\/\/www\.arielglikson\.com\/product-page\//.test(i.url || "") || i.generic), "Glikson: its catalog, every item with its page on arielglikson.com");
  ok(!snd && (sub("aks", "slates") || { items: [] }).items.some(i => /Timecode Slate/.test(i.name)) && !all(g).some(i => /MKE 600|ATR897|WASP 300|RODE DSLR/i.test(i.name)), "Glikson: from sound only its timecode slate, now in AKS; the mics left out (Ofir, 19.12 and 21.12)");
  ok(sub("camera_accessories", "intercoms").items.some(i => /Synco X-Talk/i.test(i.name)) && sub("lenses", "nikon_f").name === "Nikon F Mount (Stills)" && sub("lenses", "nikon_f").items.length === 2, "Glikson: the intercom in Intercoms, the Tokina Nikon F zooms in a folder of their own (Ofir, 19.12)");
  const ss = sub("lenses", "cine_sets").items.find(i => /Super Speed/.test(i.name)), ag = A.houseById("ag");
  ok(ss && ss.lens && ss.lens.count === 5 && ss.lens.stop === "T1.3" && !all(ag).some(i => /ECM-NV1|Beachtek/i.test(i.name)), "Glikson's Super Speeds: 5 lenses, T1.3; AG's gun mics are XLR only (no Sony shoe mic, no XLR adapter box)"); }
// --- Different (26.11): its catalog, and the grip and sound items picked at every house; a Grip the user made holds the catalog's Grip
{ const d = A.houseById("different"), u = A.houseById("utopia"), all = h => h.categories.flatMap(c => c.subcategories.flatMap(s => s.items));
  ok(d && all(d).length > 1000 && d.categories.some(c => c.id === "sound") && all(d).some(i => /Zeiss Ultra Prime 50mm/i.test(i.name)) && all(d).some(i => /Hollyland LARK MAX/i.test(i.name)), "Different: its camera department and lenses, and its picked sound");
  const g = u.categories.filter(c => /^grip$/i.test(c.name.trim()));
  ok(g.length === 1 && all({ categories: g }).some(i => /MOVMAX Slider 90cm/i.test(i.name)) && all(u).some(i => /ZOOM F8/i.test(i.name)), "Utopia: the picked grip in one Grip category, and its picked sound"); }
{ const keepS = A.app.settings; A.app.settings = { catalog: { utopia: JSON.parse(JSON.stringify(realStarter.catalog.utopia)) } };
  const r1 = A.migrateDups1(), ed = A.app.settings.catalog.utopia, r2 = A.migrateDups1();
  const nm = ed.newItems.map(d => d.name), ml = ed.newItems.find(d => d.name === "Matthews Matthellini Long");
  ok(r1 && !r2 && !nm.some(n => ["Danna Dolly", "Apple Box 10", "Apple Box 20", "Mafer"].includes(n)) && ml && ml.sku === "LA-MET" && ml.s === "clamps"
    && ed.hidden["utopia:matthews-matthellini-clamp"] && ed.items["utopia:utopia-apple-box-50x30x10"].name === "Utopia Apple Box 10"
    && ed.items["utopia:utopia-magliner-cart"].c === ed.cats.find(c => c.name === "AKS").id && nm.includes("Magliner HD"), "duplicates review: done once on the user's Utopia catalog");
  A.applyCatalog(); const h = A.houseById("utopia"), all = h.categories.flatMap(c => [c.direct, ...c.subcategories]).flatMap(s => s.items.map(i => [s.key, i.name]));
  ok(all.some(([k, n]) => k === "grip/clamps" && n === "Matthews Matthellini Short") && !all.some(([, n]) => n === "Matthews Matthellini Clamp"), "duplicates review: the Matthellinis sit in Clamps, the catalog one is gone");
  A.app.settings = keepS; A.applyCatalog(); }
{ const B = { items: { a: { name: "Old" }, b: { name: "Mine" } }, newItems: [{ id: "n1", name: "Box" }] };
  const S = { items: { a: { name: "New" } }, newItems: [{ id: "n1", name: "Box 10" }, { id: "n2", name: "Bag" }] };
  const U = { items: { a: { name: "Old" }, b: { name: "Mine 2" } }, newItems: [{ id: "n1", name: "Box" }, { id: "u1", name: "Own" }], gone: { n2: 1 } };
  const m = A.mergeEdits(S, U, B);
  ok(m.items.a.name === "New" && m.items.b.name === "Mine 2" && m.newItems.map(d => d.id + ":" + d.name).join() === "n1:Box 10,u1:Own", "catalog for everyone: the published layer under the user's own edits; what the user never touched takes the published one, what they deleted stays gone"); }
{ const fx6 = A.ITEM.get("utopia:sony-pxw-fx6"); const g = A.cardsFor({ items: {} }, fx6);
  ok(g.map(x => x[0]).join() === "CFexpress Type A,SD" && g.every(x => x[1].length), "cards for a camera: its card types, each with the house's cards"); }
// --- Lens card: lines from a Word list or typed by hand are matched to catalog lenses by name, or read from their own name
{ const m = A.newProduction({ houseId: "utopia", name: "Word list" }); A.app.productions.push(m);
  for (const n of ["ARRI Signature Prime Set Of 8", "Cooke S4i T2/32mm", "Zeiss 50mm", "Matte box MB-20", "Zeiss Master Macro 100 (PL Mount)"]) { const id = A.addCustomLine(m, n, "lenses"); m.items[id].qty = 1; }
  const R = A.lcRows(m), sig = R.sets.find(r => /Signature/.test(r.name));
  ok(sig && sig.lenses.length === 8 && sig.lenses[7].cf === "3'4\"", "a set typed by name: found in the catalog (Signature Prime set of 8), close focus and all");
  ok(R.ones.some(r => r.mm === "32" && r.cf === "1'") && R.ones.some(r => r.name === "Zeiss" && r.mm === "50" && !r.cf), "one lens matched by name; one that fits many (Zeiss 50mm) read from its own name, no close focus guessed");
  ok(!R.ones.some(r => /Matte/.test(r.name)) && R.ones.some(r => /Master Macro/.test(r.name) && r.cf === "1'1\u00be\""), "not a lens: left out; the Master Macro (no mm in its name) is in");
  A.app.productions.splice(A.app.productions.indexOf(m), 1); }
{ const m = A.newProduction({ houseId: "fitussi", name: "Thypoch" }); A.app.productions.push(m);
  for (const n of ["DZO Thypoch Simera-C set", "Thypoch Simera 21/28/35/50/75", "Thypoch Simera-C 21,28,35,50,75mm T1.5"]) { const id = A.addCustomLine(m, n, "lenses"); m.items[id].qty = 1; }
  const R = A.lcRows(m);
  ok(R.sets.length === 3 && R.sets.every(r => /Thypoch/.test(r.name) && r.lenses.length === 5 && r.lenses[4].cf === "1'10\""), "the DZO Thypoch set however it's written (another rental house's list too): found, each lens with its close focus");
  A.app.productions.splice(A.app.productions.indexOf(m), 1); }
// --- Lens card: a production with a 2nd Unit: picked once, both units' lenses, each under its unit
{ const m = A.newProduction({ houseId: "utopia", name: "Ronin 4D" }); A.app.productions.push(m);
  const q = A.copyProduction(m, { name: m.name, mainOf: m.id }); A.app.productions.push(q); m.unit2 = q.id; q.items = {};
  const add = (p, re) => { for (const [id, e] of A.ITEM) if (e.h.id === "utopia" && re.test(e.it.name)) { A.setQty(p, id, 1); return; } };
  add(q, /^DZOFilm Thypoch Simera-C/);
  let R = A.lcRows(m); ok(R.sets.length === 1 && R.units.length === 1 && R.units[0].label === "2nd Unit", "lenses only on the 2nd Unit: found from the production");
  A.app.settings.lcList = q.id; A.app.view = "lenscard"; let v = A.viewLensCard();
  ok((v.match(new RegExp('<option value="' + m.id + '"', "g")) || []).length === 1 && !v.includes('<option value="' + q.id + '"') && /Thypoch/.test(v), "the production once in the list picker (a 2nd Unit picked before comes to its production), its lenses shown");
  add(m, /^Cooke S4i T2\/14mm$/); R = A.lcRows(m);
  const c = A.lensCardHtml(m, { lay: "compact", ink: "color" }).html, t1 = A.lensCardHtml(m, { lay: "one", ink: "color" }).html;
  ok(R.units.length === 2 && /class="lc-u">Main Unit</.test(c) && /class="lc-u">2nd Unit</.test(c) && (t1.match(/<tr class="u">/g) || []).length === 2, "both units with lenses: each under its name");
  A.app.productions.splice(A.app.productions.indexOf(q), 1); A.app.productions.splice(A.app.productions.indexOf(m), 1); A.app.view = "home"; }

// --- settings on two phones: each setting's newer change wins, not the newer document
{ const T = 1000;
  const L = { favorites: { a: { name: "A" } }, look: { h: 200 }, haptics: true, me: { name: "Ofir", phone: "054" }, updatedAt: 5 * T, _t: { favorites: 5 * T, look: 2 * T, haptics: 1 * T, me: 1 * T } };
  const R = { favorites: {}, look: { h: 18 }, haptics: true, me: { name: "Ofir", phone: "054" }, updatedAt: 4 * T, _t: { favorites: 1 * T, look: 4 * T, haptics: 1 * T, me: 1 * T } };
  let m = A.setMerge(L, R);
  ok(m.s.favorites.a && m.s.look.h === 18 && m.fromL && m.fromR && m.s.updatedAt === 5 * T, "two phones changed different settings: both changes kept (a favorite from this phone, colors from the other)");
  m = A.setMerge(R, R); ok(!m.fromL && !m.fromR, "the same settings: nothing to take in or send");
  m = A.setMerge({ ...R, favorites: { b: 1, a: 2 } }, { ...R, favorites: { a: 2, b: 1 } }); ok(!m.fromL && !m.fromR, "the same content in another key order: no change");
  m = A.setMerge({ me: { name: "Ofir", phone: "054" }, updatedAt: 1 }, { me: {}, look: { h: 1 }, updatedAt: 9 }); ok(m.s.me.name === "Ofir" && m.s.look.h === 1 && m.fromL, "a name typed here is never lost to an account without one, even a newer one");
  m = A.setMerge({ favorites: { a: 1 }, updatedAt: 3 }, { favorites: { b: 1 }, look: { h: 5 }, updatedAt: 7 }); ok(m.s.favorites.b && !m.s.favorites.a && m.s.look.h === 5 && m.fromR && !m.fromL, "settings never stamped (an older version of the app): the newer document's");
  m = A.setMerge({ pcHide: undefined, updatedAt: 9, _t: { pcHide: 9 } }, { pcHide: true, updatedAt: 4 }); ok(!("pcHide" in m.s) && m.fromL, "a setting turned off here later than the account's: stays off");
  const was = JSON.parse(JSON.stringify(A.app.settings)); A.setPrevReset(); A.app.settings._t = { favorites: 7 }; A.app.settings.lcList = "zz"; A.setStamp();
  ok(A.app.settings._t.lcList > 0 && A.app.settings._t.favorites === 7 && Object.keys(A.app.settings._t).length === 2, "only the setting that changed gets the time"); A.app.settings = was; A.setPrevReset();
  ok(A.errText(new TypeError("x is undefined")) === "x is undefined" && A.errText({ reason: new Error("boom") }) === "boom", "an error's message, for the Control room");
}

// --- saved data carries its shape's version
{ const old = { id: "x", items: { a: { name: "Bolt", tx: 0, rx: 0, sets: 2, qty: 2 } } };
  A.upData(old, "production"); ok(old.v === A.SCHEMA && old.items.a.tx === 2 && old.items.a.rx === 2, "an older list is brought up to date as it's read (wireless sets as TX and RX), and marked with the version");
  const newer = { id: "y", v: A.SCHEMA + 1, items: { a: { tx: 0, rx: 0, sets: 2 } } }; A.upData(newer, "production");
  ok(newer.v === A.SCHEMA + 1 && newer.items.a.tx === 0, "a list from a newer app is left as it is");
  ok(A.newProduction({}).v === A.SCHEMA, "a new production has the version from the start"); }

// --- a kit of zooms (Laowa Ranger 16-30, 28-75, 75-180): three zooms, not six primes
{ for (const hid of ["fitussi", "utopia"]) { const m = A.newProduction({ houseId: hid, name: "Ranger" }); A.app.productions.push(m);
    for (const [id, e] of A.ITEM) if (e.h.id === hid && /Ranger.*(Kit|Set)/.test(e.it.name)) A.setQty(m, id, 1);
    const R = A.lcRows(m), k = R.sets[0];
    ok(R.sets.length === 1 && k.name === "Laowa " + (hid === "utopia" ? "Venus Optics Ranger Cine" : "Ranger") && k.lenses.map(x => x.mm + " " + x.cf).join(" | ") === "16–30 1'1\" | 28–75 1'7\" | 75–180 2'11\"", `${hid}'s Laowa Ranger kit: three zooms by their range, each with its close focus`);
    A.app.productions.splice(A.app.productions.indexOf(m), 1); }
  const e = [...A.ITEM.values()].find(x => /Ranger FF 3 Lens Kit/.test(x.it.name)), sp = A.lensSpec(e.it, e.s.id);
  ok(sp.zooms.length === 3 && sp.per.length === 3 && sp.per[1].f === 28 && sp.per[1].z[1] === 75, "the kit's spec: three zooms, each known by its wide end"); }

// --- formatted notes: bold, italic, underline, sizes, font, color, marker and bullets, the same in the PDF and in Word
{ const m = A.newProduction({ houseId: "utopia", name: "Notes", notes: "x" });
  m.notesRich = [{ runs: [{ t: "Pick up ", b: 1 }, { t: "at 7", c: "#c0392b", h: "#fff176", s: "l" }, { t: " please", i: 1, u: 1, f: "serif" }] }, { li: 1, runs: [{ t: "שני מוניטורים" }] }, { li: 1, runs: [{ t: "Cards", f: "mono" }] }];
  m.notes = A.ntPlain(m.notesRich); A.app.productions.push(m);
  ok(m.notes === "Pick up at 7 please\n• שני מוניטורים\n• Cards", "the plain text of formatted notes (for text exports and search)");
  const h = A.exportHtml(m);
  ok(/<b>Pick up <\/b><span style="color:#c0392b;background-color:#fff176;font-size:14.5px">at 7<\/span><span style="font-family:Georgia[^"]*"><i><u> please<\/u><\/i><\/span>/.test(h) && /<ul[^>]*><li dir="auto">שני מוניטורים<\/li><li dir="auto"><span style="font-family:'Courier New'/.test(h), "the PDF: each run with its format, bullets as a list");
  const x = A.docxXml(m);
  ok(/<w:b\/><w:bCs\/>.*Pick up /.test(x) && /<w:color w:val="C0392B"\/><w:sz w:val="27"\/><w:szCs w:val="27"\/><w:shd w:val="clear" w:color="auto" w:fill="FFF176"\/><\/w:rPr><w:t xml:space="preserve">at 7/.test(x) && /<w:rFonts w:ascii="Georgia"[^>]*\/><w:i\/><w:iCs\/><w:u w:val="single"\/>/.test(x) && /<w:bidi\/>.*• .*שני מוניטורים/.test(x), "Word: bold, color, size, marker, font, italic, underline; a Hebrew bullet line right to left");
  A.app.productions.splice(A.app.productions.indexOf(m), 1); }

// --- wireless sets: Teradek and Hollyland take extra receivers; other makers' sets are 1:1, whole sets only (Ofir's list)
{ const m = A.newProduction({ houseId: "utopia", name: "WL" }); A.app.productions.push(m);
  const find = re => [...A.ITEM].find(([id, e]) => e.h.id === "utopia" && re.test(e.it.name))[0];
  const vr = find(/^Vrriis WL087/), td = find(/Bolt 6 LT 750/), hl = find(/^Hollyland Cosmo C2/);
  ok(A.wlEven(vr) && !A.wlEven(td) && !A.wlEven(hl), "Vrriis is 1:1; Teradek and Hollyland take extra receivers");
  A.setQty(m, vr, 1); A.setQty(m, vr, 2, "rx");
  ok(m.items[vr].tx === 2 && m.items[vr].rx === 2 && A.lineQty(m.items[vr]) === 2, "one more receiver on a 1:1 set is one more set (2 TX, 2 RX)");
  ok(!/data-act="txrx"/.test(A.ctlHtml(m, vr)) && /data-act="cinc"/.test(A.ctlHtml(m, vr)), "a 1:1 set's counter counts sets, with no TX/RX drawer");
  A.setQty(m, td, 1); A.setQty(m, td, 2, "rx");
  ok(m.items[td].tx === 1 && m.items[td].rx === 2 && /data-act="txrx"/.test(A.ctlHtml(m, td)), "a Teradek set still takes an extra receiver, its drawer there");
  const old = { id: "o", v: 1, items: { [vr]: { name: "Vrriis WL087 II Wireless Transmission Set", tx: 1, rx: 3, sets: 1, qty: 1 } } };
  A.upData(old, "production"); ok(old.items[vr].tx === 3 && old.items[vr].rx === 3 && old.v === A.SCHEMA, "an older list with an uneven 1:1 set: whole sets, the larger count");
  A.app.productions.splice(A.app.productions.indexOf(m), 1); }

// --- a camera's field labels are words alone, so a value starts on its label's line (Ofir 20.12)
{ const pc = A.newProduction({ houseId: "utopia", name: "LT" }); A.app.productions.push(pc);
  const am = [...A.ITEM].find(([id, e]) => e.h.id === "utopia" && /^ARRI Alexa Mini$/.test(e.it.name))[0]; A.setQty(pc, am, 2);
  A.app.settings.camList = pc.id; const cs = A.camsOf(pc); A.camAutoFill && A.camAutoFill(pc);
  const c = A.camsOf(pc)[1] || A.camsOf(pc)[0]; c.col = "#e8f20c"; const h = A.camFormHtml(pc, c);
  ok(/<span class="cr-l">Wireless <span class="nw">video/.test(h) && !/<span class="cr-l"><span class="tl-c/.test(h), "a camera's labels: no icon before the words");
  A.app.productions.splice(A.app.productions.indexOf(pc), 1); }

// --- rental forms: reading Utopia's form (words with their places, as the PDF reader gives them; a made-up form, no real names)
{ const W = (s, x, y, w, r, f, h) => ({ s, x, y, w, r: r !== undefined ? r : /[\u0590-\u05FF]/.test(s), f: f || "F3", h: h || 7.15 });
  ok(A.rfText([W("מוניטור", 503, 329, 20), W("Sony LMD-A170", 440, 329, 60, false)]) === "מוניטור Sony LMD-A170", "a line reads right to left, its Latin part left to right");
  ok(A.rfText([W("סט", 520, 10, 8), W("משדר", 500, 10, 15), W("750 LT", 470, 10, 25, false), W("Bolt 6", 440, 10, 25, false)]) === "סט משדר Bolt 6 750 LT", "a run of Latin words keeps its order");
  const B = (s, x, y, w) => W(s, x, y, w, true, "F2", 6.95);
  const p1 = [W("ציוד", 536, 730, 20), W("ברשות", 487, 730, 30), W("הלקוח", 441, 730, 30),
    W("השכרה", 519, 705, 20), W(":", 514, 705, 5, false), W("700/111111", 256, 705, 76, false),
    W("לקוח", 540, 665, 17), W(":", 537, 665, 3, false), W("הפקות", 480, 665, 23), W("טסט", 455, 665, 15),
    W("Date Out:", 36, 665, 39, false), W("01/09/25 11:20", 130, 665, 60, false), W("תאריך", 261, 665, 22), W("הנפקה", 234, 665, 24),
    W("פרויקט", 532, 652, 25), W(":", 529, 652, 3, false), W("הצעיר", 462, 652, 20), W("החתול", 485, 652, 25),
    B("כמות", 548, 547, 14), B("דגם", 512, 547, 11), B("תכולה", 375, 547, 18), B("פיסית", 356, 547, 17), B("הערות", 193, 547, 18), B("מספר", 86, 547, 16), B("אוטופי", 66, 547, 18),
    B("מוניטור", 470, 537, 21),
    W("2", 560, 526, 4, false, "F1"), W("מוניטור", 503, 525, 20), W("Sony LMD-A170", 440, 525, 60, false), W(":LMD-A170 - 944", 330, 525, 60, false), W("944 ,798", 75, 525, 28, false),
    W("*", 386, 515, 3, false), W("כבל", 375, 515, 10), W("BNC", 358, 515, 15, false),
    B("אלחוטי", 471, 500, 18),
    W("1", 560, 490, 4, false, "F1"), W("קורא", 509, 490, 13), W("כרטיסים", 484, 490, 23), W("CFexpress Type A /", 420, 490, 62, false), W("488", 91, 490, 12, false),
    W("SD", 513, 480, 10, false),
    W("עמוד", 90, 23, 13), W("1", 78, 24, 4, false)];
  const p2 = [W("השכרה", 518, 703, 20), W("700/111111", 256, 702, 76, false), W("המשך", 543, 688, 14), W("...", 537, 688, 6, false),
    W("6", 560, 660, 4, false, "F1"), W("V-LOCK 250", 450, 660, 50, false), W("272 ,281", 75, 660, 28, false),
    W("טבלת", 520, 600, 20), W("עזר", 500, 600, 15), W("3", 560, 590, 4, false, "F1"), W("כבל", 503, 590, 20)];
  const r = A.rfParse([p1, p2]);
  ok(r.ok && r.house === "utopia" && r.no === "700/111111" && r.project === "החתול הצעיר" && r.client === "הפקות טסט" && r.outIso === "2025-09-01" && r.title === "ציוד ברשות הלקוח", "a form's head: house, rental no., project, client, date out, title");
  ok(r.rows.length === 3 && r.rows[0].qty === 2 && r.rows[0].model === "מוניטור Sony LMD-A170" && r.rows[0].cat === "מוניטור" && r.rows[0].nums === "944,798", "a row: quantity, model, its category, its Utopia numbers");
  ok(r.rows[1].model === "קורא כרטיסים CFexpress Type A / SD" && r.rows[1].cat === "אלחוטי", "a model on two lines reads as one");
  ok(r.rows[2].qty === 6 && r.rows[2].model === "V-LOCK 250" && r.rows[2].cat === "אלחוטי", "rows go on on the next page, under the last category; the summary table after them is left out");
  ok(r.rows[0].cont.length === 2 && /כבל BNC/.test(r.rows[0].cont[1]), "what's in it (the physical contents) stays with its row");
  // which list it goes into
  const pa = A.newProduction({ houseId: "utopia", name: "החתול הצעיר", prep: "2025-08-30", shootStart: "2025-09-02", shootEnd: "2025-09-10" }), pb = A.newProduction({ houseId: "utopia", name: "משהו אחר", prep: "2025-09-01" });
  A.app.productions.push(pa, pb);
  ok(A.rfMatch(r)[0].p === pa, "the form goes to the list with the project's name");
  pa.forms = [{ id: "rfx", no: "700/111111" }]; pa.name = "Other"; ok(A.rfMatch(r)[0].p === pa, "the same rental number again: the list that already has its form");
  { const q = { forms: [{ id: "b", house: "utopia", no: "2", filed: 200 }, { id: "a", house: "utopia", no: "1", at: 100 }, { id: "c", house: "utopia", no: "3", filed: 300 }, { id: "x", house: "fitussi", filed: 50 }] }, V = A.rfVersions(q);
    ok(V.lists.length === 2 && V.lists[0].map(f => f.id).join() === "c,b,a" && V.ver.get(q.forms[2]) === 3 && V.ver.get(q.forms[1]) === 1 && V.lists[1][0].id === "x" && V.ver.get(q.forms[3]) === 1, "rental forms by version: per house, the newest first, the first in is version 1");
    ok(A.rfNextVer(q, { id: "d", house: "utopia" }) === 4 && A.rfNextVer(q, { id: "e", house: "different" }) === 1, "a new form from that house: the next version; from another house: its first"); }
  ok(!A.copyProduction(pa).forms, "a copy of a list starts without the house's forms");
  A.app.productions.splice(A.app.productions.indexOf(pa), 1); A.app.productions.splice(A.app.productions.indexOf(pb), 1); }

// --- forms from mail: the script the maker pastes into Apps Script, as the app copies it
{ let okGs = true; try { new Function(A.MAIL_GS); } catch (e) { okGs = false; }
  ok(okGs && /function setup\(\)/.test(A.MAIL_GS) && A.MAIL_GS.includes("/\\.pdf$/i") && A.MAIL_GS.includes('"users/" + u + "/inbox/"'), "the mail script copies whole: it runs, its patterns keep their backslashes, it writes where the app reads");
  const mf = JSON.parse(A.MAIL_MANIFEST);
  ok(mf.oauthScopes.includes("https://www.googleapis.com/auth/datastore") && mf.oauthScopes.includes("https://www.googleapis.com/auth/gmail.readonly") && mf.dependencies.enabledAdvancedServices[0].serviceId === "gmail", "its settings: reads mail only, writes the app's database, the Gmail service on"); }

// --- Notes: its own page from the home screen; a Checklist tab (the Prep Checklist's to-do, the same lines) and the Notepad
{ const p = A.newProduction({ houseId: "utopia", name: "NT", notes: "On the list", pad: "Prep Sunday", padRich: [{ runs: [{ t: "Prep Sunday" }] }] }); A.app.productions.push(p);
  A.pcData(p).todo.push({ id: "a", t: "Order 20 cards", done: true }, { id: "b", t: "Call the house", done: false });
  A.app.settings.ntList = p.id; A.app.view = "notes"; const h = A.viewNotes();
  ok(/data-v="check"[^>]*>Checklist<span class="num">1\/2<\/span>/.test(h) && /data-v="pad"[^>]*>Notepad/.test(h) && /id="nt-list"/.test(h), "Notes: a production to pick, and two tabs: Checklist (with its count) and Notepad");
  ok(A.ntTodo().list === A.pcData(p).todo && /Call the house[\s\S]*Order 20 cards/.test(h) && /Prep Sunday/.test(h) && !/On the list/.test(h), "the checklist is the production's own to-do (lines still to do first); the notepad its own notes (not the note on the list)");
  ok(/data-act="nt-reset"[^>]*>[\s\S]*?Reset/.test(h) && !/nt-clear/.test(h), "the checklist's button: Reset while a line is ticked");
  { const t = A.pcData(p).todo; t.forEach(x => { x.done = false; }); const h2 = A.viewNotes(); ok(/data-act="nt-clear"[^>]*>[\s\S]*?Delete list/.test(h2) && !/data-act="nt-reset"/.test(h2), "nothing ticked: the same button deletes the list"); t[0].done = true; }
  A.app.settings.ntList = "none"; ok(A.ntCur() === null && A.ntTodo().list === A.pcData(null).todo, "with no list: the user's own checklist");
  A.app.formFor = p.id; A.app.view = "form"; { const fh = A.viewForm(); ok(/id="f-notes"/.test(fh) && /On the list/.test(fh) && !/Prep Sunday|nt-tabs/.test(fh), "the production's details hold the note on the list (not the Notes page's notepad)"); }
  A.app.formFor = null; A.app.view = "home"; delete A.app.settings.ntList; A.app.productions.splice(A.app.productions.indexOf(p), 1); }

// --- the notepad's alignment: left, center or right a paragraph, kept, shown, and in Word (a Hebrew paragraph's sides are its own)
{ const m = [{ runs: [{ t: "שלום" }], al: "l" }, { runs: [{ t: "Hello" }], al: "r" }, { runs: [{ t: "Mid" }], al: "c" }, { runs: [{ t: "plain" }] }];
  const h = A.ntHtml(m, false); ok(/text-align:left[^>]*>שלום/.test(h) && /text-align:right[^>]*>Hello/.test(h) && /text-align:center[^>]*>Mid/.test(h) && /<div dir="auto">plain/.test(h), "the editor and the page draw each paragraph where it was aligned");
  const d = A.ntDocx(m); const ps = d.split("</w:p>");
  ok(/<w:bidi\/>[\s\S]*<w:jc w:val="right"\/>/.test(ps[0]) && /<w:jc w:val="right"\/>/.test(ps[1]) && !/<w:bidi\/>/.test(ps[1]) && /<w:jc w:val="center"\/>/.test(ps[2]) && !/<w:jc/.test(ps[3]), "Word: Hebrew aligned left is its far side (right in Word's terms); English as it is; none stays the language's own");
  ok(/<w:jc w:val="center"\/>/.test(A.ntDocx([{ runs: [{ t: "x" }] }], { center: true })) && /<w:jc w:val="left"\/>/.test(A.ntDocx([{ runs: [{ t: "x" }], al: "l" }], { center: true })), "a paragraph's own alignment wins over the page's centered notes"); }

// --- catalog order: the lens view by format follows the manufacturers' order set while editing; lists follow what Add Gear shows
{ const U = A.houseById("utopia"), saved = JSON.parse(JSON.stringify(A.app.settings.catalog || {}));
  const p = A.newProduction({ name: "Order", houseId: "utopia" }); A.app.productions.push(p); A.app.pid = p.id;
  const sk = "lenses/cine_primes", gs = A.subGroupNames(U, A.houseById("utopia")._subs.get(sk)), last = gs[gs.length - 1];
  A.moveGroup(U, sk + "/" + last, sk, gs[0], false);
  Object.assign(A.app, { editCat: false, cat: "lenses", q: "" }); A.app.open.add("lenses"); A.app.open.add(sk);
  const h = A.treeHtml(p, U), part = h.slice(h.indexOf(`data-k="${sk}"`)), fmt = part.slice(part.indexOf('class="brand fmt"'));
  const heads = [...fmt.slice(0, fmt.indexOf("</details>")).matchAll(/class="mfr-name"[^>]*>([^<]+)</g)].map(m => m[1]);
  ok(heads.length > 1 && (heads[0] === last || !heads.includes(last)) && A.subGroupNames(U, U._subs.get(sk))[0] === last, `lenses by format: a manufacturer moved first while editing (${last}) leads its format too`);
  const s = U._subs.get("camera_accessories/mattebox"), bs = A.brandsIn(U, s.key);
  A.moveBrand(U, s.key, bs[bs.length - 1], s.key, bs[0], false);
  const first = A.brandsIn(U, s.key)[0];
  ok(A.shownOrder(U, U._subs.get(s.key))[0] === U._subs.get(s.key).items.find(it => it.brand === first).id, "a manufacturer list: the one moved to the top is first in the order lists follow");
  const ia = U._subs.get(s.key).items.find(it => it.brand === first), ib = U._subs.get(s.key).items.find(it => it.brand !== first && it.section === ia.section);
  if (ib) { p.items[ib.id] = { qty: 1, section: ib.section, name: ib.name }; p.items[ia.id] = { qty: 1, section: ia.section, name: ia.name };
    const ln = A.linesBySection(p)[ia.section].map(([id]) => id); ok(ln.indexOf(ia.id) < ln.indexOf(ib.id), "the Camera List follows: that manufacturer's gear comes first"); }
  A.app.settings.catalog = saved; A.applyCatalog(); A.app.editCat = false; A.app.cat = "all";
  A.app.productions.splice(A.app.productions.indexOf(p), 1); }

// --- dragging in the catalog: the label says where in its own list a moved thing lands
{ const U = A.houseById("utopia"), p = A.newProduction({ name: "DL", houseId: "utopia" }); A.app.productions.push(p); A.app.pid = p.id;
  const subs = U.categories.find(c => c.id === "camera").subcategories;
  Object.assign(A.drag, { kind: "csub", id: subs[1].key });
  ok(A.dropLabel({ cat: "camera", ref: subs[0].key, after: false }) === "before " + subs[0].name, "a subcategory moved within its category: \"before <the one below it>\"");
  ok(A.dropLabel({ cat: "lenses", ref: null }) === U.categories.find(c => c.id === "lenses").name, "into another category: that category's name");
  const its = U._subs.get("camera/cinema").items.filter(it => it.brand === "ARRI");
  Object.assign(A.drag, { kind: "cat", id: its[2].id });
  ok(A.dropLabel({ key: "camera/cinema/ARRI", ref: its[0].id, after: true, brand: undefined }) === "after " + its[0].name, "an item moved within its folder: \"after <that item>\"");
  Object.assign(A.drag, { kind: "cgrp", id: "camera/cinema/Sony" });
  ok(A.dropLabel({ sub: "camera/cinema", ref: "ARRI", after: false }) === "before ARRI", "a folder moved within its subcategory: \"before ARRI\"");
  Object.assign(A.drag, { kind: undefined, id: undefined, pending: false, on: false });
  A.app.productions.splice(A.app.productions.indexOf(p), 1); }

// --- items in no folder can sit among the folders: below the last subcategory, after a folder, and back on top
{ const U = A.houseById("utopia"), saved = JSON.parse(JSON.stringify(A.app.settings.catalog || {}));
  const p = A.newProduction({ name: "Loose", houseId: "utopia" }); A.app.productions.push(p); A.app.pid = p.id;
  const c = U.categories.find(x => x.subcategories.length >= 2), keys = c.subcategories.map(x => x.key), last = keys[keys.length - 1];
  const [a, b, d] = ["Loose A", "Loose B", "Loose C"].map(n => A.createOwnItem(U, { s: c.id + "/_", name: n }));
  ok(A.placeLoose(U, a, { side: "after", boxId: c.id, folder: last }), "an item dropped by the last subcategory's lower edge goes below it");
  A.syncLoose(U, b, a);   // b dropped on a
  Object.assign(A.app, { editCat: true, cat: c.id, q: "" }); A.app.open.add(c.id);
  let html = A.treeHtml(p, U), body = html.slice(html.indexOf('class="cat-body"'));
  const iLast = body.indexOf(`data-k="${last}"`), iA = body.indexOf(`data-row="${a}"`), iB = body.indexOf(`data-row="${b}"`), iD = body.indexOf(`data-row="${d}"`);
  ok(iD < body.indexOf(`data-k="${keys[0]}"`) && iLast < iA && iLast < iB, "the category shows them: one still above the subcategories, two below the last one");
  A.app.editCat = false; html = A.treeHtml(p, U); body = html.slice(html.indexOf('class="cat-body"'));
  ok(body.indexOf(`data-row="${a}"`) > body.indexOf(`data-k="${last}"`), "the same when not editing");
  global.RANK = null; A.applyCatalog(); const r = A.catRank(), lastIds = U._subs.get(last).items.map(x => x.id);
  ok(lastIds.every(id => r.get(id) < r.get(a)) && r.get(d) < r.get(U._subs.get(keys[0]).items[0]?.id ?? Infinity), "lists and the document follow: after the last subcategory's gear");
  ok(A.placeLoose(U, a, { side: "before", boxId: c.id, folder: keys[0] }) && A.looseBlocks(U, c.id, U.categories.find(x => x.id === c.id).direct.items, keys, new Set(keys)).get("").some(x => x.id === a), "dropped by the first one's upper edge: back above them all");
  const g = U.categories.flatMap(x => x.subcategories).find(x => x.groupBy && A.subGroupNames(U, x).length >= 2);
  if (g) { const gs = A.subGroupNames(U, g), o = A.createOwnItem(U, { s: g.key, name: "Loose in sub", g: "__none" });
    A.placeLoose(U, o, { side: "after", boxId: g.key, folder: gs[0] });
    const so = A.shownOrder(U, U._subs.get(g.key)), firstG = U._subs.get(g.key).items.filter(x => A.grpOf(x, U._subs.get(g.key)) === gs[0]).map(x => x.id);
    ok(so.indexOf(o) > Math.max(...firstG.map(id => so.indexOf(id))), "in a subcategory with folders: an item in none can sit after a folder too"); }
  A.app.settings.catalog = saved; A.applyCatalog(); A.app.editCat = false; A.app.cat = "all";
  A.app.productions.splice(A.app.productions.indexOf(p), 1); }


// --- the app never makes a folder the user did not: items put in a subcategory lie in it as put there
{ const U = A.houseById("utopia"), saved = JSON.parse(JSON.stringify(A.app.settings.catalog || {}));
  const ck = A.addFolder(U, "camera_accessories", "Cables");
  const a = A.createOwnItem(U, { s: "camera_accessories/_", name: "BNC Drum" }), b = A.createOwnItem(U, { s: "camera_accessories/_", name: "BNC Jumpers" });
  const sony = [...A.ITEM.values()].find(e => e.h.id === "utopia" && e.it.brand === "Sony" && !e.it.own).it.id;
  for (const id of [a, b, sony]) A.moveCatItem(U, id, ck);
  const sub = A.ITEM.get(a).s;
  ok(sub.key === ck && [a, b, sony].every(id => A.grpOf(A.ITEM.get(id).it, A.ITEM.get(id).s) === ""), "moved into a subcategory the user made: loose in it, no Generic or Sony folder made");
  const n = A.createOwnItem(U, { s: ck, name: "BNC Cable 20m" });
  ok(A.grpOf(A.ITEM.get(n).it, A.ITEM.get(n).s) === "", "a new item there: loose in it too");
  const c = A.createOwnItem(U, { s: "camera_accessories/_", name: "Odd cable" });
  A.moveCatItem(U, c, "camera/cinema");
  ok(A.grpOf(A.ITEM.get(c).it, A.ITEM.get(c).s) === "", "an item with no manufacturer moved into a rental house's subcategory: loose, no Generic folder");
  const arri = [...A.ITEM.values()].find(e => e.h.id === "utopia" && e.it.brand === "ARRI" && e.s.key !== "camera/cinema" && !e.s.groupBy).it.id;
  A.moveCatItem(U, arri, "camera/cinema");
  ok(A.grpOf(A.ITEM.get(arri).it, A.ITEM.get(arri).s) === "ARRI", "…but into the ARRI folder that is already there, an ARRI item joins it");
  A.app.settings.catalog = saved; A.applyCatalog(); }

// --- page layouts: one column, Media beside Camera and Lens, two columns; the same in Word
{ const fsx = require("fs"), keep = A.app.settings.docCols;
  for (const m of ["one", "media", "two"]) {
    A.app.settings.docCols = m;
    const x = A.docxXml(p), h = A.exportHtml(p);
    if (process.argv[2]) fsx.writeFileSync(process.argv[2].replace("document.xml", "doc-" + m + ".xml"), x);
    const bands = (h.match(/class="cl-band"/g) || []).length, wb = (x.match(/<w:gridCol w:w="4619"\/>/g) || []).length;
    ok(m === "one" ? !bands && !wb : bands === 1 && wb === 2, `layout "${m}": ${m === "one" ? "no columns" : "one band of two columns"}, in the page and in Word`);
  }
  A.app.settings.docCols = keep; }
{ const id = [...A.ITEM.keys()].find(k => k.startsWith("utopia:") && A.ITEM.get(k).s.id === "monitors"), own = A.ITEM.get(id).it.name;
  const items = A.impItems([{ on: true, qty: 2, id, name: "x", nm: "My monitor", note: "", ndc: [] }, { on: true, qty: 1, id: "", name: "gaffer tape", nm: "Gaffer tape 2in", note: "", ndc: [] }]);
  const q = A.newProduction({ name: "Nm", houseId: "utopia" }); A.applySavedList(q, { items }, 1, "add");
  ok(q.items[id].name === "My monitor" && q.items[id].orig === own && q.items[id].qty === 2 && Object.values(q.items).some(l => l.name === "Gaffer tape 2in"),
    "Check the import: a name changed with the pencil goes into the list; the item keeps its own as orig (Ofir 21.12)"); }
{ const q = A.newProduction({ name: "Disp", houseId: "different", byCat: true }); A.app.productions.push(q);
  const G = { monitors: 0, wireless_video: 1, video_distribution: 2 };
  const pick = (sub, n) => [...A.ITEM.keys()].filter(k => k.startsWith("different:") && A.ITEM.get(k).s.id === sub && A.dispGroup(k, {}) === G[sub]).slice(0, n);
  for (const id of [...pick("video_distribution", 1), ...pick("wireless_video", 1), ...pick("monitors", 2)]) A.setQty(q, id, 1);
  const sid = A.allSections(q).find(s => /^display$/i.test(A.secName(s.id))).id, rows = A.secRows(sid, A.linesBySection(q)[sid]);
  ok(rows.map(r => r.grp).join("") === "0012" && rows.map(r => r.gl || "").join("|") === "Monitors||Wireless video|Cables & distribution",
    "Display in the final list: monitors, then wireless video, then the rest, each group's first line carrying its label (Ofir 21.12)");
  const h = A.exportHtml(q), x = A.docxXml(q);
  ok((h.match(/class="cl-gl"/g) || []).length === 3 && /Wireless video/.test(x) && /Cables &amp; distribution/.test(x), "the labels in the page (PDF) and in Word");
  ok(A.dispGroup("x", { name: "SmallHD 703 Monitor" }) === 0 && A.dispGroup("x", { name: "Teradek Bolt 6 XT 750 TX/RX" }) === 1 && A.dispGroup("x", { name: "Monitor mount 1/4\"" }) === 3
    && A.dispGroup("x", { name: "SDI fiber extender transmitter" }) === 2 && A.dispGroup("x", { name: "BNC cable 10m" }) === 2 && A.dispGroup("x", { name: "7\" sun hood" }) === 3, "a line typed in goes to its group by its name; what fits none, to the end");
  { const en = [...A.linesBySection(q)[sid], ["typed-x", { name: "Monitor mount 1/4\"", qty: 1 }]], rr = A.secRows(sid, en), last = rr[rr.length - 1];
    ok(last.grp === 3 && last.hr && !last.gl && rr.filter(r => r.hr).length === 1, "what fits none of the three: last, under a hairline, no label (Ofir 21.12)"); }
  { const inMon = re => [...A.ITEM.keys()].find(k => A.ITEM.get(k).s.id === "monitors" && re.test(A.ITEM.get(k).it.name));
    const cage = inMon(/monitor cage/i), evf = inMon(/z-finder evf/i), vm = [...A.ITEM.keys()].find(k => A.ITEM.get(k).s.id === "wireless_video" && /v mount/i.test(A.ITEM.get(k).it.name));
    ok(cage && A.dispGroup(cage, {}) === 3 && (!evf || A.dispGroup(evf, {}) === 0) && (!vm || A.dispGroup(vm, {}) === 1), "a monitor's accessory a house files with the monitors goes with the rest; an EVF and a V-Mount receiver stay"); }
  const q1 = A.newProduction({ name: "One", houseId: "different", byCat: true }); for (const id of pick("monitors", 2)) A.setQty(q1, id, 1);
  ok(!A.secRows(sid, A.linesBySection(q1)[sid]).some(r => r.gl), "monitors alone: no label");
  A.app.productions.pop(); }
{ const keep = A.app.settings.docCols, q = A.newProduction({ name: "M2", houseId: "utopia", byCat: true }); A.app.productions.push(q);
  const pick = c => [...A.ITEM.keys()].find(k => k.startsWith("utopia:") && A.ITEM.get(k).c.id === c);
  for (const c of ["camera", "lenses", "media", "grip"]) A.setQty(q, pick(c), 1);
  A.app.settings.docCols = "media"; const h = A.exportHtml(q), x = A.docxXml(q);
  const band = h.slice(h.indexOf('class="cl-band"'), h.indexOf('data-sec="c:power"'));   // the band, then the rest one under the other
  ok((h.match(/class="cl-band"/g) || []).length === 1 && /data-sec="c:camera"[\s\S]*data-sec="c:lenses"[\s\S]*data-sec="c:media"/.test(band) && h.indexOf('data-sec="c:power"') > h.indexOf('class="cl-band"') &&(x.match(/<w:gridCol w:w="4619"\/>/g) || []).length === 2,
    "format 2 on a list laid out by its house's categories: Media beside Cameras and Lenses, in the page and in Word (Ofir 21.12)");
  A.app.productions.pop(); A.app.settings.docCols = keep; }

// --- a folder made a subcategory of its category; the subcategory left empty goes
{ const U = A.houseById("utopia"), saved = JSON.parse(JSON.stringify(A.app.settings.catalog || {}));
  const s1 = A.addFolder(U, "camera_accessories", "Sub One"), g = A.addFolder(U, s1, "Sub Two");
  const a = A.createOwnItem(U, { s: s1, g: "Sub Two", name: "Thing A" }), b = A.createOwnItem(U, { s: s1, g: "Sub Two", name: "Thing B" });
  const cat = U.categories.find(c => c.id === "camera_accessories"), first = cat.subcategories[0].key;
  const r = A.promoteGroup(U, g, "camera_accessories", first, false);
  const c2 = A.houseById("utopia").categories.find(c => c.id === "camera_accessories");
  ok(r && c2.subcategories[0].name === "Sub Two" && A.ITEM.get(a).s.key === r.key && A.ITEM.get(b).s.key === r.key && A.grpOf(A.ITEM.get(a).it, A.ITEM.get(a).s) === "", "a folder made a subcategory: first in its category, its items loose in it");
  ok(r.removed === "Sub One" && !c2.subcategories.some(x => x.key === s1), "the subcategory it came from, left empty, is deleted");
  // a rental house subcategory with one folder: hidden once empty, back when gear goes in again
  const hs = c2.subcategories.find(x => !x.custom && !x.groupBy && A.subGroupNames(U, x).length >= 1 && x.items.length);
  const names = A.subGroupNames(U, hs); let last = null;
  for (const n of names) last = A.promoteGroup(U, hs.key + "/" + n, "camera_accessories", null, true);
  const loose = A.subByKey(U, hs.key)?.items.length || 0;
  if (!loose) { ok(last.removed === hs.name && !A.houseById("utopia").categories.find(c => c.id === "camera_accessories").subcategories.some(x => x.key === hs.key), "a rental house subcategory left empty is taken off");
    A.moveCatItem(U, a, hs.key); ok(A.houseById("utopia").categories.find(c => c.id === "camera_accessories").subcategories.some(x => x.key === hs.key), "…and shows again when gear is put in it"); }
  A.app.settings.catalog = saved; A.applyCatalog(); }

// --- a subcategory made a category of its own
{ const U = A.houseById("utopia"), saved = JSON.parse(JSON.stringify(A.app.settings.catalog || {}));
  const s1 = A.addFolder(U, "camera_accessories", "Cables"), g = A.addFolder(U, s1, "BNC");
  const a = A.createOwnItem(U, { s: s1, g: "BNC", name: "BNC Drum" }), b = A.createOwnItem(U, { s: s1, name: "XLR 10m" });
  const r = A.promoteSub(U, s1, "camera_accessories", true);
  const H2 = A.houseById("utopia"), ci = H2.categories.findIndex(c => c.id === r.id), nc = H2.categories[ci];
  ok(nc && nc.name === "Cables" && H2.categories[ci - 1].id === "camera_accessories", "a subcategory made a category: right after the one it was in");
  ok(A.ITEM.get(b).s === nc.direct && A.ITEM.get(a).s.name === "BNC" && A.ITEM.get(a).c.id === r.id, "its folder became a subcategory, its loose items the category's own");
  ok(!H2.categories.find(c => c.id === "camera_accessories").subcategories.some(x => x.key === s1), "and it is gone from where it was");
  A.app.settings.catalog = saved; A.applyCatalog(); }

// --- folders inside folders, as deep as wanted
{ const U = A.houseById("utopia"), saved = JSON.parse(JSON.stringify(A.app.settings.catalog || {})), S = A.GSEP;
  const nSony = A.subByKey(U, "camera/cinema").items.filter(x => A.grpOf(x, A.subByKey(U, "camera/cinema")) === "Sony").length;
  let k = A.placeGroup(U, "camera/cinema/Sony", "camera/cinema", { into: "ARRI" });
  ok(k === "camera/cinema/ARRI" + S + "Sony" && A.subByKey(U, "camera/cinema").items.filter(x => A.grpOf(x, A.subByKey(U, "camera/cinema")) === "ARRI" + S + "Sony").length === nSony && nSony > 0, "a folder dropped into another: inside it, with its items");
  k = A.placeGroup(U, "camera/cinema/RED", "camera/cinema", { into: "ARRI" + S + "Sony" });
  ok(k === "camera/cinema/ARRI" + S + "Sony" + S + "RED", "…and a folder into that one: three deep");
  A.placeGroup(U, "camera/cinema/ARRI" + S + "Sony", "camera/high_speed", { into: "", ref: null });
  const hs = A.subByKey(U, "camera/high_speed"), gs = new Set(hs.items.map(x => A.grpOf(x, hs)));
  ok(gs.has("Sony") && gs.has("Sony" + S + "RED"), "a folder moved to another subcategory takes the folders inside it along");
  const order = A.shownOrder(U, hs).map(id => A.ITEM.get(id).it.brand);
  ok(order.indexOf("RED") < order.lastIndexOf("Sony"), "lists follow: a folder's folders first, then its own items");
  ok(A.placeGroup(U, "camera/high_speed/Sony", "camera/high_speed", { into: "Sony" + S + "RED" }) === null, "not into a folder inside itself");
  A.app.settings.catalog = saved; A.applyCatalog(); }
{ const sid = "utopia:ndset-tiffen-ndf-4x5-6", e = A.ITEM.get(sid);
  ok(e && e.it.ndset.length >= 7 && e.it.ndstd.join() === "0.3,0.6,0.9,1.2,1.5,1.8,2.1", "ND: the Tiffen NDF 4X5.6 filters are one set, the standard 0.3 to 2.1 ready chosen");
  ok(!A.ITEM.has("utopia:tiffen-ndf-4x5-6-03"), "ND: a set's single filters are not listed one by one");
  const g = A.ITEM.get("utopia:ndset-tiffen-ndg-s-edge-4x5-6"); ok(g && g.it.ndstd.join() === "0.3,0.6,0.9", "ND Grad: a set of 0.3, 0.6, 0.9");
  const np = A.newProduction({ name: "ND", houseId: "utopia" }); A.ndApply(np, sid, ["0.9", "0.3"]);
  ok(np.items[sid] && np.items[sid].nd.join() === "0.3,0.9", "ND: the chosen filters, in the set's order");
  const r = A.exportRows(sid, np.items[sid])[0]; ok(r.name === "Tiffen NDF 4X5.6 – 0.3, 0.9" && !r.extra.includes("0.3, 0.9") && /^FIL-N5\u00a03\/9$/.test(r.sku), "ND: the document writes the set as the trade does, Tiffen NDF 4X5.6 – 0.3, 0.9, with each SKU (Ofir 21.12)");
  A.ndApply(np, sid, []); ok(!np.items[sid], "ND: none chosen takes the set off the list"); }
ok(A.skuPack(["FIL-N53","FIL-N56","FIL-N510"]) === "FIL-N5\u00a03/6/10" && A.skuPack(["AB1","CD2"]) === "AB1, CD2", "a set's SKUs: what they share once");
{ const keep = A.app.settings.rules, ids = [...A.ITEM].filter(([id, e]) => e.h.id === "utopia" && !e.it.camera && e.s.id !== "media").slice(40, 43).map(x => x[0]);
  A.app.settings.rules = [{ id: "c1", kind: "item", house: "utopia", when: ids[0], add: ids[1], qty: 1 }, { id: "c2", kind: "item", house: "utopia", when: ids[1], add: ids[2], qty: 2 }, { id: "c3", kind: "item", house: "utopia", when: ids[2], add: ids[0], qty: 1 }];
  const q = A.newProduction({ name: "Chain", houseId: "utopia" }); A.setQty(q, ids[0], 2); A.applyDefaults(q);
  if (process.env.DBG) console.log(JSON.stringify(ids.map(i => q.items[i] && [q.items[i].qty, q.items[i].auto])));
  ok(q.items[ids[1]] && A.lineQty(q.items[ids[1]]) === 2 && q.items[ids[2]] && A.lineQty(q.items[ids[2]]) === 4 && A.lineQty(q.items[ids[0]]) === 6,
    "packages chain: what a package brings brings its own package (2 → 2 → 4 → back to the first, once: no endless loop)");
  A.setQty(q, ids[0], 0); A.applyDefaults(q); ok(!q.items[ids[1]] && !q.items[ids[2]], "packages chain: taking the item off takes the whole chain off");
  A.app.settings.rules = keep; }
{ const keep = A.app.settings.rules, ids = [...A.ITEM].filter(([id, e]) => e.h.id === "utopia" && !e.it.camera && e.s.id !== "media").slice(50, 52).map(x => x[0]);
  A.app.settings.rules = [{ id: "t1", kind: "item", house: "utopia", when: ids[0], add: "", text: "Short BNC", qty: 2 }, { id: "t2", kind: "item", house: "utopia", when: ids[0], add: "", text: "check the batteries", qty: 0, sub: true }, { id: "t3", kind: "item", house: "utopia", when: ids[0], add: ids[1], qty: 1, sub: true }];
  const q = A.newProduction({ name: "Text", houseId: "utopia" }); A.setQty(q, ids[0], 3); A.applyDefaults(q);
  const l = q.items[ids[0]], t = q.items["pkt-short-bnc"];
  ok(t && t.qty === 6 && t.name === "Short BNC" && t.section === l.section, "packages: free text comes in as its own line, in the item's section");
  ok(l.children.length === 2 && l.children[0].name === "check the batteries" && l.children[0].qty === 0 && l.children[1].qty === 3 && !q.items[ids[1]], "packages: a subitem goes grey under the item (no quantity, or with each one)");
  A.applyDefaults(q); ok(q.items[ids[0]].children.length === 2, "packages: subitems are not added twice");
  A.setQty(q, ids[0], 0); A.applyDefaults(q); ok(!q.items["pkt-short-bnc"], "packages: the free-text line goes with the item");
  A.app.settings.rules = keep; }
{ const keep = A.app.settings.rules, mons = [...A.ITEM].filter(([id, e]) => e.h.id === "utopia" && e.s.id === "monitors").slice(0, 3).map(x => x[0]), stand = [...A.ITEM].find(([id, e]) => e.h.id === "utopia" && e.s.id !== "monitors" && !e.it.camera)[0];
  A.app.settings.rules = [{ id: "m1", kind: "item", house: "utopia", when: mons[0], also: [mons[1], mons[2]], add: stand, qty: 1 }];
  const q = A.newProduction({ name: "Mon", houseId: "utopia" }); A.setQty(q, mons[1], 1); A.setQty(q, mons[2], 2); A.applyDefaults(q);
  ok(mons.length === 3 && q.items[stand] && A.lineQty(q.items[stand]) === 3, "packages: several items set off one package (each monitor brings its stand)");
  A.app.settings.rules = keep; }
{ const q = A.newProduction({ name: "Key", houseId: "utopia" }); const keepL = A.app.settings.docLogo, keepC = A.app.settings.docCols;
  A.app.settings.docLogo = { data: "data:image/png;base64,AAAA", w: 10, h: 10, pos: { x: 600, y: 40, h: 60 } }; const k1 = A.fileKey(q, "docx");
  A.app.settings.docLogo.pos = { x: 200, y: 300, h: 300 }; const k2 = A.fileKey(q, "docx");
  A.app.settings.docCols = A.app.settings.docCols === "two" ? "one" : "two"; const k3 = A.fileKey(q, "docx");
  ok(k1 !== k2 && k2 !== k3, "a saved file is built again when the logo moves or the format changes");
  A.app.settings.docLogo = keepL; A.app.settings.docCols = keepC; }
{ const q = A.newProduction({ name: "Multi", houseId: "utopia" }); A.app.productions.push(q);
  const cam = find("utopia", /^ARRI Alexa 35$/), legs = [...A.ITEM].find(([id, e]) => e.h.id === "utopia" && e.it.section === "support" && /tripod legs/i.test(e.it.name))[0], cdx = find("utopia", /Codex Compact Drive 1TB/), lens = [...A.ITEM].find(([id, e]) => e.h.id === "utopia" && e.it.section === "lens")[0];
  A.setQty(q, cam, 1); A.setQty(q, legs, 1); A.setQty(q, cdx, 4); A.setQty(q, lens, 1);
  const k = A.camAdd(q); ok(k === "B" && A.camKeys(q).join() === "A,B" && A.camActive(q) === "A", "multicam: + adds camera B");
  A.camSwitch(q, "B"); ok(A.camActive(q) === "B" && !Object.keys(q.items).length && Object.keys(A.camItems(q, "A")).length >= 4, "multicam: camera B starts empty, A keeps its list");
  const g = A.camKitGuess(q, "A"); ok(g.some(x => x.id === cam && x.why === "Camera") && g.some(x => x.id === legs) && g.some(x => x.id === cdx && x.qty === 4) && !g.some(x => x.id === lens), "multicam: B's start: the body, the legs, the media (not the lenses)");
  A.app.settings.pvAllCams = true; A.setQty(q, cam, 1); A.setQty(q, cdx, 2); const pr = A.docPair(q); ok(pr && pr.length === 1 && pr[0].camKey === "ALL" && A.lineQty(pr[0].items[cam]) === 2 && A.lineQty(pr[0].items[cdx]) === 6 && /Cameras A \+ B/.test(A.unitLine(pr[0])) && /Cameras A \+ B/.test(A.fileBase(q)), "multicam: All is one list, the cameras' quantities added up");
  A.setQty(q, cam, 0); A.setQty(q, cdx, 0);
  { const u = A.newProduction({ name: "Multi", houseId: "utopia" }); A.app.productions.push(u); A.camAdd(u); A.camSwitch(u, "B");
    ok(A.cpfCamPick(u, q) === "B" && A.cpfCams(u, q).join() === "A,B" && A.cpfCams(q, q).indexOf(A.camActive(q)) < 0, "copy from a list with cameras: the same camera letter first, All too; from this list, only its other cameras"); }
  // Both + All (Ofir, 30.11): cameras merge only within a unit; the two units stay two documents in one file
  { const m = A.newProduction({ name: "BothAll", houseId: "utopia" }), u = A.newProduction({ name: "BothAll", houseId: "utopia", mainOf: m.id, unit: "2nd Unit" });
    m.unit2 = u.id; m.unit = "Main Unit"; A.app.productions.push(m, u);
    A.setQty(m, cam, 1); A.camAdd(m); A.camSwitch(m, "B"); A.setQty(m, cam, 1); A.camSwitch(m, "A");
    A.setQty(u, cam, 1); A.camAdd(u); A.camSwitch(u, "B"); A.setQty(u, cam, 2); A.camSwitch(u, "A");
    const keepB = A.app.settings.pvBoth; A.app.settings.pvBoth = true;
    const pr = A.docPair(m);
    ok(pr && pr.length === 2 && pr[0].camKey === "ALL" && pr[1].camKey === "ALL" && !pr[0].mainOf && pr[1].mainOf === m.id
      && A.lineQty(pr[0].items[cam]) === 2 && A.lineQty(pr[1].items[cam]) === 3, "Both + All: each unit's cameras merged on their own (Main 2, 2nd Unit 3), never across units");
    ok(/Main \+ 2nd Unit/.test(A.fileBase(m)) && /Main Unit · Cameras A \+ B/.test(A.unitLine(pr[0])) && /2nd Unit · Cameras A \+ B/.test(A.unitLine(pr[1])), "Both + All: the file is named for both units, each part for its unit and cameras");
    A.app.settings.pvAllCams = false; const pr2 = A.docPair(u);
    ok(pr2 && pr2.length === 2 && pr2[0].id === m.id && pr2[1].id === u.id && !pr2[0].camKey, "Both without All: the two units' lists as they are");
    A.app.settings.pvBoth = false; A.app.settings.pvAllCams = true; const pr3 = A.docPair(u);
    ok(pr3 && pr3.length === 1 && pr3[0].mainOf === m.id && A.lineQty(pr3[0].items[cam]) === 3, "All without Both: only this unit's cameras merged");
    A.app.settings.pvBoth = keepB; A.app.productions = A.app.productions.filter(x => x !== m && x !== u); }
  A.app.settings.pvAllCams = false;
  A.camRemove(q, "B"); ok(!A.multicam(q) && Object.keys(q.items).length >= 4 && !A.unitLine(q), "multicam: removing B leaves A as the list");
  A.app.productions = A.app.productions.filter(x => x !== q); }
// Add Gear edit mode: picking several items stays on, with nothing picked, until Done (Ofir, 2.12)
{ const keep = { view: A.app.view, tab: A.app.tab, editCat: A.app.editCat, pid: A.app.pid };
  const pr = A.newProduction({ name: "Pick", houseId: "utopia" }); A.app.productions.push(pr);
  Object.assign(A.app, { view: "production", tab: "add", editCat: true, pid: pr.id });
  const ids = [...A.ITEM].filter(([id, e]) => e.h.id === "utopia").slice(0, 2).map(x => x[0]);
  ids.forEach(id => A.catSel.add(id)); A.selPaint();
  ok(A.selMode.on && /<b>2<\/b> selected/.test(A.selBarHtml()) && /data-act="sel-clear"/.test(A.selBarHtml()) && /data-act="sel-done"/.test(A.selBarHtml()), "picking: 2 picked, the bar has Clear and Done");
  A.catSel.delete(ids[0]); A.catSel.delete(ids[1]); A.selPaint();
  ok(A.selMode.on && /<b>0<\/b> selected · tap items to pick/.test(A.selBarHtml()) && !/sel-clear/.test(A.selBarHtml()) && /sel-done/.test(A.selBarHtml()), "picking: unpicking all keeps picking on, with Done");
  A.catSel.add(ids[0]); A.selClear();
  ok(A.selMode.on && A.catSel.size === 0, "picking: Clear unpicks all and stays on");
  A.catSel.add(ids[0]); A.selDone();
  ok(!A.selMode.on && A.catSel.size === 0, "picking: Done ends it");
  A.catSel.add(ids[0]); A.selPaint(); A.app.editCat = false; A.selPaint();
  ok(!A.selMode.on && A.catSel.size === 0, "picking: leaving edit mode ends it");
  Object.assign(A.app, keep); A.app.productions = A.app.productions.filter(x => x !== pr); }
// review 30.11: data from outside (stats/, a lists file, the account) never reaches the page as markup
{ ok(A.esc(`<a href='x'>"&`) === "&lt;a href=&#39;x&#39;&gt;&quot;&amp;", "esc: quotes, single quotes, < > and & are escaped");
  const bad = "<img src=x onerror=alert(1)>";
  const s = A.adminSum({ lists: bad, dev: { a: { mins: bad, exports: "5", made: bad, days: 2, first: bad, last: 1000, ver: bad, err: { t: bad, m: bad } }, b: bad } });
  ok(s.mins === 0 && s.exports === 5 && s.made === 0 && s.days === 2 && s.first === 0 && s.last === 1000 && s.devs === 1 && typeof s.err.m === "string" && s.err.t === 0, "Control room: numbers from stats/ are numbers, a bad device entry is skipped");
  ok(A.adLenses([{ lenses: bad }, { lenses: [null, { h: 1, n: bad, m: 2 }] }]).length === 1, "Control room: lenses to complete survive a malformed row");
  const r = A.upData({ id: "x", items: null, cams: [{ k: "c1", L: "A", col: `red;background:url(x)" onmouseover="alert(1)` }, null, { k: 2, L: "B", col: "#3ee24b" }] }, "production");
  ok(r.items && typeof r.items === "object" && r.cams.length === 2 && r.cams[0].col === "#1e9be8" && r.cams[1].col === "#3ee24b" && r.cams[1].k === "2", "a list from outside: lines always an object, a camera's color is a color, its key is text");
  const r2 = A.upData({ id: "y", items: { a: null, b: { qty: 1 } } }, "production");
  ok(!("a" in r2.items) && r2.items.b.qty === 1, "a list from outside: a line that isn't a line is dropped");
  const st = A.upData({ cams: [{ k: "k", L: "A", col: "javascript:x" }] }, "settings");
  ok(st.cams[0].col === "#1e9be8", "the browse cameras in the settings are checked too"); }
// review 30.11, D1: two phones' copies of a list are merged line by line
{ const m1 = A.prodMerge({ id: "x", name: "a", items: { a: { qty: 5 } }, _t: { "i:a": 200, name: 100 }, updatedAt: 200 }, { id: "x", name: "a", items: { a: { qty: 1 }, b: { qty: 1 } }, _t: { "i:a": 100, name: 100 }, updatedAt: 300 });
  ok(m1.p.items.a.qty === 5 && m1.p.items.b && m1.fromL && m1.fromR, "sync: this phone's newer line and the other phone's new line both kept");
  // a line deleted on this phone (its time stays, the line is gone) and unchanged on the other: deleted there too
  const m2 = A.prodMerge({ id: "x", items: {}, _t: { "i:a": 300 }, updatedAt: 300 }, { id: "x", items: { a: { qty: 1 } }, _t: { "i:a": 100 }, updatedAt: 200 });
  ok(!m2.p.items.a && m2.fromL, "sync: a line deleted here is deleted in the account's copy too");
  // a line the other phone changed after this phone deleted it: it comes back
  const m3 = A.prodMerge({ id: "x", items: {}, _t: { "i:a": 300 }, updatedAt: 300 }, { id: "x", items: { a: { qty: 2 } }, _t: { "i:a": 400 }, updatedAt: 400 });
  ok(m3.p.items.a && m3.p.items.a.qty === 2, "sync: a line changed on the other phone after it was deleted here is kept");
  // a copy that simply never had the line (no time for it) never deletes it
  const m4 = A.prodMerge({ id: "x", items: { a: { qty: 1 }, b: { qty: 1 } }, _t: {}, updatedAt: 100 }, { id: "x", items: { a: { qty: 1 } }, _t: {}, updatedAt: 500 });
  ok(m4.p.items.b && m4.fromL && !m4.fromR, "sync: a line missing from an older copy is kept, and sent up");
  // the name: the newer change wins, the account's on a tie
  const m5 = A.prodMerge({ id: "x", name: "A", items: {}, _t: { name: 500 } }, { id: "x", name: "B", items: {}, _t: { name: 400 } });
  const m6 = A.prodMerge({ id: "x", name: "A", items: {}, _t: { name: 400 } }, { id: "x", name: "B", items: {}, _t: { name: 400 } });
  ok(m5.p.name === "A" && m6.p.name === "B", "sync: a field's newer change wins, the account's on a tie");
  // stamping: touch() stamps only what changed since the last stamp
  const q = { id: "st1", name: "N", items: { a: { qty: 1 }, b: { qty: 1 } } }; A.prodPrevReset(q);
  q.items.a.qty = 2; delete q.items.b; A.prodStamp(q);
  ok(q._t["i:a"] > 0 && q._t["i:b"] > 0 && !q._t.name, "sync: a changed line and a deleted line are stamped, the untouched name isn't"); }
{ // an open sub-category's title floats under the top bar, and can float: its box clips instead of hiding
  ok(/#tree details\.sub\[open\] > summary \{ position: sticky; top: calc\(var\(--bar-h/.test(builtHtml) && /\.sub \{ overflow: hidden; overflow: clip; \}/.test(builtHtml),
    "an open sub-category's title floats under the top bar while its items scroll by"); }
{ // the trash: a subcategory dragged onto it goes with everything in it; Undo brings all back
  const p = A.newProduction({ name: "Trash", houseId: "utopia" }); A.app.productions.push(p); A.app.pid = p.id;
  const h = A.houseById("utopia"), sub = h.categories.flatMap(c => c.subcategories).find(s => s.items.length > 3), key = sub.key, ids = A.itemsUnder(h, "csub", key);
  const keep = JSON.stringify((A.app.settings.catalog || {}).utopia || {});
  A.trashDrop(p, "csub", key);
  ok(ids.length === sub.items.length && ids.every(id => !A.ITEM.get(id)) && !A.houseById("utopia").categories.some(c => c.subcategories.some(x => x.key === key)), "trash: a subcategory and all its items leave the catalog");
  A.getUndo()();
  ok(ids.every(id => A.ITEM.get(id)) && A.houseById("utopia").categories.some(c => c.subcategories.some(x => x.key === key)) && JSON.stringify((A.app.settings.catalog || {}).utopia || {}) === keep, "trash: Undo brings the subcategory and its items back as they were");
  const cat = h.categories.find(c => c.subcategories.length > 1), n = A.itemsUnder(h, "ccat", cat.id).length;
  A.trashDrop(p, "ccat", cat.id);
  ok(n > 0 && !A.houseById("utopia").categories.some(c => c.id === cat.id), "trash: a rental house category goes, with all its items");
  A.getUndo()();
  ok(A.houseById("utopia").categories.some(c => c.id === cat.id) && A.itemsUnder(A.houseById("utopia"), "ccat", cat.id).length === n, "trash: Undo brings the category back");
  const lid = [...A.ITEM.keys()].find(k => k.startsWith("utopia:") && !A.ITEM.get(k).it.camera);
  A.setQty(p, lid, 2); A.trashDrop(p, "line", lid);
  ok(!p.items[lid], "trash: a Camera List line dropped on it leaves the list"); A.getUndo()(); ok(A.app.productions.find(x => x.id === p.id).items[lid] || p.items[lid], "trash: Undo puts the line back");
  A.app.productions = A.app.productions.filter(x => x.id !== p.id); }
{ // several picked items go to the trash together; Undo brings them all back
  const p = A.newProduction({ name: "Trash2", houseId: "utopia" }); A.app.productions.push(p); A.app.pid = p.id;
  const ids = [...A.ITEM.keys()].filter(k => k.startsWith("utopia:")).slice(10, 13);
  A.trashDrop(p, "cat", ids[0], undefined, ids);
  ok(ids.every(id => !A.ITEM.get(id)), "trash: three picked items leave the catalog together");
  A.getUndo()(); ok(ids.every(id => A.ITEM.get(id)), "trash: Undo brings all three back");
  A.app.productions = A.app.productions.filter(x => x.id !== p.id); }
{ // a row is tall enough for its star at the top-right and Add below it
  ok(/#tree li\.item:not\(\.edit\), \.fav-list li\.item \{ min-height: var\(--row2-h, 84px\)/.test(builtHtml), "every Add Gear row keeps its favorite star clear of Add"); }
{ // one list's document without the logo; the logo stays, and shows on the others
  const was = A.app.settings.docLogo; A.app.settings.docLogo = { data: "data:image/png;base64,AAAA", w: 100, h: 40 };
  const a = A.newProduction({ name: "L1", houseId: "utopia" }), b = A.newProduction({ name: "L2", houseId: "utopia" }); A.app.productions.push(a, b);
  a.logoOff = true;
  ok(!A.docLogoFor(a) && A.docLogoFor(b) && !A.logoShown(a) && A.logoShown(b), "the logo can be left off one list's document and stays on the others");
  A.app.productions = A.app.productions.filter(x => x !== a && x !== b); A.app.settings.docLogo = was; }
{ // a new list is laid out by its rental house's categories, as in Add Gear; a category added there shows on the list too
  const h = A.houseById("utopia"), p = A.newProduction({ name: "ByCat", houseId: "utopia", byCat: true }), old = A.newProduction({ name: "Old", houseId: "utopia" });
  A.app.productions.push(p, old); A.app.pid = p.id;
  const cam = [...A.ITEM.keys()].find(k => k.startsWith("utopia:") && A.ITEM.get(k).c.id === "camera"), bat = [...A.ITEM.keys()].find(k => k.startsWith("utopia:") && A.ITEM.get(k).it.section === "power");
  A.setQty(p, cam, 1); A.setQty(p, bat, 1); A.setQty(old, cam, 1); A.setQty(old, bat, 1);
  const by = A.linesBySection(p), secs = A.allSections(p).map(s => s.id);
  ok(secs[0] === "c:" + h.categories[0].id && secs.includes("c:_other") && by["c:camera"].some(([i]) => i === cam), "a new list's sections are the catalog's categories, in its order");
  ok(A.secName("c:" + A.ITEM.get(bat).c.id) === A.ITEM.get(bat).c.name, "a category section is named as the category");
  const keep = JSON.stringify((A.app.settings.catalog || {}).utopia || {});
  const pw = A.addCategory(h, "Power"); A.applyCatalog();
  const pid = (typeof pw === "string" ? pw : pw && pw.id) || A.houseById("utopia").categories.find(c => c.name === "Power").id;
  const sub = A.houseById("utopia").categories.find(c => c.id === pid);
  A.moveCatItem(A.houseById("utopia"), bat, sub.direct ? sub.direct.key : pid + "/_");
  const by2 = A.linesBySection(p);
  ok(by2["c:" + pid] && by2["c:" + pid].some(([i]) => i === bat), "an item moved into a new Power category in Add Gear moves to a Power section on the list");
  ok(A.linesBySection(old).power.some(([i]) => i === bat) && !A.allSections(old).some(s => s.id.startsWith("c:")), "a list made before keeps the fixed sections");
  ok(/POWER/.test(A.listText(p)) && A.docxXml(p).length > 100, "the text and the Word file follow the categories");
  A.app.settings.catalog.utopia = JSON.parse(keep); A.applyCatalog();
  A.app.productions = A.app.productions.filter(x => x !== p && x !== old); }
{ // a category added by hand shows on a new list at once (empty, to type items into); its items' section on older lists comes from its name
  const h = A.houseById("fitussi"), p = A.newProduction({ name: "Hand", houseId: "fitussi", byCat: true }); A.app.productions.push(p); A.app.pid = p.id;
  const keep = JSON.stringify((A.app.settings.catalog || {}).fitussi || {});
  const pw = A.addCategory(h, "Power"); A.applyCatalog();
  const c = A.houseById("fitussi").categories.find(x => x.name === "Power");
  ok(c && A.allSections(p).some(s => s.id === "c:" + c.id), "a category added by hand shows on a new list even before it has items");
  ok(A.sectionByName(h, ["Power"]) === "power" && A.sectionByName(h, ["Monitors"]) === "display" && A.sectionByName(h, ["Lenses"]) === "lens" && A.sectionByName(h, ["Odds"]) === "accessories", "a new category's section on older lists comes from its name");
  A.app.settings.catalog.fitussi = JSON.parse(keep); A.applyCatalog(); A.app.productions = A.app.productions.filter(x => x !== p); }
{ A.app.cat = "no-such-category"; A.app.q = ""; const t = A.treeHtml(p, A.houseById("utopia")); A.app.cat = "all";
  ok(/Nothing in this category yet/.test(t) && !/matches ""/.test(t), "an empty category with no search says so, not 'matches \"\"'"); }
{ const pz = A.newProduction({ name: "Z", houseId: "different" }); A.app.productions.push(pz); const fx = [...A.ITEM].find(([, x]) => x.h.id === "different" && /\bFX5\b/.test(x.it.name))[0];
  A.setQty(pz, fx, 1); A.setMcOpen({ id: fx, k: "codec" }); const h = A.mediaCamHtml(pz, fx); A.setMcOpen(null); A.app.productions = A.app.productions.filter(x => x !== pz);
  ok(/class="mc-opt samp[^"]*"[^>]*><span class="t-a">XAVC HS-L 422 4K Mid \/ Low<\/span><span class="t-b">4:2:2 10-bit<\/span>/.test(h) && /<span class="t-a">X-OCN LT<\/span><\/button>/.test(h), "the Codec list: the codec's name, and its sampling on a line of its own under it"); }
{ const pz = A.newProduction({ name: "Z", houseId: "different" }); A.app.productions.push(pz); const fx = [...A.ITEM].find(([, x]) => x.h.id === "different" && /\bFX5\b/.test(x.it.name))[0];
  A.setQty(pz, fx, 1); const h = A.mediaCamHtml(pz, fx); A.app.productions = A.app.productions.filter(x => x !== pz);
  ok(/data-k="codec"[^>]*>.*?<span class="t-v vs"><span>[^<]+<\/span>(<span aria-hidden="true">[^<]+<\/span>){5,}<\/span><\/button>/.test(h) && /<span aria-hidden="true">XAVC HS-L 422 4K Mid \/ Low<\/span>/.test(h) && !/data-k="codec"[^>]*>[^]*?\(4:2:2 10-bit\)[^]*?<\/button>/.test(h.split('class="mc-panel"')[0]),
    "the Codec tile keeps the height of its longest codec (the others laid under it unseen), and its sampling stays in the Color sampling tile, so nothing jumps when the codec changes"); }
{ // launch audit B1 + A1 (19.12): partial catalog edits don't crash Add Gear; a category id is escaped wherever it goes into the page
  const was = A.app.settings.catalog, bad = 'zz"><img src=x onerror=alert(1)>';
  A.app.settings.catalog = { ...(was || {}), different: { cats: [{ id: bad, name: "Evil" }], items: [], heads: null } };
  const pz = A.newProduction({ name: "Z", houseId: "different" }); pz.byCat = true; A.app.productions.push(pz);
  const keep = [A.app.pid, A.app.tab, A.app.cat, A.app.editCat]; A.app.pid = pz.id; A.app.tab = "add"; A.app.cat = "all"; A.app.editCat = true;
  let h = "", l = "", err = null; try { A.applyCatalog(); h = A.viewCatalog(pz, A.houseById("different")); A.app.tab = "list"; l = A.viewList(pz, A.houseById("different")); } catch (e) { err = e; }
  [A.app.pid, A.app.tab, A.app.cat, A.app.editCat] = keep; A.app.productions = A.app.productions.filter(x => x !== pz); A.app.settings.catalog = was; A.applyCatalog();
  ok(!err && h.length > 1000, "catalog edits missing a part (heads, items as a list) still draw Add Gear and the Camera List" + (err ? ": " + err.message : ""));
  ok(!err && !/<img src=x/.test(h + l) && /data-k="zz&quot;&gt;&lt;img/.test(h), "a category id with markup is escaped in Add Gear's categories and the Camera List's sections");
}
ok(A.helperFits("x".repeat(1000)) && A.helperFits("x".repeat(A.HELPER_MAX)) && !A.helperFits("x".repeat(A.HELPER_MAX + 1)) && !A.helperFits("") && A.HELPER_MAX * 2 < 1000000, "a Word file goes to the Android app only while it fits what Android hands over (about 1MB, the text counted twice); a bigger one is saved to Downloads (launch audit B3)");
{ const R = require("fs").readFileSync(require("path").join(__dirname, "../../tools/firestore.rules"), "utf8"), users = R.slice(R.indexOf("match /users/"), R.indexOf("match /stats/"));
  ok(!/isAdmin/.test(users) && /allow create, update: if [^;]*member\(\)/.test(users) && /sign_in_provider != 'anonymous'/.test(R) && /email_verified == true/.test(R) && (R.match(/&& member\(\) && statsOk/g) || []).length === 2,
    "rules: nobody reads another account's lists (the maker included); only a Google or confirmed-email account saves, a guest only reads and deletes its own (Ofir 20.12)"); }
{ const rd = f => require("fs").readFileSync(require("path").join(__dirname, "../../tools/" + f), "utf8"), sa = rd("standalone.js"), bp = rd("build.py");
  ok(/if \(ack\)[^\n]*firebase-app-check\.js[^\n]*ReCaptchaEnterpriseProvider\(ack\)/.test(sa) && sa.indexOf("initializeAppCheck") < sa.indexOf("AU.getAuth(app)") && (bp.match(/https:\/\/www\.google\.com\/recaptcha\//g) || []).length === 3 && /"connect-src [^"]*https:\/\/www\.google\.com\/recaptcha\//.test(bp),
    "App Check: on only with a site key in config.js, set before sign-in and the database start, and reCAPTCHA allowed by the page's CSP: its script, its frame and its calls (connect-src, 22.12)"); }
{ const rd = f => require("fs").readFileSync(require("path").join(__dirname, "../../" + f), "utf8"), sa = rd("tools/standalone.js"), cf = rd("config.js");
  const C = new Function("window", cf + "; return window.AC_CONFIG;")({});
  ok(/^6L[\w-]{38}$/.test(C.appCheck) && ["accamlist.ofiwan.com", "ofirkarl.github.io", "ac-cam-list.firebaseapp.com", "ac-cam-list.web.app"].every(h => C.appCheckHosts.includes(h)) && !C.appCheckHosts.some(h => /localhost|127\./.test(h)) && /ackHosts\.indexOf\(location\.hostname\) < 0\) ack = null/.test(sa) && sa.indexOf("ack = null") < sa.indexOf("if (ack)"),
    "App Check: config.js has the site key, used only on the addresses the key lists (the site, the old address and Firebase's own two, 22.12), never on localhost, so the checks run without it (21.12)"); }
{ const st = A.viewSettings();
  ok(!/lists-export|data-listsimport|cat-export|data-catimport|"lists"/.test(st) && typeof A.importLists === "undefined", "Settings: no JSON lists or catalog file import or export (launch audit A1, Ofir 20.12)");
  ok(/<div class="cat-dates">/.test(st) && /<b>Utopia<\/b><span>Updated<\/span><span class="cd-d">1\.11\.2026<\/span>/.test(st) && /<b>Diff-e-rent<\/b><span>Updated<\/span><span class="cd-d">26\.11\.2026<\/span>/.test(st) && !/Removed items/.test(st), "Settings → Catalog: each rental house with the date its catalog was last updated, no Removed items");
  A.app.view = "help"; const h = A.viewHelp(); A.app.view = "home";
  const rows = (h.match(/data-act="help-sheet"/g) || []).length, txt = JSON.stringify(A.HELP);
  ok(/How it works/.test(h) && rows === 14 && (h.match(/class="help-gh"/g) || []).length === 4 && !/<ul|<li/.test(h) && !/ios-help/.test(h)
    && ["new", "catalogs", "favs", "notes", "mcalc", "cams", "lensfind", "prep", "lenscard", "rules-open", "settings"].every(a => txt.includes(`"${a}"`))
    && /Doesn't work with/.test(txt) && /Comes with/.test(txt) && txt.includes('data-to=\\"clash\\"'),
    "How it works: one row per tool in four groups, details only in the sheet (Packages with Comes with and Doesn't work with, each with its button); no iPhone row off an iPhone"); }
{ const h = A.houseById("utopia"), id = [...A.ITEM].find(([, x]) => x.h.id === "utopia")[0]; A.catEdits("utopia").hidden[id] = true; A.applyCatalog();
  const mk = A.viewSettings(); const was = global.window.AC_STATS, adm = A.app.isAdmin; global.window.AC_STATS = { uid: "u" }; A.app.isAdmin = false; const user = A.viewSettings(); global.window.AC_STATS = was; A.app.isAdmin = adm;
  A.restoreCatItem(h, id);
  ok(/data-act="removed-list" data-house="utopia">Utopia removed \(\d+\)<\/button>/.test(mk) && /removed-list/.test(user), "Removed items, to bring catalog items back: in the maker's Settings and, for what they removed themselves, in a user's (ACC Boss 29.12)"); }
{ // the maker sees what a publish will send: each change by its item's name
  const h = A.houseById("utopia"), ids = [...A.ITEM].filter(([, x]) => x.h.id === "utopia").map(([id]) => id).slice(0, 2), nm = A.ITEM.get(ids[0]).it.name;
  const keep = JSON.stringify(A.app.settings.catalog.utopia || {});
  A.catEdits("utopia").hidden[ids[0]] = true; A.renameCatItem(h, ids[1], "Renamed for the test"); A.applyCatalog();
  const n = A.sharedDiff("utopia");
  A.app.settings.catalog.utopia = JSON.parse(keep); A.applyCatalog();
  ok(n.removed >= 1 && (n.list.removed || []).includes(nm) && n.renamed >= 1 && (n.list.renamed || []).some(x => /→ Renamed for the test$/.test(x)), "Publish: each change listed by its item's name (removed, renamed old → new)"); }
{ // a guest who signs in with Google: the Google account's full name replaces the guest's name; the phone stays
  const keepA = global.window.AC_AUTH, keepMe = A.app.settings.me, keepG = A.app.settings.meFromGoogle; let once = true;
  global.window.AC_AUTH = { user: () => ({ name: "Ofir Karl", email: "" }), fromGuest: () => { const r = once; once = false; return r; } };
  A.app.settings.me = { name: "Ofir", phone: "050" }; A.app.settings.meFromGoogle = true; A.meFromAccount();
  const a = { ...A.app.settings.me };
  A.app.settings.me = { name: "Someone", phone: "" }; A.meFromAccount(); const b = A.app.settings.me.name;
  global.window.AC_AUTH = keepA; A.app.settings.me = keepMe; A.app.settings.meFromGoogle = keepG;
  ok(a.name === "Ofir Karl" && a.phone === "050" && b === "Someone", "a guest turned Google account: the account's full name replaces the guest name once (the phone stays); a name typed later is kept"); }
{ // an account without Google (Ofir, 18.12): email and password, in one sheet with Google; the welcome offers both, equal
  const keep = global.window.AC_AUTH; global.window.AC_AUTH = { user: () => null, signIn() {}, emailIn() {}, emailUp() {}, reset() {} };
  const s = A.authSheetHtml(), m = A.authSheetHtml(false), w = A.wlAuthHtml(), h = A.homeAuthHtml(true);
  global.window.AC_AUTH = keep;
  ok(/data-act="acct-google"/.test(s) && !/acct-google/.test(m) && /id="authForm"/.test(m) && /value="up">Create account/.test(m) && /value="in">Sign in/.test(m) && /data-act="acct-forgot"/.test(m) && /id="authSay"/.test(m),
    "the sign-in sheet: Google (not when opened from Continue with email), email, password, Create account, Sign in, Forgot password, one line for what went wrong");
  ok([w, h].every(x => /data-act="acct-google">Continue with Google/.test(x) && /data-act="acct-in" data-mail="1">Continue with email/.test(x)), "the welcome and the first-list card: Continue with Google and Continue with email");
  ok(A.authErr({ code: "auth/invalid-credential" }) === "Wrong email or password." && /already has an account/.test(A.authErr({ code: "auth/email-already-in-use" })) && /8\+ characters, with a capital and a small letter/.test(A.authErr({ code: "auth/weak-password" })) && /isn't turned on/.test(A.authErr({ code: "auth/operation-not-allowed" })), "sign-in errors in words");
  ok(!A.pwOk("Camera1") && !A.pwOk("camera12") && !A.pwOk("CAMERA12") && !A.pwOk("12345678") && !A.pwOk("מצלמה1234") && A.pwOk("Camera12") && A.pwOk("FocusPull") && /8\+ characters, with a capital and a small letter/.test(A.authSheetHtml()), "a new password follows Firebase's Password policy (Ofir 20.12): 8 or more, a capital and a small letter, said in the line under it"); }
{ A.app.formFor = null; A.app.view = "form"; const f = A.viewForm ? A.viewForm() : builtHtml; A.app.view = "home";
  ok(/id="f-dp"[^>]*enterkeyhint="next"/.test(builtHtml + f) && /\["f-dp"\]\.includes\(e\.target\.id\)[^]{0,120}f-prepbtn/.test(builtHtml) && /from\.id\)[^]{0,300}f-prepbtn/.test(builtHtml),
    "the production form: Enter (or the keyboard's Next) in DP goes on to the prep day, not to the note"); }
ok(/const AC_CARD = n => `<span class="k">1st AC<\/span><b dir="auto">/.test(builtHtml) && /<form class="form" id="prodForm" autocomplete="off">\s*\$\{acCardHtml\(/.test(builtHtml) && /\.ac-head \{[^}]*max-width: calc\(100vw - 20px\); white-space: nowrap;[^}]*height: 44px/.test(builtHtml) && /function acFit\(\)/.test(builtHtml),
  "the production form: the 1st AC is one framed line under the title, the name only (the phone opens with a tap), one line high, up to 10px from the page's edges, its letters stepping down for a long name");
ok(/const LF_COVS = \[\["", "Any"\], \["LF", "LF"\], \["FF", "FF"\], \["S35", "S35"\], \["S16", "S16"\]\]/.test(builtHtml) && /\["sph", "All spherical"\]/.test(builtHtml) && /\["ana", "All anamorphic"\]/.test(builtHtml)
  && /const lfAt = m => m\.offsetLeft/.test(builtHtml) && /\.lf-mtrack \{ position: relative;/.test(builtHtml) && /\.lf-mk \{[^}]*scroll-snap-align: start/.test(builtHtml) && /\.lf-words \{ display: grid; grid-template-columns: 1fr;/.test(builtHtml),
  "Find a lens, the filter: the scales read from the left, Covers from the largest sensor, the options one a row (All spherical / All anamorphic)");
ok(/\.lf-mtrack \{[^}]*touch-action: pan-x pan-y;/.test(builtHtml) && /addEventListener\("touchend", \(\) => \{ if \(tr\.scrollLeft === tx0\) tr\._drag = false;/.test(builtHtml),
  "Find a lens, the filter: a swipe up or down that starts on a scale scrolls the filter (the scales take sideways and up-down)");
{ // Publish (Ofir 18.12): "Other changes" says what changed in each item (maker, SKU, section…)
  const id = [...A.ITEM].filter(([, x]) => x.h.id === "utopia" && !x.it.own)[3][0], nm = A.ITEM.get(id).it.name, keep = JSON.stringify(A.app.settings.catalog.utopia || {});
  A.catEdits("utopia").items[id] = { ...(A.catEdits("utopia").items[id] || {}), brand: "Test Maker", sku: "T-1" }; A.applyCatalog();
  const n = A.sharedDiff("utopia");
  A.app.settings.catalog.utopia = JSON.parse(keep); A.applyCatalog();
  ok((n.list.other || []).some(x => x === `${nm}: maker, SKU`), "Publish: Other changes says what changed in each item (here: maker, SKU)"); }
{ // Publish (Ofir 18.12): the published layer comes back from Firestore with its keys sorted; the same edits in another key order are no change
  const keep = JSON.stringify(A.app.settings.catalog.utopia || {});
  A.app.settings.catalog.utopia = { items: {}, newItems: [{ id: "own-t1", name: "Klin T", c: "grip", s: "grip/x", brand: "B" }], cats: [{ id: "x", name: "X" }] }; A.applyCatalog();
  const mine = JSON.parse(JSON.stringify(A.app.settings.catalog.utopia)), sorted = A.canonJ ? null : JSON.parse(JSON.stringify(mine, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
  A.setShared({ utopia: { data: sorted, at: "2026-12-18T10:00:00Z" } });
  const n = A.sharedDiff("utopia");
  A.setShared({}); A.app.settings.catalog.utopia = JSON.parse(keep); A.applyCatalog();
  ok(n.total === 0 && A.sameV({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }) && !A.sameV([1, 2], [2, 1]), "Publish: the published layer with its keys in another order (as Firestore gives it back) is no change"); }
{ const p = A.newProduction({ name: "T", houseId: "different" }); A.app.productions.push(p); A.app.pid = p.id; A.app.lensFrom = p; A.app.view = "lensfind";
  const v = A.viewLensFind(); A.app.productions.pop(); A.app.view = "home"; A.app.lensFrom = null;
  const hits = [...v.matchAll(/data-hit="(\d+)">[^]*?<span class="f num">([^<]+)mm/g)];
  ok(hits.length > 10 && hits.every(([, g, f]) => f.split("–").length === 2 ? +f.split("–")[0] <= +g && +g <= +f.split("–")[1] : +f === +g) && /\.lf-row\.hit::before \{[^}]*background: var\(--comp\)/.test(builtHtml) && /classList\.toggle\("hit", r\.dataset\.hit === hc( \|\||\))/.test(builtHtml),
    "Find a lens: a lens exactly at the ruler's focal length gets an orange bar at its edge and its focal length in orange; the rest of the band (near) stays as it is"); }

A.app.isAdmin = true;   // Import a list is the admin's for now (ACC Boss 29.12): its tests run as the admin; the other kinds of user are tested at the end
// --- Import a gear list (Ofir 20.12): any list's lines matched to the chosen house's catalog, with quantities; the rest typed in (Other)
{ const L = t => A.impLine(t) || {};
  ok(L("2x Alexa Mini").qty === 2 && L("2x Alexa Mini").name === "Alexa Mini" && L("Alexa Mini x3").qty === 3 && L("Alexa Mini ×4").qty === 4 && L("Alexa Mini - 2").qty === 2
    && L("Alexa Mini (2)").qty === 2 && L("4 pcs SanDisk 256GB").qty === 4 && L("Alexa Mini 2 יח'").qty === 2 && L("2 Alexa Mini").qty === 2 && L("Alexa Mini qty: 5").qty === 5,
    "import: quantities before or after the name (2x, x2, ×2, - 2, (2), 2 pcs, 2 יח', qty 5)");
  ok(L("ARRI LMB 4x5").qty === 1 && L("ARRI LMB 4x5").name === "ARRI LMB 4x5" && L("1. Sachtler Video 18").qty === 1 && L("1. Sachtler Video 18").name === "Sachtler Video 18"
    && L("2) Ronin 2").name === "Ronin 2" && L("35mm Cooke").qty === 1 && L("4x4 Pro-Mist 1/4").qty === 1 && L("• Easyrig").name === "Easyrig" && L("🎥 Alexa 35").name === "Alexa 35",
    "import: a size (4x5, 4x4), a focal length or list numbering is not a quantity; bullets and emoji go");
  ok(!!L("Lenses:").head && !!L("עדשות").head && !!L("CAMERA").head && !!L("Camera list").head && !!L("רשימת ציוד").head && !L("2x Camera list").head && !A.impLine("---") && !A.impLine("  ") && L("[20/12/2026, 10:15:22] Ofir: 2x Alexa Mini").name === "Alexa Mini",
    "import: headings, empty and dash lines are no items; a WhatsApp export's date and sender go");
  const rows = A.impRows("Item\tQty\tNotes\nAlexa Mini\t2\tbody only\nEasyrig\t1\t");
  ok(rows.length === 2 && rows[0].name === "Alexa Mini" && rows[0].qty === 2 && rows[1].name === "Easyrig", "import: a table with a header row (item, qty) reads by its columns");
  const r2 = A.impRows("SKU\tDescription\tכמות\nCAM-1\tARRI Alexa Mini\t3");
  ok(r2.length === 1 && r2[0].name === "ARRI Alexa Mini" && r2[0].qty === 3, "import: a Hebrew quantity column and a SKU column");
  ok(A.impCsvText('Item,Qty\n"Tilta Nucleus-M, kit",2\n') === "Item\tQty\nTilta Nucleus-M, kit\t2", "import: CSV with quoted cells");
  ok(A.impDocxText('<w:body><w:p><w:r><w:t>Camera</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t xml:space="preserve">Alexa &amp; Mini</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:p><w:r><w:t>&lt;b&gt;x</w:t></w:r></w:p></w:body>') === "Camera\n2\tAlexa & Mini\n<b>x\n",
    "import: a Word file's paragraphs and table rows (cells split by tabs), its entities read as text");
  ok(A.impXlsxText('<sst><si><t>Alexa Mini</t></si><si><r><t>Easy</t></r><r><t>rig</t></r></si></sst>', ['<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1"><v>2</v></c></row><row r="2"><c r="B2" t="s"><v>1</v></c></row></sheetData>']) === "Alexa Mini\t\t2\n\tEasyrig",
    "import: an Excel sheet's cells in their columns (shared and rich strings)");
  ok(A.impPdfText([[{ s: "Alexa", x: 10, y: 700, w: 30, h: 10 }, { s: "2", x: 300, y: 700, w: 5, h: 10 }, { s: "Mini", x: 42, y: 700.5, w: 20, h: 10 }, { s: "Easyrig", x: 10, y: 680, w: 30, h: 10 }]]) === "Alexa Mini\t2\nEasyrig",
    "import: a PDF's words a line by height, left to right, a wide gap a new cell");
  const P = A.impParse("Cameras:\n2x ARRI Alexa Mini\nCooke S4 25mm\nCooke S4 32mm\nZeiss Ultra Prime 99mm\nמשהו שלא קיים בכלל", "utopia");
  const mini = P.find(r => /Alexa Mini/.test(r.name)), s4 = P.filter(r => /Cooke/.test(r.name)), none = P.find(r => /משהו/.test(r.name));
  ok(P.length === 5 && mini.kind === "sure" && A.ITEM.get(mini.id).it.name === "ARRI Alexa Mini" && mini.qty === 2, "import: ARRI Alexa Mini x2 found for sure in Utopia's catalog");
  ok(s4.every(r => r.kind === "maybe" && /Cooke S4i T2 Prime Lens Set/.test(A.ITEM.get(r.id).it.name)), "import: a lens the house has only in a set is offered the set, never taken for it without asking");
  ok(none.kind === "none" && !none.id && P.find(r => /99mm/.test(r.name)).kind !== "sure", "import: a line the catalog doesn't have (or a focal length it doesn't have) isn't matched for sure");
  const its = A.impItems(P);
  ok(its.filter(x => x.id && /lens-set/.test(x.id)).length === 1 && its.find(x => x.id && /lens-set/.test(x.id)).qty === 1 && its.some(x => !x.id && x.section === A.CAT_OTHER && /משהו/.test(x.name)),
    "import: two lenses of one set make one set; an unmatched line is typed in, under Other");
  const p = A.newProduction({ name: "Imp", houseId: "utopia", byCat: true }); A.app.productions.push(p);
  A.applySavedList(p, { items: its }, 1, "add");
  ok(p.items[mini.id] && p.items[mini.id].qty === 2 && Object.values(p.items).some(l => l.custom && /משהו/.test(l.name)), "import: the lines go into the new list as from a saved list");
  A.app.productions.pop();
  ok(/<script>alert/.test(A.impParse("<script>alert(1)</script>", "utopia")[0].name), "import: a line is kept as plain text (escaped where it's shown)"); }
{ // a review line's menu searches the whole catalog (Ofir 21.12): near words too, and while still typing
  const N = (h, q) => A.impSearch(h, q).map(id => A.ITEM.get(id).it.name);
  const lap = N("utopia", "laptop"), part = N("utopia", "macb"), lapt = N("utopia", "lapt"), bat = N("utopia", "24v brick");
  ok(lap.length > 0 && lap.every(n => /macbook/i.test(n)) && part.length > 0 && /macbook/i.test(part[0]) && lapt.length > 0 && /macbook/i.test(lapt[0]) && /24v battery/i.test(bat[0] || "") && A.impSearch("utopia", "  ").length === 0 && A.impSearch("utopia", "a", 8).length <= 8,
    "import: search finds a laptop as a MacBook, 'macb' and 'lapt' while typing, a brick as a battery; nothing for an empty search; at most 8"); }
{ // Split a review line into more items (Ofir 21.12): its parts where it names them, the new part with the first one as context; split again for more
  const rows = A.impParse("24v Brick for Alexa Mini + Charger x4\nAlexa Mini", "utopia"); A.setImp({ hid: "utopia", rows, ready: false });
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const n1 = A.impSplit(0), n2 = A.impSplit(0), n3 = A.impSplit(1), S = A.impStateGet().rows;
  ok(S.length === 5 && /24v battery/i.test(nm(S[0].id)) && S[0].name === "24v Brick for Alexa Mini" && S[0].qty === 4 && /charger/i.test(nm(n1.id)) && n1.qty === 1 && n1.grp === 0 && n2.grp === 0 && n2.id === "" && n2.part === 2
    && n3.grp === 1 && n3.id === "" && n3.name === S[1].name && n3.opts.length === S[1].opts.length && A.impSplit(99) === null,
    "import: Split makes the battery and its charger from one line, an empty part to search on the next split, and a copy to set for a line without parts");
  A.app.settings.impLearn = {}; A.impLearn(S.map(r => ({ ...r, id: r.grp != null ? "utopia:x" : r.id })), "utopia");
  { const L = Object.keys(A.app.settings.impLearn.utopia || {}); ok(L.length && L.every(k => !/\+/.test(k) && !/charger.*brick|brick.*charger/.test(k)), "import: the parts of a split line teach their own words, never the whole line's"); }
  A.setImp(null); }
{ // a note on each line of Check the import (Ofir 21.12, option 3): the line's details come in it, it goes on the list's line; both sheets close with ×
  const rows = A.impParse("Easyrig (with <long> top handle)", "utopia"); A.setImp({ hid: "utopia", rows, ready: false });
  const h = A.impRowHtml(rows[0]);
  ok(/<input class="imp-note" type="text" id="impN0" data-imp-note="0" value="[^"]*" maxlength="200"/.test(h) && !/<long>/.test(h), "import: every line has its note field, its text escaped");
  A.impEdit({ dataset: { impNote: "0" }, value: "with the long top handle" });
  ok(rows[0].note === "with the long top handle" && A.impItems(rows)[0].note === "with the long top handle", "import: the note typed goes with the line into the list");
  ok(/<h3 class="plain">Import a list<\/h3><button class="au-x" type="button" data-act="modal-close" aria-label="Close">×<\/button>/.test(A.impHead("Import a list")), "import: the sheets have a × to close them");
  A.setImp(null); }
{ // the list as read, from Check the import (Ofir 21.12): its lines numbered, escaped, the file's name
  A.setImp({ hid: "utopia", rows: [], ready: false, text: ["2x Alexa Mini", "", "<b>Easyrig</b>", "משהו"].join(String.fromCharCode(10)), src: "רשימה 1" });
  const h = A.impOgHtml();
  ok((h.match(/<li dir="auto">/g) || []).length === 3 && /&lt;b&gt;Easyrig/.test(h) && /From “<bdi dir="auto">רשימה 1<\/bdi>”/.test(h) && /data-act="imp-og-back"/.test(h)
    && /data-act="imp-og"[^>]*>[^]*<svg/.test(A.impOgBtn()) && /aria-label="The list as read"/.test(A.impHead("Check the import", A.impOgBtn())), "import: the list as read, line by line, with the file's name; opened by a document icon");
  A.setImp({ hid: "utopia", rows: [], ready: false, text: "x", src: "a", file: { name: "רשימה <1>.docx" } });
  ok(/aria-label="Open רשימה &lt;1&gt;\.docx"/.test(A.impOgBtn()), "import: from a file, the document icon opens the file itself (its name escaped)");
  A.setImp(null); }
{ // a card by its kind and size (Ofir 21.12): Utopia has no 256GB CFexpress Type B, so its 512GB, to check, with the other Type B cards; a size it has is found
  const nm = id => A.ITEM.get(id).it.name, m = A.impMatch("utopia", "256GB CFexpress Type B Media"), m2 = A.impMatch("different", "256GB CFexpress Type B Media");
  ok(m.kind === "maybe" && /512GB.*CFexpress.*Type B/.test(nm(m.id)) && m.opts.every(o => /Type B/.test(nm(o.id))) && !m.opts.some(o => /reader/i.test(nm(o.id))), "import: a card size the house lacks is its nearest bigger card of the same kind, to check");
  ok(m2.kind === "sure" && /256GB/.test(nm(m2.id)), "import: a card size the house has is found");
  ok(/Type B/.test(nm(A.impMatch("utopia", "2x CFexpress B 1TB").id)) && /1TB/.test(nm(A.impMatch("utopia", "2x CFexpress B 1TB").id)), "import: CFexpress B is Type B");
  ok(/Type B/.test(nm(A.impSearch("utopia", "256GB CFexpress Type B")[0])), "import: searching a card shows its kind's cards first");
  ok(/512GB/.test(nm(A.impMatch("utopia", "CFexpress Type B card").id)) || /Type B/.test(nm(A.impMatch("utopia", "CFexpress Type B card").id)), "import: a card named by its kind only (no size) is that kind's card");
  ok(A.impSearch("utopia", "sony", Infinity).length > 8, "import: the search shows every find");
  ok(/FX6/.test(nm(A.impMatch("utopia", "Sony FX6 (CFexpress Type A)").id)), "import: a camera naming its card kind stays the camera");
  ok(!A.impMatch("utopia", "CFexpress Type B card reader").id || /reader/i.test(nm(A.impMatch("utopia", "CFexpress Type B card reader").id)), "import: a card reader is not a card"); }
{ // fewer checks (Ofir 21.12, option 2): the sure lines fold into one line at the top; a list all sure skips the check, read again it opens
  const gid = document.getElementById, NL = String.fromCharCode(10);
  const read = t => { document.getElementById = id => id === "modal" ? null : id === "imp-text" ? { value: t } : id === "housePick" ? { dataset: { value: "utopia" } } : el(); try { A.impRead(); } finally { document.getElementById = gid; } };
  A.setImp(null); modals = []; read(["2x ARRI Alexa Mini", "SmallHD 703 UltraBright"].join(NL));
  ok(modals.length === 0 && A.impStateGet().ready === true, "import: every line sure: no check, the list is ready");
  modals = []; read(["2x ARRI Alexa Mini", "SmallHD 703 UltraBright"].join(NL));
  ok(modals.length === 1 && /data-act="imp-fold" aria-expanded="false"/.test(modals[0]) && /<b>2 found<\/b>/.test(modals[0]) && /id="impFound" hidden/.test(modals[0]), "import: read again, the check opens, its sure lines folded");
  modals = []; read(["2x ARRI Alexa Mini", "Laptop for DIT"].join(NL));
  const h = modals[0] || "";
  ok(/<b>1 found<\/b>/.test(h) && h.indexOf("imp-fold") < h.indexOf("ck-h") && /To check/.test(h), "import: a mixed list opens with the sure lines folded at the top, the unsure ones open");
  A.setImp(null); }
{ // colleagues' lists (Ofir 21.12): "2*" is a count, the trade's Hebrew is read, a label and its ": value" are the list's details, a bare Hebrew line in a counted list is a heading
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, NL = String.fromCharCode(10);
  const rows = A.impRows(["תאריך", ": אוקטובר-דצמבר", "חברת הפקה", ": הפקות בע\"מ", "חצובה", "1* Easyrig Vario 5", "2* SmallHD 702", "3* Sony FX6", "1* Teradek Bolt 4K", "2* ARRI Alexa Mini", "1* Easyrig"].join(NL));
  const items = rows.filter(r => !r.head);
  ok(items.length === 6 && items[0].qty === 1 && items[1].qty === 2 && items[1].name === "SmallHD 702" && rows.some(r => r.head === "חצובה") && !rows.some(r => /אוקטובר|תאריך|הפקות/.test(r.name || "")),
    "import: '2*' is a count; a label and its ': value' are skipped; a bare Hebrew line in a counted list is a heading");
  ok(/Easyrig Vario 5/.test(nm(A.impMatch("utopia", "איזיריג וריו 5").id)) && /Sachtler/.test(nm(A.impMatch("utopia", "זכטלר 20").id)), "import: the trade's Hebrew is read (איזיריג וריו 5, זכטלר 20)");
  ok(A.impRows("וידאו אלחוטי").every(r => r.head) && A.impRows("מאטבוקס ופולופוקוס").every(r => r.head), "import: Hebrew section names are headings"); }
{ // ND (Ofir 21.12): no size named is 4x5.6, still to check; a set line written as the trade writes it, "Tiffen NDF 4X5.6 – 0.3, 0.6"
  const r0 = A.impParse("3x ND Full (3,6)", "utopia")[0], r1 = A.impParse("3x ND Full 4x4 (3,6)", "utopia")[0], nm = id => A.ITEM.get(id).it.name;
  ok(/4X5\.6/.test(nm(r0.id)) && r0.kind === "maybe" && r0.qty === 3 && /4X4/.test(nm(r1.id)), "import: an ND without its size is the 4x5.6 one, to check; a size named is kept");
  A.setImp({ hid: "utopia", rows: [r0], ready: false });
  ok(/Tiffen NDF 4X5\.6 – 0\.3, 0\.6/.test(A.impRowHtml(r0)), "import: the ND line reads Tiffen NDF 4X5.6 – 0.3, 0.6 in the check");
  const p = A.newProduction({ name: "ND", houseId: "utopia", byCat: true }); A.app.productions.push(p);
  A.setImp({ hid: "utopia", rows: [r0], ready: true }); A.impApply(p);
  const t = A.listText(p);
  ok(/3x Tiffen NDF 4X5\.6 – 0\.3, 0\.6/.test(t) && !/4X5\.6 Set/.test(t) && !/\(0\.3, 0\.6\)/.test(t), "list: an ND set with its filters is one clear line, its SKUs kept");
  const l = Object.values(p.items)[0]; l.name = "My NDs"; ok(/My NDs[^\n]*0\.3, 0\.6/.test(A.listText(p)), "list: a set renamed by hand keeps its name, the filters after it");
  A.app.productions.splice(A.app.productions.indexOf(p), 1); A.setImp(null); }
{ // Import a list on New production (Ofir 20.12, R1; option A): the last choice of the Start from menu; the checked lines go in on Create
  const h = A.impStartHtml([{ id: "L1", name: "<b>x</b>", houseId: "utopia" }]), h0 = A.impStartHtml([]);
  ok(/<select id="f-startlist" name="startList"><option value="" selected>Empty list<\/option>/.test(h0) && /<option value="__imp">Import a list \(file or text\)…<\/option><\/select>/.test(h0) && !/data-act="imp-open"|<button/.test(h0) && /&lt;b&gt;x&lt;\/b&gt; · Utopia[^]*Import a list/.test(h),
    "import: Start from is one menu, Empty list first, the saved lists, Import a list last; no button; a list's name escaped");
  const rows = A.impParse("2x ARRI Alexa Mini\nמשהו אחר", "utopia");
  const p = A.newProduction({ name: "Imp2", houseId: "utopia", byCat: true }); A.app.productions.push(p);
  A.setImp({ hid: "fitussi", rows, ready: true });
  ok(/<option value="__imp_ready" selected>Imported list · 2 lines<\/option><option value="__imp">/.test(A.impStartHtml([])), "import: once checked, Start from shows the imported list and its lines");
  A.setImp({ hid: "fitussi", rows, ready: true, src: "רשימת ציוד <b>יום 1</b>" });
  ok(/<option value="__imp_ready" selected>רשימת ציוד &lt;b&gt;יום 1&lt;\/b&gt; · 2 lines<\/option>/.test(A.impStartHtml([])), "import: from a file, Start from shows the file's name (escaped), not Imported list");
  A.setImp({ hid: "fitussi", rows, ready: true });
  ok(A.impApply(p) === null && !Object.keys(p.items).length, "import: matched to another house's catalog, nothing goes in");
  rows[1].on = false; A.setImp({ hid: "utopia", rows, ready: true });
  const r = A.impApply(p), ls = Object.values(p.items);
  ok(r && r.n === 1 && r.typed === 0 && ls.length >= 1 && ls.some(l => l.name === "ARRI Alexa Mini" && l.qty === 2) && !ls.some(l => /משהו/.test(l.name)), "import: on Create, the ticked lines go in with their counts; an unticked line stays out");
  A.app.productions.pop(); }
{ // Import, read again on Ofir's own Word lists (20.12): two sections side by side, items stacked in one cell, the list's details left out,
  // the house's codes, ND sets, makers and what a thing is for; and what you choose is learned
  const BS = String.fromCharCode(92), W = 'xmlns:w="x"', p = t => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`, tc = (...ps) => `<w:tc>${ps.map(p).join("")}</w:tc>`, tr = (...cs) => `<w:tr>${cs.join("")}</w:tr>`;
  const xml = `<w:document ${W}><w:body>${p("Camera List:")}${p("הפקה: בדיקה // בית הפקה: בדיקה")}${p("צלם: פלוני //  ע.צלם: אלמוני 0500000000")}${p("- הכנה: 1.1.26")}<w:tbl>`
    + tr(tc("Camera"), tc("2"), tc("ARRI Alexa Mini"), tc("Media"), tc("10"), tc("256GB CFast Media"))
    + tr(tc(), tc(), tc(), tc(), tc("2"), tc("CFast Reader"))
    + tr(tc("Lens"), tc(), tc("Zeiss Ultra Prime T1.9 Lens Set LNS-UPK", "16, 20, 24, 32, 50mm"), tc("Camera", "Accessories"), tc("1"), tc("HI-5 Wireless Follow Focus", "CForce Mini RF Motor"))
    + tr(tc("Display"), tc("2"), tc("Sony LMD-A170 (or similar)", "With V-Lock Battery Mount"), tc("Power"), tc("4"), tc("4 Channel V-Lock Charger"))
    + tr(tc("Filters"), tc(), tc(`Black Promist 1${BS}8, 1${BS}4`, "ARRI Rota Pola 4x5.6"), tc("AKS"), tc("1"), tc("Orca 132 AKS Bag"))
    + `</w:tbl></w:body></w:document>`;
  const txt = A.impDocxText(xml), rows = A.impRows(txt).filter(r => !r.head), by = n => rows.find(r => r.name === n) || {};
  ok(!rows.some(r => /הפקה|צלם|הכנה|0500000000/.test(r.raw)), "import: the list's details (production, crew and phone, dates) are no gear lines");
  ok(by("ARRI Alexa Mini").sec === "camera" && by("ARRI Alexa Mini").qty === 2 && by("256GB CFast Media").sec === "media" && by("256GB CFast Media").qty === 10 && by("CFast Reader").sec === "media" && by("CFast Reader").qty === 2,
    "import: two sections side by side in one table: each item with its own count and section, the right-hand column's too");
  ok(by("HI-5 Wireless Follow Focus").qty === 1 && by("CForce Mini RF Motor").sec === "accessories" && /16, 20/.test(by("Zeiss Ultra Prime T1.9 Lens Set LNS-UPK").note) && by("Sony LMD-A170 (or similar)").note === "With V-Lock Battery Mount",
    "import: lines stacked in one cell are items of their own; a set's focal lengths and a 'With…' stay with the item above as its note");
  ok(by("4 Channel V-Lock Charger").qty === 4 && rows.some(r => r.name === "Black Promist 1/8") && rows.some(r => r.name === "Black Promist 1/4"),
    "import: a number that starts a name after its count is part of the name (4 Channel); '1 backslash 8, 1 backslash 4' is a line for each strength");
  const P = A.impParse(txt, "utopia"), pm = n => P.find(r => r.name === n) || {}, nm = r => r.id ? A.ITEM.get(r.id).it.name : "";
  ok(pm("Zeiss Ultra Prime T1.9 Lens Set LNS-UPK").kind === "sure" && nm(pm("Zeiss Ultra Prime T1.9 Lens Set LNS-UPK")) === "Zeiss Ultra Prime T1.9 Lens Set", "import: Utopia's own code after the name finds the item");
  ok(!/nisi/i.test(nm(pm("ARRI Rota Pola 4x5.6"))) || pm("ARRI Rota Pola 4x5.6").kind !== "sure", "import: a maker named on the line is not matched for sure to another maker's item");
  ok(!/b-mount/i.test(nm(pm("4 Channel V-Lock Charger"))), "import: a V-Lock charger is never a B-Mount one");
  const nd = A.impParse("Tiffen NDF 4X5.6 – 03\nTiffen NDF 4X5.6 – 06", "utopia");
  const ndi = A.impItems(nd.map(r => ({ ...r, qty: 2 }))).find(x => x.id);
  ok(nd.every(r => /Tiffen NDF 4X5\.6 Set/.test(nm(r))) && ndi.qty === 2 && ndi.nd.join() === "0.3,0.6", "import: ND densities on lines of their own find the house's ND set, with those filters chosen in it (one set, not one per line)");
  const gl = A.impParse("NDF (3,6,9) 4x5.6", "glikson");
  ok(gl.length === 3 && gl.every(r => r.kind === "sure") && gl.map(nm).join() === "Tiffen 4X5.6 ND 0.3,Tiffen 4X5.6 ND 0.6,Tiffen 4X5.6 ND 0.9", "import: at a house with its NDs one by one, NDF (3,6,9) is a line for each filter");
  const pN = A.newProduction({ name: "ND", houseId: "utopia", byCat: true }); A.app.productions.push(pN);
  A.setImp({ hid: "utopia", rows: A.impParse("Tiffen NDF 4X5.6 – 03 FIL-N53\nTiffen NDF 4X5.6 – 06", "utopia"), ready: true }); A.impApply(pN); A.app.productions.pop();
  ok(((pN.items[ndi.id] || {}).nd || []).join() === "0.3,0.6", "import: on Create, the ND set's line has those filters chosen, as from Add Gear");
  const sd = A.impParse("SD Card", "different")[0];
  ok(!/reader/i.test(nm(sd)) || sd.kind !== "sure", "import: an SD card is not matched for sure to an SD card reader");
  // learning: a line matched by hand is matched the same way next time, for that house
  const keep = JSON.stringify(A.app.settings.impLearn || {});
  const L1 = A.impParse("Pin Adaptor Special X", "utopia")[0], target = [...A.ITEM.keys()].find(id => A.ITEM.get(id).h.id === "utopia");
  L1.id = target;
  A.setImp({ hid: "utopia", rows: [L1], ready: true });
  const pL = A.newProduction({ name: "Learn", houseId: "utopia", byCat: true }); A.app.productions.push(pL); A.impApply(pL); A.app.productions.pop();
  const again = A.impParse("pin adaptor special x", "utopia")[0], other = A.impParse("Pin Adaptor Special X", "fitussi")[0];
  ok(again.kind === "sure" && again.id === target && again.learned && !other.learned, "import: what you matched by hand is learned: the same line next time is found for sure (that house only)");
  A.app.settings.impLearn = JSON.parse(keep); }

// --- the invite (Ofir 20.12): a phone shares the link; a computer opens a new WhatsApp message with it, where WhatsApp Web draws the logo card
(async () => { const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator"), hadWin = "window" in globalThis, win = globalThis.window || (globalThis.window = {}), open0 = Object.getOwnPropertyDescriptor(win, "open"), got = [], opened = [];
  const as = ua => Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: ua, share: async d => got.push(d), clipboard: { writeText: async () => {} } } });
  win.open = u => (opened.push(u), {}); // stub only open on the shared window, so the tests running meanwhile keep addEventListener and the rest
  as("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140"); await A.shareApp("ios");
  as("Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile"); await A.shareApp("ios");
  if (nav) Object.defineProperty(globalThis, "navigator", nav); else delete globalThis.navigator;
  if (open0) Object.defineProperty(win, "open", open0); else delete win.open; if (!hadWin) delete globalThis.window;
  ok(opened.length === 1 && opened[0] === A.waInvite() && /^https:\/\/wa\.me\/\?text=Camera%20equipment%20lists%20tool/.test(opened[0]) && /%0Ahttps%3A%2F%2Faccamlist/.test(opened[0]) && got.length === 1 && !got[0].text, "share the app: a computer opens a WhatsApp message with the description and the link under it, a phone shares the link alone");
  await global.shareAskTest();
  await global.apkCheckTest();
  await global.verTest();
})();

// --- SKUs (Ofir 20.12): a Utopia list always goes with its SKUs; no switch in Settings, and an old "off" doesn't take them away
{ const keep = A.app.settings.exportSku; A.app.settings.exportSku = false;
  const pu = A.newProduction({ name: "Sku", houseId: "utopia" }); let id = null; for (const [k, e] of A.ITEM) if (e.h.id === "utopia" && e.it.sku) { id = k; break; }
  A.setQty(pu, id, 1); const sku = A.ITEM.get(id).it.sku;
  ok(A.listText(pu).includes("[" + sku + "]") && !/name="exportSku"/.test(A.viewSettings()), "Utopia: the SKU is in the list sent even with the old switch off, and Settings has no SKU switch");
  A.app.settings.exportSku = keep; }
{ // the standard layout (Ofir 20.12): every house Cameras, Lenses, Support, Display, Camera Accessories, Media, Power, Filters, AKS, Grip, Sound (Ofir 21.12)
  const STD = ["camera", "lenses", "support", "display", "camera_accessories", "media", "power", "filters", "aks", "grip", "sound"];
  const keep0 = JSON.stringify(A.app.settings.catalog.utopia || {}); A.app.settings.catalog.utopia = {}; A.applyCatalog();  // the catalog as it comes, with no edits
  const order = h => h.categories.map(c => c.merged || c.id), inStd = h => { const o = order(h).filter(x => STD.includes(x)); return o.join() === STD.filter(x => o.includes(x)).join(); };
  ok(["utopia", "different", "ag", "glikson", "fitussi"].every(id => inStd(A.houseById(id))) && ["support", "display", "media"].every(c => A.houseById("ag").categories.some(x => x.id === c)), "every house in the standard order of categories; Support, Display and Media in each");
  const sub = (h, c) => (A.houseById(h).categories.find(x => x.id === c) || { subcategories: [] }).subcategories.map(s => s.id).join();
  ok(sub("different", "support") === "tripods,rigs_stabilizers,car_mounts" && sub("different", "display") === "wireless_video,monitors,video_distribution" && /^card_readers,media-/.test(sub("utopia", "media")) && A.houseById("utopia").categories.find(c => c.id === "media").subcategories.every(s => s.id === "card_readers" || s.card), "Support: tripods, rigs, car mounts; Display: wireless, monitors, distribution; Media: card readers, then one subcategory per card kind");
  const aksOf = h => A.houseById(h).categories.find(c => c.id === "aks") || { subcategories: [] }, aksN = (h, s, re) => ((aksOf(h).subcategories.find(x => x.id === s) || { items: [] }).items).some(i => re.test(i.name));
  ok(["utopia", "different", "ag", "glikson"].every(h => { const o = A.houseById(h).categories.map(c => c.merged || c.id); return o.indexOf("aks") === o.indexOf("filters") + 1; }) && aksN("ag", "carts", /Movcam Equipment Cart/) && !/carts/.test(sub("ag", "grip")) && aksN("different", "slates", /Clapper Slate/) && aksN("different", "bags", /Rain Cover/) && aksN("ag", "bags", /OR-142/)
    && aksN("utopia", "carts", /Magliner/) && !A.houseById("ag").categories.find(c => c.id === "grip").subcategories.some(s => s.items.some(i => /Apple Box|Sandbag/i.test(i.name) === false && /cart/i.test(i.name))), "AKS (Ofir 21.12): right after Filters in every house that has its items; slates, carts, bags and rain covers; apple boxes and sandbags stay in Grip");
  // edits made before it, published or the user's own, still land: his own Media with an SD of his merges with the catalog's, an old move keeps working, an old category order gives way
  const keep = JSON.stringify(A.app.settings.catalog.utopia || {}), sd = [...A.ITEM].find(([, e]) => e.h.id === "utopia" && e.s.card === "SD")[0], pw = [...A.ITEM].find(([, e]) => e.h.id === "utopia" && e.s.id === "power")[0];
  A.app.settings.catalog.utopia = {};
  A.setShared({ utopia: { data: { cats: [{ id: "uc-m", name: "Media" }, { id: "uc-p", name: "Power" }], subs: [{ id: "ux-sd", c: "uc-m", name: "SD", section: "media" }, { id: "ux-mon", c: "uc-p", name: "Spare", section: "power" }],
    subMoves: { "camera_accessories/power": "uc-p" }, catOrder: ["filters", "camera", "uc-p", "uc-m"], items: { [sd]: { c: "uc-m", s: "ux-sd" } }, newItems: [{ id: "own-x1", name: "Old Place Cable", c: "camera_accessories", s: "power", brand: "B" }] }, at: "2026-12-01T10:00:00Z" } });
  A.applyCatalog();
  const U = A.houseById("utopia"), med = U.categories.find(c => c.id === "uc-m"), sds = med.subcategories.filter(s => /^sd$/i.test(s.name));
  ok(U.categories.filter(c => /^media$/i.test(c.name)).length === 1 && med.merged === "media" && sds.length === 1 && sds[0].key === "uc-m/ux-sd" && sds[0].items.some(i => i.id === sd) && A.ITEM.get(sd).s.key === "uc-m/ux-sd", "his own Media and SD merge with the catalog's: one Media, one SD, the cards in it");
  { const kc = A.app.settings.catColors; A.app.settings.catColors = { "uc-m": "red" };
    ok(A.catTape(med) === "var(--pal-green)" && A.catTape({ id: "uc-m" }) === "var(--pal-green)" && A.catTape(U.categories.find(c => c.id === "uc-p")) === "var(--pal-orange)", "his own Media and Power take the standard colors, the same in every house (a color kept under his category's own id no longer counts)");
    A.setCatColor(med, "sky"); ok(A.app.settings.catColors.media === "sky" && !A.app.settings.catColors["uc-m"] && A.catTape(A.houseById("ag").categories.find(c => c.id === "media")) === "var(--pal-sky)", "a color picked for his Media is Media's in every house");
    A.app.settings.catColors = kc; }
  ok(inStd(U) && order(U)[0] === "camera" && A.ITEM.get(pw).c.id === "uc-p" && A.ITEM.get("own-x1") && A.ITEM.get("own-x1").s.key === "power/power", "an order made before gives way to the standard one; an item saved in the old Camera Accessories › Power is in Power");
  A.setShared({}); A.app.settings.catalog.utopia = JSON.parse(keep0); A.applyCatalog(); }

// --- the Android app on the welcome (Ofir 20.12, option 2): offered on Android in the browser only
{ const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator"), hadDoc = "document" in globalThis;
  const as = ua => Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: ua } });
  if (!hadDoc) globalThis.document = { referrer: "" };
  as("Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile"); const and = A.wlAndroidHtml();
  as("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"); const iph = A.wlAndroidHtml();
  as("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140"); const pc = A.wlAndroidHtml();
  if (nav) Object.defineProperty(globalThis, "navigator", nav); else delete globalThis.navigator;
  if (!hadDoc) delete globalThis.document;
  ok(/On Android\?/.test(and) && /AC_CamList\.apk/.test(and) && iph === "" && pc === "", "welcome: the Android app card shows on Android, not on an iPhone or a computer"); }

// --- Sign in closes with a × at its top (Ofir 20.12, option 1)
ok(/class="au-head"><h3 class="plain">Sign in<\/h3><button class="au-x" type="button" data-act="modal-close" aria-label="Close">/.test(A.authSheetHtml(true)) && /data-act="modal-close"/.test(A.authSheetHtml(false)), "Sign in: a × to close it, with Google and with email only");
// "2x Full ND Filters (0.3,0.6)" (Ofir 21.12): two of each density, at every house; "Full" is a plain ND; AG's single filters ("0.3-Stop", "ND 3") are filters, not sets
{ const ag = A.impParse("Lenses:\n2x Full ND Filters (0.3,0.6)", "ag"), ut = A.impParse("2x Full ND Filters (0.3,0.6)", "utopia"), uti = A.impItems(ut, "utopia");
  const nm = r => r.id ? A.ITEM.get(r.id).it.name : "";
  ok(ag.length === 2 && ag.every(r => r.qty === 2 && r.kind === "maybe") && /ND 3\b|0\.3/.test(nm(ag[0])) && /ND 6\b|0\.6/.test(nm(ag[1])), "import: a Full ND line with two densities is two filters at AG, two of each, its size left to choose");
  ok(![...A.ITEM.values()].some(e => e.h.id === "ag" && /0\.3-Stop|ND 3 Filter/.test(e.it.name) && e.it.ndset), "AG: a single ND filter is not shown as a set of 7");
  ok(ut.length === 1 && ut[0].kind !== "none" && uti.length === 1 && uti[0].qty === 2 && JSON.stringify(uti[0].nd) === '["0.3","0.6"]', "import: at Utopia the line is one ND set, two of it, with 0.3 and 0.6 chosen");
  ok(["different", "fitussi", "glikson"].every(h => A.impParse("Lenses:\n2x Full ND Filters (0.3,0.6)", h).every(r => r.kind !== "none")), "import: the line is never 'not in the catalog', even under Lenses"); }
{ // Hebrew after the item is its note (Ofir 21.12); the trade's Hebrew words stay part of the name
  const [a] = A.impParse("SmallHD Ultra 7 עם כבל D-Tap", "utopia"), [b] = A.impParse("Sachtler 18 רגליים", "utopia"), [c] = A.impParse("מוניטור SmallHD Ultra 7", "utopia");
  ok(a.name === "SmallHD Ultra 7" && a.note === "עם כבל D-Tap" && a.kind !== "none", "import: Hebrew after the item becomes its note, kept out of the match");
  ok(b.name === "Sachtler 18 רגליים" && !b.note && c.name === "מוניטור SmallHD Ultra 7" && !c.note, "import: the trade's Hebrew word after the item, and Hebrew before it, stay in the name"); }
{ const [r] = A.impParse("Rota Pola 4x5.6 (2 זהים – לא ניסי)", "different");
  ok(r.name === "Rota Pola 4x5.6" && r.note === "2 זהים – לא ניסי" && r.kind === "sure", "import: Hebrew that starts inside a bracket takes the whole bracket into the note"); }
{ // "PC Laptop Station" (Ofir 21.12): a kind of thing named, the house's things of that kind to choose from
  const nm = id => A.ITEM.get(id).it.name, u = A.impMatch("utopia", "PC Laptop Station"), ag = A.impMatch("ag", "Laptop"), st = A.impMatch("different", "Laptop Stand"), tp = A.impMatch("different", "PC Tripod");
  ok(u.kind === "maybe" && u.opts.length >= 3 && ag.opts.length >= 3 && /laptop/i.test(nm(ag.id)) && !/stand/i.test(nm(ag.id)), "import: a laptop named without its model offers the house's laptops, not a laptop stand");
  ok(u.opts.every(o => /macbook/i.test(nm(o.id))) && /stand/i.test(nm(st.id)), "import: the laptops, and a laptop stand stays a stand"); }
{ // "MacBook Pro + USB HUB" (Ofir 21.12, option A): a part the catalog has for sure is its own line; one it hasn't comes with the item, under it
  const P = A.impParse(["MacBook Pro + USB HUB", "Hi Hat & Baby Legs", "Cooke 25-250 Lens (long bars + lens support)"].join(String.fromCharCode(10)), "utopia"), nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const mb = P.find(r => /macbook/i.test(r.name)), hh = P.filter(r => /hat|legs/i.test(r.name)), ck = P.find(r => /cooke/i.test(r.name));
  ok(/macbook pro/i.test(nm(mb.id)) && mb.name === "MacBook Pro" && JSON.stringify(mb.kids) === '[{"name":"USB HUB"}]', "import: the part not in the catalog comes with the item");
  ok(hh[0].grp != null && hh[0].name === "Hi Hat" && !(ck.kids || []).length && ck.grp == null, "import: a line joining parts is read part by part; a bracket stays one part");
  const it = A.impItems(P).find(x => x.id === mb.id);
  ok(it && JSON.stringify(it.kids) === '[{"name":"USB HUB","qty":0}]', "import: the part goes into the list under its item");
  A.setImp({ hid: "utopia", rows: P }); const n = A.impSplit(mb.i, 0);
  ok(n && n.name === "USB HUB" && !mb.kids.length && n.grp === mb.grp, "import: Own line makes the part a line of its own, beside its item");
  const h = A.impRowHtml({ ...mb, kids: [{ name: "<b>x" }] });
  ok(/data-act="imp-kid-own"/.test(h) && /data-act="imp-kid-x"/.test(h) && /&lt;b&gt;x/.test(h) && /with this item/.test(h), "import: the part's row: Own line and ×, its name escaped"); }
{ // learning, Ofir 21.12: across the houses, the names you give, and the parts you leave out
  const keep = A.app.settings.impLearn, kn = A.app.settings.impLearnNm, kd = A.app.settings.impLearnDrop;
  A.app.settings.impLearn = {}; A.app.settings.impLearnNm = {}; A.app.settings.impLearnDrop = {};
  const NL = String.fromCharCode(10), nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  // matched by hand at Utopia: offered at Diff-e-rent too, as the same model, to check
  const u = A.impParse("Mini Monster", "utopia"), alexa = [...A.ITEM.values()].find(e => e.h.id === "utopia" && e.it.name === "ARRI Alexa Mini");
  u[0].id = alexa.it.id; A.impLearn(u, "utopia");
  const d = A.impParse("Mini Monster", "different")[0];
  ok(d.kind === "maybe" && /alexa mini/i.test(nm(d.id)) && A.ITEM.get(d.id).h.id === "different" && d.seen, "import: what you matched at one house is offered at another, the same model, to check");
  // a name you gave: given again, while it's the same item
  const a = A.impParse("Alexa Mini", "utopia"); a[0].nm = "Alexa Mini (Main)"; A.impLearn(a, "utopia");
  const b = A.impParse("Alexa Mini", "utopia")[0];
  ok(b.nm === "Alexa Mini (Main)" && A.impItems([b])[0].name === "Alexa Mini (Main)", "import: the name you gave an item comes back with it");
  // a part you left out under its item: left out next time
  const c = A.impParse("MacBook Pro + USB HUB", "utopia"); A.setImp({ hid: "utopia", rows: c });
  const mb = c.find(r => (r.kids || []).length); A.impKidX(mb.i, 0); A.impLearn(c, "utopia");
  const c2 = A.impParse("MacBook Pro + USB HUB", "utopia").find(r => r.grp != null);
  ok(c2 && !(c2.kids || []).length && /macbook/i.test(nm(c2.id)), "import: a part you left out with × stays out next time");
  A.app.settings.impLearn = keep; A.app.settings.impLearnNm = kn; A.app.settings.impLearnDrop = kd; }
{ // typed in before, offered now (Ofir 21.12, "Laptop Station"): what the catalog now has for it is shown to check
  const keep = A.app.settings.impLearn; A.app.settings.impLearn = { utopia: { "laptop station": "" } };
  const r = A.impParse("Laptop Station", "utopia")[0], nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  A.app.settings.impLearn = { utopia: { "nothing like it": "" } }; const t = A.impParse("Nothing Like It", "utopia")[0];
  ok(r.kind === "maybe" && /macbook/i.test(nm(r.id)) && t.kind === "none" && t.learned, "import: a line typed in before gets what the catalog now offers for it; one it still hasn't stays typed in");
  A.app.settings.impLearn = keep; }
{ // Pro-Mist (Ofir 21.12): "B.Pro-Mist" is the Black Pro-Mist; Pro-Mist alone is the white one; Warm is its own
  const nm = (h, t) => { const m = A.impMatch(h, t); return (A.ITEM.get(m.id) || { it: { name: "" } }).it.name; };
  ok(/B\.Pro-Mist 4X4 -1\/4/.test(nm("utopia", "B.Pro-Mist 1/4")) && /Black Pro-Mist 1\/4/.test(nm("different", "B.Pro-Mist 1/4")) && /^Tiffen Pro-Mist 4X4 – 1\/4/.test(nm("utopia", "Pro-Mist 1/4")) && /White Pro-Mist Quarter/.test(nm("different", "Pro-Mist 1/4"))
    && /B\.Pro-Mist/.test(nm("utopia", "Black ProMist 1/8")) && /Warm/.test(nm("utopia", "Warm Pro-Mist 1/4")) && /White Promist 1\/4/.test(nm("glikson", "Pro-Mist 1/4")), "import: B.Pro-Mist is the Black; Pro-Mist alone the white; Warm its own"); }
{ // a found line can be put right (Ofir 21.12): the same menu as a line to check, with the whole catalog's search
  const [r] = A.impParse("ARRI Alexa Mini", "utopia"), h = A.impRowHtml(r);
  ok(r.kind === "sure" && /<select data-imp-pick="0" data-search="Search the whole catalog"/.test(h) && /selected>ARRI Alexa Mini</.test(h), "import: a found line has the menu too, its item chosen, to change it"); }
{ // a pasted list (Ofir 21.12): "1 x" on its own line counts the line under it; "- grip" is its section, "(for …)" its note; a Hebrew line weakly like an item is no match
  const P = A.impParse(["1 x", "USB Hub - Media", "2 x", "Low Boy Stand - grip", "1 x", "גביע אמצע לתושבת 2 קיי לראש 100ממ (לקומבו סטנד) - grip", "1 x", "Pin Adaptor - display (for monitor stand)"].join(String.fromCharCode(10)), "different");
  ok(P.length === 4 && P[0].name === "USB Hub" && P[1].name === "Low Boy Stand" && P[1].qty === 2 && P[3].name === "Pin Adaptor" && P[3].note === "for monitor stand" && /Pin Adapter/.test(A.ITEM.get(P[3].id).it.name), "import: a count on its own line, a section after a dash, a note in brackets");
  ok(P[2].kind === "none" && !P[2].id, "import: a Hebrew line only weakly like an item is typed in, not guessed"); }
{ // colleagues' 2026 lists in AC_Lists (21.12): a model's letters and digits, the trade's spellings, ranges, stops, sets of another count, Hebrew phrases
  const nm = (h, t) => { const m = A.impMatch(h, t); return m.kind + ":" + (A.ITEM.get(m.id) || { it: { name: "" } }).it.name; };
  ok(nm("utopia", 'SONY LMD-A240 24" HD+') === 'sure:Sony LMD-A240 24"' && nm("utopia", "Sony FX3") === "sure:Sony ILME-FX3", "import: LMD-A240 is not the B240; an FX3 is the camera, not its underwater housing");
  ok(nm("utopia", "O'CONOR 2575D") === "sure:O'Connor Ultimate 2575D" && nm("utopia", "Israeli Arm") === "sure:Utopia Ut Arm" && /^(?:sure|maybe):FXLion Nano Three/.test(nm("utopia", "FX-Lion V-Lock Batteries Nano 3")),
    "import: O'Conor, an Israeli arm (Utopia's UT Arm), FX-Lion Nano 3");
  ok(/^sure:DZOFilm Arles Zoom 25-75mm/.test(nm("utopia", "DZO ARLES ZOOM 25-75mm")) && /^sure:Sigma Cine FF High Speed Prime/.test(nm("utopia", "Sigma FF High-Speed Prime T1.5 SET")) && /^sure:Sony 1TB CFexpress/.test(nm("utopia", "CFexpress Type B 1T")),
    "import: DZO is DZOFilm and its range the zoom; a stop the house doesn't name is no other lens; a card's 1T is 1TB");
  ok(/^maybe:Iron Glass MKII FF 8-Lens/.test(nm("utopia", "IRON GLASS MKII FF 7-Lens Prime Set")) && /^maybe:Sony Venice$/.test(nm("utopia", "SONY VENICE 6K")) && /^maybe:Tiffen Variable ND/.test(nm("utopia", "V-ND")),
    "import: a set of another count, a Venice 6K and a V-ND are offered to check");
  ok(/^sure:Canon EF 70-200mm f\/2\.8L Is III/.test(nm("utopia", "CANON EF 70-200mm f/2.8L IS III USM")) && nm("different", "CANON EF 70-200mm f/2.8L IS III USM") !== "sure:Canon EF 70-200mm f/2.8 L Is II",
    "import: IS III is never taken for the IS II");
  ok(nm("utopia", "פולופוקוס כרוזיל חד צדדי") === "sure:Chrosziel Follow Focus One Side" && nm("utopia", "Ronin RS4 Pro") === "sure:DJI Ronin RS 4 Pro Gimbal Stabilizer",
    "import: Hebrew trade words and phrases (חד צדדי is one side); RS4 is the RS 4"); }
{ const P = A.impParse("256gb SD V90 Media Cards + Reader\nקורא כרטיסים USB3: AXS + SD/CF + CFexpress Type A", "utopia"), nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const card = P.find(r => r.kind === "sure" && /256/.test(nm(r.id))), rd = P.find(r => /reader/i.test(r.name) || (r.kids || []).some(k => /reader/i.test(k.name)) || /reader/i.test(nm(r.id)));
  ok(card && rd && !P.some(r => /CFexpress Type A/.test(nm(r.id))), "import: cards found for sure keep the reader beside them; a reader's slots are not cards"); }
{ // Learning Curve (Ofir 21.12): a camera's batteries named by the camera; BP-A is not BP-U; a Pan-Bar's motor; a heading spelled loosely
  const nm = (h, t) => { const m = A.impMatch(h, t); return m.id ? A.ITEM.get(m.id).it.name : ""; }, M = A.impMatch("utopia", "Motor for Cmotion PanBar");
  ok(/NP-FZ100$/.test(nm("utopia", "FX3 Batteries")) && /^NP-FZ100 Battery$/.test(nm("different", "סוללות FX3")) && /NP-FZ100 Battery/.test(nm("ag", "FX3 Batteries"))
    && /BP-U/.test(nm("utopia", "Sony FX6 battery")) && /BP-A/.test(nm("utopia", "Canon C70 Batteries")) && /BP-A/.test(nm("ag", "Canon C70 Batteries"))
    && /charg/i.test(nm("different", "FX3 battery charger")) && /ILME-FX3$/.test(nm("utopia", "Sony FX3")),
    "import: 'FX3 Batteries' is the FX3's battery (NP-FZ100) in every house that has it, a C70's a BP-A and never a BP-U; the camera alone stays the camera");
  ok(/TB50/.test(nm("ag", "Ronin 4D batteries")) && /TB50/.test(nm("utopia", "DJI Ronin 4D 6K battery")) && /Ronin 4D 4-Axis/.test(nm("ag", "Ronin 4D")), "import: the Ronin 4D's batteries are the TB50; the Ronin 4D alone stays the camera");
  ok(M.opts.length === 2 && M.opts.every(o => /cforce mini/i.test(A.ITEM.get(o.id).it.name)), "import: the motor of a cmotion Pan-Bar is a cforce mini or mini RF, nothing else");
  ok(/Pan-Bar/.test(nm("utopia", "Cmotion PanBar")) && A.impToks("75mm tipod").includes("tripod"), "import: PanBar is the Pan-Bar; tipod is a tripod");
  ok(["utopia", "fitussi", "different", "ag", "glikson"].every(h => A.impMatch(h, "AC Power for FX6").kind === "none") && /AC Power Adapter/.test(nm("ag", "DJI TB50 AC Power Adapter")) && /PXW-FX6/.test(nm("utopia", "Sony FX6")),
    "import: AC power (mains) for a camera is never the camera itself");
  ok(["utopia", "fitussi", "different", "glikson"].every(h => A.impMatch(h, "גלגלת חשמל").kind === "none"), "import: גלגלת חשמל is a power cable drum, not a power pack or a video cable");
  ok(/NiSi Variable ND 4X5\.6/.test(nm("utopia", "V-ND 4x5.6")) && ["fitussi", "different", "ag", "glikson"].every(h => A.impMatch(h, "V-ND 4x5.6").kind === "none")
    && /Fader ND/.test(nm("glikson", "Variable ND 82mm")) && /ND Fader/.test(nm("different", "ND Fader 77mm")) && /Variable ND 77mm/.test(nm("utopia", "ND Fader 77mm")) && /ND 0\.6/.test(nm("glikson", "ND 0.6 4x5.6")),
    "import: V-ND, VND, Variable ND, ND Fader, Vario ND are one thing, never a plain ND, a Pola or a Clear");
  const gs = (h, t) => ((A.impParse(t, h)[0] || {}).set || { gs: [] }).gs.map(g => g.g).join(",");
  ok(["utopia", "fitussi", "different", "ag", "glikson"].every(h => A.impMatch(h, "Proxar set 4x5.6").kind === "none") && gs("utopia", "סט פרוקסר 138מ\"מ") === "1/4,1/2,1,2,3" && gs("glikson", "סט פרוקסר 138מ\"מ") === "1/2,1"
    && /Close-Up \+1\/2/.test(nm("utopia", "Diopter +1/2 138")) && /Close Up Diopter \+1\/2/.test(nm("different", "Diopter +1/2 138")) && /Split Diopter/.test(nm("different", "Split Diopter 138 1/2")) && A.impMatch("utopia", "Split Diopter 138 1/2").kind === "none",
    "import: Proxar, close-up and diopter are one kind, never an ND set; 138מ\"מ is 138mm (a Hebrew proxar set opens its grades); a split diopter is its own");
  const cooke = A.impParse(A.impDocxText('<w:tbl><w:tr><w:tc><w:p><w:r><w:t>עדשות</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>1* COOKE SP3 Full-Frame 6-Lens Prime Set</w:t></w:r></w:p><w:p><w:r><w:t>) 18 מ"מ, 25 מ"מ ו-100 מ"מ)</w:t></w:r></w:p></w:tc></w:tr></w:tbl>'), "utopia");
  ok(/Open Apple Box \(Cubico\)/.test(nm("fitussi", "קוב פתוח")) && /^Half Apple Box$/.test(nm("different", "חצי קוב")), "import: קוב פתוח is the open apple box, חצי קוב the half (פתוח, חצי, רבע, שמינית, מלא)");
  ok(/82mm Circular Polarizing/.test(nm("different", "Pola 82mm")) && /82mm Circular Polarizing/.test(nm("ag", "Pola 82mm")) && ["utopia", "glikson", "different", "ag"].every(h => !/\dx\d|\d x \d/i.test(nm(h, "POLA מתברג")) && A.impMatch(h, "POLA מתברג").opts.every(o => !/\d\s*["”]?\s*x\s*\d/i.test(A.ITEM.get(o.id).it.name) || o.sc < 0.45)),
    "import: Polarizer / Polarizing is a Pola; a screw-in (מתברג) filter is never a 4x4 or 4x5.6");
  ok(/^D-Tap Splitter$/.test(nm("different", "מפצל אנטון")) && /^D-Tap Splitter$/.test(nm("different", "Anton Bauer D-Tap splitter")) && /^D-Tap Splitter$/.test(nm("different", "מפצל די-טאפ")) && !A.impToks("HDMI Splitter 1:4").includes("wireless"),
    "import: מפצל אנטון is an Anton/Bauer D-Tap splitter; די-טאפ is D-Tap; an HDMI splitter 1:4 is no wireless video set");
  ok(["utopia", "different", "glikson"].every(h => A.impMatch(h, "תיק אביזרים").kind === "none" && /sand/i.test(nm(h, "Sand bag"))) && /Orca OR-142/.test(nm("ag", "Orca OR-142")),
    "import: תיק אביזרים is the AKS bag, never a sand bag; Orca OR-142 is the Orca 142");
  ok(cooke.length === 1 && /18 מ"מ/.test(cooke[0].note), "import: a set's focal lengths in Hebrew (18 מ\"מ, 25 מ\"מ ו-100 מ\"מ) are its details, not a line");
  ok(["Camera Acssesories", "Camera Accesories:", "Acessories", "Accessory"].every(t => (A.impLine(t) || {}).head), "import: Accessories spelled loosely is still a heading"); }
{ // the menu's search narrows by every word typed (Ofir 21.12: "75mm tipod" shows tripods with 75, never a 75mm lens)
  const nm = id => A.ITEM.get(id).it.name, t = A.impSearch("utopia", "75mm tripod", 50), l = A.impSearch("utopia", "laptop", 50);
  ok(t.length && t.every(id => /tripod|legs/i.test(nm(id)) && /75/.test(nm(id))) && l.length && l.every(id => /macbook|laptop|notebook/i.test(nm(id))),
    "import: search keeps only what has every word typed (a near word counts: a laptop is a MacBook)"); }
{ // colleagues' lists in AC_Lists (21.12), the rest: remarks in Hebrew, "+" joining paragraphs, a set of single grades, sizes, a director's kit
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const P = A.impParse("ציוד מצלמה – 23.12.26\n1* ARRI Alexa Mini\n(חייבים להיות מאותו הסוג)\nבמידה והרונין לא מתאים – ניקח את המקסימה.", "utopia");
  ok(P.length === 1 && /חייבים/.test(P[0].note) && /במידה/.test(P[0].note), "import: the list's title and date are let go; a remark in Hebrew is the note of the line above it");
  const D = A.impParse(A.impDocxText('<w:body><w:tbl><w:tr><w:tc><w:p><w:r><w:t>מצלמה</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>1* SONY VENICE 6K +</w:t></w:r></w:p><w:p><w:r><w:t>+ קייג\' לריאלטו + מתאם בארז</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body>'), "utopia");
  ok(D.length === 1 && D[0].name === "SONY VENICE 6K" && (D[0].kids || []).length === 2 && !D[0].note, "import: what a \"+\" joins over the cell's lines comes under the item, not into its note");
  const G = A.impParse("2* set TIFFEN black satin", "utopia"), gs = G[0].set;
  ok(G.length === 1 && G[0].kind === "maybe" && gs && gs.gs.length >= 2 && gs.gs.every(x => /B\.Satin/.test(nm(x.id))) && !gs.on.length && /B\.Satin 4X5\.6$/.test(gs.name) && !A.impItems(G).length,
    "import: a set the house has one grade at a time is one panel asking what it holds, nothing ticked by itself (Ofir 21.12, option C)");
  gs.on = [0, 2]; const it = A.impItems(G);
  ok(it.length === 2 && it.every(x => x.qty === 2) && it[0].id === gs.gs[0].id && it[1].id === gs.gs[2].id, "import: each grade ticked goes in as a line of the set's count");
  ok(/LMD-A180/.test(nm(A.impMatch("utopia", "18″ Sony LMD-A Monitor (w. Stand)").id)), "import: an 18″ screen is the house's 18.4″, its stand not in the way"); }
{ const r = A.impParse("2* LMB (3 מגשים, פרנץ' צידי) – לוודא שתקינים", "utopia")[0], q = A.impParse("ARRI Alexa Mini (2 זהים)", "utopia")[0];
  ok(r.note === "(3 מגשים, פרנץ' צידי) – לוודא שתקינים" && q.note === "2 זהים", "import: a Hebrew note keeps its brackets whole; a note that is one bracket loses it (Ofir 21.12)"); }
{ // filter sets (Ofir 21.12): SETS is a set, a size not named is 4x5.6, a kind is never another kind, a set the house has as one item is that item
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, g = (t, h) => A.impParse(t, h);
  const ids = r => r.set ? r.set.gs.map(x => x.id) : [r.id];
  ok(g("Black Satin SETS", "utopia").flatMap(ids).every(id => /B\.Satin 4X5\.6/.test(nm(id))) && g("Black Pro-Mist set", "utopia").flatMap(ids).length >= 2 && g("Black Pro-Mist set", "utopia").flatMap(ids).every(id => /B\.Pro-Mist 4X5\.6/.test(nm(id))),
    "import: a set named SETS or without a size is the house's grades in 4x5.6");
  ok(!g("set TIFFEN black satin", "glikson").some(r => /proxar/i.test(nm(r.id))) && g("Black Pro-Mist set", "different").length === 1 && /Set Of 3/.test(nm(g("Black Pro-Mist set", "different")[0].id)),
    "import: a Black Satin set is no Proxar set; a set the house has as one item is that item"); }
{ // a size in a section's heading is its lines' size (Ofir 21.12, "פילטרים | 4x5.6 : …")
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const P = A.impParse(A.impDocxText('<w:body><w:tbl><w:tr><w:tc><w:p><w:r><w:t>פילטרים</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>4x5.6 :</w:t></w:r></w:p><w:p><w:r><w:t>POLA</w:t></w:r></w:p><w:p><w:r><w:t>Pola 82mm</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body>'), "utopia");
  const T = A.impParse("Filters: 4x5.6\nPOLA", "utopia");
  ok(/4X5\.6/i.test(nm(P[0].id)) && /82mm/.test(nm(P[1].id)) && /4X5\.6/i.test(nm(T[0].id)), "import: a size in the section's heading is the size of its lines; a line's own size keeps"); }
{ // Preview & export on a wide screen (Ofir 21.12, C): the line between paper and panel sizes the panel, never under 340 or over 640, and the paper keeps 480
  ok(A.PV_W === 380 && A.pvPanelW(200, 1280) === 340 && A.pvPanelW(500, 1280) === 500 && A.pvPanelW(900, 1920) === 640 && A.pvPanelW(600, 1024) === 530, "preview: the panel's width from the drag, kept between 340 and 640, the paper 480 at least");
  ok(/class="pv-dvh" role="separator" aria-orientation="vertical"/.test(require("fs").readFileSync(__dirname + "/js/09-exports.js", "utf8")), "preview: the line between paper and panel is a separator"); }
{ // Ofir 21.12: a transmitter with its receivers is the video set; a part the item has in it is dropped; a kind named in Hebrew keeps its words as the note; proxar sets; handles
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P = t => A.impParse(t, "utopia");
  const tx = P("2* סט TERADEK Bolt 4K משדר + 2* מקלטים +")[0];
  ok(/Bolt 4K.*Wireless Video Set/.test(nm(tx.id)) && tx.qty === 2 && !(tx.kids || []).length && !/מקלטים/.test(tx.note || ""), "import: a set of a transmitter and receivers is the house's wireless video set");
  // Utopia's set is 1:1: one more RX than it holds is the set's own RX, as Add Gear counts it (Ofir 21.12)
  const [ti] = A.impItems([tx]); ok(ti.tx === 2 && ti.rx === 4, `import: 2 sets of 1 TX + 2 RX at a 1:1 house are 2 TX and 4 RX on the set's line (${ti.tx}/${ti.rx})`);
  const pt = A.newProduction({ name: "TX", houseId: "utopia" }); A.applySavedList(pt, { items: [ti] }, 1, "add");
  ok(pt.items[tx.id].tx === 2 && pt.items[tx.id].rx === 4, "import: Create production puts the TX and RX on the set's line");
  ok(!(P("SmallHD 702 + Bolt RX")[0].kids || []).some(k => /bolt/i.test(k.name)), "import: a part the matched item already has in it (the 702's Bolt RX) is not asked for again");
  const lp = P("לפטופ חדש עם לפחות 3 חיבורי USB3")[0];
  ok(/macbook|laptop/i.test(nm(lp.id)) && lp.note === "חדש עם לפחות 3 חיבורי USB3", "import: a kind named in Hebrew keeps the rest of its words as the note");
  const px = P('1* סט פרוקסר 138מ"מ + מתאם LMB')[0];
  ok(px.set && px.set.gs.length >= 2 && px.set.gs.every(x => /138mm Close-Up/.test(nm(x.id))) && /LMB/.test(px.note), "import: a proxar set is the close-up grades the house has, to choose");
  const hd = P("2* זוג ידיות טילטה ספוג (גם עם מאריכים טלסקופים)")[0];
  ok(hd.kind === "none" && !hd.id && hd.opts.some(id => /grip|handle/i.test(nm(id))) && /מאריכים/.test(hd.note), "import: Tilta handles named in Hebrew, which the house doesn't carry, are typed in with the house's handles offered, none chosen; the bracket is the note (ACC Boss 29.12)"); }
{ // a note in Hebrew keeps its order in the documents, under its item (Ofir 21.12)
  const p = A.newProduction({ name: "He", houseId: "utopia" }), id = find("utopia", /^Easyrig Vario 5$/); A.setQty(p, id, 1); p.items[id].note = "מתאם עדשות PL (נעול עם תומך) + קייג'";
  const html = A.exportHtml(p), xml = A.docxXml(p);
  ok(/class="cl-x" dir="auto">מתאם/.test(html) && xml.includes("\u202Bמתאם") && !/<w:bidi\/>/.test(xml), "export: a Hebrew note reads right to left in PDF and Word, and stays on the left under its item"); }
{ // "2* קוב 5 פתוח + 4*מייפר" (Ofir 21.12): a count glued to its * is read; a part with its own count found for sure is a line of its own
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P = A.impParse("2* קוב 5 פתוח + 4*מייפר\nMafer*4", "utopia");
  const mf = P.filter(r => /mafer/i.test(nm(r.id)));
  ok(/Apple Box 5/.test(nm(P[0].id)) && P[0].qty === 2 && !(P[0].kids || []).length && mf.length === 2 && mf.every(r => r.qty === 4 && r.kind === "sure"), "import: \"4*מייפר\" after a + is 4 Mafer clamps on a line of their own; \"Mafer*4\" is 4"); }
{ // batteries that name no camera are the list's camera's (Ofir 21.12, "6* סוללות למצלמה + מטען רביעיה" on a Ronin 4D list)
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const P = A.impParse("1* DJI Ronin 4D 4-Axis Cinema Camera 6K\n6* סוללות למצלמה + מטען רביעיה", "utopia"), b = P.find(r => r.qty === 6);
  const Q = A.impParse("Sony FX3\nSony FX6\nCamera Batteries", "utopia"), q = Q[Q.length - 1];
  ok(/TB50/.test(nm(b.id)) && !P.some(r => /B-Mount Charger/.test(nm(r.id))) && q.kind === "maybe" && q.opts.some(id => /NP-FZ100/.test(nm(id))) && q.opts.some(id => /BP-U/.test(nm(id))),
    "import: camera batteries are the list's camera's (the Ronin 4D's TB50, its charger not a B-Mount one); with two cameras, both to choose"); }
{ // the review's TX / RX (Ofir 21.12, option B) and a card named by its kind only (512GB first)
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, r = A.impParse("1* סט בולט 750 משדר + 2* מקלטים", "utopia")[0];
  r.id = r.opts.find(id => /Teradek.*Wireless Video Set/.test(nm(id))) || r.id;
  const h = A.impRowHtml(r);
  ok(/class="tx-pill"/.test(h) && /TX <b>1<\/b>/.test(h) && /RX <b>2<\/b>/.test(h) && !/data-imp-q=/.test(h), "import: a Teradek set's row shows its TX and RX (the pill Add Gear has), not a count");
  r.rx = 3; const [it] = A.impItems([r]); ok(it.tx === 1 && it.rx === 3, "import: the TX and RX changed in the review go into the list");
  ok(/512GB/.test(nm(A.impMatch("utopia", "CFexpress Type-B").id)), "import: a card named by its kind alone is its 512GB, to check"); }
{ const r = A.impParse("1* תיק אביזרים ORCA 6 (חוצצים)", "utopia")[0];
  ok(r.note === "חוצצים" && !/[()]/.test(r.name), "import: a Hebrew bracket after an English word is the note, whole (Ofir 21.12)"); }
{ // a heading or a Hebrew line that says screw-in makes the filters under it round ones (Ofir 21.12)
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const P = A.impParse("Filters: 4x5.6\nמתברגים + מתאמים לכל העדשות:\nPOLA", "utopia");
  ok(P.length === 1 && !/4X4|4X5\.6|4x5\.6/i.test(nm(P[0].id)) && /pola/i.test(nm(P[0].id)), "import: a POLA under a screw-in heading is a round pola, never the 4x5.6 of the section"); }
{ // screw-in filters for the list's lenses (Ofir 21.12; ACC Boss's ruling for "+ מתאמים"): their threads; with adapters, one at the largest and step-up rings
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const L = "1* Cooke SP3 Full-Frame 6-Lens Prime Set\n1* Sony FE 14mm f/1.8 GM\n";
  const a = A.impParse(L + "מתברגים + מתאמים לכל העדשות:\nPOLA", "utopia").find(r => r.fsz), b = A.impParse(L + "פילטרים מתברגים:\nPOLA", "utopia").find(r => r.fsz);
  ok(a && a.fsz.sizes.length === 1 && a.fsz.sizes[0].mm === 77 && /Pola – 77mm/.test(nm(a.fsz.sizes[0].id)) && a.fsz.rings.length === 1 && a.fsz.rings[0].from === 58 && a.fsz.rings[0].lenses.length === 4 && a.fsz.unknown.some(x => /FE 14/.test(x)),
    "import: screw-in with adapters on the SP3 is one 77mm pola and a 58–77 step-up ring for the 25/32/50/75; the FE 14 has no front thread");
  ok(b && b.fsz.sizes.map(x => x.mm).join() === "58,77" && !b.fsz.rings.length, "import: screw-in without adapters is one filter per thread size (58 and 77)"); }
{ // DZOFilm and Blazar fronts and screw-in threads from the makers' spec tables (Data Research 21.12)
  const L = (n, f, sub, extra) => { const it = { name: n, lens: Object.assign({ focals: f, stop: "T2.8", coverage: "FF" }, extra || {}) }, sp = A.lensSpec(it, sub); return [A.frontOf(it, sp), A.lensThread(it, sp)]; };
  const [a18F, a18T] = L("DZOFilm Arles 18mm T1.4 FF/VV Prime Cine Lens (ARRI PL)", "18mm", "primes"), [, a14T] = L("DZOFilm Arles 14mm T1.9 FF/VV Prime Cine Lens", "14mm", "primes");
  const [azF, azT] = L("DZOFilm Arles Zoom 65-180mm T2.6 FF PL-Mount", "65-180mm", "zooms"), [pF, pT] = L("DZOFilm Pictor 14-30mm T2.8 Super35 PL/EF Mount", "14-30mm", "zooms");
  const [, llT] = L("DZOFilm 10-24mm T2.9 MFT Parfocal Cine Lens", "10-24mm", "zooms"), [llF2, llT2] = L("DZOFilm 20-70mm T2.9 MFT Parfocal Cine Lens", "20-70mm", "zooms");
  const [gF, gT] = L("DZOFilm 24mm T2.8 Gnosis Macro Prime Lens LPL/PL/EF-Mount", "24mm", "primes");
  const [cF, cT] = L("Blazar Cato Full-Frame 2x Anamorphic 4-Lens Set PL-Mount", "40, 55, 85, 125mm", "sets", { set: true, count: 4 });
  const [gjF, gjT] = L("Blazar Great Joy 50mm T 2.9 Anamorphic Lens", "50mm", "primes"), [, gj85] = L("Blazar Great Joy 85mm T 2.9 Anamorphic Lens", "85mm", "primes");
  ok(a18F.text === "Ø95" && a18T.one === "86" && a14T.one === "none" && azF.text === "Ø95" && azT.one === "86" && pF.text === "Ø95" && pT.one === "86"
    && llT.one === "none" && llF2.text === "Ø80" && llT2.one === "77" && gF.text === "Ø114" && gT.one === "105"
    && cF.fr.per[40] === "95" && cF.fr.per[85] === "85" && cT.per[40] === "86" && cT.per[125] === "82" && !gjF && gjT.one === "82" && !gj85,
    "DZOFilm: Arles 95 / M86 (14: no thread), Pictor 95 / 86, Ling Lung 80 (10-24 no thread, 20-70 77), Gnosis 114 / 105; Blazar Cato 40 95/86, the rest 85/82; Great Joy 35/50 thread 82, no front"); }
{ // the screw-in panel in Check the import (Ofir 21.12, option B): a button for each size or ring the house has, pressed; the rest said only
  const L = "1* Cooke SP3 Full-Frame 6-Lens Prime Set\n1* Sony FE 14mm f/1.8 GM\n";
  const a = A.impParse(L + "מתברגים + מתאמים לכל העדשות:\nPOLA", "utopia").find(r => r.scr), b = A.impParse(L + "פילטרים מתברגים:\n2* POLA", "utopia").find(r => r.scr);
  const ha = A.impRowHtml(a), hb = A.impRowHtml(b);
  ok(a.scr.gs.length === 1 && a.scr.on.join() === "0" && (ha.match(/class="imp-gr"/g) || []).length === 1 && /<b>58–77 ring:<\/b> Cooke SP3 25, 32, 50, 75 \(Utopia has no 58–77mm step-up ring\)/.test(ha) && /No screw-in size: Sony FE 14/.test(ha),
    "import: screw-in with adapters at Utopia: the 77mm pola as a pressed button; the missing 58–77 ring and the FE 14 said, with no button");
  ok(b.scr.gs.map(x => x.g).join() === "58mm,77mm" && b.scr.on.length === 2 && /aria-pressed="true">None</.test(hb) && /<b>77mm:<\/b> Cooke SP3 18, 100/.test(hb) && /<b>58mm:<\/b> Cooke SP3 25, 32, 50, 75/.test(hb), "import: screw-in without adapters: a pressed button per size, a lens key under them (each size in bold), None");
  let it = A.impItems([b]); ok(it.length === 2 && it.every(x => x.qty === 2) && it.some(x => /58mm/.test(A.ITEM.get(x.id).it.name)), "import: each pressed size goes in as a line of the row's count");
  b.scr.on = [1]; it = A.impItems([b]); ok(it.length === 1 && /77mm/.test(A.ITEM.get(it[0].id).it.name), "import: a size let go stays out of the list");
  b.scr.on = []; ok(A.impItems([b]).length === 0, "import: no size pressed, nothing goes in"); }
{ // close focus from the makers' spec tables, merged cells read by their width (Data Research 21.12)
  const M = (n, f, sub, extra) => { const it = { name: n, lens: Object.assign({ focals: f, stop: "T2", coverage: "FF" }, extra || {}) }, sp = A.lensSpec(it, sub); return A.lensMod(it, sp) || {}; };
  const per = (n, f, extra) => (M(n, f, "sets", Object.assign({ set: true, count: f.split(",").length }, extra)).per) || {};
  const ar = per("DZOFilm Arles FF/VV Prime Cine 5-Lens Set (ARRI PL)", "18, 25, 35, 50, 100mm"), sony = per("Sony CineAlta 4K Lens Set", "20, 25, 35, 50, 85, 135mm");
  const cato = per("Blazar Cato Full-Frame 2x Anamorphic 4-Lens Set PL-Mount", "40, 55, 85, 125mm"), nisi = per("NiSi Athena Prime T2.4/1.9 FF 8 Lens Set PL", "14, 18, 25, 35, 40, 50, 85, 135mm");
  ok(ar[18] === "11½\"" && ar[35] === "1'2\"" && ar[50] === "1'7\"" && ar[100] === "2'11\"" && M("DZOFilm Arles Zoom 65-180mm T2.6 FF PL-Mount", "65-180mm", "zooms").one === "2'11\""
    && M("DZOFilm Pictor 20-55mm T2.8 Zoom Lens", "20-55mm", "zooms").one === "2'" && M("DZOFilm Pictor 50-125mm T2.8 Zoom Lens", "50-125mm", "zooms").one === "2'8\""
    && sony[25] === "10\"" && sony[135] === "2'9\"" && cato[40] === "1'10\"" && cato[85] === "2'6\"" && nisi[18] === "10\"" && nisi[40] === "1'4\"" && nisi[25] === "1'"
    && M("Thypoch Simera-C 16mm T1.9 FF E-Mount", "16mm", "primes").one === "6\"" && M("Sirui 50mm T2.9 1.6x Full-Frame Anamorphic Lens E-Mount", "50mm", "primes").one === "2'6\""
    && M("Laowa Nanomorph 50-100mm T2.9 1.5x S35 Anamorphic Zoom ARRI PL", "50-100mm", "zooms").one === "2'7\"" && M("Laowa Nanomorph 28-55mm T2.9 1.5x S35 Anamorphic Zoom ARRI PL", "28-55mm", "zooms").one === "1'5\""
    && !M("Veydra Mini Prime 35mm T2.2 E Mount", "35mm", "primes").one,
    "close focus from the makers' tables: Arles (18 11½\", 35 1'2\", zooms), Pictor 20-55 2', Sony CineAlta 4K, Blazar Cato, NiSi 18/40, Simera-C 16, Sirui, Nanomorph 50-100; Veydra stays empty"); }
{ // close focus for ZEISS SLR primes, Canon TS-E, Samyang cine, Cooke Mini S4i and the names Glikson and AG use (Data Research 21.12)
  const one = (n, f, stop) => { const it = { name: n, lens: { focals: f, stop, coverage: "FF" } }; return (A.lensMod(it, A.lensSpec(it, "primes")) || {}).one; };
  const mini = { name: "Cooke Mini S4i Set T2.8 (Super 35 - PL Mount)", lens: { set: true, focals: "18, 25, 32, 50, 75, 100mm", count: 6, stop: "T2.8" } }, ms = A.lensSpec(mini, "sets");
  ok(one("Zeiss Milvus 15mm f/2.8 ZE Lens For Canon EF", "15mm", "f/2.8") === "10\"" && one("Zeiss Milvus 135mm f/2 ZE Lens For Canon EF", "135mm", "f/2") === "2'7\""
    && one("Zeiss 25mm f/2.0 EF", "25mm", "f/2") === "10\"" && one("Zeiss 50mm Macro f/2.0 EF", "50mm", "f/2") === "9\"" && one("Zeiss Distagon T* 135mm f/2", "135mm", "f/2") === "2'7\"" && !one("Zeiss 85mm f/1.4 EF", "85mm", "f/1.4")
    && one("Canon TS-E 90mm f/2.8L Macro Tilt-Shift Lens", "90mm", "f/2.8") === "1'3\"" && one("Canon EF 90mm f/2.8 Tilt-Shift Lens", "90mm", "f/2.8") === "1'8\"" && one("Canon EF 24mm f/1.4L II Usm Lens", "24mm", "f/1.4") === "10\""
    && one("Samyang 85mm f/1.5 EF", "85mm", "f/1.5") === "3'7\"" && one("Samyang 14mm T3.1 Vdslrii Cine Lens For Canon EF Mount", "14mm", "T3.1") === "11\""
    && A.lensMod(mini, ms).per[18] === "10\"" && A.lensMod(mini, ms).per[100] === "3'" && A.frontOf(mini, ms).fr.per[18] === "110" && A.lensThread(mini, ms).per[50] === "82",
    "ZEISS SLR primes (Milvus or Classic only where both agree; the 85/1.4 stays empty), Canon TS-E 90 L Macro 1'3\" vs the old 1'8\", EF 24 f/1.4 10\", Samyang cine, Cooke Mini S4i (front 110 / 87, thread 82)"); }
{ // Leica R close focus from the P+S rehousing sheet, also for the same optics converted to EF (Data Research 21.12)
  const one = (n, f, stop) => { const it = { name: n, lens: { focals: f, stop, coverage: "FF" } }; return (A.lensMod(it, A.lensSpec(it, "primes")) || {}).one; };
  const ps = { name: "Leica R P+S Technik 80mm f/1.4", lens: { focals: "80mm", stop: "f/1.4", coverage: "FF" } };
  ok(one("Leica R P+S Technik 135mm f/2.8", "135mm", "f/2.8") === "4'11\"" && one("Leica R Summicron EF 1:2 90mm Lens", "90mm", "f/2") === "2'4\"" && one("Leica R P+S Technik 35mm f/1.4", "35mm", "f/1.4") === "1'8\""
    && !one("Leica R P+S Technik 19mm f/2.8", "19mm", "f/2.8") && !one("Leica R Elmarit EF 1:2.8 35mm", "35mm", "f/2.8") && A.frontOf(ps, A.lensSpec(ps, "primes")).text === "Ø110",
    "Leica R: P+S sheet figures (135 4'11\", Summicron 90 2'4\", Summilux 35 1'8\"), front 110 on the P+S rehousing; the 19 (sheet disagrees with itself) and the Elmarit 35 (not on the sheet) stay empty"); }
{ // Utopia spells it "Blazer Lens Remus": its Remus set and Remus II 50 get the Blazar figures (Data Research 22.12)
  const r2 = { name: "Blazer Lens Remus II 50mm T2.4 Full Frame 1.5X Anamorphic Lens (ARRI PL, Silver Flare)", lens: { focals: "50mm", stop: "T2.4", coverage: "FF" } }, sp = A.lensSpec(r2, "primes");
  ok(A.lensMod(r2, sp).one === "2'5\"" && A.frontOf(r2, sp).text === "Ø80" && A.lensThread(r2, sp).one === "77", "Remus II 50 (Utopia's \"Blazer\"): close focus 2'5\", front 80, thread 77"); }
{ // Super Speed MK II: only the 35, where the two houses that name the MK II agree; never the MK III figures (Data Research 22.12)
  const mk2 = { name: "Zeiss Super Speed Mark II T1.3 (Super 35 - PL Mount)", lens: { set: true, focals: "18, 25, 35, 50, 85mm", count: 5, stop: "T1.3" } }, m = A.lensMod(mk2, A.lensSpec(mk2, "sets"));
  ok(m && m.per[35] === "1'2\"" && !m.per[50] && !m.per[85], "Super Speed MK II: 35 1'2\" only (Panavision and Camaleon disagree on the rest)"); }
{ // a guest (anonymous) account may not save (rules 20.12): nothing is sent, so no refused write is sent again and again (ACC Boss 22.12)
  const sent = [], keep = global.window.AC_AUTH; A.setCOL({ doc: id => ({ set: async () => { sent.push(id); } }) });
  global.window.AC_AUTH = { user: () => null };
  A.flush(A.SETTINGS_ID).then(() => { const guest = sent.length;
    global.window.AC_AUTH = { user: () => ({ name: "O", email: "o@x", verified: true }) };
    return A.flush(A.SETTINGS_ID).then(() => { ok(guest === 0 && sent.length === 1, "a guest's settings stay on the phone (no write the rules refuse); a signed-in account's are sent"); global.window.AC_AUTH = keep; A.setCOL(null); global.fsFatalTest(); }); }); }
{ // AG and Glikson names reach the same series as the other houses (Data Research 22.12)
  const z = (n, f) => { const it = { name: n, lens: { focals: f, stop: "f/2.8", coverage: "FF" } }; return (A.lensMod(it, A.lensSpec(it, /-/.test(f) ? "zooms" : "primes")) || {}).one; };
  ok(z("Canon 24-70mm f/2.8L", "24-70mm") === "1'3\"" && z("Canon 70-200mm f/2.8L Is II", "70-200mm") === "3'11\"" && z("Canon 10-22mm f/3.5-4.5 EF-S", "10-22mm") === "9\""
    && z("Sony 70-200mm f/2.8 GM", "70-200mm") === "3'2\"" && z("Sony FE 70-200mm f/2.8 GM OSS II Lens", "70-200mm") === "1'4\"–2'8\"" && z("Sony FE 16-35mm f/2.8 GM II Lens (Sony E)", "16-35mm") === "9\""
    && z("Sony 16-35mm f/2.8 GM", "16-35mm") === "11\"" && z("Tokina 11-16mm f/2.8 EF Mount", "11-16mm") === "1'" && z("Zeiss 21-100mm T2.9-3.9 (EF Mount Super 35)", "21-100mm") === "2'8\"",
    "AG / Glikson names: Canon zooms without EF, Sony 70-200 GM I vs II, 16-35 GM I vs II, Tokina 11-16, LWZ.3 as Zeiss 21-100"); }
{ // the last modern photo zooms: EF 70-200 with no IS, the first RF 70-200 (no Z), RF 200-800, Tokina 50-135 / 16-50 (Data Research 22.12)
  const z = (n, f, stop) => { const it = { name: n, lens: { focals: f, stop: stop || "f/2.8", coverage: "FF" } }; return (A.lensMod(it, A.lensSpec(it, "zooms")) || {}).one; };
  ok(z("Canon EF 70-200mm f/2.8L Usm Lens", "70-200mm") === "4'11\"" && z("Canon EF 70-200mm f/2.8L Is II Usm Lens", "70-200mm") === "3'11\"" && z("Canon RF 70-200mm f/2.8 L Is Usm Lens", "70-200mm") === "2'4\""
    && !z("Canon RF 70-200mm f/2.8 L Zoom Lens", "70-200mm") && z("Canon RF 200-800mm f/6.3-9 Is Usm Lens (Canon RF)", "200-800mm", "f/6.3") === "2'7\"–10'10\""
    && z("Tokina 50-135mm f/2.8 (Nikon Mount)", "50-135mm") === "3'3\"" && z("Tokina 16-50mm f/2.8 (Nikon Mount)", "16-50mm") === "1'",
    "EF 70-200 no IS 4'11\" (IS II stays 3'11\"), RF 70-200 first 2'4\" (a name with no version stays empty), RF 200-800, Tokina 50-135 / 16-50"); }
{ // Learning Curve, colleagues' lists overnight (22.12): plurals, the trade's names, kinds that are never another
  const nm = (h, t) => { const m = A.impMatch(h, t); return m.id ? A.ITEM.get(m.id).it.name : ""; }, T = t => A.impToks(t);
  ok(T("9x BNC cables").includes("cable") && T("Metalini").includes("matthellini") && T("Pedanini").includes("pedanin") && T("Chrosiel One Sided").includes("chrosziel") && T("EZ Rig Mini-Max").join(" ") === "easyrig minimax"
    && T("HDMI (Regular to Regular)").includes("cable") && T("Quad Splitter 4:1").includes("multiviewer") && ["axs", "512", "s48"].every(w => T("AXS-A512S48/S24").includes(w)),
    "import: cables / plates / boxes are one, Metalini is the Matthellini, Pedanini the Pedanin, Chrosiel Chrosziel, EZ Rig Mini-Max the Easyrig Minimax, HDMI regular to regular a cable, a quad splitter a multiviewer, AXS-A512S48/S24 both cards");
  ok(!/BP-U60/.test(nm("utopia", "Sony 60’’ TV (w. Stand)")) && !/Black Arm/.test(nm("utopia", "3* בד שחור גדול")) && !/Pocket/.test(nm("utopia", "Blackmagic Design Pyxis 6K")) && !/RS4 Mini/.test(nm("utopia", "Ronin RS4 Pro Combo Kit")),
    "import: a TV is no battery, בד שחור a cloth and no arm, a Pyxis no Pocket, an RS4 Pro no RS4 Mini");
  ok(A.impMatch("utopia", "Multi Card Reader").opts.every(o => /\/|multi/i.test(A.ITEM.get(o.id).it.name)), "import: a multi card reader offers the house's readers of several card kinds"); }
{ // Learning Curve, colleagues' lists overnight round 2 (22.12): Bolt 4K is no Bolt 6, a Mirage set is the matte box, Milvus is its own line, V-Lock batteries named without a model
  const nm = (h, t) => { const m = A.impMatch(h, t); return m.id ? A.ITEM.get(m.id).it.name : ""; }, T = t => A.impToks(t);
  ok(T("Bolt 750 4K").includes("bolt4k") && T("Teradek Bolt 6 1:2").includes("bolt6") && T("Tilta Mirage Set").includes("mattebox") && !/CP\.3|Compact Prime/.test(nm("utopia", "Zeiss EF Milvus Set – 25mm ,50mm, 85mm")),
    "import: Bolt 4K and Bolt 6 are two generations, a Mirage set is its matte box, a Milvus set is never a CP.3 set");
  const vm = A.impMatch("different", "8x Medium Size V-Lock Batteries");
  ok(vm.kind === "maybe" && vm.opts.length > 1 && vm.opts.every(o => /v[\s-]?(lock|mount)/i.test(A.ITEM.get(o.id).it.name) && !/plate|charger/i.test(A.ITEM.get(o.id).it.name)), "import: V-Lock batteries named without a model offer the house's V-Mount batteries, to choose"); }
{ // Learning Curve, colleagues' lists overnight round 3 (22.12, from an independent review): Stabil arm, Magliner HD XL, G.Diffusion, MD-Quad, LS-11 lens support, a 4-channel V-Mount charger, Hebrew words
  const T = t => A.impToks(t);
  ok(T("stablearm").join(" ") === "stabil arm" && T("Magliner HD long").includes("xl") && T("Tiffen G.Diffusion 4X5.6 -1/4").includes("golddiffusion") && T("Decimator Design MD-Quad").includes("multiviewer")
    && T("adapter lens LS-11").includes("support") && T("SWIT D-3004S").includes("charger") && T("SWIT D-3004S").includes("vmount") && !T("Utopia Electric 360° Rotating Display Stand").includes("stand"),
    "import: stablearm is the Stabil arm, a long Magliner HD the XL, G.Diffusion the gold diffusion, the MD-Quad a multiviewer, an LS-11 'adapter' the lens support, the SWIT D-3004S a V-Mount charger, a rotating display stand no monitor stand"); }
{ // a saved list made at another house (Ofir 22.12, ACC Boss's ruling): matched to this house's catalog in Check the import, not dropped
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, fid = q => { const m = A.impMatch("fitussi", q); return m.kind === "none" ? "" : m.id; };
  const mini = fid("ARRI Alexa Mini"), ez = fid("Easyrig");
  const L = { id: "LF", name: "My Alexa list", houseId: "fitussi", items: [{ id: mini, qty: 2, note: "A cam", kids: [{ name: "Top handle", qty: 1 }] }, { id: ez, qty: 1 }, { name: "שום פלפל ושמן זית", section: "Other", qty: 3 }] };
  const rows = A.impParse(L, "utopia");
  ok(mini && rows.length === 3 && /^utopia:/.test(rows[0].id) && /alexa mini/i.test(nm(rows[0].id)) && rows[0].qty === 2 && rows[0].note === "A cam" && rows[0].kids.some(c => c.name === "Top handle"),
    "import: a Fitussi list at Utopia: its Alexa Mini is Utopia's, with its count, note and sub-line");
  ok(rows[2].kind === "none" && rows[2].qty === 3 && rows.every((r, i) => r.i === i), "import: a typed line of another house's list stays typed in, with its count");
  const h = A.impStartHtml([L, { id: "LU", name: "Utopia kit", houseId: "utopia", items: [] }], "", "utopia");
  ok(/>My Alexa list · Fitussi → check against Utopia</.test(h) && />Utopia kit · Utopia</.test(h), "import: Start from says another house's list is checked against this house; a list of this house as before");
  const p = A.newProduction({ name: "T", houseId: "utopia" });
  A.setImp({ hid: "utopia", text: "", rows, ready: false, src: L.name, list: L.id }); A.impApply(p);
  ok(!Object.keys(p.items).length, "import: another house's list adds nothing before Use and Create production");
  A.setImp({ hid: "utopia", text: "", rows: A.impParse(L, "utopia"), ready: true, src: L.name, list: L.id }); const r = A.impApply(p);
  ok(r && Object.keys(p.items).some(id => /alexa mini/i.test(nm(id)) && A.lineQty(p.items[id]) === 2), "import: checked and used, another house's list goes in at Create production"); }
{ const n = id => (A.ITEM.get(id) || { it: {} }).it.name || "";
  ok(n("utopia:swit-d-3004s") === "SWIT D-3004S 4-Channel V-Mount Charger" && n("utopia:swit-sc-302s") === "SWIT SC-302S 2-Channel V-Mount Charger"
    && n("utopia:swit-s-8d58") === "SWIT S-8D58 Battery for Panasonic VW-VBG" && /^CHIAYO CHALLENGER 1000 Portable PA Speaker$/i.test(n("utopia:chiayo-challenger-1000")),
    "catalog: a name that is only a model number says what it is (ITEM_KIND), the id unchanged"); }
{ // Learning Curve's overnight pass over AC_Lists (22.12): line reading and parts at Utopia
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P1 = t => A.impParse(t, "utopia");
  let r = P1("1* אקסטנדר X2")[0]; ok(r.qty === 1 && /X2 EF Extender/.test(nm(r.id)) && r.kind === "maybe", "import: an extender's X2 is its factor, not a count; with no mount named it is to check");
  r = P1("15x Israeli Arm (5x Quick Release)")[0]; ok(r.qty === 15 && /Ut Arm/.test(nm(r.id)) && r.kids.some(k => /^5x Quick Release$/.test(k.name)), "import: a bracket with its own count is a part with that count, not words of the item");
  r = P1("3x Bolt 750 4K Wireless Video Set 1:2 + 6x ספק")[0]; ok(/Bolt 4K 750/.test(nm(r.id)) && !r.note && r.kids.some(k => k.name === "6x ספק"), "import: \"+ 6x ספק\" after a wireless set is a part with its count, not the set's note");
  ok(!P1("Act Academy\nציוד מצלמה –23-24.12.26\nSony FX30").some(x => /Act Academy/.test(x.name)) && P1("Sony FX30\nציוד מצלמה").length === 1, "import: the list's title, its first line over a heading, is no gear; a found first line stays");
  const L = P1("12* FXLION Nano TWO Ultracompact V-Mount Battery (98Wh)\n3* מטען רביעיה (טובים ומהירים)"); ok(/D-3004S/.test(nm(L[1].id)), "import: a charger in a list of V-Mount batteries is a V-Mount charger, not the B-Mount one");
  const R = P1("10x Swit V-Lock Batteries 260w + Quad Charger"); A.setImp({ hid: "utopia", text: "", rows: R, ready: false }); const k = A.impSplit(0, 0);
  ok(/240Wh/.test(nm(R[0].id)) && k && /D-3004S/.test(nm(k.id)), "import: Swit V-Lock 260w offers Swit's 240Wh first; its Quad Charger, made a line, is a V-Mount charger"); A.setImp(null);
  ok(/150Wh/.test(nm(P1("Medium Size V-Lock Batteries")[0].id)), "import: medium V-Lock batteries offer the ones near 150Wh first");
  r = P1("1* איזיריג וריו 5 +stablearm (+שאקל צפרדע)"); ok(r.length === 1 && /Vario 5 \+ Stabil Arm/.test(nm(r[0].id)) && r[0].kids.some(x => x.name === "שאקל צפרדע"), "import: parts the house has as one item stay one; the rest is under it");
  r = P1("זכטלר 20 (+ בייבי + הייהט)"); ok(/Sachtler/.test(nm(r[0].id)) && r.some(x => x.part > 0 && /Baby Legs/.test(nm(x.id)) && x.kind === "maybe") && r.some(x => x.part > 0 && /High Hat/.test(nm(x.id)) && x.kind === "maybe"), "import: \"(+ בייבי + הייהט)\" are not lost: the head's baby legs and high hat, lines to check (ACC Boss 29.12)");
  r = P1("CMOTION Cvolution + ARRI Cforce Mini Motor"); ok(r.length === 2 && /cforce Mini Motor/.test(nm(r[1].id)) && r[1].kind === "sure", "import: an English part found for sure alone is its own line");
  r = P1("מיני גריפ-סטנד – פוקוס+במאי/צלם")[0]; ok(r.name === "מיני גריפ-סטנד" && r.note === "פוקוס+במאי/צלם", "import: who a Hebrew line is for, after a spaced dash, is its note, \"+\" and all");
  ok(P1("2* חצובה – בייבי")[0].name === "חצובה – בייבי", "import: a Hebrew kind after a dash stays the item's name");
  r = P1("1* DZOFilm Thypoch Simera-C 35 מ\"מ (למקרה והקוק 32 מ\"מ לא זמינה)")[0]; ok(/35mm/.test(r.name) && r.kind !== "sure" && !/^מ"מ/.test(r.note), "import: 35 מ\"מ is 35mm, and one focal is never the house's set for sure");
  r = P1("Zeiss EF Milvus Set – 25mm ,50mm, 85mm"); ok(r.length === 3 && /85mm f\/1\.4/.test(nm(r[2].id)) && r[0].kind === "none", "import: a set the house doesn't have, with its focals, is a line per lens");
  ok(A.impParse("Zeiss EF Milvus Set – 25mm ,50mm, 85mm", "fitussi").length === 1, "import: ...unless the house has only its own set of it");
  r = P1("1* Sony FE 24-70mm f/2.8 GM")[0]; ok(r.kind === "maybe" && !/ II/.test(nm(r.id)) && r.opts.some(id => / II/.test(nm(id))), "import: a lens named with no version is the house's first version, to check, with the II beside it");
  ok(/MacBook Pro TB3/.test(nm(P1("2x PC (3x USB3 Ports)")[0].id)) && /V-Mount Battery Plate/.test(nm(P1("3* פלטת וילוק+ננו-קלמפ")[0].id)), "import: what a PC must have stays its words; a Hebrew \"+\" still joins two parts"); }
{ // Learning Curve (22.12): ארוכה is long, so "מגליינר HD ארוכה" is the Magliner HD XL (with Import's model-word reading)
  const m = A.impParse("מגליינר HD ארוכה", "utopia")[0] || {};
  ok(A.impToks("Magliner HD long").includes("xl") && (!m.id || /XL/i.test(A.ITEM.get(m.id).it.name) || !A.ITEM.has("utopia:magliner-hd-xl")), "import: מגליינר HD ארוכה is the Magliner HD XL"); }
{ // Learning Curve's resent cases (22.12): a Hebrew note inside a part, "(+ …)" mid-line, focals against a set of other focals
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P1 = t => A.impParse(t, "utopia");
  let r = P1("2* SmallHD 702 + Bolt RX 750 + מיני גריפ-סטנד – פוקוס+במאי/צלם")[0]; ok(r.kids.some(k => k.name === "מיני גריפ-סטנד – פוקוס+במאי/צלם"), "import: a \"+\" inside a Hebrew note after a dash doesn't split it");
  r = P1("1* מגליינר HDארוכה (+ בול 100 לראש חצובה)+ רמפה")[0]; ok(/Magliner HD XL/.test(nm(r.id)) && !r.note && r.kids.map(k => k.name).join() === "בול 100 לראש חצובה,רמפה", "import: \"(+ …)\" mid-line and \"+ רמפה\" are parts; the word after the model makes it the XL");
  r = P1("Zeiss Supreme Prime Radiance T1.5 Lens (21mm, 29mm, 40mm, 65mm)"); ok(r.length === 4 && r.every(x => x.kind === "sure" && /Radiance \d+mm/.test(nm(x.id))), "import: four focals against the house's 5-lens set are its four singles, each found (ACC Boss 22.12)");
  ok(P1("1* Cooke SP3 Full-Frame 6-Lens Prime Set (18mm, 25mm, 32mm, 50mm, 75mm, 100mm)").length === 1, "import: a set the house has, with its focals, stays the set"); }
{ // the list's other lines decide (Learning Curve 22.12, ACC Boss's ruling): a high hat by the head's bowl, a PL adapter by the camera's mount
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P1 = t => A.impParse(t, "utopia");
  let P = P1("BlackMagic PYXIS 12K Cinema Box Camera L-Mount\nPL Adapter\nHighHat\nSachtler 20");
  ok(/Sigma PL-Mount To L-Mount/.test(nm(P[1].id)) && P[1].kind === "maybe" && /100mm Bowl/.test(nm(P[2].id)), "import: on a Pyxis L-Mount list a PL Adapter is PL to L; beside a Sachtler 20 a high hat has the 100mm bowl (to check)");
  P = P1("ARRI Alexa Mini\nHighHat\nO'Connor 2575D"); ok(/150mm Bowl/.test(nm(P[1].id)), "import: beside an O'Connor 2575 the high hat has the 150mm bowl");
  ok(/Magliner HD XL/.test(nm(P1("1* מגליינר HDארוכה (+ בול 100 לראש חצובה)+ רמפה")[0].id)), "import: ארוכה glued to the model, before the parts, makes it the Magliner HD XL"); }
{ // דקות (ACC Boss ruling 22.12): after a battery word it's slim; after a number it's minutes and changes nothing
  const P = t => A.impParse(t, "utopia")[0] || {}, nm = r => r.id ? A.ITEM.get(r.id).it.name : "", pd = P("6* סוללות PD דקות + מטען זוגי");
  ok(!/plate/i.test(nm(pd)) && (!pd.id || /nano|slim|ultra/i.test(nm(pd))) && pd.qty === 6, "import: סוללות PD דקות are slim batteries, never the PD battery plate");
  const a = P("Sony FX3"), b = P("Sony FX3 דקות"), c = P("סוללות 60 דקות"), d = P("סוללות 60 minutes"), e = P("סוללות דקות");
  ok(a.id && a.id === b.id && a.kind === b.kind && c.id === d.id && c.kind === d.kind && e.id && e.id !== c.id, "import: '60 דקות' is minutes, never slim; דקות anywhere else changes nothing"); }
{ const it = id => (A.ITEM.get(id) || { it: {} }).it;
  ok(it("utopia:utopia-bnc-drum").sku === "CBL-BNW" && it("utopia:matthews-monitor-wheels-stand").sku === "STD-MON"
    && ["6x6", "8x8", "12x12", "20x20"].every(s => it("utopia:matthews-solid-black-" + s).section === "grip") && it("utopia:modern-studio-solid-black-8x48").sku === "FLG-848",
    "catalog: Utopia's BNC drum, Matthews monitor wheels stand and black solids (duvetyne) are in, each with its link and SKU"); }
{ // Learning Curve, the gap breakdown (ACC Boss 22.12): Hi-5, Nano One/Two/Three, one or double side, a BNC (jumper) is a cable, a quick-release plate is no head, macro is its own kind, a two-way converter
  const P = t => A.impParse(t, "utopia")[0] || {}, nm = r => r.id ? A.ITEM.get(r.id).it.name : "", T = t => A.impToks(t);
  ok(T("Arri HI5").includes("hi5") && T("ARRI Hi-5 Hand Unit").includes("hi5") && T("FXLion Nano Three Ultracompact").join(" ").includes("nano 3") && T("One Sided Follow Focus").includes("oneside") && T("Follow Focus Double Side").includes("doubleside"),
    "import: Hi-5 is HI5, Nano Three is Nano 3, one-sided and double-sided are one side and double side");
  ok(/BNC Cable/.test(nm(P("8* BNC קצרים וארוכים"))) && /BNC Cable/.test(nm(P("8* ג'אמפר BNC עבה 30-40 ס\"מ"))) && /One Side/.test(nm(P("Chrosiel One Sided Follow Focus"))), "import: a BNC with a lengths note, and a BNC jumper, are the BNC cable; a one-sided follow focus is never the double");
  ok(!/Fluid Head/.test(nm(P("2* קוויק-רליס רונפורד."))) && !P("Quick Release").id && /Ut Arm/.test(nm(P("15x Israeli Arm (5x Quick Release)"))), "import: a quick-release plate is no head and no shoulder pad");
  ok(!/Macro/.test(nm(P("Zeiss Milvus 50mm"))) && !/HDMI To SDI/.test(nm(P("HDMI/SDI ממיר דו כיווני"))), "import: a Milvus 50 is not the 50 Macro; a two-way converter is not the one-way HDMI To SDI"); }
ok(!/Cable/.test((A.ITEM.get((A.impParse("2* תוף BNC", "utopia")[0] || {}).id) || { it: { name: "" } }).it.name), "import: a BNC drum (תוף BNC) is never the BNC cable");
{ // ACC Boss 22.12, after Catalog's 43e178c: בד שחור / duvetyne offers the house's black solids to choose; a BNC drum and a monitor stand are Utopia's
  const m = A.impMatch("utopia", "3* בד שחור גדול"), d = A.impMatch("utopia", "Duvetyne 8x8"), n = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  ok(m.kind === "maybe" && m.opts.length > 1 && m.opts.every(o => /solid black/i.test(n(o.id))) && d.kind === "maybe" && /Solid Black 8X8/.test(n(d.opts[0].id)),
    "import: בד שחור and duvetyne offer the house's black solids, to choose the size (8x8 first when named)"); }
{ // ACC Boss's ruling on the colleagues' lists (22.12): the house's only item of the kind named is found; an extender follows the list's lens mount
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P1 = t => A.impParse(t, "utopia");
  for (const [t, re] of [["UPS", /UPS/], ["Hollyland Cosmo 600 1:1", /COSMO-600/], ["תומך עדשה LS-11", /LS-11/]]) { const r = P1(t)[0]; ok(r.kind === "sure" && re.test(nm(r.id)), `import: "${t}", the house's only item of its kind, is found for sure`); }
  let P = P1("2* DZO ARLES ZOOM 25-75mm\n1* אקסטנדר כפול 2"); ok(/IBE PLx2/.test(nm(P[1].id)) && !/Canon/.test(nm(P[1].id)), "import: with PL lenses on the list, an extender is the PL one, never the Canon EF");
  ok(/Canon X2 EF/.test(nm(P1("Canon EF 70-200mm f/2.8L IS III USM\nאקסטנדר X2")[1].id)), "import: with EF lenses, the EF extender"); }
ok(!A.impParse("4x 1K Stand", "utopia")[0].id && /Monitor Wheels Stand/.test((A.ITEM.get(A.impParse("2x Monitor stand", "utopia")[0].id) || { it: { name: "" } }).it.name), "import: a 1K / 650W stand is a light stand, never the monitor stand (Learning Curve 22.12)");

{ // Import a list reads Utopia's rental form (ACC Boss 22.12): its gear lines only, quantity from its column, the house's code first.
  // A made-up form in the form's layout: every name, number, phone and price here is fake
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const W = (s, x, y, w, r, f, h) => ({ s, x, y, w, r: r !== undefined ? r : /[֐-׿]/.test(s), f: f || "F3", h: h || 7.15 }), B = (s, x, y, w) => W(s, x, y, w, true, "F2", 6.95);
  const form = [[W("טופס", 536, 730, 20), W("השכרה", 487, 730, 30), W("אוטופיה", 441, 730, 30),
    W("השכרה", 519, 705, 20), W(":", 514, 705, 5, false), W("700/123456", 256, 705, 76, false),
    W("לקוח", 540, 665, 17), W(":", 537, 665, 3, false), W("הפקות", 480, 665, 23), W("דמיוניות", 445, 665, 30),
    W("ת.ז", 540, 655, 12), W(":", 537, 655, 3, false), W("000000018", 470, 655, 40, false), W("טלפון", 400, 655, 20), W("050-0000000", 330, 655, 50, false),
    W("פרויקט", 532, 645, 25), W(":", 529, 645, 3, false), W("סרט", 485, 645, 15), W("בדיקה", 462, 645, 20),
    B("כמות", 548, 547, 14), B("דגם", 512, 547, 11), B("תכולה", 375, 547, 18), B("פיסית", 356, 547, 17), B("הערות", 193, 547, 18), B("מספר", 86, 547, 16), B("אוטופי", 66, 547, 18),
    B("מצלמה", 470, 537, 21),
    W("2", 560, 526, 4, false, "F1"), W("מצלמה", 503, 525, 20), W("ARRI Alexa", 440, 525, 50, false), W("CAM-AMN", 330, 525, 40, false), W("1,234.00", 75, 525, 30, false),
    W("*", 386, 515, 3, false), W("כבל", 375, 515, 10), W("BNC", 358, 515, 15, false), W("לא לשכוח", 190, 515, 30),
    B("מוניטור", 470, 500, 21),
    W("1", 560, 490, 4, false, "F1"), W("מוניטור", 503, 490, 20), W("Sony LMD-A170", 440, 490, 60, false), W("944", 75, 490, 12, false),
    W("6", 560, 470, 4, false, "F1"), W("V-LOCK 250", 450, 470, 50, false), W("272 ,281", 75, 470, 28, false),
    W("סה\"כ", 540, 300, 15), W("9,999.00", 75, 300, 30, false),
    W("הסכם", 520, 250, 20), W("חתימה", 495, 250, 20), W("1", 560, 240, 4, false, "F1"), W("ישראל", 503, 240, 20)]];
  const t = A.impFormText(form, "utopia"), lines = t.split("\n");
  ok(lines.length === 3 && lines[0] === "2\tמצלמה ARRI Alexa CAM-AMN" && lines[2] === "6\tV-LOCK 250", "import: Utopia's rental form becomes its gear lines, quantity from its column, the house's code with its row");
  ok(!/דמיוניות|000000018|050-0000000|700\/123456|בדיקה|1,234|9,999|ישראל|לא לשכוח|944|272/.test(t), "import: nothing of the form but its gear: no customer, ID, phone, rental no., project, price, total, signature, notes or the house's own numbers");
  const P = A.impParse(t, "utopia");
  ok(P[0].kind === "sure" && /^ARRI Alexa Mini$/.test(nm(P[0].id)) && P[0].qty === 2, "import: a form's row is matched by Utopia's code first (Alexa → the Alexa Mini, by CAM-AMN)");
  ok(/Sony LMD-A170/.test(nm(P[1].id)) && P[2].qty === 6, "import: then by name; each row keeps its quantity");
  const o = A.impFormText(form, "fitussi");
  ok(o.split("\n")[0] === "2\tמצלמה ARRI Alexa" && !/CAM-/.test(o), "import: a form read for another house: Utopia's codes left out, its names matched there");
  ok(A.impFormText([[W("Camera list", 40, 700, 60, false), W("2x Alexa Mini", 40, 680, 60, false)]], "utopia") === "", "import: a PDF that isn't Utopia's form is read as any list"); }

{ // Utopia's form, read on real forms (22.12): an ND set's row per filter becomes one line with its densities; a bag of a maker's accessories
  // is typed in; a camera's licence (4:3) is no model number; the PDF's right-to-left marks are put back. A made-up form, fake details
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  const W = (s, x, y, w, r, f, h) => ({ s, x, y, w, r: r !== undefined ? r : /[֐-׿]/.test(s), f: f || "F3", h: h || 7.15 }), B = (s, x, y, w) => W(s, x, y, w, true, "F2", 6.95);
  const row = (q, y, ...ws) => [W(String(q), 560, y, 4, false, "F1"), ...ws];
  const form = [[W("אוטופיה", 441, 730, 30),
    B("כמות", 548, 547, 14), B("דגם", 512, 547, 11), B("תכולה", 375, 547, 18), B("פיסית", 356, 547, 17), B("הערות", 193, 547, 18), B("מספר", 86, 547, 16), B("אוטופי", 66, 547, 18),
    ...row(1, 520, W("ARRI Alexa Mini 4:3", 420, 520, 80, false)),
    ...row(2, 510, W("ND IR 4X5.6 - 0.3", 440, 510, 60, false)), ...row(2, 500, W("ND IR 4X5.6 - 0.6", 440, 500, 60, false)), ...row(1, 490, W("ND IR 4X5.6 - 0.9", 440, 490, 60, false)),
    ...row(3, 480, W("אביזרי", 503, 480, 20), W("ריג", 485, 480, 12), W("Tilta", 450, 480, 25, false)),
    ...row(16, 470, W("כרטיס", 503, 470, 20), W("CFast 256GB", 400, 470, 50, false), W(")ARRI(", 455, 470, 25, false))]];
  const t = A.impFormText(form, "utopia"), L = t.split("\n");
  ok(L.length === 4 && L[1] === "2\tND IR 4X5.6 0.3, 0.6, 0.9", "import: a form's ND rows, one per filter, become one line with the densities (the most of any as its count)");
  ok(/\(ARRI\)/.test(L[3]) && !/\)ARRI\(/.test(L[3]), "import: a form's brackets turned by the right-to-left order are put back");
  const P = A.impParse(t, "utopia");
  ok(P[0].kind === "sure" && /^ARRI Alexa Mini$/.test(nm(P[0].id)), "import: a camera with its licence (4:3) is still the camera");
  ok(/ND.* 4X5.6 Set/.test(nm(P[1].id)) && P[1].qty === 2, "import: the ND line with its densities is one ND set, its count kept");
  ok(P[2].kind === "none" && P[2].qty === 3, "import: \"אביזרי ריג Tilta\" (a maker's accessories) is typed in, not one of its items");
  ok(A.impParse("Hollyland Cosmo 600 1:1", "utopia")[0].kind === "sure", "import: a wireless set's 1:1 is still read"); }
{ // Utopia's rental forms (Import list → Learning Curve, 22.12): the forms' Hebrew gear words, each read as the item it names
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P1 = t => A.impParse(t, "utopia")[0];
  for (const [t, re, k] of [["היי הט 100mm", /High Hat With 100mm Bowl/, "sure"], ["V-LOCK 250", /250Wh V-Mount/, "sure"], ["ND IR 4X5.6", /IRND 4X5.6 Set/, "sure"],
    ["מג׳יק ארם", /Magic Arm/, "sure"], ["פולופוקוס צד אחד", /Follow Focus One Side/, "sure"], ["קורא כרטיסים CFast 2.0", /Lexar CFast Card Reader/, "sure"],
    ["קוואד ספליטר", /MD-Quad/, "sure"], ["גלגלת BNC", /BNC Drum/, "sure"],
    ["רגלי 150mm", /Tripod Legs.*150mm|Tripod 150mm/, "maybe"], ["לפטופ מקבוק אייר", /MacBook Air/, "maybe"], ["V-LOCK 290", /V-Mount Battery/, "maybe"],
    ["Fxlion BP-300S 294W V-Look", /FXLion.*V-Mount Battery/, "maybe"], ["סוללה NP-F", /NP-F\d/, "maybe"], ["כותפת", /Shoulder/, "maybe"]]) {
    const r = P1(t); ok(r.kind === k && re.test(nm(r.id)), `import (Utopia's form): "${t}" is ${k}: ${nm(r.id) || "nothing"}`); }
  // what the item is for is not the item: rods, a bridge plate, a balance plate are not the pad, lens support or battery plate made for them
  for (const t of ["בארז 15mm", "ברידג' פלייט 15mm", "באלאנס פלייט", "תיק מצלמה OR-10"]) { const r = P1(t); ok(r.kind !== "sure" && !/Shoulder Pad For|LS-10|Battery Plate|Orca bag 132/.test(nm(r.id)), `import (Utopia's form): "${t}" is not ${nm(r.id)}`); }
  ok(!/Angenieux/.test(nm(P1("V-LOCK 290").id)), "import: V-Lock 290 is a 290Wh battery, not the 24-290 zoom");
  ok(A.impToks("תיק מצלמה OR-10").includes("orca") && !A.impToks("Orca OR-6 bag").includes("orcaorca"), "import: OR-10 on a bag line is an Orca bag");
  ok(A.impParse("ND IR 4x5.6", "ag")[0].id && !/Polarizer/.test(nm(A.impParse("ND IR 4x5.6", "ag")[0].id)), "import: at a house with no IRND, ND IR offers its NDs, not a polarizer"); }
// a dead Firestore fails every call (259,781 errors on Ofir's devices, 22.12): counted once, and the app stops using Firestore.
// Run after the guest test above (it needs Firestore alive)
global.fsFatalTest = () => {
  const body = global.document.body; global.document.body = null;   // no note on the page here
  const st = A.statsGet(), was = st.errs || 0; A.setCOL({ doc: () => ({ set: async () => {} }) });
  for (let i = 0; i < 500; i++) A.errNote(new Error(`FIRESTORE (13.5.1) INTERNAL ASSERTION FAILED: Unexpected state (ID: b815) CONTEXT: {"dE":"TypeError: r.Ml.get is not a function ${i}"}`), "promise");
  for (let i = 0; i < 100; i++) A.errNote(new Error("other error number " + i), "x");
  ok((st.errs || 0) - was === 2 && A.getCOL() === null && A.app.storage === "local", "the same error over and over is counted once; a Firestore internal assertion stops Firestore for this open (the lists stay in this browser)");
  for (let i = 0; i < 40; i++) A.errNote(new Error("distinct " + "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN"[i]), "x");
  ok((st.errs || 0) - was <= 20, "at most 20 different errors are counted in one open"); global.document.body = body; A.setCOL(null); };
{ // the Archive (Ofir 22.12): a star on each card, the starred first (then as before, the last changed first); Save as a list in a card's menu
  const keep = A.app.productions.slice(), mk = (n, star) => { const x = A.newProduction({ name: n, houseId: "utopia" }); x.arch = "on"; if (star) x.star = true; return x; };
  const a = mk("Archived A"), b = mk("Archived B", true), c = mk("Archived C"); a.updatedAt = 3; b.updatedAt = 1; c.updatedAt = 2;
  A.app.productions.splice(0, A.app.productions.length, a, b, c);
  const h = A.viewHome(true), at = n => h.indexOf(`>${n}</b>`);
  ok(at("Archived B") > 0 && at("Archived B") < at("Archived A") && at("Archived A") < at("Archived C"), "archive: the starred first, then the rest, the last changed first");
  ok((h.match(/class="pc-star" type="button" data-act="pm-star"/g) || []).length === 3 && /aria-pressed="true" aria-label="Unstar Archived B">★</.test(h) && /aria-pressed="false" aria-label="Star Archived A">☆</.test(h) && !/class="pc-star"/.test(A.viewHome()),
    "archive: a star on every archived card, pressed on the starred, none on the start page");
  const src = f => require("fs").readFileSync(__dirname + "/js/" + f, "utf8");
  ok(/b\("pm-savelist", "list", "Save as a list", one, ` data-id="\$\{esc\(id\)\}"`\)/.test(src("04-views.js")) && /case "pm-savelist": \{[^}]*app\.saveFor = x\.id; saveListDialog\(x\)/.test(src("10-events.js"))
    && /const p = \(app\.saveFor && findProd\(app\.saveFor\)\) \|\| cur\(\); app\.saveFor = null;/.test(src("10-events.js")) && /case "list-save": app\.saveFor = null;/.test(src("10-events.js")),
    "the selection's bar (was a card's menu): Save as a list saves that production's whole list (not the one open), Camera List's own button its own");
  ok(/case "pm-star": \{[^}]*if \(x\.star\) delete x\.star; else x\.star = true; touch\(x\)/.test(src("10-events.js")), "archive: the star is a field of the production, synced as any (no empty value left)");
  A.app.productions.splice(0, A.app.productions.length, ...keep); }
{ // a list said aloud (ACC Boss ruling 22.12; impSpoken is Import list's, the tables Learning Curve's): number words, counts, "next item", spoken units
  const lit = n => new Function("return " + js.split("const " + n + " = ")[1].split(/;\r?\n/)[0])(), T = { IMP_NUMW: lit("IMP_NUMW"), IMP_QTYW: lit("IMP_QTYW"), IMP_SAYNL: lit("IMP_SAYNL") }, N = T.IMP_NUMW;
  const want = { "אחד": 1, "אחת": 1, "שניים": 2, "שתיים": 2, "שני": 2, "שתי": 2, "שתים": 2, "שלוש": 3, "שלושה": 3, "שלושת": 3, "ארבע": 4, "ארבעה": 4, "ארבעת": 4, "חמש": 5, "חמישה": 5, "חמשת": 5,
    "שש": 6, "שישה": 6, "ששת": 6, "שבע": 7, "שבעה": 7, "שבעת": 7, "שמונה": 8, "שמונת": 8, "תשע": 9, "תשעה": 9, "תשעת": 9, "עשר": 10, "עשרה": 10, "עשרת": 10, "עשרים": 20, "שלושים": 30,
    "ארבעים": 40, "חמישים": 50, "שישים": 60, "שבעים": 70, "שמונים": 80, "תשעים": 90, "מאה": 100, "מאתיים": 200, one: 1, nine: 9, eleven: 11, twelve: 12, nineteen: 19, twenty: 20, ninety: 90, hundred: 100 };
  ok(Object.entries(want).every(([w, n]) => N[w] === n) && Object.values(N).every(n => Number.isInteger(n)) && !("שנים" in N) && !Object.keys(N).some(w => /^ו/.test(w)),
    "spoken list: every number word in every gender and construct form is its number (no ו forms, no שנים, which is years)");
  ok(T.IMP_QTYW.a === 1 && T.IMP_QTYW.an === 1 && T.IMP_QTYW.pair === 2 && T.IMP_QTYW.couple === 2 && T.IMP_QTYW["זוג"] === 2 && T.IMP_QTYW["זוגות"] === 2, "spoken list: a / an / pair / couple / זוג(ות) are counts at an item's start");
  const names = [...A.ITEM.values()].map(x => x.it.name).join("\n");
  ok(["פסיק", "שורה חדשה", "נקודה", "הבא", "new line", "next line", "comma", "period", "next item"].every(w => T.IMP_SAYNL.includes(w))
    && T.IMP_SAYNL.every(w => !new RegExp("(^|[^a-z֐-׿])" + w + "($|[^a-z֐-׿])", "i").test(names)), "spoken list: the next-item commands, none of them a word in an item's name");
  const id = t => A.impParse(t, "utopia")[0].id, l35 = id("Zeiss Loxia 35mm");
  ok(l35 && ["Zeiss Loxia 35 millimeters", "Zeiss Loxia 35 millimetre", "Zeiss Loxia 35 mil", "Zeiss Loxia 35 מילימטר", "Zeiss Loxia 35 מילימטרים", "Zeiss Loxia 35 מ\"מ", "Zeiss Loxia 35 מילי"].every(t => id(t) === l35),
    "spoken list: millimeters / mil / מילימטר(ים) / מ\"מ / מילי are mm");
  ok(A.impToks("Sony 16-35 millimeter").join(" ") === A.impToks("Sony 16-35mm").join(" ") && A.impToks("Zeiss Milvus 50").includes("milvus") && A.impToks("mil spec").includes("mil") && !A.impToks("35 mil").includes("mil"), "spoken list: a zoom said in millimeters is that zoom; mil is mm only after a number");
  const ff = t => A.impParse(t, "utopia")[0].id;
  ok(ff("פולופוקוס 2 צדדים") === ff("פולופוקוס שני צדדים") && ff("פולופוקוס צד 1") === ff("פולופוקוס צד אחד") && ff("פולופוקוס צד 1") !== ff("פולופוקוס 2 צדדים"),
    "spoken list: a follow focus said with its number in digits is still one side / double side"); }
{ // dictated gear words as Chrome's he-IL writes them (Import list → Learning Curve, 22.12): וי לוק / וי מאונט, סמול אייץ' די, סי פאסט, סי אף אקספרס, אס די
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P = t => A.impParse(t, "utopia"), r1 = t => P(t)[0];
  for (const t of ["3x בטריות וי לוק", "בטריות וי מאונט"]) ok(/V-Mount/.test(nm(r1(t).id)) && !/Gel/.test(nm(r1(t).id)), `import (dictated): "${t}" is a V-Mount battery: ${nm(r1(t).id) || "nothing"}`);
  ok(r1("3x בטריות וי לוק").qty === 3, "import (dictated): the count stays with the V-Lock batteries");
  ok(/SmallHD/.test(nm(r1("מוניטור סמול אייץ' די 7").id)), "import (dictated): סמול אייץ' די is SmallHD");
  ok(r1("קורא כרטיסים סי פאסט").kind === "sure" && /CFast Card Reader/.test(nm(r1("קורא כרטיסים סי פאסט").id)), "import (dictated): סי פאסט is CFast");
  ok(/CFexpress/.test(nm(r1("כרטיס סי אף אקספרס 512").id)), "import (dictated): סי אף אקספרס is CFexpress");
  ok(/\bSD\b/.test(nm(r1("קורא כרטיסי אס די").id)) && A.impToks("קייס פאס דיגיטלי").every(w => w !== "sd"), "import (dictated): אס די is SD, only as its own two words");
  const rows = P("ARRI Alexa Mini\nבטריות וי לוק"), b = rows[rows.length - 1];
  ok(!/Gel/.test(nm(b.id)) && /v-?mount|v-?lock/i.test(nm(b.id) + " " + (b.name || "") + " " + (b.text || "")), "import (dictated): V-Lock batteries under a camera keep their V-Lock"); }
{ // a list by voice (ACC Boss ruling 22.12): a dictated run becomes one item a line with its count first; the mic only where speech works
  const S = A.impSpoken, L = t => S(t).split("\n");
  ok(S("2 Alexa Mini and 3 Cooke S4 lenses 18, 25, 32 and 50 mm, 4 CFast cards") === "2x Alexa Mini\n3x Cooke S4 lenses 18, 25, 32 and 50 mm\n4x CFast cards", "voice: \"and\" or a comma before a count starts the next item; a list of focal lengths stays");
  ok(S("2 אלקסה מיני ו3 עדשות קוק, 4 כרטיסים") === "2x אלקסה מיני\n3x עדשות קוק\n4x כרטיסים", "voice: Hebrew ו before a count starts the next item");
  ok(S("ו3 בטריות") === "3x בטריות", "voice: a phrase that begins with ו and a count is that count");
  ok(S("Teradek Bolt 4K 750 3 receivers and 1 transmitter") === "Teradek Bolt 4K 750 3 receivers and 1 transmitter", "voice: a wireless set's receivers and transmitter stay one line (its TX and RX)");
  ok(S("Cooke S4 35 and 50 mm. 12 sandbags") === "Cooke S4 35 and 50 mm\n12x sandbags", "voice: \"35 and 50 mm\" stays; a full stop ends an item");
  ok(L("25 mm Cooke S4")[0] === "25 mm Cooke S4", "voice: a focal length first is not a count");
  ok(S("") === "" && S("   ") === "", "voice: nothing said, nothing written");
  ok(A.impParse(S("2 Alexa Mini and 6 V-Lock 150"), "different").map(r => r.qty).join() === "2,6", "voice: the counts reach the import (\"6x V-Lock 150\", not 1 of \"6 V-Lock 150\")");
  // the mic: absent with no speech recogniser, or in a plain Android WebView; present with one
  const W = global.window; A.setMicOn(true); ok(A.impMicHtml() === "", "voice: no recogniser, no mic button");
  class FakeSR { start() { FakeSR.n = (FakeSR.n || 0) + 1; FakeSR.last = this; } stop() { this.stopped = true; } }
  W.webkitSpeechRecognition = FakeSR;
  ok(/data-act="imp-mic"/.test(A.impMicHtml()) && /data-act="imp-lang"/.test(A.impMicHtml()), "voice: with a recogniser, the mic and its language switch are there");
  const nv = Object.getOwnPropertyDescriptor(global, "navigator"); Object.defineProperty(global, "navigator", { value: { userAgent: "Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit Chrome/120", language: "he-IL" }, configurable: true });
  ok(A.impMicHtml() === "", "voice: a plain Android WebView gets no mic (its recogniser doesn't work)");
  Object.defineProperty(global, "navigator", { value: { userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile", language: "he-IL" }, configurable: true });
  ok(/>עב</.test(A.impMicHtml()), "voice: the language follows the device (Hebrew)");
  // dictating: finished phrases land at the end of the box, one item a line; words still heard come after; stopping keeps them
  const ta = { value: "Easyrig", scrollTop: 0, scrollHeight: 0 }, gid = global.document.getElementById;
  global.document.getElementById = id => id === "imp-text" ? ta : gid(id);
  A.impMic(); const rec = FakeSR.last;
  ok(rec && rec.lang === "he-IL" && rec.continuous && rec.interimResults, "voice: recording in the device's language, live and continuous");
  const res = (i, arr) => ({ resultIndex: i, results: arr.map(([t, f]) => Object.assign([{ transcript: t }], { isFinal: f })) });
  rec.onresult(res(0, [["2 Alexa Mini ו3 עדשות", true], ["V-Lo", false]]));
  ok(ta.value === "Easyrig\n2x Alexa Mini\n3x עדשות\nV-Lo", "voice: a finished phrase is split into items under what was there; the words still heard follow");
  rec.onresult(res(1, [["2 Alexa Mini ו3 עדשות", true], ["6 V-Lock", false]]));
  ok(ta.value === "Easyrig\n2x Alexa Mini\n3x עדשות\n6 V-Lock", "voice: the words still heard are replaced as they grow");
  rec.onresult(res(1, [["2 Alexa Mini ו3 עדשות", true], ["6 V-Lock 150", true]]));
  ok(ta.value === "Easyrig\n2x Alexa Mini\n3x עדשות\n6x V-Lock 150", "voice: when they're finished they're an item too");
  rec.onresult(res(2, [["", true], ["", true], ["12 sand", false]])); A.impMicStop();
  ok(ta.value.endsWith("\n12x sand") && rec.stopped, "voice: stopping keeps the last words heard, as an item, and the mic stops");
  A.impMic(); const r2 = FakeSR.last; r2.onerror({ error: "service-not-allowed" });
  ok(A.impMicHtml() === "" && r2.stopped, "voice: where the recogniser refuses, the mic goes away (no dead button)");
  global.document.getElementById = gid; delete W.webkitSpeechRecognition; if (nv) Object.defineProperty(global, "navigator", nv); else delete global.navigator;
  A.setMicOn(false); W.webkitSpeechRecognition = FakeSR; ok(A.impMicHtml() === "", "voice: the mic stays off until its look is chosen (Design's preview)"); delete W.webkitSpeechRecognition; }
{ // a list said aloud, with Learning Curve's words (e41435a): number words, a count at an item's start, "next item", a spoken decimal point
  const S = A.impSpoken;
  ok(S("two Alexa Mini and three Cooke S4 lenses comma a pair of V-Lock batteries new line Teradek Bolt 4K seven fifty") === "2x Alexa Mini\n3x Cooke S4 lenses\n2x V-Lock batteries\nTeradek Bolt 4K 750", "voice: English number words are counts; \"a pair of\" is 2; \"seven fifty\" is the Bolt's 750");
  ok(S("שתי אלקסה מיני ושלוש עדשות קוק פסיק זוג ידיות שורה חדשה עשרה שקי חול") === "2x אלקסה מיני\n3x עדשות קוק\n2x ידיות\n10x שקי חול", "voice: Hebrew number words, ו before a count, פסיק and שורה חדשה end an item");
  ok(S("עדשה עשרים וחמש מילימטר ושתים עשרה שקי חול") === "עדשה 25 מילימטר\n12x שקי חול", "voice: עשרים וחמש is 25, שתים עשרה is 12");
  ok(S("one hundred thirty five mm") === "135 mm" && S("שלוש מאות וחמישים") === "350" && S("Teradek Bolt one thousand") === "Teradek Bolt 1000" && S("fifteen hundred") === "1500", "voice: hundreds and thousands");
  ok(S("פילטר ND אפס נקודה שש") === "פילטר ND 0.6" && S("stop two point eight period three CFast cards") === "stop 2.8\n3x CFast cards", "voice: נקודה / point between numbers is a decimal point; elsewhere it ends the item");
  ok(S("A cam Alexa Mini comma a Sachtler tripod") === "A cam Alexa Mini\n1x Sachtler tripod", "voice: \"A cam\" is the camera's letter, \"a tripod\" is one");
  ok(A.impParse(S("שתי אלקסה מיני פסיק ששה וי לוק מאה חמישים"), "different").map(r => r.qty).join() === "2,6", "voice: a Hebrew dictated list reaches the import with its counts"); }
{ // Ofir's slang (ACC Boss ruling 22.12): תרנגולת / תרנגולות / התרנגולת / chicken is the DJI Ronin 4D camera, typed, pasted or said aloud
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, P = t => A.impParse(t, "utopia");
  for (const t of ["תרנגולת", "התרנגולת", "2 תרנגולות", "Chicken"]) { const r = P(t)[0]; ok(/Ronin 4D/.test(nm(r.id)) && !/Flex|Battery|Handgrip/.test(nm(r.id)), `import (Ofir's slang): "${t}" is the Ronin 4D camera: ${nm(r.id) || "nothing"}`); }
  ok(P("2 תרנגולות")[0].qty === 2, "import (Ofir's slang): two chickens are two Ronin 4Ds");
  const said = A.impSpoken("שתי תרנגולות פסיק תרנגולת").split("\n").filter(Boolean);
  ok(said.length === 2 && said.every(l => /Ronin 4D/.test(nm(P(l)[0].id))) && P(said[0])[0].qty === 2, "import (Ofir's slang): said aloud, שתי תרנגולות is two Ronin 4Ds");
  ok(A.impToks("chicken").includes("ronin") && !A.impToks("תרנגולת").includes("chicken"), "import (Ofir's slang): the chicken never means anything but the Ronin 4D"); }
{ // the app's version at the end of Settings (Ofir 22.12): the site's build, "dev" without one; the Android app's own (Build's apkVersion()) when it tells
  const w = global.window, keep = w.AC_BUILD, last = () => (A.viewSettings().match(/<p class="set-ver" dir="ltr">([^<]*)<\/p>\s*<\/section>\s*$/) || [])[1];
  delete w.AC_BUILD; const dev = last(); w.AC_BUILD = "202612221343"; const site = last(); if (keep === undefined) delete w.AC_BUILD; else w.AC_BUILD = keep;
  ok(dev === "Version dev" && /^(Version|App [^ ]+ · Site) 202612221343$/.test(site) && /typeof apkVersion === "function" \? apkVersion\(\) : ""/.test(require("fs").readFileSync(__dirname + "/js/04-views.js", "utf8")),
    "Settings ends with the version: the site's build (dev locally), and the Android app's from apkVersion() when it has one"); }
{ // the chicken, corrected (ACC Boss ruling 22.12): the Flex and the 4D accessories are no cameras; one Ronin 4D body is found for sure, two or more are to check
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, r1 = t => A.impParse(t, "utopia")[0];
  for (const t of ["תרנגולת", "2 תרנגולות", "DJI Ronin 4D"]) ok(r1(t).kind === "sure" && /Ronin 4D.*Camera/.test(nm(r1(t).id)), `import (Ofir's slang): "${t}" at a house with one 4D body is that body, for sure: ${r1(t).kind} ${nm(r1(t).id)}`);
  ok(!/Flex/.test(nm(r1("בטריות לתרנגולת").id)) && /Flex/.test(nm(r1("DJI Ronin 4D Flex Extension Unit").id) || "Flex"), "import (Ofir's slang): the chicken's batteries or Flex are not the body");
  const id6 = r1("תרנגולת").id, e = A.ITEM.get(id6), id8 = "utopia:test-ronin-4d-8k";
  A.ITEM.set(id8, { ...e, it: { ...e.it, name: "DJI Ronin 4D 4-Axis Cinema Camera 8K" } });
  const two = r1("תרנגולת"), k8 = r1("Ronin 4D 8K");
  ok(two.kind === "maybe" && two.opts.includes(id6) && two.opts.includes(id8), "import (Ofir's slang): with a 6K and an 8K body, the chicken is to check, both offered");
  ok(k8.kind === "sure" && k8.id === id8, "import: a Ronin 4D line naming the 8K takes the 8K body");
  A.ITEM.delete(id8); ok(r1("תרנגולת").id === id6 && r1("תרנגולת").kind === "sure", "import: (test body removed) the chicken is the 6K again"); }
{ // the dictation language as a segment, עב | EN (Ofir 22.12, Design's layout A): the tapped button is the language, the one in use pressed
  const mk = lang => ({ dataset: { lang }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }), he = mk("he-IL"), en = mk("en-US"), qa = global.document.querySelectorAll;
  global.document.querySelectorAll = sel => /imp-lang/.test(sel) ? [he, en] : [];
  A.impLang(en); ok(A.app.settings.impSay === "en-US" && en.attrs["aria-pressed"] === "true" && he.attrs["aria-pressed"] === "false", "voice: tapping EN makes English the language, EN pressed");
  A.impLang(en); ok(A.app.settings.impSay === "en-US", "voice: tapping the language in use keeps it (not a toggle)");
  A.impLang(he); ok(A.app.settings.impSay === "he-IL" && he.attrs["aria-pressed"] === "true" && en.attrs["aria-pressed"] === "false", "voice: tapping עב makes Hebrew the language");
  global.document.querySelectorAll = qa; }
{ // dictation's look and place (Ofir 22.12, option A): the mic and a two-way language switch beside Choose a file, the one in use pressed
  const src = require("fs").readFileSync(__dirname + "/js/16-import.js", "utf8"), m = src.slice(src.indexOf("const impMicHtml"), src.indexOf("const impMicBtn"));
  ok(/`<span class="imp-voice"><button class="btn icon-btn imp-mic" type="button" data-act="imp-mic" aria-pressed="false"/.test(m) && /class="seg sm imp-lang" role="group"/.test(m)
    && /\[\["he-IL", "עב", "Hebrew"\], \["en-US", "EN", "English"\]\]/.test(m) && /data-act="imp-lang" data-lang="\$\{l\}" aria-pressed="\$\{\(impSayLang\(\) === "he-IL"\) === \(l === "he-IL"\)\}"/.test(m),
    "dictation: the mic, then עב | EN as one switch with the language in use pressed"); }
{ // voice, round 2 (Ofir's first real test, 22.12): a run said with no pause or word between items is cut by the house's catalog
  const S = t => A.impSpoken(t, "utopia").split("\n");
  const en = S("two Alexa Mini LF Cooke S4 set three Teradek Bolt 4K 750 receivers and one transmitter six V-Lock batteries an Easyrig");
  ok(en.join("|") === "2x Alexa Mini LF|Cooke S4 set|3x Teradek Bolt 4K 750 receivers and 1 transmitter|6x V-Lock batteries|1x Easyrig", "voice: an English run without a pause is cut into its items by the catalog: " + en.join(" | "));
  const he = S("שתי אלקסה מיני סט עדשות קוק אס פור שלוש בטריות וי לוק ארבעה כרטיסים סי פאסט עשרה שקי חול");
  ok(he.join("|") === "2x אלקסה מיני|סט עדשות קוק אס פור|3x בטריות וי לוק|4x כרטיסים סי פאסט|10x שקי חול", "voice: a Hebrew run without a pause is cut into its items: " + he.join(" | "));
  ok(S("Sony Venice O'Connor 2575 head Sachtler tripod").join("|") === "Sony Venice|O'Connor 2575 head|Sachtler tripod", "voice: a maker starts the next item; a model number (2575) is not a count");
  ok(S("Cooke S4 thirty two fifty and seventy five mm").length === 1 && S("Alexa Mini with ARRI cage").length === 1, "voice: a list of focal lengths, and \"with\" and what follows, stay one line");
  ok(A.impSpoken("two Alexa Mini LF Cooke S4 set") === "2x Alexa Mini LF Cooke S4 set", "voice: with no house, nothing is cut by a catalog");
  const P = A.impParse(A.impSpoken("שתי אלקסה מיני סט עדשות קוק אס פור שלוש בטריות וי לוק", "utopia"), "utopia");
  ok(P.length === 3 && P[0].kind === "sure" && P[0].qty === 2 && P[2].qty === 3, "voice: the cut run reaches the import, each item with its count"); }
{ // voice, round 2: the recording goes on until you stop it (Chrome ends one after a silence or a minute); the screen kept on meanwhile
  const W = global.window, gid = global.document.getElementById, nv = Object.getOwnPropertyDescriptor(global, "navigator"), now = Date.now;
  class SR2 { start() { SR2.n = (SR2.n || 0) + 1; SR2.last = this; } stop() { this.stopped = true; } }
  const lock = { released: 0, release() { this.released++; }, addEventListener() {} };
  Object.defineProperty(global, "navigator", { value: { userAgent: "Mozilla/5.0 Chrome/120", language: "en-US", wakeLock: { request: async () => { lock.asked = (lock.asked || 0) + 1; return lock; } } }, configurable: true });
  W.webkitSpeechRecognition = SR2; A.setSrDead(false); A.setMicOn(true);
  const ta = { value: "", scrollTop: 0, scrollHeight: 0 }; global.document.getElementById = id => id === "imp-text" ? ta : gid(id);
  global.document.visibilityState = "visible";
  A.impMic(); const rec = SR2.last, n0 = SR2.n;
  rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: "2 Alexa Mini" }], { isFinal: true })] });
  let t = now(); Date.now = () => (t += 5000);   // each recognition ran a while
  for (let i = 0; i < 6; i++) rec.onend();
  ok(SR2.n - n0 === 6 && ta.value === "2x Alexa Mini", "voice: a recognition that ends by itself starts again, the text kept, as often as it ends (not only 3 times)");
  rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: "Easyrig" }], { isFinal: true })] });
  ok(ta.value === "2x Alexa Mini\nEasyrig", "voice: what is said after a restart comes after what was there");
  Promise.resolve().then(() => new Promise(r => setImmediate(r))).then(() => {
    ok(lock.asked === 1, "voice: the screen is kept on while dictating (a screen wake lock)");
    global.document.visibilityState = "hidden"; A.impMicVis();
    ok(rec.stopped && lock.released === 1 && ta.value === "2x Alexa Mini\nEasyrig", "voice: the page sent to the back stops the recording cleanly, the text kept, the screen let go");
    const n1 = SR2.n; rec.onend(); ok(SR2.n === n1, "voice: once stopped, it doesn't start again");
    Date.now = now; global.document.visibilityState = "visible"; global.document.getElementById = gid; delete W.webkitSpeechRecognition;
    if (nv) Object.defineProperty(global, "navigator", nv); else delete global.navigator; });
}
{ // ACC Boss 22.12 (Ofir): an item whose main part is a monitor (director's kit, monitor + RX, monitor with built-in TX/RX) is in Monitors, never Wireless Video, in every house
  const sub = id => ((A.ITEM.get(id) || {}).s || {}).id, ids = [...A.ITEM.keys()];
  const moved = ["fitussi:smallhd-702-directors-kit-bolt-750", "fitussi:smallhd-703-ultrabright-directors-kit-bolt-750", "utopia:hollyland-pyro-7-wireless-transceiver-monitor",
    "ag:hollyland-pyro-7-wireless-transceiver-monitor", "glikson:smallhd-702-teradek-bolt-rx"];
  ok(moved.every(id => sub(id) === "monitors"), "catalog: SmallHD director's kits with Bolt, a monitor + Bolt RX and the Pyro 7 monitor are in Monitors");
  const bad = ids.filter(id => sub(id) === "wireless_video" && /monitor|directors? ?kit|director's kit|smallhd/i.test(A.ITEM.get(id).it.name));
  ok(!bad.length, "catalog: no monitor or monitor kit is placed in Wireless Video" + (bad.length ? " (" + bad.join(", ") + ")" : "")); }

// a battery copied from Utopia into a Fitussi list (Fitussi has no batteries): it goes to a Power category added by hand, not Other (Ofir 22.12)
{
  const hF = A.houseById("fitussi"), hadPow = [...A.ITEM.values()].some(e => e.h.id === "fitussi" && e.it.section === "power");
  A.addCategory(hF, "Power", "Batteries");
  const pc = hF.categories.find(c => c.name === "Power");
  const q = A.newProduction({ name: "Bt", houseId: "fitussi", byCat: true });
  A.applySavedList(q, { items: [{ name: "FXLion Nano Three Ultracompact V-Mount Battery (150Wh)", section: "power", qty: 6 }] }, 1, "add");
  const [bid, bl] = Object.entries(q.items).find(([, l]) => /Nano Three/.test(l.name));
  ok(hadPow || A.lineSec(q, bid, bl) === "c:" + pc.id, `a typed battery in a house without batteries sits in its Power category (${A.lineSec(q, bid, bl)})`);
  ok(A.lineSec(q, "x", { name: "Thing", section: "", custom: true }) === A.CAT_OTHER, "a typed line with no section stays in Other");
}

// the drag trash: the icon alone, named Delete for a screen reader (Ofir 22.12, option B)
{
  const path = require("path"), src = fs.readFileSync(path.join(__dirname, "js", "11-drag.js"), "utf8"), f = src.slice(src.indexOf("function trashShow"), src.indexOf("function trashHide"));
  ok(/b\.innerHTML = TRASH_ICON;/.test(f) && !/<span>Delete<\/span>/.test(f), "drag trash: the icon alone, no Delete text");
  ok(/setAttribute\("aria-label", "Delete"\)/.test(f) && !/aria-hidden/.test(f), "drag trash: named Delete for a screen reader");
}

// "Add to catalog" on a typed-in line opens on the category the line already sits in (Ofir 22.12, ACC Boss ruling)
{ const U = A.houseById("utopia"), pick = (d, id) => (((d.match(new RegExp('<select id="' + id + '"[^>]*>([^]*?)</select>')) || [])[1] || "").match(/value="([^"]*)" selected/) || [])[1];
  const open = (q, o) => { modals.length = 0; A.toCatalog(q, o); return modals.pop() || ""; };
  const qb = A.newProduction({ name: "TcB", houseId: "utopia", byCat: true }); A.app.productions.push(qb); A.app.pid = qb.id; A.app.view = "production";
  const l1 = A.addCustomLine(qb, "Zqxv Gadget", "c:display"); qb.items[l1].secSet = true;
  let d = open(qb, { name: "Zqxv Gadget", section: "c:display", lineId: l1 });
  ok(pick(d, "ci-c") === "display" && pick(d, "ci-s") === U.categories.find(c => c.id === "display").subcategories[0].key, `a byCat line in Display with no word match: the dialog opens on Display, its first subcategory (${pick(d, "ci-c")}/${pick(d, "ci-s")})`);
  const l2 = A.addCustomLine(qb, "SmallHD Cine 7 monitor zq", "display"), g2 = A.catalogGuess(U, "SmallHD Cine 7 monitor zq", "display");
  d = open(qb, { name: "SmallHD Cine 7 monitor zq", section: "display", lineId: l2 });
  ok(g2.sub && pick(d, "ci-c") === "display" && pick(d, "ci-s") === g2.sub.key, `a guess inside the line's category is kept (${pick(d, "ci-s")})`);
  const e3 = [...A.ITEM.values()].find(e => e.h === U && e.it.section === "media" && e.c.id !== "media"), n3 = e3.it.name + " zq", g3 = A.catalogGuess(U, n3, "media");
  ok(g3.sub && g3.sub !== U.categories.find(c => c.id === "media").subcategories.find(s => s === g3.sub), "the test's guess lands outside Media");
  d = open(qb, { name: n3, section: "media", favKey: A.favKeyCustom(n3, "media") });
  ok(pick(d, "ci-c") === "media", `a favorite stored under Media: a guess in another category is ignored, Media wins (${pick(d, "ci-c")})`);
  const qo = A.newProduction({ name: "TcO", houseId: "utopia" }); A.app.productions.push(qo); A.app.pid = qo.id;
  const l4 = A.addCustomLine(qo, "Zqxv Thing", "power");
  d = open(qo, { name: "Zqxv Thing", section: "power", lineId: l4 });
  ok(!A.byCat(qo) && pick(d, "ci-c") === "power", `an older list's Power section maps to the Power category (${pick(d, "ci-c")})`);
  const l5 = A.addCustomLine(qb, "Zqxv Other", ""); d = open(qb, { name: "Zqxv Other", section: "", lineId: l5 });
  ok(/data-fromname="Zqxv Other"/.test(d), "a typed line under Other: the dialog opens with today's guess");
  A.app.view = "home"; }

// a Camera List section's name never runs into its count (Ofir 23.12): the count breaks only between "N ·" and "N pcs"; the heading's CSS
// lets the name keep its longest word and the count shrink; "Preview & export" is the header button's full name again (Ofir 23.12)
{
  const qs = A.newProduction({ name: "TsC", houseId: "utopia", byCat: true }); A.app.productions.push(qs); A.app.pid = qs.id; A.app.view = "production"; A.app.tab = "list";
  const it = [...A.ITEM.values()].find(e => e.h.id === "utopia" && e.c.id === "camera").it; A.setQty(qs, it.id, 2);
  const v = A.viewProduction();
  ok(/class="cnt">1&nbsp;· 2&nbsp;pcs</.test(v), "Camera List: a section's count is \"1&nbsp;· 2&nbsp;pcs\" (breaks only between its two parts)");
  ok(/\.section h3 > span:first-child \{ flex: 1 1 0; min-width: min-content; \}/.test(builtHtml) && /\.section h3 \.sumr \.cnt \{ white-space: normal;/.test(builtHtml) && /\.section > h3 \{ min-width: 0; \}/.test(builtHtml), "Camera List heading: the name keeps its longest word, the count may break, the heading never widens the section");
  ok(/class="btn primary sm ph-export"[^>]*>Preview &amp; export</.test(v), "production header: \"Preview & export\" in full");
  ok(/@container \(width < calc\(188px \+ 8\.35em\)\) \{ \.ph-stack \.ph-nav > \.ph-export \{ flex: 1 0 100%; \} \}/.test(builtHtml), "Preview & export: a row of its own where it doesn't fit beside the icons");
  A.app.view = "home";
}

// Find a lens: the free search (Ofir 23.12), the whole width between the ruler and Filter; a word narrows the list by the app's one search rule.
// Preview's WhatsApp button: none of its words wider than "WhatsApp", the save and send tiles out of the 16px padding, the words at the small size (Ofir 23.12)
{
  A.app.settings.lensHouse = "utopia"; A.app.lensP = null; A.app.view = "lensfind"; A.app.lfq = "";
  const v = A.viewLensFind();
  ok(/id="lfTrack"[^]*?<\/div><span class="lf-idx"[^]*?<div class="lf-q"><label class="search" for="lfq">[^]*?id="lfq" type="search"[^]*?<div class="lf-fbar">/.test(v), "Find a lens: the search row sits under the ruler, over Filter");
  const UL = A.lfLenses(A.houseById("utopia")), base = { t: "", kind: "", mount: "", brand: "", cov: "", cfOn: false, cfIn: 24 };
  const br = UL.find(x => x.e.it.brand).e.it.brand;
  A.app.lfq = br; const hit = UL.filter(x => A.lfPass(base, x));
  ok(hit.length > 0 && hit.length < UL.length, `Find a lens: "${br}" narrows the list (${hit.length} of ${UL.length})`);
  A.app.lfq = "zzqqxx nothing"; ok(UL.filter(x => A.lfPass(base, x)).length === 0, "Find a lens: a search that matches nothing shows none");
  A.app.lfq = ""; ok(UL.filter(x => A.lfPass(base, x)).length === UL.length, "Find a lens: an empty search, every lens");
  ok(/\.lf-q \{ padding: 8px 16px;/.test(builtHtml) && /\.lf-q \.search \{ width: 100%; \}/.test(builtHtml), "Find a lens: the search row's CSS, the whole width");
  ok(/const WA_LBL = \{ idle: "WhatsApp", busy: "Loading…", again: "Send now" \};/.test(builtHtml) && !/waSet\("/.test(builtHtml), "WhatsApp button: its words in WA_LBL only");
  ok(/:not\(\.pv-b\)(?::not\(\.sel-b\))?, label\.btn\) \{ padding-inline: 16px; \}/.test(builtHtml) && /\.pv-go \.btn span \{ font-size: min\(var\(--fs-sm\), 100cqi \/ 4\.95\);/.test(builtHtml) && !/clamp\(9\.5px, 2\.8vw, 12px\)/.test(builtHtml), "Preview: the save and send tiles keep their 2px padding; the words at the small size, never wider than the tile");
  A.app.view = "home";
}

// Copy a list to another rental house (Ofir 23.12, ACC Boss's ruling): the Camera List's copy sheet, Copy from | Copy to, a new list or one of yours. At another house the
// lines are checked first (Same / Similar / Not in the house, with alternatives); nothing is written before Create or Add, the source untouched.
// Its own app instance, so this block adds nothing to the shared export line
{
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const C = new Function(js + `;return { app, ITEM, newProduction, setQty, addCustomLine, findProd, viewForm, cvRows, cvAlts, cvLine, HOUSES, cvMakeUnit, cvLearn, cvPick, cvAddGo, cvToHtml, cvNew, cvSame, cpfOpen, cpfRender, impUse, impRowHtml, impStateGet: () => impState, setImp: v => { impState = v; }, setCvOn: v => { cvOn = v; }, getCvOn: () => cvOn, getUndo: () => undoFn, camAdd, camSwitch, camItems, unit2Of, totals, listItemsOf };`)();
  const find = (h, re, not) => [...C.ITEM.values()].find(e => e.h.id === h && re.test(e.it.name) && !(not && not.test(e.it.name)));
  const mk = (h, n) => { const p = C.newProduction({ name: n, houseId: h }); C.app.productions.push(p); return p; };
  const add = (p, e, q) => { C.setQty(p, e.it.id, q); return p.items[e.it.id]; };
  const nm = id => id && C.ITEM.get(id) ? C.ITEM.get(id).it.name : "";
  const rowOf = (rows, e) => rows.find(r => r.src === e.it.id);
  ok(C.getCvOn() === true, "Copy to: the buttons are on (option C, Ofir 23.12)");

  const lf = find("utopia", /^ARRI Alexa Mini LF$/), mini = find("utopia", /^ARRI Alexa Mini$/), s4 = find("utopia", /Cooke S4i T2 Prime Lens Set/), opt = find("utopia", /Angenieux Optimo Zoom 24-290/);
  const bolt = find("utopia", /Teradek Bolt 4K 750 12G-SDI\/HDMI Wireless Video Set/), vb = find("utopia", /^SWIT S-8183S/), nd = find("utopia", /Tiffen NDF 4X5\.6 Set/), sand = find("utopia", /Utopia Sand Bag/);
  ok(lf && mini && s4 && opt && bolt && vb && nd && sand, "Copy to: the test's Utopia items are in the catalog");
  const U = mk("utopia", "Zq Copy U");
  add(U, lf, 2).note = "A cam"; add(U, s4, 1); add(U, opt, 1); add(U, bolt, 2); add(U, vb, 6); add(U, sand, 10);
  add(U, nd, 1).nd = ["0.3", "0.6", "0.9"];
  U.items[lf.it.id].children = [{ id: "k1", name: "Zq top handle", qty: 1 }];
  const ty = C.addCustomLine(U, "Zq cine tape 1 inch", "accessories"); U.items[ty].qty = 3;
  const before = JSON.stringify(U.items);

  // to Fitussi
  let rows = C.cvRows(U, "fitussi");
  const r1 = rowOf(rows, lf);
  ok(r1 && r1.kind === "sure" && nm(r1.id) === "ARRI Alexa Mini LF" && r1.qty === 2 && r1.note === "A cam" && (r1.kids || [])[0]?.name === "Zq top handle", `the same camera at Fitussi: Same, with its count, note and sub-item (${r1 && r1.kind} ${nm(r1 && r1.id)})`);
  const rs4 = rowOf(rows, s4);
  ok(rs4 && rs4.kind === "sure" && /Cooke S4i/.test(nm(rs4.id)) && C.ITEM.get(rs4.id).it.lens?.set, `a lens set: the same set at the other house ("T2" and "Set" say nothing of the model) (${nm(rs4 && rs4.id)})`);
  const rv = rowOf(rows, vb);
  ok(rv && rv.kind === "none" && !rv.id && rv.qty === 6, "a battery Fitussi has none of: Not in Fitussi, kept as a typed line with its count");
  const rt = rows.find(r => r.typed);
  ok(rt && rt.name === "Zq cine tape 1 inch" && rt.qty === 3 && rt.sec === "accessories" && rt.kind === "sure", "a typed line comes as it is, with its count and section");
  const rnd = rowOf(rows, nd);
  ok(rnd && rnd.id && C.ITEM.get(rnd.id).it.ndset && rnd.ndc.join() === "0.3,0.6,0.9" && rnd.kind === "sure", `an ND set with its filters: Fitussi's ND set of that size, the same filters chosen (${nm(rnd && rnd.id)} ${rnd && rnd.ndc})`);
  ok(rows.every(r => !r.tag), "a list of one unit and one camera: no unit or camera tag on its rows");

  // to Diff-e-rent
  rows = C.cvRows(U, "different");
  const d1 = rowOf(rows, lf);
  ok(d1 && d1.kind !== "sure" && (!d1.id || nm(d1.id) !== "ARRI Alexa Mini LF"), `a near model is never Same: Alexa Mini LF at Diff-e-rent is to check (${d1 && d1.kind} ${nm(d1 && d1.id)})`);
  const dopt = rowOf(rows, opt);
  ok(dopt && dopt.kind === "none" && dopt.opts.every(id => !/17-80/.test(nm(id)) || true) && !(dopt.kind === "maybe"), `a zoom whose range the house doesn't have is not Similar to another zoom (${dopt && dopt.kind})`);
  const db = rowOf(rows, bolt);
  ok(db && [db.id, ...db.opts].filter(Boolean).every(id => !/\breceiver\b/i.test(nm(id)) || /transmitter/i.test(nm(id))), `a wireless set is never matched to a receiver alone (${nm(db && db.id)})`);
  const dnd = rowOf(rows, nd);
  ok(dnd && dnd.kind === "sure" && /Tiffen/.test(nm(dnd.id)) && dnd.ndc.join() === "0.3,0.6,0.9", `an ND set at Diff-e-rent: its Tiffen set of the same three (${nm(dnd && dnd.id)})`);
  const dv = rowOf(rows, vb);
  ok(dv && [dv.id, ...dv.opts].filter(Boolean).every(id => !/gold|b-?mount|\bab\b/i.test(nm(id))), `alternatives never swap the kind: no Gold Mount or B-Mount for a V-Mount battery (${dv && dv.opts.map(nm).join(" / ")})`);
  ok(dv && dv.opts.length <= 3, "at most 3 alternatives");

  // learned per pair of houses, both ways
  const alt = d1.opts.find(id => id !== d1.id) || d1.id;
  d1.id = alt; d1.on = true;
  ok(C.cvLearn(rows, "utopia", "different") >= 1, "a pick changed in the check is learned");
  const again = rowOf(C.cvRows(U, "different"), lf);
  ok(again.kind === "sure" && again.id === alt && again.learned, "next time it's found for sure, as picked");
  const D = mk("different", "Zq Copy D"); add(D, C.ITEM.get(alt), 1);
  const back = C.cvRows(D, "utopia").find(r => r.src === alt);
  ok(back && back.kind === "sure" && back.id === lf.it.id, "and the other way: that Diff-e-rent item copied to Utopia is the Utopia item it was picked for");
  ok(JSON.stringify(U.items) === before, "the source list is never touched by the check");

  // a list with cameras, and a 2nd Unit (a production's other list): the copy sheet sends this list only, each camera tagged
  const P = mk("utopia", "Zq Copy P"); add(P, lf, 1); const kb = C.camAdd(P); C.camSwitch(P, kb); add(P, mini, 1); C.camSwitch(P, "A");
  const Q = C.newProduction({ name: "Zq Copy P", houseId: "utopia", mainOf: P.id, unit: "2nd Unit" }); C.app.productions.push(Q); P.unit2 = Q.id; P.unit = "Main Unit"; add(Q, s4, 1);
  const pb = JSON.stringify([P.items, P.cams, Q.items]);
  rows = C.cvRows(P, "fitussi");
  ok(rows.some(r => r.tag === "Cam A") && rows.some(r => r.tag === "Cam B") && !rows.some(r => /Cooke S4i/.test(r.raw)), `this list's rows, each knowing its camera; the other unit's list not in them (${[...new Set(rows.map(r => r.tag))].join(" | ")})`);
  C.setImp({ hid: "fitussi", rows, ready: false, text: "", cv: { from: P.id, into: "x" } });
  ok(/imp-unit">Cam B</.test(C.impRowHtml(rows.find(r => r.tag === "Cam B"))), "the check shows the row's camera");
  C.setImp(null);
  const made = C.cvMakeUnit(P, { name: "Zq Copy P – Fitussi", houseId: "fitussi" }, rows);
  ok(made.p.houseId === "fitussi" && made.p.camKeys.join() === "A,B" && Object.keys(made.p.items).some(id => /Alexa Mini LF/.test(nm(id))) && Object.keys(made.p.cams.B.items).some(id => /^ARRI Alexa Mini$/.test(nm(id))), "a new list keeps the cameras, each with its own lines, at the new house");
  ok(Object.keys(made.p.items).every(id => made.p.items[id].custom || C.ITEM.get(id).h.id === "fitussi") && made.p.byCat && !made.p.unit2 && !made.p.mainOf, "every line is the new house's; the new list is a production of its own, laid out by categories");
  ok(JSON.stringify([P.items, P.cams, Q.items]) === pb && !C.findProd(made.p.id), "nothing is written by making it until it's put in, and the source is untouched");

  // the sheet: Copy from | Copy to only with the flag; Copy to: your lists, a new list (name, house)
  C.setCvOn(false); C.app.pid = U.id; modals.length = 0; C.cpfOpen(U); let sh = modals.pop() || "";
  ok(!/data-act="cpf-dir"/.test(sh) && /Copy from another list/.test(sh), "flag off: the copy sheet is Copy from, as it was");
  C.setCvOn(true); modals.length = 0; C.cpfRender(); sh = modals.pop() || "";
  ok(/data-act="cpf-dir" data-v="from" aria-pressed="true"/.test(sh) && /data-act="cpf-dir" data-v="to" aria-pressed="false"/.test(sh), "flag on: Copy from | Copy to on the copy sheet");
  C.app.cpf.dir = "to"; modals.length = 0; C.cpfRender(); sh = modals.pop() || "";
  ok(/Copy to another list/.test(sh) && /data-act="cpf-dir" data-v="to" aria-pressed="true"/.test(sh) && /data-act="cv-pick" data-id="/.test(sh) && !sh.includes(`data-act="cv-pick" data-id="${U.id}"`), "Copy to: your other lists to pick, not this one");
  ok(/data-act="cv-tgt" data-v="old" aria-pressed="true"/.test(sh) && !/id="cv-name"/.test(sh) && /class="cpf-src" data-act="cv-pick"[^>]*style="--hc:var\(--house-/.test(sh), "option C: One of my lists | A new list, the lists shown first, each in its house's colour");
  C.app.cpf.tgt = "new"; modals.length = 0; C.cpfRender(); sh = modals.pop() || "";
  ok(!/data-act="cv-pick"/.test(sh) && /<div class="cv-new" id="cvNew" style="--hc:var\(--house-utopia/.test(sh) && /<p class="hint cv-hint" hidden>/.test(sh), "A new list: only its part, in the house's colour; the other-house hint kept but hidden at the same house");
  C.app.cpf.tgt = "";
  ok(/id="cv-name"[^>]*value="Zq Copy U – Utopia"/.test(sh) && /data-act="cv-house" data-house="fitussi"/.test(sh) && /data-act="cv-new"/.test(sh), "Copy to: a new list, its name \"<name> – <house>\", the house to pick");
  C.app.dupFrom = U.id; ok(!/data-act="cv-to"|dupHint/.test(C.viewForm()), "the Duplicate form has no Copy to"); C.app.dupFrom = null;

  // one of your lists: the same house in at once, Undo; another house checked, then Add (that list's house wins; cameras into its main list)
  const T = mk("utopia", "Zq Copy T"); add(T, lf, 1);
  C.cvPick(T.id);
  ok(T.items[lf.it.id].qty === 3 && T.items[s4.it.id] && C.app.pid === T.id && !C.app.cpf, "the same house: in at once, a line already there gets the count added (1 + 2), and that list opens");
  C.getUndo()(); ok(T.items[lf.it.id].qty === 1 && !T.items[s4.it.id], "Undo takes it out again");
  const TF = mk("fitussi", "Zq Copy TF"); C.app.pid = U.id; C.cpfOpen(U); C.app.cpf.dir = "to"; C.app.cpf.house = "different"; modals.length = 0;
  C.cvPick(TF.id);
  ok(C.impStateGet() && C.impStateGet().hid === "fitussi" && C.impStateGet().cv.into === TF.id && /Add \d+ lines?/.test(modals.join("")) && /Copy to <span class="nw">Fitussi[^<]*<\/span>/.test(modals.join("")) && !Object.keys(TF.items).length, "another house: checked against that list's house (not the one picked for a new list), the button says Add, nothing in yet");
  ok(/<div class="imp-grp cv-grp (?:cv-sim|cv-none)"><div class="ck-h">(?:Similar · check|Not in <span class="nw">Fitussi[^<]*<\/span>: pick another)/.test(modals.join("")) && /the same<\/b>/.test(modals.join("")), "the check's groups: the same (folded), Similar and Not in Fitussi each in its block, the house's name kept whole");
  C.impUse();
  ok(TF.items[rowOf(C.cvRows(U, "fitussi"), lf).id] && Object.values(TF.items).some(l => l.custom && l.name === "Zq cine tape 1 inch") && C.app.pid === TF.id, "Add: the checked lines are in that list (typed lines too), and it opens");
  const TP = mk("fitussi", "Zq Copy TP"); C.cpfOpen(P); C.app.cpf.dir = "to"; C.cvPick(TP.id); C.impUse();
  ok(Object.keys(TP.items).some(id => /Alexa Mini LF/.test(nm(id))) && Object.keys(TP.items).some(id => /^ARRI Alexa Mini$/.test(nm(id))) && !TP.cams, "a list's cameras go into the other list's main one, nothing asked");

  // a new list: the same house at once; another house checked, then Create
  const n0 = C.app.productions.length; C.cpfOpen(U); C.app.cpf.dir = "to"; C.app.cpf.house = "utopia"; C.cvNew();
  const NU = C.app.productions[n0];
  ok(NU && NU.name === "Zq Copy U – Utopia" && NU.houseId === "utopia" && NU.items[lf.it.id]?.qty === 2 && C.app.pid === NU.id, "a new list at the same house: made at once, named, its lines copied, opened");
  C.getUndo()(); ok(!C.findProd(NU.id), "Undo takes the new list away");
  C.cpfOpen(U); C.app.cpf.dir = "to"; C.app.cpf.house = "different"; modals.length = 0; const n1 = C.app.productions.length; C.cvNew();
  ok(C.impStateGet() && C.impStateGet().cv.make && C.impStateGet().cv.make.houseId === "different" && C.app.productions.length === n1 && /Create with \d+ lines?/.test(modals.join("")), "a new list at another house: checked first, nothing made yet, the button says Create");
  C.impUse();
  const ND = C.app.productions[n1];
  ok(ND && ND.houseId === "different" && ND.name === "Zq Copy U – Diff-e-rent" && Object.keys(ND.items).some(id => !ND.items[id].custom && C.ITEM.get(id).h.id === "different") && C.app.pid === ND.id, "Create: the new list at Diff-e-rent, its lines as checked");
  ok(JSON.stringify(U.items) === before, "and the list copied from is still as it was");
  // Ofir's test (23.12): a generic cart filed under Grip (Fitussi has no AKS) found nothing but a clamp and a mic at Diff-e-rent. "Generic" is no
  // maker two things share, and a cart filed under another category is still a cart by name; a house's own name is no maker either
  { const F = C.HOUSES.find(h => h.id === "fitussi"), D = C.HOUSES.find(h => h.id === "different"), fg = F.categories.find(c => c.id === "grip"), dg = D.categories.find(c => c.id === "grip");
    const fake = (h, c, id, name, brand) => C.ITEM.set(id, { h, c, s: c.subcategories[0] || { name: "" }, ord: 1e6, it: { id, name, brand, section: "grip" } });
    fake(F, fg, "fitussi:zq-cart", "Magliner Cart", "Generic"); fake(D, dg, "different:zq-gun-mic", "Camera Gun Mic", "Generic");
    const [r] = C.cvLine("fitussi", "different", { id: "fitussi:zq-cart", qty: 1 }, {});
    ok(r.kind === "sure" && nm(r.id) === "Magliner Cart" && r.raw === "Magliner Cart", `a generic Magliner cart under Fitussi's Grip: Diff-e-rent's Magliner Cart (under AKS), Same (${r.kind} ${nm(r.id)})`);
    const all = ["different", "ag", "glikson", "utopia"].flatMap(h => C.cvLine("fitussi", h, { id: "fitussi:zq-cart", qty: 1 }, {}));
    ok(all.every(x => [x.id, ...x.opts].filter(Boolean).every(id => /cart|magliner/i.test(nm(id)))), `a cart never gets a clamp or a mic, at any house (${all.map(x => [x.id, ...x.opts].filter(Boolean).map(nm).join(" / ")).join(" | ")})`);
    ok(all.every(x => x.id && x.kind !== "none"), "and finds each house's cart, Same or Similar");
    const um = find("utopia", /^Utopia Magliner Cart$/), [ru] = C.cvLine("utopia", "different", { id: um.it.id, qty: 1 }, {});
    ok(ru.kind === "sure" && nm(ru.id) === "Magliner Cart" && ru.raw === "Utopia Magliner Cart", "a house's own name is no maker: Utopia Magliner Cart is Diff-e-rent's Magliner Cart, shown with its own name");
    C.ITEM.delete("fitussi:zq-cart"); C.ITEM.delete("different:zq-gun-mic"); }
  C.setCvOn(false); C.app.dupFrom = null; C.app.view = "home"; global.window = W0;
}
{ // families for Copy a list (Import list → Learning Curve, 23.12): a drive's dock is not the drive; a hi-hat is never baby, short or tall legs
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const C = new Function(js + ";return { cvFamOk, impToks, impMatchName };")(), T = s => C.impToks(C.impMatchName(s)), fam = (a, b) => C.cvFamOk(T(a), T(b));
  ok(!fam("Codex Compact Drive Dock – TB3", "Codex Compact Drive 960GB") && fam("Codex Compact Drive Dock – TB3", "Codex Drive Dock"), "copy a list: a drive's dock is never the drive, a dock is a dock");
  ok(!fam("Ronford-Baker High Hat", "Ronford Baker Heavy Duty Baby Tripod (150mm)") && !fam("Hi-Hat With 150mm Bowl", "Ronford-Baker Tall Tripod Legs 150mm") && !fam("Baby Legs 150mm", "Ronford-Baker Heavy-Duty Tall Tripod (150mm)")
    && !fam("Ronford-Baker Heavy-Duty Short Tripod (150mm)", "Medium Duty Baby Tripod (150mm)") && fam("Ronford-Baker High Hat", "Hi-Hat With 150mm Bowl") && fam("Baby Legs 150mm", "Ronford Baker Heavy Duty Baby Tripod (150mm)"),
    "copy a list: a hi-hat, baby, short and tall legs are each their own kind");
  global.window = W0; }
// Option 3, the hybrid (Ofir 23.12): every category a block with its colour's bar on top, in Add Gear and the Camera List; Home's
// productions one block (the Archive keeps its cards apart); the buttons and tiles keep their one look per role
{
  ok(/Option 3, the hybrid/.test(builtHtml) && /:root #tree > details\.cat, :root #tree > details\.cat \+ details\.cat \{[^}]*border-top: 4px solid var\(--tape\)/.test(builtHtml), "option 3: an Add Gear category is a block with its colour's bar on top");
  ok(/:root #listSecs \.section \{[^}]*border-top: 4px solid var\(--tape\)/.test(builtHtml), "option 3: a Camera List section is a block with its colour's bar on top");
  ok(/:root #tree details\.sub\[open\] \{ box-shadow: inset 4px 0 0 var\(--tape\); \}/.test(builtHtml), "option 3: an open subcategory carries a full rail (A)");
  ok(/:root \.prod-list\.home-list \{/.test(builtHtml) && !/:root \.prod-list \{/.test(builtHtml), "option 3: Home's productions one block; the Archive's list untouched");
  A.app.view = "home"; const v = A.viewHome(); ok(/<ul class="prod-list home-list">/.test(v) || !/class="prod-list/.test(v), "Home: its list of productions is marked home-list");
}

// Copy to, option C (Ofir 23.12): the copy sheet's toggles two even halves, each list with its house's bar, a new list a block with the
// picked house's bar on top and the hint's room kept, the check's groups as blocks with a colour bar
{
  ok(/:root \.cpf-sheet :is\(\.cpf-dir, \.cv-tgt\) \{ display: grid; grid-template-columns: 1fr 1fr;/.test(builtHtml), "Copy to: the direction and target toggles, two even halves");
  ok(/:root \.cv-new \{[^}]*border-top: 4px solid var\(--hc/.test(builtHtml) && /:root \.cv-hint\[hidden\] \{ display: block; visibility: hidden; \}/.test(builtHtml), "Copy to: a new list's block carries the house's bar; the hint keeps its room when hidden");
  ok(/:root \.cv-grp\.cv-sim \{ border-top-color: var\(--comp\); \}/.test(builtHtml) && /:root \.nw \{ white-space: nowrap; \}/.test(builtHtml), "Copy to: Similar's block in the complement; a house name never breaks at its hyphens");
}

// Find a lens (Ofir 23.12): the lens at the ruler's focal length sits in the middle of what shows of the list, shorter lenses above it and
// longer below; the rows carry their focal length; with no lens shown at that focal length the nearest one is centred and marked
{
  const p = A.newProduction({ name: "T", houseId: "utopia" }); A.app.productions.push(p); A.app.pid = p.id; A.app.lensFrom = p; A.app.view = "lensfind";
  const v = A.viewLensFind(); A.app.productions.pop(); A.app.view = "home"; A.app.lensFrom = null;
  ok(/class="lf-row" data-act="lf-lens" data-id="[^"]+" data-k="\d+(\.\d+)?"/.test(v), "Find a lens: each row carries its focal length (data-k)");
  ok(/top \+ h \/ 2 - \(v\.top \+ v\.bot\) \/ 2/.test(builtHtml) && /prefers-reduced-motion: reduce/.test(builtHtml) && /visualViewport/.test(builtHtml), "Find a lens: the row's centre goes to the middle of the list's view (above the keyboard), smooth unless less motion is asked");
  ok(/!exact && r\.dataset\.id === lf\.tgt/.test(builtHtml), "Find a lens: no lens shown at the ruler's focal length: the nearest, centred, is marked");
}

// dragging (Ofir 23.12: "dragging doesn't work"): the drop marks show over option 3's blocks and rows
{
  ok(/:root :is\(#tree, #listSecs\) \.drop-before\.drop-before\.drop-before \{ box-shadow: inset 0 3px 0 var\(--accent\); \}/.test(builtHtml) && /:root :is\(#tree, #listSecs\) \.drop-after\.drop-after\.drop-after \{ box-shadow: inset 0 -3px 0 var\(--accent\); \}/.test(builtHtml), "drag: the bar above or below the row it lands by shows over option 3's hairlines");
  ok(/:root :is\(#tree, #listSecs\) \.drop-on\.drop-on\.drop-on:not\(details\.cat\) \{ background: color-mix/.test(builtHtml) && /:root #listSecs \.section\.drop-on\.drop-on\.drop-on \{ box-shadow: 0 0 0 2px var\(--accent\); \}/.test(builtHtml), "drag: a group it goes into is tinted; a category block ringed");
}

// the full-screen check, option C (Ofir 23.12, ACC Boss's ruling): a Note button per row opens the note field under it; a written note
// always shows; the import's groups (To check / Not in the catalog / Found) each in a block, as a copy's are. The look is Design's
{
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const N = new Function(js + ";return { impParse, impRowHtml, impReview, impEdit, impNb, impHead, setImp: v => { impState = v; } };")();
  global.window = W0;
  const rows = N.impParse(["2x Alexa Mini LF", "Zqx Wibble <9000>", "Easyrig"].join(String.fromCharCode(10)), "utopia");
  rows.forEach((r, j) => { r.note = ""; r.kind = ["sure", "none", "maybe"][j] || r.kind; });
  N.setImp({ hid: "utopia", rows, ready: true });
  let h = N.impRowHtml(rows[0]);
  ok(/<button class="btn sm icon-btn imp-nb" type="button" data-act="imp-nb" data-i="0" aria-expanded="false" aria-controls="impN0" aria-pressed="false" aria-label="Note for “[^"]*”" title="Note"><svg[^]*?<\/svg><span>Note<\/span><\/button>/.test(h), "check C: each row has a Note button that names the field it opens, closed and unpressed with no note");
  ok(/data-act="imp-split"[^]*?<\/button><button class="btn sm icon-btn imp-nb"/.test(h) && h.indexOf("imp-nb") < h.indexOf('class="stepper sm"'), "check C: the Note button sits right after Split, before the count");
  ok(/<input class="imp-note" type="text" id="impN0" data-imp-note="0"[^>]*hidden>/.test(h), "check C: with no note, its field is hidden until the button opens it");
  const f = { hidden: true, focused: 0, focus() { this.focused++; } }, at = {}, b = { setAttribute: (k, v) => { at[k] = v; } };
  const gid = global.document.getElementById, qs = global.document.querySelector;
  global.document.getElementById = id => id === "impN0" ? f : gid(id); global.document.querySelector = s => /data-act="imp-nb"\]\[data-i="0"\]/.test(s) ? b : null;
  try {
    N.impNb(0); ok(f.hidden === false && f.focused === 1 && at["aria-expanded"] === "true" && rows[0].ntOpen === true, "check C: a tap on Note opens the field under the row and puts the cursor in it");
    N.impNb(0); ok(f.hidden === true && at["aria-expanded"] === "false", "check C: a second tap with nothing written closes it again");
    N.impNb(0); N.impEdit({ dataset: { impNote: "0" }, value: "with <b>top</b> handle" });
    ok(rows[0].note === "with <b>top</b> handle" && at["aria-pressed"] === "true", "check C: typing a note marks the button as holding one");
    N.impNb(0); ok(f.hidden === false && at["aria-expanded"] === "true", "check C: a field with a note written in it stays open");
  } finally { global.document.getElementById = gid; global.document.querySelector = qs; }
  h = N.impRowHtml(rows[0]);
  ok(!/id="impN0"[^>]*hidden/.test(h) && /aria-expanded="true" aria-controls="impN0" aria-pressed="true"/.test(h) && /value="with &lt;b&gt;top&lt;\/b&gt; handle"/.test(h) && !/<b>top/.test(h), "check C: a row drawn again with a note shows the field and a pressed button; the note escaped");
  ok(!/<9000>/.test(N.impRowHtml(rows[1])) && /aria-label="Note for “Zqx Wibble &lt;9000&gt;”"/.test(N.impRowHtml(rows[1])), "check C: the button's label escapes the list's words");
  const st = { i: 7, raw: "ND set", qty: 2, note: "", on: true, set: { name: "Zq ND", gs: [], on: [] } };
  ok(/<span class="imp-sub"><span class="imp-ctl"><button class="btn sm icon-btn imp-nb"[^>]*data-i="7"[^]*?<span class="stepper sm">[^]*?<\/span><\/span><\/span><input class="imp-note"/.test(N.impRowHtml(st)) && /id="impN7"[^>]*hidden>/.test(N.impRowHtml(st)) && /^<label class="ck-row imp-row imp-set"><span class="imp-o"/.test(N.impRowHtml(st)), "check C: a set row has the Note button and its count together (imp-ctl) where the spacer was; its list words stay at the top");
  h = N.impRowHtml(rows[2]);
  ok(/^<label class="ck-row imp-row"><input type="checkbox"/.test(h) && /<span class="imp-sub"><span class="imp-o" dir="auto">“Easyrig”[^]*?<\/span><span class="imp-ctl"><button class="btn sm icon-btn imp-split"[^]*?<span>Split<\/span><\/button><button class="btn sm icon-btn imp-nb"[^]*?<span class="stepper sm">[^]*?<\/span><\/span><\/span><input class="imp-note"/.test(h), "check C: a row's second line: the list's words, then Split, Note and the count together (imp-ctl); the note field last");
  modals.length = 0; N.impReview(); const m = modals.join("");
  ok(/<div class="ck-list"><button class="imp-fold"[^]*?<div class="imp-found" id="impFound" hidden>[^]*?<\/label><\/div><div class="imp-grp imp-chk"><div class="ck-h">To check<\/div><label class="ck-row imp-row/.test(m) && !/imp-ok/.test(m), "check C: the fold and Found stay outside the blocks (no frame on a frame), then To check in its own block");
  ok(/<div class="sheet ck-sheet imp-sheet imp-review"><div class="au-head"><div class="imp-tt"><h3 class="plain">Check the import<\/h3><p class="hint" id="impSay">[^<]+<\/p><\/div><span class="grow"><\/span>/.test(m), "check C: the check is a full-screen sheet (imp-review), its count under the title in the head (imp-tt)");
  ok(/^<div class="au-head"><h3 class="plain">Import a list<\/h3><button class="au-x"/.test(N.impHead("Import a list")), "check C: the other sheets' heads are as they were");
  ok(/<div class="imp-grp imp-none"><div class="ck-h">Not in Utopia(?:'|&#39;)s catalog: typed in, under Other<\/div><label class="ck-row imp-row/.test(m) && !/cv-grp/.test(m), "check C: Not in the catalog in its own block; no copy classes in an import");
  N.setImp(null);
}
// the check, full screen (Ofir 23.12, option C): import's and copy's review a full page, groups as blocks, Split and Note as icons
{
  ok(/:root \.modal:has\(\.imp-review\) > \.modal-card \{ position: fixed; inset: 0;/.test(builtHtml), "the check: a full-screen page (option C)");
  ok(/:root \.imp-review \.imp-grp \{ background: var\(--surface\);[^}]*border-top: 4px solid/.test(builtHtml) && /:root \.imp-review \.imp-grp:is\(\.imp-chk, \.cv-sim\) \{ border-top-color: var\(--comp\); \}/.test(builtHtml), "the check: each group a block with its colour bar, in import and copy");
  ok(/:root \.imp-review \.imp-ctl > :is\(\.imp-split, \.imp-nb\) > span \{ display: none; \}/.test(builtHtml) && /:root \.imp-review \.imp-row \.imp-sub > \.imp-o \{ flex: 1 1 9em;[^}]*word-break: normal; \}/.test(builtHtml), "the check: Split and Note as icons; the list's words never broken mid-word");
}
// the start page, option B (Ofir 23.12, via ACC Boss): each production a block with its rental house's colour on top; a long press
// selects (the menu it opened is gone); the selection's bar holds what the menu did
{
  const keep = A.app.productions.slice(), sel0 = A.app.sel, mk = (n, h) => A.newProduction({ name: n, houseId: h });
  const ps = ["utopia", "fitussi", "different", "ag", "glikson"].map(h => mk("P " + h, h)), odd = mk("P odd", "no-such-house"), none = mk("P none", "x"); delete none.houseId;
  A.app.productions.splice(0, A.app.productions.length, ...ps, odd, none); A.app.sel = null;
  let h = A.viewHome();
  const hcOf = n => (h.match(new RegExp(`data-id="${n.id}" style="--hc:([^"]*)"`)) || [])[1];
  ok(ps.every(p => hcOf(p) === `var(--house-${p.houseId})`), "home B: each production's bar is its own rental house's colour (Utopia, Fitussi, Diff-e-rent, AG, Glikson)");
  ok(hcOf(odd) === "var(--field-line)" && hcOf(none) === "var(--field-line)", "home B: a list whose house is unknown or missing gets the neutral colour, never another house's");
  ok(!/prodMenu|Select several/.test(js) && /if \(el\.dataset\.lp === "prod"\) selStart\(el, el\.dataset\.pid \|\| el\.dataset\.id\);/.test(js), "home: a long press starts selecting with that production; the old menu and Select several are gone");
  ok(!/sel-dock/.test(h) && /class="btn primary" type="button" data-act="new">\+ Create list</.test(h) && /class="hint lp-hint">Press and hold a production to select it/.test(h), "home at rest: no bar; + Create list; the hint says what a long press does");
  A.app.sel = new Set([ps[2].id]); h = A.viewHome();
  const acts = () => [...h.matchAll(/<button class="btn sel-b[^"]*" type="button" data-act="([a-z-]+)"[^>]*?( disabled)?>/g)].map(m => m[1] + (m[2] ? "-" : "+")).join(" ");
  ok(acts() === "pm-edit+ sel-dup+ pm-savelist+ sel-arch+ sel-del+" && /data-act="sel-cancel">Cancel</.test(h) && /<b class="num">1<\/b> selected/.test(h), "the bar, one selected: Edit details, Duplicate, Save as a list, Move to Archive, Delete, and Cancel");
  ok(/class="pad home-sel"/.test(h) && /class="home-shorts"/.test(h) && /data-act="new" tabindex="-1" aria-hidden="true">\+ Create list<\/button><span class="hint sel-hint">Tap to select<\/span>/.test(h) && /class="pc-mark" aria-hidden="true"><i>✓<\/i>/.test(h),
    "selecting: nothing goes away (the tools dim), + Create list keeps its place unseen under the hint, the mark sits in the chevron's box");
  A.app.sel = new Set([ps[0].id, ps[3].id]); h = A.viewHome();
  ok(acts() === "pm-edit- sel-dup+ pm-savelist- sel-arch+ sel-del+", "the bar, several: Duplicate, Archive, Delete; Edit details and Save as a list dimmed in place, never removed");
  ps[0].arch = "on"; A.app.sel = new Set([ps[0].id]); h = A.viewHome(true);
  ok(/aria-label="Restore from Archive"[^>]*><svg[^]*?<span>Restore<\/span>/.test(h) && /class="pad home-sel archive-sel"/.test(h), "the Archive selects too, its bar restoring from the Archive");
  ok(/case "sel-arch": \{[^]*?undoable\(to === "on" \? "Archived" : "Restored"/.test(js) && /deleteProductions\(ids\); app\.sel = null; rerenderKeepScroll\(\); buzz\("hold"\); undoable\("Deleted", what, und\);/.test(js), "archiving several, and the drop on the trash, both with Undo");
  ok(/:root \.prod-list\.home-list \.prod-card, :root \.prod-list\.home-list > li:last-child \.prod-card \{ border: 0; border-top: 4px solid var\(--hc, var\(--field-line\)\);/.test(builtHtml)
    && /@media \(prefers-reduced-motion: reduce\) \{ \.sel-in \.pc-mark i, \.sel-in \+ \.sel-dock, \.hd-ghost > \.prod-card \{ animation: none; \}/.test(builtHtml), "home B's blocks in CSS; with less motion asked for, nothing animates");
  ps[0].arch = undefined; A.app.sel = sel0; A.app.productions.splice(0, A.app.productions.length, ...keep);
}
// the check's rows, option B (Ofir 23.12, via ACC Boss): an inset divider in the accent between two rows, and one rhythm of 12 in each
// row (the divider -> its first line = between its lines = its last line -> the next); the review only, Add Gear and the Camera List keep theirs
{
  ok(/:root \.imp-review \.imp-row \{ border-top: 0; padding-block: 12px; row-gap: 12px; \}/.test(builtHtml) && /:root \.imp-review \.imp-row \+ \.imp-row \{ padding-top: calc\(12px \+ 1\.5px\); \}/.test(builtHtml)
    && /:root \.imp-review \.imp-row \.imp-sub \{ row-gap: 12px; \}/.test(builtHtml) && /:root \.imp-review \.imp-grp > \.ck-h \{ padding: 12px 12px 0; \}/.test(builtHtml), "the check's rows: one rhythm of 12, the divider's 1.5px not taken from it");
  ok(/:root \.imp-review \.imp-row \+ \.imp-row::before \{ content: ""; position: absolute; top: 0; inset-inline: 12px; height: 1\.5px;[^}]*background: var\(--accent\);/.test(builtHtml), "the check's rows: an inset divider in the accent, the colour of the row's icon buttons");
  ok(!/(^|[\s,}])(\.cat-body|#tree|#listSecs)[^{]*\.imp-row/.test(builtHtml), "the check's divider stays in the review: Add Gear and the Camera List untouched");
}
// Find a lens, the whole matching block in the middle (Ofir 23.12, via ACC Boss; extends the centring above): all the lenses at the ruler's
// focal length, from the first one's top to the last one's bottom, centred in the list's view; taller than the view, it starts at its top;
// room before and after the list (half the view, only ever grown) lets the ends come to the middle. Measured in layout_check (lfmid)
{
  ok(/x\.dataset\.hit === String\(mm\)\), bs = \(hs\.length \? hs : \[r\]\)/.test(builtHtml) && /h > v\.bot - v\.top \? top - v\.top : top \+ h \/ 2 - \(v\.top \+ v\.bot\) \/ 2/.test(builtHtml), "Find a lens: the matching block's middle goes to the list's middle; a taller block starts at its top");
  ok(/if \(need > \(lf\.room \|\| 0\)\) lf\.room = need;/.test(builtHtml) && /:root \.lf-list \{ margin-block: var\(--lf-room, 0px\); \}/.test(builtHtml), "Find a lens: room around the list so the ends come to the middle too, only ever grown (nothing moves as the ruler does)");
  ok(/behavior: smooth && !lfCalm\(\) \? "smooth" : "auto"/.test(builtHtml), "Find a lens: the list glides there, unless less motion is asked");
}
{ // front vs screw-in thread: each figure filed as what it is; a front is always wider than its thread (Data Research 23.12, after Ofir's SP3 question)
  const FD = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "catalog", "front", "front_data.json"), "utf8")), bad = [];
  for (const [k, v] of Object.entries(FD)) for (const [f, t] of Object.entries(v.ft || {})) { const d = (v.fd || {})[f]; if (/^\d+$/.test(t) && /^\d+$/.test(d || "") && !(+d - +t >= 3 && +d - +t <= 20)) bad.push(`${k} ${f}: front ${d}, thread ${t}`); }
  ok(!bad.length, "every lens with a front and a thread has the front 3–20 mm wider (a thread filed as a front, or a barrel figure as a front, fails)" + (bad.length ? ": " + bad.join("; ") : "")); }
// the front shown (Ofir 23.12, via ACC Boss: "the thread is the only figure that matters"): a lens with a screw-in thread shows the thread
// (Thread 58, the lenses that differ on lines of their own), never its Ø; a lens with no thread ("none", or none known) its front Ø exactly as before
{
  const L = (name, lens, sub) => { const it = { name, lens }; return [it, A.lensSpec(it, sub)]; }, chip = it => (A.specsHtml(it, "", {}).match(/<span class="fd[^"]*"[^>]*>([^<]*)</) || [])[1] || "";
  const [sp3] = L("Cooke SP3 Full-Frame 6-Lens Prime Set", { set: true, focals: "18, 25, 32, 50, 75, 100mm", count: 6, stop: "T2.4", coverage: "FF" }, "sets");
  const [s100] = L("Thypoch Simera-C 100mm T1.9 FF E-Mount", { focals: "100mm", stop: "T1.9", coverage: "FF" }, "primes");
  const [fe14] = L("Sony FE 14mm f/1.8 FF GM E-Mount", { focals: "14mm", stop: "f/1.8", coverage: "FF" }, "primes");
  const [sig25] = L("ARRI Signature Prime T1.8/25mm LPL-Mount", { focals: "25mm", stop: "T1.8", coverage: "FF" }, "primes");
  const [sig15] = L("ARRI Signature Prime T1.8/15mm LPL-Mount", { focals: "15mm", stop: "T1.8", coverage: "FF" }, "primes");
  ok(chip(sp3) === "Thread 58–77" && !/Ø/.test(A.specsHtml(sp3, "", {})), "Cooke SP3: the thread (58, 77 on the 18 and 100), never its Ø 64/82");
  ok(chip(s100) === "Thread 67", "Thypoch Simera-C 100: its thread shows (Thread 67); it had no front row before");
  ok(chip(fe14) === "Rear filter", "Sony FE 14 GM: a rear sheet filter says so");
  ok(chip(sig25) === "Ø114" && chip(sig15) === "Ø156 · 6x6 matte box / adapter", "a lens with no thread: its front Ø exactly as before, with the matte box note");
  const bad = [];
  for (const [id, e] of A.ITEM) { if (!e.it.lens) continue; const sp = A.lensSpec(e.it, e.s.id); if (!sp) continue; const t = A.lensThread(e.it, sp), f = A.lensFront(e.it, sp);
    const ts = t ? (t.one ? [t.one] : Object.values(t.per || {})) : [], hasT = ts.some(v => v && v !== "none"), c = chip(e.it);
    if (hasT ? !/^(Thread \d|Rear filter)/.test(c) || /Ø/.test(c) : f && !/^Ø\d/.test(c)) bad.push(`${id}: "${c}"`); }
  ok(!bad.length, "every lens in every house: one with a screw-in thread shows the thread and never its Ø; one without shows its Ø" + (bad.length ? ": " + bad.slice(0, 8).join("; ") : ""));
  // Ofir 23.12: the whole set alike, its figure on its own row (B: "Filter thread 58 mm", "Front diameter 95 mm"); figures that differ, a row in Lens by lens (C)
  const lt = it => A.specsHtml(it, "", {});
  ok(!/r-fd/.test(lt(sp3)), "the Add Gear line keeps its table as it was (the chip says Thread 58–77)");
  ok(/\[fd \? fd\.label : "", fd \? frontDd\(fd\) : ""\]/.test(builtHtml) && /perTableHtml\(per, null, fd\)/.test(builtHtml),
    "Find a lens's card: the front row from frontDd, and Lens by lens given the figures (the old finder's card is gone, 29.12)");
  ok(/const frontDd = fd => fd\.same \? fdVal\(fd\.one \|\| Object\.values\(fd\.per\)\[0\]\) : "Lens by lens, below";/.test(builtHtml) && /label: "Filter thread"/.test(builtHtml)
    && /const fdVal = g => g\.t \? \(g\.t === "rear" \? "Rear filter" : `\$\{g\.t\} mm`\) : `\$\{g\.d\} mm`;/.test(builtHtml), "a set all alike: Filter thread 58 mm (or Front diameter 95 mm); figures that differ: Lens by lens, below");
  ok(/fr = !!\(fd && fd\.per && !fd\.same\)/.test(builtHtml) && /if \(fr\) out \+= line\("fd", fd\.kind === "t" \? "THREAD" : "Ø", x => fd\.cellOf\(x\.f\)\);/.test(builtHtml)
    && /:root \.lt\.x-fd > \.r-cf \{ border-bottom: 0; \}/.test(builtHtml), "Lens by lens: a THREAD row (or Ø, in a set with no thread) only where the set's figures differ; its closing line under it");
  ok(/fd: x\.fd && x\.fd\.per \? x\.fd\.at\(f\) : ""/.test(builtHtml) && /esc\(x\.fd\.same \? x\.fd\.kind === "t" \? x\.fd\.at\(x\.sp\.per \? x\.sp\.per\[0\]\.f : null\) : x\.fd\.words : "lens by lens below"\)/.test(builtHtml),
    "Compare: a set all alike shows its figure, one whose figures differ says lens by lens below; lens by lens shows each one (Thread 77, Ø114)");
}
{ // the house picker (Ofir 23.12, via ACC Boss): each colour dot in line with the dots above and below it; the house alone on the last row centred
  A.app.browseP = { id: "browse", browse: true, name: "", houseId: "different", items: {} }; A.app.view = "browse"; const br = A.viewBrowse();
  const btn = id => (br.match(new RegExp(`<button[^>]*data-house="${id}".*?</button>`)) || [""])[0], sz = id => [...btn(id).matchAll(/<span class="hz-sz" aria-hidden="true">([^<]*)<\/span>/g)].map(m => m[1]);
  ok(/<span class="hz-nm"><span>Utopia<\/span>/.test(btn("utopia")) && sz("utopia").join() === "Utopia,Diff-e-rent" && sz("different").join() === "Utopia,Diff-e-rent" && sz("fitussi").join() === "Fitussi,AG" && sz("ag").join() === "Fitussi,AG",
    "each name's cell holds every name of its column unseen, so the dots of a column line up");
  ok(sz("glikson").join() === "Glikson", "the house alone on the last row: only its own name, centred on its own");
  ok(/\.house-seg \.hz-sz \{ visibility: hidden; font-weight: 600; \}/.test(builtHtml) && /\.house-seg \.hz-nm > \* \{ grid-area: 1 \/ 1; white-space: nowrap; \}/.test(builtHtml), "the unseen names stack in one cell, in the pressed weight, so pressing moves nothing");
  ok(/data-act="browse" data-house="different" aria-pressed="true"/.test(br), "the house picker still says which house is on");
  A.app.view = "home"; }
{ // the house picker (Ofir 23.12, via ACC Boss): the pressed house's border, ring and name in that house's colour, not the app's cyan
  ok(/:root \.house-seg > button\[data-house\]\[aria-pressed="true"\] \{ border-color: var\(--hc\); box-shadow: inset 0 0 0 1px var\(--hc\); color: var\(--hci, var\(--hc\)\); \}/.test(builtHtml), "the pressed house button in Catalogs and Favorites: border and ring in the house's colour, its name in the house's ink");
  A.app.browseP = { id: "browse", browse: true, name: "", houseId: "glikson", items: {} }; A.app.view = "browse";
  ok(/data-house="glikson" aria-pressed="true" style="--hc:var\(--house-glikson, var\(--accent\)\)"/.test(A.viewBrowse()), "each house button carries its own colour (--hc)");
  A.app.view = "home"; }
{ // the rental houses' colours, Ofir's own (23.12, via ACC Boss); text in a house's colour uses its ink, 4.5:1 or more everywhere it sits
  const tok = (blk, n) => { const m = blk.match(new RegExp(`--house-${n}: (#[0-9a-f]{6})`)); return m && m[1]; };
  const rootBlk = builtHtml.slice(builtHtml.indexOf(":root {"), builtHtml.indexOf(':root[data-theme="dark"] {')), darkBlk = builtHtml.slice(builtHtml.indexOf(':root[data-theme="dark"] {'));
  const OFIR = { utopia: ["#cd4e0a", "#f89763"], fitussi: ["#7e3af2", "#c3a4f9"], different: ["#ed5ea6", "#f6b1d4"], ag: ["#1d4fd7", "#8fa9f0"], glikson: ["#d60024", "#ff7a91"] };
  ok(Object.entries(OFIR).every(([h, [l, d]]) => tok(rootBlk, h) === l && tok(darkBlk, h) === d), "the five house colours are Ofir's, light and dark, exactly");
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), toH = a => "#" + a.map(v => Math.round(v).toString(16).padStart(2, "0")).join(""), mix = (a, b, p) => toH(hx(a).map((v, i) => v * (1 - p) + hx(b)[i] * p));
  const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, lum = h => { const [r, g, b] = hx(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bad = [];
  for (const [h, [l, d]] of Object.entries(OFIR)) {
    const ink = tok(rootBlk, h + "-ink"); if (!ink) { bad.push(h + ": no light ink"); continue; }
    // light: --surface (#fff), --bg (#f6fafb), the pressed house's tint, New production's background (its own ink, --sf-ink, sits on the 15% tint)
    const fbg = mix("#f8f7f4", l, 0.07), lb = { surface: "#ffffff", bg: "#f6fafb", pressed: mix("#ffffff", l, 0.10), form: fbg, formTint: mix(fbg, l, 0.10) };
    for (const [k, b] of Object.entries(lb)) if (cr(ink, b) < 4.5) bad.push(`${h} light ink ${ink} on ${k} ${cr(ink, b).toFixed(2)}`);
    if (cr("#ffffff", ink) < 4.5) bad.push(`${h}: white on its ink ${cr("#ffffff", ink).toFixed(2)} (New production's buttons)`);
    const sf = mix(ink, "#000000", 0.15); if (cr(sf, mix(fbg, l, 0.15)) < 4.5) bad.push(`${h}: --sf-ink ${cr(sf, mix(fbg, l, 0.15)).toFixed(2)}`);
    if (cr(l, "#ffffff") < 3) bad.push(`${h}: its colour under 3:1 for bars and rings`);
    // dark: the colour itself is the ink, on --surface (measured #272e39), --bg (#0e1215), the pressed tint and New production's background
    if (!darkBlk.includes(`--house-${h}-ink: var(--house-${h})`)) bad.push(h + ": dark ink is not its colour");
    const db = { surface: "#272e39", bg: "#0e1215", pressed: mix("#272e39", d, 0.10), form: mix("#0f0f14", d, 0.09) };
    for (const [k, b] of Object.entries(db)) if (cr(d, b) < 4.5) bad.push(`${h} dark ${d} on ${k} ${cr(d, b).toFixed(2)}`);
    if (!builtHtml.includes(`:is([data-house="${h}"], [style*="--house-${h}"]):not(html), html[data-house="${h}"] body.form-on { --hci: var(--house-${h}-ink); }`)) bad.push(h + ": no ink mapping"); }
  ok(!bad.length, "every house's text ink is 4.5:1 or more on --surface and --bg (and the pressed and New production backgrounds) in both themes; its colour 3:1 for bars" + (bad.length ? ": " + bad.join("; ") : ""));
  const css = builtHtml.slice(0, builtHtml.indexOf("</style>"));
  ok(!/[^-]color: var\(--hc[,)]/.test(css), "no text in a bare house colour: text uses var(--hci, var(--hc))");
  ok(/html\[data-house\] body\.form-on \{ --accent: var\(--hci, var\(--hc\)\);/.test(css) && /--sf-ink: color-mix\(in srgb, var\(--hci, var\(--hc\)\) 85%, #000\);/.test(css), "New production's house theme: its accent and text ink from the house's ink");
}

// Add Gear edit mode: "+ New item in <folder>" in every folder, the house's own too; the item stays there (Ofir 23.12, ACC Boss ruling)
{ const D = A.houseById("different"), keep = JSON.stringify((A.app.settings.catalog || {}).different || null);
  const hasHouseFolder = x => x.items && A.groupItems(x.items, x).some(([g, its]) => g && its.some(it => !it.own)) && !A.isFlat(D, x);
  const s = [...D._subs.values()].find(x => x.groupBy && hasHouseFolder(x)) || [...D._subs.values()].find(hasHouseFolder);   // a folder the house made (Diffusers › Black Pro-Mist)
  const [g] = A.groupItems(s.items, s).find(([g, its]) => g && its.some(it => !it.own)), kB = s.key + "/" + g, cid = s.key.split("/")[0];
  const p = A.newProduction({ name: "Fold", houseId: "different" }); A.app.productions.push(p); A.app.pid = p.id; A.app.view = "production";
  Object.assign(A.app, { editCat: true, cat: cid, q: "" }); A.app.open.add(cid); A.app.open.add(s.key); A.app.open.add(kB);
  const t = A.treeHtml(p, D); A.app.editCat = false; A.app.cat = "all";
  ok(t.includes(`data-act="new-item" data-k="${kB.replace(/"/g, "&quot;")}"`), `edit mode: a house folder (${s.name} › ${g}) has its own + New item`);
  modals.length = 0; A.catEditDialog(D, null, kB); const dlg = modals.pop() || "";
  const sel = ((dlg.match(/<select id="ci-g"[^>]*>([^]*?)<\/select>/) || [])[1] || "").match(/value="([^"]*)" selected/);
  ok(sel && sel[1] === g, `New item in a house folder: the dialog opens on that folder (${sel && sel[1]})`);
  const id = A.createOwnItem(D, { name: "Zqxv Folder Thing", brand: "Zqxv", s: s.key, g });
  const inG = () => { const e = A.ITEM.get(id); return !!e && e.s.key === s.key && A.grpOf(e.it, e.s) === g; };
  ok(inG(), "saved: the new item sits in the house folder");
  A.app.settings = JSON.parse(JSON.stringify(A.app.settings)); A.applyCatalog();
  ok(inG(), "after a reload (or a sync of the settings to another device) it is still in that folder");
  A.setShared({ different: { data: { newItems: [] }, at: "2026-12-23T10:00:00Z" } }); A.applyCatalog();
  ok(inG(), "after the house's shared catalog refreshes it is still in that folder");
  A.saveCatItem(D, id, { name: "Zqxv Folder Thing 2", brand: "Zqxv", s: s.key, g });
  ok(inG() && A.ITEM.get(id).it.name === "Zqxv Folder Thing 2", "editing it keeps it in the house folder");
  A.deleteOwnItem(D, id); ok(!A.ITEM.get(id), "deleting it works the same");
  A.setShared({}); A.app.settings.catalog.different = JSON.parse(keep); if (!A.app.settings.catalog.different) delete A.app.settings.catalog.different; A.applyCatalog(); A.app.view = "home"; }

// Add Gear edit mode, the end of an open block (Ofir 24.12, option B via ACC Boss): one "+" with the folder's name beside it, and a
// floating menu with New item / New folder in that folder, at the category, the subcategory and the folder, three deep
{ const D = A.houseById("different"), p = A.newProduction({ name: "Plus", houseId: "different" }); A.app.productions.push(p); A.app.pid = p.id; A.app.view = "production";
  const was = new Set(A.app.open); Object.assign(A.app, { editCat: true, cat: "filters", q: "" });
  ["filters", "filters/diffusers", "filters/diffusers/Black Pro-Mist"].forEach(k => A.app.open.add(k));
  const t = A.treeHtml(p, D), c = D.categories.find(x => x.id === "filters");
  const row = nm => { const i = t.indexOf(`aria-label="Add to ${nm}"`); return i < 0 ? "" : t.slice(t.lastIndexOf("<", t.lastIndexOf("add-plus", i)), t.indexOf("</div>", t.indexOf('role="menu"', i)) + 6); };
  for (const [nm, ki, kf] of [["Black Pro-Mist", "filters/diffusers/Black Pro-Mist", "filters/diffusers/Black Pro-Mist"], ["Diffusers", "filters/diffusers", "filters/diffusers"], [c.name, c.direct.key, "filters"]]) {
    const r = row(nm);
    ok(/<button class="btn icon-btn add-pl" type="button" data-act="add-menu" aria-haspopup="menu" aria-expanded="false" aria-label="Add to [^"]+">/.test(r), `edit mode: ${nm} ends in one "+" (the icon role, a menu, its name "Add to ${nm}")`);
    ok(r.includes(`<span class="add-in" aria-hidden="true">in <b>${nm}</b></span>`), `the folder's name beside the "+": in ${nm}`);
    ok(/<div class="add-menu" role="menu" aria-label="Add to [^"]+" hidden>/.test(r) && (r.match(/role="menuitem"/g) || []).length === 2, `${nm}: its menu, drawn hidden, two choices`);
    ok(r.includes(`role="menuitem" data-act="new-item" data-k="${ki}">`) && r.includes(`<span>New item in <b>${nm}</b></span>`), `${nm}: New item in ${nm}, landing in ${ki}`);
    ok(r.includes(`role="menuitem" data-act="new-folder" data-k="${kf}">`) && r.includes(`<span>New folder in <b>${nm}</b></span>`), `${nm}: New folder in ${nm}, landing in ${kf}`);
  }
  ok(!/class="add-head"[^>]*data-act="new-(item|folder)"/.test(t) && (t.match(/data-act="add-menu"/g) || []).length === (t.match(/data-act="new-item"/g) || []).length, "no dashed New item / New folder rows left: one \"+\" for each menu");
  A.app.q = "pro-mist"; ok(!A.treeHtml(p, D).includes('aria-label="Add to Black Pro-Mist"'), "searching: no \"+\" in the folders");
  A.app.editCat = false; A.app.q = ""; ok(!A.treeHtml(p, D).includes('data-act="add-menu"'), "out of edit mode: no \"+\"");
  A.app.open = was; A.app.cat = "all"; A.app.view = "home";
  const css = builtHtml;
  ok(/\.add-menu \{ position: absolute;[^}]*border-radius: var\(--r-ctl\);[^}]*background: var\(--surface\);/.test(css) && /\.add-menu\[hidden\] \{ display: none; \}/.test(css), "the menu floats (pinned to its button, 28.12), in the menus' look, hidden until opened: nothing below it moves");
  ok(/\.add-menu > button \{[^}]*min-height: 44px;/.test(css), "each choice is 44px high");
  ok(/#tree \.add-plus \{[^}]*flex-wrap: nowrap;/.test(css) && /#tree \.add-plus \.add-in \{[^}]*color: var\(--muted\);[^}]*overflow-wrap: anywhere;/.test(css), "the folder's name: quiet ink, info only, a long name wraps beside the \"+\"");
  const src = require("fs").readdirSync(require("path").join(__dirname, "js")).map(f => require("fs").readFileSync(require("path").join(__dirname, "js", f), "utf8")).join("\n");
  ok(/function stepBack\(\) \{\r?\n  if \(typeof addMenuBtn !== "undefined" && addMenuBtn\) \{ addMenuClose\(true\); return; \}/.test(src), "Back closes the menu first, the focus back on the \"+\"");
  ok(/if \(addMenuBtn && !\(e\.target\.closest && e\.target\.closest\("\.add-menu, \[data-act='add-menu'\]"\)\)\) addMenuClose\(\);/.test(src), "a tap anywhere else closes it");
  ok(/e\.key === "Escape"\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); addMenuClose\(true\);/.test(src) && /ArrowDown: i \+ 1, ArrowUp: i - 1, Home: 0, End: its\.length - 1/.test(src), "Escape closes it (focus back on the \"+\"); the arrow keys, Home and End move in it");
  ok(/case "new-item": addMenuClose\(true\); catEditDialog/.test(src) && /case "new-folder": addMenuClose\(true\); folderDialog/.test(src), "a choice closes the menu and opens its dialog, which returns the focus to the \"+\"");
}

// an item's Edit in Add Gear's edit mode: a 44px square pencil (the icon role, the headers' glyph), named "Edit <item>", so the name
// keeps the width the word took (Ofir 24.12, via ACC Boss)
{ const D = A.houseById("different"), p = A.newProduction({ name: "Pen", houseId: "different" }); A.app.productions.push(p); A.app.pid = p.id; A.app.view = "production";
  const was = new Set(A.app.open); Object.assign(A.app, { editCat: true, cat: "filters", q: "" }); ["filters", "filters/diffusers", "filters/diffusers/Black Pro-Mist"].forEach(k => A.app.open.add(k));
  const t = A.treeHtml(p, D); A.app.editCat = false; A.app.open = was; A.app.cat = "all"; A.app.view = "home";
  const rows = t.split('<li class="item edit').slice(1).map(x => x.slice(0, x.indexOf("</li>"))), pens = rows.map(x => (x.match(/<span class="cap"><button class="btn icon-btn ed-pen" type="button" data-act="cat-edit" data-id="[^"]+" aria-label="Edit ([^"]+)"><svg[^]*?<\/button><\/span>/) || [])[1]);
  ok(rows.length > 5 && pens.every(Boolean), `edit mode: every item's Edit is the pencil alone in the row's end column (${rows.length} rows)`);
  ok(pens.some(n => /Black Pro-Mist/.test(n)) && rows.every((x, i) => x.includes(`<span class="nm">`) && pens[i]), "named Edit <item name>");
  ok(!rows.some(x => />Edit<\/button>/.test(x)), "no word Edit in the rows");
  ok(/:root :is\(#tree li\.item\.edit, #listSecs li\.line\.edit > \.l-g2\) > \.cap \{ position: relative; inset: auto; width: auto; height: auto; display: flex; align-items: center; justify-content: flex-end; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; \}/.test(builtHtml), "the end column in edit mode: the pencil alone, no tinted block (Ofir 24.12; the pencil bare since 29.12)");
}

// one grip and one edit mode for Add Gear and the Camera List (Ofir 24.12, via ACC Boss): the grip is three dots on a tab of the
// category's colour at the row's start, drag works from it at any time in the Camera List; the pencil in each screen's bar turns edit
// mode on, and only there: the line's editor (in its end-cap, like Add Gear's), a section's ✎, Clear list (in Copy's place)
{ const src = require("fs").readdirSync(require("path").join(__dirname, "js")).map(f => require("fs").readFileSync(require("path").join(__dirname, "js", f), "utf8")).join("\n");
  const q = A.newProduction({ name: "Grip", houseId: "utopia" }); A.app.productions.push(q); let n = 0; for (const [id, e] of A.ITEM) if (e.h.id === "utopia" && e.c.id === "camera") { A.setQty(q, id, 1); if (++n === 2) break; }
  A.addCustomSection && A.addCustomSection(q, "Rig");
  A.app.pid = q.id; A.app.view = "production"; A.app.tab = "list"; A.app.editList = false; const first = Object.keys(q.items)[0]; A.app.editing = first;
  const v = A.viewProduction(), lis = v.split('<li class="line').slice(1).map(x => x.slice(0, x.indexOf("</li>")));
  ok(lis.length >= 2 && lis.every(x => !/class="handle"/.test(x)) && !/data-drag="sec"/.test(v), "outside edit mode no grip: a line and a section can't be dragged (Ofir 24.12: drag is part of edit mode)");
  ok(lis.every(x => /class="nm-col">[^]*?<span class="tools"><button class="star"/.test(x) && /class="l-right"><span class="l-bottom">[^]*?class="stepper/.test(x) && !/data-act="edit-line"/.test(x) && !/class="cap"/.test(x)), "outside edit mode a line has its favorite, product page and counter, and no Edit");
  ok(!/class="editor"/.test(v), "outside edit mode no line's editor opens, even if one was being edited");
  const lt0 = v.indexOf('<div class="list-tools'), bar = v.slice(lt0, v.indexOf('data-act="sb-cancel"', lt0) + 30), menu = bar.slice(bar.indexOf('<div class="add-menu lt-menu"'));
  ok(/class="list-tools lt-one sbar" data-keep="tools" style="--sbn: 2"/.test(bar) && /<button class="btn icon-btn lt-ico lt-slot lt-more" type="button" data-act="add-menu" aria-haspopup="menu" aria-expanded="false"/.test(bar) && /<div class="add-menu lt-menu" role="menu" aria-label="The list" hidden>/.test(bar) && !/class="ed-tools"/.test(v), "the Camera List's bar (Ofir 25.12): [search][Open all][⋯]; ⋯ opens a menu drawn hidden beside it; no tools line");
  ok(["<label class=\"search", 'data-act="sec-all"', 'data-act="add-menu"', 'class="add-menu lt-menu"', 'data-act="sb-cancel"'].map(x => bar.indexOf(x)).every((x, i, a) => x >= 0 && (!i || x > a[i - 1])) && (bar.match(/class="btn icon-btn lt-ico/g) || []).length === 2 && !/<button class="btn icon-btn[^"]*"[^>]*data-act="(cpf-open|list-save|reset-gear|list-editmode)"/.test(bar), "the bar's slots: [search][Open all][⋯] then Cancel; Copy, Save, Clear and Edit only in the menu");
  ok(['data-act="list-editmode" aria-pressed="false"><span>Edit</span>', 'data-act="cpf-open"><span>Copy to/from</span>', 'data-act="list-save" aria-label="Save as a list in Favorites"><span>Save as a list</span>', '<hr aria-hidden="true">', '<button class="danger" type="button" role="menuitem" data-act="reset-gear" id="resetBtn"><span>Clear list</span>'].map(x => menu.indexOf(x)).every((x, i, a) => x >= 0 && (!i || x > a[i - 1])) && (menu.match(/role="menuitem"/g) || []).length === 4, "the menu: Edit, Copy to/from (Ofir's name), Save as a list, then apart Clear list in red; a word then its icon in each row");
  A.app.editList = true; const w = A.viewProduction(), elis = w.split('<li class="line').slice(1).map(x => x.slice(0, x.indexOf("</li>")));
  ok(elis.length >= 2 && elis.every(x => /^ edit"/.test(x) && /<span class="cap"><button class="btn icon-btn ed-pen" type="button" data-act="edit-line" data-id="[^"]+" aria-label="Edit [^"]+"/.test(x) && !/class="star"|class="ext"/.test(x) && !/data-act="[lc](inc|dec)"/.test(x) && (!/class="stepper/.test(x) || /class="l-right ctl-ghost" aria-hidden="true" inert>/.test(x))), "edit mode: every line's end column holds only Edit, no product page (Ofir 24.12), as in Add Gear; the counter's place kept unseen and without its actions (25.12)");
  ok(/class="editor"/.test(w) && (w.match(/class="editor"/g) || []).length === 1, "edit mode: the line being edited shows its editor (name, sub-items, note, Remove, Duplicate)");
  const wbar = w.slice(w.indexOf('<div class="list-tools'), w.indexOf('</div>', w.indexOf('<div class="list-tools'))), tl = w.slice(w.indexOf('<div class="ed-tools">'), w.indexOf("</div>", w.indexOf('data-act="reset-gear"')));
  ok(/<button class="btn icon-btn lt-ico lt-slot primary" type="button" data-act="list-editmode" aria-pressed="true" aria-label="Done editing the list" title="Done"><svg[^>]*><path d="M5 12\.5l4\.5 4\.5L19 7\.5"\/><\/svg><\/button><button class="sb-cancel"/.test(w) && !/data-act="add-menu"/.test(wbar) && (wbar.match(/class="btn icon-btn lt-ico/g) || []).length === 2 && !/class="ed-tools"/.test(w), "edit mode: a filled ✓ (Done) in ⋯'s place, to leave in one tap; no menu; no tools line");
  ok(elis.every(x => /^ edit"[^>]*><button class="handle" type="button" data-drag="line"[^>]*><\/button>\s*<div class="l-grid l-g2"><span class="gr-tab" aria-hidden="true"><i><\/i><i><\/i><i><\/i><\/span>/.test(x)) && /data-drag="sec"/.test(w), "edit mode: every line and section takes the grip; a line's lines sit in its own part, in its middle");
  { A.app.editList = false; const eq = A.newProduction({ name: "Empty", houseId: "utopia" }); A.app.productions.push(eq); A.app.pid = eq.id; const ev = A.viewProduction(); A.app.pid = q.id;
    ok(/class="es-acts"><button class="btn primary" type="button" data-act="tab" data-tab="add">Add Gear<\/button><button class="btn" type="button" data-act="cpf-open">/.test(ev), "an empty list: Copy a list… beside Add Gear, outside edit mode too"); A.app.editList = true; }
  ok(/case "list-editmode": edToggle\("editList"\); break;/.test(src) && /case "cat-editmode": edToggle\("editCat"\); break;/.test(src) && /function edToggle\(flag\) \{[^]*?if \(flag === "editList" && !app\.editList\) app\.editing = null; rerenderAnchored\(\);[^]*?matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\) \{ flip\(\); return; \}[^]*?B\.classList\.add\("ed-out"\);[^]*?, 120\);/.test(src), "both pencils (M3): the old mode's controls go (120ms), then the page is drawn anchored on the top row and the new ones come; leaving closes a line's editor; reduced motion at once");
  ok(/\$\{s\.custom && ed \? `<button class="iconbtn pen" type="button" data-act="rename-sec"/.test(src), "a section's ✎ only in edit mode");
  A.app.editList = false; A.app.editing = null; A.app.view = "home";
  // Add Gear: the same grip on every row and heading of edit mode
  const D = A.houseById("different"), p = A.newProduction({ name: "G2", houseId: "different" }); A.app.productions.push(p); A.app.pid = p.id;
  const was = new Set(A.app.open); Object.assign(A.app, { editCat: true, cat: "filters", q: "" }); ["filters", "filters/diffusers", "filters/diffusers/Black Pro-Mist"].forEach(k => A.app.open.add(k));
  const t = A.treeHtml(p, D); A.app.editCat = false; A.app.open = was; A.app.cat = "all";
  const tabs = (t.match(/<button class="handle" type="button" data-drag="(cat|cgrp|csub|ccat|cmfr)"[^>]*><span class="gr-tab" aria-hidden="true"><i><\/i><i><\/i><i><\/i><\/span><\/button>/g) || []).length;
  ok(tabs > 10 && !/<button class="handle"[^>]*><svg/.test(t), `Add Gear edit mode: rows and headings take the same grip (${tabs})`);
  ok(/^<div class="ed-tools"><button class="btn sm ed-new" type="button" data-act="new-cat" aria-label="New category"><svg[^]*?<\/svg><span>Category<\/span><\/button><\/div>/.test(t) && !/data-act="chip"|ed-note/.test(t), "Add Gear edit mode: only \"+ Category\" at the top of the list, a small labelled button; no category chips, no hint (Ofir 24.12)");
  { A.app.view = "production"; A.app.tab = "add"; A.app.editCat = true; const av = A.viewProduction(), ab = av.slice(av.indexOf('<div class="bar pad">'), av.indexOf('<div class="pad" id="tree">')); A.app.editCat = false;
    ok(/class="search-row sbar" style="--sbn: 3"/.test(ab) && !/class="chips|ed-note|new-cat/.test(ab) && ab.indexOf('data-act="fin-open"') < ab.indexOf('data-act="tree-all"') && ab.indexOf('data-act="tree-all"') < ab.indexOf('data-act="cat-editmode"') && ab.indexOf('data-act="cat-editmode"') < ab.indexOf('data-act="sb-cancel"'), "Add Gear's bar (S2): [search][Lens][Open all][Edit] then Cancel, nothing else in it in edit mode"); A.app.view = "home"; }
  ok(!/function gripInk|--grip-ink/.test(src + builtHtml), "no dots' ink any more (G1 uses the quiet ink)");
  ok(/:root :is\(#tree, #listSecs\) \.gr-tab \{ position: absolute; left: calc\(var\(--gc\) - var\(--gx, 0px\) - var\(--gw\) \/ 2\); top: 50%; transform: translateY\(-50%\);[^}]*background: var\(--gko\);/.test(builtHtml) && /\.gr-tab > i \{ width: 12px; height: 1\.75px;[^}]*background: var\(--muted\); \}/.test(builtHtml), "G1: three 12px lines in the quiet ink, in the middle of the row's height");
  ok(/details\.brand > ul > li\.item, :root #tree \.mfr-head:not\(\.closed\) ~ li\.item, :root #tree details\.brand > details\.brand > summary, :root #tree details\.brand > ul > \.mfr-head \{ --gc: calc\(var\(--gx\) \+ 4px\); --gw: 16px; --gko: var\(--row-bg\); \}/.test(builtHtml), "on a thin rail the lines sit on it, and the rail breaks around them");
  ok(/:root \.sbar\.open > \.search \{ right: calc\(var\(--sbc, 3\.6em\) \+ 8px\); transition: right 250ms cubic-bezier\(\.32, \.72, 0, 1\); \}/.test(builtHtml) && /:root \.sbar > \.search \{[^}]*transition: right 180ms/.test(builtHtml) && /:root \.sbar\.open > \.btn \{ opacity: 0; visibility: hidden;/.test(builtHtml), "S2: the field stretches over the buttons in 250ms (iOS-like ease-out), folds back in 180ms");
  ok(/function sbarClose\(bar\) \{[^]*?inp\.value = ""; inp\.dispatchEvent\(new Event\("input"[^]*?bar\.classList\.remove\("open"\)/.test(src) && /addEventListener\("focusin", e => \{ const bar = sbarIn\(e\.target\); if \(bar\) \{ holdScroll\(900\); sbarOpen\(bar\); \} \}\)/.test(src) && /addEventListener\("focusout", e => \{ const bar = sbarIn\(e\.target\); if \(bar && !e\.target\.value\.trim\(\)\) bar\.classList\.remove\("open"\); \}\)/.test(src) && /case "sb-cancel":/.test(src), "S2: focus stretches it, Cancel (or Escape) empties and folds it, leaving it empty folds it");
  ok(/@keyframes ed-in \{ from \{ opacity: 0; translate: var\(--edx, 0\) 0; \} \}/.test(builtHtml) && /body\.ed-in [^{]*\.gr-tab[^{]*\{ animation: ed-in 160ms/.test(builtHtml) && /body\.ed-out [^{]*\{ animation: ed-out 120ms/.test(builtHtml) && /@media \(prefers-reduced-motion: reduce\) \{ :root \.sbar > \*/.test(builtHtml), "M3 in the CSS: in 160ms, out 120ms, the grip from the start, the cap from the end; reduced motion still");
  ok(/\.handle\.handle \{ position: absolute;[^}]*width: calc\(var\(--gp, 24px\) - var\(--gx, 0px\)\);[^}]*touch-action: none;/.test(builtHtml), "the grip button: the row's start padding, from the rail to the name");
  ok(/function gripAt\(x, y\)/.test(src) && /addEventListener\("touchstart", e => \{[^]*?if \(gripAt\(t\.clientX, t\.clientY\)\) e\.preventDefault\(\);\s*\}, \{ passive: false \}\)/.test(src) && /const hd = e\.target\.closest\("\[data-drag\]"\) \|\| grip;/.test(src), "the strip: 44px before the name, the page margin included; a swipe there drags, not scrolls");
  ok(/const top = stickyBottom\(\), H = window\.innerHeight;/.test(src), "dragging: the bar at the top (either screen's) bounds the list and its auto-scroll");
  ok(!/To move items, tap ✎ Edit catalog first/.test(src), "outside edit mode a long press does nothing");
  A.app.view = "home"; }
// --- the fix pass on stage 1 (Ofir 24.12, his phone, via ACC Boss): a tap keeps the page where it was; tight end-caps; a row keeps its
//     proportion to its text; Open all closes when anything is open; edit mode's tools line takes the small "+"
{ const src = require("fs").readdirSync(require("path").join(__dirname, "js")).map(f => require("fs").readFileSync(require("path").join(__dirname, "js", f), "utf8")).join("\n");
  const D = A.houseById("utopia"), q = A.newProduction({ name: "Fix", houseId: "utopia" }); A.app.productions.push(q); A.app.pid = q.id;
  const lens = [...A.ITEM].find(([, e]) => e.h.id === "utopia" && e.it.lens && A.specsHtml(e.it, "", {}) && e.it.url)[1].it;
  const r1 = A.rowHtml(q, lens, ""), wasO = new Set(A.app.open); A.app.editCat = true; A.app.cat = "all"; A.app.q = ""; const et = A.treeHtml(q, D); A.app.editCat = false; A.app.open = wasO;
  const at = et.indexOf(`data-row="${lens.id}"`), r2 = at < 0 ? "" : et.slice(et.lastIndexOf("<li", at), et.indexOf("</li>", at));
  ok(/<span class="nm-row"><span class="nm nm-btn"[^]*?<\/span><\/span><span class="tools"><button class="star"[^]*?<a class="ext"/.test(r1) && !/ctl-sp/.test(r1) && /<span class="ctl">/.test(r1), "a row: the name, the favorite and the product page in their own column, Add in the row's end column, no spacers");
  const nm = s => (s.match(/<span class="nm(?: nm-btn)?"[^>]*>([^]*?)<\/span><\/span><span class="tools/) || [])[1];
  ok(nm(r1) && nm(r1) === nm(r2) && /<span class="tools tl-gap" aria-hidden="true"><\/span>/.test(r2) && /<span class="specs">/.test(r2), "edit mode: the same name and details as outside it, an unseen place for the icons, so a row keeps its height");
  ok(/<span class="cap"><button class="btn icon-btn ed-pen"/.test(r2) && !/class="ext"/.test(r2), "edit mode: only Edit in the end column, no product page (Ofir 24.12)");
  for (const [id] of A.ITEM) if (A.ITEM.get(id).h.id === "utopia") { A.setQty(q, id, 1); break; }
  A.app.view = "production"; A.app.tab = "list"; A.app.editList = false; const v1 = A.viewProduction(); A.app.editList = true; const v2 = A.viewProduction(); A.app.editList = false;
  ok(/<span class="nm-col"><span class="nm">[^]*?<\/span><\/span><span class="tools"><button class="star"/.test(v1) && /<span class="l-right"><span class="l-bottom">/.test(v1) && /<span class="nm-col"><span class="nm">[^]*?<\/span><\/span><span class="tools tl-gap" aria-hidden="true"><\/span>/.test(v2), "the Camera List the same: the icons in their own column, the counter at the end; in edit mode their unseen place");
  ok(!/class="ed-tools"/.test(v2) && /data-act="list-editmode" aria-pressed="true"/.test(v2.slice(0, v2.indexOf('id="listSecs"'))), "the Camera List in edit mode: no tools line, Done in the bar");
  // the CSS: one grid, the name beside its control, 44px for a short name, 9 + 9 around; the end-cap 34px high, two icons side by side
  ok(/:root :is\(#tree, \.fav-list\) li\.item \{ --cw: 96px; --tw: 72px; display: grid; grid-template-columns: minmax\(0, 1fr\) var\(--cw\); grid-template-rows: minmax\(44px, auto\);[^}]*padding-block: 9px;/.test(builtHtml) && /:root #listSecs li\.line > \.l-g2 \{ --lw: 96px; --tw: 72px; grid-template-columns: minmax\(0, 1fr\) var\(--lw\); grid-template-rows: minmax\(44px, auto\) auto auto; grid-template-areas: "n r" "m m" "c c";/.test(builtHtml), "a row (B62, Ofir 25.12): the name and one 96px block at its end, 62px for a two-line name, in both screens");
  ok(/:root #tree li\.item\.edit > \.cap \{ grid-row: 1; grid-column: 2; justify-self: end; align-self: center; \}/.test(builtHtml) && !/min-height: 96px|min-height: 78px/.test(builtHtml.slice(builtHtml.indexOf("One grip and one edit mode"))), "the end-cap: in the row's end block, in its middle, its touch 44px high, no tall rows");
  // a tap keeps the page where it was: the row in the middle of the screen, never a floating title; the search's keyboard scrolls nothing
  ok(/function rerenderAnchored\(\) \{[^]*?mid = \(top \+ floor\) \/ 2;[^]*?getComputedStyle\(el\)\.position === "sticky"[^]*?scrollHold = null;[^]*?const d = b\.getBoundingClientRect\(\)\.top - y0, over = [^]*?if \(over > 0\) holdHeight\(over\); window\.scrollBy\(0, d\);/.test(src) && /!sticky\(el\) && !shut\(el\)/.test(src), "edit mode on or off: the row in the middle of what is seen stays where it was (a floating title is never the anchor)");
  ok(/function holdScroll\(ms\)/.test(src) && /for \(const ev of \["touchmove", "wheel"\]\) window\.addEventListener\(ev, free/.test(src) && /if \(t\.closest\("\.sbar"\)\) return;/.test(src), "the search field: the page held while the keyboard opens, the app's own lift skipped there; a finger moving the page lets go");
  // Open all / Close all: anything open (and seen), and it closes all
  ok(/const anyOpen = root => \[\.\.\.root\.querySelectorAll\("details\[data-k\]"\)\]\.some\(d => d\.open && seenIn\(root, d\)\)/.test(src) && /set\(top, anyOpen\(tree\), ""\)/.test(src) && /set\(b, !!d && anyOpen\(d\)/.test(src), "Open all: anything open, and a tap closes everything; only all closed opens it all (as on the Camera List)");
  // + Category opens the category dialog; no category chips, so editing shows the whole catalog and nothing filters it (Ofir 24.12)
  ok(/case "new-cat": newHeadDialog\("cat", houseById\(p\.houseId\)\); break;/.test(src) && !/case "chip":/.test(src) && !/showCategoryWhileDragging|drag\.chip/.test(src) && !/rootPlus|CAT_PLUS_ICON/.test(src), "+ Category opens the category dialog; the chips, their filter and dragging over them are gone");
  { A.app.cat = "lenses"; A.app.editCat = true; A.app.view = "production"; A.app.tab = "add"; const ev = A.viewProduction(); A.app.editCat = false;
    ok(A.app.cat === "all" && (ev.match(/<details class="cat"/g) || []).length === D.categories.length, "edit mode draws every category"); }
  ok(/:root \.ed-tools \{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0; \}/.test(builtHtml), "the tools line: 12px to the bar above and 12px to what follows");
  A.app.productions.splice(A.app.productions.indexOf(q), 1); A.app.view = "home"; A.app.tab = "add"; }

// --- Share AC CamList asks for the recipient's phone first (Ofir 24.12, via ACC Boss): Android → the download page, iPhone → the site.
// Run after the invite test above (it calls this), so the two don't swap navigator under each other; window.open is lent, not window
global.shareAskTest = async () => { const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator"), hadWin = "window" in globalThis, w0 = globalThis.window || (globalThis.window = {}), open0 = w0.open, got = [], opened = [];
  const as = ua => Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: ua, share: async d => got.push(d), clipboard: { writeText: async () => {} } } });
  w0.open = u => (opened.push(u), {});
  const sh0 = A.statsGet().shares || 0, html = A.shareAskHtml();
  ok(/data-act="share-to" data-os="android">[^]*?<span>Android<\/span>/.test(html) && /data-act="share-to" data-os="ios">[^]*?<span>iPhone<\/span>/.test(html) && (html.match(/data-act="share-to"/g) || []).length === 2, "share the app: the sheet offers Android and iPhone, nothing else");
  ok(A.DL_URL === "https://accamlist.ofiwan.com/download/" && A.APP_URL === "https://accamlist.ofiwan.com/", "share the app: Android's link is the download page, iPhone's the site");
  const phone = "Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile", pc = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140";
  as(phone); await A.shareApp("android"); await A.shareApp("ios");
  ok(got.length === 2 && got[0].url === A.DL_URL && got[1].url === A.APP_URL && !got[0].text && !got[1].text, "share the app on a phone: Android shares the download page, iPhone the site, the link alone");
  as(pc); await A.shareApp("android"); await A.shareApp("ios");
  ok(opened.length === 2 && opened[0] === A.waInvite(A.DL_URL) && /%0Ahttps%3A%2F%2Faccamlist\.ofiwan\.com%2Fdownload%2F$/.test(opened[0]) && opened[1] === A.waInvite() && /%0Ahttps%3A%2F%2Faccamlist\.ofiwan\.com%2F$/.test(opened[1]) && /^https:\/\/wa\.me\/\?text=Camera%20equipment%20lists%20tool/.test(opened[0]), "share the app on a computer: the WhatsApp message has the description and the chosen link under it");
  ok((A.statsGet().shares || 0) - sh0 === 4, "share the app: one share counted per real share");
  if (nav) Object.defineProperty(globalThis, "navigator", nav); else delete globalThis.navigator;
  if (open0) w0.open = open0; else delete w0.open; if (!hadWin) delete globalThis.window;
};
{ // Update in the Android app: downloaded into the app's own cache by its update screen, not into Downloads (ACC Boss 22.12)
  const u = A.apkUpdateUrl();
  ok(/^intent:\/\/update\?url=https%3A%2F%2Fgithub\.com%2Fofirkarl%2FACCamList%2Freleases%2Flatest%2Fdownload%2FAC_CamList\.apk#Intent;scheme=accamlist;package=com\.ofirkarl\.accamlist\.send;S\.browser_fallback_url=https%3A%2F%2Fgithub\.com%2F.*;end$/.test(u), "Update hands the app's own release to the app's update screen; an older app falls back to the browser download"); }
{ // the Android app's version for Settings: "1.<build>" from the ?apk= the app opens the site with; "" outside the app
  const keep = { ...store }; delete store["accam-android-app"]; store["accam-apk-ver"] = "42";
  const out = A.apkVersion(); store["accam-android-app"] = "1"; const inApp = A.apkVersion(); store["accam-apk-ver"] = "x";
  ok(out === "" && inApp === "1.42" && A.apkVersion() === "", "apkVersion(): 1.42 in the Android app, nothing in a browser or for a bad value");
  for (const k of Object.keys(store)) delete store[k]; Object.assign(store, keep); }
// --- the Android update check, made reliable (ACC Boss 25.12): back in the app once an hour; a sheet or typing waits a minute; no answer
// tries again in 5 minutes, 3 times; the last outcome kept; "Later" still 24 hours
global.apkCheckTest = async () => { const f0 = global.fetch, t0 = global.setTimeout, gm = global.document.getElementById, waits = [];
  let answer = { ok: true, json: async () => ({ tag_name: "send-app-21" }) }, calls = 0;
  global.fetch = async () => { calls++; if (answer === "down") throw new Error("offline"); return answer; };
  global.setTimeout = (f, ms) => { waits.push(ms); return 0; };
  const last = () => JSON.parse(store["accam-apk-last"] || "{}");
  for (const k of ["accam-apk-at", "accam-apk-last", "accam-apk-later"]) delete store[k];
  global.document.getElementById = id => id === "modal" ? {} : gm(id);   // a sheet is open
  ok(await A.apkCheck(20) === "waiting" && waits.pop() === 6e4 && last().latest === 21, "update check: an open sheet doesn't lose the offer, it tries again in a minute");
  global.document.getElementById = gm;
  ok(await A.apkCheck(20) === "offered" && last().r === "offered" && last().have === 20, "update check: 1.20 with 1.21 on GitHub offers the update; the outcome is kept");
  ok(await A.apkCheck(21) === "up to date", "update check: nothing on the latest version");
  store["accam-apk-later"] = JSON.stringify({ v: 21, at: Date.now() });
  ok(await A.apkCheck(20) === "later", "update check: Later still hides that version for a day");
  delete store["accam-apk-later"];
  answer = { ok: false, json: async () => ({}) }; waits.length = 0; A.setApk(20, true);
  const r1 = await A.apkCheck(20), r2 = await A.apkCheck(20), r3 = await A.apkCheck(20);
  ok(r1 === "no answer" && r3 === "no answer" && waits.length === 2 && waits.every(w => w === 3e5), "update check: GitHub refusing (its hourly limit) tries again in 5 minutes, up to 3 times");
  answer = "down"; waits.length = 0; A.setApk(20, true);
  ok(await A.apkCheck(20) === "no answer" && waits[0] === 3e5, "update check: no network tries again too");
  answer = { ok: true, json: async () => ({ tag_name: "send-app-21" }) }; A.setApk(20, true);
  store["accam-apk-at"] = String(Date.now() - 10 * 6e4); let n = calls;
  ok(!A.apkBack(Date.now()) && calls === n, "update check: coming back within the hour doesn't ask GitHub again");
  store["accam-apk-at"] = String(Date.now() - 2 * 36e5); n = calls;
  const back = A.apkBack(Date.now()); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  ok(back && calls === n + 1 && last().r === "offered", "update check: coming back to the app after an hour checks again and offers 1.21");
  A.setApk(20, false); n = calls;
  ok(!A.apkBack(Date.now() + 9e6) && calls === n, "update check: in a browser, coming back checks nothing");
  const src = require("fs").readFileSync(require("path").join(__dirname, "js", "12-start.js"), "utf8");
  ok(/visibilityState === "visible"\) apkBack\(Date\.now\(\)\)/.test(src) && /sessionStorage\.setItem\(SS_IN_APP/.test(src), "update check: runs on return to the app; a reload in the app still knows it is the app");
  global.fetch = f0; global.setTimeout = t0; global.document.getElementById = gm;
  for (const k of ["accam-apk-at", "accam-apk-last", "accam-apk-later"]) delete store[k];
};

// --- Ofir's phone, 24.12 22:00 (via ACC Boss): the favorite and the product page in one fixed column at the row's end, side by side;
//     edit mode only the pencil (the icon role's 44px); Copy from and Save as a list back in the Camera List's bar; the icon role is the
//     home tiles' frame (option 1)
{ ok(/:root :is\(#tree li\.item > \.info, \.fav-list li\.item > \.info, #listSecs li\.line > \.l-g2\) > \.tools \{ grid-row: 1; grid-column: 2; display: flex; flex-direction: row; justify-content: flex-end; align-items: center; gap: 0; width: var\(--tw\); height: 26px; margin: -9px 0 0;[^}]*justify-self: end; align-self: start;/.test(builtHtml), "the icons: one width, side by side, the globe at its end, in the block's top 26px from the row's edge (B62)");
  ok(/:root :is\(#tree li\.item > \.info, \.fav-list li\.item > \.info, #listSecs li\.line > \.l-g2\) > \.tools > :is\(\.star, \.ext, \.ext-gap\) \{ position: relative; width: 36px; height: 26px;/.test(builtHtml), "each icon 36px wide, its zone's 26px high, never stacked (B62)");
  ok(/\/\* icon: the home tiles' frame[^*]*\*\/\r?\n:is\(\.btn\.icon-btn:not\(\.clear-list\):not\(\.primary\), \.iconbtn\.theme-btn, \.iconbtn\.cb-cmp\):not\(:hover\) \{ border: 1px solid var\(--line\); background: var\(--surface\); box-shadow: var\(--frame-shadow\); color: var\(--accent\);/.test(builtHtml), "the icon role: the tiles' border, background and shadow, the icon in the accent (Ofir 24.12, option 1)"); }
ok(/> \.tools > \.star::after \{ inset: 0 0 0 -26px; \}/.test(builtHtml) && /> \.tools > \.ext::after \{ inset: 0 -21px 0 -8px; \}/.test(builtHtml) && /> \.tools > :is\(\.star, \.ext\)::after \{ content: ""; position: absolute; inset: 0; \}/.test(builtHtml), "the star and the globe a close pair, 44 wide each to touch, split at the star's edge, no overlap (Ofir 25.12)");
ok(/<span class="cat-nm" lang="en"><span class="cat-nm-t">/.test(A.treeHtml ? "" : "") || /<span class="cat-nm" lang="en"><span class="cat-nm-t">\$\{esc\(c\.name\)\}<\/span><span class="nm-tools">/.test(require("fs").readFileSync(require("path").join(__dirname, "js", "05-add-gear.js"), "utf8")), "a category's name in its own span, so the open-all arrow keeps one place beside it (Ofir 25.12)");
ok(/:root #tree \.cat-title > \.cat-nm > \.nm-tools \{ flex: none; margin: 0 0 0 auto; \}/.test(builtHtml) && /:root #tree details\.sub > summary > \.sub-title > \.deep-all \{ flex: none; margin-inline-start: auto; \}/.test(builtHtml), "a heading's open-all arrow at one fixed place on every heading, just before the count (Ofir 25.12)");
ok(/:root #tree > details\.cat \.items\.direct \{ background: transparent; border: 0; border-radius: 0; box-shadow: none; overflow: visible; \}/.test(builtHtml), "items straight in a category are rows of the block, not a frame on its frame (Ofir 25.12)");
// --- the Camera List's ⋯ menu (Ofir 25.12, via ACC Boss): [search][Open all][⋯]; the menu floats, a choice closes it, Clear list arms first
{ const ev = require("fs").readFileSync(require("path").join(__dirname, "js", "10-events.js"), "utf8");
  const pe = A.newProduction({ name: "Empty", houseId: "utopia" }); pe.byCat = true; A.app.productions.push(pe); const pid0 = A.app.pid, v0 = A.app.view, t0 = A.app.tab;
  A.app.pid = pe.id; A.app.view = "production"; A.app.tab = "list"; A.app.editList = false; const ve = A.viewProduction(), me = ve.slice(ve.indexOf('<div class="add-menu lt-menu"'), ve.indexOf("</div>", ve.indexOf('<div class="add-menu lt-menu"')));
  ok(/data-act="list-editmode"[^>]*><span>Edit<\/span>/.test(me) && /<span>Copy to\/from<\/span>/.test(me) && !/list-save|reset-gear|<hr/.test(me), "an empty list's menu: Edit and Copy to/from only (nothing to save or clear)");
  A.app.productions.splice(A.app.productions.indexOf(pe), 1); A.app.pid = pid0; A.app.view = v0; A.app.tab = t0;
  ok(/if \(addMenuBtn && act !== "reset-gear" && b\.closest && b\.closest\("\.add-menu"\)\) addMenuClose\(true\);/.test(ev) && /delete lp\.docVer; delete lp\.docSig; touch\(lp\);\s*if \(addMenuBtn\) addMenuClose\(true\);/.test(ev), "a choice in the menu closes it before it acts; Clear list stays open for its second tap and closes when it clears");
  ok(/case "add-menu": if \(addMenuBtn === b\) addMenuClose\(true\); else addMenuOpen\(b\);/.test(ev) && /e\.target\.closest\("\.add-menu, \[data-act='add-menu'\]"\)\)\) addMenuClose\(\);/.test(ev), "⋯ uses the \"+\"'s menu: a tap toggles it, a tap anywhere else closes it (Escape and Back too, in stepBack)");
  ok(/\.add-menu\.lt-menu > button \{ justify-content: space-between; gap: 16px; \}/.test(builtHtml) && /\.add-menu\.lt-menu > button\.danger, \.add-menu\.lt-menu > button\.danger > svg \{ color: var\(--danger\); \}/.test(builtHtml) && /\.add-menu\.lt-menu > button\.danger\.armed \{ background: var\(--danger\); \}/.test(builtHtml), "the menu's rows: the word, then its icon at the end; Clear list in red, filled red once armed"); }

// B62 rows and the + at 0 (Ofir 25.12, via ACC Boss: "62, תעלו הכול יחד. הפלוס לא נראה טוב")
{ ok(/:root :is\(#tree, \.fav-list\) li\.item > \.ctl \{ grid-row: 1; grid-column: 2;[^}]*margin: 17px 0 -9px; min-height: 36px; height: auto;[^}]*justify-self: start; align-self: end; \}/.test(builtHtml), "B62: the counter in the block's bottom 36px, ending at the row's edge, flush left, under the icons' zone (a taller control grows the row)");
  ok(/:root #listSecs li\.line > \.l-g2 > \.l-right \{ grid-area: r;[^}]*justify-self: start; align-self: end; min-height: 36px; height: auto; margin: 17px 0 -9px; \}/.test(builtHtml), "B62: the Camera List's counter in the same place");
  ok(/li\.item:has\(> \.info > :is\(\.specs, \.lens-line, \.inote\):not\(:empty\)\) > \.ctl \{ margin-bottom: 0; \}/.test(builtHtml), "B62: a row with details keeps its counter above them");
  ok(/:root \.ctl > \.add:not\(\.nd-on\) \{ position: relative; width: 30px; height: 30px;[^}]*margin: 2px 2px 2px 64px;[^}]*border-radius: 50%; background: transparent; box-shadow: inset 0 0 0 1\.5px var\(--accent\);[^}]*font-size: var\(--fs-3xl\);/.test(builtHtml), "the + at 0: the counter's + circle (30px, at 64px in its 96), an outline, the same glyph size");
  ok(/:root \.ctl > \.add:not\(\.nd-on\)::after \{ content: ""; position: absolute; inset: -3px -8px -3px -6px; \}/.test(builtHtml), "the + at 0: its touch 44 wide, the zone's 36 high");
  const pz = A.newProduction({ name: "Plus", houseId: "utopia" }), itz = [...A.ITEM.values()].find(e => e.h.id === "utopia" && !e.it.ndset).it;
  ok(/<button class="add" type="button" data-act="cinc" data-id="[^"]+" aria-label="Add">\+<\/button>/.test(A.ctlHtml(pz, itz.id)), "the + at 0 says + (its name for a screen reader: Add)");
  ok(/class="sub-title"|sub-title/.test(builtHtml) && /details\.sub\[open\] > summary \.sub-title::before[^{]*\{ -webkit-mask-image: url\("data:image\/svg\+xml/.test(builtHtml), "folders: an open or a closed folder glyph in the category's colour");
}

// the counter's place and the close pair (Ofir 25.12, his phone: "שים לב לבריחה פה" and the globe over the +)
{ ok(/:root :is\(#tree li\.item, \.fav-list li\.item\) > \.ctl \.tx-pill, :root #listSecs li\.line \.l-right \.tx-pill \{ width: 96px; min-width: 0; min-height: 34px; height: auto;[^}]*flex-wrap: wrap;/.test(builtHtml), "TX/RX in a row: the counter's 96 wide, 34 high, its two counts on two lines where one doesn't hold them");
  ok(/:root :is\(#tree li\.item, \.fav-list li\.item\) > \.ctl > \.add\.nd-on \{ width: 96px; min-height: 0; height: 34px;/.test(builtHtml), "chosen filters in a row: the counter's size");
  ok(/> \.tools \{ width: 96px; gap: 8px; padding-inline-end: 9px; box-sizing: border-box; \}/.test(builtHtml) && /> \.tools > \.star \{ width: 18px; \}/.test(builtHtml) && /> \.tools > :is\(\.ext, \.ext-gap\) \{ width: 16px; \}/.test(builtHtml), "the close pair: the globe's centre 17px from the block's end (the +'s), 8px of air between the two drawings");
  ok(/#tree details\.cat > \.cat-body > \* \{ min-width: 0; \}/.test(builtHtml), "a long heading never widens its category's column");
  const pg = A.newProduction({ name: "G", houseId: "utopia" }), tid = [...A.ITEM.keys()].find(k => /Bolt 6 LT 750 3G-SDI/.test(A.ITEM.get(k).it.name) && k.startsWith("utopia")); A.setQty(pg, tid, 1); pg.items[tid].tx = 2; pg.items[tid].rx = 4;
  const keepEd = A.app.editList; A.app.editList = true; const lh = A.viewList(pg, A.houseById("utopia")); A.app.editList = keepEd;
  const gh = (lh.match(/<span class="l-right ctl-ghost" aria-hidden="true" inert>[\s\S]*?<\/span><\/span><\/span>/) || [""])[0];
  ok(/tx-pill/.test(gh) && !/data-act=|data-id=|data-txa/.test(gh), "edit mode keeps the counter's place unseen (TX 2 RX 4 here), with no action in it");
}

// lens weights (Ofir 23.12, Data Research): each lens's weight in grams from its maker (or two agreeing rental houses), lens by lens for a set;
// a version or mount that weighs differently gets its own figure, and a lens whose name doesn't say its version gets none. Its own app instance.
{
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const W = new Function(js + `;return { ITEM, lensSpec, lensWeight, weightOf, wtFmt, LENS_WEIGHT };`)(); global.window = W0;
  const wf = (h, re, sub) => { const e = [...W.ITEM.values()].find(e => e.h.id === h && re.test(e.it.name)); if (!e) return "no item " + re; const sp = W.lensSpec(e.it, sub || e.s.id); return sp ? W.lensWeight(e.it, sp) : null; };
  const one = (h, re) => { const w = wf(h, re); return w && w.one; };
  const WD = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "catalog", "weight", "weight_data.json"), "utf8"));
  ok(Object.values(WD).every(v => Object.entries(v.wt || {}).every(([k, g]) => /^\d+$/.test(g) && +g >= 20 && +g <= 30000 && /^https?:\/\//.test((v.src || {})[k] || ""))), "every weight is whole grams (20 g to 30 kg) with the page it comes from");
  ok(W.LENS_WEIGHT.length > 100 && one("different", /^Sony FE 70-200mm f\/2\.8 GM OSS$|^Sony FE 70-200mm f\/2\.8 GM OSS Zoom/) !== one("different", /70-200mm f\/2\.8 GM OSS II/), "Sony 70-200 GM and GM II weigh differently (1480 / 1045 g)");
  ok(one("utopia", /^Canon EF 16-35mm f\/2\.8L II Usm$/) === "640" && one("utopia", /^Canon EF 16-35mm f\/2\.8L III Usm$/) === "790" && one("fitussi", /^Canon Zoom 16-35mm F\/2\.8L$/) == null, "Canon 16-35 f/2.8L II 640 g, III 790 g; a name that doesn't say which: none");
  ok(one("fitussi", /^Tokina AF 11-16mm F\/2\.8$/) == null && one("glikson", /^Tokina 11-16mm f\/2\.8 EF Mount$/) === "560", "Tokina 11-16: the DX named 560 g; Fitussi's, version not said, none");
  const sig = wf("utopia", /Signature Prime.*Set|Signature Prime Lens Set/);
  ok(!sig || typeof sig === "string" || (sig.per && Object.values(sig.per).every(g => /^\d+$/.test(g))), "a set's weights are lens by lens");
  ok(W.wtFmt(474) === "474 g" && W.wtFmt(1480) === "1.48 kg" && W.wtFmt(2000) === "2 kg", "a weight in words: grams under a kilo, kilos from there");
}

// every photo lens (an f/ stop) has its screw-in filter thread, or is in ft_pending.json with the reason (ACC Boss 25.12, after Fitussi's Tokina 11-16 had none):
// a new lens can't come in without one unnoticed (Data Research)
{ const FP = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "catalog", "front", "ft_pending.json"), "utf8")).pending, fresh = [], stale = [], seen = new Set();
  for (const e of A.ITEM.values()) { if (!e.it.lens) continue; const sp = A.lensSpec(e.it, e.s.id); if (!sp) continue;
    if (!/f\//.test([sp.label || "", ...(sp.per || []).map(x => x.label || "")].join(" "))) continue;
    const k = e.h.id + " | " + e.it.name, t = A.lensThread(e.it, sp); seen.add(k);
    if (!t && !FP[k]) fresh.push(k); if (t && FP[k]) stale.push(k); }
  for (const k of Object.keys(FP)) if (!seen.has(k)) stale.push(k + " (not in a catalog)");
  ok(!fresh.length, "every photo lens has its filter thread, or is in ft_pending.json with the reason" + (fresh.length ? ": new: " + fresh.slice(0, 20).join("; ") : ""));
  ok(!stale.length, "ft_pending.json lists only photo lenses still in a catalog with no thread" + (stale.length ? ": take out: " + stale.slice(0, 20).join("; ") : ""));
  const tk = [...A.ITEM.values()].find(e => e.h.id === "fitussi" && /^Tokina AF 11-16mm F\/2\.8$/.test(e.it.name)), g16 = [...A.ITEM.values()].find(e => e.h.id === "different" && /Sigma DG HSM Art 14mm f\/1\.8 EF/.test(e.it.name));
  ok(tk && A.lensThread(tk.it, A.lensSpec(tk.it, tk.s.id)).one === "77", "Fitussi's Tokina 11-16 f/2.8: 77 mm (every version)");
  ok(!g16 || A.lensThread(g16.it, A.lensSpec(g16.it, g16.s.id)).one === "none", "Sigma 14 f/1.8 Art: no filter thread (Sigma: \"Filter Size -\")"); }
// a house name with the wrong stop (Data Research 25.12, ACC Boss ruling): the maker's stop by id, the house's name and id unchanged
{ const FIX = { "different:zeiss-ultra-prime-16mm-t1-7": "T1.9", "different:zeiss-ultra-prime-24mm-t1-7": "T1.9", "different:zeiss-ultra-prime-32mm-t1-7": "T1.9",
    "different:zeiss-ultra-prime-50mm-t1-7": "T1.9", "different:zeiss-ultra-prime-65mm-t1-7": "T1.9", "different:zeiss-ultra-prime-85mm-t1-7": "T1.9",
    "utopia:viltrox-epic-65mm-t2-macro-1-33x-full-frame-anamorphic-lens-pl-mount": "T2.8", "utopia:viltrox-epic-135mm-t2-macro-1-33x-full-frame-anamorphic-lens-pl-mount": "T2.4",
    "utopia:angenieux-optimo-anamorphic-zoom-56-152mm-t2-8": "T4", "utopia:sigma-ef-135mm-f-1-4-dg-hsm-art": "f/1.8" };
  const miss = Object.keys(FIX).filter(id => !A.ITEM.get(id));
  ok(!miss.length, "stop fixes: every id is unchanged" + (miss.length ? " (" + miss.join(", ") + ")" : ""));
  const bad = Object.entries(FIX).filter(([id, t]) => A.ITEM.get(id) && (A.ITEM.get(id).it.lens || {}).stop !== t);
  ok(!bad.length, "stop fixes: Ultra Prime T1.9, Viltrox Epic 65 T2.8 / 135 T2.4, Optimo Anamorphic 56-152 T4, Sigma 135 Art f/1.8" + (bad.length ? " (" + bad.map(([id]) => id + " " + A.ITEM.get(id).it.lens.stop).join(", ") + ")" : ""));
  ok(A.ITEM.get("utopia:viltrox-epic-65mm-t2-macro-1-33x-full-frame-anamorphic-lens-pl-mount").it.name.includes("T2"), "stop fixes: the house's name stays as it writes it (the Ultra Primes excepted, Ofir 28.12)");
  const ag = A.ITEM.get("ag:sigma-t1-5-cine-ff-high-speed-art-prime-6-lens-set-pl-feet");
  ok(ag && ag.it.lens.stop === "T1.5–T2" && ag.it.lens.stops["135"] === "T2" && ag.it.lens.stops["24"] === "T1.5", "AG's Sigma FF High Speed set: lens by lens, its 135 T2");
  const pr = A.newProduction({ name: "S", houseId: "different" }), uid = "different:zeiss-ultra-prime-16mm-t1-7"; A.setQty(pr, uid, 1);
  const row = A.rowHtml(pr, A.ITEM.get(uid).it, "").replace(/<[^>]+>/g, " ");
  ok(/T1\.9/.test(row) && !/T1\.7/.test(row), "stop fixes: Add Gear's row shows T1.9 only");
}

// every weight and every thread filed lens by lens is reached by a lens in a catalog (Catalog 25.12: a stop change dropped three weights whose keys
// held the old stop): keys are the focal alone, the stop only where two versions differ; a key no lens reaches fails here (Data Research)
{ const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const K = new Function(js + `;return { ITEM, lensSpec, LENS_WEIGHT, LENS_THREAD };`)(); global.window = W0;
  const fmt = x => String(Math.round(x * 10) / 10), FDJ = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "catalog", "front", "front_data.json"), "utf8"));
  const reached = TAB => { const used = new Map(TAB.map(r => [r[0], new Set()]));
    for (const e of K.ITEM.values()) { if (!e.it.lens) continue; const sp = K.lensSpec(e.it, e.s.id); if (!sp) continue;
      const row = TAB.find(r => r[1].test(e.it.name || "")); if (!row) continue; const t = row[2], ver = /\bII\b/.test(e.it.name || "") ? "II" : "";
      const hit = (k, lab) => { const x = [lab && ver && `${k} ${lab} II`, lab && `${k} ${lab}`, ver && `${k} II`, sp.macro && `${k} macro`, k].find(x => x && t[x]); if (x) used.get(row[0]).add(x); };
      if (sp.zoom) hit(fmt(sp.zoom[0]) + "-" + fmt(sp.zoom[1]), sp.label);
      else if (sp.per) for (const x of sp.per) hit(x.z ? fmt(x.z[0]) + "-" + fmt(x.z[1]) : fmt(x.f), x.label);
      else if (sp.focals && sp.focals.length) hit(fmt(sp.focals[0]), sp.label); }
    return used; };
  const uw = reached(K.LENS_WEIGHT), lostW = K.LENS_WEIGHT.flatMap(r => Object.keys(r[2]).filter(k => !uw.get(r[0]).has(k)).map(k => `${r[0]} ${k}`));
  ok(!lostW.length, "every weight is reached by a lens in a catalog (a stop or name change can't drop one unseen)" + (lostW.length ? ": unreached: " + lostW.join("; ") : ""));
  const ut = reached(K.LENS_THREAD), lostT = Object.entries(FDJ).flatMap(([s, v]) => Object.keys(v.ftsrc || {}).filter(k => !(ut.get(s) || new Set()).has(k)).map(k => `${s} ${k}`));
  ok(!lostT.length, "every thread filed lens by lens (ftsrc) is reached by a lens in a catalog" + (lostT.length ? ": unreached: " + lostT.join("; ") : "")); }
// a set's lens table never wider than its place (Ofir 25.12, via ACC Boss: Cooke SP3's card ran 8px past a 320px screen at large text)
{ const sp3 = [...A.ITEM].find(([id, e]) => id === "utopia:cooke-sp3-full-frame-6-lens-prime-set"), h = sp3 ? A.specsHtml(sp3[1].it, "", {}) : "";
  ok(/<span class="lt[^"]*" style="--k:6" data-lt="\d+" data-mx="6"/.test(h), "a set's lens table is drawn 6 a row, marked for fitting");
  ok(/function ltFit\(roots\)/.test(builtHtml) && /boxFit\(\); barWatch\(\); selPaint\(\); ltFit\(\);/.test(builtHtml) && /document\.body\.appendChild\(m\);\s*ltFit\(\);/.test(builtHtml), "every page and every sheet fits its lens tables before it is painted");
  ok(/\+lt\.dataset\.mx !== 6 \? swap\(lt, a, 6\) : lt/.test(builtHtml) && /lt\.scrollWidth > lt\.clientWidth \+ 1\);/.test(builtHtml) && /if \(mx <= 2 \|\| Math\.ceil\(n \/ Math\.ceil\(n \/ mx\)\) <= 2\) return 0;/.test(builtHtml), "a table is split only while it is wider than its place, and drawn at 6 a row again first (a wider screen)");
  ok(/\.f-set \{ display: grid; gap: 4px; min-width: 0; \}/.test(builtHtml) && /\.lt-row > \.lt \{ min-width: 0; \}/.test(builtHtml), "the table never widens its card");
}

// "Generic" names no item (Ofir 26.12, his Fitussi list had a line called just "Generic" with its Hebrew in the note)
{
  const G = new Function(js + ";return { impParse, impMatch };")(), NL = String.fromCharCode(10);
  const r = G.impParse("1 Generic טבעת 3/4 לפרוג (איזיריג)", "fitussi");
  ok(r.length === 1 && r[0].name === "טבעת 3/4 לפרוג" && r[0].note === "איזיריג" && r[0].kind === "none" && r[0].qty === 1, "import: “Generic” before Hebrew names no item: the Hebrew is the line's name, its bracket the note");
  ok(["fitussi", "utopia", "different", "ag", "glikson"].every(h => G.impMatch(h, "Generic").kind === "none" && !G.impMatch(h, "Generic").opts.length), "import: “Generic” alone is offered nothing at any house");
  const e = G.impParse(["Easyrig", "Generic"].join(NL), "fitussi");
  ok(e.length === 2 && e[1].kind === "none" && !e[1].id, "import: a line that says only “Generic” is typed in as written, with no item guessed");
}

// ltFit never measures a lens table in a closed folder (27.12, via ACC Boss: it made Add Gear open twice as slow at Diff-e-rent); the folder's tables are fitted as it opens, before paint
{ ok(/if \(a && !lt\.closest\("details:not\(\[open\]\)"\)\) todo\.push/.test(builtHtml) && /ltSkip = all\.length - todo\.length;/.test(builtHtml), "ltFit leaves the tables in closed folders unmeasured, and counts them");
  ok(/attributeFilter: \["open"\]/.test(builtHtml) && /filter\(d => d\.open && d\.querySelector\("\.lt\[data-lt\]"\)\); if \(ds\.length\) ltFit\(ds\);/.test(builtHtml) && /ltFit\(\); ltWatch\(\);/.test(builtHtml), "a folder opening, however it opens, has its tables fitted before it is painted (one pass for Open all)");
  ok(/const over = todo\.filter\(/.test(builtHtml), "all tables measured first, then written, a round for each split");
}

// a lens table that never fits can't loop for ever (Boss 27.12: 9 lenses at 3 a row came back to 3): every step fewer lenses a row, down to 2, for every set size
{ const src = (builtHtml.match(/function ltNext\(n, mx\) \{[^]*?\n\}/) || [""])[0], ltNext = src ? new Function(src + ";return ltNext;")() : null; let bad = "";
  if (!ltNext) bad = "no ltNext";
  else for (let n = 1; n <= 40 && !bad; n++) { let mx = 6, rounds = 0;
    for (let nx; (nx = ltNext(n, mx)); mx = nx) { if (nx >= mx || nx < 2) { bad = `n ${n}: ${mx} → ${nx}`; break; } if (++rounds > 5) { bad = `n ${n}: more than 5 rounds`; break; } } }
  ok(!bad, "a table always too wide: 1 to 40 lenses each end within 5 rounds, fewer a row each round, never under 2" + (bad ? ` (${bad})` : ""));
  ok(/if \(ltWatch\.mo\) ltWatch\.mo\.takeRecords\(\);/.test(builtHtml), "ltFit's own changes never set off the folder watcher");
}

// lens coverage = the format the lens is made for (ACC Boss 28.12, for "made for S35" in Find a lens): the FF versions of the EZ zooms are FF, Pictor is S35, Glikson's photo lenses have one
{ const cov = id => { const e = A.ITEM.get(id); return e && e.it.lens ? e.it.lens.coverage || "" : "(missing)"; };
  const WANT = { "different:angenieux-ez-1-45-135mm-t3-ff-pl-mount": "FF", "different:angenieux-ez-1-45-135mm-t3-ff-ef-mount": "FF", "different:angenieux-ez-2-22-60mm-t3-ff-pl-mount": "FF",
    "different:angenieux-ez-1-30-90mm-t2-s35-pl-mount": "S35", "utopia:dzofilm-pictor-20-55mm-t2-8-super35-pl-ef-mount": "S35", "different:dzofilm-pictor-50-125mm-t2-8-zoom-lens": "S35",
    "utopia:canon-ef-s-17-55mm-f-2-8-is-usm": "APS-C", "different:fujifilm-xf-35mm-f-1-4-r-lens": "APS-C", "glikson:sony-24-70mm-f-2-8-gm": "FF", "glikson:canon-24-70mm-f-2-8l": "FF",
    "glikson:panasonic-12-35mm-f-2-8-ii": "MFT", "glikson:tokina-11-16mm-f-2-8-ef-mount": "APS-C",
    "different:sigma-dc-hsm-art-18-35mm-f1-8-zoom-lens": "APS-C", "different:samyang-12mm-f2-rf-s-ultra-wide-angle-lens": "APS-C", "different:laowa-nanomorph-blue-27mm-t2-8-1-5x-s35-sony-fe": "S35",
    "fitussi:fujinon-mk18-55mm-t2-9-e-mount": "S35", "utopia:tokina-cinema-11-20mm-t2-9-pl-mount": "S35", "utopia:tokina-cinema-11-16mm-t3-0-pl-mount": "APS-C", "glikson:sony-18-110mm-f-4-g": "S35", "utopia:sirui-anamorphic-prime-lenses-1-33x-24-35-50-75mm-t1-8-2-8-e-mount": "S35",
    "different:venus-optics-laowa-7-5mm-t-2-9-zero-d-lens-canon-rf": "S35", "different:angenieux-ez-1-30-90mm-t2-s35-pl-mount": "S35" };
  const bad = Object.entries(WANT).filter(([id, c]) => cov(id) !== c).map(([id, c]) => `${id}: ${cov(id)}, want ${c}`);
  ok(!bad.length, "lens coverage is the format the lens is made for" + (bad.length ? ` (${bad.join("; ")})` : ""));
  const ffNote = [...A.ITEM.values()].filter(e => e.it.lens && e.it.lens.coverage === "FF" && /rear group/.test(e.it.lens.note || "")).map(e => e.it.id);
  ok(!ffNote.length, "no FF lens carries the note about an FF rear group" + (ffNote.length ? ` (${ffNote.join(", ")})` : ""));
  const s35Named = [...A.ITEM.values()].filter(e => e.it.lens && /\bS35\b|Super ?35/i.test(e.it.name) && !/\bFF\b/.test(e.it.name) && e.it.lens.coverage !== "S35").map(e => e.it.id);
  ok(!s35Named.length, "a lens whose name says Super 35 is S35" + (s35Named.length ? ` (${s35Named.join(", ")})` : ""));
}
// --- Find a lens, Covers' "Only" tick (Ofir 28.12, option A): "and up" counts APS-C as S35; ticked, only the lenses made for that format
//     (S35 with APS-C, LF with MF, FF and S16 alone), always a part of unticked; Any filters nothing, ticked or not
{
  const base = { t: "", kind: "", mount: "", brand: "", cov: "", covOnly: false, cfOn: false, cfIn: 24, more: {} }, ONLY = { S35: ["S35", "APS-C"], LF: ["LF", "MF"], FF: ["FF"], S16: ["S16"] };
  const R = { "2/3": 0, S16: 1, MFT: 2, "APS-C": 4, S35: 4, FF: 5, LF: 6, MF: 7 };
  const lq = A.app.lfq; A.app.lfq = "";
  const bad = [], cnt = {};
  let apsc = 0, mf = 0;
  for (const hid of ["utopia", "fitussi", "different", "ag", "glikson"]) {
    const L = A.lfLenses(A.houseById(hid)), n = s => L.filter(x => A.lfPass(s, x));
    if (n({ ...base, covOnly: true }).length !== L.length) bad.push(`${hid}: Any with the tick filters something`);
    for (const f of ["LF", "FF", "S35", "S16"]) {
      const up = n({ ...base, cov: f }), on = n({ ...base, cov: f, covOnly: true });
      if (on.some(x => !up.includes(x))) bad.push(`${hid} ${f}: ticked shows a lens unticked doesn't`);
      const wantOn = L.filter(x => ONLY[f].includes(x.sp.cov)), wantUp = L.filter(x => (R[x.sp.cov] ?? -1) >= R[f]);
      if (on.length !== wantOn.length || on.some(x => !wantOn.includes(x))) bad.push(`${hid} ${f}: ticked ${on.length}, want ${wantOn.length}`);
      if (up.length !== wantUp.length) bad.push(`${hid} ${f}: unticked ${up.length}, want ${wantUp.length}`);
      if (f === "S35") { cnt[hid] = `${up.length}/${on.length}`; apsc += on.filter(x => x.sp.cov === "APS-C").length; if (L.some(x => x.sp.cov === "APS-C" && !up.includes(x))) bad.push(`${hid}: an APS-C lens missing from S35 and up`); }
      if (f === "LF") mf += on.filter(x => x.sp.cov === "MF").length;
    }
  }
  A.app.lfq = lq;
  ok(!bad.length, "Find a lens Covers: and up, and Only for LF / FF / S35 / S16 in all five houses, ticked a part of unticked" + (bad.length ? ` (${bad.join("; ")})` : ` (S35 off/on ${JSON.stringify(cnt)})`));
  ok(apsc > 0 && mf > 0, `Only S35 brings APS-C lenses (${apsc}) and Only LF brings MF (${mf})`);
  ok(/else if \(k === "cov"\) \{ s\.cov = v; if \(!v\) s\.covOnly = false; \}/.test(builtHtml), "Find a lens: choosing Any clears the tick");
  ok(/case "lf-reset": \{ const s = fin\(\); Object\.assign\(s, \{[^}]*cov: "", covOnly: false/.test(builtHtml), "Find a lens: Reset clears the tick");
  ok(/id === "lfOnly"\) \{ const s = fin\(\); s\.covOnly = e\.target\.checked && !!s\.cov;/.test(builtHtml), "Find a lens: the tick acts only with a format chosen");
  ok(/ip\.disabled = !cv; ip\.checked = !!\(cv && s\.covOnly\);/.test(builtHtml), "Find a lens: with Any the tick is disabled and unticked");
  ok(/const count = \(k, v\) => \{ const t = \{ \.\.\.s \};/.test(builtHtml), "Find a lens: the counts under the marks follow the tick (the count keeps covOnly)");
  ok(/const COVER = \{ "2\/3": 0, S16: 1, MFT: 2, "APS-C": 3, S35: 4, FF: 5, LF: 6, MF: 7 \};/.test(builtHtml), "Compare's Covers best mark keeps its ranks (APS-C below S35)");
}

// sets with a lens list on the rental house's page show in Find a lens (ACC Boss 28.12): their focal lengths, one spec each
{ const FOC = { "different:nisi-athena-prime-t2-4-1-9-full-frame-5-lens-kit-pl-mount": [14, 25, 35, 50, 85], "different:samyang-cine-v-af-lens-set-of-5": [24, 35, 45, 75, 100],
    "different:samyang-umc-lens-set-of-4": [24, 35, 50, 85], "different:cpt-superscope-probe-lens-kit": [8, 15, 20, 32, 40, 60], "different:ironglass-cinemod-soviet-lens-set-of-6": [20, 28, 37, 58, 85, 135],
    "different:carl-zeiss-contax-lens-set-of-6-p-bs": [21, 28, 35, 50, 85, 135], "different:canon-fd-lens-set-of-3-simmod-ef-mount": [24, 35, 50],
    "glikson:leica-m0-8-lens-set-full-frame-leica-m-mount": [21, 28, 35, 50, 75, 90], "glikson:lomo-prime-lenses-set-super-35-pl-mount": [18, 22, 28, 35, 50, 75, 100, 200],
    "glikson:xeen-cf-lens-set-t1-5-full-frame-full-frame-pl-mount": [16, 24, 35, 50, 85], "utopia:sony-fe-gm-ff-e-mount-prime-lenses": [14, 24, 35, 50, 85, 100, 135],
    "different:laowa-24mm-t8-2x-macro-pro2be-3-lens-set": [24] };
  const bad = Object.entries(FOC).filter(([id, f]) => { const e = A.ITEM.get(id), sp = e && A.lensSpec(e.it, e.s && e.s.key); return !sp || !sp.set || JSON.stringify(sp.focals) !== JSON.stringify(f); }).map(([id]) => id);
  ok(!bad.length, "sets from the house's lens list: a set spec with their focal lengths" + (bad.length ? ` (${bad.join(", ")})` : ""));
  const pro = A.ITEM.get("different:laowa-24mm-t8-2x-macro-pro2be-3-lens-set").it.lens;
  ok(pro.count === 3 && pro.focals === "24mm" && A.lensSpec(A.ITEM.get("different:laowa-24mm-t8-2x-macro-pro2be-3-lens-set").it).probe, "the Pro2be 3-lens set: three probe modules of one 24mm, a probe");
  ok(A.ITEM.get("utopia:sony-fe-gm-ff-e-mount-prime-lenses").it.lens.stops["50"] === "f/1.2", "a filled set keeps its stop lens by lens");
}

// a lens's mount from its name: Canon RF, Nikon Z / F, Fujifilm X, L-Mount, ZEISS ZE (= EF) (ACC Boss 28.12)
{ const mt = id => { const e = A.ITEM.get(id); const sp = e && A.lensSpec(e.it, e.s.id); return sp ? sp.mounts.join("/") : "(none)"; };
  const WANT = { "different:canon-rf-50mm-f-1-2-l": "RF", "different:canon-rf-s-18-150mm-f-3-5-6-3-is-stm": "RF", "ag:canon-rf-24-70mm-f-2-8-l-is-usm-lens": "RF",
    "different:laowa-nanomorph-blue-27mm-t2-8-1-5x-s35-nikon-z": "Z", "different:laowa-nanomorph-blue-27mm-t2-8-1-5x-s35-canon-rf": "RF", "different:venus-optics-laowa-7-5mm-t-2-9-zero-d-lens-nikon-z": "Z",
    "different:nikon-nikkor-50mm-f-2-8-prime-lens": "F", "different:angenieux-180mm-f2-3-apo-dem-lens-in-nikon-f-ais-mount": "F", "glikson:tokina-16-50mm-f-2-8-nikon-mount": "F",
    "different:tokina-atx-i-11-16mm-f-2-8-cf-lens-for-nikon": "F", "different:nikon-nikkor-ai-set-of-5-lenses-converted-ef-mount": "EF",
    "different:fujifilm-xf-35mm-f-1-4-r-lens": "X", "different:sigma-dg-dn-24-70-1-2-8-l-mount-zoom-lens": "L", "different:sigma-28-105mm-f-2-8-dg-dn-art-lens-panasonic-l": "L",
    "different:panasonic-lumix-70-200-f-4-zoom-lens": "L", "different:carl-zeiss-planar-t-50mm-f-1-4-ze-classic": "EF", "utopia:viltrox-af-13mm-f-1-4-xf-lens-for-sony-e": "E" };
  const bad = Object.entries(WANT).filter(([id, m]) => mt(id) !== m).map(([id, m]) => `${id}: ${mt(id)}, want ${m}`);
  ok(!bad.length, "a lens's mount from its name: RF, Z, F, X, L, ZE as EF" + (bad.length ? ` (${bad.join("; ")})` : ""));
  ok(["RF\", \"Canon RF", "Z\", \"Nikon Z", "F\", \"Nikon F", "X\", \"Fujifilm X"].every(k => builtHtml.includes(`["${k}"]`)), "the Mount list has Canon RF, Nikon Z, Nikon F and Fujifilm X");
}

// Diff-e-rent's Ultra Primes read T1.9, the id unchanged (Ofir 28.12 via ACC Boss): lists, exports, search by the house's T1.7
{ const id = "different:zeiss-ultra-prime-16mm-t1-7", e = A.ITEM.get(id);
  ok(e && e.it.name === "Zeiss Ultra Prime 16mm T1.9" && e.it.lens.stop === "T1.9", "the Ultra Prime 16: shown as T1.9, stop T1.9, same id");
  ok(/T1\.7/.test(e.it.site_name || ""), "the house's own name (T1.7) is kept for search");
  const all = [16, 24, 32, 50, 65, 85].every(f => { const x = A.ITEM.get(`different:zeiss-ultra-prime-${f}mm-t1-7`); return x && x.it.name === `Zeiss Ultra Prime ${f}mm T1.9`; });
  ok(all, "all six Ultra Primes are T1.9 by name");
  const old = A.upData({ items: { [id]: { qty: 1, name: "Zeiss Ultra Prime 16mm T1.7", orig: "Zeiss Ultra Prime 16mm T1.7" }, "different:zeiss-ultra-prime-24mm-t1-7": { qty: 1, name: "My 24", orig: "Zeiss Ultra Prime 24mm T1.7" } } }, "production");
  ok(old.items[id].name === "Zeiss Ultra Prime 16mm T1.9" && old.items[id].orig === "Zeiss Ultra Prime 16mm T1.9", "a saved list holding the old name takes T1.9 on load");
  ok(old.items["different:zeiss-ultra-prime-24mm-t1-7"].name === "My 24" && old.items["different:zeiss-ultra-prime-24mm-t1-7"].orig === "Zeiss Ultra Prime 24mm T1.9", "a name the user gave stays his; only the item's own name moves");
  const pr = A.newProduction({ name: "U", houseId: "different" }); A.setQty(pr, id, 1);
  ok(pr.items[id].name === "Zeiss Ultra Prime 16mm T1.9", "a new line has T1.9");
  ok(/const hay = [^\n]*it\.site_name/.test(builtHtml), "Add Gear search reads the house's own name too, so T1.7 still finds it");
}

// from the rental house's own item page (ACC Boss 28.12): Diff-e-rent's Canon FD Simmod singles are EF, Ironglass's Soviet sets PL, the Laowa 24 probe f/14
{ const sp = id => { const e = A.ITEM.get(id); return e && A.lensSpec(e.it, e.s.id); };
  ok(sp("different:canon-fd-50mm-1-1-2-simmod").mounts.join() === "EF" && sp("different:ironglass-cinemod-soviet-lens-set-of-7").mounts.join() === "PL", "a mount the house's page names: Canon FD Simmod EF, Ironglass PL");
}
// --- Find a lens, Show's label (Ofir 28.12, via ACC Boss): "Show 294" where "Show 294 lenses" doesn't fit beside Reset, decided once for the
//     house's largest count (no switching while filtering); the whole words stay for a screen reader
ok(/lfGoFit\(d, L\.length\);/.test(builtHtml) && /function lfGoFit\(d, max\) \{[^\n]*lfGoText\(go, max\);/.test(builtHtml), "Find a lens: Show's length is decided once, for the house's largest count");
ok(/go\.setAttribute\("aria-label", t\)/.test(builtHtml) && /\.lf-short #lfGo \.lf-gow \{ display: none; \}/.test(builtHtml), "Find a lens: a shortened Show keeps its whole words for a screen reader");

// read from the house's page and photos (ACC Boss 28.12): stops the page gives, two sets from the caps in the photo
{ ok(A.ITEM.get("different:laowa-24mm-probe-lens-pl-mount").it.lens.stop === "f/14" && A.ITEM.get("different:carl-zeiss-makro-planar-4-120mm").it.lens.stop === "f/4", "a stop the page gives (Laowa 24 probe f/14) or the name writes its own way (4/120mm)");
  ok(A.ITEM.get("different:mamiya-sekor-c-y-b-lens-set-of-5").it.lens.focals === "35, 45, 55, 80, 150mm" && A.ITEM.get("different:s-m-helios-set-of-7-lenses-pl-mount").it.lens.stops["85"] === "f/1.5", "sets read from the house's photo: Mamiya Y.B 5, S.M Helios");
}

// the other houses' pages (ACC Boss 28.12): stops, a focal length and coverage the page gives, Glikson's Atlas Mercury set
{ const L = id => A.ITEM.get(id).it.lens;
  ok(L("fitussi:angenieux-22-60-mm-full-frame-pl").stop === "T3" && L("utopia:canon-hj21x7-5b-hd-cine-zoom-lens").stop === "T2.1" && L("glikson:peleng-8mm-fisheye-super-35-pl-mount").stop === "f/3.5", "stops from the house's page: Angenieux 22-60 T3, Canon HJ21 T2.1, Peleng 8 f/3.5");
  ok(L("utopia:zeiss-master-macro-100-pl-mount").focals === "100mm" && L("utopia:schneider-isco4all-lens-set-43-58-85mm-54mm-cu-1-x1-5-t-2-4-ef-mount").coverage === "FF", "Master Macro 100 gets its focal length, Utopia's ISCO4all FF, from the page");
  ok(L("glikson:atlas-mercury-anamorphic-1-5x-full-frame").focals === "36, 42, 72mm", "Glikson's Atlas Mercury set lists its lenses from the page");
}

// the LUMIX GH7's recording formats, from Panasonic's Complete Guide DVQP3109 (Data Research 28.12, ready for the GH7 item): its ProRes RAW at Panasonic's rates
{ const R = new Function(js + `;return { recProfile, recRate, REC };`)();
  const rate = (codec, mode, fps) => { const pf = R.recProfile("Panasonic Lumix GH7"), cd = pf.find(x => x.n === codec), md = cd.m.find(x => x[0] === mode); return R.recRate(cd, md, fps) * 8 / 1e6; };
  const near = (v, want) => Math.abs(v - want) <= want * 0.03;
  ok(R.recProfile("Panasonic Lumix GH7") === R.REC.gh7 && R.recProfile("Panasonic Lumix GH6") === R.REC.gh6 && near(rate("ProRes RAW HQ", "Four Thirds 17:9 → 5.7K", 23.976), 3300)
    && near(rate("ProRes RAW HQ", "Pixel/Pixel → C4K", 59.94), 4200) && near(rate("ProRes 422 HQ", "Four Thirds → C4K", 29.97), 972) && rate("H.264 LongGOP HD (4:2:0 8-bit)", "Four Thirds → HD", 25) === 25
    && rate("MP4 (Lite) H.265 3.8K (4:2:0 10-bit)", "Four Thirds 4:3 → 3.8K", 29.97) === 50, "the GH7 at Panasonic's rates (ProRes RAW HQ 5.7K 23.98p 3.3 Gbps, C4K 59.94p 4.2 Gbps, ProRes HQ C4K 29.97p 972, 8-bit HD 25p 25, MP4 Lite 3.8K 50); the GH6 keeps its own");
}

// Diff-e-rent's GH6 is now the GH7 (Ofir 28.12): a new item and id; a saved list or a favorite holding the GH6 still works; "GH6" in an imported list isn't sure as the GH7
{ const g7 = "different:panasonic-lumix-gh7", g6 = "different:panasonic-lumix-gh6", e = A.ITEM.get(g7);
  ok(e && !A.ITEM.get(g6) && e.it.url === "https://www.diff-e-rent.com/shop/panasonic-lumix-gh7-10579" && (e.it.camera || {}).sensor === "MFT" && A.recProfile(e.it.name) === A.REC.gh7, "the GH7 at Diff-e-rent: its own id, link, sensor and recording formats; the GH6 is gone from the catalog");
  const pr = A.newProduction({ name: "GH6 job", houseId: "different" }); pr.items[g6] = { qty: 1, section: "camera", name: "Panasonic Lumix GH6", orig: "Panasonic Lumix GH6" };
  A.app.productions.push(pr); A.app.settings.favorites = A.app.settings.favorites || {};
  let fine = true; try { A.upData(pr, "production"); A.listText(pr); A.csvText(pr); A.docxXml(pr); A.exportHtml(pr); A.favoritesFor(pr); } catch (x) { fine = false; console.log(x); }
  ok(fine && /GH6/.test(A.listText(pr)) && /GH6/.test(A.csvText(pr)) && pr.items[g6].name === "Panasonic Lumix GH6" && A.recProfile("Panasonic Lumix GH6") === A.REC.gh6, "a saved list holding the GH6 opens, exports and keeps its name and media formats");
  A.app.productions.pop();
  const r = A.impMatch("different", "Panasonic Lumix GH6", "camera"), r2 = A.impMatch("different", "GH6", "camera");
  ok(r.kind !== "sure" && r2.kind !== "sure", "an imported 'GH6' isn't matched to the GH7 for sure: " + r.kind + " / " + r2.kind);
  const c = A.cardsFor(A.newProduction({ houseId: "different" }), A.ITEM.get(g7));
  ok(A.ITEM.get(g7).it.camera.media.join() === "CFexpress Type B,SD" && c.length > 0, "the GH7 suggests its cards (CFexpress Type B, SD): " + c.length);
}
{ const f = A.app.settings.favorites; f["different:panasonic-lumix-gh6"] = { name: "Panasonic Lumix GH6" }; let fine = true;
  try { const pr = A.newProduction({ houseId: "different" }); A.favoritesFor(pr); A.app.productions.push(pr); const pid = A.app.pid; A.app.pid = pr.id; try { A.viewFavorites(pr, A.houseById("different")); } finally { A.app.pid = pid; A.app.productions.pop(); } } catch (x) { fine = false; console.log(x); }
  delete f["different:panasonic-lumix-gh6"]; ok(fine, "a GH6 favorite (the item gone from Diff-e-rent) doesn't break the Favorites page"); }
{ // the GH6's battery (ACC Boss ruling 28.12; Panasonic's own battery page: DC-GH6 takes the DMW-BLK22): a GH6 battery line asks for the BLK22, never the camera
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const C = new Function(js + ";return { impBattFor };")();
  ok(C.impBattFor("GH6 Batteries") === "DMW-BLK22 Batteries" && C.impBattFor("Panasonic Lumix GH6 batteries") === "DMW-BLK22 batteries" && C.impBattFor("DC-GH6 battery") === "DMW-BLK22 battery"
    && C.impBattFor("Panasonic GH6") === "Panasonic GH6" && C.impBattFor("GH5 Batteries") === "DMW-BLF19 Batteries", "import: GH6 batteries are Panasonic's DMW-BLK22; a GH6 line without batteries stays the camera");
  global.window = W0; }
{ // the GH7's battery (ACC Boss ruling 28.12; Panasonic's GH7 Complete Guide DVQP3109: "The battery that can be used with the camera is DMW-BLK22")
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const C = new Function(js + ";return { impBattFor };")();
  ok(C.impBattFor("GH7 Batteries") === "DMW-BLK22 Batteries" && C.impBattFor("Panasonic Lumix GH7 battery") === "DMW-BLK22 battery" && C.impBattFor("DC-GH7 batts") === "DMW-BLK22 batts" && C.impBattFor("Panasonic GH7") === "Panasonic GH7",
    "import: GH7 batteries are Panasonic's DMW-BLK22; a GH7 line without batteries stays the camera");
  global.window = W0;
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name, gh7 = [...A.ITEM.values()].some(x => /\bGH7\b/.test(x.it.name));
  for (const h of ["utopia", "fitussi", "different", "ag", "glikson"]) for (const t of ["GH7 Batteries", "Panasonic Lumix GH7 batteries"]) { const r = A.impParse(t, h)[0]; ok(!/\bGH7\b/.test(nm(r.id)), `import (${h}): "${t}" is never the GH7 camera: ${r.kind} ${nm(r.id) || "nothing"}${gh7 ? "" : " (no GH7 in the test catalog)"}`); } }

// a line of batteries is never the camera it names (Learning Curve 28.12: "ARRI Alexa Mini Batteries" was the Alexa Mini, 144 of 190 cameras so)
{ const bad = [];
  for (const [, e] of A.ITEM) { if (e.c.id !== "camera" || e.it.removed) continue;
    const nm = String(e.it.name).split(/\s+(?:\+|&|and|with|w\/)\s+/i)[0];   // the camera's own name ("… With FarSight Monitoring" would be what comes with it)
    for (const t of [nm + " Batteries", nm + " battery", nm + " batts"]) { const r = A.impMatch(e.h.id, t); if (r.id && A.ITEM.get(r.id).c.id === "camera") bad.push(e.h.id + ": " + t); } }
  ok(!bad.length, "every camera in all five houses: '<camera> Batteries' never comes back as a camera: " + bad.slice(0, 5).join(" | "));
  const p = A.impParse("Sony FX3 + 2x NP-FZ100", "utopia"), q = A.impParse("Sony FX3 + 2 Batteries", "utopia"), m = A.impParse("ARRI Alexa Mini", "utopia");
  ok(p[0].id === "utopia:" + p[0].id.split(":")[1] && A.ITEM.get(p[0].id).c.id === "camera" && p[0].kind === "sure" && q[0].kind === "sure" && A.ITEM.get(q[0].id).c.id === "camera" && A.ITEM.get(m[0].id).c.id === "camera",
    "a line that names the camera and its batteries is still the camera, part by part; a camera line without batteries stays the camera");
}
{ // a battery line never takes a camera (ACC Boss ruling 28.12; the scan from Learning Curve): every camera of the five real catalogs, its own name and its short model, in English and Hebrew
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse };")();   // the real catalogs, not the test fixture
  const isCam = x => x && x.c && x.c.id === "camera", bad = [], nm = id => (R.ITEM.get(id) || { it: {} }).it.name;
  let n = 0;
  for (const x of R.ITEM.values()) {
    if (x.it.removed || !isCam(x)) continue; n++;
    const brand = String(x.it.brand || "").toLowerCase(), own = x.it.name.split(/\s+(?:\+|&|and|with|w\/)\s+/i)[0], short = x.it.name.split(/\s+/).filter(w => w.toLowerCase() !== brand).slice(0, 3).join(" ");
    for (const s of [own, short]) for (const t of [s + " Batteries", s + " battery", s + " batts", "סוללות " + s, "בטריות " + s]) {
      for (const r of R.impParse(t, x.h.id)) if ([r.id, ...(r.opts || []).map(o => o.id || o)].some(id => isCam(R.ITEM.get(id)))) { bad.push(`${x.h.id}: "${t}" → ${r.kind} ${nm(r.id)}`); break; }
    }
  }
  ok(n >= 200 && !bad.length, `import: a battery line never takes a camera, not even among its choices (${n} cameras, 5 spellings, own name and short model): ${bad.length} do${bad.length ? ": " + bad.slice(0, 5).join(" | ") : ""}`);
  // a camera that comes with its batteries stays the camera, the batteries its part
  const cw = ["Alexa Mini + 4 batteries", "Alexa Mini with batteries", "ARRI Alexa Mini w/ 4 batteries"].map(t => R.impParse(t, "utopia")[0]), fx = ["Sony FX3 incl. 3 batteries", "Sony FX3 including batteries", "Sony FX3 + 2x NP-FZ100"].map(t => R.impParse(t, "utopia"));
  ok(cw.every(r => r.kind === "sure" && isCam(R.ITEM.get(r.id)) && /alexa mini/i.test(nm(r.id)) && r.kids.some(k => /batter/i.test(k.name)))
    && fx.every(rs => rs[0].kind === "sure" && /fx3/i.test(nm(rs[0].id))) && fx[0][0].kids.some(k => /3 batteries/.test(k.name)) && fx[2].some(r => /np-fz100/i.test(nm(r.id)) && !isCam(R.ITEM.get(r.id))),
    "import: 'Alexa Mini + 4 batteries' / 'with batteries' / 'w/', 'FX3 incl. 3 batteries' / 'including' stay the camera with the batteries as its part; 'FX3 + 2x NP-FZ100' is the camera and its batteries");
  // plates, chargers, grips, dummies: each finds itself by its own name (the GH5 dummy was lost to IMP_BATT's DMW-BLF19)
  const own = [...R.ITEM].filter(([, e]) => !e.it.removed && /batter/i.test(e.it.name) && /plate|dummy|grip|charg|adapter|eliminator/i.test(e.it.name) && !/\s\+\s/.test(e.it.name));
  const lost = own.filter(([id, e]) => R.impParse([e.it.brand, e.it.name].filter(Boolean).join(" "), e.h.id)[0].id !== id).map(([, e]) => e.it.name);
  ok(own.length >= 20 && !lost.length && R.impParse("FX3 battery charger", "utopia")[0].id && !isCam(R.ITEM.get(R.impParse("FX3 battery charger", "utopia")[0].id)), `import: battery plates, chargers, grips and dummies find themselves (${own.length}): ${lost.join(" | ")}`);
  global.window = W0; }

// two more Diff-e-rent sets (ACC Boss 28.12): SLR Magic APO MicroPrime from the house's photo; Zeiss B Speed, the 2 of 5 the page names
{ const L = id => A.ITEM.get(id).it.lens;
  ok(L("different:slr-magic-apo-microprime-cine-set-of-4").focals === "25, 32, 50, 85mm" && L("different:carl-zeiss-uncoated-b-speed-lens-lens-set-of-5").count === 5 && L("different:carl-zeiss-uncoated-b-speed-lens-lens-set-of-5").focals === "18, 25, 35, 50, 85mm", "SLR Magic APO set of 4 and the B Speed's five lenses (the house, 28.12)");
}
{ // a battery line offers only batteries (ACC Boss ruling 28.12, the 15 weak offers from Learning Curve's rerun: "Alexa Mini Batteries" offered the ARRI Vertical Format Set)
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse };")(), bad = [];
  const isBatt = x => x && (x.c.id === "power" || /\bbatter(?:y|ies)\b/i.test(x.it.name));
  for (const x of R.ITEM.values()) {
    if (x.it.removed || x.c.id !== "camera") continue;
    const own = x.it.name.split(/\s+(?:\+|&|and|with|w\/)\s+/i)[0];
    for (const t of [own + " Batteries", "סוללות " + own]) for (const r of R.impParse(t, x.h.id)) for (const id of [r.id, ...(r.opts || []).map(o => o.id || o)].filter(Boolean)) if (R.ITEM.get(id) && !isBatt(R.ITEM.get(id))) bad.push(`${x.h.id}: "${t}" → ${R.ITEM.get(id).it.name}`);
  }
  const fl = R.impParse("Profoto B1 Battery", "different")[0];
  ok(!bad.length && /profoto b1 series flash battery/i.test((R.ITEM.get(fl.id) || { it: {} }).it.name), "import: a battery line offers only the house's batteries (its power items, or a battery kept elsewhere: Profoto's flash battery): " + bad.slice(0, 5).join(" | "));
  global.window = W0; }
// --- Find a lens, the words' counts follow the other filters (Ofir 28.12, via ACC Boss): each word counts the lenses that pass every filter but
//     its own section's, with that word chosen there; lfFails is lfPass split by filter; Reset (no filter) brings the house totals back
{
  const base = { t: "", kind: "", mount: "", brand: "", cov: "", covOnly: false, cfOn: false, cfIn: 24, more: {} };
  const lq = A.app.lfq, bad = [];
  const mixes = [[{}, ""], [{ mount: "PL" }, ""], [{ kind: "sph-prime|ana", cov: "S35", covOnly: true }, ""], [{ t: "2", cov: "FF" }, ""], [{ mount: "PL|EF", cfOn: true, cfIn: 24 }, ""], [{ kind: "sph-zoom" }, "zeiss"], [{ brand: "Canon|ZEISS", t: "2.8" }, ""]];
  for (const hid of ["utopia", "fitussi", "different", "ag", "glikson"]) {
    const L = A.lfLenses(A.houseById(hid));
    for (const [mx, q] of mixes) { A.app.lfq = q; const s = { ...base, ...mx }, tag = `${hid} ${JSON.stringify(mx)}${q ? " q=" + q : ""}`;
      if (L.some(x => (A.lfFails(s, x) === 0) !== A.lfPass(s, x))) bad.push(`${tag}: lfFails and lfPass disagree`);
      const wc = A.lfWordCounts(s, L);
      for (const k of ["kind", "mount", "brand"]) for (const [v, n] of wc[k]) { const want = L.filter(x => A.lfPass({ ...s, [k]: v }, x)).length; if (n !== want) bad.push(`${tag}: ${k} ${v} counts ${n}, lfPass ${want}`); }
      if (!q && !Object.keys(mx).length) for (const [v, n] of wc.mount) if (n !== L.filter(x => x.sp.mounts.includes(v)).length) bad.push(`${hid}: with no filter, ${v} isn't the house total`); } }
  A.app.lfq = lq;
  ok(!bad.length, "Find a lens: each word's count equals lfPass with the other filters, in all five houses" + (bad.length ? ` (${bad.slice(0, 4).join("; ")})` : ""));
  ok(/const F = L\.map\(y => lfFails\(s, y\)\)/.test(builtHtml) && /cand\[k\] = L\.filter\(\(y, i\) => !\(F\[i\] & ~LF_BIT\[k\]\)\)/.test(builtHtml), "Find a lens: the scales' marks count each lens once, with every other filter");
  ok(/w\.classList\.toggle\("zero", !n && !on\); w\.disabled = !n && !on;/.test(builtHtml), "Find a lens: a word at 0 is faint in its place; one already ticked stays ticked and can be unticked");
  ok(/style="--lfd:\$\{String\(n\)\.length\}"/.test(builtHtml) && /\.lf-w small \{ min-width: max\(26px, calc\(var\(--lfd, 2\) \* 1ch\)\); \}/.test(builtHtml), "Find a lens: a word's count box keeps the width of the house total");
}
// --- Find a lens, sets (Ofir 28.12: "C, with the colours of A"): a set's tag reads "Set · N", N the lenses known (the catalog's count, else its
//     lenses or zooms); the filter's Sets section (sets and kits / single lenses) counts like the other words; a set's card puts its table first
{
  const base = { t: "", set: "", kind: "", mount: "", brand: "", cov: "", covOnly: false, cfOn: false, cfIn: 24, more: {} }, lq = A.app.lfq, bad = [], per = [];
  A.app.lfq = "";
  for (const hid of ["utopia", "fitussi", "different", "ag", "glikson"]) {
    const L = A.lfLenses(A.houseById(hid)), S = L.filter(x => x.sp.set);
    for (const x of S) { const n = A.lfSetN(x); if (!(n >= 2)) bad.push(`${x.id}: a set of ${n}`); }
    for (const mx of [{}, { set: "set" }, { set: "single", mount: "PL" }, { set: "set|single", cov: "FF" }, { kind: "ana", set: "set" }]) { const s = { ...base, ...mx }, wc = A.lfWordCounts(s, L);
      for (const [v, n] of wc.set) { const want = L.filter(x => A.lfPass({ ...s, set: v }, x)).length; if (n !== want) bad.push(`${hid} ${JSON.stringify(mx)}: ${v} counts ${n}, lfPass ${want}`); }
      if (L.some(x => (A.lfFails(s, x) === 0) !== A.lfPass(s, x))) bad.push(`${hid} ${JSON.stringify(mx)}: lfFails and lfPass disagree`); }
    if (A.lfWordCounts(base, L).set.get("set") !== S.length) bad.push(`${hid}: with no filter, Sets and kits isn't the house's ${S.length}`);
    per.push(`${hid} ${S.length}`); }
  A.app.lfq = lq;
  ok(!bad.length, `Find a lens: Sets and kits / Single lenses count like the other words, every set counts 2 or more (${per.join(", ")})` + (bad.length ? ` (${bad.slice(0, 4).join("; ")})` : ""));
  const D = A.lfLenses(A.houseById("different")), byId = id => D.find(x => x.id === id);
  const nOf = id => byId(id) ? A.lfSetN(byId(id)) : "missing";
  ok(nOf("different:carl-zeiss-contax-lens-set-of-6-p-bs") === 6 && nOf("different:laowa-24mm-t8-2x-macro-pro2be-3-lens-set") === 3 && nOf("different:dzo-pictor-zoom-s35-lens-set-20-55-50-125") === 2,
    `Find a lens: a set counts the lenses known: Contax 6 (all six known since the house's list, 28.12), Laowa Pro2be 3 (three 24mm probes), a kit of two zooms 2 (${nOf("different:carl-zeiss-contax-lens-set-of-6-p-bs")}, ${nOf("different:laowa-24mm-t8-2x-macro-pro2be-3-lens-set")}, ${nOf("different:dzo-pictor-zoom-s35-lens-set-20-55-50-125")})`);
  ok(/const lfTag = x => x\.sp\.set \? `<span class="lf-tag">Set<span class="lf-tagn"> · \$\{lfSetN\(x\)\}<\/span><\/span>`/.test(builtHtml) && /\.lf-tag1 \.lf-tagn \{ position: absolute;[^}]*clip-path: inset\(50%\)/.test(builtHtml), "Find a lens: the tag reads Set · N, and where it's shortened the count stays for a screen reader");
  ok(/function lfTagFit\(\) \{[^\n]*\n[^\n]*\n  const grows = rows\.some/.test(builtHtml) && /lfTagFit\(\); lfPaint\(\);/.test(builtHtml), "Find a lens: Set alone is one choice for every row, made when the list is drawn");
  ok(/\$\{sp\.per \? `<div class="f-set">[^\n]*\n    <dl class="lf-dl">/.test(builtHtml) && /!\(sp\.per && f\[1\] === "Lens by lens, below"\)/.test(builtHtml), "Find a lens: a set's card shows its table first, without the 'Lens by lens, below' lines");
  ok(/case "lf-reset": \{ const s = fin\(\); Object\.assign\(s, \{ t: "", set: "",/.test(builtHtml), "Find a lens: Reset clears the Sets section");
}
{ // a camera's accessory named after it is never the camera, nor among its choices (ACC Boss ruling 28.12): cards, media, monitor, cable, case, top handle, handle, charger, cage, in English and Hebrew
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse, cardChoices };")();
  const isCam = x => x && x.c && x.c.id === "camera", nm = id => (R.ITEM.get(id) || { it: {} }).it.name, bad = [];
  const W = [["Cards", "כרטיסים"], ["Media", "מדיה"], ["Monitor", "מוניטור"], ["Cable", "כבל"], ["Case", "קייס"], ["Top Handle", "ידית"], ["Handle", "ידיות"], ["Charger", "מטען"], ["Cage", "קייג'"], ["Reader", "Cage for"], ["Drives", "Mags for"]];
  let n = 0;
  for (const x of R.ITEM.values()) {
    if (x.it.removed || !isCam(x)) continue; n++;
    const own = x.it.name.split(/\s+(?:\+|&|and|with|w\/)\s+/i)[0], brand = String(x.it.brand || "").toLowerCase(), short = own.split(/\s+/).filter(w => w.toLowerCase() !== brand).slice(0, 3).join(" ");
    for (const [w, hw] of W) for (const s of [own, short]) for (const t of [s + " " + w, hw + " " + s]) for (const r of R.impParse(t, x.h.id)) if ([r.id, ...(r.opts || []).map(o => o.id || o)].some(id => isCam(R.ITEM.get(id)))) { bad.push(`${x.h.id}: "${t}" → ${r.kind} ${nm(r.id)}`); break; }
  }
  ok(n >= 200 && !bad.length, `import: a camera's cards, media, monitor, cable, case, handle, charger or cage never comes back as the camera, nor among its choices (${n} cameras): ${bad.length}: ${bad.slice(0, 4).join(" | ")}`);
  // the accessory is the line's thing: a camera with it stays the camera, the accessory its part
  const kid = (t, w) => { const r = R.impParse(t, "utopia")[0]; return r.kind === "sure" && isCam(R.ITEM.get(r.id)) && (r.kids || []).some(k => new RegExp(w, "i").test(k.name)); };
  ok(kid("Sony FX3 with top handle", "top handle") && kid("Canon C70 incl. case", "case") && kid("Sony FX6 body and media", "media") && isCam(R.ITEM.get(R.impParse("Sony Venice 2 + cage", "utopia")[0].id)),
    "import: 'FX3 with top handle', 'C70 incl. case', 'FX6 body and media', 'Venice 2 + cage' stay the camera");
  // cards and media: the cards the app suggests for that camera, the size the line asks for first; none listed: typed in as written
  const fx6 = [...R.ITEM.values()].find(x => x.h.id === "utopia" && /\bfx6\b/i.test(x.it.name) && isCam(x)), ch = new Set(R.cardChoices(fx6, "utopia").map(c => c.id));
  const c160 = R.impParse("Sony FX6 cards 160GB", "utopia")[0], cAny = R.impParse("Sony FX6 media", "utopia")[0];
  ok(c160.kind === "sure" && /160\s*gb/i.test(nm(c160.id)) && ch.has(c160.id) && cAny.opts.length && cAny.opts.every(o => ch.has(o.id || o)), `import: 'FX6 cards 160GB' is the house's 160GB card the FX6 takes (${nm(c160.id)}); 'FX6 media' offers only the FX6's cards`);
  global.window = W0; }
{ // כלוב is a camera's cage, as קייג' (Import list → Learning Curve, 28.12): "כלוב ל-FX3" is a cage, never the FX3 camera
  const nm = id => (A.ITEM.get(id) || { it: { name: "" } }).it.name;
  ok(["utopia", "different", "ag"].every(h => { const P = t => A.impParse(t, h)[0].id || ""; return P("כלוב ל-FX3") === P("קייג' ל-FX3") && P("כלובים למצלמה") === P("קייג' למצלמה"); }), "import: כלוב / כלובים read as cage, as קייג'");
  const r = A.impParse("כלוב ל-FX3", "utopia")[0]; ok(!/^Sony (?:ILME-)?FX3$|Cinema Camera$/.test(nm(r.id)), `import: "כלוב ל-FX3" is never the FX3 camera: ${r.kind} ${nm(r.id) || "nothing"}`); }
{ // drives, mags, readers, a bare kind (ACC Boss ruling 28.12): "Alexa 35 Codex drives" is the camera's drives; a reader is the house's reader for that media, never a card or the camera; "+ cage" is never sure of a cage made for something else
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse };")();
  const P = (t, h = "utopia") => R.impParse(t, h), E = id => R.ITEM.get(id) || { it: { name: "" }, c: {}, s: {} }, ids = r => [r.id, ...(r.opts || []).map(o => o.id || o)].filter(Boolean);
  const cam = id => E(id).c.id === "camera", codex = r => ids(r).length && ids(r).every(id => /codex compact drive/i.test(E(id).it.name) && E(id).s.id !== "card_readers");
  const d35 = P("ARRI Alexa 35 Codex drives")[0], lf = P("ARRI Alexa Mini LF mags")[0], rd = P("Sony FX3 card reader")[0], cf = P("CFexpress reader")[0], film = P("ARRI Arriflex 416 Plus magazines")[0];
  ok(codex(d35) && codex(lf), `import: 'Alexa 35 Codex drives' and 'Alexa Mini LF mags' are the camera's Codex drives: ${E(d35.id).it.name} / ${E(lf.id).it.name}`);
  ok(rd.kind === "maybe" && ids(rd).every(id => E(id).s.id === "card_readers") && ids(cf).every(id => E(id).s.id === "card_readers") && film.kind === "none" && !film.id,
    "import: 'FX3 card reader' offers the house's reader for its media, to check; 'CFexpress reader' offers no card; a film camera's magazines are typed in, never the camera");
  const v = P("Sony Venice 2 + cage");
  ok(cam(v[0].id) && v[0].kind === "sure" && (v[0].kids || []).some(k => /cage/i.test(k.name)) && !v.some(r => r.kind === "sure" && /cage/i.test(E(r.id).it.name)) && P("cage")[0].kind !== "sure",
    "import: 'Venice 2 + cage' is the Venice with a cage to check, not Utopia's Hollyland Monitor Cage for sure; 'cage' alone is never sure of it");
  global.window = W0; }

// every catalog item has its product page (ACC Boss 28.12; the ND sets and generic cards the app makes have none), but for these known ones: no page on the house's site today (Diff-e-rent's read 26.11, gone since; Utopia's LMD-A240)
{ const NO_PAGE = new Set(["different:teradek-bolt-500-xt-1-1-wireless-video-kit", "different:teradek-bolt-500-xt-1-2-wireless-video-kit", "different:teradek-bolt-500-xt-1-3-wireless-video-kit",
    "different:teradek-ranger-micro-750-1-1-kit", "different:teradek-bolt-6-750-lt-sdi-hdmi-kit-1-1", "different:teradek-bolt-4k-lt-750-sdi-hdmi-receiver-1-1-v-mount-back",
    "different:teradek-bolt-4k-lt-750-sdi-hdmi-kit-1-1", "different:teradek-bolt-4k-lt-750-sdi-hdmi-1-2-kit", "different:17-tvlogic-lvm171w-production-monitor",
    "different:4x5-65-arri-nd-set-of-3", "different:hague-sm1-camera-suction-mount", "utopia:sony-lmd-a240-24"]);
  const miss = [...A.ITEM].filter(([id, e]) => !e.it.url && !NO_PAGE.has(id) && /^(utopia|fitussi|different|ag|glikson):/.test(id) && !/:(ndset|card)-/.test(id)).map(([id]) => id), stale = [...NO_PAGE].filter(id => A.ITEM.get(id) && A.ITEM.get(id).it.url);
  ok(!miss.length && !stale.length, "every catalog item has its product page" + (miss.length ? ": no link: " + miss.slice(0, 40).join(", ") : "") + (stale.length ? "; linked now, take off the list: " + stale.join(", ") : ""));
}
{ // the keyboard never opens by itself (Ofir 28.12): one central way in 01-core.js, nothing around it
  const fs = require("fs"), P = require("path"), JS = P.join(__dirname, "js"), core = fs.readFileSync(P.join(JS, "01-core.js"), "utf8");
  const all = fs.readdirSync(JS).filter(f => f.endsWith(".js")).map(f => [f, fs.readFileSync(P.join(JS, f), "utf8")]).concat([["app_template.html", fs.readFileSync(P.join(__dirname, "app_template.html"), "utf8")], ["standalone.js", fs.readFileSync(P.join(__dirname, "../../tools/standalone.js"), "utf8")]]);
  const bypass = all.filter(([f, s]) => /\bautofocus\b/.test(s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")) || (f !== "01-core.js" && /prototype\.(focus|select|setSelectionRange)\b|focus0|\.focus\.(call|apply)\(|showPicker\(/.test(s)));
  ok(!bypass.length && /HTMLElement\.prototype\.focus = focus/.test(core) && /C\.prototype\.select = /.test(core) && /C\.prototype\.setSelectionRange = /.test(core) && /addEventListener\("invalid"/.test(core) && core.indexOf("kbGuard") < core.indexOf("function errText"),
    "keyboard: every focus(), select() and setSelectionRange() goes through the central way in 01-core.js; no autofocus, no way around it" + (bypass.length ? " (" + bypass.map(x => x[0]).join(", ") + ")" : ""));
  // the rule itself, on a stand-in page: touch or mouse, writing or not, a tap on the field or elsewhere
  const src = ["const kbText", "const kb =", "function kbTouch", "function kbMay"].map(k => { const i = core.indexOf(k), j = core.indexOf("\n", k.startsWith("function kbMay") ? core.indexOf("\n}", i) + 1 : i); return core.slice(i, j); }).join("\n");
  const run = (touch, active, tap, writing) => { const doc = { activeElement: active }, el = { nodeType: 1, tagName: "INPUT", type: "text", id: "f", contains: x => x === el };
    return new Function("document", "matchMedia", "el", "tap", "writing", "Date", src + "\nkb.tap = tap === 'el' ? el : tap; kb.at = Date.now(); kb.writing = writing; return kbMay(el);")(doc, () => ({ matches: touch }), el, tap, writing, { now: () => 1e12 }); };   // its own clock: another test may leave Date.now running
  const btn = { nodeType: 1, tagName: "BUTTON", id: "b", closest: () => null };
  ok(!run(true, btn, btn, false) && run(true, btn, btn, true) && run(true, btn, "el", false) && run(false, btn, btn, false) && run(true, { nodeType: 1, tagName: "TEXTAREA" }, btn, false),
    "keyboard: on a touch screen a field gets the cursor from code only while he is writing or when he tapped it; with a mouse as before (28.12)");
}
{ // never sure of a wrong item (ACC Boss ruling 28.12): drives after a camera that is only a maybe offer the likely cameras' media; a camera cage is not the house's only cage, a monitor's, for sure
  const W0 = global.window; global.window = Object.assign({ addEventListener() {}, removeEventListener() {}, scrollTo() {}, scrollY: 0 }, W0 || {}, { addEventListener() {} });
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse };")();
  const P = (t, h = "utopia") => R.impParse(t, h)[0], E = id => R.ITEM.get(id) || { it: { name: "" }, c: {} }, ids = r => [r.id, ...(r.opts || []).map(o => o.id || o)].filter(Boolean);
  const d = P("Alexa 35 drives");
  ok(d.kind === "maybe" && ids(d).length && ids(d).every(id => /codex compact drive/i.test(E(id).it.name)), "import: 'Alexa 35 drives' (the 35 or the 35 Extreme) offers their Codex drives to check, never the camera: " + E(d.id).it.name);
  const self = ["ARRI Codex Compact Drive 1TB", "RED Station RED Mini-Mag"].map(n => [...R.ITEM].find(([, e]) => e.h.id === "utopia" && e.it.name === n)).filter(Boolean);
  ok(self.length === 2 && self.every(([id, e]) => P([e.it.brand, e.it.name].filter(Boolean).join(" ")).id === id), "import: an item named with the word ('ARRI Codex Compact Drive 1TB', 'RED Station RED Mini-Mag') still finds itself");
  const cc = [["utopia", "camera cage"], ["utopia", "קייג' למצלמה"], ["fitussi", "כלוב למצלמה"], ["fitussi", "camera cable"]].map(([h, t]) => P(t, h));
  ok(cc.every(r => r.kind !== "sure") && P("Advice UPS", "utopia").kind === "sure", "import: 'camera cage' / 'קייג' למצלמה' / 'camera cable' are to check, not the house's only monitor cage or drum cable for sure; a model still is ('Advice UPS')");
  global.window = W0; }

// wireless video whose make-up the name fixes (Ofir 28.12): a 1:2 kit, a transmitter or a receiver alone is counted as plain pieces, no TX/RX drawer
{ const id = "glikson:teradek-bolt-4k-lt-750-1-2-1x-tx-2x-rx", rxId = "different:teradek-bolt-500-xt-video-receiver", e = A.ITEM.get(id);
  ok(e && !e.it.txrx && e.it.wlk.t === 1 && e.it.wlk.r === 2 && A.ITEM.get(rxId).it.wlk.t === 0 && A.ITEM.get("utopia:hollyland-syscom-421-1800-wireless-transmission-system-sdi-hdmi-ip-4-tx-1rx").it.wlk.t === 4, "kits by their name: Glikson's Bolt 1:2 is 1 TX + 2 RX, a receiver alone 0 + 1, the Syscom 4*TX + 1RX");
  const pr = A.newProduction({ name: "WL", houseId: "glikson" }); A.setQty(pr, id, 2); const l = pr.items[id];
  ok(l.tx === undefined && l.qty === 2 && !/\bTX\b/.test(A.listText(pr).replace(/1x TX \+ 2x RX/g, "")) && !/\bRX\b/.test(A.csvText(pr).replace(/1x TX \+ 2x RX/g, "")), "a fixed kit is 2 plain pieces: no TX/RX on the line or in the exports beyond its name");
  const ut = A.ITEM.get("utopia:teradek-bolt-6-lt-750-3g-sdi-hdmi-wireless-video-set");
  ok(ut && ut.it.txrx && !ut.it.wlk, "a set with no fixed make-up keeps its TX/RX choice");
  const d = A.newProduction({ name: "WL2", houseId: "different" }); A.setQty(d, "different:teradek-bolt-500-xt-video-receiver", 1);
  ok(d.items["different:teradek-bolt-500-xt-video-receiver"].tx === undefined, "a receiver alone no longer starts as 1 TX + 1 RX");
}
// Floating pieces pinned to what they belong to (Design 28.12, Boss: the TX/RX drawer's way): the "+" and ⋯ menus, a field's suggestions,
// the line's ✓ and the pad's pop-ups sit absolute in the layer that carries their anchor; nothing places them on scroll
{
  const css = builtHtml, src = require("fs").readdirSync(require("path").join(__dirname, "js")).map(f => require("fs").readFileSync(require("path").join(__dirname, "js", f), "utf8")).join("\n");
  ok(/function pinHost\(a, free\)/.test(src) && /function pinAt\(el, want\)/.test(src), "pin: one way to find a piece's layer and place it there");
  ok(["add-menu", "sug", "ok-tick", "nt-pop"].every(c => new RegExp(`\\.${c} \\{ position: absolute; z-index: 3;`).test(css)), "pin: the menus, the suggestions, the ✓ and the pad's pop-ups are part of the page (absolute, under the sticky bars)");
  ok(!/addEventListener\("scroll", (keep|sugPlace|okFollow)/.test(src) && !/visualViewport\.addEventListener\("scroll", sugPlace\)/.test(src), "pin: nothing places them on scroll");
  ok(/host\.appendChild\(m\)/.test(src) && /addMenuHome = \{ m, at: m\.parentNode/.test(src), "pin: a \"+\" menu inside a category block floats in the page layer, and goes home when it closes");
  ok(/\.modal-card \{ overflow-y: auto; overscroll-behavior: contain; position: relative; \}/.test(css), "pin: a sheet carries what floats by its fields as it scrolls");
}

// Diff-e-rent's ten sets whose page doesn't list the lenses: the house's own set records (ACC Boss 28.12): the Set tag counts every lens, Find a lens finds each one by its focal length
{
  const L = A.lfLenses(A.houseById("different")), want = {
    "cooke-s4-set-of-10-lenses": [18, 25, 27, 32, 40, 50, 65, 75, 100, 135], "carl-zeiss-high-speed-t1-3-5-lens-set": [18, 25, 35, 50, 85],
    "carl-zeiss-uncoated-b-speed-lens-lens-set-of-5": [18, 25, 35, 50, 85], "rokinon-xeen-cf-pro-5-lens-pl-mount-cine-lens": [16, 24, 35, 50, 85],
    "set-of-4-dzofilm-arles-t1-4-ff-vv-prime-arri-pl": [25, 35, 50, 75], "cooke-panchro-tls-7-lens-set": [18, 25, 32, 40, 50, 75, 100],
    "ironglass-carl-zeiss-jena-rehoused-lens-set-of-6": [20, 28, 35, 50, 80, 120], "richard-gale-optics-dog-schidt-trump-lenses-set": [38, 58, 88],
    "s-m-helios-set-of-7-lenses-pl-mount": [20, 28, 37, 58, 85, 135, 250], "carl-zeiss-contax-lens-set-of-6-p-bs": [21, 28, 35, 50, 85, 135] };
  const bad = [];
  for (const [slug, f] of Object.entries(want)) {
    const x = L.find(y => y.id === "different:" + slug);
    if (!x) { bad.push(slug + ": not in Find a lens"); continue; }
    if (!x.sp.set || A.lfSetN(x) !== f.length) bad.push(`${slug}: Set tag ${A.lfSetN(x)}, want ${f.length}`);
    if (f.some(mm => !x.sp.focals.includes(mm))) bad.push(`${slug}: focals ${x.sp.focals}`);
    if (/lists \d|unmarked/.test(x.e.it.lens.note || "")) bad.push(slug + ": still a partial-list note");
  }
  ok(!bad.length, "Diff-e-rent's ten sets: every lens listed, counted and found" + (bad.length ? ": " + bad.join("; ") : ""));
  const xe = A.ITEM.get("different:rokinon-xeen-cf-pro-5-lens-pl-mount-cine-lens").it.lens;
  ok(xe.stop === "T1.5–T2.6" && xe.stops["16"] === "T2.6" && A.ITEM.get("different:s-m-helios-set-of-7-lenses-pl-mount").it.lens.stops["250"] === "f/3.5", "the XEEN set's range covers its 16mm T2.6; the Helios set's Jupiter-36B is f/3.5");
}
// The production's name, centred (Ofir 28.12, option 2 without a bar): " - " makes a title and a subtitle in the house's ink, the text as
// typed (the dash kept for a screen reader); the line's direction from its letters; its size fitted, never cut
{
  const q = A.newProduction({ name: "אולי זאת אהבה - טסטים", houseId: "different", company: "פילמה" }); A.app.productions.push(q); A.app.pid = q.id; A.app.view = "production"; A.app.tab = "list";
  const v = A.viewProduction();
  ok(/<div class="ph-blk" dir="rtl"><h2 class="ph-name" dir="rtl" aria-label="אולי זאת אהבה - טסטים"><span class="t" aria-hidden="true"><bdi>אולי זאת אהבה<\/bdi><\/span><span class="s" aria-hidden="true"><bdi>טסטים<\/bdi><\/span><\/h2>/.test(v), "header: \" - \" splits the name into a title and a subtitle, right to left for Hebrew; a screen reader hears it as typed");
  q.name = "The Long Night"; const v2 = A.viewProduction();
  ok(/<div class="ph-blk" dir="ltr"><h2 class="ph-name" dir="ltr"><span class="t"><bdi>The Long Night<\/bdi><\/span><\/h2>/.test(v2), "header: a name with no \" - \" is a title alone, left to right for English");
  const css = builtHtml;
  ok(/\.ph-blk \.ph-name \.s \{[^}]*color: var\(--ph-ink/.test(css) && /html\[data-house="different"\] \{ --ph-ink: var\(--house-different-ink\); \}/.test(css), "header: the subtitle in the house's ink");
  ok(/\.prod-head\.ph-stack \.ph-blk \{[^}]*justify-items: center;[^}]*text-align: center;/.test(css) && !/ph-bar/.test(css), "header: one centred block, no bar");
  { const src0 = () => require("fs").readdirSync(require("path").join(__dirname, "js")).map(f => require("fs").readFileSync(require("path").join(__dirname, "js", f), "utf8")).join("\n");
  ok(/function fitName\(\)/.test(src0()) && /classList\.add\("wrap"\)/.test(src0()), "header: the name's size fitted to it; the dates bar puts Prep under Shoot when even tight it would cut a word"); }
  A.app.productions.pop();
}
// The Camera List's add row (Ofir 28.12, approved from its preview): "+ Add" opens Item | Sub-item | Note in the row; Sub-item and Note go
// to the category's last added item (its chip picks another); a tap on a word counts as a tap on its field for the keyboard
{
  const q = A.newProduction({ name: "QA", houseId: "different" }); q.byCat = true; A.app.productions.push(q); A.app.pid = q.id; A.app.view = "production"; A.app.tab = "list";
  const ids = [...A.ITEM.keys()].filter(k => k.startsWith("different:")); A.setQty(q, ids[0], 1);
  const v = A.viewProduction();
  ok(/<div class="qa" data-qa="[^"]+"><button class="qa-tg" type="button" data-act="qa-tg" aria-expanded="false"/.test(v) && /data-act="qa-w" data-t="item"[^>]*>Item<\/button><button type="button" data-act="qa-w" data-t="sub"[^>]*>Sub-item<\/button><button type="button" data-act="qa-w" data-t="note"[^>]*>Note<\/button>/.test(v), "add row: closed it shows \"+ Add\"; its words are Item, Sub-item, Note");
  ok(/<form class="custom-add qa-f" data-custom="[^"]+" data-qt="item"/.test(v) && !/placeholder="\+ Add item"/.test(v), "add row: its field is the category's add form (the old \"+ Add item\" field is gone)");
  ok(/data-t="sub" tabindex="-1" aria-disabled="true">Sub-item/.test(v), "add row: an empty category offers Item only");
  const src = require("fs").readdirSync(require("path").join(__dirname, "js")).map(f => require("fs").readFileSync(require("path").join(__dirname, "js", f), "utf8")).join("\n");
  ok(/t\.closest\("\.qa-w, \.qa-tg, \.qt"\)/.test(src) && /qw\.closest\("\.qa"\) === el\.closest\("\.qa"\)/.test(src), "add row: a tap on Item, Sub-item or Note (or its chip) is a tap on its field, so the keyboard may open");
  ok(/f\.dataset\.qt === "sub"[\s\S]{0,400}children = l\.children \|\| \[\]\)\.push\(\{ id: uid\("k"\), name: v\.slice\(0, 120\), qty: 1 \}\)/.test(src) && /l\.note = v\.slice\(0, 200\)/.test(src), "add row: Sub-item adds under its item, Note sets its note");
  ok(/typeof qa !== "undefined" && qa && !document\.getElementById\("modal"\)\) \{ qaClose\(\); return; \}/.test(src), "add row: Back closes an open row first");
  const css = builtHtml;
  ok(/#listSecs \.sec-body > \.qa \{ position: relative; height: 44px;/.test(css) && /\.qa \.qa-w \{[^}]*clip-path: inset\(0 100% 0 0\)/.test(css) && /prefers-reduced-motion: reduce\) \{ \.qa, \.qa \* \{ transition: none !important; \} \}/.test(css), "add row: one 44px row; the words open by clip only; no motion when he asks for less");
  A.app.productions.pop();
}
// The line editor's ⋯ (Ofir 28.12, approved from its preview; ACC Boss's five answers): Replace keeps the line's own quantity, note,
// sub-items and exact place, takes the new item's name, swaps the packages; an item of another category goes to its own unless the
// line was dragged there; already on the list, the two become one; typed in, a line as typed. Move to: a category, or the other unit
{
  const E = new Function(js + ";return { app, ITEM, newProduction, setQty, lineSec, linesBySection, lineHtml, repApply, movTo, setRep: v => { rep = v; }, moveLine, otherUnit, findProd };")();
  const fd = re => { for (const [id, e] of E.ITEM) if (e.h.id === "utopia" && re.test(e.it.name)) return id; throw new Error("not found " + re); };
  const mk = () => { const q = E.newProduction({ name: "R", houseId: "utopia" }); q.byCat = true; E.app.productions.push(q); E.app.pid = q.id; return q; };
  const fx6 = fd(/^Sony PXW-FX6$/), mini = fd(/^ARRI Alexa Mini$/), venice = fd(/^Sony Venice$/), lens = [...E.ITEM.keys()].find(k => k.startsWith("utopia:") && E.ITEM.get(k).it.lens && !E.ITEM.get(k).it.camera);
  const order = (q, sec) => (E.linesBySection(q)[sec] || []).map(([i]) => i);
  let q = mk(); E.setQty(q, venice, 1); E.setQty(q, fx6, 2); E.setQty(q, mini, 1);
  const sec = E.lineSec(q, fx6, q.items[fx6]), at = order(q, sec).indexOf(fx6), batt = Object.keys(q.items).filter(k => q.items[k].auto > 0);
  q.items[fx6].note = "B cam"; q.items[fx6].children = [{ id: "k1", name: "Top handle", qty: 1 }]; q.items[fx6].name = "My FX6";
  E.setRep({ id: fx6, q: "" }); E.repApply(fd(/^ARRI Alexa 35$/));
  const a35 = fd(/^ARRI Alexa 35$/), nl = q.items[a35];
  ok(!q.items[fx6] && nl && nl.qty === 2 && nl.note === "B cam" && nl.children.length === 1 && nl.children[0].name === "Top handle" && nl.children[0].id !== "k1", "replace: the line's own quantity, note and sub-items go to the new item");
  ok(nl.name === E.ITEM.get(a35).it.name, "replace: the name follows the new item (the old rename goes)");
  ok(order(q, sec).indexOf(a35) === at, `replace: the new line takes the old one's exact place (${order(q, sec).indexOf(a35)} for ${at})`);
  ok(batt.some(k => !q.items[k] || q.items[k].qty !== undefined), "replace: the old item's package lines are recomputed");
  // already on the list: the two become one
  E.setRep({ id: venice, q: "" }); E.repApply(mini);
  ok(!q.items[venice] && q.items[mini] && q.items[mini].qty === 2, `replace: onto an item already on the list, the quantities add up (${q.items[mini] && q.items[mini].qty})`);
  // typed in: a line as typed, in the same place
  const s2 = E.lineSec(q, a35, q.items[a35]), at2 = order(q, s2).indexOf(a35);
  E.setRep({ id: a35, q: "" }); E.repApply("Old Bolex", true);
  const ty = Object.keys(q.items).find(k => q.items[k].name === "Old Bolex");
  ok(ty && q.items[ty].custom && q.items[ty].qty === 2 && E.lineSec(q, ty, q.items[ty]) === s2 && order(q, s2).indexOf(ty) === at2 && !q.items[a35], "replace: typed in, a line as typed in the same place");
  // another category: its own, unless the line was dragged there by hand
  q = mk(); E.setQty(q, fx6, 1); const camSec = E.lineSec(q, fx6, q.items[fx6]);
  E.setRep({ id: fx6, q: "" }); E.repApply(lens);
  ok(E.lineSec(q, lens, q.items[lens]) !== camSec && E.lineSec(q, lens, q.items[lens]) === "c:" + E.ITEM.get(lens).c.id, "replace: an item of another category goes to its own");
  q = mk(); E.setQty(q, lens, 1); E.moveLine(q, lens, camSec); ok(q.items[lens].secSet, "(a line dragged to another category)");
  E.setRep({ id: lens, q: "" }); E.repApply(fd(/^ARRI Alexa 35$/)); const lens2 = [...E.ITEM.keys()].find(k => k !== lens && k.startsWith("utopia:") && E.ITEM.get(k).it.lens && !E.ITEM.get(k).it.camera && E.ITEM.get(k).c.id === E.ITEM.get(lens).c.id);
  E.setQty(q, lens2, 1); E.moveLine(q, lens2, camSec); E.setRep({ id: lens2, q: "" }); const lens3 = [...E.ITEM.keys()].find(k => ![lens, lens2].includes(k) && k.startsWith("utopia:") && E.ITEM.get(k).it.lens && !E.ITEM.get(k).it.camera && E.ITEM.get(k).c.id === E.ITEM.get(lens).c.id);
  E.repApply(lens3); ok(E.lineSec(q, lens3, q.items[lens3]) === camSec, "replace: a line dragged there by hand keeps its place");
  // Move to: a category of this list; the other unit's
  q = mk(); E.setQty(q, lens, 1); const ls = E.lineSec(q, lens, q.items[lens]);
  E.movTo(lens, camSec); ok(E.lineSec(q, lens, q.items[lens]) === camSec && q.items[lens].secSet, "move to: another category of the list");
  const u2 = E.newProduction({ name: "R2", houseId: "utopia", mainOf: q.id }); u2.byCat = true; q.unit2 = u2.id; E.app.productions.push(u2);
  E.movTo(lens, ls, true); ok(!q.items[lens] && u2.items[lens] && E.lineSec(u2, lens, u2.items[lens]) === ls, "move to: the other unit's category");
  // the editor: the ⋯ menu and Done, no row of buttons
  q = mk(); E.setQty(q, fx6, 1); E.app.editList = true; E.app.editing = fx6; const h = E.lineHtml(q, fx6, q.items[fx6]); E.app.editList = false; E.app.editing = null;
  ok(/class="btn icon-btn lt-ico ed-more" type="button" data-act="add-menu" aria-haspopup="menu"/.test(h) && /data-act="ln-rep"[^>]*><span>Replace…/.test(h) && /data-act="ln-mov"[^>]*><span>Move to…/.test(h) && /data-act="dup-line"/.test(h) && /<hr aria-hidden="true"><button class="danger" type="button" role="menuitem" data-act="remove"/.test(h) && /class="btn primary ed-done"[^>]*data-act="edit-done">Done/.test(h) && !/editor-actions/.test(h), "line editor: Replace…, Move to…, Duplicate, then Remove apart in its ⋯; Done the one button");
}
// Writing fields, look A (Ofir 28.12, "A in the whole app"): no frame, no fill, a line under the text, the accent and 2px on focus, the
// danger colour for "Fill this in first."; the tool rows' small icons bare
{
  const css = builtHtml;
  ok(/--fl-line: color-mix\(in srgb, var\(--field-line\) \d+%, var\(--fg\)\)/.test(css) && /border-color: transparent; border-radius: 0; background-color: transparent; background-image: none; box-shadow: inset 0 -1px 0 var\(--fl-line\);/.test(css), "fields: no frame, no fill, one line under the text");
  ok(/:focus,\s*:root :is\(#fl-a#fl-z, \.search, \.mc-search, \.pk-search\):focus-within[^{]*\{ border-color: transparent; box-shadow: inset 0 -2px 0 var\(--accent\); \}/.test(css), "fields: focused, the line the accent and 2px (nothing moves)");
  ok(/\.kb-on \{ border-color: transparent; box-shadow: inset 0 -2px 0 var\(--danger\); \}/.test(css), "fields: \"Fill this in first.\" the line in the danger colour");
  ok(/:root :is\(\.lt-ico, \.search-row > \.btn\.icon-btn\):not\(\.primary\):not\(\[aria-pressed="true"\]\) \{ border-color: transparent; background: none; box-shadow: none; color: var\(--ico-ink, var\(--accent\)\); \}/.test(css), "tool icons: bare, the pressed ones stay the filled primary");
}

// The top bar's icons and edit mode's pencil, bare (Ofir 29.12, "תוריד מסגרות"; ACC Boss): no border, fill or shadow, in the accent,
// the pencil of the line being edited with the open ⋯'s faint fill
{
  const css = builtHtml;
  ok(/:root :is\(\.topbar \.iconbtn\.theme-btn, \.cap > \.btn\.icon-btn\.ed-pen\) \{ border-color: transparent; background: none; box-shadow: none; color: var\(--accent\); \}/.test(css), "top bar icons and the edit pencil: bare, in the accent");
  ok(/:root \.cap > \.btn\.icon-btn\.ed-pen\[aria-expanded="true"\] \{ background: color-mix\(in srgb, var\(--accent\) 13%, transparent\); \}/.test(css), "the pencil of the line being edited: the faint fill, as an open ⋯");
  ok(["themeBtn", "shareBtn", "helpBtn", "setBtn"].every(id => new RegExp(`<button class="iconbtn theme-btn" id="${id}"`).test(css)), "the top bar's four icons keep their class and place");
}
// The last framed icons bare, one pencil, one Done (ACC Boss 29.12): Add Gear's "+" in edit mode, Multicam's Compare, the review's
// Split and Note, the import's mic bare (Compare and the mic filled while on); every rename pencil the item rows' outlined icon; Add Gear's
// Done the Camera List's ✓
{
  const css = builtHtml, ag = fs.readFileSync(require("path").join(__dirname, "js/05-add-gear.js"), "utf8"), core = fs.readFileSync(require("path").join(__dirname, "js/01-core.js"), "utf8"), cams = fs.readFileSync(require("path").join(__dirname, "js/08-cameras.js"), "utf8");
  ok(/:root :is\(#tree \.add-pl, \.cam-bar \.iconbtn\.cb-cmp:not\(\[aria-pressed="true"\]\), \.imp-review \.imp-ctl > \.icon-btn, \.imp-mic:not\(\[aria-pressed="true"\]\)\) \{ border-color: transparent; background: none; box-shadow: none; color: var\(--accent\); \}/.test(css), "the last four icons bare; Compare and the mic not while on");
  ok(![core, ag, cams].some(t => /class="iconbtn pen"[^>]*>✎</.test(t)) && /data-act="rename-mfr"[^`]*>\$\{PEN_ICON\}<\/button>/.test(core) && /data-act="rename-head"[^`]*>\$\{PEN_ICON\}<\/button>/.test(ag) && /data-act="rename-sec"[^`]*>\$\{PEN_ICON\}<\/button>/.test(cams), "one pencil: every heading's rename the outlined icon, no ✎");
  ok(/data-act="cat-editmode"[^`]*>\$\{app\.editCat \? DONE_ICON : PEN_ICON\}<\/button>/.test(ag), "one Done: Add Gear's edit button shows ✓ while editing, as the Camera List's");
}
// + a camera (Ofir 29.12, "no way back from the add-a-camera page"; ACC Boss): the sheet has the ×; the ×, the phone's Back and every other
// close leave the production exactly as it was (from 1 camera and from 2); Start empty and Add to camera B still make the camera
{
  const C = new Function(js + ";return { app, ITEM, newProduction, setQty, camAddStart, camAddKeep, camAddGo, camKeys, camActive, camItems, camSwitch, stepBack, closeModal };")();
  const f = re => [...C.ITEM.keys()].find(id => C.ITEM.get(id).h.id === "utopia" && re.test(C.ITEM.get(id).it.name));
  const cam = f(/^ARRI Alexa Mini$/), bat = f(/BM-HV300 B-Mount/i);
  for (const n of [1, 2]) {
    const L = n === 1 ? "B" : "C", p = C.newProduction({ name: "Camera sheet " + n, houseId: "utopia" }); C.app.productions.push(p); C.app.pid = p.id;
    C.setQty(p, cam, 1); C.setQty(p, bat, 4);
    if (n === 2) { C.camAddGo(p); C.setQty(p, cam, 1); C.camSwitch(p, "A"); }
    const snap = JSON.stringify(p), same = () => JSON.stringify(p) === snap && C.camActive(p) === "A" && C.camKeys(p).length === n;
    modals.length = 0;
    ok(C.camAddStart(p) === "sheet" && modals.length === 1 && same(), `+ a camera (${n} before): the sheet opens, nothing added yet`);
    ok(new RegExp(`<div class="sheet ck-sheet" data-from="A"><div class="cs-head"><h3 class="plain">Camera ${L}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>`).test(modals[0]) && new RegExp(`data-act="ck-skip">Start empty<[^]*data-act="ck-ok">Add to camera ${L}<`).test(modals[0]), `+ a camera (${n} before): the standard head with its ×, the camera's letter to come, both buttons`);
    C.closeModal(); ok(same(), `+ a camera (${n} before): the × leaves the production as it was`);
    C.camAddStart(p); const gid = document.getElementById; document.getElementById = id => id === "modal" ? { remove() {}, querySelector: () => null } : gid(id);
    try { C.stepBack(); } finally { document.getElementById = gid; }
    ok(same(), `+ a camera (${n} before): the phone's Back leaves it as it was`);
    ok(C.camAddGo(p) === L && C.camActive(p) === L && C.camKeys(p).length === n + 1 && !Object.keys(p.items).length, `+ a camera (${n} before): Start empty makes camera ${L}, empty`);
    Object.keys(p).forEach(x => delete p[x]); Object.assign(p, JSON.parse(snap));
    ok(C.camAddKeep(p, "A", [{ id: cam, qty: 2 }]) === L && C.camActive(p) === L && p.items[cam] && p.items[cam].qty === 2 && C.camItems(p, "A")[cam] && C.camKeys(p).length === n + 1, `+ a camera (${n} before): Add to camera ${L} makes it with the ticked lines and counts, A keeps its list`);
  }
  { const p = C.newProduction({ name: "Empty A", houseId: "utopia" }); C.app.productions.push(p); C.app.pid = p.id; modals.length = 0;
    ok(C.camAddStart(p) === "empty" && !modals.length && C.camKeys(p).join() === "A,B" && C.camActive(p) === "B", "+ a camera with nothing to suggest: added at once, as before"); }
  const ev = fs.readFileSync(require("path").join(__dirname, "js/10-events.js"), "utf8");
  ok(/case "cam-add": \{[^]{0,400}?const r = camAddStart\(p\);/.test(ev) && !/case "cam-add": \{ const k = camAdd\(p\)/.test(ev), "+ a camera: the tap opens the sheet before any camera is made");
  ok(/^\.ck-list \{ display: flex; flex-direction: column; gap: 6px; max-height: 52vh;/m.test(builtHtml) && /^\.ck-list > \* \{ flex: none; \}/m.test(builtHtml), "the sheet's rows: a column, each row as tall as its name (a capped grid kept them 54px)");
}
// sheets with no way back get the × (ACC Boss 29.12): a set's densities, the 2nd Unit's start, where a note or sub-item goes, Move to
{
  const X = '<button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>';
  const rd = n => fs.readFileSync(require("path").join(__dirname, "js/" + n), "utf8"), ag = rd("05-add-gear.js"), vw = rd("04-views.js"), cm = rd("08-cameras.js");
  ok(ag.includes('<div class="sheet nd-sheet" data-id="${esc(id)}"><div class="cs-head"><h3 class="plain">${esc(e.it.name)}</h3>' + X), "a set's densities: the ×");
  ok(vw.includes('<div class="sheet"><div class="cs-head"><h3 class="plain">Start the 2nd Unit list</h3>' + X), "the 2nd Unit's start: the ×");
  ok(cm.includes('"The sub-item goes under"}</h3>' + X) && cm.includes('<div class="cs-head"><h3 class="plain">Move to</h3>' + X), "where a note or sub-item goes, and Move to: the ×");
}

// --- a new version of the site (ACC Boss 29.12): a page kept open or resumed loads it at a safe moment, on the same screen.
// Run after the update check's test (it swaps fetch too), from the invite's chain
global.verTest = async () => {
  const f0 = global.fetch, nav = Object.getOwnPropertyDescriptor(globalThis, "navigator"), w = global.window, b0 = w.AC_BUILD, ss = {}, gone = [];
  const app = A.app, v0 = { view: app.view, pid: app.pid, tab: app.tab, cat: app.cat, open: app.open }, LS = global.localStorage;
  const rm0 = LS.removeItem; if (!rm0) LS.removeItem = k => LS.setItem(k, undefined);   // the stub storage has no removeItem
  global.sessionStorage = { getItem: k => ss[k] ?? null, setItem: (k, v) => { ss[k] = v; }, removeItem: k => { delete ss[k]; } };
  global.location = { pathname: "/", search: "?apk=22&shared=1", replace: u => gone.push(u) };
  const SW = v => `/* AC CamList service worker */\nconst CACHE = 'accam-${v}';\n`;
  ok(A.verOf(SW("202612291200")) === 202612291200 && A.verOf(SW("check")) === 0 && A.verOf("") === 0 && A.verNum("test") === 0 && A.verNum("202612291200") === 202612291200,
    "new version: read from sw.js; a local or test build has no version, so it never checks");
  // safe moments (synchronous: the sync state other tests use is put back before any await)
  const P = A.newProduction({ name: "Ver", houseId: "utopia" }); app.productions.push(P); Object.assign(app, { view: "production", pid: P.id, tab: "list" });
  const col0 = A.getCOL(), dirty0 = [...A.dirtySet], timers0 = [...A.timersMap], gm0 = global.document.getElementById;
  const quiet = () => { global.document.getElementById = id => id === "modal" || id === "preview" ? null : gm0(id); A.setCOL(null); A.dirtySet.clear(); A.timersMap.clear(); };   // the stub page has every other element
  const loud = () => { global.document.getElementById = gm0; A.setCOL(col0); A.dirtySet.clear(); dirty0.forEach(x => A.dirtySet.add(x)); A.timersMap.clear(); timers0.forEach(([k, v]) => A.timersMap.set(k, v)); };
  quiet();
  const safe0 = A.verSafe(); app.view = "form"; const form = A.verSafe(); app.view = "production";
  app.editList = true; const ed = A.verSafe(); app.editList = false;
  A.drag.on = true; const dr = A.verSafe(); A.drag.on = false;
  A.timersMap.set("x", 0); const tm = A.verSafe(); A.timersMap.clear();
  A.dirtySet.add(P.id); A.setCOL({ doc() {} }); const dc = A.verSafe(); A.setCOL(null); const dead = A.verSafe(); A.dirtySet.clear();
  A.setLsFailed(true); const full = A.verSafe(); A.setLsFailed(false);
  A.setUndo(() => {}); const un = A.verSafe(); A.setUndo(null);
  const endOut = A.outStart(); const out = A.verSafe(); endOut(); const outEnded = A.verSafe(); const stale = A.outStart(); const outOld = A.verSafe(Date.now() + 7e5); stale();
  const ae = global.document.activeElement; global.document.activeElement = { tagName: "INPUT" }; const ty = A.verSafe(); global.document.activeElement = ae;
  global.document.getElementById = id => id === "modal" ? {} : null; const md = A.verSafe();
  loud();
  ok(safe0 && !form && !ed && !dr && !tm && !dc && dead && !full && !un && !out && outEnded && outOld && !ty && !md,
    "new version: loaded only when safe: not on a form, in edit mode, mid-drag, with Undo waiting, a field focused or a sheet open, while a sign-in, share or file picker is under way (10 minutes at most), with a change on its way to the account or the phone's storage full; a change kept on the phone with no account to reach (Firestore dead) doesn't hold it");
  const wrapped = A.outWrap(Promise.resolve(1)); quiet(); const during = A.verSafe(); loud(); await wrapped; quiet(); const afterW = A.verSafe(); loud();
  ok(!during && afterW, "new version: work that leaves the page (outWrap) holds the reload until it ends");
  // the check: found → made ready, never loaded at once; once an hour; never a version a reload didn't bring, for an hour
  w.AC_BUILD = "202612281000"; global.fetch = async () => ({ ok: true, text: async () => SW("202612291200") });
  const r1 = await A.verCheck(5e12, false), n1 = A.verGet().verNew;
  A.setVer(0); const r2 = await A.verCheck(5e12 + 6e5, false);
  A.setVer(0); LS.setItem("accam-ver-try", JSON.stringify({ v: 202612291200, at: 5e12 + 36e5 })); const r3 = await A.verCheck(5e12 + 36e5 + 1, true); LS.setItem("accam-ver-try", "null");
  global.fetch = async () => { throw new Error("offline"); }; A.setVer(0); const r4 = await A.verCheck(5e12 + 72e5 + 2, false);
  global.fetch = async () => ({ ok: true, text: async () => SW("202612281000") }); const r5 = await A.verCheck(5e12 + 72e5 + 3, false);
  await new Promise(r => setImmediate(r));
  ok(r1 === "new" && n1 === 202612291200 && gone.length === 0 && r2 === "recent" && r3 === "failed" && r4 === "no answer" && r5 === "up to date",
    "new version: found, it is made ready and nothing reloads then; not asked again within the hour; a version tried that didn't come isn't tried again that hour; no answer or the same version loads nothing");
  // the return: only with the new version ready, away 30 s or more, and safe; at once
  const T = 5e12 + 9e6; let r;
  quiet(); A.setVer(202612291200, false); A.setHidAt(T - 6e4); r = A.verReturn(T); const notReady = r === "later" && !gone.length;
  A.setVer(202612291200, true); A.setHidAt(T - 1e4); r = A.verReturn(T); const short = r === "later" && !gone.length;
  app.view = "form"; A.setHidAt(T - 6e4); r = A.verReturn(T); const unsafe = r === "later" && !gone.length; app.view = "production";
  loud();
  ok(notReady && short && unsafe, "new version: at a return, not loaded before it is ready (its service worker in charge), after less than 30 s away, or when not safe: the next return");
  // going: everything kept, the version tried noted on the phone, the state saved for the reload, the share left out of the address
  app.view = "production"; app.tab = "list"; app.cat = "lenses"; app.open = new Set(["lenses/primes"]); w.scrollY = 640; A.hist.stack = [{ key: "home", view: "home", pid: null, tab: "add", scroll: 120 }, { key: "x", view: "browse", browseP: {}, scroll: 0 }];
  P.name = "Ver, changed on this phone";
  quiet(); A.setVer(202612291200, true); A.setHidAt(T - 6e4); const rg = A.verReturn(T); A.setHidAt(T - 6e4); const twice = A.verGo(T); loud();
  const saved = JSON.parse(ss["accam-ver-go"] || "{}"), keptL = JSON.parse(LS.getItem(A.LS_KEY)).find(x => x.id === P.id), tried = JSON.parse(LS.getItem("accam-ver-try") || "null");
  ok(rg === "go" && twice === "going" && gone.length === 1 && gone[0] === "/?apk=22" && tried && tried.v === 202612291200 && saved.v === 202612291200 && saved.view === "production" && saved.pid === P.id && saved.tab === "list" && saved.cat === "lenses" && saved.scroll === 640 && saved.open[0] === "lenses/primes" && saved.stack.length === 1 && keptL && keptL.name === "Ver, changed on this phone",
    "new version: at a return, ready and safe, it reloads at once (once, even when the page says it twice); the lists are on the phone, the version tried is noted there, and the screen, tab, folders, scroll and back steps are kept; the share is left out of the address");
  // after the reload: the same place; the note cleared once the version came
  Object.assign(app, { view: "home", pid: null, tab: "add", cat: "all", open: new Set() }); A.hist.stack = []; w.AC_BUILD = "202612291200";
  const back = A.verRestore();
  ok(back && app.view === "production" && app.pid === P.id && app.tab === "list" && app.cat === "lenses" && app.open.has("lenses/primes") && A.hist.stack.length === 1 && !ss["accam-ver-go"] && !LS.getItem("accam-ver-try"),
    "new version: after the reload the same list, tab, folders and back steps (once only), and the version tried is cleared");
  // it didn't come, and this tab's memory was lost on the way: the note on the phone still stops a loop
  LS.setItem("accam-ver-try", JSON.stringify({ v: 202612291200, at: 5e12 + 1e7 })); w.AC_BUILD = "202612281000"; app.view = "home"; A.verRestore();
  global.fetch = async () => ({ ok: true, text: async () => SW("202612291200") }); A.setVer(0); const r6 = await A.verCheck(5e12 + 1e7 + 6e5, true);
  ss["accam-ver-go"] = JSON.stringify({ ...saved, tab: "<x>", at: Date.now() }); w.AC_BUILD = "202612291200"; A.verRestore(); const tabOk = app.tab === "add";
  ss["accam-ver-go"] = JSON.stringify({ ...saved, at: Date.now() - 7e4 }); app.view = "home"; A.verRestore();
  ok(r6 === "failed" && tabOk && app.view === "home", "new version: a reload that still got the old copy isn't tried again for an hour, even with the tab's memory lost; a strange tab isn't taken; a state over a minute old is not used");
  // a change still unsynced survives: kept on the phone, and on the next open it wins over the account's older copy and goes up
  const L = JSON.parse(JSON.stringify(keptL)), R = JSON.parse(JSON.stringify(keptL)); R.name = "Ver"; R._t = { ...(R._t || {}), name: 1 };
  A.upData(L, "production"); const m = A.prodMerge(L, R);
  ok(m.fromL && m.p.name === "Ver, changed on this phone", "new version: a change not yet sent (Firestore dead, or offline) is on the phone after the reload, and is sent up over the account's older copy");
  app.productions.splice(app.productions.indexOf(P), 1); Object.assign(app, v0); A.hist.stack = []; A.setVer(0, false); LS.setItem("accam-ver-try", "null");
  if (!rm0) delete LS.removeItem;
  global.fetch = f0; w.AC_BUILD = b0; w.scrollY = 0; delete global.sessionStorage; delete global.location; if (nav) Object.defineProperty(globalThis, "navigator", nav);
};
// + a camera on the Cameras page (ACC Boss 29.12, as Camera B): the new card waits until a camera is picked or typed; closing the
// picker (×, Back) leaves the cards as they were, from no cameras and from one; the two "cam-add" buttons share one case, by page
{
  const C = new Function(js + ";return { app, ITEM, newProduction, setQty, camsOf, camNewStart, camNewKeep, camSetVal, camPicker, closeModal, stepBack, cur };")();
  const cam = [...C.ITEM.keys()].find(id => C.ITEM.get(id).h.id === "utopia" && /^ARRI Alexa 35$/.test(C.ITEM.get(id).it.name));
  for (const n of [0, 1]) {
    const P = C.newProduction({ name: "Cards " + n, houseId: "utopia" }); C.app.productions.push(P); C.app.pid = P.id; C.setQty(P, cam, 1);
    C.app.settings.camList = P.id; C.app.view = "cams"; const l = C.camsOf(P); if (n === 0) l.length = 0;
    const snap = JSON.stringify(C.camsOf(P)), k0 = C.app.camK, same = () => JSON.stringify(C.camsOf(P)) === snap && C.app.camK === k0 && !C.app.camPend;
    modals.length = 0;
    ok(C.cur() === P && C.camsOf(P).length === n && C.camNewStart(P) && (C.camPicker("cam"), modals.length === 1) && /<h3 class="plain">Camera<\/h3><button class="iconbtn cs-x"/.test(modals[0]) && JSON.stringify(C.camsOf(P)) === snap, `Cameras page + (${n} before): the picker opens, no card added yet`);
    C.closeModal(); ok(same(), `Cameras page + (${n} before): the × leaves the cards as they were`);
    C.camNewStart(P); C.camPicker("cam"); const gid = document.getElementById; document.getElementById = id => id === "modal" ? { remove() {}, querySelector: () => null } : gid(id);
    try { C.stepBack(); } finally { document.getElementById = gid; }
    ok(same(), `Cameras page + (${n} before): the phone's Back leaves them as they were`);
    C.camNewStart(P); const c = C.camNewKeep(P); C.camSetVal(P, c, "cam", cam); const L2 = C.camsOf(P);
    ok(L2.length === n + 1 && L2[n] === c && c.id === cam && C.app.camK === c.k && !C.app.camPend, `Cameras page + (${n} before): picking a camera makes the card, shown`);
  }
  const ev = fs.readFileSync(require("path").join(__dirname, "js/10-events.js"), "utf8");
  ok((ev.match(/case "cam-add":/g) || []).length === 1 && /if \(app\.view === "cams"\) \{ if \(camNewStart\(p, !!b\.dataset\.u\)\) camPicker\("cam"\); break; \}/.test(ev), "one cam-add case: the Cameras page's + no longer runs a production's camera B");
}
// option 3, "thin outline" (Ofir 29.12, via ACC Boss): a secondary button is a thin line in the action colour, no fill, no shadow; a
// choice is one joined outline, the chosen one filled in ink; disabled goes quiet without fading; Catalog for everyone's Undo is a row
// like Publish's, its button one word in the same column
{
  const T = fs.readFileSync(require("path").join(__dirname, "app_template.html"), "utf8");
  const sec = T.match(/:is\(\.btn:not\(\.primary\)[^{]*\.pdates1, \.ac-head, label\.btn\):not\(\[aria-pressed="true"\]\):not\(\[aria-selected="true"\]\):not\(\.on\) \{([^}]*)\}/);
  ok(sec && /background: var\(--sec-bg, transparent\)/.test(sec[1]) && /box-shadow: none/.test(sec[1]) && /border: 1px solid var\(--sec-line\)/.test(sec[1]) && /color: var\(--sec-ink\)/.test(sec[1]) && /--sec-line: color-mix\(in srgb, var\(--accent\) \d+%/.test(T), "option 3: a secondary button is a thin outline in the action colour, no fill, no shadow");
  ok(/:not\(\.on\):is\(\[disabled\], \[aria-disabled="true"\]\) \{ border-color: var\(--line\); background: transparent; color: var\(--muted\); opacity: 1; \}/.test(T), "option 3: a disabled secondary button goes quiet (line and muted words), not faded");
  ok(/:is\(\.seg > button, \.pc-tabs > button\):is\(\[aria-pressed="true"\], \[aria-selected="true"\], \.on\) \{ border: 1px solid var\(--accent\); background: var\(--accent\); box-shadow: none; color: var\(--accent-fg\); font-weight: 600;/.test(T)
    && /:is\(\.seg:not\(\.house-seg\), \.pc-tabs\) \{ gap: 0; \}/.test(T) && /\.tx-pill:not\(:hover\) \{ border: 1px solid var\(--line\); background: var\(--surface\)/.test(T), "option 3: choices joined, the chosen one filled in the accent (2B); the TX/RX count in an item row keeps its look");
  const S = new Function(js + ";return { app, SHARED, sharedHtml };")();
  const w0 = global.window.AC_SHARED; global.window.AC_SHARED = {}; S.app.isAdmin = true; S.SHARED.fitussi = { at: "2026-12-26T10:40:00Z", data: {} };
  try {
    const h = S.sharedHtml(), u = (h.match(/<div class="sh-row sh-undo">[^]*?<\/button><\/div>/) || [""])[0];
    ok(u && /<b>Last publish<\/b><div class="hint">Fitussi[^<]* · 26\.12 \d\d:40<\/div>/.test(u) && /<button class="btn sm" type="button" data-act="sh-undo" data-house="fitussi" aria-label="Undo last publish \(Fitussi[^)]*\)">Undo<\/button>/.test(u) && !/ghost/.test(u),
      "Catalog for everyone: Undo is a row like Publish's (what, when), its button one word in the same column, a secondary button");
  } finally { global.window.AC_SHARED = w0; }
}
// words off the edge (Ofir 29.12, via ACC Boss, "Save as a list" edge to edge): 8px each side in the selection's, Home's and Preview's
// tiles; the selection five a row or three over two (never four and one); a range whole in Find a lens; a joined short last word let go
// where the pair would break inside a word (nmFit), item names and the Media tiles breaking only where a word can't fit
{
  const T = fs.readFileSync(require("path").join(__dirname, "app_template.html"), "utf8"), J = n => fs.readFileSync(require("path").join(__dirname, "js", n), "utf8");
  ok(/\.hs-btn \{ display: grid; justify-items: center; gap: 6px; padding: 10px 8px 9px;/.test(T) && /min-height: calc\(20px \+ 3px \+ 2\.4em \+ 14px\); padding: 7px 8px;/.test(T) && /\.pv-go \.btn \{[^}]*padding: 7px 8px 6px;/.test(T)
    && /\.house-seg \.hz-nm \{ font-size: min\(1em, calc\(\(100cqi - 6px\) \/ 5\.5\)\); \}/.test(T), "edge: Home's, the selection's and Preview's tiles 8px each side; the house picker's names sized 8px clear");
  ok(/\.sel-acts \{ display: grid; grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);/.test(T) && /\.sel-acts\.c3 > :nth-child\(4\) \{ grid-column: 2 \/ span 2; \}/.test(T)
    && /document\.querySelectorAll\("\.sel-acts"\)\.forEach\(g => \{ g\.classList\.remove\("c3"\); if \(\[\.\.\.g\.querySelectorAll\("\.sel-b"\)\]\.some\(spills\)\) g\.classList\.add\("c3"\); \}\);/.test(J("04-views.js")), "edge: the selection's five tiles one row, or three over two with the two in the middle");
  const L = new Function(js + ";return { lfKeep, nmFit };")();
  ok(L.lfKeep("Sony FE 50-150mm GM") === 'Sony FE <span class="nw">50-150mm</span> GM' && L.lfKeep(`CF 1'4"–2'5"`) === `CF <span class="nw">1&#39;4&quot;–2&#39;5&quot;</span>` && L.lfKeep("Zeiss <b>") === "Zeiss &lt;b&gt;", "edge: a range is one piece in Find a lens (focal, close focus), the rest escaped");
  ok(typeof L.nmFit === "function" && /ltFit\(\); ltWatch\(\); nmFit\(\);/.test(J("04-views.js")) && /row\.replaceWith\(nr\); nmFit\(\[nr\]\);/.test(J("05-add-gear.js")) && /if \(ds\.length\) ltFit\(ds\); nmFit\(ms\.map\(m => m\.target\)\.filter\(d => d\.open\)\);/.test(J("01-core.js"))
    && /\.item \.nm \{ min-width: 0; overflow-wrap: break-word; \}/.test(T) && /\.mc-tile \.t-v \{[^}]*overflow-wrap: break-word;/.test(T), "edge: names break only where a word can't fit; a joined pair that would break inside a word is let go (drawn, redrawn, a folder opened)");
}
// the house picker in Catalogs and Favorites, one look with New production's (ACC Boss 29.12): unchosen quiet in its own colour, the chosen one ringed
{ const T = require("fs").readFileSync(require("path").join(__dirname, "app_template.html"), "utf8");
  ok(/:root \.house-seg > button\[data-house\]:not\(\[aria-pressed="true"\]\) \{ border-color: color-mix\(in srgb, var\(--hc\) 35%, var\(--line\)\); background: var\(--surface\); color: var\(--hci, var\(--hc\)\); \}/.test(T)
    && /\.house-opt \{ border-color: color-mix\(in srgb, var\(--hc\) 35%, var\(--line\)\); \}/.test(T), "the house picker: an unchosen house a soft line in its own colour, as on New production"); }
// Add Gear's tool row as the Camera List's (ACC Boss 29.12): no panel over the stripes until it sticks; a browser that can't tell keeps it
{ const T = require("fs").readFileSync(require("path").join(__dirname, "app_template.html"), "utf8");
  ok(/:root \.tabpane > \.bar \{ background: transparent; box-shadow: none; container-type: scroll-state; \}/.test(T) && /@container scroll-state\(stuck: top\) \{ :root \.tabpane > \.bar::before \{ background: var\(--bg\);/.test(T)
    && /@supports not \(container-type: scroll-state\) \{ :root \.tabpane > \.bar::before, :root \.tabpane \.list-tools\.lt-one::before \{ background: var\(--bg\);/.test(T), "Add Gear's tool row: its panel only while stuck, as the Camera List's"); }
// Favorites > Lists (Ofir 29.12, via ACC Boss): each saved list names its rental house under its name, as Home's production cards do
{ const fp = A.newProduction({ name: "T", houseId: "utopia" }), L = { id: "sl-h", name: "Ronin 4D", houseId: "utopia", items: [] }; A.savedLists().push(L);
  const sl = A.savedListsHtml(fp, A.houseById("utopia"));
  ok(/<b dir="auto">Ronin 4D<\/b><span class="sl-sub"><span class="pc-house" data-house="utopia">Utopia<\/span><span class="sl-dot" aria-hidden="true">·<\/span>/.test(sl), "a saved list names its rental house under its name, its dot and name in the house's ink");
  A.savedLists().splice(A.savedLists().indexOf(L), 1);
  const T = require("fs").readFileSync(require("path").join(__dirname, "app_template.html"), "utf8");
  ok(/\.fav-pad > \.fav-tabs \+ :is\(\.sl-list, \.sl-open, \.hint\) \{ margin-top: 10px; \}/.test(T), "the lists 10px under the tabs, as the Items side's search"); }
// --- launch readiness (ACC Boss 29.12): the account's first answer before any write, a failed read said on Home, sign-out waits
// for unsent changes, stats only in sight, the shared catalog once an hour. Its own copy of the app, with its own storage, window
// and document, so the tests running meanwhile are untouched
(async () => {
  const lsStore = {}, ls = { getItem: k => lsStore[k] ?? null, setItem: (k, v) => { lsStore[k] = String(v); }, removeItem: k => { delete lsStore[k]; } };
  const win = Object.assign(Object.create(global.window), { AC_CONFIG: { firebase: { apiKey: "x" } } });
  const NT = () => 0;   // its own timers, none of which run (the update check's test counts the shared ones)
  const doc = Object.assign(Object.create(global.document), { visibilityState: "visible" });
  const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, initAccount, flush, touch, newProduction, viewHome, unsent, dirty, timers, signOutBlockText, LS_UNSENT, rejectedSaid,
  getCOL: () => COL, retry: () => acctRetry && acctRetry(), statsTick, stats, setStatsSent: v => { statsSent = v; }, loadShared, setSharedAt: v => { sharedAt = v; } };`)(ls, win, doc, NT, () => {}, NT);
  const accDocs = new Map(), sets = [], subs = [];
  const db = { collection: path => ({
    doc: id => ({ set: async d => { sets.push(id); accDocs.set(id, JSON.parse(JSON.stringify(d))); }, get: async () => ({ exists: false }), delete: async () => { accDocs.delete(id); } }),
    onSnapshot: (cb, err) => { if (!/\/f\//.test(path)) subs.push({ cb, err }); } }) };
  const answer = () => subs[subs.length - 1].cb({ docs: [...accDocs].map(([id, d]) => ({ id, exists: true, data: () => JSON.parse(JSON.stringify(d)) })), metadata: { fromCache: false } });
  let user = { name: "T", email: "", verified: true };
  win.AC_AUTH = { user: () => user };
  win.claude = { use: async k => k === "db" ? db : k === "user" ? { id: async () => "u1" } : null };
  const sendAll = async () => { for (const id of [...B.dirty]) await B.flush(id); };
  const home = () => B.viewHome();
  const FAIL_T = "Your lists can't be loaded right now.";

  // a new phone; the account holds a list from another phone; its read fails (the day's reads used up, say)
  accDocs.set("other1", { ...B.newProduction({ name: "From the other phone", houseId: "utopia" }), id: "other1", updatedAt: 1000 });
  B.app.productions.length = 0; B.app.view = "home";
  await B.initAccount();
  ok(B.getCOL() === null && !B.app.readFailed && !home().includes(FAIL_T) && home().includes("Start your first equipment list"), "launch: while the account's first answer is on its way nothing is written to it, and Home doesn't say the lists can't be loaded");
  subs[subs.length - 1].err({ code: "resource_exhausted" });
  ok(B.app.readFailed && B.getCOL() === null && home().includes(FAIL_T) && home().includes("They are safe in your account and will appear when it's back.") && !home().includes("Start your first equipment list"), "launch: the account can't be read and the phone has no lists: Home says so, not an empty Home");
  const p = B.newProduction({ name: "Made while it couldn't be read", houseId: "utopia" }); B.app.productions.push(p); B.touch(p);
  await sendAll();
  ok(!sets.length && B.unsent.has(p.id) && JSON.parse(lsStore[B.LS_UNSENT]).includes(p.id) && !home().includes(FAIL_T), "launch: a list made meanwhile is never written over the account; it is kept as unsent (in this browser too), and Home shows it");
  ok(/haven't reached your account yet/.test(B.signOutBlockText()) && B.unsent.size > 0, "launch: signing out waits while a change is unsent, even with no account connection (COL null) and nothing queued");
  B.retry(); answer();
  ok(!B.app.readFailed && B.getCOL() !== null && B.app.productions.some(x => x.id === "other1") && B.dirty.has(p.id), "launch: the account asked again and read: its list comes down, and the one made meanwhile is queued to go up");
  await sendAll();
  ok(sets.includes(p.id) && accDocs.has(p.id) && accDocs.has("other1") && B.unsent.size === 0 && JSON.parse(lsStore[B.LS_UNSENT]).length === 0, "launch: the phone's list goes up beside the account's, nothing is unsent, and signing out may go on");

  // lists made on the phone before signing in (a guest), then a sign-in to an account that already has lists
  const sets0 = sets.length; user = null;
  const g = B.newProduction({ name: "Made before signing in", houseId: "different" }); B.app.productions.push(g); B.touch(g);
  await sendAll();
  ok(sets.length === sets0 && B.unsent.has(g.id), "launch: a guest's list isn't sent (the rules refuse it) and stays unsent on the phone");
  user = { name: "T", email: "", verified: true };
  accDocs.set("acct2", { ...B.newProduction({ name: "Already in the account", houseId: "fitussi" }), id: "acct2", updatedAt: 2000 });
  await B.initAccount(); answer();
  await sendAll();
  ok(accDocs.has(g.id) && accDocs.get(g.id).name === "Made before signing in" && B.app.productions.some(x => x.id === "acct2") && accDocs.has("other1") && B.unsent.size === 0,
    "launch: after signing in, the account's first answer brings its lists and the phone's own go up into it; none is lost on either side");

  // the first answer shows the account already has what was marked unsent (sent just before the page closed): nothing left to wait for
  B.unsent.add("other1");
  await B.initAccount(); answer();
  ok(!B.unsent.has("other1"), "launch: an unsent mark the account already has is dropped on its first answer, so signing out isn't held for ever");
  // a list the account refuses (too big): signing out names it
  B.unsent.add(g.id); B.rejectedSaid.add(g.id);
  ok(/“Made before signing in” couldn't be saved to your account\. Export it or delete it, then sign out\./.test(B.signOutBlockText()), "launch: a list the account refused is named when signing out waits");
  B.unsent.delete(g.id); B.rejectedSaid.delete(g.id);
  // a new user whose account answers with nothing: the ordinary first Home
  { const B2 = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `;return { app, initAccount, viewHome };`)({ getItem: () => null, setItem() {}, removeItem() {} }, Object.assign(Object.create(win), {}), doc, NT, () => {}, NT);
    const subs2 = []; win.claude = { use: async k => k === "db" ? { collection: path => ({ doc: () => ({ set: async () => {} }), onSnapshot: cb => { if (!/\/f\//.test(path)) subs2.push(cb); } }) } : k === "user" ? { id: async () => "u2" } : null };
    B2.app.productions.length = 0; B2.app.view = "home"; await B2.initAccount(); subs2[0]({ docs: [], metadata: { fromCache: false } });
    ok(!B2.app.readFailed && !B2.viewHome().includes(FAIL_T) && B2.viewHome().includes("Start your first equipment list"), "launch: a new user with no lists sees the first Home, not the can't-be-loaded message"); }

  // stats: a page out of sight counts and sends nothing; in sight, as before
  let w = 0; win.AC_STATS = { write: () => { w++; } };
  const m0 = B.stats.mins; doc.visibilityState = "hidden"; B.setStatsSent(0); B.statsTick();
  ok(w === 0 && B.stats.mins === m0, "launch: a page left open out of sight (a desktop tab) writes no stats");
  doc.visibilityState = "visible"; B.statsTick();
  ok(w === 1, "launch: a page in sight still sends its stats");

  // the shared catalog: every start; on a return at most once an hour, except on the maker's devices
  let r = 0, fail = false; win.AC_SHARED = { all: async () => { r++; if (fail) throw { code: "unavailable" }; return {}; } };
  await B.loadShared(true); await B.loadShared(); await B.loadShared();
  ok(r === 1, "launch: the shared catalog is read on start, and not again on a return within the hour");
  B.setSharedAt(Date.now() - 36e5 - 1); await B.loadShared();
  ok(r === 2, "launch: a return an hour later reads it again");
  B.app.isAdmin = true; await B.loadShared(); B.app.isAdmin = false;
  ok(r === 3, "launch: on the maker's devices every return reads it (a publish from another of them shows at once)");
  B.setSharedAt(0); fail = true; await B.loadShared(true); fail = false; await B.loadShared();
  ok(r === 5, "launch: a read that failed is tried again on the next return, not an hour later");
  const SRC = js;
  ok(/case "acct-out":[^]*?unsent\.size[^]*?signOutBlockText\(\)/.test(SRC), "launch: the Sign out button waits on unsent changes too");
})();
// scroll (Ofir 29.12, via ACC Boss): Close all goes to the top and never leaves an empty screen; the row being worked on stays in front of him
{ const J = f => require("fs").readFileSync(require("path").join(__dirname, "js", f), "utf8"), E = J("10-events.js");
  ok(/function foldTop\(\)/.test(E) && /if \(open\) rerenderKeepScroll\(\); else \{ render\(\); foldTop\(\); \} break;/.test(E) && /deepSet\(tree, open, false\); if \(!open\) foldTop\(\);/.test(E), "Close all (Camera List, Add Gear, Catalogs, Favorites): the page to its top, the spacer cleared");
  ok(/function noBlank\(\)/.test(E) && /rowAfter\(a\); trimSpacer\(\); noBlank\(\); \}/.test(E) && /trimSpacer\(\); noBlank\(\);\r?\n\}/.test(E), "a render that keeps the scroll never leaves only the spacer in view");
  ok(/function rowBefore\(\)/.test(E) && /function rowAfter\(a\)/.test(E) && /if \(!rowMark\(b\) && /.test(E) && /workRow = undoRow;/.test(E), "the working row: marked by the tap, kept in place by every render that keeps the scroll, again on Undo"); }
// Import a list is the admin's alone for now (ACC Boss 29.12, Ofir: not accurate enough yet for others): one app, the admin mark decides
{ const I = new Function(js + ";return { app, impAllowed, impAdminSeen, impStartHtml, impStartPick, impOpen, impRead, impMic, impUse, impApply, viewForm, newProduction, setImp: v => { impState = v; }, impStateGet: () => impState, setMicOn: v => { impMicOn = v; } };")();
  const W = global.window, LS = global.localStorage, gid = global.document.getElementById, KEY = "accam-imp-admin-v1";
  const ls = {}; global.localStorage = { getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } };
  let srNew = 0; const SR = function () { srNew++; this.start = () => {}; this.stop = () => {}; this.abort = () => {}; };
  const L = { id: "L1", name: "Kit", houseId: "utopia", items: [{ id: "utopia:x", qty: 1 }] }, LF = { id: "L2", name: "Fitussi kit", houseId: "fitussi", items: [{ name: "Easyrig", section: "Other", qty: 1 }] };
  const as = (u, f) => { global.window = Object.assign({}, W, u.stats ? { AC_STATS: { uid: u.stats } } : {}, u.anon ? { AC_AUTH: { isAnonymous: true } } : {}, { SpeechRecognition: SR });
    delete global.window.AC_STATS; if (u.stats) global.window.AC_STATS = { uid: u.stats };
    I.app.isAdmin = !!u.admin; I.setImp(null); I.setMicOn(true); srNew = 0;
    global.document.getElementById = id => id === "modal" ? null : id === "housePick" ? { dataset: { value: "utopia" } } : id === "imp-text" ? { value: "2x Alexa Mini" + String.fromCharCode(10) + "Easyrig" } : el();
    const nv = Object.getOwnPropertyDescriptor(global, "navigator"); Object.defineProperty(global, "navigator", { value: { userAgent: "Mozilla/5.0 Chrome/120", language: "en-US" }, configurable: true });   // its own: no wake lock shared with the voice tests
    try { return f(); } finally { global.document.getElementById = gid; global.window = W; if (nv) Object.defineProperty(global, "navigator", nv); else delete global.navigator; } };
  const runs = () => { const m0 = modals.length; I.impOpen(); const opened = modals.length > m0; I.impStartPick({ value: "__imp" }); const picked = modals.length > m0 + (opened ? 1 : 0);
    I.impRead(); const read = !!I.impStateGet(); I.setImp(null); I.impMic(); const mic = srNew > 0;
    I.setImp({ hid: "utopia", text: "x", rows: [{ i: 0, on: true, qty: 1, kind: "none", name: "Easyrig", raw: "Easyrig" }], ready: false, src: "", file: null }); I.impUse(); const used = I.impStateGet().ready;
    I.setImp({ hid: "utopia", text: "x", rows: [{ i: 0, on: true, qty: 1, kind: "none", name: "Easyrig", raw: "Easyrig" }], ready: true, src: "", file: null }); const applied = !!I.impApply({ houseId: "utopia", items: [] });
    I.setImp(null); return { opened, picked, read, mic, used, applied }; };
  const none = r => !r.opened && !r.picked && !r.read && !r.mic && !r.used && !r.applied;
  for (const [who, u] of [["a signed-in user who isn't the admin", { stats: "u1" }], ["an anonymous user", { stats: "anon1", anon: true }], ["a signed-out user", {}]]) {
    as(u, () => {
      const h0 = I.impStartHtml([]), h1 = I.impStartHtml([L]), f = (I.app.formFor = null, I.viewForm());
      ok(h0 === "" && !/__imp|Import/.test(h1) && /<option value="L1"/.test(h1) && !/Import a list|__imp/.test(f), `import, admin only: ${who} sees no way in (no menu entry; with no saved list, no Start from at all)`);
      ok(none(runs()), `import, admin only: for ${who} the sheet, Start from's entry, Read, the mic, Use and Create refuse`);
      ok(/<option value="L2"[^>]*>Fitussi kit · Fitussi → check against Utopia<\/option>/.test(I.impStartHtml([LF], "", "utopia")), `import, admin only: ${who} still starts from a saved list of another house (checked against this house's catalog)`);
    });
  }
  as({ stats: "adm", admin: true }, () => {
    const r = runs(); ok(/<option value="__imp">Import a list \(file or text\)…<\/option>/.test(I.impStartHtml([])) && r.opened && r.read && r.mic && r.used && r.applied, "import, admin only: the admin has it all: the menu entry, the sheet, Read, the mic, Use and Create");
    I.impAdminSeen("ok"); ok(ls[KEY] === "adm", "import, admin only: the admin mark is kept on this device, for this account");
  });
  as({ stats: "adm" }, () => ok(I.impAllowed() && /__imp/.test(I.impStartHtml([])), "import, admin only: offline after a first sign-in (the server can't answer), the admin still has it"));
  as({ stats: "adm" }, () => { I.impAdminSeen("offline"); ok(I.impAllowed(), "import, admin only: no connection keeps what was known"); });
  as({ stats: "u2" }, () => ok(!I.impAllowed() && none(runs()), "import, admin only: another account on the admin's phone doesn't get it"));
  as({}, () => ok(!I.impAllowed(), "import, admin only: signed out on the admin's phone, nothing"));
  as({ stats: "adm" }, () => { I.impAdminSeen("missing"); ok(!I.impAllowed() && !(KEY in ls), "import, admin only: once the server says the account isn't admin, the device forgets it"); });
  global.localStorage = LS; }
// Import a list: the chosen file opens by what it is, never by the type it says it has (Boss 29.12): a PDF by its first bytes, .txt/.csv as plain text, the rest saved
{ const I = new Function(js + ";return { impFileKind, impOpenFile, setKind: (f, k) => impKinds.set(f, k) };")();
  const F = (body, name, type) => new File([body], name, { type: type || "" });
  const cases = [["a page", F("<html><script>x()</script></html>", "list.html", "text/html"), "save"], ["a drawing", F('<svg xmlns="http://www.w3.org/2000/svg"><script>x()</script></svg>', "list.svg", "image/svg+xml"), "save"],
    ["a page named as a PDF", F("<html><body>x</body></html>", "list.pdf", "application/pdf"), "save"], ["a page named as text, said to be HTML", F("<html>x</html>", "list.txt", "text/html"), "text"],
    ["a real PDF", F("%PDF-1.7\n1 0 obj", "list.pdf", "application/pdf"), "pdf"], ["a real PDF with no name or type", F("%PDF-1.4\n", "list", ""), "pdf"], ["a .txt", F("2x Alexa Mini", "list.txt", "text/plain"), "text"], ["a .csv", F("2,Alexa Mini", "list.csv", ""), "text"],
    ["a Word file", F("PK\u0003\u0004", "list.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), "save"]];
  const open = (f, k) => { const U = URL.createObjectURL, R = URL.revokeObjectURL, ce = global.document.createElement, ap = global.document.body.appendChild; let blob = null, a = null;
    URL.createObjectURL = b => { blob = b; return "blob:t"; }; URL.revokeObjectURL = () => {};
    global.document.createElement = () => (a = { click() { a.clicked = true; }, remove() {} }); global.document.body.appendChild = () => {};
    try { if (k) I.setKind(f, k); I.impOpenFile(f); } finally { URL.createObjectURL = U; URL.revokeObjectURL = R; global.document.createElement = ce; global.document.body.appendChild = ap; }
    return { type: blob && blob.type, tab: a && a.target === "_blank", save: a && a.download, clicked: a && a.clicked }; };
  Promise.all(cases.map(([, f]) => I.impFileKind(f))).then(ks => {
    cases.forEach(([what, f, want], i) => { const o = open(f, ks[i]);
      ok(ks[i] === want && (want === "save" ? !o.tab && o.save === f.name && o.type === "application/octet-stream" : o.tab && !o.save && o.type === (want === "pdf" ? "application/pdf" : "text/plain;charset=utf-8")) && o.clicked,
        `import, the list's file: ${what} ${want === "save" ? "is saved, never opened in a tab" : want === "pdf" ? "opens as a PDF" : "opens as plain text"}`); });
    const o = open(F("<html>x</html>", "list.pdf", "application/pdf"));
    ok(!o.tab && o.type === "application/octet-stream", "import, the list's file: a file not read when chosen is saved, never opened in a tab"); }); }
// Import a list: with nothing read, the list-as-read button and its Back do nothing (Code review 29.12)
{ const I = new Function(js + ";return { impOg, impOgBack, impReview, setImp: v => { impState = v; } };")(); I.setImp(null); const m0 = modals.length; let err = "";
  try { I.impOg(); I.impOgBack(); I.impReview(); } catch (e) { err = e.message; }
  ok(!err && modals.length === m0, "import: with no list read, The list as read, its Back and the check open nothing and throw nothing"); }
// --- a deleted production's rental forms: their files stay through Undo and go once its time is over (own copy of the app)
(async () => {
  const lsStore = {}, ls = { getItem: k => lsStore[k] ?? null, setItem: (k, v) => { lsStore[k] = String(v); }, removeItem: k => { delete lsStore[k]; } };
  const NT = () => 0, win = Object.assign(Object.create(global.window), { AC_CONFIG: { firebase: { apiKey: "x" } } }), doc = Object.create(global.document);
  doc.body = { appendChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } };
  const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, newProduction, deleteProductions, rfSweep, LS_RF_DROP, UNDO_MS, setCols: (c, f) => { COL = c; FCOL = f; } };`)(ls, win, doc, NT, () => {}, NT);
  const dropped = [], fcol = { doc: id => ({ delete: async () => { dropped.push(id); } }) };
  const p = B.newProduction({ name: "With forms", houseId: "utopia" }); p.forms = [{ id: "fA", parts: 2 }, { id: "fB" }];
  const keepP = B.newProduction({ name: "Live one", houseId: "utopia" }); keepP.forms = [{ id: "fLive" }];
  B.app.productions.length = 0; B.app.productions.push(p, keepP);
  B.deleteProductions([p.id]);
  const q = () => JSON.parse(lsStore[B.LS_RF_DROP] || "[]");
  ok(q().map(e => e.id).join() === "fA,fB" && !dropped.length, "rental forms: deleting a production keeps its forms' files for now and lists them to drop later");
  B.setCols({}, fcol);
  const at = () => q()[0].at;   // times from the list itself (other tests may hold the clock meanwhile)
  ok(B.rfSweep(at() + 1) === 0 && q().length === 2 && !dropped.length, "rental forms: within the Undo time nothing is dropped");
  B.app.productions.push(p);   // what Undo does (snapProds), without drawing the page
  ok(B.app.productions.some(x => x.id === p.id) && B.rfSweep(at() + B.UNDO_MS + 1) === 0 && !dropped.length && q().length === 0, "rental forms: after Undo the files are never dropped, and the list to drop is cleared");
  B.deleteProductions([p.id]);
  B.setCols(null, fcol);
  ok(B.rfSweep(at() + B.UNDO_MS + 1) === 0 && q().length === 2, "rental forms: with an account whose first answer isn't in yet, the sweep waits");
  B.setCols({}, fcol); const t2 = at() + B.UNDO_MS + 1;
  ok(B.rfSweep(t2) === 2 && (await new Promise(r => global.setImmediate ? setImmediate(r) : r()), await Promise.resolve(), true) && dropped.join() === "fA_0,fA_1,fB_0" && q().length === 0, "rental forms: once the Undo time is over, the files go, every piece in the account");
  lsStore[B.LS_RF_DROP] = JSON.stringify([{ id: "fLive", parts: 1, at: 0 }, { id: 5 }, null]);
  ok(B.rfSweep(t2) === 0 && dropped.length === 3 && q().length === 0, "rental forms: a file a production on the phone still refers to is never dropped; a broken entry is skipped");
})();

// Removed items for every user (ACC Boss 29.12): what a user takes out of their catalog comes back from Settings › Catalog › "<house> removed",
// after a reload too, to its place with its own name and folder; what the maker removed for everyone isn't on a user's list
{
  const W = global.window, adm = A.app.isAdmin, keep = JSON.stringify(A.app.settings);
  const h = A.houseById("fitussi"), sub = h.categories.flatMap(c => c.subcategories).find(s => s.items.filter(i => !i.own).length >= 5);
  const [i1, i2, i3, i4] = sub.items.slice(0, 4).map(i => i.id);
  const where = id => { const e = A.ITEM.get(id); return e ? [e.it.name, e.s.key, A.grpOf(e.it, e.s)].join(" | ") : null; };
  const reload = () => { A.app.settings = JSON.parse(JSON.stringify(A.app.settings)); A.catEdits("fitussi"); A.applyCatalog(); };
  const btn = () => (A.viewSettings().match(/data-act="removed-list" data-house="fitussi">([^<]*)</) || [])[1] || "";
  for (const who of ["user", "admin"]) {
    A.app.settings = JSON.parse(keep); A.catEdits("fitussi"); A.applyCatalog();
    global.window = Object.assign({}, W, { AC_STATS: { uid: "u" } }); A.app.isAdmin = who === "admin";
    const gk = A.addFolder(h, sub.key, "My folder"); A.moveCatItem(h, i2, gk); A.moveCatItem(h, i3, gk); A.renameCatItem(h, i1, "My own name");
    const was = [i1, i2, i3].map(where), p = A.newProduction({ name: "R", houseId: "fitussi" }); A.app.productions.push(p); A.app.pid = p.id;
    const none = btn();
    A.removeCatItem(h, i1); A.trashDrop(p, "cgrp", gk); reload();
    const gone = [i1, i2, i3].every(id => !A.ITEM.get(id)), b = btn();
    for (const id of [i1, i2, i3]) A.restoreCatItem(h, id); reload();
    ok(!none && gone && b === `${h.name} removed (3)` && [i1, i2, i3].map(where).join() === was.join() && !btn(),
      `${who}: an item and a folder with its items removed, reloaded, brought back from "${h.name} removed": each in its place, its own name and folder (${b}; ${[i1, i2, i3].map(where).join(" / ")})`);
    A.app.productions.pop(); A.setUndo(null);   // the trash's Undo, so no later test finds one waiting
  }
  // the maker's removals for everyone: on his list, never on a user's
  A.app.settings = JSON.parse(keep); A.setShared({ fitussi: { data: { hidden: { [i4]: true } }, at: 1 } }); A.catEdits("fitussi"); A.applyCatalog();
  global.window = Object.assign({}, W, { AC_STATS: { uid: "u" } }); A.app.isAdmin = false; const u = btn(); A.app.isAdmin = true; const m = btn();
  ok(!A.ITEM.get(i4) && !u && m === `${h.name} removed (1)`, `what the maker removed for everyone is not a user's to bring back (user "${u}", maker "${m}")`);
  A.setShared({}); global.window = W; A.app.isAdmin = adm; A.app.settings = JSON.parse(keep); A.catEdits("fitussi"); A.applyCatalog();
  const ev = require("fs").readFileSync(require("path").join(__dirname, "js", "10-events.js"), "utf8");
  ok(/toast\(`Removed \$\{name\}\. To bring it back: Settings › Catalog › \$\{h\.name\} removed\.`\)/.test(ev), "the toast names the button: Settings › Catalog › <house> removed");
}
// the page's script-src names each cdnjs library file the app loads, never the whole site
{ const bp = require("fs").readFileSync(require("path").join(__dirname, "../../tools/build.py"), "utf8");
  const listed = new Set([...((/CDN_FILES = [^\n]*\n([\s\S]*?)\]\)/.exec(bp) || [])[1] || "").matchAll(/'([^']+)'/g)].map(m => "https://cdnjs.cloudflare.com/ajax/libs/" + m[1]));
  const base = (/const PDFJS = "([^"]+)"/.exec(js) || [])[1] || "", named = new Set([
    ...[...builtHtml.matchAll(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/[^"'\s)\/]+\/[\d.]+\/[^"'\s)]+\.m?js/g)].map(m => m[0]),
    ...A.PDF_LIBS.map(l => "https://cdnjs.cloudflare.com/ajax/libs/" + l[1]),
    ...[...js.matchAll(/PDFJS \+ "([^"]+)"/g)].map(m => base + m[1])]);
  ok(named.size >= 5 && [...named].every(u => listed.has(u)), "CSP: every cdnjs file the app loads is listed by its exact path in build.py" + ([...named].filter(u => !listed.has(u)).length ? ": missing " + [...named].filter(u => !listed.has(u)).join(" ") : ""));
  ok(!/https:\/\/cdnjs\.cloudflare\.com[" ]/.test(bp) && /"worker-src 'self' blob: https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/[\d.]+\/pdf\.worker\.min\.mjs"/.test(bp), "CSP: no rule allows the whole of cdnjs; workers only pdf.js's own"); }
// --- stats: nothing from the lists is sent; hand-made lenses only as a count, except from the maker's own account (own copy of the app)
(() => {
  const lsStore = {}, ls = { getItem: k => lsStore[k] ?? null, setItem: (k, v) => { lsStore[k] = String(v); }, removeItem: k => { delete lsStore[k]; } };
  const NT = () => 0, win = Object.create(global.window), doc = Object.assign(Object.create(global.document), { visibilityState: "visible" });
  const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, stats, errSafe, statsSend, ownLensesReport, dirty: () => { statsDirty = true; statsSent = 0; } };`)(ls, win, doc, NT, () => {}, NT);
  const sent = []; win.AC_STATS = { write: d => sent.push(JSON.parse(JSON.stringify(d))) };
  B.stats.err = { t: 1, m: `Cannot read properties of undefined (reading 'אלקסה מיני 054-1234567') at "ARRI Alexa" https://x.test/?shared=abc “הפקה”`, view: "production<b>" };
  B.app.isAdmin = false; B.dirty(); B.statsSend(true);
  const d = sent[0], dv = d && Object.values(d.dev)[0];
  ok(d && Array.isArray(d.lenses) && !d.lenses.length, "stats: an ordinary account sends no names of the lenses it made by hand");
  ok(dv && dv.err.m === "Cannot read properties of undefined (reading '…') at \"…\" …" && dv.err.view === "productionb", "stats: the last error goes without anything a list could have put in it (quoted text, Hebrew, numbers, addresses): " + (dv && dv.err.m));
  ok(B.errSafe("x is not a function", "TypeError", "index.html:2:31337") === "TypeError … is not a function @ index.html:2:31337" && B.errSafe("Failed at line 12") === "Failed at … 12", "stats: an error goes with its kind and place in the code, and the browsers' own words");
  B.app.isAdmin = true; B.dirty(); B.statsSend(true);
  ok(JSON.stringify(sent[1].lenses) === JSON.stringify(B.ownLensesReport()), "stats: the maker's own account still sends its hand-made lenses' names (his catalog work)");
})();
// a row whose details are one short format line (Ofir 25.12, via ACC Boss 29.12): that line in the name's column, the controls beside both, 2 lines high
{ const its = [...A.ITEM.values()].map(e => e.it), cam = its.find(i => i.camera && !i.lens), lens = its.find(i => i.lens), p = A.newProduction({ name: "T", houseId: "utopia" });
  ok(cam && / fl1" data-row=/.test(A.rowHtml(p, cam, "")) && lens && !/ fl1"/.test(A.rowHtml(p, lens, "")), "a camera's row with its format line is marked fl1; a lens row keeps its details the full width");
  const T = require("fs").readFileSync(require("path").join(__dirname, "app_template.html"), "utf8");
  ok(/li\.item\.fl1:has\(> \.info > \.specs\) > \.ctl \{ grid-row: 1 \/ span 2; margin-bottom: -9px; \}/.test(T) && /li\.item\.fl1 > \.info > \.specs \{ grid-column: 1; grid-row: 2; \}/.test(T) && /li\.line > \.l-g2:has\(> \.l-meta\.fl1\) \{ grid-template-rows: auto auto auto; grid-template-areas: "n r" "m r" "c c"; \}/.test(T), "its format line in the name's column, the counter at the row's bottom edge, in Add Gear, Favorites and the Camera List"); }
// edit mode, a row with sub-items (Ofir via ACC Boss 29.12): no counter, so no gap held for it; the sub-items right under the name, clear of the pencil
{ const T = require("fs").readFileSync(require("path").join(__dirname, "app_template.html"), "utf8");
  ok(/li\.line\.edit:has\(> \.kids\):not\(:has\(> \.editor\)\) > \.l-g2 > \.ctl-ghost \{ display: none; \}/.test(T) && /li\.line\.edit:has\(> \.kids\):not\(:has\(> \.editor\)\) > \.kids \{ padding-inline-end: 44px; \}/.test(T), "edit mode: a row with sub-items holds no counter's gap, its sub-items clear of the pencil"); }
// --- Delete everything / Sign out: nothing the app kept for its user stays on the phone (own copy of the app)
(async () => {
  const mk = init => { const st = Object.assign({}, init); return { st, api: { get length() { return Object.keys(st).length; }, key: i => Object.keys(st)[i] ?? null, getItem: k => st[k] ?? null, setItem: (k, v) => { st[k] = String(v); }, removeItem: k => { delete st[k]; } } }; };
  const L = mk({ "accam-productions-v1": "[]", "accam-settings-v1": "{}", "accam-unsent-v1": "[]", "accam-stats-v1": "{}", "accam-errors-v1": "[]", "accam-shared-v1": "{}", "accam-rf-drop": "[]", "accam-apk-at": "1", acTheme: "dark", "someone-else": "x" });
  const S = mk({ "accam-ver-go": "{}", "other": "y" });
  const gone = [], idb = { deleteDatabase: n => { gone.push("idb:" + n); const r = {}; setImmediate(() => r.onsuccess && r.onsuccess()); return r; } }, cs = { delete: async n => { gone.push("cache:" + n); return true; } };
  const NT = () => 0, win = Object.create(global.window), doc = Object.create(global.document);
  const B = new Function("localStorage", "sessionStorage", "indexedDB", "caches", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, wipeLocal, rfUnsent, signOutBlockText, newProduction, unsent };`)(L.api, S.api, idb, cs, win, doc, (f, ms) => ms === 3000 ? 0 : 0, () => {}, NT);
  S.st["accam-ver-go"] = "{}";   // (the app's start reads and removes it)
  await B.wipeLocal();
  ok(Object.keys(L.st).sort().join() === ["accam-apk-at", "acTheme", "someone-else"].sort().join() && Object.keys(S.st).sort().join() === ["accam-ver-go", "other"].sort().join(), "wipe: the user's keys (lists, settings, unsent marks, stats, errors, shared catalog) go; the phone's own (theme, update notes) and others' keys stay");
  ok(gone.includes("idb:accam-files") && gone.includes("cache:accam-share"), "wipe: the forms' files on the phone and files shared to the app go too");
  const p = B.newProduction({ name: "F", houseId: "utopia" }); p.forms = [{ id: "f1", up: false }]; B.app.productions.length = 0; B.app.productions.push(p); B.unsent.clear();
  ok(B.rfUnsent() && /rental form hasn't reached your account/.test(B.signOutBlockText()), "sign out: waits while a rental form's file hasn't reached the account");
  p.forms[0].up = true;
  ok(!B.rfUnsent(), "sign out: once every form is in the account it may go on");
  ok(/case "acct-out":[^]*?rfUnsent\(\)[^]*?rfDropNow\(5000\)[^]*?wipeLocal\(\)\.then\(\(\) => A\.signOut\(\)\)/.test(js) && /a\.deleteAll\(\)\); await wipeLocal\(\);/.test(js), "sign out and Delete everything clear the phone (wipeLocal) once nothing is left to send");
  ok(/r\.result\.onversionchange = \(\) => r\.result\.close\(\)/.test(js), "the forms' store lets itself be deleted (closes on versionchange)");
})();
// the two-way HDMI/SDI converters named by model alone (Data Research 29.12, makers' pages): MD-HX, MD-Cross, UpDownCross HD are bidirectional; one-way ones are not
{ const t = n => A.impToks(n), bi = n => t(n).includes("bidirectional") && t(n).includes("converter");
  ok(bi("Decimator Design MD-HX") && bi("Decimator Design MD-Cross") && bi("Blackmagic Design Mini Converter UpDownCross HD"), "two-way converters: MD-HX, MD-Cross and UpDownCross HD read as bidirectional converters");
  ok(!["Decimator Design MD-DUCC", "Decimator Design MD-Quad", "AJA Up/Down/Cross Mini-Converter", "Blackmagic Design Micro Converter HDMI To SDI 12G", "AJA HDMI To SD/HD-SDI Converter"].some(n => t(n).includes("bidirectional")), "one-way converters and multiviewers are not bidirectional");
  const hx = "utopia:decimator-design-md-hx", cr = "utopia:decimator-design-md-cross";
  if (A.ITEM.has(hx) && A.ITEM.has(cr)) { const r = A.impParse("HDMI/SDI \u05de\u05de\u05d9\u05e8 \u05d3\u05d5 \u05db\u05d9\u05d5\u05d5\u05e0\u05d9", "utopia")[0], o = [r.id, ...(r.opts || [])];
    ok(r.kind !== "none" && o.includes(hx) && o.includes(cr), "\"HDMI/SDI ממיר דו כיווני\" at Utopia offers the Decimator MD-HX and MD-Cross"); }
}
// --- values a stored or synced copy holds go into the page as numbers, camera letters A-H and the palette's own words
{ const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, upData, camKeys, camActive, docVer, txInner, stepper, lookParams, posInt, verGo, setVerNew: v => { verNew = v; } };`)(
    { getItem: () => null, setItem() {}, removeItem() {} }, Object.create(global.window), Object.create(global.document), () => 0, () => {}, () => 0);
  const bad = '"><img src=x onerror=alert(1)>';
  const p = B.upData({ id: "x", v: 2, name: "X", houseId: "utopia", items: { a: { qty: bad, tx: bad, rx: "3", sets: -2 }, b: "junk" }, docVer: bad, camKeys: ["A", "B", bad, "Z", "b", "B"], cam: bad,
    cams: { B: { items: { c: { qty: "7" } } }, [bad]: { items: {} } } }, "production");
  ok(p.items.a.qty === 0 && p.items.a.tx === 0 && p.items.a.rx === 3 && p.items.a.sets === 0 && !p.items.b && p.docVer === 0, "hardening: counts and the version are whole numbers whatever a synced copy holds");
  ok(JSON.stringify(p.camKeys) === '["A","B"]' && p.cam === undefined && Object.keys(p.cams).join() === "B" && p.cams.B.items.c.qty === 7, "hardening: cameras are A to H only, in the list of cameras and in each camera's lines");
  ok(JSON.stringify(B.camKeys({ camKeys: [bad, "I"] })) === '["A"]' && B.camActive({ camKeys: ["A", "C"], cam: bad }) === "A" && B.camActive({ camKeys: ["A", "C"], cam: "C" }) === "C", "hardening: a camera letter shown is always one of A to H");
  ok(B.docVer({ docVer: bad }) === 1 && !/onerror/.test(B.txInner({ tx: bad, rx: bad })) && !/onerror/.test(B.stepper("q", "i", bad)), "hardening: a version, TX/RX and a counter's value go into the page as numbers");
  B.app.settings.look = { id: "custom", h: "1);}body{background:url(https://x.test/)}", s: 999, l: "40", cm: bad, hm: "comp", pt: null };
  const L = B.lookParams();
  ok(L.h === 198 && L.s === 100 && L.l === 40 && L.cm === "own" && L.hm === "comp" && L.pt === 0 && Object.values(L).every(v => typeof v === "number" || /^[a-z]+$/.test(v)), "hardening: a custom palette goes into the page's style as numbers in range and its own mode words");
  ok(/const path = "\/" \+ String\(location\.pathname \|\| ""\)\.replace\(\/\^\[\\\/\\\\\]\+\/, ""\)/.test(js) && /if \(to && to\.origin !== location\.origin\)/.test(js), "hardening: the update reload goes to this site's own page, never another host");
}
// --- stats: every field the app sends is one the rules allow (statsOk, devOk, errOk in tools/firestore.rules), with its type and length
(() => {
  const R = fs.readFileSync(require("path").join(__dirname, "../../tools/firestore.rules"), "utf8");
  const only = fn => { const m = R.match(new RegExp("function " + fn + "\\([^]*?hasOnly\\(\\[([^\\]]*)\\]")); return m ? m[1].split(",").map(x => x.trim().replace(/'/g, "")) : null; };
  const lim = (fn, k) => { const m = R.match(new RegExp("function " + fn + "\\([^]*?txt\\([a-z]\\.get\\('" + k + "', ''\\), (\\d+)\\)")); return m ? +m[1] : 0; };
  const top = only("statsOk"), dev = only("devOk"), err = only("errOk");
  const ls = { getItem: () => null, setItem() {}, removeItem() {} }, NT = () => 0, win = Object.create(global.window), doc = Object.assign(Object.create(global.document), { visibilityState: "visible" });
  const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, stats, statsSend, dirty: () => { statsDirty = true; statsSent = 0; } };`)(ls, win, doc, NT, () => {}, NT);
  const sent = []; win.AC_STATS = { write: d => sent.push(JSON.parse(JSON.stringify(d))) }; win.AC_AUTH = { user: () => ({ name: "x".repeat(300) }) };
  B.app.settings.me = { name: "y".repeat(300) }; B.stats.err = { t: 1, m: "E ".repeat(400), view: "v".repeat(100) };
  for (const adm of [false, true]) { B.app.isAdmin = adm; B.dirty(); B.statsSend(true); }
  ok(top && dev && err && sent.length === 2, "stats vs rules: the allowed field names are read from tools/firestore.rules");
  const bad = [];
  for (const d of sent) {
    for (const k of Object.keys(d)) if (!top.includes(k)) bad.push(k);
    for (const k of ["name", "account"]) if (typeof d[k] !== "string" || d[k].length > lim("statsOk", k)) bad.push(k + " length");
    if (typeof d.signedIn !== "boolean" || typeof d.lists !== "number" || typeof d.updated !== "number" || !Array.isArray(d.lenses)) bad.push("types");
    for (const v of Object.values(d.dev || {})) {
      for (const k of Object.keys(v)) if (!dev.includes(k)) bad.push("dev." + k);
      for (const k of ["mins", "exports", "shares", "made", "days", "first", "last", "errs"]) if (v[k] !== undefined && typeof v[k] !== "number") bad.push("dev." + k + " type");
      if (typeof v.ver !== "string" || v.ver.length > lim("devOk", "ver")) bad.push("dev.ver");
      if (v.err) { for (const k of Object.keys(v.err)) if (!err.includes(k)) bad.push("err." + k); if (v.err.m.length > lim("errOk", "m") || v.err.view.length > lim("errOk", "view")) bad.push("err length"); }
    }
  }
  ok(!bad.length, "stats vs rules: everything sent, from an ordinary account and the maker's, is a field the rules allow, of its type and length" + (bad.length ? ": " + [...new Set(bad)].join(", ") : ""));
})();
// Import: sure only when no other item fits better (ACC Boss 29.12): a word of the line the pick lacks, in another choice that holds every word of the pick
{ const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };   // the catalog as published, not one edited by the tests above
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impMatch };")(), nm = id => (R.ITEM.get(id) || { it: { name: "" } }).it.name; global.localStorage = LS0;
  const m = R.impMatch("utopia", "קוב 5 פתוח"), o = (m.opts || []).map(x => nm(x.id));
  ok(m.kind === "maybe" && o.some(n => /Open Face Apple Box/.test(n)) && o.some(n => /Apple Box 5/.test(n)), `import: "open 5 cube" is to check between the plain 5" and the Open Face Apple Box: ${m.kind} ${o.join(" / ")}`);
  ok(R.impMatch("utopia", "קוב 5").kind === "sure" && R.impMatch("utopia", "Open Face Cube").kind === "sure" && R.impMatch("utopia", "SD/CF Card Reader").kind === "sure", "import: the plain 5\", the Open Face Apple Box and a reader named in full stay sure");
  ok(R.impMatch("ag", "קורא כרטיסים USB3: SD/CF").kind === R.impMatch("ag", "SD/CF Card Reader").kind, "import: a word the other choice has only in passing (USB of USB-C) doesn't make a reader one to check"); }
// Import: a sentence on the list is a note on the list, shown unticked in the check, never a sure line (ACC Boss 29.12)
{ const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { impParse, impRowHtml, setImp: v => { impState = v; } };")(); global.localStorage = LS0;
  const NL = String.fromCharCode(10), rows = R.impParse(["2x Alexa Mini", "נבדוק מחר בבוקר את DJI Ronin RS 4 Pro עם המצלמה הכבדה. אם הוא יחזיק נוסיף אותו לרשימה. נעדכן אחרי הבדיקה.", "3x CFexpress Type B 1TB (לפי שלוש שעות צילום ביום. מחושב לשלושה ימים.)"].join(NL), "utopia");
  const p = rows.find(r => /נבדוק/.test(r.raw)), c = rows.find(r => /CFexpress/.test(r.raw));
  ok(p && p.prose && p.kind === "none" && p.on === false && !rows.some(r => r.kind === "sure" && /נבדוק/.test(r.raw)), "import: a sentence on the list (no count, two sentences, mostly Hebrew) is a note on the list, unticked, never sure");
  R.setImp({ hid: "utopia", rows: rows.map((r, i) => ({ ...r, i })), ready: false, text: "" });
  ok(/A note on the list/.test(R.impRowHtml({ ...p, i: rows.indexOf(p) })) && /נבדוק/.test(R.impRowHtml({ ...p, i: rows.indexOf(p) })), "import: the check shows it, with its words and 'A note on the list'");
  ok(c && !c.prose && c.qty === 3, "import: a counted line with sentences in brackets stays an item"); R.setImp(null); }
// Import: a part after "+" that the house has by itself is a line of its own, to check (ACC Boss 29.12; Ofir 21.12, option A)
{ const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse };")(), nm = id => (R.ITEM.get(id) || { it: { name: "" } }).it.name; global.localStorage = LS0;
  const NL = String.fromCharCode(10), P = t => R.impParse(t, "utopia"), own = (rows, re) => rows.find(r => r.part > 0 && re.test(nm(r.id)));
  let rs = P("1* זכטלר 18 + בייבי + הייהט" + NL + "1* O'Connor 2575D");
  const bl = own(rs, /Baby Legs 100mm/), hh = own(rs, /High Hat With 100mm/);
  ok(bl && hh && bl.kind === "maybe" && hh.kind === "maybe" && bl.qty === 1 && !(rs[0].kids || []).length, `import: "Sachtler 18 + baby + hi-hat" gives the head, and the baby legs and high hat with its 100mm bowl as lines to check, whatever bowl the list's other head takes: ${rs.map(r => r.kind + " " + nm(r.id)).join(" / ")}`);
  ok(!rs.some(r => r.part > 0 && /Sachtler/.test(nm(r.id))), "import: a part is never read as the item it comes with (baby legs are not the head)");
  rs = P("4* BNC Cable + תוף"); const d = own(rs, /BNC Drum/);
  ok(d && d.kind === "maybe" && d.qty === 1 && rs[0].qty === 4, "import: a part in Hebrew found for sure ('+ drum' after BNC cables) is its own line: count 1, to check; the cables keep their 4");
  rs = P("3* V-Mount Plate + ננו-קלמפ"); ok(own(rs, /Nano Clamp/), "import: '+ nano clamp' after a plate is its own line (a plate's part is not a slot of it)");
  rs = P("1* FX3 + קייג' + סטנד");
  ok(!rs.some(r => r.part > 0) && (rs[0].kids || []).length === 2, `import: what is the item's own ('+ cage', '+ stand') stays under it: ${rs.map(r => r.kind + " " + nm(r.id)).join(" / ")} kids ${(rs[0].kids || []).map(k => k.name).join("|")}`);
  rs = P("Sony Venice 2 + מאריך לריאלטו"); ok(!rs.some(r => r.part > 0 && /Rialto/.test(nm(r.id))), "import: an item made for the main one (the Rialto for a Venice) stays under it");
  rs = P("2* Card Reader: AXS + SD/CF"); ok(!rs.some(r => r.part > 0), "import: the slots a reader reads stay its slots"); }
// --- deleted forms leave the account for sure: the queue keeps an entry until the server confirms; per account; swept again after its Undo time
(async () => {
  const mkLS = () => { const st = {}; return { st, api: { get length() { return Object.keys(st).length; }, key: i => Object.keys(st)[i] ?? null, getItem: k => st[k] ?? null, setItem: (k, v) => { st[k] = String(v); }, removeItem: k => { delete st[k]; } } }; };
  const L = mkLS(), timers = [];
  const copy = () => { const win = Object.create(global.window); win.AC_CONFIG = { firebase: {} };
    return new Function("localStorage", "sessionStorage", "indexedDB", "caches", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, rfSweep, rfDropLater, rfDropNow, rfDropDue, signOutBlockText, wipeKeys, wipeLocal, lsPut, lsGet, UNDO_MS, set: (f, u) => { FCOL = f; COL = f ? {} : null; rfUid = u; } };`)(
      L.api, mkLS().api, undefined, undefined, win, Object.create(global.document), (f, ms) => { timers.push(ms); return 0; }, () => {}, () => 0); };
  // a stand-in for the account's files: online deletes resolve; offline ones never do (Firestore's memory cache waits for the server); refused ones reject
  const srv = mode => { const del = []; return { del, f: { doc: id => ({ delete: () => { del.push(id); return mode.v === "on" ? Promise.resolve() : mode.v === "no" ? Promise.reject(new Error("refused")) : new Promise(() => {}); } }) } }; };
  const tick = () => new Promise(r => setImmediate(r));
  const mode = { v: "off" };
  let A = copy(), s = srv(mode); A.set(s.f, "U1"); A.app.productions.length = 0;
  A.rfDropLater([{ id: "fa", parts: 2 }]); const at = A.lsGet("accam-rf-drop", [])[0].at;
  timers.length = 0; A.rfSweep(at + 2000);
  ok(A.lsGet("accam-rf-drop", []).length === 1 && !s.del.length && timers.some(t => Math.abs(t - (A.UNDO_MS - 2000 + 500)) < 5), "deleted forms: inside its Undo time the entry waits, and a sweep is set for when that time is up");
  A.rfSweep(at + A.UNDO_MS + 1); await tick();
  ok(s.del.join() === "fa_0,fa_1" && A.lsGet("accam-rf-drop", []).length === 1, "deleted forms: offline, the server delete is asked for but the entry stays until the server confirms it");
  // the app closes before the network is back; it opens again online, on the same account
  mode.v = "on"; A = copy(); s = srv(mode); A.set(s.f, "U1"); A.app.productions.length = 0;
  A.rfSweep(at + A.UNDO_MS + 5000); await tick(); await tick();
  ok(s.del.join() === "fa_0,fa_1" && A.lsGet("accam-rf-drop", []).length === 0, "deleted forms: reopened online, the delete goes again and the entry leaves once the server confirms");
  mode.v = "no"; A.rfDropLater([{ id: "fb" }]); A.rfSweep(Date.now() + A.UNDO_MS + 1); await tick(); await tick();
  ok(A.lsGet("accam-rf-drop", []).some(e => e.id === "fb"), "deleted forms: a refused delete keeps its entry for the next try");
  // another account on this phone never touches the first one's entries, and signing out keeps them for it
  A = copy(); s = srv({ v: "on" }); A.set(s.f, "U2"); A.app.productions.length = 0;
  A.rfSweep(Date.now() + A.UNDO_MS + 1); await tick(); A.wipeKeys();
  ok(!s.del.length && A.lsGet("accam-rf-drop", []).every(e => e.u === "U1") && A.lsGet("accam-rf-drop", []).length === 1 && !A.rfDropDue().length, "deleted forms: another account on the phone neither deletes nor wipes the first account's waiting entries");
  // signing out: this account's waiting deletes go now (Undo ends with the sign-out); offline, the sign-out waits and says why
  A = copy(); s = srv({ v: "off" }); A.set(s.f, "U1"); A.app.productions.length = 0;
  const left = await A.rfDropNow(300);
  ok(left === 1 && /deleted rental form is still being removed/.test(A.signOutBlockText()), "sign out: a deleted form not yet removed from the account holds the sign-out, and the message says so");
  A = copy(); s = srv({ v: "on" }); A.set(s.f, "U1"); A.app.productions.length = 0;
  ok(await A.rfDropNow(1000) === 0 && s.del.includes("fb_0"), "sign out: online, this account's waiting deletes are done first, then it may go on");
  // once a sign-out has begun nothing more is kept on the phone
  L.st["accam-errors-v1"] = "[]"; await A.wipeLocal(); A.lsPut("accam-ui-v1", { q: "x" });
  ok(!L.st["accam-ui-v1"] && !L.st["accam-errors-v1"], "sign out: once it has begun, nothing more is written to the phone");
  const p = { forms: [{ id: "fz", up: false }] }; A.app.productions.push(p);
  ok(/share it from its list and delete it there, then sign out/.test(A.signOutBlockText()), "sign out: a form that can't go up says the way out (share it, delete it, then sign out)");
})();
// --- every key the app keeps is the phone's own or the user's, by name (a new one has to be put on one side)
{ const src = js + fs.readFileSync(require("path").join(__dirname, "../../tools/standalone.js"), "utf8");
  const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + ";return { PHONE_KEYS, USER_KEYS };")(
    { getItem: () => null, setItem() {}, removeItem() {} }, Object.create(global.window), Object.create(global.document), () => 0, () => {}, () => 0);
  const names = [...new Set((src.match(/["'`]accam-[a-z0-9-]+["'`]/g) || []).map(x => x.slice(1, -1)))].filter(k => !["accam-files", "accam-share", "accam-libs-2"].includes(k));
  const lost = names.filter(k => !B.PHONE_KEYS.includes(k) && !B.USER_KEYS.includes(k)), both = B.PHONE_KEYS.filter(k => B.USER_KEYS.includes(k));
  ok(names.length > 20 && !lost.length && !both.length, "keys: every accam-… key in the code is either the phone's own or the user's" + (lost.length ? ": not placed " + lost.join(", ") : "") + (both.length ? ": on both " + both.join(", ") : ""));
}
// CFexpress Type A and Type B are other cards and readers (Import 29.12): one word each, never swapped
{ const t = n => A.impToks(n);
  ok(t("CFexpress Type A Reader").includes("typea") && t("ProGrade CFexpress Type-B & XQD Reader").includes("typeb") && t("Sony CFexpress Type A/SD Memory Card Reader").includes("typea") && t("CFexpress Type B 1TB").includes("cfexpress"), "CFexpress Type A / Type-B: one word each, and still a CFexpress card");
  const pg = "utopia:prograde-digital-cfexpress-type-b-usb-4-0-single-slot-card-reader";
  if (A.ITEM.has(pg)) { const a = A.impParse("CFexpress Type A Reader", "utopia")[0], b = A.impParse("CFexpress Type B Reader", "utopia")[0];
    ok(!(a.kind === "sure" && a.id === pg) && b.kind === "sure" && b.id === pg, "a Type A reader is never Utopia's Type B reader for sure; a Type B reader still is"); }
}
ok(A.impToks("Angelbird 512GB Av Pro CFexpress 2.0 Type B SE Memory Card").includes("typeb") && !A.impToks("Type B USB cable").includes("typeb"), "CFexpress … Type B: one word also with a version between; a Type B without CFexpress is left as it is");
// --- stats: of an error's message only the browsers' own error words go out; a list's Latin or Hebrew name never does
{ const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + ";return { errSafe, errKind, errPlace };")(
    { getItem: () => null, setItem() {}, removeItem() {} }, Object.create(global.window), Object.create(global.document), () => 0, () => {}, () => 0);
  const cases = [
    ["Cannot read properties of undefined (reading Alexa Mini LF)", "TypeError", "index.html:2:4810", "TypeError Cannot read properties of undefined (reading …) @ index.html:2:4810"],   // Chrome, a name unquoted
    ["undefined is not an object (evaluating 'p.items.Signature')", "TypeError", "index.html:2:900", "TypeError undefined is not an object (evaluating '…') @ index.html:2:900"],   // Safari
    ["Can't find variable: Kowa", "ReferenceError", "", "ReferenceError Can't find variable: …"],   // Safari, a name inside
    ["Failed to execute 'put' on 'IDBObjectStore': Supernova Rig", "DataError", "rf-store", "DataError Failed to execute '…' on '…': … @ rf-store"],
    ["Invalid regular expression: Range out of order in character class הפקה חדשה", "SyntaxError", "index.html:2:77", "SyntaxError Invalid regular expression: Range out of order in character class … @ index.html:2:77"],
    ["Maximum call stack size exceeded", "RangeError", "", "RangeError Maximum call stack size exceeded"],
  ];
  const bad = cases.filter(([m, k, w, want]) => B.errSafe(m, k, w) !== want).map(([m, k, w, want]) => B.errSafe(m, k, w) + " ≠ " + want);
  ok(!bad.length, "stats: an error's message keeps only the browsers' error words, its kind and its place in the code (Chrome, Safari; a Latin and a Hebrew name inside)" + (bad.length ? ": " + bad.join(" | ") : ""));
  const e = new TypeError("x"); e.stack = "TypeError: x\n    at Ab (https://accamlist.ofiwan.com/index.html?v=1:2:31337)\n    at https://accamlist.ofiwan.com/index.html:2:5";
  ok(B.errKind(e) === "TypeError" && B.errPlace(e, "promise") === "index.html:2:31337" && B.errPlace({ stack: "" }, "rf-read") === "rf-read" && B.errKind({ reason: new RangeError("y") }) === "RangeError", "stats: an error's kind, and its place from the first frame of its stack, else its tag");
}
// 2B header colours (Ofir 29.12, via ACC Boss): no black or white block; the unchosen half and the dates bar a light tint (stronger in dark);
// the name and the dates' words in a deep palette tone; the countdown and the dates icons in this production's house colour; words on the
// turquoise fill a deep blue in dark; Color lab gives a light accent an ink that reads on the page
{ const T = require("fs").readFileSync(require("path").join(__dirname, "app_template.html"), "utf8"), S = require("fs").readFileSync(require("path").join(__dirname, "js", "12-start.js"), "utf8");
  ok(/--lift: color-mix\(in srgb, var\(--accent\) 7%, transparent\)/.test(T) && /:root\[data-theme="dark"\] \{ --lift: color-mix\(in srgb, var\(--accent\) 16%, transparent\); --ph-name:/.test(T) && /\.pdates1 \{ --sec-bg: var\(--lift\); \}/.test(T), "2B: the unchosen half of a choice and the dates bar a light tint, stronger in dark");
  ok(/\.ph-blk \.ph-name \.t \{[^}]*color: var\(--ph-name\)/.test(T) && /\.pdates1 \.pd1-t, \.pdates1 \.pd1 b, \.pdates1\.ph-add > span\) \{ color: var\(--ph-name\); \}/.test(T), "2B: the name and the dates' words in the name's colour");
  ok(/:root \.ph-sub \.ph-st:not\(\.live\):not\(\.done\) \{ color: var\(--ph-name\); \}/.test(T) && /:root \.ph-sub \.ph-st:not\(\.live\):not\(\.done\)::before \{ background: var\(--ph-ink, var\(--accent\)\); \}/.test(T) && /:root \.pdates1 \.pd1-i \{ color: var\(--ph-ink, var\(--accent\)\); \}/.test(T), "2B: the countdown's words in the name's colour, its dot and the dates icons in the house's colour");
  ok(/--accent: #6bb6d6; --accent-fg: #183442;/.test(T), "2B: words on the turquoise fill a deep blue in dark, not black");
  ok(/function labInk\(h, s, l\)/.test(S) && /--sec-ink:\$\{labInk\(x\.h, x\.s, l\)\}/.test(S), "2B: Color lab gives a light accent an ink that reads on the page"); }
// CFexpress A / B in every spelling the lists and the houses use (ACC Boss 29.12): CFe A, CFX B, CFexpress-A, CFexpress A, Type-A with a card or reader; USB Type-A is left alone
{ const t = n => A.impToks(n);
  ok(["CFe A Reader", "CFX A Reader", "CFexpress-A Reader", "CFexpress A Reader", "Type-A Reader", "Type-A 160GB", "CFexpress Type A/SD Memory Card Reader"].every(n => t(n).includes("typea")) && ["CFe B 1TB", "CFexpress-B 512GB", "CFexpress 2.0 Type B SE Memory Card"].every(n => t(n).includes("typeb")),
    "CFexpress A / B: CFe, CFX, CFexpress-A, CFexpress A, Type-A with a card or a reader all read as the type");
  ok(!t("USB Type-A cable").includes("typea") && !t("USB-C to Type-A adapter").includes("typea"), "a USB Type-A cable or adapter is no CFexpress type");
  const pg = "utopia:prograde-digital-cfexpress-type-b-usb-4-0-single-slot-card-reader";
  if (A.ITEM.has(pg)) { const p1 = q => A.impParse(q, "utopia")[0];
    ok(["CFe A Reader", "CFexpress-A Reader", "CFexpress A Reader", "Type-A Reader"].every(q => !(p1(q).kind === "sure" && p1(q).id === pg)), "a Type A reader in any spelling is never Utopia's Type B reader for sure");
    ok(p1("CFexpress Reader").kind === "maybe" && p1("CFexpress Reader").id === pg, "a CFexpress reader with no type named is Utopia's one CFexpress reader, to check"); }
}
// --- one form deleted from its list goes through the same queue as the rest (offline: kept until the server confirms); nothing else deletes a form's file directly
(async () => {
  ok((js.match(/\brfDropFile\(/g) || []).length === 2 && /function rfSweep[^]*?return rfDropFile\(/.test(js), "forms: only the queue's sweep deletes a form's file (rfDropFile is called nowhere else)");
  const st = {}, L = { getItem: k => st[k] ?? null, setItem: (k, v) => { st[k] = String(v); }, removeItem: k => { delete st[k]; } };
  const copy = () => { const win = Object.create(global.window); win.AC_CONFIG = { firebase: {} };
    return new Function("localStorage", "indexedDB", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, rfDelete, rfSweep, lsGet, set: (f, u) => { FCOL = f; COL = f ? {} : null; rfUid = u; } };`)(L, undefined, win, Object.create(global.document), () => 0, () => {}, () => 0); };
  const tick = () => new Promise(r => setImmediate(r));
  let A = copy(); const del = []; A.set({ doc: id => ({ delete: () => { del.push(id); return new Promise(() => {}); } }) }, "U1");
  const p = { id: "p1", name: "P", items: {}, forms: [{ id: "fone", parts: 1, up: true }] }; A.app.productions.length = 0; A.app.productions.push(p);
  try { A.rfDelete(p, p.forms[0]); } catch (e) {}   // its toast and redraw need a page; the delete itself comes first
  await tick();
  ok(del.join() === "fone_0" && (A.lsGet("accam-rf-drop", []) || []).some(e => e.id === "fone" && e.u === "U1"), "forms: one form deleted from its list offline: its delete is asked for at once and stays queued until the server confirms");
  A = copy(); const del2 = []; A.set({ doc: id => ({ delete: () => { del2.push(id); return Promise.resolve(); } }) }, "U1"); A.app.productions.length = 0;
  A.rfSweep(); await tick(); await tick();
  ok(del2.join() === "fone_0" && !(A.lsGet("accam-rf-drop", []) || []).length, "forms: after a close, reopened online, that one form's delete goes again and leaves the queue once confirmed");
})();
// --- TX/RX and the Control room's warnings
{ ok(!/\$\{l\.(tx|rx) \|\| 0\}/.test(js), "TX/RX: the counts go into the page as numbers everywhere (posInt)");
  const win = Object.create(global.window);
  const B = new Function("localStorage", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + ";return { adminWarnHtml, adOldLens };")(
    { getItem: () => null, setItem() {}, removeItem() {} }, win, Object.create(global.document), () => 0, () => {}, () => 0);
  win.AC_STATS = { uid: "me", refused: null };
  const d = [{ uid: "me", lenses: [{ n: "Mine" }] }, { uid: "u2", name: "<b>Dana</b>", lenses: [{ n: "x" }, { n: "y" }], dev: {} }, { uid: "u3", name: "Clean", lenses: [] }];
  const h = B.adminWarnHtml(d);
  ok(!/refused/.test(h) && /1 account still holds/.test(h) && /&lt;b&gt;Dana/.test(h) && /2 names/.test(h) && !/Clean/.test(h) && B.adOldLens(d, "me").length === 1, "Control room: lists the other accounts still holding old lens names (not the maker's own), escaped");
  win.AC_STATS.refused = { at: Date.now(), code: "permission-denied" };
  ok(/The server refused this account's own usage numbers \(permission-denied/.test(B.adminWarnHtml([])), "Control room: says so when the server refused the maker's own usage numbers");
  const sa = fs.readFileSync(require("path").join(__dirname, "../../tools/standalone.js"), "utf8");
  ok(/write: function \(d\) \{[^]*?window\.AC_STATS\.refused = \{ at: Date\.now\(\), code:/.test(sa) && /window\.AC_STATS\.refused = null/.test(sa), "Control room: a refused stats write is noted (and cleared by the next one that goes through)");
}
// Import: a model the house doesn't carry is not in the catalog, its kind offered with nothing chosen (ACC Boss 29.12)
{ const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse, impMatch };")(), nm = id => (R.ITEM.get(id) || { it: { name: "" } }).it.name; global.localStorage = LS0;
  const NL = String.fromCharCode(10), P = t => R.impParse(t, "utopia"), M = t => R.impMatch("utopia", t);
  for (const t of ["10x Swit V-Lock Batteries 260w", "3x Tilta Handles Set", "Acmecam Shoulder Pads"]) { const m = M(t);
    ok(m.kind === "none" && !m.id && m.opts.length > 0, `import: "${t}" names a model the house doesn't carry: not in the catalog, its kind offered, none chosen: ${m.kind} ${nm(m.id)} / ${m.opts.map(o => nm(o.id)).join(", ")}`); }
  ok(M("Medium Size V-Lock Batteries").kind === "maybe" && M("Handles").kind === "maybe" && M("Swit V-Lock 240Wh").kind === "sure", "import: a kind named without a model stays to check; a model the house has is found"); }
// Import: the house's item named in parts stays one when more follows it (ACC Boss 29.12)
{ const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse };")(), nm = id => (R.ITEM.get(id) || { it: { name: "" } }).it.name; global.localStorage = LS0;
  const rs = R.impParse("EASYRIG Vario 5 + STABIL Arm + צפרדע", "utopia");
  ok(/Vario 5 \+ Stabil Arm/.test(nm(rs[0].id)) && rs[0].kind === "sure" && !rs.some(r => r.part > 0 && /Vario 5$/.test(nm(r.id))), `import: the house's "Vario 5 + Stabil Arm" stays one item when more follows it: ${rs.map(r => r.kind + " " + nm(r.id)).join(" / ")}`); }
// Import: a reader after cards is the house's reader of those cards, a line to check (ACC Boss 29.12)
{ const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impParse };")(), nm = id => (R.ITEM.get(id) || { it: { name: "" } }).it.name; global.localStorage = LS0;
  let rs = R.impParse("5x 256GB SD V90 Cards + Reader", "utopia"); const rd = rs.find(r => r.part > 0);
  ok(rd && rd.kind === "maybe" && /\bSD\b.*Reader/.test(nm(rd.id)) && rd.qty === 1, `import: a reader after SD cards is the house's SD reader, a line to check: ${rs.map(r => r.kind + " " + nm(r.id)).join(" / ")}`);
  rs = R.impParse("2x Sony FX3 + Reader", "utopia"); ok(!rs.some(r => r.part > 0), "import: a reader after a camera is no card's reader: it stays under"); }
// Import: a maker's own thing of the kind, named outside the kind's usual pattern, is found, not typed in (ACC Boss 29.12)
{ const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { ITEM, impMatch };")(); global.localStorage = LS0;
  const bad = [...R.ITEM].filter(([id, e]) => /^ag:/.test(id) && /^SWIT .*NP-F/i.test(e.it.name)).filter(([id, e]) => R.impMatch("ag", e.it.name).id !== id).map(([, e]) => e.it.name);
  ok(!bad.length, `import: AG's Swit NP-F batteries each find themselves: ${bad.join(", ") || "all"}`); }
{ // a focal range stays whole in a picker's field and its options (ACC Boss 29.12: "18-105mm" broke in the Copy-to review)
  const src = (builtHtml.match(/function nselKeep\(t\)[^\n]*\n/) || [""])[0] + (builtHtml.match(/function nselText\(t\)[^\n]*\n/) || [""])[0];
  const e = x => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const nt = src ? new Function("esc", src + "return nselText;")(e) : () => "";
  ok(/<span class="nw">18-105mm<\/span>/.test(nt("Canon EF-S 18-105mm f/4 · Similar")) && /<span class="nw">24–70<\/span>/.test(nt("Zeiss 24–70 T2.9")), "picker: a focal range is kept whole (nowrap) where the words wrap");
  ok(!/class="nw"/.test(nt("ARRI Alexa Mini LF")) && /ns-b">Similar</.test(nt("A 18-105mm · Similar")), "picker: other names unchanged, the part after · still its own"); }
// --- a form of the largest size taken, deleted, leaves none of its pieces in the account
(async () => {
  const st = {}, L = { getItem: k => st[k] ?? null, setItem: (k, v) => { st[k] = String(v); }, removeItem: k => { delete st[k]; } }, win = Object.create(global.window); win.AC_CONFIG = { firebase: {} };
  const A = new Function("localStorage", "indexedDB", "window", "document", "setTimeout", "clearTimeout", "setInterval", js + `
;return { app, rfDropLater, rfB64, RF_PART, RF_MAX_BYTES, RF_MAXP, set: (f, u) => { FCOL = f; COL = f ? {} : null; rfUid = u; } };`)(L, undefined, win, Object.create(global.document), () => 0, () => {}, () => 0);
  const parts = Math.ceil(Math.ceil(A.RF_MAX_BYTES / 3) * 4 / A.RF_PART), del = new Set();
  A.set({ doc: id => ({ delete: () => { del.add(id); return Promise.resolve(); } }) }, "U1"); A.app.productions.length = 0;
  A.rfDropLater([{ id: "big", parts }], 0); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  ok(parts > 50 && A.RF_MAXP >= parts && del.size === parts && del.has("big_" + (parts - 1)) && !del.has("big_" + parts), `forms: a ${A.RF_MAX_BYTES / 1e6} MB form (${parts} pieces) deleted: every piece goes, from one size limit (RF_MAX_BYTES) and RF_PART`);
  ok(!/Math\.min\(50,/.test(js) && /file\.size > RF_MAX_BYTES/.test(js) && !/file\.size > 12e6/.test(js), "forms: the size limit and the pieces' limit are written once (RF_MAX_BYTES, RF_MAXP)");
})();
{ // the header's icons and the bars' icon buttons: the accent, or in light Color lab's darker ink of a very light accent (ACC Boss 29.12: yellow 1.3:1)
  const T = builtHtml;
  ok(/--sec-ink:\$\{labInk\(x\.h, x\.s, l\)\}\$\{I\};--ico-ink:\$\{labInk\(x\.h, x\.s, l\)\}\$\{I\};/.test(T) && /\$\{dk \? "" : `--sec-ink:/.test(T), "icons: Color lab gives light accents a darker ink for icons, in light only");
  ok(/\.ph-stack \.ph-back \{[^}]*color: var\(--ico-ink, var\(--accent\)\);/.test(T) && /\.ph-forms \{ position: relative; color: var\(--ico-ink, var\(--accent\)\); \}/.test(T) && /\.ph-camb \{ position: relative; color: var\(--ico-ink, var\(--accent\)\); \}/.test(T), "icons: back, camera and forms in the header take the icon ink");
  ok(/:root :is\(\.lt-ico, \.search-row > \.btn\.icon-btn\):not\(\.primary\):not\(\[aria-pressed="true"\]\) \{[^}]*color: var\(--ico-ink, var\(--accent\)\); \}/.test(T) && !/[{;]\s*--ico-ink\s*:/.test(T.split("<style>")[1].split("</style>")[0]), "icons: the bars' icon buttons too; the app's own palettes keep the plain accent"); }
{ // the Control room's Select all / Unselect all: side by side, each on a row of its own where they don't fit (Build 29.12: they wrapped at 320 x1.5)
  ok(/\.room-selbtns \{ display: flex; flex-wrap: wrap;/.test(builtHtml) && /\.room-selbtns \.btn \{ flex: 1 1 0; min-width: max-content; \}/.test(builtHtml), "Control room: the select buttons never wrap their words"); }
{ // the Media calculator's Compare (Ofir 31.12, via ACC Boss): a button from 2 cameras up, under "+ Add camera to compare"; a page of its own
  const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { app, ITEM, viewMedia, viewMcCmp, mcCmpCams, mcCmpBtn, mcKeys, mcCur, houseById, newProduction, setQty, copyProduction, render, nbWords };")(); global.localStorage = LS0;
  const f = (n, h) => [...R.ITEM.keys()].find(k => R.ITEM.get(k).it.name === n && (!h || k.startsWith(h)));
  const free = list => { R.app.settings.mcList = "none"; R.app.mcP = null; R.app.settings.mcFree = { any: list.map(([n, h]) => ({ id: n ? f(n, h) : "", rec: {}, n: 2 })) }; return R.mcCur(); };
  let p = free([["ARRI Alexa 35", "utopia"]]), v = R.viewMedia(p, null, true);
  ok(!/mc-cmp-go/.test(v), "Compare: one camera, no Compare button");
  p = free([["ARRI Alexa 35", "utopia"], [""]]); v = R.viewMedia(p, null, true);
  ok(!/mc-cmp-go/.test(v), "Compare: a card with no camera chosen yet isn't a camera: still no button");
  p = free([["ARRI Alexa 35", "utopia"], ["Sony Venice 2 Digital Motion Picture Camera (8K)", "utopia"]]); v = R.viewMedia(p, null, true);
  ok(/data-act="mc-add"[^]*?<\/button><button type="button" class="btn mc-cmp-go" data-act="mc-cmp">[^]*?<span>Compare<\/span><\/button><\/section>$/.test(v) && /data-free="1"/.test(v), "Compare: two cameras, the Compare button last, right under Add camera to compare");
  let C = R.mcCmpCams(p, true), pg;
  R.app.view = "mccmp"; pg = R.viewMcCmp();
  const order = [...pg.matchAll(/<span class="bb-l">([^<]+)<\/span>/g)].map(m => m[1]).join(" | ");
  ok(order === "Codec | Color sampling | Sensor coverage | File resolution | Frame rate | Bit rate | Data per hour | Media | Cards | Per card | Total", `Compare: the rows in the calculator card's order and words, Data per hour after Bit rate (Ofir 1.1) (${order})`);
  ok(/<h2>Compare<\/h2>/.test(pg) && /class="pg-sub">2 cameras</.test(pg) && /data-act="back"/.test(pg) && (pg.match(/data-act="mcc-go" data-k="free\d"/g) || []).length === 4, "Compare: the app's page head (back arrow, Compare, 2 cameras), and each camera's name goes back to its card");
  ok(C[0].per === "26 min" && C[0].total === "53 min" && C[0].size === "1TB" && C[1].size === "1TB" && C[0].gbh === "2,090 GB" && /4,644 Mbps/.test(C[0].mbps), `Compare: the figures are the card's (Alexa 35 ${C[0].per} on ${C[0].size}, ${C[0].total} in all, ${C[0].gbh} an hour)`);
  ok(!/different sizes/.test(pg) && !/Swipe sideways/.test(pg), "Compare: a Codex 1TB and an AXS 1TB show as one size: no sizes line (and no swipe line with 2)");
  p = free([["ARRI Alexa 35", "utopia"], ["ARRI Alexa 35", "utopia"], ["RED Epic-W Helium 8K", "utopia"], ["RED Komodo", "different"]]); pg = R.viewMcCmp();
  ok(/different sizes, so compare Data per hour/.test(pg) && /Swipe sideways for the others/.test(pg) && /class="pg-sub">4 cameras</.test(pg), "Compare: cards of different sizes shown: the line points to Data per hour; 4 cameras swipe");
  ok(/<span class="nw">Epic-W<\/span>/.test(pg) && /\d\u00a0min/.test(pg), "Compare: a hyphenated word and a figure with its unit are kept whole");
  // a list with a 2nd unit: both units' cameras, each column says its unit
  const M = R.newProduction({ name: "Summer Ad", houseId: "utopia" }); R.app.productions.push(M); R.setQty(M, f("ARRI Alexa 35", "utopia"), 2); R.setQty(M, f("ARRI Alexa Mini LF", "utopia"), 1);
  const U = R.newProduction({ name: "Summer Ad", houseId: "utopia" }); R.app.productions.push(U); U.mainOf = M.id; M.unit2 = U.id; R.setQty(U, f("Sony PXW-FX6", "utopia"), 1);
  R.app.settings.mcList = M.id; C = R.mcCmpCams(R.mcCur(), false); pg = R.viewMcCmp();
  ok(C.map(c => c.unit).join() === "Main Unit,Main Unit,2nd Unit" && /× 2<\/small>/.test(pg) && /data-k="u2~utopia:sony-pxw-fx6"/.test(pg), `Compare: a 2nd unit's camera is in, each column with its unit (${C.map(c => c.unit + " " + c.name).join(", ")})`);
  ok(/mc-cmp-go/.test(R.viewMedia(R.mcCur(), null, false)) && /data-free="0"/.test(R.viewMedia(R.mcCur(), null, false)), "Compare: the button on a list's cameras too");
  // never an empty page: under 2 cameras, Compare shows the calculator
  free([["ARRI Alexa 35", "utopia"]]); R.app.view = "mccmp"; let thrown = ""; try { R.render(); } catch (e) { thrown = e.message; }
  ok(R.app.view === "mcalc", `Compare: with fewer than 2 cameras the calculator shows, never an empty page (${R.app.view}${thrown ? ", " + thrown : ""})`); }
{ // back through the app's history (Ofir 31.12): the browser doesn't put the page at the top after the phone's back; histPop scrolls again once
  // the page's menus are made (the List picker grew 17px after the first scroll); a camera's name scrolls to its card after that
  ok(/history\.scrollRestoration = "manual"/.test(builtHtml) && /queueMicrotask\(\(\) => \{ if \(app\.view === s\.view\) window\.scrollTo\(0, s\.scroll \|\| 0\); \}\)/.test(builtHtml), "back: the app restores the page's place itself, after its menus are made");
  ok(/case "mcc-go": \{ const k = b\.dataset\.k; histPop\(\);[^\n]*queueMicrotask\(go\)/.test(builtHtml) && /case "mc-cmp": if \(p\) \{[^\n]*app\.view = "mccmp"; render\(\); window\.scrollTo\(0, 0\);/.test(builtHtml), "Compare: opens through render (its place kept by the history), its names go back through histPop"); }
{ // the queued fixes (Design 31.12): the sheets' × a 44px touch area; Find a lens's table never crowds or cuts its lines with large text
  const T = builtHtml;
  ok(/\.cs-x \{ flex: none; width: 44px; height: 44px; margin: -10px -10px -10px 0;/.test(T), "sheets: the × is 44 x 44, in the same place");
  ok(/\.cmp td \{[^}]*line-height: max\(16px, 1\.2em\);/.test(T) && /\.fcmp td \.cv \{ -webkit-line-clamp: unset; overflow: visible; \}/.test(T), "Find a lens's table: lines grow with large text (16px at normal), no cell cut at 2 lines");
  ok(/\.mcmp td \.cv \{ display: block; -webkit-line-clamp: none; overflow: visible;/.test(T) && /\.btn\.mc-cmp-go \{[^}]*width: 100%;/.test(T), "Compare: its table's cells grow with their text; its button as wide as the cards"); }
{ // Compare, round 2 (Ofir 1.1, B): rows fold and, with the pencil, move; both kept in his settings for every comparison
  const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { app, ITEM, viewMcCmp, mcCur, mccOrder, mccMove, mccShut, MCC_ROWS };")(); global.localStorage = LS0;
  const f = (n, h) => [...R.ITEM.keys()].find(k => R.ITEM.get(k).it.name === n && (!h || k.startsWith(h)));
  R.app.settings.mcList = "none"; R.app.mcP = null; R.app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["Sony PXW-FX6", "utopia"], ["RED Komodo", "different"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) };
  R.app.view = "mccmp"; const rows = pg => [...pg.matchAll(/<tbody class="rg( shut)?" data-k="(\w+)">/g)].map(m => m[2] + (m[1] ? "-" : "")).join();
  delete R.app.settings.mccOrder; delete R.app.settings.mccShut; let pg = R.viewMcCmp();
  ok(rows(pg) === R.MCC_ROWS.join() && !/mcc-reset/.test(pg) && !/data-drag="mcc"/.test(pg) && /data-act="mcc-edit" aria-pressed="false"/.test(pg), "Compare: someone with nothing saved: the card's order, all open, no grips, no way back to show");
  ok(/<tbody class="rg" data-k="per"><tr class="band sec">/.test(pg) && /<td class="big"><div class="fx"><div>(<span class="cv">|<span class="na">)/.test(pg) && (pg.match(/<td class="big">/g) || []).length === 6, "Compare: Per card and Total keep the accent bar and their large figures; a cell's words fold in .fx");
  R.app.settings.mccOrder = ["total", "bogus", "codec", "codec", "per"]; R.app.settings.mccShut = ["cs", "nope"];
  ok(R.mccOrder().join() === "total,codec,cs,sensor,file,fps,mbps,gbh,media,cards,per" && R.mccShut().size === 1, `Compare: a saved order with unknown and missing rows: unknown dropped, each missing row in its own place (${R.mccOrder()})`);
  pg = R.viewMcCmp();
  ok(rows(pg).startsWith("total,codec,cs-,sensor") && /data-act="mcc-reset">Back to the calculator's order</.test(pg), "Compare: his order and folded rows drawn; the way back shows once the order is changed");
  ok(R.mccMove("gbh", "total", false) && R.app.settings.mccOrder[0] === "gbh" && !R.mccMove("gbh", "total", false) && !R.mccMove("gbh", "nothing", true), "Compare: a move goes in the settings; moving to where it already is, or next to a row that isn't there, does nothing");
  R.app.editCmp = true; pg = R.viewMcCmp();
  ok((pg.match(/<button class="handle mcc-grip" type="button" data-drag="mcc" data-act="mcc-grip" data-id="\w+" data-label="[^"]+"/g) || []).length === 11 && /class="btn icon-btn lt-ico primary cb-ed" type="button" data-act="mcc-edit" aria-pressed="true"/.test(pg) && /table class="cmp fcmp mcmp mcx gon"/.test(pg),
    "Compare: the pencil shows a grip on every row, its ✓ the primary button as the Camera List's Done; off, the pencil is the same bare tool as Add Gear's");
  R.app.editCmp = false; }
{ // its code: the app's own drag (the grip's kind "mcc"), fold with no redraw and the bar kept in place, edit mode ends on leaving
  const T = builtHtml;
  ok(/if \(drag\.kind === "mcc"\) \{   \/\/ Compare's rows/.test(T) && /k === "mcc" \? hd\.closest\("tbody"\)/.test(T) && /tb\.classList\.add\("mcc-drag"\)/.test(T) && /\} else if \(kind === "mcc"\) \{\s*if \(mccMove\(id, t\.ref, t\.after\)\)/.test(T), "Compare: rows move through the app's drag code, folding to their bars while one is held");
  ok(/case "mcc-fold": mccFold\(b\); break;/.test(T) && /function mccFold\(b\) \{[^]*?holdHeight\(d\)/.test(T) && /case "mcc-edit": edToggle\("editCmp"\); break;/.test(T) && /if \(app\.view !== "mccmp"\) app\.editCmp = false;/.test(T), "Compare: a fold keeps its bar in place (room held at the page's end); the pencil is edToggle; leaving the page ends it");
  ok(/case "mcc-reset": delete app\.settings\.mccOrder; touchSettings\(\);/.test(T), "Compare: the way back restores the order only, folded rows stay");
  ok(/\.cmp\.mcx \.bb-l \{ min-width: 0; padding-inline-end: 36px;/.test(T) && /\.cmp\.mcx\.gon \.bb-l \{ padding-inline-end: 0; \}/.test(T) && /\.cmp\.mcx \.mcc-grip \{ width: 44px;/.test(T), "Compare: a title keeps the same room with and without the grip (44 = 8 + 36), so the pencil never wraps it"); }
{ // Compare: moving a row or turning the pencil on redraws the table swiped where it was (Design 1.1)
  ok(/sl = w0 \? w0\.scrollLeft : 0; v\.innerHTML = viewMcCmp\(\); mccFit\(\); const w1 = sl && document\.querySelector\("\.mc-cmp \.cmp-wrap"\); if \(w1\) w1\.scrollLeft = sl;/.test(builtHtml), "Compare: a redraw keeps the table's sideways place"); }
{ // Compare's camera heading (Ofir 1.1, option 2; 2.1, 3a): number, quiet maker, the short model larger; the slim line that stays, drawn the same way
  const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { app, ITEM, viewMcCmp };")(); global.localStorage = LS0;
  const f = (n, h) => [...R.ITEM.keys()].find(k => R.ITEM.get(k).it.name === n && (!h || k.startsWith(h)));
  R.app.settings.mcList = "none"; R.app.mcP = null; R.app.settings.mcFree = { any: [["ARRI Alexa 35", "utopia"], ["Blackmagic Design Pyxis 6K Cinema Box Camera (Leica L)"]].map(([n, h]) => ({ id: f(n, h), rec: {}, n: 2 })) };
  R.app.view = "mccmp"; const pg = R.viewMcCmp(), th = pg.split("<thead>")[1].split("</thead>")[0], pin = pg.split('<div class="mcx-pin" aria-hidden="true">')[1] || "", T0 = builtHtml;
  ok(/<span class="hl"><i class="hn">1<\/i><span class="mm">ARRI<\/span><\/span><span class="md">Alexa 35<\/span>/.test(th) && /<i class="hn">2<\/i><span class="mm">Blackmagic<\/span><\/span><span class="md">Pyxis 6K<\/span>/.test(th), "Compare heading: the number, the maker (the catalog's brand, or its first word), the short model");
  ok(/<i class="hn">1<\/i><span class="mp"><span class="pm">ARRI<\/span> <b>Alexa 35<\/b><\/span>/.test(pin) && /<span class="pm">Blackmagic<\/span> <b>Pyxis 6K<\/b>/.test(pin) && (pin.match(/tabindex="-1"/g) || []).length === 2 && (pin.match(/data-act="mcc-go"/g) || []).length === 2,
    "Compare's slim line: the number, the maker quiet, the short model bold; a name goes back to its card; out of the keyboard's way (the heading has the same names)");
  ok(/aria-label="Camera 2: back to Blackmagic Design Pyxis 6K Cinema Box Camera \(Leica L\)'s card"/.test(th), "Compare heading: the aria-label says the whole catalog name");
  ok(/\.mcx-pin \.mc-go \.hn \{ float: inline-start;/.test(T0) && /\.mcx-pin \.mp \.pm \{ display: block;/.test(T0) && /\.mcx-pin \.mp b \{ display: block;/.test(T0), "Compare's slim line (3a): number and quiet maker on one line, the model under them");
  const T = builtHtml;
  ok(/\.mc-cmp \.mcx-pin \{ position: fixed; top: env\(safe-area-inset-top, 0px\); z-index: 6;/.test(T) && /\.mc-cmp:has\(\.mcc-drag\) \.mcx-pin \{ visibility: hidden;/.test(T) && /!t\.classList\.contains\("mcc-drag"\)\);/.test(T), "Compare's slim line: fixed under the top of the screen, under sheets, the toast and the drag label; gone while a row is held");
  ok(/\.mcx-pin \.mc-go \{[^}]*display: flex; flex-direction: column; justify-content: flex-start;/.test(T) && /\.mcx-pin-in \{ display: flex; align-items: stretch; \}/.test(T), "Compare's slim line: every cell one height, its text from the top (a button centres by itself)");
  ok(/function mccWords\(\) \{[^]*?t\.scrollWidth > t\.clientWidth \+ 1\) h\.classList\.add\("st"\)/.test(T) && /\.mc-cmp \.mc-go \.hl > :is\(\.mm, \.mp\) \{ overflow-wrap: normal; \}/.test(T), "Compare heading and line: the number beside the first line, on its own row only when a word can't fit beside it; no word broken");
  ok(/if \(el === w && Math\.abs\(pin\.scrollLeft - w\.scrollLeft\) > \.5\) pin\.scrollLeft = w\.scrollLeft; else if \(el === pin/.test(T), "Compare's slim line moves with the table's sideways swipe, both ways"); }
{ // Compare's short names (Ofir 1.1 / 2.1, 3a): a word stays only if without it you wouldn't know which camera it is; only on Compare
  const LS0 = global.localStorage, s0 = {}; global.localStorage = { getItem: k => s0[k] ?? null, setItem: (k, v) => { s0[k] = v; }, removeItem: k => { delete s0[k]; } };
  const R = new Function(builtHtml.split("<script>")[1].split("</script>")[0] + ";return { app, ITEM, hasRec, recKey, camShort, camNames, camMaker, viewMcCmp, newProduction, setQty, listText, csvText };")(); global.localStorage = LS0;
  const S = R.camShort;
  ok(S("Blackmagic Design Micro Cinema Camera") === "Blackmagic Micro Cinema Camera" && S("Canon EOS C300 Mark III Cinema Camera") === "Canon C300 Mark III" && S("Sony FX6 Full-Frame Cinema Camera") === "Sony FX6",
    "Compare names, 1: what the camera is and the maker's full name go (Micro Cinema Camera is the model, it stays)");
  ok(S("RED Komodo Monochrome 6K RF/EF/PL-Mount") === "RED Komodo Monochrome" && S("Blackmagic Design Pyxis 12K Cinema Box Camera L-Mount") === "Blackmagic Pyxis 12K" && S("Panasonic HC-X920 3MOS Ultrafine Full HD Camcorder (Pal)") === "Panasonic X920",
    "Compare names, 2: the mount in any spelling, the region and the bundle go");
  ok(S("Canon Cinema EOS C300 Mark II Camcorder") === "Canon C300 Mark II" && S("Panasonic Lumix DC-S1H") === "Panasonic S1H" && S("Sony PXW-FX6") === "Sony FX6" && S("Sony PXW FX6") === "Sony FX6",
    "Compare names, 3: a family or code prefix before a model code goes (EOS, Lumix, PXW-, DC-)");
  ok(S("RED Komodo 6K") === "RED Komodo" && S("Sony Venice 2 Digital Motion Picture Camera (8K)") === "Sony Venice 2 8K" && S("Blackmagic Design Pyxis 6K Cinema Box Camera (Leica L)") === "Blackmagic Pyxis 6K" && S("Blackmagic Design Ursa Mini Pro 4.6K G2") === "Blackmagic Ursa Mini Pro 4.6K G2",
    "Compare names, 4: the resolution stays only where the model comes in more than one (Venice 2, Pyxis, Ursa Mini Pro; not Komodo)");
  ok(S("ARRI Alexa Mini LF") === "ARRI Alexa Mini LF" && /Mark II$/.test(S("Canon Cinema EOS C300 Mark II Camcorder")) && /G2$/.test(S("Blackmagic Design Ursa Mini Pro 4.6K G2")) && /Monochrome$/.test(S("RED Komodo Monochrome 6K RF/EF/PL-Mount")) && S("Sony Rialto Camera Extension System For Sony Venice") === "Sony Rialto Camera Extension System For Sony Venice",
    "Compare names, 5: a generation and an edition that is another camera always stay; an item \"for\" another stays whole");
  const N = R.camNames([{ name: "RED Komodo 6K", rk: "komodo" }, { name: "RED Komodo", rk: "komodo-x" }, { name: "ARRI Alexa 35", rk: "alexa35" }, { name: "RED Komodo 6K", rk: "komodo" }]);
  ok(N[0] !== N[1] && N[0] === "RED Komodo 6K" && N[1] === "RED Komodo" && N[2] === "ARRI Alexa 35" && N[3] === N[0], `Compare names, rule 5: two different cameras that would share a name get the telling part back, those two only; the same camera twice keeps one name (${N.join(" | ")})`);
  const by = new Map(); for (const [, e] of R.ITEM) if (e.it && R.hasRec(e)) { const k = S(e.it.name).toLowerCase(); (by.get(k) || by.set(k, new Set()).get(k)).add(R.recKey(e.it.name)); }
  const clash = [...by].filter(([, v]) => v.size > 1).map(([k]) => k);
  ok(by.size > 150 && !clash.length, `Compare names: across the five catalogs no two different cameras share a short name (${by.size} names${clash.length ? "; " + clash.join(", ") : ""})`);
  ok(R.camMaker("Fuji X-T30 II", "Fujifilm / Fujinon") === "Fuji" && R.camMaker("Blackmagic Pyxis 6K", "Blackmagic Design") === "Blackmagic" && R.camMaker("PV-500 Evo 2U", "Generic") === "", "Compare names: the maker is the brand, its first word, or its short form; none when the name doesn't start with it");
  const p = R.newProduction({ name: "Names", houseId: "utopia" }); R.app.productions.push(p); R.app.pid = p.id;
  const id = [...R.ITEM.keys()].find(k => k.startsWith("utopia") && R.ITEM.get(k).it.name === "Blackmagic Design Ursa Mini Pro 12K PL-Mount"); R.setQty(p, id, 1);
  ok(!!id && (p.items[id].name == null || p.items[id].name === R.ITEM.get(id).it.name), "Compare names: the list line keeps the catalog name");
  ok(!!id && /Blackmagic Design Ursa Mini Pro 12K PL-Mount/.test(R.listText(p)) && /Blackmagic Design Ursa Mini Pro 12K PL-Mount/.test(R.csvText(p)), "Compare names: the text and CSV exports keep the whole catalog name");
}
{ // Compare (Ofir 2.1, 3a): with large text a column grows to its longest word, never broken; the slim line follows (layout_check's mccmp*long screens measure it)
  const T = builtHtml;
  ok(/function mccWide\(\) \{[^]*?Math\.max\(col, Math\.ceil\(w \+ 18\)\)[^]*?t\.style\.minWidth = wide \?[^]*?if \(wide\) mccPin\(\);/.test(T) && /function mccWords\(\) \{\s+if \(typeof document === "undefined" \|\| !document\.querySelectorAll\) return;\s+mccWide\(\);/.test(T),
    "Compare: a column as wide as its longest word when one wouldn't fit, measured after every drawing and resize; the slim line takes the new widths");
}
