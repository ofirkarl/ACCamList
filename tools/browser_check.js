// The browser check (launch audit B6, 20.12): the published site as a phone gets it, in a real Chrome, before it is published.
// It makes the site from the built page (tools/build.py, into a temporary folder), serves it, and checks:
//   1. the page opens with no script error and nothing blocked by its Content-Security-Policy;
//   2. the catalog (catalog-<hash>.js) is there, every rental house in it;
//   3. the service worker keeps the page, the catalog and the PDF helpers, so it opens offline;
//   4. a list builds as PDF and as Word, and Import reads a Word file and a PDF;
//   5. offline, the page opens from the phone's copy and builds a PDF and a Word file.
// Firebase and Google sign-in are cut off here (no accounts made by a check); the page still opens without them.
// Usage:  node tools/browser_check.js [src/build/ac-cam-list.html]      needs playwright-core and Chrome or Edge (CHROME=path)
// The "Site" GitHub Action runs it through src/app/build.sh; a failure stops the publish.
const path = require("path"), fs = require("fs"), os = require("os"), http = require("http"), { execFileSync } = require("child_process");
let chromium; try { ({ chromium } = require("playwright-core")); } catch (e) { console.error("playwright-core is not installed: npm i playwright-core (or set NODE_PATH)"); process.exit(2); }
const ROOT = path.join(__dirname, "..");
const PAGE = path.resolve(process.argv[2] || path.join(ROOT, "src/build/ac-cam-list.html"));
const BROWSERS = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
const exe = BROWSERS.find(p => { try { return fs.existsSync(p); } catch (e) { return false; } });
if (!exe) { console.error("no Chrome or Edge found (set CHROME)"); process.exit(2); }

// the site, as tools/build.py makes it, with the files it is served with
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), "accam-site-"));
execFileSync(process.platform === "win32" ? "python" : "python3", [path.join(ROOT, "tools/build.py"), PAGE, OUT, "check"], { stdio: "inherit" });
for (const f of ["config.js", "manifest.webmanifest"]) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of ["icons", "lib"]) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(OUT, p); if (!f.startsWith(OUT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});

(async () => {
  await new Promise(res => server.listen(0, "127.0.0.1", res));
  const base = `http://127.0.0.1:${server.address().port}/`, fails = [];
  const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails.push(m); };
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 860 }, isMobile: true, hasTouch: true, serviceWorkers: "allow" });
    // no Firebase, no Google sign-in, no reCAPTCHA (App Check): nothing is made in the real project by a check
    await ctx.route(/^https:\/\/([a-z0-9-]+\.googleapis\.com|apis\.google\.com|[a-z0-9-]+\.firebaseapp\.com|www\.gstatic\.com\/(firebasejs|recaptcha)|www\.google\.com\/recaptcha)\//, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    page.on("console", m => { if (m.type() === "error" && /Content Security Policy|Refused to/.test(m.text())) errors.push("CSP: " + m.text()); });
    await page.addInitScript(() => { window.__csp = []; document.addEventListener("securitypolicyviolation", e => window.__csp.push(e.violatedDirective + " " + e.blockedURI)); });
    await page.goto(base, { waitUntil: "load" });
    await page.waitForFunction(() => typeof app !== "undefined" && document.querySelector(".app") && document.querySelector(".app").innerText.length > 20, null, { timeout: 30000 });
    const r = await page.evaluate(async () => {
      const out = { houses: (window.AC_DATA && window.AC_DATA.rental_houses || []).length, items: typeof ITEM !== "undefined" ? ITEM.size : 0, csp: window.__csp.slice() };
      const reg = await navigator.serviceWorker.ready; out.sw = !!reg.active;
      await new Promise(r => setTimeout(r, 1500));
      const keys = await caches.keys(), shell = keys.find(k => /^accam-(?!libs|share)/.test(k)), libs = keys.find(k => /^accam-libs/.test(k));
      out.shell = shell ? (await (await caches.open(shell)).keys()).map(q => new URL(q.url).pathname) : [];
      out.libs = libs ? (await (await caches.open(libs)).keys()).map(q => q.url) : [];
      const h = HOUSES.find(x => x.id === "utopia") || HOUSES[0], p = newProduction({ name: "בדיקה", houseId: h.id });
      [...ITEM.keys()].filter(k => ITEM.get(k).h === h).slice(0, 12).forEach(id => setQty(p, id, 1));
      try { const b = await getFile(p, "pdf"); out.pdf = b ? b.size : 0; } catch (e) { out.pdfErr = String(e); }
      try { const b = await getFile(p, "docx"); out.docx = b ? b.size : 0; } catch (e) { out.docxErr = String(e); }
      // Import a list reads a Word file (jszip) and a PDF (pdf.js and its worker, from cdnjs): the files just made, read back
      try { const b = await getFile(p, "docx"); out.impDocx = (await impFileText(new File([b], "list.docx", { type: b.type }))).length; } catch (e) { out.impDocxErr = String(e); }
      try { const J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error("no jspdf"); const d = new J(); d.text("2 ARRI Alexa Mini LF", 10, 10); d.text("1 Sachtler Flowtech 75", 10, 20);
        out.impPdf = (await impFileText(new File([d.output("blob")], "list.pdf", { type: "application/pdf" }))).length; } catch (e) { out.impPdfErr = String(e); }   // a PDF with text (the app's own is a picture)
      out.csp = window.__csp.slice();
      return out;
    });
    // as the Android app opens it (its referrer and ?apk=): the start runs to the end, and a newer version is offered (Ofir's phone, 25.12: only there it stopped)
    {
      const actx = await browser.newContext({ viewport: { width: 400, height: 860 }, isMobile: true, hasTouch: true, serviceWorkers: "block" }), ap = await actx.newPage(), aerr = [];
      await actx.route(/^https:\/\/([a-z0-9-]+\.googleapis\.com|apis\.google\.com|[a-z0-9-]+\.firebaseapp\.com|www\.gstatic\.com\/(firebasejs|recaptcha)|www\.google\.com\/recaptcha)\//, r => r.abort());
      await actx.route(/^https:\/\/api\.github\.com\//, r => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"tag_name":"send-app-9999"}' }));
      ap.on("pageerror", e => aerr.push(String(e)));
      await ap.addInitScript(() => { Object.defineProperty(Document.prototype, "referrer", { get: () => "android-app://com.ofirkarl.accamlist.send/" }); });
      await ap.goto(base + "?apk=21", { waitUntil: "load" });
      // asked again and again from here: the page's CSP stops waitForFunction's own polling (no eval)
      const until = async (fn, ms) => { for (const end = Date.now() + ms; ;) { const v = await ap.evaluate(fn); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 200)); } };
      const drawn = !!await until(() => !!document.querySelector(".app") && document.querySelector(".app").innerText.length > 20, 10000);
      // the check runs by itself; on a first open the welcome is up, so it waits: closed here, and asked again
      const asked = await until(() => (JSON.parse(localStorage.getItem("accam-apk-last") || "null") || {}).r || "", 8000) || "never ran";
      if (asked === "waiting") await ap.evaluate(() => { app.settings.welcomed = true; closeModal(); if (document.activeElement) document.activeElement.blur(); return apkCheck(apkHave); });
      const offer = !!await until(() => /Version 1\.9999 is ready/.test((document.getElementById("modal") || {}).innerText || ""), 3000);
      const ver = await ap.evaluate(() => window.AC_APP_VERSION || "");
      ok(!aerr.length && drawn, "opened from the Android app: the page is drawn with no script error" + (aerr.length ? ": " + aerr.slice(0, 2).join(" | ") : ""));
      ok(offer && ver === "1.21", `opened from the Android app: a newer version is offered, and the app knows its own version (${asked}, ${offer ? "offered" : "no offer"}, ${ver || "no version"})`);
      await actx.close();
    }
    // a page kept open gets a new version (ACC Boss 29.12): the same site served as an old and then a new published version; the page,
    // left open on a list, is "come back to" and loads the new one by itself, on the same list, tab and scroll place
    {
      const crypto = require("crypto"), V = { old: "202601010000", new: "202601010100" }; let mode = "old";
      const csp = t => "'sha256-" + crypto.createHash("sha256").update(t.replace(/\r\n?/g, "\n"), "utf8").digest("base64") + "'";   // the browser hashes a script with LF line ends
      const asV = (f, v) => {
        let t = fs.readFileSync(f, "utf8");
        if (f.endsWith("sw.js")) return t.replace("'accam-check'", `'accam-${v}'`);
        const at = t.indexOf('window.AC_BUILD = "check"'); if (at < 0) return t;
        const from = t.lastIndexOf("<script>", at) + 8, to = t.indexOf("</script>", at), o = t.slice(from, to), n = o.replace('window.AC_BUILD = "check"', `window.AC_BUILD = "${v}"`);
        return (t.slice(0, from) + n + t.slice(to)).replace(csp(o), csp(n));   // the page names its scripts by fingerprint (CSP)
      };
      const vs = http.createServer((q, r) => {
        let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
        if (p === "/config.js") { r.writeHead(200, { "content-type": TYPES[".js"] }); r.end("window.AC_CONFIG = {};"); return; }   // no sign-in: the lists are on the phone
        const f = path.join(OUT, p); if (!f.startsWith(OUT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
        r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
        if (/\/(index\.html|sw\.js)$/.test(p)) r.end(asV(f, V[mode])); else fs.createReadStream(f).pipe(r);
      });
      await new Promise(res => vs.listen(0, "127.0.0.1", res));
      const vctx = await browser.newContext({ viewport: { width: 400, height: 860 }, isMobile: true, hasTouch: true, serviceWorkers: "allow" }), vp = await vctx.newPage(), verr = [];
      await vctx.route(/^https:\/\/([a-z0-9-]+\.googleapis\.com|apis\.google\.com|[a-z0-9-]+\.firebaseapp\.com|www\.gstatic\.com\/(firebasejs|recaptcha)|www\.google\.com\/recaptcha)\//, r => r.abort());
      vp.on("pageerror", e => verr.push(String(e)));
      const until = async (fn, ms) => { for (const end = Date.now() + ms; ;) { let v; try { v = await vp.evaluate(fn); } catch (e) {} if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 300)); } };
      try {
        await vp.goto(`http://127.0.0.1:${vs.address().port}/`, { waitUntil: "load" });
        await until(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller) && typeof app !== "undefined", 20000);
        const before = await vp.evaluate(() => { app.settings.welcomed = true; closeModal(); if (document.activeElement) document.activeElement.blur();
          const h = HOUSES.find(x => x.id === "utopia") || HOUSES[0], p = newProduction({ name: "בדיקת גרסה", houseId: h.id }); app.productions.push(p);
          [...ITEM.keys()].filter(k => ITEM.get(k).h === h).filter((k, i) => i % 25 === 0).slice(0, 40).forEach(id => setQty(p, id, 1));
          touch(p); lsPut(LS_SET, app.settings); Object.assign(app, { view: "production", pid: p.id, tab: "list" }); render(); window.scrollTo(0, 500);
          return { v: window.AC_BUILD, pid: p.id, n: Object.keys(p.items).length, y: Math.round(window.scrollY) }; });
        mode = "new";
        await new Promise(r => setTimeout(r, 1500));   // the change is kept (on the phone: no account here)
        await vp.evaluate(() => closeModal()); await new Promise(r => setTimeout(r, 1000));   // a coverage warning the lines brought, closed
        // back in the app: the new version is found and made ready (its service worker in charge), nothing reloads yet
        await vp.evaluate(() => { localStorage.removeItem("accam-ver-at"); document.dispatchEvent(new Event("visibilitychange")); });
        const ready = !!await until(() => verReady, 45000), stayed = await vp.evaluate(() => window.AC_BUILD);
        // back again after a minute away: loaded at once
        const yBack = await vp.evaluate(() => { verHidAt = Date.now() - 6e4; document.dispatchEvent(new Event("visibilitychange")); return Math.round(window.scrollY); });
        const got = await until(() => window.AC_BUILD === "202601010100", 15000);
        const after = got ? await until(() => typeof app !== "undefined" && app.view === "production" && cur() ? { v: window.AC_BUILD, view: app.view, tab: app.tab, pid: app.pid, n: Object.keys(cur().items).length, y: Math.round(window.scrollY) } : null, 5000) : null;
        await new Promise(r => setTimeout(r, 600));
        const y2 = await vp.evaluate(() => Math.round(window.scrollY)).catch(() => -1);
        ok(ready && stayed === V.old && before.v === V.old && !!after && after.v === V.new && after.pid === before.pid && after.tab === "list" && after.n === before.n && Math.abs(y2 - yBack) <= 2 && !verr.length,
          `a page kept open makes a new version ready when it is come back to, and loads it at the next return, on the same list, tab and scroll place, its lines kept (${before.v} → ${after ? after.v : "no reload"}, ${before.n}/${after ? after.n : "-"} lines, scroll ${yBack}/${y2})` + (verr.length ? ": " + verr.slice(0, 2).join(" | ") : ""));
      } finally { await vctx.close(); vs.close(); }
    }
    ok(!errors.length, "the page opens with no script error" + (errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""));
    ok(!r.csp.length, "nothing is blocked by the page's Content-Security-Policy" + (r.csp.length ? ": " + r.csp.slice(0, 5).join(" | ") : ""));
    ok(r.houses >= 5 && r.items > 1000, `the catalog file is there: ${r.houses} rental houses, ${r.items} items`);
    ok(r.sw && ["/index.html", "/config.js"].every(x => r.shell.includes(x)) && r.shell.some(x => /^\/catalog-[0-9a-f]+\.js$/.test(x)), "the service worker keeps the page, its settings and the catalog: " + r.shell.join(" "));
    ok(r.libs.some(u => /lib\/jspdf-[\d.]+\.umd\.min\.js$/.test(u)) && r.libs.some(u => /lib\/html2canvas-[\d.]+\.min\.js$/.test(u)), "the PDF helpers are kept for offline use");
    ok(r.pdf > 1000, "a list builds as PDF" + (r.pdfErr ? ": " + r.pdfErr : ` (${r.pdf} bytes)`));
    ok(r.docx > 1000, "a list builds as Word" + (r.docxErr ? ": " + r.docxErr : ` (${r.docx} bytes)`));
    ok(r.impDocx > 20, "Import reads a Word file" + (r.impDocxErr ? ": " + r.impDocxErr : ` (${r.impDocx} characters)`));
    ok(r.impPdf > 20, "Import reads a PDF" + (r.impPdfErr ? ": " + r.impPdfErr : ` (${r.impPdf} characters)`));
    // with no network at all: the page opens from the phone's copy and still makes a PDF and a Word file, and nothing is blocked
    {
      await ctx.setOffline(true);
      const n0 = errors.length;
      await page.reload({ waitUntil: "load" }).catch(() => {});
      const off = await page.evaluate(async () => {
        for (let i = 0; i < 50 && !(typeof app !== "undefined" && document.querySelector(".app") && document.querySelector(".app").innerText.length > 20); i++) await new Promise(r => setTimeout(r, 200));
        const o = { drawn: typeof app !== "undefined" && !!document.querySelector(".app") }; if (!o.drawn) return o;
        const h = HOUSES.find(x => x.id === "utopia") || HOUSES[0], p = newProduction({ name: "בלי רשת", houseId: h.id });
        [...ITEM.keys()].filter(k => ITEM.get(k).h === h).slice(0, 8).forEach(id => setQty(p, id, 1));
        try { const b = await getFile(p, "pdf"); o.pdf = b ? b.size : 0; } catch (e) { o.pdfErr = String(e); }
        try { const b = await getFile(p, "docx"); o.docx = b ? b.size : 0; } catch (e) { o.docxErr = String(e); }
        o.csp = window.__csp.slice(); return o;
      }).catch(e => ({ err: String(e) }));
      await ctx.setOffline(false);
      ok(off.drawn && off.pdf > 1000 && off.docx > 1000 && !(off.csp || []).length && errors.length === n0, "offline: the page opens from the phone's copy and builds a PDF and a Word file"
        + (off.drawn ? ` (${off.pdf || off.pdfErr} / ${off.docx || off.docxErr})` : ": not drawn " + (off.err || "")) + ((off.csp || []).length ? " CSP: " + off.csp.join(" | ") : "") + (errors.length > n0 ? " " + errors.slice(n0, n0 + 2).join(" | ") : ""));
    }
  } finally { await browser.close(); server.close(); fs.rmSync(OUT, { recursive: true, force: true }); }
  if (fails.length) { console.error(`browser check: ${fails.length} failed`); process.exit(1); }
  console.log("browser check: all clear");
})().catch(e => { console.error(e); server.close(); process.exit(1); });
