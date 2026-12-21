// The browser check (launch audit B6, 20.12): the published site as a phone gets it, in a real Chrome, before it is published.
// It makes the site from the built page (tools/build.py, into a temporary folder), serves it, and checks:
//   1. the page opens with no script error and nothing blocked by its Content-Security-Policy;
//   2. the catalog (catalog-<hash>.js) is there, every rental house in it;
//   3. the service worker keeps the page, the catalog and the PDF helpers, so it opens offline;
//   4. a list builds as PDF and as Word.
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
      out.csp = window.__csp.slice();
      return out;
    });
    ok(!errors.length, "the page opens with no script error" + (errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""));
    ok(!r.csp.length, "nothing is blocked by the page's Content-Security-Policy" + (r.csp.length ? ": " + r.csp.slice(0, 5).join(" | ") : ""));
    ok(r.houses >= 5 && r.items > 1000, `the catalog file is there: ${r.houses} rental houses, ${r.items} items`);
    ok(r.sw && ["/index.html", "/config.js"].every(x => r.shell.includes(x)) && r.shell.some(x => /^\/catalog-[0-9a-f]+\.js$/.test(x)), "the service worker keeps the page, its settings and the catalog: " + r.shell.join(" "));
    ok(r.libs.some(u => /lib\/jspdf-[\d.]+\.umd\.min\.js$/.test(u)) && r.libs.some(u => /lib\/html2canvas-[\d.]+\.min\.js$/.test(u)), "the PDF helpers are kept for offline use");
    ok(r.pdf > 1000, "a list builds as PDF" + (r.pdfErr ? ": " + r.pdfErr : ` (${r.pdf} bytes)`));
    ok(r.docx > 1000, "a list builds as Word" + (r.docxErr ? ": " + r.docxErr : ` (${r.docx} bytes)`));
  } finally { await browser.close(); server.close(); fs.rmSync(OUT, { recursive: true, force: true }); }
  if (fails.length) { console.error(`browser check: ${fails.length} failed`); process.exit(1); }
  console.log("browser check: all clear");
})().catch(e => { console.error(e); server.close(); process.exit(1); });
