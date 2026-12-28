#!/bin/bash
# Build the app page from source:  src/app/build.sh            (writes src/build/ac-cam-list.html)
#   1. the catalog data from the rental houses' item lists (src/catalog)
#   2. the code (src/app/js/*.js, in name order) put into app_template.html (make_page.py, at build time only)
#   3. the data and the starting catalog embedded into the page
# Then the standalone app (the GitHub Pages site) is made from that page with tools/build.py.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; SRC="$(dirname "$HERE")"; OUT="${OUT:-$SRC/build}"; mkdir -p "$OUT"
python3 -I "$SRC/catalog/build_catalog.py" "$OUT"
python3 -I "$HERE/make_page.py" "$OUT"
node -e "const fs=require('fs');const h=fs.readFileSync(process.argv[1],'utf8');new Function(h.split('<script>')[1].split('</script>')[0]);console.log('page script parses')" "$OUT/ac-cam-list.html"
# on GitHub (the "Site" action): the browser check, the site as a phone gets it in a real Chrome (tools/browser_check.js, launch
# audit B6), and the keyboard check, no tap but one on a writing field opens the keyboard (tools/keyboard_check.js, Ofir 28.12,
# about 3 minutes); a failure in either stops the publish. Locally: node tools/browser_check.js / node tools/keyboard_check.js
if [ -n "$GITHUB_ACTIONS" ]; then
  npm i --no-save --no-package-lock --silent --prefix "$SRC/.." playwright-core@1.49.1 terser@5.37.0 >/dev/null
  node "$SRC/../tools/browser_check.js" "$OUT/ac-cam-list.html"
  node "$SRC/../tools/keyboard_check.js" "$OUT/ac-cam-list.html"
fi
