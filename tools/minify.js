// Minify the published page's scripts (code protection, step 2, Ofir 21.12): tools/build.py sends them here as a JSON list on
// stdin and gets the minified list back on stdout. Only local names are shortened: every top-level function and variable keeps its
// name, since the page's tap handlers and the other scripts call them by name. Comments go. Needs terser (src/app/build.sh
// installs it on GitHub; locally: npm i --no-save terser@5.37.0).
const { minify } = require("terser");
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", d => input += d);
process.stdin.on("end", async () => {
  const out = [];
  for (const code of JSON.parse(input)) {
    const r = await minify(code, {
      ecma: 2020,
      toplevel: false,
      keep_fnames: true,
      keep_classnames: true,
      compress: { passes: 1 },
      mangle: true,
      format: { comments: false, inline_script: true, ascii_only: false },
    });
    out.push(r.code);
  }
  process.stdout.write(JSON.stringify(out));
});
