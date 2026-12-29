// The keyboard check (Ofir 28.12: the keyboard never opens by itself, only on a tap on a writing field). In a real browser as a
// touch phone, it opens every screen of tools/layout_check.js (its SCREENS, read from that file) and taps every button on the main
// pages, one by one, and finds no text field holding the cursor after any of them. It also checks the other side: a tap on a
// text field still puts the cursor there, Save with an empty name says so by the field without the keyboard, and with a mouse
// code still focuses as before. The central way is in src/app/js/01-core.js ("the keyboard never opens by itself").
// Usage:  node tools/keyboard_check.js [src/build/ac-cam-list.html]      needs playwright-core and Chrome or Edge (CHROME=path)
const path = require("path"), fs = require("fs");
let chromium; try { ({ chromium } = require("playwright-core")); } catch (e) { console.error("playwright-core is not installed: npm i playwright-core (or set NODE_PATH)"); process.exit(2); }
const ROOT = path.join(__dirname, "..");
const PAGE = path.resolve(process.argv[2] || path.join(ROOT, "src/build/ac-cam-list.html"));
const BROWSERS = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
const exe = BROWSERS.find(p => { try { return fs.existsSync(p); } catch (e) { return false; } });
if (!exe) { console.error("no Chrome or Edge found (set CHROME)"); process.exit(2); }
const lc = fs.readFileSync(path.join(__dirname, "layout_check.js"), "utf8");
const SCREENS = new Function("return " + lc.slice(lc.indexOf("const SCREENS = {") + "const SCREENS = ".length, lc.indexOf("\n};", lc.indexOf("const SCREENS = {")) + 2))();
// the pages whose buttons are all tapped, and the buttons left out: they leave the page (print, share, files, sign-in) or delete
const PAGES = {
  home: `app.view = "home"; render();`, form: `app.formFor = null; app.view = "form"; render();`,
  addgear: `app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; render();`,
  addedit: `app.pid = P.id; app.view = "production"; app.tab = "add"; app.cat = "all"; app.editCat = true; render();`,
  camlist: `app.pid = P.id; app.view = "production"; app.tab = "list"; render();`,
  media: `app.pid = P.id; app.view = "production"; app.tab = "media"; render();`,
  tools: `app.view = "tools"; render();`, settings: `app.view = "settings"; render();`, notes: `app.pid = P.id; app.view = "notes"; render();`,
  prep: `app.pid = P.id; app.view = "prep"; render();`, cams: `app.pid = P.id; app.view = "cams"; render();`, lensfind: `app.view = "lensfind"; render();`,
  mcalc: `app.view = "mcalc"; render();`, favs: `app.view = "favs"; render();`, help: `app.view = "help"; render();`,
};
const SKIP = /print|share|send|export|pdf|word|docx|csv|download|apk|sign|auth|google|mail|delete|del-|remove|reset|wipe|clear|logout|install|reload|open-url|link|copy-app/i;
const SETUP = `app.settings.welcomed = true; closeModal();
  const H = DATA.rental_houses.find(h => h.id === "utopia"); var P = newProduction({ name: "בדיקת מקלדת", houseId: "utopia" }); P.byCat = true;
  app.productions.push(P); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 60 === 0).forEach(it => setQty(P, it.id, 1)); window.KP = P;`;
const FOCUSED = `(() => { const a = document.activeElement; const t = !!a && (a.tagName === "TEXTAREA" || a.isContentEditable || (a.tagName === "INPUT" && !/^(button|submit|reset|checkbox|radio|range|color|file|hidden|image)$/i.test(a.type || "")));
  return t ? (a.id || a.name || a.className || a.tagName) : ""; })()`;

(async () => {
  const b = await chromium.launch({ executablePath: exe }), fails = [];
  const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails.push(m); };
  // the app's start; if it never comes, what the page said on the way (its errors, its encoding) goes into the failure
  const ready = async (pg, errs) => {
    const seen = errs || []; if (!errs) pg.on("pageerror", e => seen.push(e.message));
    try { await pg.waitForFunction(() => typeof app !== "undefined" && typeof render === "function", null, { timeout: 30000 }); }
    catch (e) { const cs = await pg.evaluate(() => document.characterSet).catch(() => "?"); throw new Error(`the app didn't start in 30 s (page encoding ${cs}); page errors: ${seen.length ? seen.join(" | ") : "none"}`); }
  };
  const open = async touch => {
    const ctx = await b.newContext(touch ? { viewport: { width: 400, height: 820 }, isMobile: true, hasTouch: true } : { viewport: { width: 1000, height: 820 } });
    const pg = await ctx.newPage(), errs = []; pg.on("pageerror", e => errs.push(e.message));
    pg.on("dialog", d => d.dismiss().catch(() => {}));
    await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg, errs); await pg.evaluate(SETUP);
    return { pg, ctx, errs };
  };
  try {
    { const { pg, ctx } = await open(true);
      ok(await pg.evaluate(() => matchMedia("(pointer: coarse)").matches && HTMLElement.prototype.focus.kbGuard === true), "a touch phone here, and the central way is in place");
      // 1. every layout_check screen, set up by code as layout_check does it (a fresh page each): no text field has the cursor
      const bad = [];
      for (const [name, setup] of Object.entries(SCREENS)) {
        await pg.goto("file:///" + PAGE.replace(/\\/g, "/")); await ready(pg);
        const f = await pg.evaluate(async ({ setup, FOCUSED }) => { try { app.settings.welcomed = true; closeModal();
          const H = DATA.rental_houses.find(h => h.id === "utopia"), P = newProduction({ name: "שמש של חורף בגליל העליון - פרק הפיילוט", houseId: "utopia" }); P.byCat = true;
          app.productions.push(P); H.categories.flatMap(c => c.subcategories.flatMap(s => s.items)).filter((x, i) => i % 60 === 0).forEach(it => setQty(P, it.id, 1));
          eval(setup); } catch (e) { return "error " + e.message; } await new Promise(r => setTimeout(r, 120)); return eval(FOCUSED); }, { setup, FOCUSED });
        if (f) bad.push(name + ": " + f);
      }
      ok(!bad.length, `${Object.keys(SCREENS).length} screens opened, no text field focused` + (bad.length ? ": " + bad.join("; ") : ""));
      await ctx.close(); }
    // 2. every button on the main pages, tapped as a finger does
    { const { pg, ctx, errs } = await open(true); let taps = 0; const bad = [];
      for (const [name, setup] of Object.entries(PAGES)) {
        const go = () => pg.evaluate(({ setup }) => { closeModal(); const P = window.KP; if (!app.productions.includes(P)) app.productions.push(P); app.editing = null; app.editCat = false; eval(setup); window.scrollTo(0, 0); }, { setup });
        await go();
        // one button of each kind (an item's +, a category chip...): the same act does the same thing on every row
        const acts = await pg.evaluate(SKIP => { const seen = new Set(); return [...document.querySelectorAll("button[data-act], [role=button][data-act]")].filter(x => x.getBoundingClientRect().width && !new RegExp(SKIP, "i").test(x.dataset.act))
          .map((x, i) => seen.has(x.dataset.act) ? -1 : (seen.add(x.dataset.act), i)).filter(i => i >= 0); }, SKIP.source);
        const t0 = Date.now(); let dirty = false;
        for (const i of acts) {
          if (dirty) await go();
          const at = await pg.evaluate(({ i, SKIP }) => { const x = [...document.querySelectorAll("button[data-act], [role=button][data-act]")].filter(x => x.getBoundingClientRect().width && !new RegExp(SKIP, "i").test(x.dataset.act))[i];
            if (!x) return null; x.scrollIntoView({ block: "center" }); const r = x.getBoundingClientRect(); return { act: x.dataset.act, x: r.left + r.width / 2, y: r.top + r.height / 2, view: app.view, tab: app.tab }; }, { i, SKIP: SKIP.source });
          if (!at || at.y < 0 || at.y > 820) { dirty = true; continue; }
          await pg.touchscreen.tap(at.x, at.y); taps++; await pg.waitForTimeout(120);
          const f = await pg.evaluate(FOCUSED); if (f) bad.push(`${name} › ${at.act}: ${f}`);
          // a sheet it opened: one button of each kind in it, each from a fresh start (Add item, Move, a folder, a note)
          const inner = await pg.evaluate(SKIP => { const m = document.getElementById("modal"); if (!m) return []; const seen = new Set();
            return [...m.querySelectorAll("button[data-act]")].filter(x => x.getBoundingClientRect().width && !new RegExp(SKIP + "|modal-close", "i").test(x.dataset.act)).map((x, j) => seen.has(x.dataset.act) ? -1 : (seen.add(x.dataset.act), j)).filter(j => j >= 0); }, SKIP.source);
          for (const j of inner) {
            await go(); const a2 = await pg.evaluate(({ i, SKIP }) => { const x = [...document.querySelectorAll("button[data-act], [role=button][data-act]")].filter(x => x.getBoundingClientRect().width && !new RegExp(SKIP, "i").test(x.dataset.act))[i];
              if (!x) return null; x.scrollIntoView({ block: "center" }); const r = x.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, { i, SKIP: SKIP.source });
            if (!a2) continue; await pg.touchscreen.tap(a2.x, a2.y); await pg.waitForTimeout(120);
            const a3 = await pg.evaluate(({ j, SKIP }) => { const m = document.getElementById("modal"); if (!m) return null; const x = [...m.querySelectorAll("button[data-act]")].filter(x => x.getBoundingClientRect().width && !new RegExp(SKIP + "|modal-close", "i").test(x.dataset.act))[j];
              if (!x) return null; x.scrollIntoView({ block: "center" }); const r = x.getBoundingClientRect(); return { act: x.dataset.act, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, { j, SKIP: SKIP.source });
            if (!a3 || a3.y < 0 || a3.y > 820) continue;
            await pg.touchscreen.tap(a3.x, a3.y); taps++; await pg.waitForTimeout(120);
            const f2 = await pg.evaluate(FOCUSED); if (f2) bad.push(`${name} › ${at.act} › ${a3.act}: ${f2}`);
          }
          if (inner.length) { dirty = true; continue; }
          dirty = await pg.evaluate(({ v, t }) => !!document.getElementById("modal") || app.view !== v || app.tab !== t || !!document.activeElement && document.activeElement !== document.body, { v: at.view, t: at.tab });
        }
        console.log(`  ${name}: ${acts.length} buttons, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
      ok(taps > 100 && !bad.length, `${taps} buttons tapped on ${Object.keys(PAGES).length} pages, none left a text field focused` + (bad.length ? ": " + bad.slice(0, 15).join("; ") : ""));
      ok(!errs.length, "no script error while tapping" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
      await ctx.close(); }
    // 3. the other side: a tap on a field writes, Save empty says so, the mouse is as before
    { const { pg, ctx, errs } = await open(true);
      await pg.evaluate(() => { closeModal(); app.formFor = null; app.view = "form"; render(); });
      await pg.tap("#f-name"); ok(await pg.evaluate(() => document.activeElement && document.activeElement.id === "f-name"), "a tap on a text field puts the cursor there");
      await pg.evaluate(() => { document.activeElement.blur(); closeModal(); const p = window.KP; app.pid = p.id; app.view = "production"; app.tab = "add"; app.cat = "all"; render(); });
      await pg.tap("#q"); ok(await pg.evaluate(() => document.activeElement && document.activeElement.id === "q"), "the search field takes the cursor from one tap");
      await pg.evaluate(() => { document.activeElement.blur(); closeModal(); app.formFor = null; app.view = "form"; render(); document.getElementById("f-name").value = ""; });
      const save = await pg.$("#prodForm [type=submit], #prodForm .btn.primary");
      const ys = () => pg.evaluate(() => [...document.querySelectorAll("#prodForm label, #prodForm .btn")].map(x => Math.round(x.getBoundingClientRect().top + scrollY)).join());
      if (save) { const y0 = await ys(); await save.tap(); await pg.waitForTimeout(400);
        ok(y0 === await ys(), "the message moves nothing on the form (nothing jumps)");
        ok(!(await pg.evaluate(FOCUSED)) && await pg.evaluate(() => !!document.querySelector("#prodForm .kb-on") && document.getElementById("f-name").getAttribute("aria-invalid") === "true"), "Save with no name: the message by the field, no keyboard"); }
      else ok(false, "the new production form's Save button was found");
      ok(!errs.length, "no script error on tap-to-write and Save empty" + (errs.length ? ": " + errs.slice(0, 2).join(" | ") : ""));   // the browser's own required check once called itself without end (28.12)
      await ctx.close(); }
    { const { pg, ctx } = await open(false);
      const f = await pg.evaluate(() => { app.formFor = null; app.view = "form"; render(); document.getElementById("f-name").focus(); return document.activeElement && document.activeElement.id; });
      ok(f === "f-name", "with a mouse and a keyboard, code still focuses a field as before");
      await ctx.close(); }
  } finally { await b.close(); }
  console.log(fails.length ? `keyboard check: ${fails.length} failed` : "keyboard check: all clear"); process.exit(fails.length ? 1 : 0);
})();
