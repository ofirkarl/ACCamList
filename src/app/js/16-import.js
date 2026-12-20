/* ---------- Import a gear list (Ofir, 20.12): a list in whatever form it comes (pasted text from WhatsApp or mail, a Word, Excel,
   CSV, text or PDF file) becomes a new production's list. Each line is matched to the chosen rental house's catalog, with its quantity,
   and goes into its category as from Add Gear; a line the catalog doesn't have becomes a typed-in line (Other). Nothing is added
   before the review step. The file is only ever read as text: none of it runs, and all of it reaches the page through esc() ---------- */
const IMP_MAX_BYTES = 12e6, IMP_MAX_LINES = 600, IMP_MAX_LINE = 200;

/* --- a file's text: a line per row; a table's cells split by tabs --- */
const impEnt = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, c) => {
  const k = c.toLowerCase();
  if (k[0] === "#") { const n = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ""; }
  return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[k];
});
// Word (word/document.xml): paragraphs are lines; a table row is one line, its cells split by tabs
function impDocxText(xml) {
  const plain = s => impEnt(String(s).replace(/<w:tab\/>/g, "\t").replace(/<w:br\b[^>]*>|<w:cr\/>/g, "\n").replace(/<\/w:p>/g, "\n").replace(/<[^>]*>/g, ""));
  const body = String(xml || "").replace(/<w:tr[ >][\s\S]*?<\/w:tr>/g, row =>
    row.split(/<\/w:tc>/).slice(0, -1).map(c => plain(c).replace(/\s+/g, " ").trim()).join("\t").replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</w:p>");
  return plain(body);
}
// Excel: the cells of every sheet, a row a line, cells split by tabs (in their columns)
function impXlsxText(shared, sheets) {
  const tx = s => impEnt(String(s).replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").replace(/<[^>]*>/g, ""));
  const ss = [...String(shared || "").matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m => tx(m[1]));
  const col = r => { let n = 0; for (const ch of String(r).replace(/\d+$/, "")) n = n * 26 + ch.toUpperCase().charCodeAt(0) - 64; return n - 1; };
  const out = [];
  for (const sh of sheets) for (const rm of String(sh || "").matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = [];
    for (const cm of rm[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = cm[1], inner = cm[2] || "", r = (at.match(/\br="([A-Z]+\d*)"/) || [])[1], t = (at.match(/\bt="(\w+)"/) || [])[1];
      const v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      const val = t === "s" ? ss[+v] || "" : t === "inlineStr" ? tx(inner) : v != null ? impEnt(v) : "";
      const i = r ? col(r) : cells.length; if (i >= 0 && i < 60) cells[i] = String(val).replace(/\s+/g, " ").trim();
    }
    out.push(Array.from(cells, c => c || "").join("\t"));
  }
  return out.join("\n");
}
// CSV: commas or semicolons, quoted cells as Excel writes them
function impCsvText(t) {
  const lines = String(t || "").replace(/^﻿/, "").split(/\r?\n/), sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const out = []; let cells = [], cell = "", q = false;
  while (lines.length > 1 && !lines[lines.length - 1].trim()) lines.pop();
  const s = lines.join("\n") + "\n";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch === "\n" ? " " : ch; }
    else if (ch === '"' && !cell.trim()) { q = true; cell = ""; }
    else if (ch === sep) { cells.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { cells.push(cell.trim()); out.push(cells.join("\t")); cells = []; cell = ""; }
    else cell += ch;
  }
  return out.join("\n");
}
// PDF: words on one height are a line, left to right; a wide gap between them is a new cell
function impPdfText(pages) {
  const out = [];
  for (const words of pages) {
    const rows = [];
    for (const w of words.slice().sort((a, b) => b.y - a.y || a.x - b.x)) {
      const r = rows.find(r => Math.abs(r.y - w.y) <= Math.max(2, (w.h || 10) * 0.4));
      if (r) r.w.push(w); else rows.push({ y: w.y, w: [w] });
    }
    for (const r of rows) {
      const ws = r.w.sort((a, b) => a.x - b.x); let line = "", end = null;
      for (const w of ws) { if (end !== null) line += w.x - end > Math.max(12, (w.h || 10) * 1.5) ? "\t" : w.x - end > 1 ? " " : ""; line += w.s; end = w.x + (w.w || 0); }
      out.push(line);
    }
  }
  return out.join("\n");
}
async function impFileText(file) {
  const name = String(file.name || "").toLowerCase(), type = String(file.type || "");
  if (file.size > IMP_MAX_BYTES) throw new Error("big");
  if (/\.docx$/.test(name) || /wordprocessingml/.test(type)) {
    if (!window.JSZip) throw new Error("zip");
    const z = await JSZip.loadAsync(file), d = z.file("word/document.xml"); if (!d) throw new Error("kind");
    return impDocxText(await d.async("string"));
  }
  if (/\.xlsx$/.test(name) || /spreadsheetml/.test(type)) {
    if (!window.JSZip) throw new Error("zip");
    const z = await JSZip.loadAsync(file), sh = z.file("xl/sharedStrings.xml");
    const sheets = Object.keys(z.files).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.replace(/\D/g, ""), 10) - parseInt(b.replace(/\D/g, ""), 10));
    if (!sheets.length) throw new Error("kind");
    return impXlsxText(sh ? await sh.async("string") : "", await Promise.all(sheets.map(n => z.file(n).async("string"))));
  }
  if (/\.pdf$/.test(name) || /pdf$/.test(type)) return impPdfText((await rfRead(new Uint8Array(await file.arrayBuffer()))).pages);
  if (/\.csv$/.test(name) || /csv/.test(type)) return impCsvText(await file.text());
  if (/\.(txt|text|md)$/.test(name) || /^text\//.test(type)) return await file.text();
  throw new Error("kind");
}

/* --- a line: its words and its quantity --- */
const IMP_HEADS = new Set(["camera", "cameras", "lens", "lenses", "optics", "filters", "filter", "media", "cards", "monitors", "monitor", "display", "video", "wireless", "support",
  "accessories", "camera accessories", "power", "batteries", "grip", "sound", "audio", "focus", "follow focus", "other", "misc", "miscellaneous", "tripods", "heads", "rigs",
  "מצלמה", "מצלמות", "עדשה", "עדשות", "אופטיקה", "פילטרים", "מסננים", "מדיה", "כרטיסים", "מוניטורים", "מוניטור", "וידאו", "אביזרים", "אביזרי מצלמה", "חשמל", "סוללות",
  "גריפ", "סאונד", "שונות", "חצובות", "ראשים", "פוקוס"]);
const IMP_QTY_WORD = "(?:pcs?|pieces?|units?|ea|יח'?|יח׳|יחידות|יחידה)";
function impLine(raw) {
  let s = String(raw || "").replace(/[‎‏‪-‮⁦-⁩]/g, "").replace(/\s+/g, " ").trim().slice(0, IMP_MAX_LINE);
  // a WhatsApp chat export: "[20/12/2026, 10:15:22] Name: text" or "20/12/2026, 10:15 - Name: text"
  s = s.replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},? \d{1,2}:\d{2}(?::\d{2})?(?: ?[AP]M)?\]? ?(?:- )?[^:]{1,40}: /i, "");
  s = s.replace(/^(?:[\s•·▪●◦○■□▸►*>~_=+\-–—]|\p{Extended_Pictographic}|️)+/u, "").trim();
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return null;
  let qty = 0;
  const take = (re, i = 1) => { const m = s.match(re); if (!m) return false; const n = parseInt(m[i], 10); if (!(n >= 1 && n <= 999)) return false; qty = n; s = (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).trim(); return true; };
  // at the end: "x2", "×2", "2x", "2 pcs", "(2)", "- 2", "qty 2"
  take(/(?:^|[\s,;:(\-–]+)(?:x|×|X)\s?(\d{1,3})\s*\)?\s*$/) ||
  take(new RegExp("[\\s,;:(\\-–]+(\\d{1,3})\\s*(?:x|×|X|" + IMP_QTY_WORD + ")\\.?\\s*\\)?\\s*$", "i")) ||
  take(/\s*\((\d{1,3})\)\s*$/) ||
  take(/\s*(?:qty|quantity|כמות)\s*[:.]?\s*(\d{1,3})\s*$/i) ||
  take(/\s+[-–:]\s*(\d{1,3})\s*$/) ||
  // at the start: "2x", "2 x", "x2", "2 pcs", "2 -", or a bare number before a word ("2 Alexa Mini"); "1." and "1)" are only numbering
  take(new RegExp("^(\\d{1,3})\\s*(?:x|×|X|" + IMP_QTY_WORD + ")(?=\\s)\\s*[-–:]?\\s*", "i")) ||
  take(/^(?:x|×)\s?(\d{1,3})\s+/i) ||
  take(/^(\d{1,3})\s*[-–:]\s+/) ||
  (!/^\d{1,3}[.)]\s/.test(s) && take(/^(\d{1,2})\s+(?=[\p{L}])(?!(?:mm|cm|m|k|gb|tb|v|w|wh|ft|inch|in|stop|stops)\b)/iu));
  s = s.replace(/^\d{1,3}[.)]\s+/, "").replace(/^(?:[\s•·*\-–—:]|\p{Extended_Pictographic})+|[\s,;:\-–]+$/gu, "").trim();
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return null;
  const bare = s.replace(/:$/, "").trim().toLowerCase();
  if (!qty && (/:$/.test(String(raw).trim()) || IMP_HEADS.has(bare) || (bare.split(" ").length <= 4 && /(^|\s)(list|gear list|camera list|רשימה|רשימת)(\s|$)/.test(bare))))
    return { head: s.replace(/:$/, "").trim() };   // a heading, or the list's own title ("Camera list", "רשימת ציוד")
  return { name: s, qty: qty || 1, saidQty: !!qty };
}
/* a table's row: a header row names the item and quantity columns; without one, the longest text cell is the item and a cell of a
   whole number alone is its quantity */
const IMP_NAME_COL = /^(item|items|description|desc|name|equipment|gear|product|פריט|פריטים|תיאור|שם|שם פריט|ציוד|מוצר)$/i;
const IMP_QTY_COL = /^(qty|qty\.|quantity|amount|units|pcs|#|כמות|כמ'|כמ׳|יח'|יח׳|יחידות)$/i;
function impRows(text) {
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n").slice(0, IMP_MAX_LINES * 2);
  const out = []; let cols = null;
  for (const raw of lines) {
    if (out.length >= IMP_MAX_LINES) break;
    const cells = raw.split("\t").map(c => c.trim());
    if (cells.filter(Boolean).length < 2) { const r = impLine(cells.find(Boolean) || ""); if (r) out.push({ raw: raw.trim(), ...r }); continue; }
    const ni = cells.findIndex(c => IMP_NAME_COL.test(c)), qi = cells.findIndex(c => IMP_QTY_COL.test(c));
    if (ni >= 0) { cols = { n: ni, q: qi }; continue; }   // the table's header
    if (qi >= 0 && cells.filter(Boolean).length <= 3 && !cells.some(c => c.length > 3 && !IMP_QTY_COL.test(c) && /\p{L}{4}/u.test(c) && !/^(sku|code|price|notes?|הערות|מק"?ט|מחיר)$/iu.test(c))) { cols = { n: -1, q: qi }; continue; }
    let name = "", qty = 0;
    if (cols && cols.n >= 0 && cells[cols.n]) name = cells[cols.n];
    if (cols && cols.q >= 0 && /^\d{1,3}$/.test(cells[cols.q] || "")) qty = parseInt(cells[cols.q], 10);
    if (!name) name = cells.filter(c => c && !/^[\d.,\s₪$€%-]+$/.test(c)).sort((a, b) => b.length - a.length)[0] || "";
    if (!qty) { const q = cells.find(c => /^\d{1,3}$/.test(c) && +c >= 1); if (q && cells.filter(c => /^\d{1,3}$/.test(c)).length === 1) qty = parseInt(q, 10); }
    const r = impLine(name); if (!r) continue;
    if (r.head) { out.push({ raw: raw.replace(/\t+/g, "  ").trim(), ...r }); continue; }
    if (qty) { r.qty = qty; r.saidQty = true; }
    out.push({ raw: raw.replace(/\t+/g, "  ").trim(), ...r });
  }
  return out;
}

/* --- matching a line to the house's catalog: the words they share, a rare word counting more; a number on the line (a focal length,
   a card's size, a model) must be on the item too --- */
const IMP_STOP = new Set(["the", "and", "for", "with", "of", "to", "a", "an", "in", "on", "mm", "inch", "in.", "lens", "lenses", "camera", "body", "w", "incl", "including", "&", "+"]);
const IMP_SYN = { mk: "mark", mkii: "mark 2", mkiii: "mark 3", ii: "2", iii: "3", iv: "4", "4k": "4 k", "6k": "6 k", "8k": "8 k", "12k": "12 k", alexa35: "alexa 35",
  minilf: "mini lf", cfexpress: "cfexpress", "cf-express": "cfexpress", cfast2: "cfast 2.0", vmount: "v mount", "v-mount": "v mount", vlock: "v mount", goldmount: "gold mount",
  ff: "full frame", fullframe: "full frame", ultraprime: "ultra prime", masterprime: "master prime", superspeed: "super speed", supreme: "supreme", promist: "pro mist", "pro-mist": "pro mist",
  blackmagic: "blackmagic", bmpcc: "pocket cinema camera", ursa: "ursa", komodo: "komodo", teradek: "teradek", tilta: "tilta", smallhd: "smallhd", easyrig: "easyrig" };
function impToks(s) {
  let t = String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[″”“"]/g, " inch ").replace(/[’‘`´']/g, "").replace(/(\d)\s*,\s*(\d)(?!\d{2})/g, "$1.$2")
    .replace(/\b([ft])\s*\/?\s*(\d+(?:\.\d+)?)/g, " $2 ");   // T2.8, f/2.8, T 2.8 → 2.8
  t = t.replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2");
  const out = [];
  for (let w of t.split(/[^a-z0-9.֐-׿]+/)) {
    w = w.replace(/^\.+|\.+$/g, ""); if (!w) continue;
    const syn = IMP_SYN[w]; if (syn) { for (const x of syn.split(" ")) if (!IMP_STOP.has(x)) out.push(x); continue; }
    if (IMP_STOP.has(w)) continue;
    if (/^\d+\.0+$/.test(w)) w = w.replace(/\.0+$/, "");
    out.push(w);
  }
  return out;
}
const impNum = w => /^\d/.test(w);
let IMP_IX = null;
function impIndex(hid) {
  const key = hid + ":" + ITEM.size;
  if (IMP_IX && IMP_IX.key === key) return IMP_IX;
  const items = [], df = new Map();
  for (const [id, e] of ITEM) {
    if (e.h.id !== hid || e.it.removed) continue;
    const name = e.it.name || "", own = impToks(name), brand = impToks(e.it.brand);
    const toks = new Set([...own, ...brand, ...(e.it.site_name ? impToks(e.it.site_name) : [])]);
    const set = e.it.lens && e.it.lens.set ? new Set(String(e.it.lens.focals || "").match(/\d+(?:\.\d+)?/g) || []) : null;   // a lens set: the focal lengths in it
    items.push({ id, name, toks, own: new Set(own), nums: new Set([...own].filter(impNum)), flat: flat(name), set });
  }
  for (const it of items) for (const w of it.toks) df.set(w, (df.get(w) || 0) + 1);
  const N = Math.max(1, items.length), idf = w => Math.log(1 + N / (df.get(w) || 0.5));
  for (const it of items) it.w = [...it.own].reduce((a, w) => a + idf(w), 0) || 1;
  return (IMP_IX = { key, items, idf, df });
}
function impScore(ix, toks, f, it) {
  if (f && f === it.flat) return 1;
  let have = 0, all = 0, ownHit = 0, miss = 0, inSet = 0;
  for (const w of toks) {
    const v = ix.idf(w); all += v;
    if (it.toks.has(w)) { have += v; if (it.own.has(w)) ownHit += v; }
    else if (impNum(w) && it.set && it.set.has(w)) { have += v * 0.8; inSet++; }   // "Cooke S4 25mm" when the house has the 25 only in its set
    else if (impNum(w)) miss++;
  }
  if (!all || !have) return 0;
  const recall = have / all, prec = Math.min(1, ownHit / it.w);
  let sc = 0.7 * recall + 0.3 * prec;
  if (miss) sc *= Math.pow(0.45, miss);   // a number on the line that the item doesn't have: most likely another item
  const lost = [...it.nums].filter(n => !toks.includes(n)).length;   // the item's own numbers the line didn't say
  if (lost) sc *= Math.pow(0.9, lost);
  if (f && f.length >= 6 && it.flat.includes(f)) sc = Math.max(sc, 0.82);
  if (inSet) sc = Math.min(sc, IMP_SURE - 0.01);   // one lens of a set: never taken for the whole set without asking
  return Math.min(0.99, sc);
}
// how sure: "sure" goes in as it is; "maybe" asks (the best few to choose from); "none" is typed in
const IMP_SURE = 0.8, IMP_MAYBE = 0.45;
function impMatch(hid, name) {
  const ix = impIndex(hid), toks = [...new Set(impToks(name))], f = flat(name);
  if (!toks.length) return { kind: "none", opts: [] };
  const sc = ix.items.map(it => ({ id: it.id, sc: impScore(ix, toks, f, it) })).filter(x => x.sc >= 0.25).sort((a, b) => b.sc - a.sc || ITEM.get(a.id).ord - ITEM.get(b.id).ord);
  const top = sc[0], next = sc[1];
  if (!top || top.sc < IMP_MAYBE) return { kind: "none", opts: sc.slice(0, 3) };
  const clear = top.sc === 1 || !next || top.sc - next.sc >= 0.06;
  return { kind: top.sc >= IMP_SURE && clear ? "sure" : "maybe", id: top.id, opts: sc.slice(0, 4) };
}
/* the whole text → the review's rows: [{ raw, name, qty, kind, id, opts }] (headings only kept to show where the lines came from) */
function impParse(text, hid) {
  const rows = impRows(text).filter(r => !r.head);
  return rows.map((r, i) => { const m = impMatch(hid, r.name); return { i, raw: r.raw, name: r.name, qty: r.qty, kind: m.kind, id: m.kind === "none" ? "" : m.id, opts: m.opts.map(o => o.id), on: true }; });
}
// a lens set's lenses on lines of their own ("Cooke S4 18", "Cooke S4 25"…) picked as the set: one set, not one per line
function impSetLine(r) {
  const e = r.id && ITEM.get(r.id); if (!e || !e.it.lens || !e.it.lens.set) return false;
  const nums = impToks(r.name).filter(impNum), own = new Set(impToks(e.it.name));
  return nums.some(n => !own.has(n));
}
/* into the list: the same lines repeated add up; what the catalog doesn't have is typed in, under Other */
function impItems(rows) {
  const by = new Map();
  for (const r of rows) {
    if (!r.on || !(r.qty > 0)) continue;
    const k = r.id ? "i:" + r.id : "c:" + flat(r.name);
    if (by.has(k)) { const x = by.get(k); if (x.lens && impSetLine(r)) x.qty = Math.max(x.qty, r.qty); else x.qty += r.qty; x.lens = x.lens && impSetLine(r); }
    else by.set(k, r.id && ITEM.has(r.id) ? { id: r.id, qty: r.qty, lens: impSetLine(r) } : { name: r.name.slice(0, 120), section: CAT_OTHER, qty: r.qty });
  }
  return [...by.values()].map(({ lens, ...x }) => ({ ...x, qty: Math.min(999, x.qty) }));
}

/* --- the screens (Ofir 20.12, B + R1): on New production, an "Import a list" button beside Start from opens a sheet: paste the list
   or choose a file, then check it, grouped (to check, not in the catalog, found), each line with its tick and count and the line as
   it was written under it. "Use N lines" keeps it for Create production; nothing is added before that --- */
var impState = null;   // { hid, text, rows, ready } while the New production form is open
const IMP_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>`;
const IMP_ACCEPT = ".docx,.xlsx,.pdf,.csv,.txt,text/plain,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const impOnRows = () => impState ? impState.rows.filter(r => r.on && r.qty > 0) : [];
const impBtnText = () => impState && impState.ready ? `${impOnRows().length} line${impOnRows().length === 1 ? "" : "s"} ready` : "Import a list";
function impStartHtml(lists) {
  const sel = lists.length ? `<select id="f-startlist" name="startList" aria-label="Start from"><option value="">New list</option>${lists.map(L => `<option value="${esc(L.id)}">${esc(L.name)} · ${esc((houseById(L.houseId) || {}).name || "")}</option>`).join("")}</select>` : "";
  return `<div class="field"><span class="lbl" id="start-lbl">Start from</span>
    <div class="imp-two${sel ? "" : " one"}" role="group" aria-labelledby="start-lbl">${sel}<button class="btn imp-btn" type="button" data-act="imp-open" id="impBtn">${IMP_ICON}<span id="impLbl">${esc(impBtnText())}</span></button></div>
    <span class="hint">Word, Excel, PDF, CSV, or text pasted from WhatsApp.</span></div>`;
}
function impSync() { const l = document.getElementById("impLbl"); if (l) l.textContent = impBtnText(); }
const impHid = () => (document.getElementById("housePick") || { dataset: {} }).dataset.value || "";
function impOpen() {
  const hid = impHid();
  if (!houseById(hid)) { const err = document.getElementById("houseErr"); if (err) err.hidden = false; toast("Pick the rental house first: the list is matched to its catalog."); return; }
  const h = houseById(hid);
  showModal(`<div class="sheet imp-sheet"><h3 class="plain">Import a list</h3>
    <p class="hint">Paste a gear list (from WhatsApp, mail, anywhere) or choose a file: Word, Excel, PDF, CSV or text. Each line is matched to ${esc(h.name)}'s catalog, and you check it before anything is added.</p>
    <div class="field"><label for="imp-text">The list</label><textarea id="imp-text" rows="8" dir="auto" maxlength="60000" spellcheck="false" placeholder="2x Alexa Mini&#10;Cooke S4 25mm&#10;Easyrig">${esc(impState && impState.text || "")}</textarea></div>
    <div class="modal-actions"><label class="btn imp-file">${IMP_ICON}Choose a file<input type="file" id="imp-file" accept="${IMP_ACCEPT}" hidden></label><span class="grow"></span><button class="btn primary" type="button" data-act="imp-read">Read the list</button></div></div>`);
}
async function impFile(f) {
  try { const t = await impFileText(f); const ta = document.getElementById("imp-text"); if (ta) ta.value = String(t).slice(0, 60000); impRead(); }
  catch (e) {
    const m = e && e.message;
    toast(m === "big" ? "That file is too large (over 12 MB)." : m === "zip" ? "Word and Excel files need the internet the first time. Connect and try again, or paste the list."
      : m === "kind" ? "That file can't be read. Use Word (.docx), Excel (.xlsx), PDF, CSV or text, or paste the list." : "That file couldn't be read. Paste the list instead.");
    if (m !== "big" && m !== "kind" && m !== "zip") errNote(e, "imp-read");
  }
}
function impRead() {
  const ta = document.getElementById("imp-text"), text = ta ? ta.value : "", hid = impHid();
  if (!text.trim()) { toast("Paste a list or choose a file first."); return; }
  const rows = impParse(text, hid);
  if (!rows.length) { toast("No gear lines found in that text."); return; }
  impState = { hid, text, rows, ready: false };
  impReview();
}
function impReview() {
  const { rows, hid } = impState, h = houseById(hid) || { name: "the house" };
  const n = k => rows.filter(r => r.kind === k).length;
  const say = [`${rows.length} line${rows.length === 1 ? "" : "s"}`, n("sure") && `${n("sure")} found`, n("maybe") && `${n("maybe")} to check`, n("none") && `${n("none")} not in the catalog`].filter(Boolean).join(", ") + ".";
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? " selected" : ""}>${esc(t)}</option>`;
  const pick = r => `<select data-imp-pick="${r.i}" aria-label="What “${esc(r.name)}” is" dir="auto">${(r.kind === "none" ? ["", ...r.opts] : [...r.opts, ""]).map(id => id ? opt(id, (ITEM.get(id) || { it: { name: id } }).it.name, id === r.id) : opt("", "Type in as written", !r.id)).join("")}</select>`;
  const row = r => `<label class="ck-row imp-row"><input type="checkbox" data-imp-on="${r.i}"${r.on ? " checked" : ""}><span class="ck-n">${r.kind === "sure" ? `<b dir="auto">${esc((ITEM.get(r.id) || { it: { name: r.name } }).it.name)}</b>` : pick(r)}</span><span class="imp-sub"><span class="imp-o" dir="auto">“${esc(r.raw)}”</span>`
    + `<span class="stepper sm"><button type="button" data-act="imp-dec" data-i="${r.i}" aria-label="Fewer">−</button><input type="number" min="1" max="999" inputmode="numeric" data-imp-q="${r.i}" value="${r.qty}" aria-label="How many"><button type="button" data-act="imp-inc" data-i="${r.i}" aria-label="More">+</button></span></span></label>`;
  const grp = [["To check", "maybe"], [`Not in ${h.name}'s catalog: typed in, under Other`, "none"], ["Found", "sure"]]
    .map(([t, k]) => { const rs = rows.filter(r => r.kind === k); return rs.length ? `<div class="ck-h">${esc(t)}</div>` + rs.map(row).join("") : ""; }).join("");
  showModal(`<div class="sheet ck-sheet imp-sheet"><h3 class="plain">Check the import</h3><p class="hint">${esc(say)}</p>
    <div class="ck-list">${grp}</div>
    <div class="modal-actions"><button class="btn" type="button" data-act="imp-back">Back</button><span class="grow"></span><button class="btn primary" type="button" data-act="imp-use" id="impUse">${esc(impUseText())}</button></div></div>`);
}
const impUseText = () => { const k = impOnRows().length; return `Use ${k} line${k === 1 ? "" : "s"}`; };
function impEdit(t) {   // a tick, a choice or a count changed in the review
  if (!impState) return false;
  const d = t.dataset, i = +(d.impOn ?? d.impPick ?? d.impQ), r = impState.rows[i];
  if (!r || (d.impOn === undefined && d.impPick === undefined && d.impQ === undefined)) return false;
  if (d.impOn !== undefined) r.on = !!t.checked;
  if (d.impPick !== undefined) r.id = ITEM.has(t.value) && r.opts.includes(t.value) ? t.value : "";
  if (d.impQ !== undefined) { r.qty = Math.max(1, Math.min(999, parseInt(t.value, 10) || 1)); t.value = r.qty; }
  const u = document.getElementById("impUse"); if (u) u.textContent = impUseText();
  return true;
}
function impStep(b, by) {
  const r = impState && impState.rows[+b.dataset.i]; if (!r) return;
  r.qty = Math.max(1, Math.min(999, r.qty + by));
  const inp = b.parentElement && b.parentElement.querySelector("input"); if (inp) inp.value = r.qty;
}
function impUse() {
  if (!impState || !impOnRows().length) { toast("Tick at least one line."); return; }
  impState.ready = true; closeModal(); impSync();
  toast(`${impOnRows().length} lines go into the list when you tap Create production.`);
}
// the house changed on the form after the import was checked: it was matched to the other house's catalog
function impHouse(hid) {
  if (!impState || impState.hid === hid) return;
  const was = impState.ready; impState.ready = false; impState.rows = []; impState.hid = hid; impSync();
  if (was) toast(`The import was matched to another house. Tap Import a list to check it against ${(houseById(hid) || {}).name || "this house"}'s catalog.`);
}
// Create production: the checked lines go in, as from a saved list
function impApply(p) {
  if (!impState || !impState.ready || impState.hid !== p.houseId) { impState = null; return null; }
  const items = impItems(impState.rows), typed = items.filter(x => !x.id).length;
  const r = applySavedList(p, { items }, 1, "add"); impState = null;
  return { n: r.n, typed };
}
