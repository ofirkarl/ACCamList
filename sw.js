/* AC CamList service worker: opens offline, picks up new versions on the next visit. */
const CACHE = 'accam-202612291838';
// the catalog has its own file, named by its content (tools/build.py)
const SHELL = ['./', 'index.html', 'config.js', 'catalog-2051f38335.js', 'manifest.webmanifest', 'icons/icon-192-v6.png', 'icons/icon-512-v6.png', 'icons/favicon-32-v5.png'];
// fonts, the Firebase library and the Word/PDF helpers: one address is always the same file, so they're kept across versions
const LIBS = 'accam-libs-2';
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
// the PDF helpers come from the site itself (lib/, named by version); the CDN's copies stay as the app's second choice
const PRELOAD = [CDN + 'jszip/3.10.1/jszip.min.js', 'lib/html2canvas-1.4.1.min.js', 'lib/jspdf-4.2.1.umd.min.js', CDN + 'html2canvas/1.4.1/html2canvas.min.js', CDN + 'jspdf/4.2.1/jspdf.umd.min.js'];
// how long the app waits for the network before it opens the copy on the phone (a weak signal on set)
const WAIT_MS = 2000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))
    // the PDF helpers too, so the first PDF works offline; a failure here doesn't stop the update
    .then(() => caches.open(LIBS)).then(c => Promise.all(PRELOAD.map(u => c.match(u).then(m => m || fetch(u, {mode: 'cors'}).then(r => r.ok && c.put(u, r))).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== SHARE && k !== LIBS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (req, res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };

// Share → AC CamList (a rental form from WhatsApp or the mail app): the files are kept here a moment, and the app opens to take them
const SHARE = 'accam-share';
async function takeShare(req) {
  try {
    const fd = await req.formData(), c = await caches.open(SHARE);
    for (const k of await c.keys()) await c.delete(k);
    let i = 0;
    for (const f of fd.getAll('file')) if (f && typeof f !== 'string') await c.put('./shared/' + (i++), new Response(f, {headers: {'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name || 'form')}}));
  } catch (err) {}
  return Response.redirect('./?shared=1', 303);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method === 'POST' && new URL(req.url).searchParams.has('share-target')) { e.respondWith(takeShare(req)); return; }
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // the worker itself, which the app reads to learn the site's version (ACC Boss 29.12): always the network, never a saved copy
  if (url.origin === self.location.origin && url.pathname.endsWith('/sw.js')) return;
  // the app's own files: the network first (so an update shows at once), the saved copy when offline
  if (url.origin === self.location.origin) {
    // a slow network: after WAIT_MS the copy on the phone opens, and the network's answer still updates it for next time
    const net = fetch(req.url, {cache: 'no-cache'}).then(res => res.redirected ? fetch(req) : res).then(res => keep(req, res));
    const saved = () => caches.match(req, {ignoreSearch: true}).then(m => m || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
    e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise(resolve => {
      let done = false; const give = r => { if (!done && r) { done = true; resolve(r); } };
      const t = setTimeout(() => saved().then(give), WAIT_MS);
      net.then(r => { clearTimeout(t); give(r); }, () => { clearTimeout(t); saved().then(m => { give(m); if (!done) { done = true; resolve(Response.error()); } }); });
    }));
    return;
  }
  // fonts, the Firebase library and the Word/PDF helpers never change at a given address: the saved copy first
  if (/^(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(LIBS).then(c => c.put(req, copy)); }
      return res;
    })));
  }
  // everything else (the Firebase database itself) goes straight to the network
});
