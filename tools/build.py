#!/usr/bin/env python3
"""Build the standalone AC CamList web app (PWA) from the Claude artifact source.

The artifact keeps its data with Claude. The standalone build answers the same calls
(tools/standalone.js): Firebase (Firestore + anonymous / Google sign-in) when config.js
holds a project, this browser's storage when it does not. Everything else (UI, logic,
styles, the catalog) is the artifact source, untouched, so the two never drift apart:
rebuild after every artifact change.

  python3 tools/build.py src/build/ac-cam-list.html <out_dir> <version>   (the "Site" GitHub Action runs this after the tests)
"""
import pathlib, sys

SRC = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(sys.argv[2])
VERSION = sys.argv[3] if len(sys.argv) > 3 else '1'
HERE = pathlib.Path(__file__).parent

s = SRC.read_text(encoding='utf-8')
# the built page's own charset line (for the checks that open it as a file): the real page's head below writes it once, first
if s.startswith('<meta charset="utf-8">\n'): s = s[len('<meta charset="utf-8">\n'):]


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, f'expected {count} match(es), found {n}: {old[:80]!r}'
    s = s.replace(old, new)


shim = (HERE / 'standalone.js').read_text(encoding='utf-8')

# ---------- the code minified (code protection, step 2, Ofir 21.12) ----------
# The published scripts are minified by tools/minify.js (terser): comments gone, local names short. On GitHub a missing
# terser stops the build; on this computer the site is made unminified, with a warning.
import json, os, subprocess
NOTICE = '/* AC CamList. Copyright (c) 2026 Ofir Karlstadt. All rights reserved. */\n'


def minify(codes):
    try:
        r = subprocess.run(['node', str(HERE / 'minify.js')], input=json.dumps(codes), capture_output=True, text=True,
                           encoding='utf-8', cwd=str(HERE.parent))
    except FileNotFoundError:
        r = None
    if r is None or r.returncode != 0:
        if os.environ.get('GITHUB_ACTIONS'):
            raise SystemExit('minify failed: ' + (r.stderr if r else 'node not found'))
        print('warning: not minified (npm i --no-save terser@5.37.0):', (r.stderr.strip().splitlines() or [''])[-1] if r else 'node not found')
        return codes
    out = json.loads(r.stdout)
    assert len(out) == len(codes) and all(out), 'minify returned nothing'
    return out


shim = minify([shim])[0]

# ---------- the catalog in its own file (review P5) ----------
# A new app version without catalog changes doesn't download the catalog again (about 100KB compressed), and the
# reverse. The name carries the content's hash, so a page always gets the catalog it was built with, also offline.
import hashlib
i = s.index('const DATA = ') + len('const DATA = ')
j = s.index(';\n', i)
cat = s[i:j]
json.loads(cat.replace('<\\/', '</'))  # it is plain JSON
CAT = 'catalog-' + hashlib.sha256(cat.encode('utf-8')).hexdigest()[:10] + '.js'
s = s[:i] + 'window.AC_DATA' + s[j:]
# JSON.parse of a string starts faster on a phone than the same object written as code
cat_js = 'window.AC_DATA = JSON.parse(' + json.dumps(cat.replace('<\\/', '</'), ensure_ascii=False) + ');\n'

# ---------- a real page with install metadata ----------
rep('<title>AC CamList</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n', '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>AC CamList</title>
<meta name="description" content="Camera equipment lists for camera assistants: pick the rental house, build the list, export to Word or PDF.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://accamlist.ofiwan.com/">
<meta property="og:title" content="AC CamList">
<meta property="og:description" content="Camera equipment lists for camera assistants: pick the rental house, build the list, export to Word or PDF.">
<meta property="og:image" content="https://accamlist.ofiwan.com/icons/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="AC CamList">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6fafb" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1215" media="(prefers-color-scheme: dark)">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="AC CamList">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32-v5.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon-v6.png">
<script src="config.js"></script>
<script src="''' + CAT + '''"></script>
<script>
// never inside another site's frame (launch audit A5): a page that frames the app could make a tap do something else than it shows
if (window.top !== window.self) { try { window.top.location.replace(location.href); } catch (e) { document.documentElement.style.display = 'none'; } }
window.AC_BUILD = "''' + VERSION + '''";
''' + shim + '''</script>
''')
rep('</style>\n\n<div class="app">', '</style>\n</head>\n<body>\n<div class="app">')
assert s.rstrip().endswith('</script>')
s = s.rstrip() + '''
<script>
if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
</script>
</body>
</html>
'''

import re
# ---------- signed in or not: say where the lists are kept ----------
rep('(app.storage === "cloud" ? "Saved to your account" : "Saved in this browser")',
    '(app.storage === "cloud" ? (window.AC_AUTH && !window.AC_AUTH.user() ? "Saved on this device" : "Saved to your account") : "Saved in this browser")')
# the account line appears once the cloud has answered
rep('render();\ninitAccount();', 'render();\ninitAccount().then(() => { if (window.AC_AUTH && (app.view === "home" || app.view === "settings")) render(); });')

# the app's own script (the largest one the page holds), minified once every change above is in
scripts = [m for m in re.finditer(r'<script>(.*?)</script>', s, re.S)]
main = max(scripts, key=lambda m: len(m.group(1)))
s = s[:main.start(1)] + NOTICE + minify([main.group(1)])[0] + '\n' + s[main.end(1):]

# ---------- what the page may load and run (launch audit A5, 20.12) ----------
# Every script the page itself holds is named by its fingerprint, so a script slipped into the page (through a list, a file, a
# catalog) doesn't run. Outside it: the Firebase library and Google sign-in, the Word / PDF helpers (cdnjs), the fonts,
# and reCAPTCHA (www.google.com/recaptcha, for Firebase App Check, 21.12).
import base64
# the libraries the app loads from cdnjs, each by its exact file (a path without a trailing slash matches only that file):
# jszip (Word, Excel and Import), html2canvas and jspdf (PDF, when the site's own copy in lib/ can't be had), pdf.js and its
# worker (rental forms, Import of a PDF). test_app.js checks every cdnjs file the app names is here
CDN_FILES = ' '.join('https://cdnjs.cloudflare.com/ajax/libs/' + f for f in [
    'jszip/3.10.1/jszip.min.js',
    'html2canvas/1.4.1/html2canvas.min.js',
    'jspdf/4.2.1/jspdf.umd.min.js',
    'pdf.js/4.10.38/pdf.min.mjs',
    'pdf.js/4.10.38/pdf.worker.min.mjs',
])
inline = [m.group(1) for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', s, re.S)]
hashes = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(x.encode('utf-8')).digest()).decode() + "'" for x in inline)
CSP = '; '.join([
    "default-src 'self'",
    "script-src 'self' " + hashes + " 'wasm-unsafe-eval' https://www.gstatic.com https://apis.google.com https://www.google.com/recaptcha/ " + CDN_FILES,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' data: blob: https://*.googleapis.com https://www.gstatic.com https://www.google.com/recaptcha/ " + CDN_FILES + " https://api.github.com",
    "worker-src 'self' blob: https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs",
    "frame-src 'self' https://ac-cam-list.firebaseapp.com https://accamlist.ofiwan.com https://accounts.google.com https://apis.google.com https://www.google.com/recaptcha/",
    "media-src 'self' data: blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
])
rep('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + CSP + '">\n')

OUT.mkdir(parents=True, exist_ok=True)
(OUT / 'index.html').write_text(s, encoding='utf-8')
(OUT / CAT).write_text(cat_js, encoding='utf-8')
sw = (HERE / 'sw.template.js').read_text(encoding='utf-8').replace('__VERSION__', VERSION)
assert sw.count("'__CATALOG__'") == 1
sw = sw.replace("'__CATALOG__'", repr(CAT))
(OUT / 'sw.js').write_text(sw, encoding='utf-8')
print('built', OUT / 'index.html', 'version', VERSION, len(s), 'bytes;', CAT, len(cat_js.encode('utf-8')), 'bytes')
