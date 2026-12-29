/* ---------- Import a gear list (Ofir, 20.12): a list in whatever form it comes (pasted text from WhatsApp or mail, a Word, Excel,
   CSV, text or PDF file) becomes a new production's list. Each line is matched to the chosen rental house's catalog, with its quantity,
   and goes into its category as from Add Gear; a line the catalog doesn't have becomes a typed-in line (Other). Nothing is added
   before the review step. The file is only ever read as text: none of it runs, and all of it reaches the page through esc() ---------- */
const IMP_PARA = " ";   // the paragraphs of one table cell: each its own line, the cell keeping its place in the row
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
    row.split(/<\/w:tc>/).slice(0, -1).map(c => plain(c).split("\n").map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean).join(IMP_PARA)).join("\t").replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</w:p>");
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
/* Utopia's rental form (Ofir 22.12): known by its table (כמות · דגם · תכולה פיסית · הערות · מספר אוטופי, read by rfParse), it becomes
   its gear lines alone, "quantity <tab> model", the house's code after it when a row carries one (matched by it first, at Utopia).
   The rest of the form (customer, ID numbers, phones, addresses, prices, dates, signatures, terms, the house's own numbers and notes)
   is never taken: not shown, kept or learned. "" when the file isn't such a form */
function impFormText(pages, hid) {
  let f; try { f = rfParse(pages); } catch (e) { return ""; }
  if (!f.ok || f.house !== "utopia") return "";
  const ix = impIndex("utopia"), CODE = /\b[A-Z0-9]{2,4}-[A-Za-z0-9]{2,6}\b/g, isCode = c => ix.sku.has(c.toLowerCase());
  const out = f.rows.filter(r => r.qty > 0 && /[\p{L}\d]/u.test(r.model)).map(r => {
    // the PDF's right-to-left order leaves its marks: "ברידג ' פלייט", ")ARRI(", "95Mb\s"
    let model = r.model.replace(/([֐-׿])\s+(['׳])/g, "$1$2").replace(/\)([^()]+)\(/g, "($1)").replace(/\\/g, "/").replace(/\s+/g, " ").trim();
    if (hid !== "utopia") return `${r.qty}\t${model.replace(CODE, c => isCode(c) ? " " : c).replace(/\s+/g, " ").trim()}`;   // another house: Utopia's codes mean nothing there, the name is matched
    const code = !(model.match(CODE) || []).some(isCode) && [...[model, ...r.cont, r.note].join(" ").matchAll(CODE)].map(m => m[0]).find(isCode);
    return `${r.qty}\t${model}${code ? " " + code : ""}`;
  });
  if (hid && hid !== "utopia") impIndex(hid);   // the index back on the chosen house
  // the form gives an ND set a row per filter ("ND IR 4X5.6 - 0.3", "- 0.6" …): one line with its densities, so the set is found with them
  const nd = /^(\d+)\t(.*\bnd\w*\b.*?)\s*[-–]\s*(\d\.\d)$/i, lines = [];
  for (const l of out) {
    const m = nd.exec(l), last = lines[lines.length - 1];
    if (m && last && last.base === m[2].toLowerCase()) { last.q = Math.max(last.q, +m[1]); last.d.push(m[3]); continue; }
    lines.push(m ? { base: m[2].toLowerCase(), name: m[2], q: +m[1], d: [m[3]] } : { l });
  }
  return lines.map(x => x.l || `${x.q}\t${x.name} ${x.d.join(", ")}`).join("\n");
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
  if (/\.pdf$/.test(name) || /pdf$/.test(type)) { const pg = (await rfRead(new Uint8Array(await file.arrayBuffer()))).pages; return impFormText(pg, impHid()) || impPdfText(pg); }
  if (/\.csv$/.test(name) || /csv/.test(type)) return impCsvText(await file.text());
  if (/\.(txt|text|md)$/.test(name) || /^text\//.test(type)) return await file.text();
  throw new Error("kind");
}

/* --- a line: its words and its quantity --- */
const IMP_HEADS = new Set(["camera", "cameras", "lens", "lenses", "optics", "filters", "filter", "media", "cards", "monitors", "monitor", "display", "video", "wireless", "support",
  "accessories", "camera accessories", "power", "batteries", "grip", "sound", "audio", "focus", "follow focus", "other", "misc", "miscellaneous", "tripods", "heads", "rigs",
  "מצלמה", "מצלמות", "עדשה", "עדשות", "אופטיקה", "פילטרים", "מסננים", "מדיה", "כרטיסים", "מוניטורים", "מוניטור", "וידאו", "אביזרים", "אביזרי מצלמה", "חשמל", "סוללות",
  "גריפ", "סאונד", "שונות", "חצובות", "ראשים", "פוקוס", "lens control", "camera grip", "aks", "wireless video", "video village", "recording", "legs",
  // colleagues' lists (Ofir 21.12)
  "וידאו אלחוטי", "חצובה", "חצובות ותמיכה", "חצובות ותמיכה למצלמה", "מאטבוקס ופולופוקוס", "מטבוקס ופולופוקוס", "מטבוקסים", "מאטבוקסים", "פולופוקוס", "כוח", "חשמל וסוללות",
  "עמדת פריקה", "כבלים", "תאורה", "אביזרי תאורה", "מחשב", "עזרים", "ציוד מצלמה", "power", "cables", "lighting", "data", "dit"]);
const IMP_QTY_WORD = "(?:pcs?|pieces?|units?|ea|יח'?|יח׳|יחידות|יחידה)";
const IMP_FACTOR = /(?:extender|tele-?converter|converter|doubler|expander|אקסטנדר|מכפיל|\bpl)\s*(?:[x×]\s?\d(?:\.\d)?|\d(?:\.\d)?\s?[x×])\s*\)?\s*$/i;
function impLine(raw, counted) {   // counted: the count is in a cell of its own, so a number at the start is part of the name
  let s = String(raw || "").replace(/[‎‏‪-‮⁦-⁩]/g, "").replace(/\s+/g, " ").trim().slice(0, IMP_MAX_LINE);
  // a WhatsApp chat export: "[20/12/2026, 10:15:22] Name: text" or "20/12/2026, 10:15 - Name: text"
  s = s.replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},? \d{1,2}:\d{2}(?::\d{2})?(?: ?[AP]M)?\]? ?(?:- )?[^:]{1,40}: /i, "");
  s = s.replace(/^(?:[\s•·▪●◦○■□▸►*>~_=+\-–—]|\p{Extended_Pictographic}|️)+/u, "").trim();
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return null;
  let qty = 0;
  const take = (re, i = 1) => { const m = s.match(re); if (!m) return false; const n = parseInt(m[i], 10); if (!(n >= 1 && n <= 999) || /^0/.test(m[i])) return false;   /* "ND – 03" is a density, not 3 */ qty = n; s = (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).trim(); return true; };
  // at the end: "x2", "×2", "2x", "2 pcs", "(2)", "- 2", "qty 2"; never an extender's factor ("אקסטנדר X2", "PLx2", Learning Curve 22.12)
  (!IMP_FACTOR.test(s) && (take(/(?:^|[\s,;:(\-–]+)(?:x|×|X)\s?(\d{1,3})\s*\)?\s*$/) ||
  take(new RegExp("[\\s,;:(\\-–]+(\\d{1,3})\\s*(?:x|×|X|\\*|" + IMP_QTY_WORD + ")\\.?\\s*\\)?\\s*$", "i")))) ||
  take(/\s*\((\d{1,3})\)\s*$/) ||
  take(/\s*(?:qty|quantity|כמות)\s*[:.]?\s*(\d{1,3})\s*$/i) ||
  take(/\s+[-–:]\s*(\d{1,3})\s*$/) ||
  // at the start: "2x", "2 x", "x2", "2 pcs", "2 -", or a bare number before a word ("2 Alexa Mini"); "1." and "1)" are only numbering
  take(new RegExp("^(\\d{1,3})\\s*(?:x|×|X|\\*|" + IMP_QTY_WORD + ")(?=\\s)\\s*[-–:]?\\s*", "i")) ||
  take(/^(?:x|×)\s?(\d{1,3})\s+/i) || take(/^(\d{1,3})\s*\*\s*(?=\S)/) || take(/\s*\*\s*(\d{1,3})\s*$/) ||   // "4*מייפר", "Mafer*4"
  take(/^(\d{1,3})\s*[-–:]\s+/) ||
  (!counted && !/^\d{1,3}[.)]\s/.test(s) && take(/^(\d{1,2})\s+(?=[\p{L}])(?!(?:mm|cm|m|k|gb|tb|v|w|wh|ft|inch|in|stop|stops)\b)/iu));
  s = s.replace(/(\d)\s*(?:מ["״']מ|ממ)(?![֐-׿])/g, "$1mm");   // "Simera-C 35 מ\"מ": 35mm, never a Hebrew note (Learning Curve 22.12)
  s = s.replace(/^\d{1,3}[.)]\s+/, "").replace(/^(?:[\s•·*\-–—:]|\p{Extended_Pictographic})+|[\s,;:\-–]+$/gu, "").trim();
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return null;
  const bare = impHeadFix(s.replace(/:$/, "").trim().toLowerCase());
  if (!qty && (/:$/.test(String(raw).trim()) || IMP_HEADS.has(bare) || (bare.split(" ").length <= 4 && /(^|\s)(list|gear list|camera list|רשימה|רשימת)(\s|$)/.test(bare))))
    return { head: s.replace(/:$/, "").trim() };   // a heading, or the list's own title ("Camera list", "רשימת ציוד")
  return { name: s, qty: qty || 1, saidQty: !!qty };
}
/* the list's own details are no gear: the production, the crew and their phones, the dates (Ofir's lists open with them) */
const IMP_META = /^(?:1st ac|2nd ac|ac|dop|dp|d\.o\.p\.?|director|producer|production(?: house| company)?|prod\.?|shooting days?|shoot days?|total|prep(?: day)?|shoot|dates?|location|phone|tel|הפקה|שם הפקה|שם ההפקה|בית הפקה|חברת הפקה|מפיק(?:ה)?|צלם(?:ת)?(?: ראשי(?:ת)?)?|ע\.? ?צלם(?:ת)?(?: ראשון| ראשונה)?|עוזר(?:ת)? צלם|במאי(?:ת)?|הכנה|יציאה|צילום|צילומים|החזרה|ימי צילום|סה"?כ|תאריך|לוקיישן|טלפון)\s*[:：]/i;
const impIsMeta = s => IMP_META.test(String(s).replace(/^[\s•·*\-–—]+/, "")) || /^\s*[:：]/.test(s) || (String(s).trim().split(/\s+/).length <= 3 && IMP_META.test(String(s).trim() + ":")) || /(?:\+972[\s-]?|\b0)5\d[\s-]?\d{3}[\s-]?\d{4}\b/.test(s) || /\s\/\/\s/.test(s);
// a heading's words → the catalog's section it speaks of (a hint for matching)
const IMP_SEC = [[/^(cameras?|מצלמה|מצלמות|גוף)$/, "camera"], [/^(lens(es)?|optics|עדשה|עדשות|אופטיקה)$/, "lens"], [/^(support|tripods?|heads|rigs|legs|חצובות|ראשים)$/, "support"],
  [/^(display|monitors?|video|wireless( video)?|video village|מוניטורים|מוניטור|וידאו)$/, "display"], [/^(media|cards|recording|מדיה|כרטיסים)$/, "media"], [/^(filters?|פילטרים|מסננים)$/, "filters"],
  [/^(power|batteries|חשמל|סוללות)$/, "power"], [/^((camera )?accessories|lens control|focus|follow focus|אביזרים|אביזרי מצלמה|פוקוס)$/, "accessories"], [/^((camera )?grip|גריפ)$/, "grip"], [/^(aks|misc|miscellaneous|other|שונות)$/, "aks"]];
// a heading's word as lists spell it: "Acssesories", "Accesories" are the accessories (Ofir 21.12)
const impHeadFix = t => String(t).replace(/\ba[cs]{1,3}e?s{1,2}e?or(?:y|ies|ys)\b/gi, "accessories");
const impSecOf = t => { const k = impHeadFix(String(t || "").toLowerCase()).replace(/:$/, "").replace(/\s+/g, " ").trim(); const m = IMP_SEC.find(([re]) => re.test(k)); return m ? m[1] : ""; };
const impHeadCell = c => { const t = c.split(IMP_PARA).join(" ").replace(/:$/, "").trim(); return (IMP_HEADS.has(impHeadFix(t.toLowerCase())) || impSecOf(t)) ? t : ""; };
// what follows an item in its own cell: its details (with…, the TX and RX of a set, a set's focal lengths), not more gear
const IMP_DETAIL = /^(?:with\b|w\/|w\\|incl\.?\b|including\b|\+|[-–]\s|\d+\s*x\s*(?:transmitters?|receivers?|tx|rx|bugs?)\b|(?:transmitters?|receivers?|tx|rx)\b|\(|\d+\s*lens(?:es)? set\b)/i;
const impNumsOnly = s => /\d/.test(s) && /^[\d\s,.\-–/()&+mm]+$/i.test(s.replace(/\b(?:to|x)\b/gi, " ").replace(/מ["״']?מ/g, "mm").replace(/(^|\s)ו-?(?=\d)/g, " "));   // "14, 18, 21 … 100mm", "1 to 2", "18 מ"מ, 25 מ"מ ו-100 מ"מ" (Ofir 21.12)
/* a table's row: a header row names the item and quantity columns; without one, the cells are read left to right: a section's name,
   a count, an item (as the app's own Word list lays them out, two sections side by side); an item's cell may hold more lines */
const IMP_NAME_COL = /^(item|items|description|desc|name|equipment|gear|product|פריט|פריטים|תיאור|שם|שם פריט|ציוד|מוצר)$/i;
const IMP_QTY_COL = /^(qty|qty\.|quantity|amount|units|pcs|#|כמות|כמ'|כמ׳|יח'|יח׳|יחידות)$/i;
const IMP_TITLE = /(?:^|[\s–-])(?:ציוד מצלמה|רשימת|רשימה|בדיקת ציוד)(?=$|[\s–:-])/, IMP_DATE = /(?:^|\D)\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?(?!\d)/;
const IMP_NOTE_W = new Set("לוודא חייבים חייב חובה במידה במידת להוסיף בדיקת בדיקה סופית עוזרי עוזר הפקה ההפקה תאריך צוות אופציה אופציונלי בהמשך טסטים טסט הערה הערות לגבי נצטרך לקחת ניקח להביא לבדוק צריך צריכים נדרש בבקשה תודה אישור למקרה במקרה חירום איתי בדגש".split(" "));
function impRows(text) {
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n").slice(0, IMP_MAX_LINES * 2);
  const out = [], gsec = ["", ""]; let cols = null, pend = 0, rowSz = "", secSz = "", cellKind = "", secKind = "";   // a size in a section's heading: its lines' size (Ofir 21.12)
  const note = t => { const last = out[out.length - 1]; if (last && !last.head) last.note = (last.note ? last.note + " · " : "") + t; };
  // one cell (or one plain line): its first line is the item, with the count from the cell before it; the lines under it are more
  //   items, or that item's details; "A \ 2x B" is two items
  // a heading or a line in Hebrew that says screw-in ("מתברגים + מתאמים לכל העדשות:", "פילטרים מתברגים לעדשות סוני", Ofir 21.12): the
  //   filters under it are screw-in ones, round, never the 4x5.6 of the row
  const screwy = t => !/[a-z]{2}/i.test(t) && /\bscrew-?in\b/i.test(impHeb(t));
  const cell = (c, qty, sec) => {
    let k = 0; cellKind = "";
    for (const para of c.split(IMP_PARA)) for (const [j, part] of para.split(/\s*\\\\\s*/).entries()) {
      const p0 = part.trim().replace(/(\d)\\(\d)/g, "$1/$2"); if (!p0) continue;   // 1\8 is 1/8
      const sz = p0.match(/^[:\s–-]*(\d+(?:\.\d+)?\s*["”]?\s*[x×]\s*\d+(?:\.\d+)?)["”]?[:\s–-]*$/i), hs = p0.match(/^(.+?)\s*[:：]\s*(\d+(?:\.\d+)?\s*["”]?\s*[x×]\s*\d+(?:\.\d+)?)["”]?\s*$/i);
      if (sz) { rowSz = sz[1]; continue; }
      if (screwy(p0)) { cellKind = /מתאמ|adapt|step/i.test(p0) ? "screw-in+" : "screw-in"; if (/[:：]\s*$/.test(p0)) secKind = cellKind; out.push({ raw: p0, head: p0.replace(/[:：]\s*$/, "") }); continue; }   // "פילטרים | 4x5.6 : …": the size of what this row of the list holds
      if (hs && impSecOf(hs[1])) { gsec[0] = impSecOf(hs[1]); secSz = hs[2]; out.push({ raw: p0, head: hs[1] }); continue; }   // "Filters: 4x5.6"
      if (impIsMeta(p0)) continue;
      // "Black Pro-Mist 1/8, 1/4": one line for each strength
      const fr = p0.match(/^(.*?\D)\s*(\d\/\d{1,2}(?:[\s,]+\d\/\d{1,2})+)\s*(.*)$/);
      for (let p of fr ? fr[2].split(/[\s,]+/).map(x => `${fr[1]} ${x} ${fr[3]}`.trim()) : [p0]) {
      // "Low Boy Stand - grip", "Pin Adaptor - display (for monitor stand)": the section it goes in, and a note (Ofir 21.12)
      let at = sec, extra = "";
      const sm = p.match(/^(.*?\S)\s*[-–]\s*([\p{L} ]{2,24}?)\s*(?:\(([^)]*)\))?\s*$/u);
      if (sm && impSecOf(sm[2])) { p = sm[1]; at = impSecOf(sm[2]); extra = (sm[3] || "").trim(); }
      const first = k++ === 0, last = out[out.length - 1];
      /* "SONY VENICE 6K +" and, under it, "+ Rialto + קייג' + …" (Ofir 21.12): what a "+" joins is part of the item, read part by part
         (a part the catalog has for sure its own line, the others under the item), not its note */
      if (!first && last && !last.head && ((/\+\s*$/.test(last.name) && !/^\d{1,3}\s*[x×*]/i.test(p)) || /^\+/.test(p))) { last.name = (last.name.replace(/\s*\+\s*$/, "") + " + " + p.replace(/^\+\s*/, "")).slice(0, 600); continue; }
      if (!first && (IMP_DETAIL.test(p) || impNumsOnly(p) || (j > 0 && !/^\d{1,3}\s*x\s/i.test(p)))) { note(p); continue; }
      const r = impLine(p, first && qty > 0); if (!r) continue;
      if (r.head) { const sc = impSecOf(r.head); if (sc) gsec[0] = sc; secSz = ""; secKind = ""; out.push({ raw: p, ...r }); continue; }
      if (first && qty && !r.saidQty) { r.qty = qty; r.saidQty = true; }
      const kind = cellKind || secKind;
      out.push({ raw: p, ...r, sec: at, ...(kind && (cellKind || at === "filters" || /\b(?:pola|polari[sz]\w*|v?nd|filters?|diffusion|pro-?mist|clear|uv|close-?up|soft ?fx|satin|glimmer\w*)\b/i.test(p)) ? { kindA: "screw-in", ...(kind.endsWith("+") ? { adapt: true } : {}) } : rowSz || secSz ? { anchor: rowSz || secSz } : {}) }); if (extra) note(extra);
      }
    }
  };
  for (const raw of lines) {
    rowSz = "";
    if (out.length >= IMP_MAX_LINES) break;
    const cells = raw.split("\t").map(c => c.trim()), full = cells.filter(Boolean);
    if (!full.length) continue;
    if (cells.length < 2) {
      const cq = full[0].match(/^(?:(\d{1,3})\s*[x×*]?|[x×]\s*(\d{1,3}))$/i);   // "1 x" on a line of its own: the count of the line under it (Ofir 21.12)
      if (cq && !/^0/.test(cq[1] || cq[2])) { pend = parseInt(cq[1] || cq[2], 10); continue; }
      cell(full[0], pend, gsec[0]); pend = 0; continue; }
    const ni = cells.findIndex(c => IMP_NAME_COL.test(c)), qi = cells.findIndex(c => IMP_QTY_COL.test(c));
    if (ni >= 0) { cols = { n: ni, q: qi }; continue; }   // the table's header
    if (qi >= 0 && full.length <= 3 && !cells.some(c => c.length > 3 && !IMP_QTY_COL.test(c) && /\p{L}{4}/u.test(c) && !/^(sku|code|price|notes?|הערות|מק"?ט|מחיר)$/iu.test(c))) { cols = { n: -1, q: qi }; continue; }
    if (cols && cols.n >= 0) {
      const q = cols.q >= 0 && /^\d{1,3}$/.test(cells[cols.q] || "") ? parseInt(cells[cols.q], 10) : 0;
      if (cells[cols.n]) cell(cells[cols.n], q, gsec[0]);
      continue;
    }
    const texts = full.filter(c => !/^[\d.,\s₪$€%-]+$/.test(c)), ints = full.filter(c => /^\d{1,3}$/.test(c));
    if (texts.length === 1 && ints.length <= 1 && !impHeadCell(texts[0])) {   // a name and its count, either way round (in the right-hand half: that half's section)
      const right = cells.length >= 4 && cells.indexOf(texts[0]) >= cells.length / 2;
      cell(texts[0], ints.length ? parseInt(ints[0], 10) : 0, gsec[right ? 1 : 0]); continue; }
    let q = 0, g = 0, item = false, label = false;
    cells.forEach((c, j) => {
      if (!c) return;
      const hd = impHeadCell(c);
      if (hd) { if (item || label || j >= cells.length / 2) g = 1; gsec[g] = impSecOf(hd) || hd.toLowerCase(); label = true; q = 0; return; }
      if (/^\d{1,3}$/.test(c)) { q = parseInt(c, 10); return; }
      if (/^[\d.,\s₪$€%-]+$/.test(c)) return;   // a price or a code
      if (item || (!label && j >= cells.length / 2)) g = 1;
      cell(c, q, gsec[g]); q = 0; item = true;
    });
  }
  // a list that says every line's count ("1* Easyrig"): a short line in Hebrew with none is its heading ("חצובה", "עמדת פריקה"; Ofir 21.12)
  const items = out.filter(r => !r.head);
  if (items.length >= 6 && items.filter(r => r.saidQty).length >= items.length * 0.6)
    for (const r of items) if (!r.saidQty && !/[a-z0-9]/i.test(r.name) && r.name.split(" ").length <= 3) { r.head = r.name; delete r.name; delete r.qty; }
  /* a line in Hebrew that is no gear (Ofir 21.12): the list's own title or date ("ציוד מצלמה 23-24.12", "בדיקת ציוד – יום שלם") is let go;
     a remark ("(חייבים להיות מאותו הסוג)", "להוסיף פליקן ריק…", "במידה והרונין לא מתאים…") is the note of the line above it */
  const res = [];
  for (const r of out) {
    const t = !r.head && r.name && !/[a-z]/i.test(r.name) ? r.name.replace(/[״"]/g, "\"") : "";
    if (t && (IMP_TITLE.test(t) || IMP_DATE.test(t))) { res.push({ raw: r.raw, head: r.name }); continue; }
    if (t && (/^\(.*\)\.?$/.test(t.trim()) || t.split(/[\s,.–-]+/).some(w => IMP_NOTE_W.has(w.replace(/^[והלבמש](?=\S{3})/, "")) || IMP_NOTE_W.has(w)))) {
      const last = [...res].reverse().find(x => !x.head);
      if (last) last.note = [last.note, t.replace(/^\(\s*|\s*\)\.?$/g, "")].filter(Boolean).join(" · ").slice(0, 200);
      continue;
    }
    if (r.name) r.name = r.name.replace(/\s*\+\s*$/, "");   // "Arri HI5 +" with nothing after it
    res.push(r);
  }
  return res;
}

/* --- matching a line to the house's catalog: the words they share, a rare word counting more; a number on the line (a focal length,
   a card's size, a model) must be on the item too --- */
const IMP_STOP = new Set(["the", "and", "for", "with", "of", "to", "a", "an", "in", "on", "mm", "inch", "in.", "lens", "lenses", "camera", "body", "w", "incl", "including", "&", "+", "stop", "stops"]);
const IMP_SYN = { alexa35: "alexa 35",
  minilf: "mini lf", cfexpress: "cfexpress", "cf-express": "cfexpress", cfast2: "cfast 2.0",
  ff: "full frame", fullframe: "full frame", ultraprime: "ultra prime", masterprime: "master prime", superspeed: "super speed",
  blackmagic: "blackmagic", bmpcc: "pocket cinema camera", ursa: "ursa", komodo: "komodo", teradek: "teradek", tilta: "tilta", smallhd: "smallhd", easyrig: "easyrig" };
/* the trade's many ways of writing one thing, made one (on the line and on the catalog's names alike): Hi Hat / High Hat, V-Lock / V-Mount,
   Mattebox / Matte Box, EZ-Rig / Easyrig, NDF / ND, ND Grad / NDG, SE / S.Edge / Soft Edge, Quad / 4-Way / 4CH charger, Ballhead Arm / Magic Arm… */
const IMP_CANON = [[/\bhi(?:gh)?[\s-]?hat\b/g, "hihat"], [/\bmatte[\s-]?box\b/g, "mattebox"], [/\bv[\s-]?(?:lock|mount)\b/g, "vmount"], [/\bgold[\s-]?mount\b/g, "goldmount"], [/\bb[\s-]?mount\b/g, "bmount"], [/\b(?:digital\s+)?slate\b/g, "clapper"],
  [/\bhandle\s+grips?\b|\bhand\s+grips\b/g, "hand grip"], [/\bsaddle\s?bag\b/g, "cinesaddle"],
  [/\bfocus[\s-]?bugs?\b/g, "focusbug"], [/\b(?:ez|easy)[\s-]?rig\b/g, "easyrig"], [/\bc[\s-]?force\b/g, "cforce"], [/\bd[\s-]?tap\b/g, "dtap"], [/\b(?:b\.?|black)[\s.-]*pro[\s-]?mist\b/g, "blackpromist"], [/\bwarm[\s.-]*pro[\s-]?mist\b/g, "warmpromist"], [/\b(?:(?:w\.?|white)[\s.-]*)?pro[\s-]?mist\b/g, "whitepromist"],   // B.Pro-Mist is the Black; Pro-Mist alone, the white (Ofir 21.12)
  [/\bblack[\s-]?magic\b/g, "blackmagic"], [/\b(?:ball[\s-]?head|magic)[\s-]?arms?\b/g, "magicarm"], [/\bs\s?4\s?[\/]?\s?i\b/g, "s4i"], [/\bnd[\s-]?grad(?:uated)?\b|\bndg\b/g, "ndg"],
  [/\bndf\b/g, "nd"], [/\b(?:full|plain|straight)[\s-]?nd\b|\bneutral[\s-]?density\b/g, "nd"], [/\bs\.?\s?edge\b|\bsoft[\s-]?edge\b/g, "softedge"], [/\bh\.?\s?edge\b|\bhard[\s-]?edge\b/g, "hardedge"], [/\b(?:4|four|quad)[\s-]?(?:ch|channel|way|bay)\b|\bquad\b/g, "4ch"],
  [/\b(?:2|two|dual)[\s-]?(?:ch|channel|way|bay)\b/g, "2ch"], [/\b(?:standard|tall)\s+(?:tripod\s+)?legs\b/g, "tall legs"], [/\bbaby\s+tripod\b/g, "baby legs"], [/\bzeiss\s+hs\b/g, "zeiss high speed"],
  [/\bcine[\s-]?saddle\b/g, "cinesaddle"], [/\b4\s*x\s*5\.65?\b/g, "4x5.6"], [/\badaptor\b/g, "adapter"], [/\bmicro[\s-]?sd\b/g, "microsd"], [/\bcf(?:ast)?[\s-]?express\b/g, "cfexpress"], [/\bcf[ex]\b(?=[\s-]*(?:type[\s-]?)?[ab]\b)/g, "cfexpress"], [/\bcfexpress[\s-]+([ab])\b/g, "cfexpress type $1"], [/(?<=\bcfexpress\b.*)\btype[\s-]?([ab])\b|\btype[\s-]?([ab])\b(?=(?:\s*\/\s*sd)?\s*(?:memory\s+)?(?:cards?|readers?|media|\d+\s*[gt]b?\b))/g, (m, x, y) => "type " + (x || y) + " type" + (x || y)],   // CFexpress Type A and Type B are other cards and readers: one word each (Import 29.12)
  [/\b(?:mark|mk)[\s-]?(iv|iii|ii|i|\d)\b/g, (m, v) => "mk" + ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][{ i: 1, ii: 2, iii: 3, iv: 4 }[v] || +v]],
  [/\b(iv|iii|ii)\b/g, (m, v) => "mk" + { ii: "two", iii: "three", iv: "four" }[v]],   // "GM II" is the MK2   // MK3 / Mark III / MKIII: a version, not a number to match
  [/\bset of \d+(?: lens(?:es)?)?\b|\b\d+[\s-]?lens(?:es)? set\b/g, "set"], [/\b\d+[\s-]?lens(?:es)?\s+(prime|zoom|cine)\s+set\b/g, "$1 set"],   // "7-Lens Prime Set" and the house's "8-Lens Prime Set": the same set, to check
  /* colleagues' lists in AC_Lists (21.12): O'Conor, FX-Lion, Nano 3, DZO, Assisst, a cube, an Israeli arm (Utopia's UT Arm), V-ND, a card's "1T" */
  [/\bocon+or\b/g, "oconnor"], [/\bfx[\s-]?lion\b/g, "fxlion"], [/\bnano[\s-]?(?:one|1)\b/g, "nano one"], [/\bnano[\s-]?(?:two|2)\b/g, "nano two"], [/\bnano[\s-]?(?:three|3)\b/g, "nano three"],
  [/\bdzo(?:[\s-]?film)?\b/g, "dzofilm"], [/\bassis+t\b/g, "assist"], [/\bsteady[\s-]?bag\b/g, "steadybag"], [/\brx\b/g, "receiver"], [/\bproxars?\b|\bclose[\s-]?up\b/g, "closeup"], [/\btx\b/g, "transmitter"], [/\b1\s*:\s*([1-4])\b/g, (m, n, at, s) => /splitter|switch|distribut|multi|matrix|converter|hub/.test(s) ? "1x" + n : "wireless video set rcv" + n] /* an HDMI splitter 1:4 is no wireless set (Ofir 21.12) */, [/\bdirector'?s?\s+kit\b/g, "directorkit"], /* "SmallHD 702 Directors Kit": the 702; the kit a help where the house has it */ [/\b(?:b\.?|black)[\s.-]*satin\b/g, "blacksatin"], [/\bgold[\s-]?diffusion(?:\s*\/\s*fx)?\b/g, "golddiffusion"], [/\bsoft[\s-]?fx\b/g, "softfx"], [/\bglimmer(?:[\s-]?glass|\s+fx)?\b/g, "glimmerglass"], [/\busb[\s-]?(?:\d(?:\.\d)?|c)\b/g, "usb"], [/\bcubes?\b/g, "apple box"], [/\bisraeli[\s-]?arms?\b/g, "ut arm"], [/\bbatteries\b/g, "battery"],
  [/\bbp[\s-]?([au])(?![a-z])/g, "bp$1 "], [/\bcharging\s+(?:station|hub|dock)\b/g, "charger"], [/\bpan[\s-]?bar\b/g, "panbar"], [/\btipods?\b/g, "tripod"], [/\bsplit[\s-]?(?:fx[\s-]?)?diopters?\b/g, "splitdiopter"], [/\bdiopters?\b/g, "closeup"],
  [/\bscrew[\s-]?(?:in|on)\b/g, "screwin"], [/\bpolari[sz](?:er|ing)\b/g, "pola"],
  /* colleagues' lists, overnight 21-22.12: plurals the stemmer misses, the trade's names for things */
  [/\b(cable|plate|case|tube|bowl|box|cage)e?s\b/g, "$1"], [/\bm[ae]t+[ae]l+[iy]ni\b/g, "matthellini"], [/\bpedan+ini\b/g, "pedanin"], [/\bchros[sz]?ie?l\b/g, "chrosziel"],
  [/\bez[\s-]?rig\b/g, "easyrig"], [/\bmini[\s-]max\b/g, "minimax"], [/\(?\bregular\s+to\s+regular\b\)?/g, "cable"], [/\btv\s+sets?\b|\btelevisions?\b/g, "tv"],
  [/\bmulti[\s-]?(?:card\s+)?readers?\b/g, "multireader"], [/\b(?:quad|4[\s-]?ch)[\s-]?split(?:ter)?s?(?:\s+4\s*[:x×]\s*1)?\b/g, "4ch multiviewer"], [/\baxs[\s-]?a?(\d{3,4})s(\d{2})(?:\/s\d{2})?\b/g, "axs $1 s$2"],
  [/\bmonitor\s+tree\b/g, "monitortree"], [/\bbolt\s+(\d{3,4})\s+(4k|6)\b/g, "bolt$2 $1"], [/\bbolt\s+(4k|6)\b/g, "bolt$1"], [/\bmirage\s+(?:set|kit)\b/g, "mirage mattebox"],
  /* the gap breakdown (ACC Boss 22.12): Hi-5, Nano One/Two/Three, one or double side, a BNC (jumper) is a cable, a quick-release plate is no head, a two-way converter */
  [/\bduv[ae]t(?:een|yne|ine)\b|\bblack\s+cloth\b|\bcloth\s+black\b/g, "duvetyne"], [/\b(?:\d+(?:\.\d+)?\s?k|\d{3,4}\s?w)\s+(?:light\s+)?stands?\b|\blight\s+stands?\b|\bc[\s-]?stands?\b/g, "lightstand"], [/\bhi[\s-]?5\b/g, "hi5"], [/\bnano\s+(one|two|three)\b/g, (m, n) => "nano " + { one: 1, two: 2, three: 3 }[n]], [/\b(?:one|single)[\s-]?sided?\b/g, "oneside"], [/\b(?:double|two)[\s-]?sided?\b/g, "doubleside"],
  [/\bjumper\s+bnc\b|\bbnc\s+jumpers?\b/g, "bnc cable"], [/(?<!\b(?:drum|wheelie|reel|pulley|splitter)\s+)\bbnc\b(?!\s*(?:cable|drum|splitter|wheelie|jumper|connector|barrel|adapter|t\b|reel|pulley))/g, "bnc cable"],  [/\bquick[\s-]?release\b(?=(?:\s+\w+){0,2}\s+(?:head|shoulder|baseplate|pad)\b)/g, "qrof"], [/\bquick[\s-]?release\b/g, "qrplate"], [/\bbi[\s-]?directional\b|\btwo[\s-]?way\b/g, "bidirectional"],
  [/\bmd[\s-]?(?:hx|cross)\b|\bupdowncross\s+hd\b/g, "$& bidirectional converter"],   // the two-way HDMI/SDI converters named by model alone (Data Research 29.12, makers' pages: decimator.com MD-HX, MD-CROSS; blackmagicdesign.com/products/miniconverters)
  [/\bstabl?e?[\s-]?arm\b/g, "stabil arm"], [/\bultra[\s-]?compact\b/g, "slim"], [/\b(?:usb[\s-]?c\s+)?pd\s+(?=slim\b)/g, ""], [/\bmagliner\s+hd\s*(?:long|xl)\b/g, "magliner hd xl"], [/\bg\.?\s*diffusion\b/g, "golddiffusion"], [/\bmd[\s-]?(?:quad|4[\s-]?ch)\b/g, "md 4ch multiviewer"],
  [/\badapter\s+lens\s+(?=ls[\s-]?\d)/g, "lens support "], [/\bd-?3004s\b/g, "d3004s 4ch vmount charger"], [/\belectric\s+360\S*\s+rotating\s+display\s+stand\b/g, "electric 360 rotating turntable"],
  [/\bbags?\s+(?:of\s+)?accessor(?:y|ies)\b|\baccessor(?:y|ies)\s+bags?\b|\baks\s+bags?\b/g, "aks bag"], [/\b(orca\s+)or[\s-]?(\d{2,3})\b/g, "$1$2"],   /* תיק אביזרים is the AKS bag; Orca OR-6 is Orca 6 (Ofir 21.12) */
  /* Utopia's rental forms (Import list, 22.12): "תיק מצלמה OR-10" is an Orca bag, and with an Orca named the bag is that one, not the AKS bag;
     ND IR is the IRND; a V-Lock with a number is that many Wh ("V-LOCK 290"), and V-Look is V-Lock misspelt; CFast 2.0 is CFast; a BNC reel is the drum */
  [/(?<!\borca\s+)\bor-(\d{1,3})\b/g, "orca $1"], [/\baks\s+bag\b(?=.*\borca\b)|(?<=\borca\b.*)\baks\s+bag\b/g, "bag"], [/\b(?:ir[\s-]?nd|nd[\s-]?ir)\b/g, "irnd"],
  [/\bv[\s-]?look\b/g, "vmount"], [/\b(vmount\s+)(\d{2,3})(?![\d.]|\s*(?:mm|wh?|v)\b)/g, "$1$2wh"], [/\bcfast\s*2(?:\.0)?\b/g, "cfast"], [/\bbnc\s+(?:reel|cable\s+drum)\b|\bcable\s+drum\s+bnc\b/g, "bnc drum"], [/\bbase[\s-]?plates?\b/g, "baseplate"],
  [/\bsplitter\s+anton(?:[\s-]?bauer)?\b|\banton(?:[\s-]?bauer)?\s+(?:d[\s-]?tap\s+)?splitter\b/g, "dtap splitter"],   // מפצל אנטון: an Anton/Bauer D-Tap splitter (Ofir 21.12)   // a screw-in (round) filter is never a 4x4 or 4x5.6 (Ofir 21.12)   // a diopter is a close-up; a split diopter is its own (Ofir 21.12)
  [/\b(?:ac[\s-]?(?:power(?:\s+(?:supply|adapter|adaptor|unit|cable))?|adapters?|adaptors?|mains)|mains(?:\s+power)?)\b/g, "acpower"],   // AC is mains power: an AC adapter, not the camera it is for (Ofir 21.12)   // Canon's BP-A is not Sony's BP-U; a charging station is a charger (Ofir 21.12)
  [/\bv[\s-]?nd\b|\bvari(?:able|o)?[\s-]?nd\b|\bnd[\s-]?(?:fader|vario)\b|\bfader[\s-]?nd\b/g, "vnd"], [/\b(\d+)\s?t\b(?!\s?\d)/g, "$1tb"],   // a variable ND by any name (V-ND, VND, ND Fader, Vario ND): one thing, never a plain ND (Ofir 21.12)
  [/\bmillimet(?:er|re)s?\b|(?<=\d\s?)mils?\b/g, "mm"], [/\binches\b/g, "inch"], [/\bchickens?\b/g, "dji ronin 4d camera"],   /* Ofir's slang 22.12: the chicken is the Ronin 4D (see IMP_HEB) */ /* spoken units (a list said aloud, Import list 22.12): Chrome writes "35 millimeters", "35 mil"; mil only after a number */
  [/\b(\d{1,3})\s?[-\u2013]\s?(\d{1,3})(?=\s?mm\b)/g, "$1 $2 rng$1x$2 "],   [/\(\d+\s*lens(?:es)?\)/g, " "]];   // a zoom's range is one word too: 22-60mm is that zoom   // "Set of 10 Lenses", "9 Lens Set", "(8 Lens)"
function impCanon(t) {
  for (const [re, to] of IMP_CANON) t = t.replace(re, to);
  if (/\bndg\b/.test(t)) t = t.replace(/\bse\b/g, "softedge").replace(/\bhe\b/g, "hardedge");   // ND Grad SE / HE
  return t;
}
function impToks(s) {
  let t = String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[″”“"]/g, " inch ").replace(/[’‘`´']/g, "").replace(/(^|[^\d.,])(\d+),(\d)(?![\d,])/g, "$1$2.$3")
    .replace(/\b([ft])\s*\/?\s*(\d+(?:\.\d+)?)\b/g, " stop$2 ");   // T2.8, f/2.8, T 2.8: one word, stop2.8
  t = impCanon(t);
  const out = [];
  /* a model's letters and digits together (FX3, A240, 2575D) are a word as well as its parts: the LMD-A240 is not the B240.
     A camera's 4K/6K and a lens's stop are words, not numbers: a line that names them where the house doesn't is still that item */
  const split = w => w.replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2").split(" ");
  const mixed = w => /[a-z]/.test(w) && /\d/.test(w) && !/^\d+(?:\.\d+)?(?:mm|cm|m|gb|tb|mb|wh|w|v|a|ah|ft|in|fps|x|p|hz|nits?|ch|kg|g|lb)$|^\d+(?:\.\d+)?x\d+(?:\.\d+)?$/.test(w);   // not a number and its unit (25mm, 512gb, 2x, 4x4)
  const raw = t.split(/[^a-z0-9.֐-׿]+/).map(w => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
  const words = raw.flatMap((w, i) => {
    const a = raw[i - 1] || "", join = i && !/^stop|^rng/.test(a + w) && a.length <= 5 && ((/^[a-z]+$/.test(a) && /^\d+$/.test(w)) || (mixed(a) && /^[a-z]{1,3}$/.test(w))) ? ["+" + a + w] : [];   // "RS 4" is the RS4, "BM5 WR" the BM5WR: a help where it fits, never a loss (+)
    if (/^rng\d|^directorkit$/.test(w)) return ["+" + w, ...join];   // a range: a help where the item has it
    if (/^\d{1,2}k$|^stop\d|^rcv\d$/.test(w)) return [w, ...join];
    if (mixed(w)) { const p = split(w); return [...(w.length >= 3 && p.length > 1 ? [w] : []), ...p, ...join]; }
    return [...(/[a-z]/.test(w) && /\d/.test(w) ? split(w) : [w]), ...join]; });
  for (let w of words) {
    if (w[0] === "+") { out.push(w); continue; }
    const syn = IMP_SYN[w]; if (syn) { for (const x of syn.split(" ")) if (!IMP_STOP.has(x)) out.push(x); continue; }
    if (IMP_STOP.has(w)) continue;
    if (/^\d+\.0+$/.test(w)) w = w.replace(/\.0+$/, "");
    else if (w.length > 3 && /[^aeiousx]s$/.test(w)) w = w.slice(0, -1);   // jumpers / jumper, rods / rod
    out.push(w);
  }
  return out;
}
const impNum = w => /^\d+(?:\.\d+)?$/.test(w);
// words of one kind that exclude each other: a battery mount, a card, a grad's edge, a plain ND or a grad
const IMP_GFAM = new Set(["blacksatin", "softfx", "golddiffusion", "glimmerglass", "blackpromist", "whitepromist", "warmpromist", "closeup", "splitdiopter", "milvus", "qrplate", "bidirectional", "lightstand"]);   // kinds of diffusion (and a close-up, Ofir 21.12): a line naming one is that kind
const IMP_KINDS = [["aks", "sand", "sandbag", "flag", "steadybag", "rat"], ["oneside", "doubleside"],["pyxis", "pocket"], ["mini", "pro"], ["bolt4k", "bolt6"], ["vmount", "goldmount", "bmount", "tb50", "bpu", "bpa", "fz100", "e6", "blf19"], ["cfast", "cfexpress", "sd", "microsd", "sxs", "xqd", "codex", "ssd", "redmag", "axs"], ["typea", "typeb"], ["softedge", "hardedge"], ["nd", "ndg", "vnd"], ["blackpromist", "whitepromist", "warmpromist"], ["bpa", "bpu"], ["rcv1", "rcv2", "rcv3", "rcv4"],["mkone", "mktwo", "mkthree", "mkfour", "mkfive"], ["hihat", "baby", "short", "tall"]].map(a => new Set(a));   // camera supports: a hi-hat is never baby, short or tall legs (Import list 23.12)   // a version: IS III is not the IS II
// what a thing is for, beside what it is: a line and an item that differ in one of these are different things
const IMP_ROLE = ["reader", "charger", "cable", "adapter", "adaptor", "case", "plate", "stand", "hub", "cage", "rod", "bracket", "remote", "housing", "underwater", "acpower", "vnd", "closeup", "tv", "cloth", "monitortree", "macro", "dock"];   // dock: a drive's dock is not the drive (Import list 23.12)
/* a kind of thing a list names without a model, and how the houses' items of that kind are called */
/* a camera named by its body alone ("תרנגולת", "DJI Ronin 4D"; ACC Boss ruling 22.12): the house's bodies of it, not its Flex or accessories.
   One body is found for sure; two or more (6K and 8K) are to check; a line naming the 6K or 8K takes that one. w: the line, it: the body's name */
const IMP_BODY = [{ w: /^(?:dji\s+)?ronin\s*4d(?:\s+(?:4[\s-]?axis|cinema|camera|[68]k))*$/i, it: /\bronin\s*4d\b/i, not: /flex|extension|handgrip|grip|plate|kit|cage|motor|transmitter|tx\d?\b|battery|backpack|bag|headlock|lens|focus/i }];
// a kind that comes in types: a line naming the kind without its type is to check, even where the house has one of it ("CFexpress Reader"; ACC Boss 29.12)
const IMP_SAYTYPE = [{ w: "cfexpress", of: ["typea", "typeb"] }];
const IMP_TYPES = [{ w: /^(?!.*\btop[\s-]*handle).*\bhandles?\b/i, it: /\b(?:hand\s*grip|handgrip|handles?)\b/i, not: /gimbal|\brs[\s-]?\d|ronin|nucleus|wireless|power|control|top handle/i },   // "זוג ידיות טילטה ספוג": the house's camera handles, to choose (Ofir 21.12)
  { w: /^(?!.*\b(?:nano|mini|micro)\b).*\bv[\s-]?(?:lock|mount|look)\b(?:.*\bbatter(?:y|ies)\b|\s*\d{2,3}\s*(?:wh?\b)?(?![\d.]|\s*mm))|^(?!.*\b(?:nano|mini|micro|charger|plate)\b).*\b\d{2,3}\s*wh?\b.*\bv[\s-]?(?:lock|look)\b/i, it: /\bv[\s-]?(?:lock|mount)\b.*\bbatter|\bbatter.*\bv[\s-]?(?:lock|mount)\b|\b\d{2,3}\s*wh\b.*\bv[\s-]?(?:lock|mount)\b|\bv[\s-]?(?:lock|mount)\b.*\b\d{2,3}\s*wh\b/i, not: /plate|charger|adapter|cable|dummy|tilta|holder/i },
  { w: /\bshoulder\s*(?:rigs?|sets?|kits?)\b/i, it: /\bshoulder\s*(?:rig|set|kit|pad)\b/i, not: /strap|gimbal|ronin/i }, { w: /\bnp[\s-]?f\b(?![\s-]?\d)/i, it: /\bnp-?f\d/i },   // "כותפת" (a shoulder rig), "סוללה NP-F": the house's of that kind (Utopia's forms, 22.12)
  // "Medium Size V-Lock Batteries": the house's V-Mount batteries, to choose (colleagues' lists 22.12)
  { w: /\bduv[ae]t(?:een|yne|ine)\b|\bblack\s+cloth\b|\bcloth\s+black\b/i, it: /\bsolid\s+black\b|\bblack\s+solid\b|\bduv[ae]t(?:een|yne|ine)\b/i },   // בד שחור / duvetyne: the house's black solids, to choose the size (ACC Boss 22.12)
  { w: /\bmulti[\s-]?(?:card\s+)?readers?\b/i, it: /\b[a-z]+\s*\/\s*[a-z]+\b.*\breader\b|\bmulti\b.*\breader\b/i },   // a multi card reader: the house's readers of several card kinds (Ofir 21.12)
  { w: /\b(?:laptops?|notebooks?|computers?|pcs?)\b(?!\s*(?:tripod|mount))/i, it: /\b(?:macbook|laptop|notebook|zenbook|thinkbook|latitude)\b(?!\s*(?:stand|case|bag))/i },
  { w: /\bmotors?\b[^]*\bpan[\s-]?bar\b/i, it: /\bc[\s-]?force\s+mini\b/i }];   // the motor of a cmotion Pan-Bar: a cforce mini or mini RF, nothing else (Ofir 21.12)
/* a camera's batteries, named by the camera ("FX3 Batteries", Ofir 21.12): read as the battery the maker made for it */
const IMP_BATT = [[/\b(?:sony\s+)?(?:fx3|fx30|a7\s?s\s?(?:iii|3)|a7\s?r?\s?(?:iii|iv|v|3|4|5)|a1|a9|a6600|a6700)\b/gi, "NP-FZ100"],
  [/\b(?:sony\s+)?(?:fx6|fx9|fs7|fs5)\b/gi, "BP-U"],
  [/\b(?:canon\s+)?(?:c70|c80|c200|c400|c300\s*(?:mk|mark)?\s*(?:ii|iii|2|3)|c500\s*(?:mk|mark)?\s*(?:ii|2))\b/gi, "BP-A"],
  [/\b(?:canon\s+)?(?:eos\s+)?(?:r5|r6|r7|5d\s*(?:mk|mark)?\s*(?:ii|iii|iv|2|3|4)?)\b|\b(?:bmpcc|blackmagic\s+pocket(?:\s+cinema\s+camera)?)\s*4k\b/gi, "LP-E6"],
  [/\b(?:panasonic\s+)?(?:lumix\s+)?gh5s?\b/gi, "DMW-BLF19"],
  [/\b(?:panasonic\s+)?(?:lumix\s+)?(?:dc-?)?gh[67]\b/gi, "DMW-BLK22"],   // Panasonic: the DC-GH6 (help.na.panasonic.com battery page) and the DC-GH7 (Complete Guide DVQP3109, eww.pavc.panasonic.co.jp/dscoi/DC-GH7/html/DC-GH7_DVQP3109_eng/0011.html: "The battery that can be used with the camera is DMW-BLK22"; the BLF19 fits only with limits) take the DMW-BLK22 (ACC Boss rulings 28.12, Data Research)
  [/\b(?:dji\s+)?(?:ronin\s+4d|ronin\s+2|4d)(?:\s+(?:4-axis\s+)?(?:cinema\s+)?camera)?(?:\s+[68]k)?\b/gi, "DJI TB50"]];   // the Ronin 4D's (and Ronin 2's) battery is the TB50 (Ofir 21.12)
const IMP_BATTNM = /\bbatter(?:y|ies)\b|\bbatts?\b|\b(?:np-?f[a-z]*\d+|bp-?u\d*|bp-?a\d*|lp-?e\d+|en-?el\d+|dmw-?bl\w+|tb\d{2}|wb37)\b/i;   // an item that is a battery by its name, whatever category the house keeps it in
const impBattFor = t => /\b(?:batter(?:y|ies)|batts?)\b/i.test(t) && !/\b(?:v[\s-]?(?:lock|mount)|gold[\s-]?mount|b[\s-]?mount|brick|block|dummy)\b/i.test(t) ? IMP_BATT.reduce((s, [re, b]) => s.replace(re, b), t) : t;
let IMP_IX = null;
function impIndex(hid) {
  const key = hid + ":" + ITEM.size;
  if (IMP_IX && IMP_IX.key === key) return IMP_IX;
  const items = [], df = new Map(), sku = new Map(), skuNd = new Map();   // sku: Utopia's codes, as its own lists print them after the name
  for (const [id, e] of ITEM) {
    if (e.h.id !== hid || e.it.removed) continue;
    const name = e.it.name || "", own = impToks(/\bnd/i.test(name) && !e.it.ndset ? name.replace(/\bnd[a-z]*\b[^]*$/i, impNdDens) : name).map(w => w.replace(/^\+/, "")), brand = impToks(e.it.brand).map(w => w.replace(/^\+/, ""));
    const toks = new Set([...own, ...brand, ...(e.it.site_name ? impToks(e.it.site_name).map(w => w.replace(/^\+/, "")) : [])]);
    const set = e.it.lens && e.it.lens.set ? new Set(String(e.it.lens.focals || "").match(/\d+(?:\.\d+)?/g) || [])   // a lens set: the focal lengths in it
      : e.it.ndset ? new Set(e.it.ndset.map(x => String(parseFloat(x.d)))) : null;   // an ND set: its densities
    items.push({ id, name, toks, own: new Set(own), nums: new Set([...own].filter(impNum)), flat: flat(name), set, sec: e.it.section || "" });
    if (e.it.sku) { const k = String(e.it.sku).toLowerCase(); if (!sku.has(k)) sku.set(k, []); sku.get(k).push(id); }
    for (const x of e.it.ndset || []) if (x.sku) { const k = String(x.sku).toLowerCase(); sku.set(k, [id]); skuNd.set(k, x.d); }   // one filter of a set, by its own code
  }
  for (const it of items) for (const w of it.toks) df.set(w, (df.get(w) || 0) + 1);
  const N = Math.max(1, items.length), idf = w => Math.log(1 + N / (df.get(w) || 3));   // a word the house never uses (a typo, "Directors"): counts as a rare word, not the rarest
  const mixed = w => /[a-z]/.test(w) && /\d/.test(w) && !/^stop|^rng/.test(w);   // a model's letters and digits as one word: a help to a line that writes it so, no loss to one that doesn't
  for (const it of items) it.w = [...it.own].filter(w => !mixed(w)).reduce((a, w) => a + idf(w), 0) || 1;
  // the makers in this house: one named on a line that the item isn't by makes it another item ("ARRI Rota Pola" is not the Nisi one)
  const brands = new Set();
  for (const [, e] of ITEM) if (e.h.id === hid && e.it.brand && !/generic/i.test(e.it.brand)) for (const w of impToks(e.it.brand)) if (w.length > 2 && !impNum(w)) brands.add(w);
  const skuPre = new Set([...sku.keys()].map(k => k.split("-")[0]));
  return (IMP_IX = { key, items, idf, df, sku, brands, skuPre, skuNd });
}
// an item called "X For Y": the words of X (null when the name has no "for")
const IMP_FORHEAD = new WeakMap();
const impForHead = it => { if (!IMP_FORHEAD.has(it)) { const p = String(it.name || "").split(/\s+for\s+/i); IMP_FORHEAD.set(it, p.length > 1 && p[0].trim() ? new Set(impToks(p[0])) : null); } return IMP_FORHEAD.get(it); };
function impScore(ix, toks, f, it, role = toks) {   // role: the words of what the line names itself, without its brackets or what comes with it ("+ Charger")
  if (f && f === it.flat) return 1;
  let have = 0, all = 0, ownHit = 0, miss = 0, inSet = 0;
  for (const w of toks) {
    if (w[0] === "+") { const v = ix.idf(w.slice(1)); if (it.toks.has(w.slice(1))) { have += v; all += v; if (it.own.has(w.slice(1))) ownHit += v; } else if (ix.df.get(w.slice(1))) all += 0.3 * v; continue; }   // a joined pair: counts where the item has it; a little against one without it when the house has it elsewhere
    if (w === "screwin") continue;   // a mark of the kind, not a word to find (below)
    const v = ix.idf(w); all += v;
    if (it.toks.has(w)) { have += v; if (it.own.has(w)) ownHit += v; }
    else if (impNum(w) && it.set && it.set.has(w)) { have += v * 0.8; inSet++; }
    else if (/^\d{2}$/.test(w) && [...it.nums].some(x => x.startsWith(w + "."))) have += v * 0.8;   // a screen's 18″ where the house writes 18.4″
    else if (/[a-z]/.test(w) && /\d/.test(w) && w.replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2").split(" ").every(x => it.toks.has(x))) have += v * 0.9;   // "RS4" where the house writes "RS 4"   // "Cooke S4 25mm" when the house has the 25 only in its set
    else if (impNum(w)) miss++;
  }
  if (!all || !have) return 0;
  const recall = have / all, prec = Math.min(1, ownHit / it.w);
  let sc = 0.7 * recall + 0.3 * prec;
  if (miss) sc *= Math.pow(0.45, miss);   // a number on the line that the item doesn't have: most likely another item
  const lost = [...it.nums].filter(n => !toks.includes(n)).length;   // the item's own numbers the line didn't say
  if (lost) sc *= Math.pow(0.9, lost);
  if (f && f.length >= 6 && it.flat.includes(f)) sc = Math.max(sc, 0.82);
  if (toks.some(w => ix.brands.has(w) && !it.toks.has(w))) sc *= 0.7;
  { const rz = w => /^\d{1,2}k$/.test(w), a = toks.filter(rz); if (a.length && [...it.toks].some(rz) && !a.some(w => it.toks.has(w))) sc *= 0.5; }   // a 12K is not the 6K
  if (toks.some(w => IMP_GFAM.has(w) && !it.toks.has(w))) sc *= 0.4;
  for (const w of ["receiver", "transmitter"]) if (toks.includes(w) && !it.toks.has(w)) sc *= 0.75;   // "Ultra 7 RX": the one with the receiver   // a Black Satin is no Proxar, a Soft FX no IRND (Ofir 21.12)
  for (const fam of IMP_KINDS) if (toks.some(w => fam.has(w) && !it.toks.has(w)) && [...it.toks].some(w => fam.has(w) && !toks.includes(w))) sc *= 0.5;   // V-Mount is not B-Mount
  if (IMP_ROLE.some(w => role.includes(w) !== it.toks.has(w))) sc *= 0.7;   /* an SD card is not an SD card reader, nor a camera its cable */
  if (role.includes("acpower") && !it.toks.has("acpower")) sc *= 0.6;
  { const h = impForHead(it), rw = h && role.filter(w => w[0] !== "+" && !impNum(w) && it.toks.has(w)); if (rw && rw.length && rw.every(w => !h.has(w))) sc *= 0.6; }   /* "15mm rods" is not the "Shoulder Pad For 15mm Rods", a bridge plate not the "Lens Support For … Bridge Plate": the line names what the item is for (Utopia's forms, 22.12) */   // AC power for a camera is never the camera (Ofir 21.12)
  if (toks.includes("screwin") && /\b(?:4|5\.65?|6(?:\.6)?)\s*["”]?\s*x\s*(?:4|5\.65?|6(?:\.6)?)\b/i.test(it.name)) sc *= 0.4;   // a screw-in filter is never a 4x4 or 4x5.6 (Ofir 21.12)
  if (inSet && !toks.includes("set")) sc = Math.min(sc, IMP_SURE - 0.01);   // one lens of a set: never taken for the whole set without asking
  return Math.min(0.99, sc);
}
// how sure: "sure" goes in as it is; "maybe" asks (the best few to choose from); "none" is typed in
const IMP_SURE = 0.8, IMP_MAYBE = 0.45;
// ND densities as the trade writes them: 03, -0.3, (3,6,9), Tiffen's "ND 3" → 0.3 (on the line, and on the catalog's names: AG's "Tiffen ND 3 Filter")
const impNdDens = m => m.replace(/(^|[\s(,\u2013-])-?0?\.?([369])(?=[\s),]|$)/g, "$1 0.$2").replace(/\b0([369])\b/g, "0.$1");
/* the trade's words in Hebrew (Ofir 21.12, colleagues' lists: "\u05d0\u05d9\u05d6\u05d9\u05e8\u05d9\u05d2 \u05d5\u05e8\u05d9\u05d5 5", "\u05d6\u05db\u05d8\u05dc\u05e8 20", "\u05de\u05d8\u05e2\u05df \u05e8\u05d1\u05d9\u05e2\u05d9\u05d4"): read as the catalog's
   words; a prefix \u05d5/\u05dc/\u05d4/\u05d1/\u05de/\u05e9 is let go when the word is known without it. Other Hebrew stays out of the match */
const IMP_HEB = { "\u05e1\u05d8": "set", "\u05de\u05ea\u05d0\u05dd": "adapter", "\u05de\u05ea\u05d0\u05de\u05d5\u05ea": "adapter", "\u05d7\u05e6\u05d5\u05d1\u05d4": "tripod", "\u05d7\u05e6\u05d5\u05d1\u05d5\u05ea": "tripod", "\u05e1\u05d8\u05e0\u05d3": "stand", "\u05e2\u05d3\u05e9\u05d4": "lens", "\u05e2\u05d3\u05e9\u05ea": "lens", "\u05e2\u05d3\u05e9\u05d5\u05ea": "lenses",
  "\u05de\u05e9\u05d3\u05e8": "transmitter", "\u05de\u05e7\u05dc\u05d8": "receiver", "\u05de\u05e7\u05dc\u05d8\u05d9\u05dd": "receivers", "\u05e1\u05d5\u05dc\u05dc\u05d4": "battery", "\u05e1\u05d5\u05dc\u05dc\u05d5\u05ea": "batteries", "\u05d1\u05d9\u05d9\u05d1\u05d9": "baby legs", "\u05d4\u05d9\u05d9\u05d4\u05d8": "hi hat", "\u05d4\u05d9\u05d9\u05d4\u05d0\u05d8": "hi hat",
  "\u05e7\u05d5\u05d5\u05d9\u05e7-\u05e8\u05dc\u05d9\u05e1": "quick release", "\u05e7\u05d5\u05d5\u05d9\u05e7-\u05e8\u05d9\u05dc\u05d9\u05e1": "quick release", "\u05de\u05d8\u05e2\u05df": "charger", "\u05e7\u05d5\u05e8\u05d0": "reader", "\u05db\u05e8\u05d8\u05d9\u05e1\u05d9\u05dd": "card", "\u05db\u05e8\u05d8\u05d9\u05e1": "card", "\u05de\u05d2\u05dc\u05d9\u05d9\u05e0\u05e8": "magliner",
  "\u05e0\u05e0\u05d5-\u05e7\u05dc\u05de\u05e4": "nano clamp", "\u05e7\u05d9\u05d9\u05d2'": "cage", "\u05e7\u05d9\u05d9\u05d2": "cage", "\u05de\u05e4\u05e6\u05dc": "splitter", "\u05e4\u05d5\u05dc\u05d5\u05e4\u05d5\u05e7\u05d5\u05e1": "follow focus", "\u05e4\u05d5\u05dc\u05d5-\u05e4\u05d5\u05e7\u05d5\u05e1": "follow focus", "\u05de\u05d0\u05e8\u05d9\u05da": "extension", "\u05de\u05d0\u05e8\u05d9\u05db\u05d9\u05dd": "extension",
  "\u05e8\u05d1\u05d9\u05e2\u05d9\u05d4": "4", "\u05e9\u05d9\u05e9\u05d9\u05d4": "6", "\u05d6\u05d5\u05d2\u05d9": "2", "\u05db\u05d1\u05dc": "cable", "\u05db\u05d1\u05dc\u05d9\u05dd": "cable", "\u05db\u05d1\u05dc\u05d9": "cable", "\u05d8\u05e8\u05d9\u05d2\u05e8": "trigger", "\u05d6\u05db\u05d8\u05dc\u05e8": "sachtler", "\u05d0\u05dc\u05d7\u05d5\u05d8\u05d9": "wireless", "\u05d0\u05e7\u05e1\u05d8\u05e0\u05d3\u05e8": "extender",
  "\u05de\u05d8\u05d1\u05d5\u05e7\u05e1": "mattebox", "\u05de\u05d8\u05d1\u05d5\u05e7\u05e1\u05d9\u05dd": "mattebox", "\u05de\u05d0\u05d8\u05d1\u05d5\u05e7\u05e1": "mattebox", "\u05e8\u05d2\u05dc\u05d9\u05d9\u05dd": "legs", "\u05d0\u05d9\u05d6\u05d9\u05e8\u05d9\u05d2": "easyrig", "\u05d0\u05d9\u05d6\u05d9-\u05e8\u05d9\u05d2": "easyrig", "\u05d5\u05e8\u05d9\u05d5": "vario", "\u05e1\u05d8\u05d3\u05d9-\u05d1\u05d2": "steadybag",
  "\u05d9\u05d3\u05d9\u05ea": "handle", "\u05d9\u05d3\u05d9\u05d5\u05ea": "handles", "\u05d8\u05d9\u05dc\u05d8\u05d4": "tilta", "\u05d0\u05d5\u05df-\u05d1\u05d5\u05e8\u05d3": "on board", "\u05d5\u05d9\u05dc\u05d5\u05e7": "v-mount", "\u05d5\u05d9-\u05dc\u05d5\u05e7": "v-mount", "\u05e8\u05d5\u05e0\u05e4\u05d5\u05e8\u05d3": "ronford", "\u05d2\u05e8\u05d9\u05e4-\u05e1\u05d8\u05e0\u05d3": "grip stand",
  "\u05d2'\u05d0\u05de\u05e4\u05e8": "jumper", "\u05e4\u05dc\u05d8\u05ea": "plate", "\u05e4\u05dc\u05d8\u05d4": "plate", "\u05e1\u05dc\u05d9\u05d9\u05d8": "slate", "\u05de\u05d5\u05e0\u05d9\u05d8\u05d5\u05e8": "monitor", "\u05de\u05d5\u05e0\u05d9\u05d8\u05d5\u05e8\u05d9\u05dd": "monitor", "\u05de\u05de\u05d9\u05e8": "converter", "\u05e6\u05de\u05e6\u05dd": "iris", "\u05de\u05e0\u05d5\u05e2": "motor",
  "\u05de\u05e0\u05d5\u05e2\u05d9\u05dd": "motors", "\u05e8\u05d0\u05e9": "head", "\u05e4\u05dc\u05d9\u05e7\u05df": "pelican", "\u05e1\u05d8\u05d3\u05d9-\u05e7\u05d0\u05dd": "steadicam", "\u05e1\u05d8\u05d3\u05d9\u05e7\u05d0\u05dd": "steadicam", "\u05db\u05d5\u05ea\u05e4\u05ea": "shoulder rig", "\u05de\u05d9\u05e0\u05d9-\u05d2\u05e8\u05d9\u05e4": "mini grip", "\u05ea\u05d5\u05e9\u05d1\u05ea": "mount",
  "\u05e1\u05d5\u05e0\u05d9": "sony", "\u05dc\u05e4\u05d8\u05d5\u05e4": "laptop", "\u05de\u05d7\u05e9\u05d1": "laptop", "\u05de\u05e7\u05e1\u05d9\u05de\u05d4": "maxima", "\u05e8\u05d5\u05e0\u05d9\u05df": "ronin", "\u05e4\u05d9\u05e0\u05d1\u05d5\u05e7\u05e1": "pinbox", "\u05d0\u05e0\u05d8\u05d5\u05df": "anton bauer", "\u05d0\u05d5\u05e7\u05d5\u05e0\u05d5\u05e8": "oconnor", "\u05d0\u05d5'\u05e7\u05d5\u05e0\u05d5\u05e8": "oconnor",
  "\u05e7\u05dc\u05de\u05e4": "clamp", "\u05de\u05d9\u05d9\u05e4\u05e8": "mafer clamp", "\u05d8\u05dc\u05e1\u05e7\u05d5\u05e4\u05d9": "telescopic", "\u05d8\u05dc\u05e1\u05e7\u05d5\u05e4\u05d9\u05dd": "telescopic", "\u05d3\u05d5\u05dc\u05d9": "dolly", "\u05e1\u05dc\u05d9\u05d9\u05d3\u05e8": "slider", "\u05d2'\u05d9\u05d1": "jib", "\u05e4\u05d9\u05dc\u05d8\u05e8": "filter", "\u05e4\u05d9\u05dc\u05d8\u05e8\u05d9\u05dd": "filters",
  "\u05e4\u05d5\u05dc\u05d4": "pola", "\u05e4\u05d5\u05dc\u05d0\u05e8\u05d9\u05d9\u05d6\u05e8": "polarizer", "\u05d3\u05d9\u05d5\u05e4\u05d8\u05e8": "diopter", "\u05d3\u05d9\u05d5\u05e4\u05d8\u05e8\u05d9\u05dd": "diopters", "\u05de\u05e6\u05dc\u05de\u05d4": "camera", "\u05de\u05e6\u05dc\u05de\u05ea": "camera", "\u05e7\u05d5\u05de\u05d1\u05d5": "combo", "\u05d5\u05d9\u05d3\u05d0\u05d5": "video", "\u05d0\u05d9\u05e0\u05d8\u05e8\u05e7\u05d5\u05dd": "intercom",
  "\u05d0\u05d5\u05d6\u05e0\u05d9\u05d5\u05ea": "headset", "\u05de\u05d9\u05e7\u05e8\u05d5\u05e4\u05d5\u05df": "microphone", "\u05d8\u05d9\u05d9\u05de\u05e7\u05d5\u05d3": "timecode", "\u05db\u05d9\u05e1\u05d5\u05d9": "cover", "\u05d2\u05e9\u05dd": "rain", "\u05de\u05d2\u05e9": "tray" };
/* more of the trade's Hebrew (21.12): brands and models as crews spell them, grip and power slang, optics, filters, media and units.
   Gathered from the catalogs, Utopia's Hebrew pages and the words in colleagues' lists (AC_Lists); words that are also everyday Hebrew are left out */
Object.assign(IMP_HEB, {
  "\u05d0\u05e8\u05d9": "arri", "\u05d0\u05d0\u05e8\u05d9": "arri", "\u05d0\u05e8\u05e8\u05d9": "arri", "\u05d0\u05dc\u05e7\u05e1\u05d4": "alexa", "\u05d0\u05dc\u05db\u05e1\u05d4": "alexa",
  "\u05d0\u05dc\u05e7\u05e1\u05d0": "alexa", "\u05d0\u05dc\u05e7\u05e1\u05d4-\u05de\u05d9\u05e0\u05d9": "alexa mini", "\u05d4\u05d9\u05d9\u05e4\u05d9\u05d9\u05d1": "hi-5",
  "\u05d4\u05d9\u05d9-\u05e4\u05d9\u05d9\u05d1": "hi-5", "\u05e1\u05d9\u05d2\u05e0\u05e6'\u05e8": "signature", "\u05e1\u05d9\u05d2\u05e0\u05e6\u05e8": "signature",
  "\u05e1\u05d9\u05d2\u05e0\u05d9\u05d9\u05e6'\u05e8": "signature", "\u05e1\u05d5\u05e4\u05e8\u05d9\u05dd-\u05e4\u05e8\u05d9\u05d9\u05dd": "supreme prime",
  "\u05d0\u05d5\u05dc\u05d8\u05e8\u05d4": "ultra", "\u05d0\u05d5\u05dc\u05d8\u05e8\u05d4-\u05e4\u05e8\u05d9\u05d9\u05dd": "ultra prime",
  "\u05d0\u05d5\u05dc\u05d8\u05e8\u05d4\u05e4\u05e8\u05d9\u05d9\u05dd": "ultra prime", "\u05de\u05d0\u05e1\u05d8\u05e8-\u05e4\u05e8\u05d9\u05d9\u05dd": "master prime",
  "\u05de\u05d0\u05e1\u05d8\u05e8\u05e4\u05e8\u05d9\u05d9\u05dd": "master prime", "\u05e4\u05e8\u05d9\u05d9\u05dd": "prime", "\u05e4\u05e8\u05d9\u05d9\u05de\u05d9\u05dd": "prime",
  "\u05e6\u05d9\u05d9\u05e1": "zeiss", "\u05e6\u05d9\u05e1": "zeiss", "\u05d6\u05d9\u05d9\u05e1": "zeiss", "\u05e7\u05d5\u05e7": "cooke", "\u05e7\u05d5\u05e7\u05e1": "cooke",
  "\u05e7\u05d5\u05e7\u05d9\u05dd": "cooke", "\u05e4\u05e0\u05db\u05e8\u05d5": "panchro", "\u05e4\u05e0\u05e7\u05e8\u05d5": "panchro", "\u05d0\u05e0\u05d2'\u05e0\u05d9\u05d5": "angenieux",
  "\u05d0\u05e0\u05d6'\u05e0\u05d9\u05d5": "angenieux", "\u05d0\u05e0\u05d2\u05e0\u05d9\u05d5": "angenieux", "\u05d0\u05d5\u05e4\u05d8\u05d9\u05de\u05d5": "optimo",
  "\u05e4\u05d5\u05d2'\u05d9\u05e0\u05d5\u05df": "fujinon", "\u05e4\u05d5\u05d2\u05d9\u05e0\u05d5\u05df": "fujinon", "\u05e4\u05d5\u05d2'\u05d9": "fujinon",
  "\u05e4\u05d5\u05d2'\u05d9\u05e4\u05d9\u05dc\u05dd": "fujifilm", "\u05e7\u05d1\u05e8\u05d9\u05d5": "cabrio", "\u05e7\u05e0\u05d5\u05df": "canon", "\u05e7\u05d0\u05e0\u05d5\u05df": "canon",
  "\u05e1\u05d9\u05d2\u05de\u05d0": "sigma", "\u05e1\u05d9\u05d2\u05de\u05d4": "sigma", "\u05dc\u05d9\u05d9\u05e7\u05d4": "leica", "\u05dc\u05d9\u05e7\u05d4": "leica",
  "\u05dc\u05d9\u05d9\u05e5": "leitz", "\u05dc\u05d9\u05e5": "leitz", "\u05e1\u05d5\u05de\u05d9\u05dc\u05d5\u05e7\u05e1": "summilux", "\u05e1\u05d5\u05de\u05d9\u05e7\u05e8\u05d5\u05df": "summicron",
  "\u05e1\u05d5\u05de\u05d9\u05e7\u05e8\u05d5\u05e0\u05d9\u05dd": "summicron", "\u05e7\u05d5\u05d0\u05d4": "kowa", "\u05e7\u05d5\u05d5\u05d4": "kowa", "\u05dc\u05d5\u05de\u05d5": "lomo",
  "\u05d8\u05d5\u05e7\u05d9\u05e0\u05d4": "tokina", "\u05dc\u05d0\u05d5\u05d0\u05d4": "laowa", "\u05dc\u05d0\u05d5\u05d5\u05d4": "laowa", "\u05dc\u05d0\u05d5\u05d5\u05d0\u05d4": "laowa",
  "\u05e1\u05de\u05d9\u05d0\u05e0\u05d2": "samyang", "\u05e1\u05de\u05d9\u05d9\u05e0\u05d2": "samyang", "\u05e1\u05d9\u05e8\u05d5\u05d9": "sirui", "\u05d0\u05d8\u05dc\u05e1": "atlas",
  "\u05d0\u05d5\u05e8\u05d9\u05d5\u05df": "orion", "\u05e0\u05e0\u05d5\u05de\u05d5\u05e8\u05e3": "nanomorph", "\u05d3\u05d6\u05d5": "dzofilm", "\u05de\u05d8\u05d1\u05d5\u05e0\u05e1": "metabones",
  "\u05e1\u05e4\u05d9\u05d3-\u05d1\u05d5\u05e1\u05d8\u05e8": "speed booster", "\u05e1\u05e4\u05d9\u05d3\u05d1\u05d5\u05e1\u05d8\u05e8": "speed booster",
  "\u05e4\u05e8\u05d5\u05e7\u05e1\u05e8": "proxar", "\u05e9\u05e0\u05d9\u05d9\u05d3\u05e8": "schneider", "\u05e9\u05e0\u05d9\u05d9\u05d3\u05e8\u05d9\u05dd": "schneider",
  "\u05d8\u05d9\u05e4\u05df": "tiffen", "\u05d8\u05d9\u05e4\u05d0\u05df": "tiffen", "\u05e4\u05e8\u05d5\u05de\u05d9\u05e1\u05d8": "pro-mist", "\u05e4\u05e8\u05d5-\u05de\u05d9\u05e1\u05d8": "pro-mist",
  "\u05d2\u05dc\u05d9\u05de\u05e8": "glimmerglass", "\u05d2\u05dc\u05d9\u05de\u05e8\u05d2\u05dc\u05d0\u05e1": "glimmerglass", "\u05e0\u05d9\u05e1\u05d9": "nisi",
  "\u05e4\u05d9\u05e7\u05e1\u05dc\u05d9\u05d5\u05df": "fxlion", "\u05d5\u05e0\u05e6\u05d9\u05d4": "venice", "\u05d5\u05e0\u05d9\u05e1": "venice", "\u05d5\u05e0\u05d9\u05e6'\u05d4": "venice",
  "\u05e8\u05d9\u05d0\u05dc\u05d8\u05d5": "rialto", "\u05d1\u05d5\u05e8\u05d0\u05e0\u05d5": "burano", "\u05e7\u05d5\u05de\u05d5\u05d3\u05d5": "komodo", "\u05e8\u05d0\u05e4\u05d8\u05d5\u05e8": "raptor",
  "\u05e8\u05e4\u05d8\u05d5\u05e8": "raptor", "\u05d5\u05d9-\u05e8\u05d0\u05e4\u05d8\u05d5\u05e8": "v-raptor", "\u05de\u05d5\u05e0\u05e1\u05d8\u05e8\u05d5": "monstro",
  "\u05e4\u05d9\u05e7\u05e1\u05d9\u05e1": "pyxis", "\u05e4\u05e0\u05e1\u05d5\u05e0\u05d9\u05e7": "panasonic", "\u05e4\u05e0\u05d0\u05e1\u05d5\u05e0\u05d9\u05e7": "panasonic",
  "\u05dc\u05d5\u05de\u05d9\u05e7\u05e1": "lumix", "\u05d5\u05e8\u05d9\u05e7\u05d0\u05dd": "varicam", "\u05d1\u05dc\u05e7\u05de\u05d2'\u05d9\u05e7": "blackmagic",
  "\u05d1\u05dc\u05d0\u05e7\u05de\u05d2'\u05d9\u05e7": "blackmagic", "\u05d1\u05dc\u05e7\u05de\u05d2\u05d9\u05e7": "blackmagic", "\u05e4\u05d5\u05e7\u05d8": "pocket",
  "\u05d0\u05d5\u05e8\u05e1\u05d4": "ursa", "\u05e4\u05e0\u05d8\u05d5\u05dd": "phantom", "\u05d2\u05d5\u05e4\u05e8\u05d5": "gopro", "\u05d2\u05d5-\u05e4\u05e8\u05d5": "gopro",
  "\u05d0\u05d9\u05e0\u05e1\u05d8\u05d4": "insta360", "\u05d3\u05d9-\u05d2'\u05d9-\u05d0\u05d9\u05d9": "dji", "\u05d3\u05d9\u05d2'\u05d9\u05d0\u05d9\u05d9": "dji", "\u05de\u05d5\u05d1\u05d9": "movi",
  "\u05e4\u05e8\u05d9\u05e4\u05dc\u05d9\u05d9": "freefly", "\u05d8\u05e8\u05d3\u05e7": "teradek", "\u05d8\u05e8\u05d4-\u05d3\u05e7": "teradek", "\u05d8\u05e8\u05d4\u05d3\u05e7": "teradek",
  "\u05d1\u05d5\u05dc\u05d8": "bolt", "\u05d0\u05d8\u05d5\u05de\u05d5\u05e1": "atomos", "\u05d0\u05d8\u05de\u05d5\u05e1": "atomos", "\u05e0\u05d9\u05e0\u05d2'\u05d4": "ninja",
  "\u05e0\u05d9\u05e0\u05d2\u05d4": "ninja", "\u05e9\u05d5\u05d2\u05d5\u05df": "shogun", "\u05d4\u05d5\u05dc\u05d9\u05dc\u05e0\u05d3": "hollyland",
  "\u05d4\u05d5\u05dc\u05d9-\u05dc\u05e0\u05d3": "hollyland", "\u05e7\u05d5\u05e1\u05de\u05d5": "cosmo", "\u05d5\u05e7\u05e1\u05d9\u05e1": "vaxis", "\u05d0\u05e7\u05e1\u05d5\u05df": "accsoon",
  "\u05e4\u05d5\u05e8\u05d8\u05e7\u05d9\u05d6": "portkeys", "\u05d8\u05e8\u05e0\u05e1\u05d5\u05d9\u05d3\u05d0\u05d5": "transvideo", "\u05e1\u05de\u05d5\u05dc\u05e8\u05d9\u05d2": "smallrig",
  "\u05e1\u05de\u05d5\u05dc-\u05e8\u05d9\u05d2": "smallrig", "\u05d6\u05e7\u05d5\u05d8\u05d5": "zacuto", "\u05e9\u05d9\u05d9\u05e4": "shape", "\u05d5\u05d5\u05d3\u05df": "wooden camera",
  "\u05db\u05e8\u05d5\u05d6\u05d9\u05dc": "chrosziel", "\u05db\u05e8\u05d5\u05d6\u05d9\u05d9\u05dc": "chrosziel", "\u05e7\u05e8\u05d5\u05d6\u05d9\u05dc": "chrosziel",
  "\u05e1\u05d9\u05de\u05d5\u05e9\u05df": "cmotion", "\u05e1\u05d9-\u05de\u05d5\u05e9\u05df": "cmotion", "\u05e1\u05d9\u05de\u05d5\u05e9\u05e0\u05d9\u05dd": "cmotion",
  "\u05e4\u05e8\u05e1\u05d8\u05d5\u05df": "preston", "\u05e4\u05e8\u05e1\u05d8\u05d5\u05e0\u05d9\u05dd": "preston", "\u05d5\u05e7\u05d0\u05e1": "vocas", "\u05d5\u05d5\u05e7\u05d0\u05e1": "vocas",
  "\u05d8\u05e0\u05d2\u05e8\u05d9\u05df": "bright tangerine", "\u05d0\u05d5\u05e8\u05e7\u05d4": "orca", "\u05d8\u05e0\u05d8\u05e7\u05dc": "tentacle",
  "\u05d8\u05e0\u05d8\u05e7\u05dc\u05d9\u05dd": "tentacle", "\u05e7\u05d5\u05d3\u05e7\u05e1": "codex", "\u05d0\u05e0\u05d2'\u05dc\u05d1\u05d9\u05e8\u05d3": "angelbird",
  "\u05d0\u05e0\u05d2\u05dc\u05d1\u05d9\u05e8\u05d3": "angelbird", "\u05e1\u05e0\u05d3\u05d9\u05e1\u05e7": "sandisk", "\u05dc\u05e7\u05e1\u05e8": "lexar",
  "\u05e4\u05e8\u05d5\u05d2\u05e8\u05d9\u05d9\u05d3": "prograde", "\u05e4\u05e8\u05d5-\u05d2\u05e8\u05d9\u05d9\u05d3": "prograde", "\u05d5\u05d9\u05e0\u05d8\u05df": "vinten",
  "\u05d5\u05d5\u05d9\u05e0\u05d8\u05df": "vinten", "\u05e7\u05e8\u05d8\u05d5\u05e0\u05d9": "cartoni", "\u05d6\u05d0\u05db\u05d8\u05dc\u05e8": "sachtler",
  "\u05d6\u05db\u05d8\u05dc\u05e8\u05d9\u05dd": "sachtler", "\u05e4\u05dc\u05d5\u05d8\u05e7": "flowtech", "\u05e4\u05dc\u05d5-\u05d8\u05e7": "flowtech",
  "\u05d0\u05d5\u05e7\u05d5\u05e0\u05e8": "oconnor", "\u05d0\u05d5-\u05e7\u05d5\u05e0\u05d5\u05e8": "oconnor", "\u05de\u05e0\u05e4\u05e8\u05d5\u05d8\u05d5": "manfrotto",
  "\u05de\u05d0\u05e0\u05e4\u05e8\u05d5\u05d8\u05d5": "manfrotto", "\u05de\u05ea\u05d9\u05d5\u05e1": "matthews", "\u05de\u05ea'\u05d9\u05d5\u05e1": "matthews",
  "\u05de\u05d8\u05d9\u05d5\u05e1": "matthews", "\u05d0\u05d5\u05d5\u05e0\u05d2'\u05e8": "avenger", "\u05d0\u05d1\u05e0\u05d2'\u05e8": "avenger", "\u05e4\u05e0\u05ea\u05e8": "panther",
  "\u05e4\u05e0\u05d8\u05e8": "panther", "\u05d3\u05e0\u05d4-\u05d3\u05d5\u05dc\u05d9": "dana dolly", "\u05d3\u05d5\u05e8\u05d5\u05d5\u05d9\u05d9": "doorway dolly",
  "\u05d2\u05dc\u05d9\u05d3\u05e7\u05d0\u05dd": "glidecam", "\u05d2\u05dc\u05d9\u05d9\u05d3-\u05e7\u05d0\u05dd": "glidecam", "\u05e4\u05dc\u05d5\u05d0\u05d5\u05e1\u05d9\u05df": "flowcine",
  "\u05e4\u05dc\u05d5\u05e1\u05d9\u05df": "flowcine", "\u05e1\u05d8\u05d3\u05d9\u05e7\u05dd": "steadicam", "\u05d8\u05e0\u05d2\u05d5": "tango",
  "\u05d0\u05d9\u05d6\u05d9-\u05e8\u05d9\u05d9\u05d2": "easyrig", "\u05d0\u05d9\u05d6\u05d9\u05e8\u05d9\u05d9\u05d2": "easyrig",
  "\u05d0\u05e0\u05d8\u05d5\u05df-\u05d1\u05d0\u05d5\u05d0\u05e8": "anton bauer", "\u05d1\u05d1\u05d5\u05d1": "bebob", "\u05d1\u05d9-\u05d1\u05d5\u05d1": "bebob",
  "\u05e4\u05dc\u05d9\u05e7\u05e0\u05d9\u05dd": "pelican", "\u05de\u05d2\u05dc\u05d9\u05d9\u05e0\u05e8\u05d9\u05dd": "magliner", "\u05e0\u05d5\u05d2\u05d4": "noga",
  "\u05de\u05d2'\u05d9\u05e7-\u05d0\u05e8\u05dd": "magic arm", "\u05de\u05d2\u05d9\u05e7-\u05d0\u05e8\u05dd": "magic arm", "\u05e7\u05d5\u05d1": "apple box",
  "\u05e7\u05d5\u05d1\u05d9\u05dd": "apple box", "\u05e7\u05d5\u05d1\u05d9\u05d9\u05d4": "apple box", "\u05e7\u05d5\u05d1\u05d9\u05d4": "apple box", "\u05e7\u05d5\u05d1\u05d9\u05d5\u05ea": "apple box",
  "\u05d0\u05e4\u05dc-\u05d1\u05d5\u05e7\u05e1": "apple box", "\u05d0\u05e4\u05dc\u05d1\u05d5\u05e7\u05e1": "apple box", "\u05d0\u05e4\u05dc-\u05d1\u05d5\u05e7\u05e1\u05d9\u05dd": "apple box",
  "\u05d2'\u05d0\u05d1\u05e8": "jabar", "\u05d2\u05d0\u05d1\u05e8": "jabar", "\u05d2'\u05d1\u05e8": "jabar", "\u05e7\u05d5\u05d1\u05d9\u05e7\u05d5": "cubico",
  "\u05e4\u05e0\u05e7\u05d9\u05d9\u05e7": "apple box", "\u05e1\u05e0\u05d3\u05d1\u05d2": "sandbag", "\u05e1\u05e0\u05d3-\u05d1\u05d2": "sandbag", "\u05e1\u05e0\u05d3\u05d1\u05d0\u05d2": "sandbag",
  "\u05e9\u05e7-\u05d7\u05d5\u05dc": "sand bag", "\u05e9\u05e7\u05d9": "bag", "\u05e9\u05e7\u05d9\u05dd": "bag", "\u05de\u05e9\u05e7\u05d5\u05dc\u05ea": "weight",
  "\u05de\u05e9\u05e7\u05d5\u05dc\u05d5\u05ea": "weight", "\u05e1\u05d9-\u05e1\u05d8\u05e0\u05d3": "c-stand", "\u05e1\u05d9\u05e1\u05d8\u05e0\u05d3": "c-stand",
  "\u05e1\u05d9-\u05e1\u05d8\u05e0\u05d3\u05d9\u05dd": "c-stand", "\u05d2\u05e8\u05d9\u05e4\u05e1\u05d8\u05e0\u05d3": "c-stand", "\u05e1\u05d8\u05e0\u05d3\u05d9\u05dd": "stand",
  "\u05d2\u05e8\u05d9\u05e4": "grip", "\u05e6\u05d1": "turtle", "\u05d8\u05e8\u05d8\u05dc": "turtle", "\u05e8\u05d5\u05dc\u05e8": "high roller",
  "\u05d4\u05d9\u05d9-\u05e8\u05d5\u05dc\u05e8": "high roller", "\u05d5\u05d5\u05d9\u05e0\u05d3-\u05d0\u05e4": "wind-up stand", "\u05e8\u05d9\u05d9\u05d6\u05e8": "riser",
  "\u05de\u05d9\u05d9\u05e4\u05e8\u05d9\u05dd": "mafer clamp", "\u05de\u05d9\u05e4\u05e8": "mafer clamp", "\u05e1\u05d5\u05e4\u05e8-\u05de\u05d9\u05d9\u05e4\u05e8": "super mafer clamp",
  "\u05e1\u05d5\u05e4\u05e8-\u05e7\u05dc\u05de\u05e4": "super clamp", "\u05e1\u05d5\u05e4\u05e8\u05e7\u05dc\u05de\u05e4": "super clamp", "\u05e7\u05dc\u05de\u05e4\u05d9\u05dd": "clamp",
  "\u05e7\u05dc\u05d0\u05de\u05e4": "clamp", "\u05e7\u05dc\u05d0\u05de\u05e4\u05d9\u05dd": "clamp", "\u05de\u05ea\u05dc\u05d9\u05e0\u05d9": "matthellini clamp",
  "\u05de\u05d8\u05dc\u05d9\u05e0\u05d9": "matthellini clamp", "\u05de\u05d0\u05ea\u05dc\u05d9\u05e0\u05d9": "matthellini clamp", "\u05d1\u05d9\u05d2-\u05d1\u05df": "big ben",
  "\u05d1\u05d9\u05d2\u05d1\u05df": "big ben", "\u05e7\u05dc\u05d9\u05e4\u05e1": "spring clamp", "\u05e7\u05dc\u05d9\u05e4\u05e1\u05d9\u05dd": "spring clamp",
  "\u05e4\u05d8\u05e0\u05d8": "carpenter clamp", "\u05e4\u05d8\u05e0\u05d8\u05d9\u05dd": "carpenter clamp", "\u05d2\u05d0\u05e4\u05e8-\u05d2\u05e8\u05d9\u05e4": "gaffer grip",
  "\u05de\u05d2'\u05d9\u05e7": "magic arm", "\u05de\u05d2\u05d9\u05e7": "magic arm", "\u05de\u05d2'\u05d9\u05e7\u05d9\u05dd": "magic arm", "\u05d0\u05e8\u05dd": "arm",
  "\u05d6\u05e8\u05d5\u05e2": "arm", "\u05d6\u05e8\u05d5\u05e2\u05d5\u05ea": "arm", "\u05d0\u05d5\u05e4\u05e1\u05d8": "offset arm", "\u05d0\u05d5\u05e3-\u05e1\u05d8": "offset arm",
  "\u05d4\u05d9\u05e1\u05d8": "offset arm", "\u05d2\u05e8\u05d9\u05e4-\u05d0\u05e8\u05dd": "grip arm", "\u05d2\u05e8\u05d9\u05e4-\u05d4\u05d3": "grip head",
  "\u05d2\u05e8\u05d9\u05e4\u05d4\u05d3": "grip head", "\u05d9\u05d5\u05d8\u05d9-\u05d0\u05e8\u05dd": "ut arm", "\u05d7\u05e6\u05d5\u05d1\u05ea": "tripod", "\u05e8\u05d2\u05dc\u05d9\u05dd": "legs",
  "\u05dc\u05d2\u05e1": "legs", "\u05d1\u05d9\u05d9\u05d1\u05d9-\u05dc\u05d2\u05e1": "baby legs", "\u05d1\u05d9\u05d9\u05d1\u05d9\u05dc\u05d2\u05e1": "baby legs",
  "\u05d1\u05d9\u05d9\u05d1\u05d9\u05d6": "baby legs", "\u05d4\u05d9\u05d9\u05d4\u05d0\u05d8\u05d9\u05dd": "hi hat", "\u05d4\u05d9\u05d9-\u05d4\u05d0\u05d8": "hi hat",
  "\u05d4\u05d9\u05d9-\u05d4\u05d8": "hi hat", "\u05d4\u05d9-\u05d4\u05d0\u05d8": "hi hat", "\u05d4\u05d9-\u05d4\u05d8": "hi hat", "\u05e1\u05e4\u05e8\u05d3\u05e8": "spreader",
  "\u05e1\u05e4\u05e8\u05d3\u05e8\u05d9\u05dd": "spreader", "\u05e1\u05e4\u05e8\u05d9\u05d9\u05d3\u05e8": "spreader", "\u05d1\u05d5\u05dc": "bowl", "\u05d1\u05d0\u05d5\u05dc": "bowl",
  "\u05d1\u05d5\u05dc\u05d9\u05dd": "bowl", "\u05e8\u05d0\u05e9\u05d9\u05dd": "head", "\u05de\u05d5\u05e0\u05d5\u05e4\u05d5\u05d3": "monopod",
  "\u05de\u05d5\u05e0\u05d5\u05e4\u05d5\u05d3\u05d9\u05dd": "monopod", "\u05d7\u05d3\u05e8\u05d2\u05dc": "monopod", "\u05e4\u05d3\u05e1\u05d8\u05dc": "pedestal", "\u05d3\u05d0\u05e6'": "dutch head",
  "\u05e7\u05d5\u05d5\u05d9\u05e7": "quick release", "\u05e7\u05d5\u05d5\u05d9\u05e7\u05d9\u05dd": "quick release", "\u05e7\u05d5\u05d5\u05d9\u05e7-\u05e8\u05d9\u05dc\u05d9\u05d6": "quick release",
  "\u05e7\u05d5\u05d5\u05d9\u05e7\u05e8\u05d9\u05dc\u05d9\u05e1": "quick release", "\u05e8\u05d9\u05dc\u05d9\u05e1": "release", "\u05e8\u05dc\u05d9\u05e1": "release",
  "\u05d9\u05d5\u05e8\u05d5": "euro", "\u05e7\u05dc\u05d9\u05e7\u05e8": "clicker", "\u05e6\u05e4\u05e8\u05d3\u05e2": "frog", "\u05e9\u05d0\u05e7\u05dc": "carabiner",
  "\u05e7\u05e8\u05d1\u05d9\u05e0\u05e8": "carabiner", "\u05e7\u05e8\u05d1\u05d9\u05e0\u05d4": "carabiner", "\u05d5\u05e1\u05d8": "vest", "\u05d5\u05d5\u05e1\u05d8": "vest",
  "\u05e1\u05d8\u05d1\u05d9\u05dc": "stabil", "\u05e1\u05d8\u05d3\u05d9\u05d1\u05d2": "steadybag", "\u05e1\u05d8\u05d3\u05d9-\u05d1\u05d0\u05d2": "steadybag",
  "\u05e1\u05d8\u05d3\u05d9\u05d1\u05d0\u05d2": "steadybag", "\u05e1\u05d8\u05d3\u05d9-\u05d1\u05d2\u05d9\u05dd": "steadybag", "\u05e1\u05d9\u05e0\u05e1\u05d0\u05d3\u05dc": "cinesaddle",
  "\u05e1\u05d9\u05df-\u05e1\u05d0\u05d3\u05dc": "cinesaddle", "\u05e1\u05d0\u05d3\u05dc": "cinesaddle", "\u05e4\u05d5\u05de\u05e4\u05d4": "suction cup",
  "\u05e4\u05d5\u05de\u05e4\u05d5\u05ea": "suction cup", "\u05d5\u05d0\u05e7\u05d5\u05dd": "vacuum", "\u05de\u05d2\u05e0\u05d8": "magnet", "\u05de\u05d2\u05e0\u05d8\u05d9\u05dd": "magnet",
  "\u05de\u05ea\u05e7\u05d5\u05df": "mount", "\u05e8\u05db\u05d1": "car", "\u05de\u05e1\u05d9\u05dc\u05d4": "track", "\u05de\u05e1\u05d9\u05dc\u05d5\u05ea": "track",
  "\u05d8\u05e8\u05d0\u05e7": "track", "\u05d8\u05e8\u05e7": "track", "\u05d8\u05e8\u05d0\u05e7\u05d9\u05dd": "track", "\u05d8\u05e8\u05d9\u05d6": "wedge",
  "\u05d8\u05e8\u05d9\u05d6\u05d9\u05dd": "wedge", "\u05e7\u05dc\u05d9\u05df": "wedge", "\u05e7\u05dc\u05d9\u05e0\u05d9\u05dd": "wedge", "\u05d5\u05d5\u05d2'": "wedge",
  "\u05d5\u05d5\u05d3\u05d2'": "wedge", "\u05e7\u05e8\u05e9": "planks", "\u05e7\u05e8\u05e9\u05d9\u05dd": "planks", "\u05e4\u05dc\u05e0\u05e7\u05d9\u05dd": "planks",
  "\u05e4\u05d3\u05e0\u05d9\u05df": "pedanin", "\u05e4\u05dc\u05e1": "leveler", "\u05e4\u05dc\u05e1\u05d9\u05dd": "leveler", "\u05de\u05e4\u05dc\u05e1": "leveler",
  "\u05d2\u05dc\u05d2\u05dc\u05d9\u05dd": "wheels", "\u05d2\u05dc\u05d2\u05dc": "wheels", "\u05d3\u05d5\u05dc\u05d9\u05d9\u05dd": "dolly",
  "\u05d3\u05d5\u05e8-\u05d5\u05d5\u05d9\u05d9": "doorway dolly", "\u05d1\u05d0\u05d8-\u05d3\u05d5\u05dc\u05d9": "butt dolly", "\u05e1\u05e7\u05d9\u05d9\u05d8\u05e8": "skater",
  "\u05e1\u05e7\u05d9\u05d9\u05d8": "skate dolly", "\u05e1\u05dc\u05d9\u05d9\u05d3\u05e8\u05d9\u05dd": "slider", "\u05d2'\u05d9\u05d1\u05d9\u05dd": "jib", "\u05de\u05e0\u05d5\u05e3": "crane",
  "\u05e7\u05e8\u05d9\u05d9\u05df": "crane", "\u05e4\u05dc\u05d0\u05d2": "flag", "\u05e4\u05dc\u05d0\u05d2\u05d9\u05dd": "flag", "\u05d3\u05d2\u05dc": "flag", "\u05d3\u05d2\u05dc\u05d9\u05dd": "flag",
  "\u05e7\u05d0\u05d8\u05e8": "cutter", "\u05e7\u05d0\u05d8\u05e8\u05d9\u05dd": "cutter", "\u05e4\u05dc\u05d5\u05e4\u05d9": "floppy", "\u05de\u05e1\u05d2\u05e8\u05ea": "frame",
  "\u05de\u05e1\u05d2\u05e8\u05d5\u05ea": "frame", "\u05e1\u05e7\u05e8\u05d9\u05dd": "scrim", "\u05de\u05e9\u05d9": "silk", "\u05d5\u05d5\u05e9": "grid cloth",
  "\u05d5\u05d5\u05e9-\u05d5\u05d5\u05e9": "grid cloth", "\u05d2\u05e8\u05d9\u05e4\u05d5\u05dc\u05d9\u05df": "griffolyn", "\u05d1\u05d8\u05e8\u05e4\u05dc\u05d9\u05d9": "butterfly",
  "\u05d1\u05d8\u05e8\u05e4\u05dc\u05d0\u05d9": "butterfly", "\u05d0\u05d5\u05d1\u05e8\u05d4\u05d3": "overhead", "\u05e7\u05dc\u05e7\u05e8": "polystyrene",
  "\u05e7\u05dc\u05e7\u05e8\u05d9\u05dd": "polystyrene", "\u05e4\u05d5\u05de\u05e7\u05d5\u05e8": "foamcore", "\u05e4\u05d5\u05dd-\u05e7\u05d5\u05e8": "foamcore",
  "\u05e7\u05d9\u05dc\u05e9\u05d5\u05df": "foamcore fork", "\u05e7\u05d9\u05dc\u05e9\u05d5\u05e0\u05d9\u05dd": "foamcore fork", "\u05e8\u05e4\u05dc\u05e7\u05d8\u05d5\u05e8": "reflector",
  "\u05e8\u05e4\u05dc\u05e7\u05d8\u05d5\u05e8\u05d9\u05dd": "reflector", "\u05de\u05d7\u05d6\u05d9\u05e8": "reflector", "\u05de\u05d7\u05d6\u05d9\u05e8\u05d9\u05dd": "reflector",
  "\u05d1\u05d0\u05d5\u05e0\u05e1": "bounce", "\u05d1\u05d5\u05e0\u05e1": "bounce", "\u05e6\u05d9\u05e0\u05d5\u05e8": "pipe", "\u05e6\u05d9\u05e0\u05d5\u05e8\u05d5\u05ea": "pipe",
  "\u05e4\u05d9\u05d9\u05e4": "pipe", "\u05de\u05d5\u05d8": "rods", "\u05de\u05d5\u05d8\u05d5\u05ea": "rods", "\u05e7\u05e8\u05d5\u05e1-\u05e4\u05d5\u05dc": "cross pole",
  "\u05d1\u05d0\u05e8\u05d6": "rods", "\u05d1\u05d0\u05e8\u05d9\u05dd": "rods", "\u05e8\u05d5\u05d3\u05d9\u05dd": "rods", "\u05d1\u05e0\u05d2'\u05d9": "bungee",
  "\u05d1\u05d0\u05e0\u05d2'\u05d9": "bungee", "\u05d1\u05e0\u05d2\u05d9": "bungee", "\u05e8\u05e6\u05d5\u05e2\u05d4": "strap", "\u05e8\u05e6\u05d5\u05e2\u05d5\u05ea": "strap",
  "\u05e8\u05e6\u05d5\u05e2\u05ea": "strap", "\u05e8\u05d0\u05e6'\u05d8": "ratchet strap", "\u05e8\u05e6'\u05d8": "ratchet strap", "\u05e1\u05d8\u05e8\u05e4": "strap",
  "\u05d1\u05d9\u05d8\u05d7\u05d5\u05df": "safety", "\u05d1\u05d8\u05d9\u05d7\u05d5\u05ea": "safety", "\u05e2\u05d2\u05dc\u05d4": "cart", "\u05e2\u05d2\u05dc\u05ea": "cart",
  "\u05e2\u05d2\u05dc\u05d5\u05ea": "cart", "\u05e7\u05d0\u05e8\u05d8": "cart", "\u05de\u05d2\u05dc\u05d9\u05e0\u05e8": "magliner", "\u05de\u05d0\u05d2\u05dc\u05d9\u05d9\u05e0\u05e8": "magliner",
  "\u05e8\u05de\u05e4\u05d5\u05ea": "ramp", "\u05d8\u05e8\u05d5\u05dc\u05d9": "cart", "\u05ea\u05d9\u05e7": "bag", "\u05ea\u05d9\u05e7\u05d9\u05dd": "bag", "\u05ea\u05d9\u05e7\u05d9": "bag",
  "\u05e7\u05d9\u05d9\u05e1": "case", "\u05e7\u05d9\u05d9\u05e1\u05d9\u05dd": "case", "\u05de\u05d6\u05d5\u05d5\u05d3\u05d4": "case", "\u05de\u05d6\u05d5\u05d5\u05d3\u05d5\u05ea": "case",
  "\u05e4\u05dc\u05d9\u05e7\u05d9\u05d9\u05e1": "pelicase", "\u05ea\u05e8\u05de\u05d9\u05dc": "backpack", "\u05ea\u05d9\u05e7-\u05d2\u05d1": "backpack", "\u05de\u05d8\u05e8\u05d9\u05d4": "umbrella",
  "\u05de\u05d8\u05e8\u05d9\u05d5\u05ea": "umbrella", "\u05e9\u05de\u05e9\u05d9\u05d4": "umbrella", "\u05e1\u05d0\u05e0\u05e9\u05d9\u05d9\u05d3": "sunshade", "\u05d4\u05d5\u05d3": "hood",
  "\u05d0\u05d5\u05d4\u05dc": "tent", "\u05d7\u05e9\u05de\u05dc": "power", "\u05ea\u05d7\u05e0\u05ea": "station", "\u05ea\u05d7\u05e0\u05d5\u05ea": "station",
  "\u05e4\u05d0\u05d5\u05d5\u05e8-\u05e1\u05d8\u05d9\u05d9\u05e9\u05df": "power station", "\u05e4\u05d0\u05d5\u05d5\u05e8": "power", "\u05e6\u05d9\u05e6\u05d9\u05ea": "splitter",
  "\u05e6\u05d9\u05e6\u05d9\u05d5\u05ea": "splitter", "\u05de\u05e4\u05e6\u05dc\u05d9\u05dd": "splitter", "\u05de\u05e2\u05d1\u05d9\u05e8": "adapter",
  "\u05de\u05e2\u05d1\u05d9\u05e8\u05d9\u05dd": "adapter", "\u05de\u05ea\u05d0\u05de\u05d9\u05dd": "adapter", "\u05e4\u05d9\u05e0\u05d1\u05d5\u05e7\u05e1\u05d9\u05dd": "pinbox",
  "\u05e4\u05d9\u05df-\u05d1\u05d5\u05e7\u05e1": "pinbox", "\u05e4\u05d0\u05d6\u05d9": "phase", "\u05ea\u05dc\u05ea-\u05e4\u05d0\u05d6\u05d9": "3 phase",
  "\u05d7\u05d3-\u05e4\u05d0\u05d6\u05d9": "1 phase", "\u05de\u05d0\u05e8\u05d9\u05db\u05d5\u05df": "extension", "\u05de\u05e2\u05d1\u05e8-\u05db\u05d1\u05d9\u05e9": "cable cover",
  "\u05de\"\u05de": "mm", "\u05de\u05f4\u05de": "mm", "\u05de'\u05de": "mm",   // 138\u05de"\u05de is 138mm (Ofir 21.12)
  "\u05d0\u05d1\u05d9\u05d6\u05e8\u05d9\u05dd": "accessories",   // \u05ea\u05d9\u05e7 \u05d0\u05d1\u05d9\u05d6\u05e8\u05d9\u05dd: the AKS bag (Ofir 21.12)
  "\u05d3\u05d9-\u05d8\u05d0\u05e4": "d-tap", "\u05d3\u05d9\u05d8\u05e4": "d-tap",
  "\u05de\u05ea\u05d1\u05e8\u05d2": "screw-in", "\u05de\u05ea\u05d1\u05e8\u05d2\u05d9\u05dd": "screw-in", "\u05de\u05ea\u05d1\u05e8\u05d2\u05ea": "screw-in", "\u05de\u05ea\u05d1\u05e8\u05d2\u05d5\u05ea": "screw-in", "\u05e2\u05d2\u05d5\u05dc": "screw-in", "\u05e2\u05d2\u05d5\u05dc\u05d9\u05dd": "screw-in",   // \u05de\u05ea\u05d1\u05e8\u05d2\u05d9\u05dd: screw-in filters (Ofir 21.12)
  "\u05e4\u05ea\u05d5\u05d7": "open", "\u05e4\u05ea\u05d5\u05d7\u05d4": "open", "\u05e4\u05ea\u05d5\u05d7\u05d9\u05dd": "open", "\u05d7\u05e6\u05d9": "half", "\u05e8\u05d1\u05e2": "quarter", "\u05e9\u05de\u05d9\u05e0\u05d9\u05ea": "eighth", "\u05de\u05dc\u05d0": "full",   // \u05e7\u05d5\u05d1 \u05e4\u05ea\u05d5\u05d7, \u05d7\u05e6\u05d9 \u05e7\u05d5\u05d1 (Ofir 21.12)
  "\u05d1\u05d3": "cloth", "\u05d1\u05d3\u05d9\u05dd": "cloth", "\u05d7\u05e0\u05d5\u05db\u05d9\u05d4": "monitor tree", "\u05d7\u05e0\u05d5\u05db\u05d9\u05d9\u05d4": "monitor tree", "\u05db\u05d5\u05e1\u05d5\u05ea": "bowl", "\u05db\u05d5\u05e1": "bowl",   // \u05d1\u05d3 \u05e9\u05d7\u05d5\u05e8, \u05d7\u05e0\u05d5\u05db\u05d9\u05d4 \u05dc-3 \u05de\u05d5\u05e0\u05d9\u05d8\u05d5\u05e8\u05d9\u05dd, \u05db\u05d5\u05e1\u05d5\u05ea 150-100 (colleagues' lists 22.12)
  "\u05e8\u05de\u05e7\u05d5\u05dc": "speaker", "\u05de\u05d5\u05d2\u05d1\u05e8": "amplified", "\u05d2'\u05d0\u05de\u05e4\u05e8": "jumper", "\u05e4\u05d3\u05e0\u05d9\u05e0\u05d9": "pedanin", "\u05e4\u05d3\u05e0\u05d9\u05df": "pedanin", "\u05d3\u05d5 \u05db\u05d9\u05d5\u05d5\u05e0\u05d9": "bi-directional",
  "\u05e9\u05dc\u05d8": "remote", "\u05e1\u05e4\u05e7": "power supply", "\u05e1\u05e4\u05e7\u05d9\u05dd": "power supply", "\u05d2\u05d1\u05d5\u05d4\u05d5\u05ea": "tall", "\u05d2\u05d1\u05d5\u05d4\u05d4": "tall",
  "\u05d0\u05e8\u05d5\u05db\u05d4": "long", "\u05d0\u05e8\u05d5\u05da": "long",   // \u05de\u05d2\u05dc\u05d9\u05d9\u05e0\u05e8 HD \u05d0\u05e8\u05d5\u05db\u05d4: the HD XL (with Import's model-word reading, 22.12)
  "\u05e1\u05e4\u05d5\u05d2": "foam", "\u05e4\u05e8\u05e0\u05e5'": "french flag", "\u05e4\u05e8\u05e0\u05e5": "french flag", "\u05d0\u05e8\u05d2\u05d6": "crate", "\u05e0\u05e9\u05d9\u05d0\u05d4": "carrying", "\u05de\u05e0\u05e9\u05d0": "carrying", "\u05e7\u05d5\u05d5\u05d9\u05e7-\u05e8\u05dc\u05d9\u05e1": "quick release",   // colleagues' lists, review 22.12
  "\u05d2\u05dc\u05d2\u05dc\u05ea": "cable drum", "\u05d2\u05dc\u05d2\u05dc\u05d5\u05ea": "cable drum",   // \u05d2\u05dc\u05d2\u05dc\u05ea \u05d7\u05e9\u05de\u05dc: a power cable drum (Ofir 21.12)
  "\u05e8\u05d2\u05dc\u05d9": "legs", "\u05d1\u05e8\u05d9\u05d3\u05d2": "bridge", "\u05d1\u05d9\u05d9\u05e1": "base", "\u05d1\u05d0\u05dc\u05d0\u05e0\u05e1": "balance", "\u05d1\u05dc\u05d0\u05e0\u05e1": "balance", "\u05d0\u05d9\u05d9\u05e8": "air", "\u05e7\u05d5\u05d5\u05d0\u05d3": "quad", "\u05e1\u05e4\u05dc\u05d9\u05d8\u05e8": "splitter", "\u05e1\u05e4\u05dc\u05d9\u05d8\u05e8\u05d9\u05dd": "splitter",
  "\u05d0\u05d7\u05d9\u05d6\u05d4": "grip", "\u05e1\u05e4\u05d5\u05d2\u05d9\u05ea": "foam", "\u05e1\u05e4\u05d5\u05d2\u05d9\u05d5\u05ea": "foam", "\u05e1\u05e4\u05d5\u05d2\u05d9\u05d9\u05dd": "foam", "\u05d4\u05e0\u05d3\u05dc": "handle", "\u05d0\u05d3\u05e4\u05d8\u05d5\u05e8": "adapter", "\u05d0\u05d3\u05e4\u05d8\u05e8": "adapter", "\u05de\u05ea\u05d0\u05de\u05d9": "adapter",   // Utopia's rental forms (Import list, 22.12)
  "\u05ea\u05d5\u05e3": "drum", "\u05ea\u05d5\u05e4\u05d9\u05dd": "drum", "\u05ea\u05d5\u05e4\u05d9": "drum", "\u05d2'\u05de\u05e4\u05e8": "jumper", "\u05d2\u05d0\u05de\u05e4\u05e8": "jumper",
  "\u05d2'\u05d0\u05de\u05e4\u05e8\u05d9\u05dd": "jumper", "\u05d2'\u05de\u05e4\u05e8\u05d9\u05dd": "jumper", "\u05d2\u05e0\u05e8\u05d8\u05d5\u05e8": "generator",
  "\u05d2\u05e0\u05e8\u05d8\u05d5\u05e8\u05d9\u05dd": "generator", "\u05d2\u05e0\u05e8\u05d9\u05d9\u05d8\u05d5\u05e8": "generator", "\u05d9\u05d5-\u05e4\u05d9-\u05d0\u05e1": "ups",
  "\u05d0\u05dc-\u05e4\u05e1\u05e7": "ups", "\u05d0\u05d9\u05e0\u05d5\u05d5\u05e8\u05d8\u05e8": "inverter", "\u05d3\u05d9-\u05d8\u05d0\u05e4": "d-tap", "\u05d3\u05d9\u05d8\u05d0\u05e4": "d-tap",
  "\u05d3\u05d9-\u05d8\u05d0\u05e4\u05d9\u05dd": "d-tap", "\u05d3\u05d9\u05d8\u05e4": "d-tap", "\u05d5\u05d9-\u05de\u05d0\u05d5\u05e0\u05d8": "v-mount",
  "\u05d5\u05d9\u05de\u05d0\u05d5\u05e0\u05d8": "v-mount", "\u05d5\u05d9-\u05dc\u05d5\u05e7\u05d9\u05dd": "v-mount", "\u05d2\u05d5\u05dc\u05d3-\u05de\u05d0\u05d5\u05e0\u05d8": "gold mount",
  "\u05d2\u05d5\u05dc\u05d3\u05de\u05d0\u05d5\u05e0\u05d8": "gold mount", "\u05d1\u05d9-\u05de\u05d0\u05d5\u05e0\u05d8": "b-mount", "\u05d0\u05e0\u05d8\u05d5\u05e0\u05d9\u05dd": "anton bauer",
  "\u05e4\u05d9\u05df": "pin", "\u05e4\u05d9\u05e0\u05d9\u05dd": "pin", "\u05d6\u05d4\u05d1": "gold", "\u05d3\u05d0\u05de\u05d9": "dummy battery", "\u05d1\u05d8\u05e8\u05d9\u05d4": "battery",
  "\u05d1\u05d8\u05e8\u05d9\u05d9\u05d4": "battery", "\u05d1\u05d8\u05e8\u05d9\u05d5\u05ea": "batteries", "\u05e1\u05d5\u05dc\u05dc\u05ea": "battery", "\u05de\u05d8\u05e2\u05e0\u05d9\u05dd": "charger",
  "\u05de\u05d8\u05e2\u05e0\u05d9": "charger", "\u05d1\u05e8\u05d9\u05e7": "brick", "\u05d1\u05e8\u05d9\u05d3\u05d2'": "bridge plate", "\u05e4\u05dc\u05d9\u05d9\u05d8": "plate",
  "\u05e4\u05dc\u05d9\u05d9\u05d8\u05d9\u05dd": "plate", "\u05d2\u05e4\u05e8": "gaffer", "\u05d2\u05d0\u05e4\u05e8": "gaffer", "\u05d8\u05d9\u05d9\u05e4": "tape",
  "\u05d8\u05d9\u05d9\u05e4\u05d9\u05dd": "tape", "\u05e1\u05dc\u05d5\u05d8\u05d9\u05d9\u05e4": "tape", "\u05d8\u05d5\u05e9\u05d9\u05dd": "marker", "\u05de\u05e8\u05e7\u05e8": "marker",
  "\u05d2\u05d9\u05e8\u05d9\u05dd": "chalk", "\u05e7\u05dc\u05d0\u05e4\u05e8": "clapper", "\u05e7\u05dc\u05e4\u05e8": "clapper", "\u05e7\u05dc\u05d0\u05e4\u05e8\u05d9\u05dd": "clapper",
  "\u05e1\u05dc\u05d9\u05d9\u05d8\u05d9\u05dd": "slate", "\u05de\u05e6\u05dc\u05de\u05d5\u05ea": "camera", "\u05d2\u05d5\u05e3": "body", "\u05e2\u05d9\u05e0\u05d9\u05ea": "viewfinder",
  "\u05e2\u05d9\u05e0\u05d9\u05d5\u05ea": "viewfinder", "\u05d0\u05d9\u05d9\u05e4\u05d9\u05e1": "eyepiece", "\u05d0\u05d9\u05d9-\u05e4\u05d9\u05e1": "eyepiece",
  "\u05d0\u05d9\u05e4\u05d9\u05e1": "eyepiece", "\u05dc\u05d5\u05e4\u05d4": "loupe", "\u05d1\u05d9\u05d9\u05e1\u05dc\u05e4\u05d9\u05d9\u05d8": "baseplate",
  "\u05d1\u05d9\u05d9\u05e1-\u05e4\u05dc\u05d9\u05d9\u05d8": "baseplate", "\u05d1\u05d9\u05d9\u05e1\u05e4\u05dc\u05d9\u05d9\u05d8": "baseplate",
  "\u05d1\u05e8\u05d9\u05d3\u05d2'-\u05e4\u05dc\u05d9\u05d9\u05d8": "bridge plate", "\u05d1\u05e8\u05d9\u05d3\u05d2'\u05e4\u05dc\u05d9\u05d9\u05d8": "bridge plate",
  "\u05d1\u05e8\u05d9\u05d2'-\u05e4\u05dc\u05d9\u05d9\u05d8": "bridge plate", "\u05d8\u05d5\u05e4-\u05d4\u05e0\u05d3\u05dc": "top handle", "\u05d8\u05d5\u05e4\u05d4\u05e0\u05d3\u05dc": "top handle",
  "\u05e2\u05dc\u05d9\u05d5\u05e0\u05d4": "top", "\u05e2\u05dc\u05d9\u05d5\u05df": "top", "\u05e8\u05d5\u05d3": "rods", "\u05e1\u05e4\u05d9\u05d9\u05e8": "spare",
  "\u05e8\u05d6\u05e8\u05d1\u05d9": "spare", "\u05e8\u05d6\u05e8\u05d1\u05d9\u05ea": "spare", "\u05e8\u05d6\u05e8\u05d1\u05d4": "spare",
  "\u05e4\u05d5\u05dc-\u05e4\u05e8\u05d9\u05d9\u05dd": "full frame", "\u05e4\u05d5\u05dc\u05e4\u05e8\u05d9\u05d9\u05dd": "full frame", "\u05d6\u05d5\u05dd": "zoom",
  "\u05d6\u05d5\u05de\u05d9\u05dd": "zoom", "\u05d0\u05e0\u05de\u05d5\u05e8\u05e4\u05d9": "anamorphic", "\u05d0\u05e0\u05de\u05d5\u05e8\u05e4\u05d9\u05ea": "anamorphic",
  "\u05d0\u05e0\u05de\u05d5\u05e8\u05e4\u05d9\u05d5\u05ea": "anamorphic", "\u05d0\u05e0\u05de\u05d5\u05e8\u05e4\u05d9\u05d9\u05dd": "anamorphic",
  "\u05d0\u05e0\u05de\u05d5\u05e8\u05e4\u05d9\u05e7": "anamorphic", "\u05e1\u05e4\u05e8\u05d9\u05d5\u05ea": "spherical", "\u05e1\u05e4\u05e8\u05d9\u05d9\u05dd": "spherical",
  "\u05e1\u05e4\u05e8\u05d9\u05ea": "spherical", "\u05de\u05d0\u05e7\u05e8\u05d5": "macro", "\u05de\u05e7\u05e8\u05d5": "macro", "\u05d8\u05d9\u05dc\u05d8-\u05e9\u05d9\u05e4\u05d8": "tilt-shift",
  "\u05d8\u05d9\u05dc\u05d8\u05e9\u05d9\u05e4\u05d8": "tilt-shift", "\u05e4\u05e8\u05d5\u05d1": "probe", "\u05e4\u05e8\u05d5\u05d1\u05d4": "probe",
  "\u05e4\u05e8\u05d9\u05e1\u05e7\u05d5\u05e4": "periscope", "\u05ea\u05d5\u05de\u05da": "lens support", "\u05ea\u05d5\u05de\u05db\u05d9": "lens support",
  "\u05ea\u05d5\u05de\u05db\u05d9\u05dd": "lens support", "\u05d0\u05e7\u05e1\u05d8\u05e0\u05d3\u05e8\u05d9\u05dd": "extender", "\u05d0\u05e7\u05e1\u05d8\u05e0\u05d3\u05e8\u05d9": "extender",
  "\u05db\u05e4\u05d5\u05dc\u05d4": "double", "\u05e4\u05e8\u05d5\u05e7\u05e1\u05e8\u05d9\u05dd": "proxar", "\u05e4\u05e8\u05d5\u05e7\u05e1\u05d0\u05e8": "proxar",
  "\u05e7\u05dc\u05d5\u05d6-\u05d0\u05e4": "close-up", "\u05e7\u05dc\u05d5\u05d6\u05d0\u05e4": "close-up", "\u05e7\u05dc\u05d5\u05d6": "close-up", "\u05e1\u05e4\u05dc\u05d9\u05d8": "split",
  "\u05e1\u05e4\u05dc\u05d9\u05d8-\u05d3\u05d9\u05d5\u05e4\u05d8\u05e8": "split", "\u05de\u05d8-\u05d1\u05d5\u05e7\u05e1": "mattebox", "\u05de\u05d0\u05d8-\u05d1\u05d5\u05e7\u05e1": "mattebox",
  "\u05de\u05d8\u05d1\u05d5\u05e7\u05e1'": "mattebox", "\u05de\u05d0\u05d8\u05d1\u05d5\u05e7\u05e1\u05d9\u05dd": "mattebox", "\u05e7\u05dc\u05d9\u05e4-\u05d0\u05d5\u05df": "clip-on",
  "\u05e7\u05dc\u05d9\u05e4\u05d5\u05df": "clip-on", "\u05e7\u05dc\u05d9\u05e4\u05d0\u05d5\u05df": "clip-on", "\u05de\u05d2\u05e9\u05d9\u05dd": "tray", "\u05de\u05d2\u05e9\u05d9": "tray",
  "\u05e4\u05d9\u05dc\u05d8\u05e8-\u05d8\u05e8\u05d9\u05d9": "filter tray", "\u05e4\u05e8\u05e0\u05e5'": "french flag", "\u05e4\u05e8\u05e0\u05e5'-\u05e4\u05dc\u05d0\u05d2": "french flag",
  "\u05e4\u05e8\u05e0\u05e6'": "french flag", "\u05e6\u05d9\u05d3\u05d9\u05d9\u05dd": "side", "\u05d3\u05d5\u05e0\u05d0\u05d8": "donut", "\u05d3\u05d5\u05e0\u05d0\u05d8\u05e1": "donut",
  "\u05d3\u05d5\u05e0\u05d8": "donut", "\u05e0\"\u05d3": "nd", "\u05d0\u05df-\u05d3\u05d9": "nd", "\u05d0\u05e0\u05d3\u05d9": "nd", "\u05d0\u05d9\u05d9-\u05d0\u05e8": "ir",
  "\u05d0\u05d9\u05e0\u05e4\u05e8\u05d0": "ir", "\u05d5\u05e8\u05d9\u05d0\u05d1\u05dc": "variable", "\u05de\u05e9\u05ea\u05e0\u05d4": "variable",
  "\u05d5\u05d0\u05e8\u05d9\u05d0\u05d1\u05dc": "variable", "\u05d5\u05e8\u05d9\u05d5-\u05d0\u05df-\u05d3\u05d9": "vario nd", "\u05d5\u05e8\u05d9\u05d5-\u05e0\u05d3": "vario nd",
  "\u05e4\u05d5\u05dc\u05e8\u05d9\u05d9\u05d6\u05e8": "polarizer", "\u05e4\u05d5\u05dc\u05e8\u05d9\u05d6\u05e8": "polarizer", "\u05e4\u05d5\u05dc\u05d0\u05e8\u05d9\u05d9\u05d6\u05e8'": "polarizer",
  "\u05e4\u05d5\u05dc\u05e8\u05d9\u05d6\u05e6\u05d9\u05d4": "polarizer", "\u05de\u05e7\u05d8\u05d1": "polarizer", "\u05de\u05e7\u05d8\u05d1\u05d9\u05dd": "polarizer",
  "\u05e4\u05d5\u05dc\u05d5\u05ea": "pola", "\u05d3\u05d9\u05e4\u05d9\u05d5\u05d6\u05df": "diffusion", "\u05d3\u05d9\u05e4\u05d9\u05d5\u05d6'\u05df": "diffusion",
  "\u05d3\u05d9\u05e4\u05d9\u05d5\u05d6\u05e8": "diffusion", "\u05e4\u05d9\u05d6\u05d5\u05e8": "diffusion", "\u05d1\u05dc\u05d0\u05e7": "black", "\u05d1\u05dc\u05e7": "black",
  "\u05e9\u05d7\u05d5\u05e8": "black", "\u05e9\u05d7\u05d5\u05e8\u05d4": "black", "\u05e9\u05d7\u05d5\u05e8\u05d9\u05dd": "black", "\u05e4\u05e8\u05d5\u05de\u05d9\u05e1\u05d8\u05d9\u05dd": "pro-mist",
  "\u05de\u05d9\u05e1\u05d8": "mist", "\u05d1\u05dc\u05d0\u05e7-\u05e4\u05e8\u05d5\u05de\u05d9\u05e1\u05d8": "black pro-mist",
  "\u05d1\u05dc\u05d0\u05e7\u05e4\u05e8\u05d5\u05de\u05d9\u05e1\u05d8": "black pro-mist", "\u05d2\u05dc\u05d9\u05de\u05e8\u05d2\u05dc\u05e1": "glimmerglass",
  "\u05d2\u05dc\u05d9\u05de\u05e8-\u05d2\u05dc\u05d0\u05e1": "glimmerglass", "\u05e1\u05d0\u05d8\u05df": "satin", "\u05e1\u05d8\u05df": "satin", "\u05e1\u05d5\u05e4\u05d8": "soft",
  "\u05d0\u05e3-\u05d0\u05d9\u05e7\u05e1": "fx", "\u05d0\u05e4\u05d0\u05d9\u05e7\u05e1": "fx", "\u05d0\u05e3-\u05d0\u05e7\u05e1": "fx", "\u05d2\u05d5\u05dc\u05d3": "gold",
  "\u05d4\u05d5\u05dc\u05d9\u05d5\u05d5\u05d3": "hollywood", "\u05d4\u05d5\u05dc\u05d9\u05d5\u05d5\u05d3-\u05d1\u05dc\u05d0\u05e7-\u05de\u05d2'\u05d9\u05e7": "hollywood",
  "\u05e4\u05e8\u05dc\u05e1\u05e0\u05d8": "pearlescent", "\u05e4\u05e8\u05dc\u05e1\u05e0\u05d8\u05d9": "pearlescent", "\u05e1\u05d8\u05e8\u05d9\u05e7": "streak",
  "\u05e1\u05d8\u05e8\u05d9\u05e7\u05d9\u05dd": "streak", "\u05e7\u05d5\u05e0\u05d8\u05e8\u05e1\u05d8": "contrast", "\u05e7\u05d5\u05e0\u05d8\u05e8\u05e1\u05d8\u05d9\u05dd": "contrast",
  "\u05dc\u05d5\u05d0\u05d5-\u05e7\u05d5\u05df": "low contrast", "\u05dc\u05d5\u05d0\u05d5\u05e7\u05d5\u05df": "low contrast", "\u05e7\u05dc\u05d9\u05e8": "clear", "\u05e9\u05e7\u05d5\u05e3": "clear",
  "\u05e9\u05e7\u05d5\u05e4\u05d9\u05dd": "clear", "\u05e4\u05d5\u05e7\u05d5\u05e1": "focus", "\u05e4\u05d5\u05dc\u05d5": "follow",
  "\u05e4\u05d5\u05dc\u05d5\u05e4\u05d5\u05e7\u05d5\u05e1\u05d9\u05dd": "follow focus", "\u05e4\u05d5\u05dc\u05d5-\u05e4\u05d5\u05e7\u05d5\u05e1\u05d9\u05dd": "follow focus",
  "\u05d7\u05d3-\u05e6\u05d3\u05d3\u05d9": "one side", "\u05d3\u05d5-\u05e6\u05d3\u05d3\u05d9": "double side", "\u05e6\u05d3\u05d3\u05d9": "side", "\u05e6\u05d3\u05d3\u05d9\u05ea": "side",
  "\u05e6\u05d3\u05d3\u05d9\u05d9\u05dd": "side", "\u05d0\u05dc\u05d7\u05d5\u05d8\u05d9\u05ea": "wireless", "\u05d0\u05dc\u05d7\u05d5\u05d8\u05d9\u05d9\u05dd": "wireless",
  "\u05d0\u05dc\u05d7\u05d5\u05d8\u05d9\u05d5\u05ea": "wireless", "\u05e9\u05dc\u05d8\u05d9\u05dd": "hand unit", "\u05d4\u05e0\u05d3-\u05d9\u05d5\u05e0\u05d9\u05d8": "hand unit",
  "\u05d4\u05e0\u05d3\u05d9\u05d5\u05e0\u05d9\u05d8": "hand unit", "\u05de\u05e0\u05d5\u05e2\u05d9": "motor", "\u05de\u05d3-\u05de\u05e8\u05d7\u05e7": "distance measurement",
  "\u05d0\u05d5\u05dc\u05d8\u05e8\u05e1\u05d5\u05e0\u05d9": "ultrasonic", "\u05d0\u05d5\u05dc\u05d8\u05e8\u05d0\u05e1\u05d5\u05e0\u05d9": "ultrasonic",
  "\u05e1\u05d9\u05e0\u05d8\u05d9\u05d9\u05e4": "cinetape", "\u05e1\u05d9\u05e0\u05d4-\u05d8\u05d9\u05d9\u05e4": "cinetape", "\u05dc\u05d9\u05d3\u05d0\u05e8": "lidar",
  "\u05de\u05e1\u05db\u05d9\u05dd": "monitor", "\u05de\u05e9\u05d3\u05e8\u05d9\u05dd": "transmitter", "\u05d8\u05e8\u05e0\u05e1\u05de\u05d9\u05d8\u05e8": "transmitter",
  "\u05e8\u05e1\u05d9\u05d1\u05e8": "receiver", "\u05e8\u05e1\u05d9\u05d1\u05e8\u05d9\u05dd": "receiver", "\u05e1\u05d5\u05db\u05da": "hood", "\u05e1\u05d5\u05db\u05db\u05d9\u05dd": "hood",
  "\u05d0\u05d9\u05d9-\u05e4\u05d3": "ipad", "\u05d0\u05d9\u05d9\u05e4\u05d3": "ipad", "\u05d0\u05d9\u05e0\u05e5'": "inch", "\u05d0\u05d9\u05e0\u05e5": "inch", "\u05d0\u05d9\u05e0\u05e6'": "inch",
  "\u05d0\u05d9\u05e0\u05d8\u05e9": "inch", "\u05d0\u05d9\u05e0'": "inch", "\u05de\u05d3\u05d9\u05d4": "media", "\u05db\u05e8\u05d8\u05d9\u05e1\u05d9": "card",
  "\u05e7\u05d5\u05e8\u05d0-\u05db\u05e8\u05d8\u05d9\u05e1\u05d9\u05dd": "card reader", "\u05e7\u05d5\u05e8\u05d0\u05d9": "reader", "\u05e7\u05d5\u05e8\u05d0\u05d9\u05dd": "reader",
  "\u05db\u05d5\u05e0\u05df": "drive", "\u05db\u05d5\u05e0\u05e0\u05d9\u05dd": "drive", "\u05d3\u05d9\u05e1\u05e7": "drive", "\u05d3\u05d9\u05e1\u05e7\u05d9\u05dd": "drive",
  "\u05d4\u05d0\u05e8\u05d3-\u05d3\u05d9\u05e1\u05e7": "hard drive", "\u05de\u05d2\u05d6\u05d9\u05df": "mag", "\u05de\u05d2\u05d6\u05d9\u05e0\u05d9\u05dd": "mag", "\u05de\u05d0\u05d2": "mag",
  "\u05d3\u05d5\u05e7": "dock", "\u05d3\u05d5\u05e7\u05d9\u05dd": "dock", "\u05d2'\u05d9\u05d2\u05d4": "gb", "\u05d2\u05d9\u05d2\u05d4": "gb", "\u05d8\u05e8\u05d4": "tb",
  "\u05d8\u05e8\u05d4\u05d1\u05d9\u05d9\u05d8": "tb", "\u05e4\u05e8\u05d9\u05e7\u05d4": "offload", "\u05e2\u05de\u05d3\u05ea": "station", "\u05e2\u05de\u05d3\u05d4": "station",
  "\u05e2\u05de\u05d3\u05d5\u05ea": "station", "\u05d3\u05d9-\u05d0\u05d9\u05d9-\u05d8\u05d9": "dit", "\u05d3\u05d9\u05d8": "dit", "\u05dc\u05e4\u05d8\u05d5\u05e4\u05d9\u05dd": "laptop",
  "\u05de\u05d7\u05e9\u05d1\u05d9\u05dd": "laptop", "\u05de\u05d7\u05e9\u05d1\u05d9": "laptop", "\u05de\u05e7\u05d1\u05d5\u05e7": "macbook", "\u05de\u05e7-\u05d1\u05d5\u05e7": "macbook",
  "\u05d2\u05d9\u05d1\u05d5\u05d9": "backup", "\u05e8\u05d1\u05d9\u05e2\u05d9\u05d9\u05d4": "4", "\u05e2\u05e8\u05d5\u05e6\u05d9\u05dd": "ch", "\u05e2\u05e8\u05d5\u05e6\u05d9": "ch",
  "\u05d1\u05d5\u05d3\u05d3": "single", "\u05d1\u05d5\u05d3\u05d3\u05ea": "single", "\u05d1\u05d5\u05d3\u05d3\u05d9\u05dd": "single", "\u05d1\u05dc\u05d5\u05e7": "block battery",
  "\u05d1\u05dc\u05d5\u05e7\u05d9\u05dd": "block battery", "\u05d1\u05d9\u05de\u05d0\u05d5\u05e0\u05d8": "b-mount", "\u05d5\u05d9\u05d9\u05dc\u05d5\u05e7": "v-mount",
  "\u05d4\u05d5\u05d8-\u05e1\u05d5\u05d5\u05d0\u05e4": "hot swap", "\u05d4\u05d5\u05d8\u05e1\u05d5\u05d5\u05d0\u05e4": "hot swap", "\u05e2\u05e8\u05db\u05d4": "kit", "\u05e2\u05e8\u05db\u05ea": "kit",
  "\u05e2\u05e8\u05db\u05d5\u05ea": "kit", "\u05e7\u05d9\u05d8": "kit", "\u05e1\u05d8\u05d9\u05dd": "set", "\u05e1\u05d8\u05d9": "set", "\u05d6\u05d5\u05d2\u05d5\u05ea": "2",
  "\u05e9\u05dc\u05d9\u05e9\u05d9\u05d9\u05d4": "3", "\u05de\u05d9\u05e0\u05d9": "mini",
  "\u05dc\u05d1\u05df": "white", "\u05dc\u05d1\u05e0\u05d4": "white", "\u05e1\u05d9\u05dc\u05d1\u05e8": "silver", "\u05db\u05e1\u05d5\u05e3": "silver",
  "\u05de\"\u05de": "mm", "\u05de\u05f4\u05de": "mm", "\u05de\u05de": "mm", "\u05de\u05d9\u05dc\u05d9\u05de\u05d8\u05e8": "mm", "\u05de'\u05de": "mm", "\u05e1\"\u05de": "cm",
  "\u05e1\u05f4\u05de": "cm", "\u05e1\u05e0\u05d8\u05d9\u05de\u05d8\u05e8": "cm", "\u05de\u05d8\u05e8": "m", "\u05de\u05d8\u05e8\u05d9\u05dd": "m", "\u05de'": "m", "\u05de\u05d9\u05dc\u05d9\u05de\u05d8\u05e8\u05d9\u05dd": "mm", "\u05de\u05d9\u05dc\u05d9": "mm", "\u05d0\u05d9\u05e0\u05e6'\u05d9\u05dd": "inch", "כלוב": "cage", "כלובים": "cage",   // כלוב is a camera's cage, as קייג' (Import list 28.12)
  /* Ofir's own trade slang (each with its date; ACC Boss rulings):
     - \u05ea\u05e8\u05e0\u05d2\u05d5\u05dc\u05ea / \u05ea\u05e8\u05e0\u05d2\u05d5\u05dc\u05d5\u05ea / \u05d4\u05ea\u05e8\u05e0\u05d2\u05d5\u05dc\u05ea, "chicken": the DJI Ronin 4D camera (22.12) */
  "\u05ea\u05e8\u05e0\u05d2\u05d5\u05dc\u05ea": "dji ronin 4d camera", "\u05ea\u05e8\u05e0\u05d2\u05d5\u05dc\u05d5\u05ea": "dji ronin 4d camera" });
/* a list said aloud (ACC Boss ruling 22.12; impSpoken, Import list): number words anywhere in a line, turned into digits by impSpoken
   (a run of them adds up: \u05e2\u05e9\u05e8\u05d9\u05dd \u05d5\u05d7\u05de\u05e9 25, one hundred thirty five 135; a unit then \u05e2\u05e9\u05e8/\u05e2\u05e9\u05e8\u05d4 adds 10; \u05de\u05d0\u05d4/hundred and \u05d0\u05dc\u05e3/thousand multiply).
   No \u05d5 forms: impSpoken strips a leading \u05d5. "\u05e9\u05e0\u05d9\u05dd" is left out (it's years); \u05d0\u05e4\u05e1/zero for an ND said "\u05d0\u05e4\u05e1 \u05e0\u05e7\u05d5\u05d3\u05d4 \u05e9\u05e9". */
const IMP_NUMW = { "\u05d0\u05e4\u05e1": 0, "\u05d0\u05d7\u05d3": 1, "\u05d0\u05d7\u05ea": 1, "\u05e9\u05e0\u05d9\u05d9\u05dd": 2, "\u05e9\u05ea\u05d9\u05d9\u05dd": 2, "\u05e9\u05e0\u05d9": 2, "\u05e9\u05ea\u05d9": 2, "\u05e9\u05ea\u05d9\u05dd": 2, "\u05e9\u05dc\u05d5\u05e9": 3, "\u05e9\u05dc\u05d5\u05e9\u05d4": 3, "\u05e9\u05dc\u05d5\u05e9\u05ea": 3, "\u05d0\u05e8\u05d1\u05e2": 4, "\u05d0\u05e8\u05d1\u05e2\u05d4": 4, "\u05d0\u05e8\u05d1\u05e2\u05ea": 4,
  "\u05d7\u05de\u05e9": 5, "\u05d7\u05de\u05d9\u05e9\u05d4": 5, "\u05d7\u05de\u05e9\u05ea": 5, "\u05d7\u05de\u05e9\u05d4": 5, "\u05e9\u05e9": 6, "\u05e9\u05d9\u05e9\u05d4": 6, "\u05e9\u05e9\u05ea": 6, "\u05e9\u05e9\u05d4": 6, "\u05e9\u05d1\u05e2": 7, "\u05e9\u05d1\u05e2\u05d4": 7, "\u05e9\u05d1\u05e2\u05ea": 7, "\u05e9\u05de\u05d5\u05e0\u05d4": 8, "\u05e9\u05de\u05d5\u05e0\u05ea": 8, "\u05ea\u05e9\u05e2": 9, "\u05ea\u05e9\u05e2\u05d4": 9, "\u05ea\u05e9\u05e2\u05ea": 9,
  "\u05e2\u05e9\u05e8": 10, "\u05e2\u05e9\u05e8\u05d4": 10, "\u05e2\u05e9\u05e8\u05ea": 10, "\u05e2\u05e9\u05e8\u05d9\u05dd": 20, "\u05e9\u05dc\u05d5\u05e9\u05d9\u05dd": 30, "\u05d0\u05e8\u05d1\u05e2\u05d9\u05dd": 40, "\u05d7\u05de\u05d9\u05e9\u05d9\u05dd": 50, "\u05e9\u05d9\u05e9\u05d9\u05dd": 60, "\u05e9\u05d1\u05e2\u05d9\u05dd": 70, "\u05e9\u05de\u05d5\u05e0\u05d9\u05dd": 80, "\u05ea\u05e9\u05e2\u05d9\u05dd": 90,
  "\u05de\u05d0\u05d4": 100, "\u05de\u05d0\u05d5\u05ea": 100, "\u05de\u05d0\u05ea\u05d9\u05d9\u05dd": 200, "\u05d0\u05dc\u05e3": 1000, "\u05d0\u05dc\u05e4\u05d9\u05dd": 1000, "\u05d0\u05dc\u05e4\u05d9\u05d9\u05dd": 2000,
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000 };
/* words that are a count only at the start of an item ("a pair of", "\u05d6\u05d5\u05d2", "\u05e9\u05e0\u05d9 \u05d6\u05d5\u05d2\u05d5\u05ea" is the number then \u05d6\u05d5\u05d2\u05d5\u05ea): never mid-line */
const IMP_QTYW = { a: 1, an: 1, pair: 2, pairs: 2, couple: 2, "\u05d6\u05d5\u05d2": 2, "\u05d6\u05d5\u05d2\u05d5\u05ea": 2 };
/* spoken commands for "next item", each a line break, whole words only. "\u05e0\u05e7\u05d5\u05d3\u05d4" between two number words is a decimal point (an ND
   "\u05d0\u05e4\u05e1 \u05e0\u05e7\u05d5\u05d3\u05d4 \u05e9\u05e9", a stop "\u05e9\u05ea\u05d9\u05d9\u05dd \u05e0\u05e7\u05d5\u05d3\u05d4 \u05e9\u05de\u05d5\u05e0\u05d4"), never a break */
const IMP_SAYNL = ["\u05e9\u05d5\u05e8\u05d4 \u05d7\u05d3\u05e9\u05d4", "\u05e9\u05d5\u05e8\u05d4 \u05d4\u05d1\u05d0\u05d4", "\u05e4\u05e8\u05d9\u05d8 \u05d4\u05d1\u05d0", "\u05d4\u05d1\u05d0", "\u05e4\u05e1\u05d9\u05e7", "\u05e0\u05e7\u05d5\u05d3\u05d4", "new line", "next line", "next item", "comma", "period", "full stop"];
/* two words that are one thing (a word alone would say another: "חד" is sharp, "כפול" double) */
/* \u05d3\u05e7\u05d5\u05ea (ACC Boss ruling 22.12): after a number it's minutes ("60 \u05d3\u05e7\u05d5\u05ea"); after a battery word, with up to two words between, it's slim ("\u05e1\u05d5\u05dc\u05dc\u05d5\u05ea PD \u05d3\u05e7\u05d5\u05ea"); anywhere else it's dropped */
const IMP_HEB2 = [["דו כיווני", "bidirectional"], ["דו-כיווני", "bidirectional"], [/(?<=\d\s*)\u05d3\u05e7\u05d5\u05ea(?![\u0590-\u05ff])/, "minutes"], [/(?<=(?:\u05e1\u05d5\u05dc\u05dc\u05d5\u05ea|\u05e1\u05d5\u05dc\u05dc\u05d4|batter(?:y|ies))(?:\s+[A-Za-z0-9.-]+){0,2})\s+\u05d3\u05e7\u05d5\u05ea(?![\u0590-\u05ff])/i, "slim"], [/(?<![\u0590-\u05ff])\u05d3\u05e7\u05d5\u05ea(?![\u0590-\u05ff])/, ""],
  ["\u05d7\u05d3 \u05e6\u05d3\u05d3\u05d9", "one side"], ["\u05d7\u05d3-\u05e6\u05d3\u05d3\u05d9", "one side"], ["\u05d3\u05d5 \u05e6\u05d3\u05d3\u05d9", "double side"], ["\u05d3\u05d5-\u05e6\u05d3\u05d3\u05d9", "double side"], ["\u05e7\u05d5\u05e8\u05d0 \u05db\u05e8\u05d8\u05d9\u05e1\u05d9\u05dd", "card reader"], ["\u05d0\u05e7\u05e1\u05d8\u05e0\u05d3\u05e8 \u05db\u05e4\u05d5\u05dc", "extender 2x"], ["\u05de\u05d8\u05e2\u05df \u05db\u05e4\u05d5\u05dc", "dual charger"], ["\u05de\u05d5\u05e0\u05d9\u05d8\u05d5\u05e8 \u05d1\u05de\u05d0\u05d9", "director monitor"], ["\u05d6\u05e8\u05d5\u05e2 \u05d9\u05e9\u05e8\u05d0\u05dc\u05d9\u05ea", "ut arm"], ["\u05e9\u05e7 \u05d7\u05d5\u05dc", "sand bag"], ["\u05de\u05d2'\u05d9\u05e7 \u05d0\u05e8\u05dd", "magic arm"],
  ["\u05d4\u05d9\u05d9 \u05d4\u05d8", "hi hat"], ["\u05d4\u05d9\u05d9 \u05d4\u05d0\u05d8", "hi hat"], ["\u05e6\u05d3 \u05d0\u05d7\u05d3", "one side"], ["\u05e9\u05e0\u05d9 \u05e6\u05d3\u05d3\u05d9\u05dd", "double side"],
  ["\u05d5\u05d9 \u05dc\u05d5\u05e7\u05d9\u05dd", "v-mount"], ["\u05d5\u05d9 \u05dc\u05d5\u05e7", "v-mount"], ["\u05d5\u05d9\u05d9 \u05dc\u05d5\u05e7", "v-mount"], ["\u05d5\u05d9 \u05dc\u05d5\u05d2", "v-mount"], ["\u05d5\u05d9 \u05de\u05d0\u05d5\u05e0\u05d8", "v-mount"], ["\u05d5\u05d9-\u05dc\u05d5\u05d2", "v-mount"],   // as Chrome's he-IL writes them (Import list 22.12)
  ["\u05e1\u05de\u05d5\u05dc \u05d0\u05d9\u05d9\u05e5' \u05d3\u05d9", "smallhd"], ["\u05e1\u05de\u05d5\u05dc \u05d0\u05d9\u05d9\u05e5 \u05d3\u05d9", "smallhd"], ["\u05e1\u05de\u05d5\u05dc-\u05d0\u05d9\u05d9\u05e5'-\u05d3\u05d9", "smallhd"], ["\u05e1\u05de\u05d5\u05dc HD", "smallhd"], ["\u05e1\u05de\u05d5\u05dc \u05d0\u05d9\u05d9\u05e5'\u05d3\u05d9", "smallhd"],
  ["\u05e1\u05d9 \u05e4\u05d0\u05e1\u05d8", "cfast"], ["\u05e1\u05d9-\u05e4\u05d0\u05e1\u05d8", "cfast"], ["\u05e1\u05d9\u05e4\u05d0\u05e1\u05d8", "cfast"], ["\u05e1\u05d9 \u05d0\u05e3 \u05d0\u05e7\u05e1\u05e4\u05e8\u05e1", "cfexpress"], ["\u05e1\u05d9-\u05d0\u05e3-\u05d0\u05e7\u05e1\u05e4\u05e8\u05e1", "cfexpress"], [/(?<![\u0590-\u05ff])\u05d0\u05e1 \u05d3\u05d9(?![\u0590-\u05ff])/, "sd"],
  [/(?<![\d.])2\s*\u05e6\u05d3\u05d3\u05d9\u05dd/, "double side"], [/\u05e6\u05d3\s*1(?![\d.])/, "one side"]];   // said aloud, impSpoken has made \u05e9\u05e0\u05d9/\u05d0\u05d7\u05d3 digits   // Utopia's rental forms (Import list, 22.12)
const impHeb = s => IMP_HEB2.reduce((t, [h, e]) => t.split(h).join(" " + e + " "), String(s || "").replace(/\u05be/g, "-").replace(/\u05f3/g, "'").replace(/\u05f4/g, '"')).replace(/\u05be/g, "-").replace(/\u05be/g, "-").replace(/[\u0590-\u05ff][\u0590-\u05ff"'\u05f3\u05f4-]*/g, w => { const x = w.replace(/^[-']+|[-']+$/g, ""); const t = IMP_HEB[x] || (/^[\u05d5\u05dc\u05d4\u05d1\u05de\u05e9]/.test(x) && IMP_HEB[x.slice(1)]) || (/^(?:\u05d5\u05dc|\u05d5\u05d4|\u05dc\u05d4|\u05e9\u05d4|\u05de\u05d4)/.test(x) && IMP_HEB[x.slice(2)]); return t ? " " + t + " " : w; });
/* what of a line to match on: not its notes in Hebrew, "(or similar)", "if available" */
const impMatchName = s => impHeb(String(s || "").replace(/\((?:w\/?\.?|with)\s[^)]*\)/gi, " ").replace(/\([^)]*[\u0590-\u05ff][^)]*\)/g, " ")).replace(/\(?\b(?:or similar|or equivalent|if available|optional|spare)\b\)?/gi, " ")
  .replace(/[\u0590-\u05ff][\u0590-\u05ff"'\u05f3\u05f4.\-]*/g, " ")   // notes in Hebrew
  .replace(/\bor\s+\S+/gi, " ")   // "Teradek 750 or 1500": the first
  .replace(/\(?\b\d+(?:[.,]\d+)?\s*(?:[-\u2013]\s*\d+(?:[.,]\d+)?\s*)?(?:m|cm|ft|meters?|metres?)\b\)?/gi, " ")   // a cable's length: 20m, (30-60 cm)
  .replace(/(^|[^\d.:])(?:[2-9]|1\d):\d{1,2}(?![\d:])/g, "$1 ")   // a frame's shape (4:3, 16:9: a camera's licence, Utopia's form), not a model's number; a set's 1:2 stays
  .replace(/\bnd[a-z]*\b[^]*$/i, impNdDens)
  .replace(/\s[-\u2013]\s*$/, "").replace(/\s+/g, " ").trim();
/* a card named by its kind and size (Ofir 21.12, "256GB CFexpress Type B Media" at Utopia, which has a 512GB): the house's cards of
   that kind, the same size first, else the nearest bigger, then smaller; a size the house hasn't is to check, never typed in */
const impGB = s => { const m = String(s).match(/(\d+(?:\.\d+)?)\s*(gb|tb)\b/i); return m ? parseFloat(m[1]) * (/tb/i.test(m[2]) ? 1024 : 1) : 0; };
const impCardText = s => String(s).replace(/\bcf\s*-?\s*express\s*(?:type\s*-?\s*)?([ab])\b/gi, "CFexpress Type $1").replace(/\bcfx\s*-?\s*([ab])\b/gi, "CFexpress Type $1");
function impCards(hid, text) {
  const t = impCardText(text); if (/\b(readers?|docks?|adapters?|cases?)\b/i.test(t)) return null;
  const kinds = new Map();
  for (const [id, x] of ITEM) if (x.h.id === hid && !x.it.removed && isCardSub(x.s)) { const k = cardKind(id, x); if (k) (kinds.get(k) || kinds.set(k, []).get(k)).push(id); }
  let kind = "";
  for (const k of kinds.keys()) {
    const re = new RegExp("(^|[^a-z0-9])" + k.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9]/g, c => "[" + c + "]")).join(" *") + "(?![a-z0-9])", "i");   // no backslashes: the build keeps them as they are
    if (re.test(t) && k.length > kind.length) kind = k;
  }
  if (!kind) return null;
  const want = impGB(t), dist = id => { const g = impGB(ITEM.get(id).it.name); return !want ? (!g ? 2e6 : 1e6 + (g >= 512 ? g - 512 : 1e5 + 512 - g)) : !g ? 1e6 : g === want ? 0 : g > want ? g - want : 1e5 + want - g; };
  return { kind, want, ids: kinds.get(kind), dist };
}
// the line's words are all in the item, but for the generic ones ("Cosmo 600 1:1" is its wireless set): it names this item, not another model ("SmallHD Ultra 5" is no Cine 5)
const IMP_GENERIC = new Set(["wireless", "video", "set", "kit", "rcv1", "rcv2", "rcv3", "rcv4", "receiver", "transmitter", "monitor", "lens", "support", "adapter", "camera", "stand", "cable", "case", "with", "for", "the", "and", "unit"]);
/* the house's only item of a kind is not sure when it names a role the line doesn't ("camera cage": not the Hollyland Monitor Cage; ACC Boss ruling 28.12) */
const IMP_ROLEW = new Set(["monitor", "lens", "battery", ...IMP_ROLE]);
const impRoleMiss = (toks, id) => { const e = ITEM.get(id), bt = new Set(impToks(e.it.brand || ""));
  if (!toks.every(w => w[0] === "+" || IMP_ROLEW.has(w) || IMP_ROLEW.has(w.replace(/s$/, "")) || IMP_GENERIC.has(w) || /^(?:cam|top|small|big|light|mini)$/.test(w) || impNum(w))) return false;   // a model named ("Video Assist 7 …") is not a kind
  return impToks(e.it.name).some(w => IMP_ROLEW.has(w) && !bt.has(w) && !toks.includes(w) && !toks.includes(w + "s")); };
const impLoneOk = (toks, id) => { const it = new Set(impToks(ITEM.get(id).it.name)); return toks.every(w => w[0] === "+" || it.has(w) || IMP_GENERIC.has(w)); };
/* a camera's accessories by the word that names them (ACC Boss ruling 28.12); "cards": the camera's own cards (cardChoices) */
const IMP_CAMACC = [{ k: "cards", w: /\b(?:cards?|media)\b/i, it: (it, e) => isCardSub(e.s) || !!cardKind(it.id, e) },
  { k: "cards", need: true, w: /\b(?:drives?|mags?|magazines?)\b/i, it: (it, e) => isCardSub(e.s) || !!cardKind(it.id, e) },   // only after a camera for sure ("Alexa 35 Codex drives")
  { k: "reader", w: /\breaders?\b/i, it: (it, e) => e.s.id === "card_readers" },   // the reader for that camera's media: never a card, never the camera
  { k: "monitor", w: /\bmonitors?\b/i, it: (it, e) => e.s.id === "monitors" || /\bmonitors?\b/i.test(it.name) },
  { k: "cable", w: /\bcables?\b/i }, { k: "case", w: /\bcases?\b/i }, { k: "handle", w: /\bhandles?\b/i }, { k: "charger", w: /\bcharg(?:ers?|ing)\b/i }, { k: "cage", w: /\bcages?\b/i }]
  .map(a => ({ it: (it) => a.w.test(it.name), ...a }));
function impCamAcc(head) {   // the accessory a line is, if its last word names one: { k, w, it, rest } (rest: the line without it, the camera)
  const cut = t => t.replace(/(?:\s+(?:x\s*\d+|\d+\s*x|\d+(?:\.\d+)?\s*(?:gb|tb|mm|cm|m|ft|inch|in|"|”|'')))+\s*$/i, "").trim();
  const whole = cut(String(head || "")), endW = (whole.match(/[a-z]+$/i) || [""])[0], thing = endW && IMP_CAMACC.some(x => x.w.test(endW)) ? whole : cut(String(head || "").split(/\s+for\s+/i)[0]);   // "… For Sony Venice Cage": a cage; "Cage for FX3": a cage
  const lm = thing.match(/[a-z]+$/i), last = lm && thing[lm.index - 1] !== "-" ? lm[0] : "", first = (thing.match(/^(?:top\s+)?([a-z]+)/i) || ["", ""]), a = last && IMP_CAMACC.find(x => x.w.test(last));
  const a1 = !a && IMP_CAMACC.find(x => x.w.test(first[1]));   // the thing first, as a Hebrew line has it ("כבל ל-FX3": "cable FX3")
  if (!a && !a1) return null;
  const rest = (a ? thing.slice(0, -last.length).replace(/\btop\s*$/i, "").replace(a.k === "reader" || a.need ? /(?:\s+(?:cards?|media|memory|codex|compact|ssd|cfast(?:\s*2\.0)?|cf\s*express(?:\s*type\s*[ab])?|axs|sxs|xqd|sd))+\s*$/i : /$^/, "") : thing.slice(first[0].length)).replace(/\b(?:camera|cam|body)\s*$/i, "").replace(/^\s*(?:for|of|to)\b/i, "").trim();
  const rest2 = rest || (thing !== whole ? cut(String(head || "").split(/\s+for\s+/i).slice(1).join(" for ")) : "");   // "Cage for FX3": the camera after "for"
  return /[a-z0-9]{2}/i.test(rest2) ? { ...(a || a1), rest: rest2 } : null;
}
function impCamOf(hid, rest) {   // the camera the rest of the line names, found for sure, or ""
  const m = impMatch(hid, rest, "camera");
  return m.kind === "sure" && m.id && ITEM.get(m.id).c.id === "camera" ? m.id : "";
}
/* a line or part that is only a kind ("cage", "+ cable"; ACC Boss ruling 28.12) is never sure of an item made for something else:
   "Venice 2 + cage" is not Utopia's Hollyland Monitor Cage for sure, only to check */
const IMP_BARE = /^(?:\d+\s*x?\s*)?(?:(?:top|camera|cam)\s+)*(?:cards?|media|monitors?|cables?|cases?|handles?|charg(?:ers?|ing)|cages?|drives?|mags?|magazines?|readers?)(?:\s+(?:camera|cam))?$/i;   // "camera cage" ("קייג' למצלמה") too
function impMatch(hid, name, sec) {   // each line once per index (the test's scans match thousands; a review asks again for the same words)
  const ix = impIndex(hid), k = name + "\u0001" + (sec || ""), memo = ix.memo || (ix.memo = new Map());
  if (!memo.has(k)) { if (memo.size > 4000) memo.clear(); memo.set(k, impMatch2(hid, name, sec)); }
  const r = memo.get(k); return { ...r, opts: (r.opts || []).map(o => ({ ...o })), nd: r.nd && r.nd.slice() };
}
function impMatch2(hid, name, sec) {
  const r = impMatch1(hid, name, sec), w = impMatchName(name).trim();
  if (r.kind === "sure" && r.id && IMP_BARE.test(w)) { const e = ITEM.get(r.id), lt = impToks(w), bt = impToks(e.it.brand || "");
    if (impToks(e.it.name).some(x => !lt.includes(x) && !(x === "camera" && /\bcamera\b/i.test(e.it.brand || "")) && !lt.includes(x.replace(/s$/, "")) && !lt.map(y => y.replace(/s$/, "")).includes(x.replace(/s$/, "")) && !bt.includes(x) && !impNum(x) && !IMP_GENERIC.has(x))) return { ...r, kind: "maybe" }; }   // "+ ידיות": Diff-e-rent's "Handles Set" stays sure
  if (r.kind === "sure" && r.id && impOtherFits(name, r)) return { ...r, kind: "maybe" };
  for (const t of IMP_SAYTYPE) { const lt = impToks(w); if (r.kind === "sure" && r.id && lt.includes(t.w) && !t.of.some(x => lt.includes(x)) && t.of.some(x => impToks(ITEM.get(r.id).it.name).includes(x))) return { ...r, kind: "maybe" }; }
  if (r.kind === "maybe" && r.id && !r.type) { const a = impAbsentMaker(hid, name, r); if (a) return a; }
  return r;
}
/* a model the house doesn't carry (ACC Boss 29.12, "Fotga Shoulder Pads"): the line names a maker (one of the catalogs', or its first word,
   unknown to the house) that none of its choices is by. Not in the catalog, typed in as written; its choices only the house's things of
   that kind (every other word of the line in their names), none chosen */
function impAbsentMaker(hid, name, r) {
  const ix = impIndex(hid), ab = impAllBrands(), lt = impToks(impMatchName(name).split(/\s+for\s+/i)[0]).filter(w => !impNum(w) && w !== "x"), st = w => w.replace(/s$/, "");
  const raw0 = (String(name).replace(/^\s*\d+\s*[x×*]\s*/i, "").match(/^[a-z][a-z-]{3,}/i) || [""])[0].toLowerCase().replace(/-/g, "");
  const mk = lt.filter(w => ab.has(w)), unk = raw0 && lt[0] === raw0 && !ab.has(raw0) && !ix.df.has(raw0) ? [raw0] : [], makers = [...mk, ...unk];
  if (!makers.length) return null;
  const by = id => { const e = ITEM.get(id).it; return new Set(impToks((e.brand || "") + " " + e.name)); };
  const ids = [r.id, ...(r.opts || []).map(o => o.id)].filter((id, i, a) => id && ITEM.has(id) && a.indexOf(id) === i);
  if (ids.some(id => makers.some(w => by(id).has(w)))) return null;
  const kind = lt.filter(w => !makers.includes(w) && !IMP_GENERIC.has(w)).map(st); if (!kind.length) return null;
  const same = ids.filter(id => (t => kind.every(w => t.has(w)))(new Set(impToks(ITEM.get(id).it.name).map(st))));
  return { kind: "none", id: "", opts: same.map(id => (r.opts || []).find(o => o.id === id) || { id, sc: 0.5 }), nd: [] };
}
/* sure only when no other item fits better (ACC Boss 29.12): a word of the line that the pick's name lacks, found in another of the
   choices of the same category that also holds every word of the pick ("קוב 5 פתוח": open, the Open Face Apple Box beside the plain 5"), makes it one to check */
function impOtherFits(name, r) {
  const e = ITEM.get(r.id); if (!e) return false;
  const st = w => w.replace(/s$/, ""), mine = new Set(impToks(e.it.name).map(st)), bt = new Set(impToks(e.it.brand || "").map(st));
  const extra = impToks(impMatchName(name)).filter(w => w.length >= 3 && !w.startsWith("+") && !impNum(w) && !IMP_GENERIC.has(w) && !mine.has(st(w)) && !bt.has(st(w)) && /^[a-z]+$/.test(w));   // words only: no T1.5, no sizes
  if (!extra.length) return false;
  const core = [...mine].filter(w => !bt.has(w) && !impNum(w) && /^[a-z]+$/.test(w));   // the other is the same thing and more: it holds every word of the pick
  return (r.opts || []).some(o => o.id !== r.id && (o.sc || 0) >= 0.3 && ITEM.has(o.id) && ITEM.get(o.id).c.id === e.c.id
    && (t => extra.some(w => t.has(st(w))) && core.every(w => t.has(w)))(new Set(impToks(ITEM.get(o.id).it.name).map(st))));
}
// every maker in the five catalogs: a maker the line names that the house's things of that kind are not by
let IMP_ALLB = null;
function impAllBrands() {
  if (IMP_ALLB) return IMP_ALLB; const b = new Set();
  const use = new Map();   // a maker's first word, unless gear names use it as a word of their own ("rig", "arm")
  for (const [, e] of ITEM) if (e.it.brand && !/generic/i.test(e.it.brand)) { const w = impToks(e.it.brand)[0]; if (w && w.length > 2 && !impNum(w) && !IMP_GENERIC.has(w)) b.add(w); }
  for (const [, e] of ITEM) { const bt = new Set(impToks(e.it.brand || "")); for (const w of new Set(impToks(e.it.name))) if (b.has(w) && !bt.has(w)) use.set(w, (use.get(w) || 0) + 1); }
  for (const [w, n] of use) if (n >= 3) b.delete(w);
  return (IMP_ALLB = b);
}
function impMatch1(hid, name, sec) {
  const ix = impIndex(hid);
  const clean0 = impBattFor(impMatchName(name)); let clean = clean0;
  if (!/[a-z]/i.test(clean0)) return { kind: "none", opts: [] };   // Hebrew only, or numbers: typed in as written
  if (IMP_HOUSEW.test(clean0.trim())) return { kind: "none", opts: [] };   // "Generic" alone (or a house's name) names no item (Ofir 26.12: it was offered an SDI splitter)
  if (/^\s*אביזרי\s/.test(name)) return { kind: "none", opts: [] };   // "אביזרי ריג Tilta", a bag of a maker's accessories (Utopia's form): no one item, typed in as written
  // a code of the house's own (Utopia prints its SKU after the name): the item itself, or the best of the few that share it
  let only = null, nd = [];
  for (const m of clean.matchAll(/\b([A-Z0-9]{2,4})-[A-Za-z0-9]{2,6}\b/g)) {
    const ids = ix.sku.get(m[0].toLowerCase());
    if (ids) { only = ids; clean = clean.replace(m[0], " "); if (ix.skuNd.has(m[0].toLowerCase())) nd.push(ix.skuNd.get(m[0].toLowerCase())); }
    else if (ix.skuPre.has(m[1].toLowerCase())) clean = clean.replace(m[0], " ");   // a code of the house's kind it no longer has (FIL-N53): not part of the name
  }
  const toks = [...new Set(impToks(clean))], f = flat(clean), role = impToks(clean.replace(/\([^)]*\)/g, " ").replace(/\s\+\s.*$/, ""));
  if (!toks.length && !only) return { kind: "none", opts: [] };
  /* a line of batteries ("ARRI Alexa Mini Batteries", "GH7 batts") is never the camera it names (Learning Curve 28.12: 144 of the 190 cameras
     came back as the camera): after IMP_BATT has had its turn, the cameras are out of its choices. Only what the line names itself counts:
     "FX3 + 2x Batteries" is still the FX3 with its batteries, part by part */
  const head = clean.replace(/\([^)]*\)/g, " ").split(IMP_JOIN)[0], batt = /\b(?:batter(?:y|ies)|batts?)\b/i.test(head);
  /* the batteries themselves (not their charger, plate, dummy or grip): offers only from the house's power items, or a battery it keeps
     elsewhere (a Profoto flash battery), so "Alexa Mini Batteries" never offers the ARRI Vertical Format Set (ACC Boss ruling 28.12) */
  const battOnly = batt && !/\b(?:charg\w*|plates?|dumm(?:y|ies)|grips?|adapt\w*|eliminators?|holders?|belts?|cables?|bags?|cases?|cups?|hubs?|stations?|testers?|couplers?)\b/i.test(head);
  const okB0 = it => !batt || (ITEM.get(it.id).c.id !== "camera" && (!battOnly || ITEM.get(it.id).c.id === "power" || IMP_BATTNM.test(it.name)));
  /* a camera's accessory named after it ("FX6 cards 160GB", "FX3 cage", "Alexa Mini top handle"; ACC Boss ruling 28.12): never the camera,
     nor among its choices. The accessory is the line's thing: its last word, before "for …" and a size ("FX3 with top handle" stays the camera) */
  const acc = !only && !batt && !ix.items.some(it => it.flat === f) && impCamAcc(head), cam = acc && impCamOf(hid, acc.rest);   // an item's own name ("ARRI Codex Compact Drive 1TB") is that item
  /* drives or mags after a camera that is only a maybe ("Alexa 35 drives": the 35 or the 35 Extreme; ACC Boss ruling 28.12): never sure of a
     camera, the cards of the likely cameras to check; no camera at all: matched as any line, without the cameras */
  const likely = acc && acc.need && acc.k === "cards" && !cam ? (m => [m.id, ...(m.opts || []).map(o => o.id || o)].filter((id, i, a) => id && a.indexOf(id) === i && ITEM.has(id) && ITEM.get(id).c.id === "camera" && !(ITEM.get(id).it.camera || {}).film))(impMatch(hid, acc.rest, "camera")).filter(() => impToks(acc.rest).some(w => !ix.brands.has(w))) : [];   // more than a maker ("ARRI Codex drives")
  if (acc && cam && acc.need && ITEM.get(cam).it.camera && ITEM.get(cam).it.camera.film) return { kind: "none", opts: [] };   // a film camera's magazines: no house lists them, typed in as written
  if (acc && cam && acc.k === "reader") { const ids = readersFor(ITEM.get(cam)).map(x => x.it.id);   // the house's reader for that camera's media, to check
    return ids.length ? { kind: "maybe", id: ids[0], opts: ids.slice(0, 6).map(id => ({ id, sc: 0.6 })), nd: [] } : { kind: "none", opts: [] }; }
  if (acc && acc.k === "cards" && (cam || likely.length) && !/\b(?:readers?|docks?|adapt\w*)\b/i.test(head)) {   // the cards the app suggests for that camera, the size the line asks for first
    const cd = impCards(hid, clean), ch = [...new Set((cam ? [cam] : likely).flatMap(c => cardChoices(ITEM.get(c), hid).map(x => x.id)))].filter(id => !cd || cd.ids.includes(id));
    if (!ch.length) return { kind: "none", opts: [] };
    const want = impGB(clean), gb = id => impGB(ITEM.get(id).it.name), dist = id => !want ? (gb(id) ? Math.abs(gb(id) - 512) : 1e6) : gb(id) === want ? 0 : gb(id) > want ? gb(id) - want : 1e5 + want - gb(id);
    const ids = ch.sort((x, y) => dist(x) - dist(y) || ITEM.get(x).ord - ITEM.get(y).ord), same = want ? ids.filter(id => !dist(id)) : ids;
    return { kind: same.length === 1 && cam ? "sure" : "maybe", id: ids[0], opts: ids.slice(0, 6).map(id => ({ id, sc: dist(id) ? 0.5 : 0.8 })), nd: [] };
  }
  const okA = it => !acc || (ITEM.get(it.id).c.id === "camera" ? acc.w.test(it.name) : !(cam || acc.k === "reader") || acc.it(it, ITEM.get(it.id)));   // a reader: the house's readers only   // a camera that names the word itself still finds itself; a camera named: that kind only
  const okB = it => okB0(it) && okA(it);
  const pool = (only ? ix.items.filter(it => only.includes(it.id)) : ix.items).filter(okB);
  // an ND named without its size: 4x5.6, the usual one (Ofir 21.12), still to check
  const ndBare = /\bnd/i.test(clean) && !/\d\s*["”]?\s*x\s*\d|\d\s*mm\b/i.test(clean), std = it => ndBare && /\b4\s*x\s*5\.65?\b/i.test(it.name) ? 0.05 : 0;
  const sc = pool.map(it => { let v = toks.length ? impScore(ix, toks, f, it, role) : 0.5; if (sec && it.sec && v < 1) v = it.sec === sec ? Math.min(0.99, v * 1.08) : (sec === "camera" || sec === "lens") && !(sec === "lens" && it.sec === "filters") ? v * 0.85 : v; /* under Camera, "Canon C500" is the camera, not its finder */ if (only) v = Math.max(v, only.length === 1 ? 1 : 0.6); return { id: it.id, sc: v }; })
    .filter(x => x.sc >= 0.25).sort((a, b) => b.sc - a.sc || ITEM.get(a.id).ord - ITEM.get(b.id).ord);
  if (ndBare && sc[0]) {   // the same filters in 4x5.6, ahead of the other sizes
    const fam = id => String(ITEM.get(id).it.name).replace(/\b\d+(?:\.\d+)?\s*x\s*\d+(?:\.\d+)?\b/i, "#").toLowerCase(), f0 = fam(sc[0].id);
    const k = sc.findIndex(x => std(ITEM.get(x.id).it) && fam(x.id) === f0);
    if (k > 0) { const [x] = sc.splice(k, 1); sc.unshift({ id: x.id, sc: sc[0].sc }); }
  }
  const cd = !only && impCards(hid, clean);
  if (cd && (cd.want || /\b(cards?|media|mags?|drives?)\b/i.test(clean) || impToks(clean).every(w => impToks(impCardText(cd.kind) + " type").includes(w))) && !(sc[0] && sc[0].sc >= IMP_SURE && !cd.ids.includes(sc[0].id))) {   // a card (a size or "card" named, not a camera that takes it): its kind decides, then its size
    const s = new Map(sc.map(x => [x.id, x.sc])), ids = cd.ids.slice().sort((a, b) => cd.dist(a) - cd.dist(b) || (s.get(b) || 0) - (s.get(a) || 0) || ITEM.get(a).ord - ITEM.get(b).ord);
    const same = ids.filter(id => cd.dist(id) === 0), sure = same.length === 1 || (same.length > 1 && (s.get(same[0]) || 0) - (s.get(same[1]) || 0) >= 0.06);
    return { kind: sure ? "sure" : "maybe", id: ids[0], opts: ids.slice(0, 6).map(id => ({ id, sc: Math.max(s.get(id) || 0, cd.dist(id) ? 0.5 : 0.8) })), nd: [] };
  }
  { const bd = !only && !batt && IMP_BODY.find(t => t.w.test(clean.trim()));   // a camera by its body alone: the house's bodies of it (IMP_BODY)
    if (bd) { const k = (clean.match(/\b([68]k)\b/i) || [])[1], all = ix.items.filter(it => bd.it.test(it.name) && !bd.not.test(it.name)), hasK = it => (" " + it.name.toLowerCase() + " ").includes(" " + String(k).toLowerCase() + " "), ids = (k && all.some(hasK) ? all.filter(hasK) : all).map(it => it.id);
      if (ids.length) return { kind: ids.length === 1 ? "sure" : "maybe", id: ids[0], opts: ids.slice(0, 6).map(id => ({ id, sc: ids.length === 1 ? 1 : 0.7 })), nd: [] }; } }
  // a kind of thing named, not a model ("PC Laptop Station"): the house's things of that kind, to choose from (Ofir 21.12)
  const ty =!only && !IMP_ROLE.some(w => role.includes(w)) && IMP_TYPES.find(t => t.w.test(clean) && !(sc[0] && sc[0].sc >= IMP_SURE && t.it.test(ITEM.get(sc[0].id).it.name)));   // unless the best is one of them for sure
  if (ty) {
    // batteries: the nearest in Wh to what the line asks ("260w" → the 240Wh; "Medium" ≈ 150, "small" / "mini" ≈ 75; Learning Curve 22.12)
    const wh = t => +((String(t).match(/\b(\d{2,3})\s*w(?:h|att)?\b/i) || [])[1] || 0), want = wh(clean) || +((clean.match(/\bv[\s-]?(?:lock|mount|look)\s*(\d{2,3})\b(?![.\d]|\s*mm)/i) || [])[1] || 0) || (/\bmedium\b/i.test(clean) ? 150 : /\b(?:small|mini|compact)\b/i.test(clean) ? 75 : /\b(?:large|big)\b/i.test(clean) ? 250 : 0);
    const d = id => { const w = wh(ITEM.get(id).it.name); return want && w ? Math.abs(w - want) : want ? 1e4 : 0; }, lt = impToks(clean), b = id => { const e = ITEM.get(id).it, x = String(e.brand || e.name.split(/\s+/)[0]).toLowerCase().replace(/[^a-z0-9]/g, ""); return x && lt.includes(x) ? 1 : 0; };   // the brand the line names first ("Swit")
    const s = new Map(sc.map(x => [x.id, x.sc])), ids = ix.items.filter(it => ty.it.test(it.name) && !(ty.not && ty.not.test(it.name)) && okB(it)).map(it => it.id)
      .sort((a, c) => b(c) - b(a) || d(a) - d(c) || (s.get(c) || 0) - (s.get(a) || 0) || ITEM.get(a).ord - ITEM.get(c).ord);
    /* a model the house doesn't carry (ACC Boss 29.12: "Tilta handles", "Swit 260W"): not in the catalog, typed in as written; the house's
       things of that kind are its choices, none chosen. A kind named without a model ("Medium V-Lock batteries") stays to check */
    const ab = impAllBrands(), mk = impToks(clean.split(/\s+for\s+/i)[0]).filter(w => ab.has(w)), num = wh(clean) || +((clean.match(/\bv[\s-]?(?:lock|mount|look)\s*(\d{2,3})\b(?![.\d]|\s*mm)/i) || [])[1] || 0);   // a maker after "for" is the other thing's ("Motor for Cmotion PanBar")
    const byMk = id => mk.some(w => impToks(ITEM.get(id).it.brand || ITEM.get(id).it.name.split(/\s+/)[0]).includes(w)), mine = ids.filter(byMk);
    // the maker's own at that size, give or take a label's rounding ("Fxlion BP-300S 294W": the 302Wh; "Swit 260W": Swit's largest is 240Wh). A size with no maker ("V-LOCK 290") stays the nearest, to check
    const absent = ids.length && mk.length && (!mine.length || (num && !mine.some(id => wh(ITEM.get(id).it.name) && Math.abs(wh(ITEM.get(id).it.name) - num) <= num * 0.05)));
    // the maker's own named outside the kind's pattern ("SWIT 65Wh … NP-F Battery" at AG): that one, to check
    const kw = lt.filter(w => !mk.includes(w) && !impNum(w) && w !== "x" && !IMP_GENERIC.has(w) && w.length > 2 && !/^(?:sets?|kits?|pairs?)$/.test(w)).map(w => w.replace(/s$/, ""));   // the kind's own words ("handle", "battery"): the maker's thing must be of that kind
    const own = absent && sc.slice(0, 6).filter(x => x.sc >= 0.6).map(x => x.id).filter(id => byMk(id) && (t => kw.some(w => t.has(w)))(new Set(impToks(ITEM.get(id).it.name).map(w => w.replace(/s$/, "")))) && (!num || (wh(ITEM.get(id).it.name) && Math.abs(wh(ITEM.get(id).it.name) - num) <= num * 0.05)));
    if (own && own.length) return { type: ty, kind: "maybe", id: own[0], opts: [...own, ...ids.filter(id => !own.includes(id))].slice(0, 6).map(id => ({ id, sc: Math.max(s.get(id) || 0, 0.5) })), nd: [] };
    if (absent) return { type: ty, kind: "none", id: "", opts: ids.slice(0, 6).map(id => ({ id, sc: Math.max(s.get(id) || 0, 0.5) })), nd: [] };
    if (ids.length) return { type: ty, kind: "maybe", id: ids[0], opts: ids.slice(0, 6).map(id => ({ id, sc: Math.max(s.get(id) || 0, 0.5) })), nd: [] };
  }
  /* Learning Curve 22.12: one focal named ("Simera-C 35mm") is a single lens, never the house's set for sure; a line that names no version is
     not the "II" for sure when the house has the lens without it too (that first); an extender that names no mount is to check */
  const pre = sc[0] ? sc[0].id + ":" + sc[0].sc : "";   // what the caps below leave alone
  const isSet = id => !!(ITEM.get(id).it.lens && ITEM.get(id).it.lens.set), ver = t => /\b(?:ii|iii|iv|mk\s?(?:ii|iii|2|3)|mark\s?(?:ii|iii|2|3))\b/i.test(t);
  if (sc[0] && isSet(sc[0].id) && (clean.match(/\b\d{1,3}(?:\.\d)?\s*mm\b/gi) || []).length === 1 && !/\d\s*[-–]\s*\d/.test(clean) && !/\b(?:sets?|kits?)\b|סט/i.test(clean)) sc[0].sc = Math.min(sc[0].sc, IMP_SURE - 0.01);
  if (sc[0] && ITEM.get(sc[0].id).it.lens && ver(ITEM.get(sc[0].id).it.name) && !ver(clean)) {
    const L0 = ITEM.get(sc[0].id).it.lens, k = sc.findIndex((x, j) => j > 0 && x.sc >= sc[0].sc - 0.25 && !ver(ITEM.get(x.id).it.name) && (ITEM.get(x.id).it.lens || {}).focals === L0.focals && (ITEM.get(x.id).it.lens || {}).stop === L0.stop);
    if (k > 0) { const [x] = sc.splice(k, 1); x.sc = Math.min(sc[0].sc, IMP_SURE - 0.01); sc[0].sc = Math.min(sc[0].sc, x.sc); sc.unshift(x); }
  }
  if (sc[0] && /\b(?:extender|tele-?converter)\b/i.test(ITEM.get(sc[0].id).it.name) && !/\b(?:ef|pl|lpl|e[\s-]?mount|fe|rf|canon|sony|ibe|angenieux|fujinon|zeiss|nikon)\b/i.test(clean)) sc[0].sc = Math.min(sc[0].sc, IMP_SURE - 0.01);
  const cnt = t => (String(t).match(/\b(\d+)[\s-]?lens(?:es)?\b/i) || [])[1];   // "7-Lens Prime Set" is not the house's 8-lens set for sure
  if (sc[0] && cnt(clean) && cnt(ITEM.get(sc[0].id).it.name) && cnt(clean) !== cnt(ITEM.get(sc[0].id).it.name)) sc[0].sc = Math.min(sc[0].sc, IMP_SURE - 0.01);
  const top = sc[0], next = sc[1];
  // a line in Hebrew only is read through the trade's words; a weak likeness there is a guess, not a match ("גביע … 100ממ" is no 100mm lens)
  if (!top || top.sc < (/[a-z]/i.test(String(name).replace(/\([^)]*\)/g, " ").replace(/\d\s*mm\b/gi, " ")) ? IMP_MAYBE : 0.6)) {
    if (acc && cam) { const s = new Map(sc.map(x => [x.id, x.sc])), ids = pool.map(it => it.id).filter(id => ITEM.get(id).c.id !== "camera").sort((a, b) => (s.get(b) || 0) - (s.get(a) || 0) || ITEM.get(a).ord - ITEM.get(b).ord);   // none made for that camera: that kind, to check
      if (ids.length) return { kind: "maybe", id: ids[0], opts: ids.slice(0, 6).map(id => ({ id, sc: Math.max(s.get(id) || 0, 0.4) })), nd: [] }; }
    return { kind: "none", opts: sc.slice(0, 3) };
  }
  let clear = top.sc === 1 || !next || top.sc - next.sc >= 0.06;
  // the house's only item of the kind the line names ("UPS", "Cosmo 600 1:1", "LS-11"; ACC Boss's ruling 22.12): found for sure, unless a cap above held it
  if (top.sc < IMP_SURE && top.sc >= 0.6 && (!next || next.sc < 0.3) && pre === top.id + ":" + top.sc && !name.includes("+") && !/\sfor\s/i.test(name) && impLoneOk(toks, top.id) && !impRoleMiss(toks, top.id) && !(isSet(top.id) && !/\b(?:sets?|kits?)\b|סט/i.test(clean))) return { kind: "sure", id: top.id, opts: sc.slice(0, 4), nd };
  // a filter named without its size ("2x ND 0.3"), where the house has it in two sizes: you choose (4x4 or 4x5.65)
  const fil = id => ITEM.get(id).it.section === "filters" || ITEM.get(id).c.id === "filters";
  if (clear && next && top.sc - next.sc < 0.15 && fil(top.id) && fil(next.id) && !/\d\s*["”]?\s*x\s*\d|\d\s*mm\b/i.test(clean)) clear = false;
  return { kind: top.sc >= IMP_SURE && clear ? "sure" : "maybe", id: top.id, opts: sc.slice(0, 4), nd };
}
/* Search in a review line's menu (Ofir 21.12): what you type is looked for in the whole house catalog, beside the suggestions and
   "Type in as written". Near words count: a laptop is a MacBook, a brick a battery */
const IMP_NEAR = { laptop: ["macbook", "notebook"], notebook: ["macbook", "laptop"], computer: ["macbook", "laptop"], mac: ["macbook"], brick: ["battery"], batt: ["battery"], sticks: ["tripod"], legs: ["tripod"] };
function impSearch(hid, q, max = 8) {
  q = String(q || "").trim(); if (!q) return [];
  const ix = impIndex(hid), words = impToks(q), best = new Map();
  const tries = [q, ...words.flatMap(w => Object.keys(IMP_NEAR).filter(k => k === w || (w.length >= 3 && k.startsWith(w))).flatMap(k => IMP_NEAR[k]).map(s => words.map(x => x === w ? s : x).join(" ")))];
  tries.forEach((v, k) => {
    const toks = [...new Set(impToks(impMatchName(v) || v))], f = flat(v), last = toks[toks.length - 1] || "";
    for (const it of ix.items) {
      let sc = toks.length ? impScore(ix, toks, f, it) : 0;
      if (f.length >= 2 && it.flat.includes(f)) sc = Math.max(sc, 0.6);
      else if (last && toks.slice(0, -1).every(w => it.toks.has(w)) && [...it.toks].some(w => w.startsWith(last))) sc = Math.max(sc, 0.5);   // still typing: "macb"
      if (k) sc *= 0.95;   // a near word: after what was typed
      if (sc > 0.2 && sc > (best.get(it.id) || 0)) best.set(it.id, sc);
    }
  });
  const cd = impCards(hid, q), cards = cd ? cd.ids.slice().sort((a, b) => cd.dist(a) - cd.dist(b) || (best.get(b) || 0) - (best.get(a) || 0)) : [];   // a card: its kind's cards first, nearest size first
  /* every word typed narrows (Ofir 21.12, "75mm tipod": tripods with 75, no 75mm lens): an item stays only if it has each word,
     or a near word for it (a laptop is a MacBook), or, for the word still being typed, a word that starts so */
  const need = [...new Set(impToks(impMatchName(q) || q).filter(w => w[0] !== "+"))], byId = new Map(ix.items.map(it => [it.id, it]));
  const has = (it, w, last) => it.toks.has(w) || (IMP_NEAR[w] || []).some(x => it.toks.has(x))
    || (/[a-z]/.test(w) && /\d/.test(w) && w.replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2").split(" ").every(x => it.toks.has(x)))   // "RS4" where the house writes "RS 4"
    || (last && w.length >= 2 && [...it.toks].some(t => t.startsWith(w) || Object.keys(IMP_NEAR).some(k => k.startsWith(w) && IMP_NEAR[k].includes(t))));
  const keep = id => { const it = byId.get(id); return !!it && need.every((w, i) => (cards.includes(id) && (impNum(w) || /^(?:gb|tb)$/.test(w))) || has(it, w, i === need.length - 1)); };   // a card's size: the nearest one the house has
  return [...cards, ...[...best].sort((a, b) => b[1] - a[1] || ITEM.get(a[0]).ord - ITEM.get(b[0]).ord).map(x => x[0]).filter(id => !cards.includes(id))].filter(keep).slice(0, max);
}
function impSearchShow(inp) {   // typing in a review line's menu
  const list = inp.closest(".nsel-list"), w = inp.closest(".nsel"), sel = w && w.querySelector("select[data-imp-pick]");
  if (!list || !sel || !impState) return;
  const q = inp.value.trim(), ids = q ? impSearch(impState.hid, q, Infinity) : [];   // every find, not the first few (Ofir 21.12)
  list.querySelectorAll(".imp-hit, .imp-none").forEach(b => b.remove());
  list.querySelectorAll(".nsel-opt").forEach(b => { b.hidden = !!q && b.dataset.v !== ""; });
  if (!q) return;
  inp.insertAdjacentHTML("afterend", ids.length ? ids.map(id => `<button type="button" class="nsel-opt imp-hit" role="option" data-v="${esc(id)}" aria-selected="${id === sel.value}">${nselText(ITEM.get(id).it.name)}</button>`).join("")
    : `<div class="nsel-grp imp-none">Nothing like that in ${esc((houseById(impState.hid) || { name: "the" }).name)}'s catalog</div>`);
}
function impSearchPick(b) {   // a find from the catalog: it becomes one of the line's choices, then is picked as any other
  const sel = b.closest(".nsel") && b.closest(".nsel").querySelector("select[data-imp-pick]"), r = sel && impState && impState.rows[+sel.dataset.impPick], id = b.dataset.v;
  if (!r || !ITEM.has(id)) return;
  if (!r.opts.includes(id)) r.opts.push(id);
  if (![...sel.options].some(o => o.value === id)) sel.add(new Option(ITEM.get(id).it.name, id), sel.querySelector('option[value=""]'));
}
if (typeof window !== "undefined" && window.addEventListener) {   // before the menu's own filter, which only hides its choices
  window.addEventListener("input", e => { const t = e.target; if (t && t.classList && t.classList.contains("nsel-q") && t.closest(".nsel") && t.closest(".nsel").querySelector("select[data-imp-pick]")) { e.stopPropagation(); impSearchShow(t); } }, true);
  window.addEventListener("click", e => { const b = e.target && e.target.closest && e.target.closest(".imp-hit"); if (b) impSearchPick(b); }, true);
  window.addEventListener("click", e => { const t = e.target; if (t && t.closest && !t.closest(".imp-txp, .imp-row .tx-pill")) document.querySelectorAll(".imp-txp").forEach(x => { x.remove(); document.querySelectorAll('.imp-row .tx-pill[aria-expanded="true"]').forEach(p => p.setAttribute("aria-expanded", "false")); }); }, true);
}
// the filters of an ND set a line names: "– 03", "(3,6,9)", "0.3, 0.6", or a filter's own code
function impNd(id, name, nd = []) {
  const e = ITEM.get(id); if (!e || !e.it.ndset) return [];
  const want = new Set([...nd.map(d => parseFloat(d)), ...impToks(impMatchName(name)).filter(w => /^\d+(\.\d+)?$/.test(w)).map(parseFloat)]);
  return e.it.ndset.map(x => x.d).filter(d => want.has(parseFloat(d)) && parseFloat(d) < 3);
}
/* what you chose stays chosen (Ofir 20.12: "the system learns"): a line you matched by hand, or confirmed from the choices, or kept
   typed in, is matched the same way the next time it comes in a list for that house; kept in your settings, so on every device */
const IMP_LEARN_MAX = 3000;
const impKey = name => impToks(impMatchName(name)).join(" ");
const impLearned = hid => ((app.settings.impLearn || {})[hid]) || {};
const impStore = (key, hid) => { const all = app.settings[key] || (app.settings[key] = {}); return all[hid] || (all[hid] = {}); };
const impCap = m => { const ks = Object.keys(m); for (let i = 0; i < ks.length - IMP_LEARN_MAX; i++) delete m[ks[i]]; };   // the oldest go first
function impLearn(rows, hid) {
  const m = impStore("impLearn", hid), nms = impStore("impLearnNm", hid), drop = impStore("impLearnDrop", hid);
  let n = 0;
  for (const r of rows) {
    if (!r.on || r.set || r.scr) continue;   // a set's grades, the screw-in sizes: chosen each time
    for (const c of r.dropped || []) { const k = impKey(r.name) + "|" + impKey(c); if (!drop[k]) { drop[k] = 1; n++; } }   // a part you left out of this item: left out next time
    const kn = impKey(r.name);   // a name you gave the item: given again next time, while it's the same item
    if (kn && r.id && r.nm && (nms[kn] || {}).nm !== r.nm) { delete nms[kn]; nms[kn] = { id: r.id, nm: r.nm }; n++; }
    else if (kn && r.id && !r.nm && nms[kn] && nms[kn].id === r.id) { delete nms[kn]; n++; }
    if (r.kind === "sure" && r.id === r.init && !r.learned) continue;   // found by itself: nothing to learn
    if (r.grp != null && !r.pn) continue;   // a split line's part with no words of its own: the line's words name more than this one item
    const k = impKey(r.name); if (!k) continue;
    const v = r.id && ITEM.has(r.id) ? r.id : "";
    if (m[k] === v) continue;
    delete m[k]; m[k] = v; n++;
  }
  impCap(m); impCap(nms); impCap(drop);
  if (n) touchSettings();
  return n;
}
/* Hebrew after the item is a note about it (Ofir 21.12): "SmallHD Ultra 7 עם כבל D-Tap" → the name "SmallHD Ultra 7", the note
   "עם כבל D-Tap". Kept in the name when every Hebrew word of it is the trade's word for a thing ("Sachtler 18 רגליים") */
const IMP_HOUSEW = /^(?:generic|utopia|fitussi|diff-?e-?rent|different|glikson|ag)$/i;   // no maker, no item: the fallback brand and the houses' names
function impHebTail(r) {
  const gw = /^\s*(generic|utopia|fitussi|diff-?e-?rent|glikson)\s*[-–:,]?\s*([\u0590-\u05ff].*)$/i.exec(r.name || "");   // "Generic טבעת 3/4 לפרוג (איזיריג)": the word before names no item, the Hebrew is the item (Ofir 26.12)
  if (gw) return impHebTail({ ...r, name: gw[2].trim() });
  const hb = !/[a-z]/i.test(r.name || "") && /^(.*\S)\s*\((?!\s*\+)([^()]*)\)\s*$/.exec(r.name || "");   // not "(+ בייבי + הייהט)": those are parts   // a line in Hebrew with a bracket at its end: the bracket is its note
  if (hb) return { ...r, name: hb[1], note: [hb[2].trim(), r.note].filter(Boolean).join("; ").slice(0, 200) };
  const hd = !/[a-z]/i.test(r.name || "") && /^([֐-׿][^–]*?\S)\s+[-–]\s+([֐-׿].*)$/.exec(r.name || "");   // "סטנד – במאי+צוות": what it's for, after a spaced dash, is its note (Learning Curve 22.12)
  if (hd && /[+/]|במאי|צלם|צוות|הפקה|פוקוס|ווידאו|וידאו/.test(hd[2])) return { ...r, name: hd[1], note: [hd[2].trim(), r.note].filter(Boolean).join("; ").slice(0, 200) };
  const m = /^(.*?[a-z0-9][^֐-׿]*?)\s*[-–:,]?\s*([֐-׿].*)$/i.exec(r.name || "");   // a "(" before the Hebrew stays with it: "ORCA 6 (חוצצים)" (Ofir 21.12)
  if (!m || !/[a-z]{2}/i.test(m[1]) || !/[֐-׿]/.test(impHeb(m[2])) || /\+\s*(?:\d{1,3}\s*[x×*]?|[x×]\s?\d{1,3})?\s*$/.test(m[1])) return r;   // "X + קייג'", "X + 6x ספק": a part, not a note
  let head = m[1], tail = m[2]; const op = head.lastIndexOf("(");
  if (op >= 0 && head.indexOf(")", op) < 0) { tail = head.slice(op) + " " + tail; head = head.slice(0, op); }   // "(2 זהים – לא ניסי)": the whole bracket
  if (!/[a-z]{2}/i.test(head)) return r;   // the item's name is in English; a Hebrew line with a number stays as it is
  tail = tail.replace(/\s+/g, " ").trim();
  const tp = impJoinParts0(tail); if (tp.length > 1 && /\+/.test(tail)) { head = head.replace(/[\s,\-–:(]+$/, "") + " + " + tp.slice(1).join(" + "); tail = tp[0]; }   // "HDארוכה + בול … + רמפה": the parts stay parts
  if (/^\([^()]*\)$/.test(tail)) tail = tail.slice(1, -1).trim();   // only a note that is one bracket loses it: "(3 מגשים, …) – לוודא" keeps both (Ofir 21.12)
  return { ...r, name: head.replace(/[\s,\-–:(]+$/, ""), note: [tail, r.note].filter(Boolean).join("; ").slice(0, 200) };
}
/* the whole text → the review's rows: [{ raw, name, qty, note, kind, id, opts }] (headings only kept to show where the lines came from) */
/* "סט TERADEK Bolt 4K משדר + 2* מקלטים", "Bolt 4K 1 TX 2 RX" (Ofir 21.12): a transmitter with its receivers is the house's wireless video
   set, not a transmitter with receivers under it; how many receivers goes in the note */
function impTxRx(r) {
  const h = impHeb(r.name || "").toLowerCase();
  if (!/\b(?:transmitters?|tx)\b/.test(h) || !/\b(?:receivers?|rx)\b/.test(h)) return r;
  const n = (h.match(/(?:^|[^\d.])([1-9])\s*[*x×]?\s*(?:receivers?|rx)\b/) || h.match(/\b(?:receivers?|rx)\s*[*x×]?\s*([1-9])(?![\d.])/) || [])[1] || 1;   // "2* מקלטים", "RX x2"; never "750"
  const cut = r.name.search(/משדר|\btransmitters?\b|\b1\s*[*x×]?\s*tx\b|\btx\b/i); let head = r.name.slice(0, cut), rest = r.name.slice(cut);
  const op = head.lastIndexOf("("); if (op >= 0 && head.indexOf(")", op) < 0) { rest = head.slice(op) + rest; head = head.slice(0, op); }   // "COSMO 600 (משדר עם בית סוללה PD) + 2* מקלטים"
  head = head.replace(/[\s+,:;\-–]+$/, ""); if (!/[a-z]{2}/i.test(impHeb(head))) return r;
  const t = +((h.match(/(?:^|[^\d.])([1-9])\s*[*x×]?\s*(?:transmitters?|tx)\b/) || h.match(/\b(?:transmitters?|tx)\s*[*x×]?\s*([1-9])(?![\d.])/) || [])[1] || 1);   // "בולט 750 משדר" is one TX
  const left = rest.replace(/\([^)]*\)/g, m => /משדר|מקלט|\btx\b|\brx\b/i.test(m) ? m : "").replace(/(?:\d+\s*[*x×]?\s*)?(?:משדר(?:ים)?|מקלט(?:ים)?|transmitters?|receivers?|\btx\b|\brx\b)(?:\s*[*x×]?\s*\d+)?/gi, " ").replace(/[\s+,:;\-–()]+/g, " ").trim();
  /* the TX and RX the line asks for (Ofir 21.12): on Create production, the set's own TX / RX, as Add Gear counts them; what else the
     line says stays its note */
  return { ...r, name: head + ` Wireless Video Set 1:${n}`, txrx: { t, n: +n }, note: [left, r.note].filter(Boolean).join(" · ").slice(0, 200) };
}
/* "15x Israeli Arm (5x Quick Release)" (Learning Curve 22.12): a bracket with a count of its own is a part with that count, not words of the item */
function impBrCount(r) {
  // "זכטלר 20 (+ בייבי + הייהט)", "מגליינר HD (+ בול 100 לראש חצובה)+ רמפה": its parts, as "+" parts (Learning Curve 22.12)
  if (/\S\s*\(\s*\+[^()]+\)/.test(r.name || "")) r = { ...r, name: r.name.replace(/\s*\(\s*\+\s*([^()]+?)\s*\)\s*/g, " + $1 ").replace(/\s*\+\s*\+\s*/g, " + ").replace(/\s+/g, " ").trim() };
  const m = /^(.*\S)\s*\(\s*(?:(\d{1,3})\s*[x×*]|[x×]\s?(\d{1,3}))\s*([^()]*[a-z֐-׿][^()]*)\)\s*$/i.exec(r.name || "");
  return m && /[a-z֐-׿]{2}/i.test(m[1]) && !/\b(?:ports?|usb\d?|inputs?|outputs?|slots?|channels?|ch|pins?|gb|tb|hours?|days?)\b/i.test(m[4]) ? { ...r, name: `${m[1]} + ${m[2] || m[3]}x ${m[4].trim()}` } : r;   // "PC (3x USB3 Ports)": what it must have stays its words
}
/* "6* סוללות למצלמה + מטען רביעיה" (Ofir 21.12): batteries that name no camera are the battery of the list's camera (its Ronin 4D's TB50);
   with two cameras, both cameras' batteries to choose from; the charger after them is that battery's charger */
const IMP_CAMBATT = /^(?:camera\s+)?(?:batter(?:y|ies)|batts?)(?:\s+(?:for\s+)?(?:the\s+)?(?:camera|cam))?$/i;
function impCamBatt(rows, hid) {
  const first = r => impJoinParts(r.name)[0] || r.name, gen = r => IMP_CAMBATT.test(impHeb(first(r)).replace(/[^a-z\s]/gi, " ").replace(/\s+/g, " ").trim());
  if (!rows.some(gen)) return rows;
  const cams = [];
  for (const r of rows) {
    if (gen(r)) continue;
    const m = impMatch(hid, first(r), r.sec), e = m.kind === "sure" && ITEM.get(m.id);
    if (e && e.it.camera && !cams.includes(e.it.name)) cams.push(e.it.name);
  }
  if (!cams.length) return rows;
  return rows.map(r => { if (!gen(r)) return r; const f = first(r); return { ...r, name: `${cams[0]} batteries` + r.name.slice(r.name.indexOf(f) + f.length), camAlt: cams.slice(1), camB: true }; });
}
/* a sentence on the list, not an item (ACC Boss 29.12: "we'll test the gimbal…, then decide"): no count, a dozen words or more, two
   sentences or more, mostly Hebrew. Shown in the check as a note on the list, unticked: never a sure line, never lost */
const impProse = r => { const t = String(r.raw || ""), w = t.split(/\s+/).filter(Boolean);
  return !r.saidQty && w.length >= 12 && (t.match(/[.!?](?=\s|$)/g) || []).length >= 2 && w.filter(x => /[\u0590-\u05ff]/.test(x)).length >= w.length * 0.4; };
function impParse(text, hid) {
  if (text && typeof text === "object" && Array.isArray(text.items)) return impFromList(text, hid);   // a saved list of another house
  const R = impRows(text);
  // the list's title (Learning Curve 22.12: "Act Academy", "שום פלפל ושמן זית 4"): its very first line, no count, a heading right under it
  // ("ציוד מצלמה – 23-24.12.26"), and nothing the catalog has for sure
  if (R.length > 1 && !R[0].head && R[1].head && !R[0].saidQty && impMatch(hid, R[0].name).kind !== "sure") R[0] = { head: R[0].name };
  const rows = impCamBatt(R.filter(r => !r.head).map(impBrCount).map(impTxRx).map(impHebTail), hid), learned = impLearned(hid), out = [];
  const nms = (app.settings.impLearnNm || {})[hid] || {}, drop = (app.settings.impLearnDrop || {})[hid] || {};
  /* what the list's other lines say (Learning Curve 22.12, ACC Boss's ruling): the bowl of its head, for a high hat that names none (a
     Sachtler 20 takes 100mm; an O'Connor 2575, a Ronford 150mm), and the mount of its camera, for a "PL Adapter" that names no other mount */
  const ctxT = rows.map(r => impHeb(r.name || "")).join(" \n ").toLowerCase();
  const bowlsOf = ctxT => new Set([...(/\bsachtler\s*(?:video\s*)?(?:14|15|16|18|20|25)\b|זכטלר\s*(?:14|15|16|18|20|25)\b|\bcartoni\b|\bo'?con+or\s*1030/.test(ctxT) ? [100] : []), ...(/\bo'?con+or\s*(?:2065|2560|2575)|אוקונור\s*25|\bronford\b|\barri\s*(?:2575|head)/.test(ctxT) ? [150] : [])]), bowlsAll = bowlsOf(ctxT);
  const camMount = (() => { const ms = new Set(); for (const r of rows) { const m = impMatch(hid, r.name, r.sec), e = m.kind === "sure" && ITEM.get(m.id); if (!e || !e.it.camera) continue;
    const n = e.it.name, x = /\b(lpl|pl|ef|rf|e|l|g|x|z)[\s-]?mount\b/i.exec(n); ms.add(x ? x[1].toUpperCase() : /^sony\b/i.test(n) ? "E" : /alexa (?:35|mini lf|lf)/i.test(n) ? "LPL" : /lumix|panasonic s/i.test(n) ? "L" : "?"); }
    return ms.size === 1 ? [...ms][0] : ""; })();
  // the mount the list's lenses share ("DZOFilm Arles … PL-Mount", "Angenieux … PL/E/EF Mount"): PL when they all take it
  const lensMount = (() => { let all = null; for (const r of rows) { const m = impMatch(hid, r.name, r.sec), e = m.kind === "sure" && ITEM.get(m.id); if (!e || !e.it.lens || /extender|converter|adapter/i.test(e.it.name)) continue;
    const ms = new Set((e.it.name.match(/(?:^|[^a-z])(lpl|pl|ef|rf|e|l)(?=[^a-z]|$)/gi) || []).map(x => x.replace(/[^a-z]/gi, "").toUpperCase())); if (!ms.size) continue;
    all = all ? new Set([...all].filter(x => ms.has(x))) : ms; }
    return !all || !all.size ? "" : all.has("PL") ? "PL" : all.size === 1 ? [...all][0] : ""; })();
  const ctxPick = (name, main) => {   // main: the item a part comes with ("זכטלר 18 + בייבי": its head's bowl, whatever the list's other heads take)
    const t = impMatchName(name).toLowerCase(), mb = main && bowlsOf(impHeb(main).toLowerCase()), bowls = mb && mb.size ? mb : bowlsAll;
    if (lensMount && /\b(?:extender|tele-?converter|doubler)\b/.test(t) && !/\b(?:ef|pl|lpl|e[\s-]?mount|fe|rf|canon|sony|ibe|angenieux|fujinon|zeiss|nikon)\b/.test(t)) {   // an extender for the list's lenses: PL lenses, the PL one (ACC Boss's ruling 22.12)
      const c = impMatch(hid, name), re = new RegExp("(^|[^a-z])" + lensMount + "(?![a-wyz])", "i"), o = c.opts.find(x => re.test(ITEM.get(x.id).it.name) && /extender|converter|doubler/i.test(ITEM.get(x.id).it.name));   // "PLx2" too; an extender, never a probe lens "2x"
      if (o) return { ...c, kind: "maybe", id: o.id, opts: [o, ...c.opts.filter(x => x !== o)] }; }
    const tk = impToks(t);
    // baby legs for the list's head (ACC Boss 29.12, "זכטלר 18 + בייבי"): the house's only baby legs with that bowl
    if (bowls.size === 1 && tk.includes("baby") && !/\d{3}\s*mm|mitchell|flat/.test(t)) { const b = [...bowls][0], re = new RegExp("(^|\\D)" + b + " *mm"), c = impMatch(hid, name), w = c.opts.filter(o => /\bbaby\b/i.test(ITEM.get(o.id).it.name) && re.test(ITEM.get(o.id).it.name));
      if (w.length === 1) return { ...c, kind: "sure", id: w[0].id, opts: [w[0], ...c.opts.filter(o => o !== w[0])] }; }
    if (bowls.size === 1 && (/\bhi(?:gh)?[\s-]?hat\b|\bhighhat\b/.test(t) || tk.includes("hihat")) && !/\d{3}\s*mm|mitchell/.test(t)) { const b = [...bowls][0], c = impMatch(hid, `${name} ${b}mm bowl`); if (c.kind !== "none" && new RegExp(b + " *mm").test(ITEM.get(c.id).it.name)) return c; }
    if (camMount && camMount !== "PL" && camMount !== "?" && /\bpl\b/.test(t) && /\badapt/.test(t) && !/\b(?:lpl|ef|rf|e|l|g|x|z|m4\/3|micro)\b(?![\s-]*pl)/.test(t.replace(/\bpl\b/, ""))) {
      const c = impMatch(hid, `PL to ${camMount}-Mount adapter`); if (c.kind !== "none" && new RegExp("(^|[^a-z])" + camMount + "[ -]?mount", "i").test(ITEM.get(c.id).it.name)) return c; }
    return null;
  };
  // a charger that names no battery system, in a list of one system's batteries: a charger of that system (Learning Curve 22.12)
  const bsy = IMP_KINDS.find(s => s.has("vmount")), lsys = [...new Set(rows.flatMap(r => impToks(impMatchName(r.name)).filter(w => bsy.has(w))))];
  const named = (x, k) => { const v = nms[k]; if (v && v.id === x.id && v.nm) x.nm = String(v.nm).slice(0, 160); return x; };   // the name you gave it before
  const one = (r, name, m) => {   // a row for one item: what you matched it to before, or the catalog's best
    const k = impKey(name), had = Object.prototype.hasOwnProperty.call(learned, k) ? learned[k] : undefined;
    if (!m) { const c = ctxPick(name); if (c) m = { ...c, kind: c.kind === "sure" ? "maybe" : c.kind }; }   // to check: the list's context chose it
    if (!m && lsys.length === 1) { const tk = impToks(impMatchName(name)); if (tk.includes("charger") && !tk.some(w => bsy.has(w))) { const c = impMatch(hid, `${name} ${lsys[0]}`, r.sec); if (c.kind !== "none") m = c; } }
    m = m || impMatch(hid, r.kindA && !/screw|מתברג/i.test(name) ? `${name} ${r.kindA}` : r.anchor && !impSize(name) && !/\d{2,3}\s*mm\b/i.test(impMatchName(name)) ? `${name} ${r.anchor}` : name, r.sec);   // the size its section's heading names
    // a kind named in Hebrew with what it must be ("לפטופ חדש עם לפחות 3 חיבורי USB3", Ofir 21.12): the rest is the note
    const w0 = String(name).split(/\s+/), tn = m.type && !r.note && w0.length > 1 && /[֐-׿]/.test(w0[0]) && m.type.w.test(impHeb(w0[0])) ? w0.slice(1).join(" ") : "";
    const notCam = x => { if (x.id && ITEM.get(x.id)?.it.camera) { x = { ...x, kind: "none", id: "" }; } x.opts = (x.opts || []).filter(o => !ITEM.get(o.id)?.it.camera); return x; };   // a battery, never the camera itself
    if (r.camB && name === r.name) m = notCam(m);
    if ((r.camAlt || []).length && name === r.name) {   // two cameras: each one's battery, to choose
      const alt = r.camAlt.map(c => notCam(impMatch(hid, `${c} batteries`, r.sec))).filter(x => x.kind !== "none" && x.id);
      if (alt.length) m = { ...m, kind: m.kind === "none" ? "maybe" : "maybe", id: m.id || alt[0].id, opts: [...m.opts, ...alt.map(x => ({ id: x.id, sc: x.opts[0] ? x.opts[0].sc : 0.5 }))].filter((o, k, a) => a.findIndex(z => z.id === o.id) === k) };
    }
    // a Hebrew word after the model that the glossary knows and that makes it another model ("מגליינר HDארוכה": the HD XL, Learning Curve 22.12)
    let nt = r.note || tn;
    if (r.note && (name === r.name || name === impJoinParts(r.name)[0]) && !/\s\S+\s/.test(r.note.trim()) && /^[֐-׿"'\s-]+$/.test(r.note) && /[a-z]/i.test(impMatchName(r.note))) {
      const m2 = impMatch(hid, `${name} ${r.note}`, r.sec); if (m2.kind === "sure" && m2.id !== m.id) { m = m2; nt = ""; } }
    const base = { i: 0, raw: r.raw, name, qty: r.qty, note: nt, on: true, ndc: m.nd || [], ...(r.txrx ? { txrx: r.txrx } : {}), ...(r.kindA ? { kindA: r.kindA, adapt: !!r.adapt } : {}) };
    // typed in before: so while the catalog still has nothing for it; once it offers something (a new item, a kind it now knows), that is shown to check
    if (had !== undefined && ((had === "" && m.kind === "none") || ITEM.has(had))) return named({ ...base, kind: had ? "sure" : "none", id: had, init: had, opts: [...new Set([...(had ? [had] : []), ...m.opts.map(o => o.id)])], learned: true }, k);   // matched before, by you
    const id = m.kind === "none" ? "" : m.id, x = { ...base, kind: m.kind, id, init: id, opts: m.opts.map(o => o.id) };
    if (x.kind !== "sure") { const o = impElsewhere(hid, k); if (o) Object.assign(x, { kind: "maybe", id: o, init: o, opts: [o, ...x.opts.filter(v => v !== o)], seen: true }); }   // what you matched it to at another house: the same model here, to check
    return named(x, k);
  };
  for (const r of rows.flatMap(r => impSplitFocals(r, hid)).flatMap(r => impSplitNd(r, hid)).flatMap(r => impGradeSet(r, hid))) {
    if (impProse(r)) { out.push({ i: 0, raw: r.raw, name: r.name, qty: 1, note: "", on: false, kind: "none", id: "", init: "", opts: [], ndc: [], prose: true, tag: "A note on the list" }); continue; }
    if (r.gset) { out.push({ i: 0, raw: r.raw, name: r.name, qty: r.qty, note: r.note || "", on: true, kind: "maybe", id: "", init: "", opts: [], ndc: [], set: { gs: r.gset, on: [], name: r.gname } }); continue; }
    const whole = one(r, r.name, r.forceId ? { kind: "maybe", id: r.forceId, opts: [{ id: r.forceId, sc: 0.8 }], nd: [] } : undefined), all = impJoinParts(r.name);
    // parts the house has as one item ("Easyrig Vario 5 + Stabil Arm", Learning Curve 22.12): kept together, the rest are parts
    // the whole line found for sure as such an item, with more after it ("EASYRIG Vario 5 + STABIL Arm + צפרדע"): those parts stay that item
    const wPlus = whole.kind === "sure" && ITEM.has(whole.id) && /\+/.test(ITEM.get(whole.id).it.name);
    for (let k = all.length - 1; k >= 2; k--) { const j = all.slice(0, k).join(" + "), mj = impMatch(hid, j, r.sec); if (mj.kind === "sure" && /\+/.test(ITEM.get(mj.id).it.name) && (!wPlus || mj.id === whole.id)) { all.splice(0, k, j); break; } }
    const wt = whole.kind === "sure" && ITEM.has(whole.id) && new Set(impToks(ITEM.get(whole.id).it.name));
    // found for sure as a whole: still read part by part when a part is nothing of that item ("256GB SD Cards + Reader")
    const parts = whole.kind !== "sure" || (wt && all.slice(1).some(p => impToks(impMatchName(p)).every(w => !wt.has(w)))) ? all : [];
    if (parts.length < 2) { out.push(whole); continue; }
    // "MacBook Pro + USB HUB" (Ofir 21.12): each part read; one the catalog has for sure is a line of its own, the others come with the first
    const g = out.length, main = { ...one(r, parts[0]), grp: g, part: 0, whole: r.name, pn: true, kids: [] }; out.push(main);
    const fw = /\s+for\s+/i.test(parts[0]) && impToks(parts[0].split(/\s+for\s+/i)[0]);   // "Block Battery for Alexa 35": a battery, not the camera
    if (fw && !main.learned && main.id && !fw.some(w => ITEM.get(main.id).it.name.toLowerCase().includes(w))) Object.assign(main, { kind: "none", id: "", init: "" });
    const mt = main.id && ITEM.has(main.id) && new Set(impToks(ITEM.get(main.id).it.name)), tool = ["reader", "charger", "dock", "hub"].some(w => impToks(impMatchName(parts[0])).includes(w));   // "Card reader: AXS + SD/CF + CFexpress Type A": the slots it reads, not cards (a cable, a plate: "+ תוף", "+ ננו-קלמפ" are things of their own, ACC Boss 29.12)
    parts.slice(1).forEach((p0, j) => {
      const pl = impLine(p0), p = pl && pl.saidQty ? pl.name : p0, pq = pl && pl.saidQty ? pl.qty : 0;   // "+ 4*מייפר": a part with its own count (Ofir 21.12)
      let pm = pq ? impMatch(hid, p, r.sec) : impPartMatch(hid, p, parts[0], main.id), cx = false;   // a part with its own count is a thing of its own
      if (pm.kind !== "sure" && !pq) { const c = ctxPick(p, parts[0]); if (c && c.kind === "sure" && c.id !== main.id) { pm = c; cx = true; } }   // the list's context: "+ הייהט" after a Sachtler 18, the 100mm bowl
      // a reader after cards ("256GB SD Cards + Reader", ACC Boss 29.12): the house's reader of those cards, a line of its own to check
      const rk = !pq && impToks(impMatchName(p)).every(w => /^(?:readers?|card|cards|usb\d?|c)$/.test(w)) && impToks(impMatchName(p)).some(w => /^readers?$/.test(w)) && (impCards(hid, parts[0]) || {}).kind;
      if (rk) { const rd = typeof resolveReader === "function" && resolveReader(rk, hid), m2 = impMatch(hid, `${impCardText(rk)} card reader`), ids = [...new Set([rd && rd.id, ...m2.opts.map(o => o.id)].filter(id => id && ITEM.has(id) && /\breader\b/i.test(ITEM.get(id).it.name)))];
        if (ids.length && !out.slice(g).some(o => o.id === ids[0])) { out.push({ ...one(r, p, { kind: "maybe", id: ids[0], opts: ids.slice(0, 6).map(id => ({ id, sc: 0.6 })), nd: [] }), qty: 1, note: "", kind: "maybe", grp: g, part: j + 1, pn: true }); return; } }
      const x = one(r, p, pm);
      const pt = impToks(impMatchName(p)); if (mt && pt.length && pt.every(w => mt.has(w))) return;   // (a Hebrew word the glossary doesn't know is no proof: kept)   // "SmallHD 702 + Bolt RX": the item has it in it already (Ofir 21.12)
      /* a part found for sure is a line of its own (Ofir 21.12, option A); one in Hebrew too (ACC Boss 29.12: "+ תוף", "+ ננו-קלמפ"), unless it
         is a thing of the item itself ("מאריך לריאלטו" after a Venice: the Rialto names the Venice). Its count is 1 unless the text gives one:
         to check when the item's line has more than one, or when the list's context chose it */
      const heb = !/[a-z]{2}/i.test(p) && !pq;
      if (x.kind === "sure" && !tool && x.id !== main.id && (x.id !== whole.id || whole.kind !== "sure") && (!heb || impPartOwn(x.id, main.id, p)) && !out.slice(g).some(o => o.id === x.id)) out.push({ ...x, qty: pq || 1, note: "", kind: pq ? x.kind : cx || heb || r.qty > 1 ? "maybe" : main.kind, grp: g, part: j + 1, pn: true });
      else if (!drop[impKey(parts[0]) + "|" + impKey(p)]) main.kids.push({ name: p0.slice(0, 120) });   // unless you left it out before
    });
  }
  out.forEach((r, i) => { r.i = i; });
  impScrew(out, hid);
  return out;
}
/* screw-in filters for the list's lenses (Ofir 21.12): each lens's screw-in thread (lensThread, Data Research), and the house's filter of the
   line's kind in each size: one per size; under a heading that asks for adapters ("מתברגים + מתאמים לכל העדשות"), one at the largest thread
   and a step-up ring for each smaller one (ACC Boss's ruling). A size the house lacks, or a lens with no front thread, is said, not guessed.
   r.fsz is what was found; r.scr the review's panel (Ofir 21.12, option B): a button for each size or ring the house has, pressed, since
   the list asked for it; what it lacks is said under them, with no button */
function impScrew(rows, hid) {
  const scr = rows.filter(r => r.kindA === "screw-in"); if (!scr.length) return;
  const th = new Map(), unknown = [];
  for (const r of rows) {
    const e = r.id && ITEM.get(r.id); if (!e || !e.it.lens || r.kind === "none") continue;
    const sp = typeof lensSpec === "function" ? lensSpec(e.it, e.s.id) : null, t = sp && typeof lensThread === "function" ? lensThread(e.it, sp) : null;
    const nm = String(e.it.name).split(/\s+/).slice(0, 2).join(" ");
    const add = (mm, lab) => { if (!mm || mm === "rear" || !/^\d{2,3}$/.test(String(mm).replace(/^M/i, ""))) { unknown.push(lab); return; } const k = +String(mm).replace(/^M/i, ""); (th.get(k) || th.set(k, []).get(k)).push(lab); };
    if (t && t.per) for (const [f, mm] of Object.entries(t.per)) add(mm, `${nm} ${f}`);
    else add(t && t.one, e.it.lens.set ? nm : e.it.name);
  }
  const h = (houseById(hid) || { name: "the house" }).name;
  const find = (r, mm) => { const m = impMatch(hid, `${r.name} ${mm}mm screw-in`), e = m.kind !== "none" && m.id && ITEM.get(m.id);
    return e && new RegExp("(^|[^0-9])" + mm + " *mm", "i").test(e.it.name) ? { id: m.id } : { id: "", why: `${h} has no ${mm}mm ${r.name}` }; };
  const ring = (a, b) => { for (const [id, e] of ITEM) if (e.h.id === hid && !e.it.removed && /step[\s-]*(?:up)?[\s-]*ring/i.test(e.it.name) && new RegExp("(^|[^0-9])" + a + "[^0-9]+" + b + "([^0-9]|$)").test(e.it.name)) return { id }; return { id: "", why: `${h} has no ${a}–${b}mm step-up ring` }; };
  const sizes = [...th.keys()].sort((a, b) => a - b);
  for (const r of scr) {
    if (!sizes.length) { r.fsz = { kind: r.name, sizes: [], rings: [], unknown }; continue; }
    if (r.adapt) {
      const max = sizes[sizes.length - 1];
      r.fsz = { kind: r.name, sizes: [{ mm: max, lenses: sizes.flatMap(k => th.get(k)), ...find(r, max) }], rings: sizes.slice(0, -1).map(k => ({ from: k, to: max, lenses: th.get(k), ...ring(k, max) })), unknown };
    } else r.fsz = { kind: r.name, sizes: sizes.map(k => ({ mm: k, lenses: th.get(k), ...find(r, k) })), rings: [], unknown };
    const gs = [...r.fsz.sizes.filter(x => x.id).map(x => ({ id: x.id, g: `${x.mm}mm` })), ...r.fsz.rings.filter(x => x.id).map(x => ({ id: x.id, g: `${x.from}–${x.to} ring` }))];
    if (gs.length) { r.scr = { gs, on: gs.map((x, j) => j), name: r.name }; r.kind = "maybe"; }
  }
}
// the lenses of one size, short: "Cooke SP3 25, 32, 50, 75" for four of one set
const impLensKey = ls => { const by = new Map(); for (const l of ls) { const m = /^(.*\S)\s+(\d+(?:\.\d+)?)$/.exec(l), k = m ? m[1] : l; (by.get(k) || by.set(k, []).get(k)).push(m ? m[2] : ""); }
  return [...by].map(([k, f]) => f.every(Boolean) ? `${k} ${f.sort((a, b) => a - b).join(", ")}` : k).join(" · "); };
/* a saved list made at another house (Ofir 22.12, ACC Boss's ruling): converted, not dropped. Each line (its item's name, or the words
   typed in, with its count, note and sub-lines) is read as a line of a list would be, against this house's catalog, so the same model, what
   you matched at the other house, and what this one lacks come to the same Check the import; nothing goes in before Create production */
function impFromList(L, hid) {
  const out = [];
  for (const it of L.items || []) {
    const e = it.id && ITEM.get(it.id), nm = String(e ? (e.it.brand && !e.it.name.toLowerCase().includes(String(e.it.brand).toLowerCase()) ? `${e.it.brand} ${e.it.name}` : e.it.name) : it.name || "").replace(/\s+/g, " ").trim();
    if (!nm) continue;
    const q = Math.max(1, Math.min(999, +it.qty || 1)), kids = (it.kids || []).map(c => ({ name: String(c.name).slice(0, 120), qty: c.qty || 0 }));
    let rs = impParse(`1* ${nm}`, hid);   // "1* ": the name read whole, never a count of its own ("4x5.6 ND")
    if (!rs.length) { const m = impMatch(hid, nm); rs = [{ name: nm, qty: 1, note: "", kind: m.kind, id: m.kind === "none" ? "" : m.id, init: m.kind === "none" ? "" : m.id, opts: m.opts.map(o => o.id), on: true, ndc: m.nd || [] }]; }
    const base = out.length;
    rs.forEach((r, j) => { r.raw = nm; r.qty = Math.min(999, (r.qty || 1) * q); if (r.grp != null) r.grp += base;
      if (j === 0) { if (it.note) r.note = [r.note, it.note].filter(Boolean).join(" · ").slice(0, 200); if (kids.length) r.kids = [...(r.kids || []), ...kids]; }
      out.push(r); });
  }
  out.forEach((r, i) => { r.i = i; });
  return out;
}
const impListText = L => (L.items || []).map(it => `${it.qty} × ${listItemName(it)}${it.note ? ` (${it.note})` : ""}`).join(String.fromCharCode(10));
/* the same line matched by you at another house: that item's model here, if this house has it (found by its name) */
function impElsewhere(hid, k) {
  if (!k) return "";
  for (const [h, m] of Object.entries(app.settings.impLearn || {})) {
    if (h === hid || !m || !m[k] || !ITEM.has(m[k])) continue;
    const e = ITEM.get(m[k]), q = impMatch(hid, [e.it.brand, e.it.name].filter(Boolean).join(" "));
    if (q.kind !== "none" && q.id && ITEM.get(q.id).h.id === hid) return q.id;
  }
  return "";
}
/* the parts a line joins: "+", "&", "and", "with", "incl." (not commas: "0.3, 0.6", "16, 20, 24" are one thing's details; "FX3 incl. 3 batteries":
   the camera with its batteries, ACC Boss ruling 28.12) */
const IMP_JOIN = /\s+(?:\+|&|and|with|w\/|incl\.?|including|includes)\s+|\s*\+\s*/i;
const impJoinParts = s => { s = String(s || ""); const d = s.search(/\s[–-]\s+(?=[֐-׿])/);   // "… + מיני גריפ-סטנד – פוקוס+במאי/צלם": the note after the dash is one (Learning Curve 22.12)
  if (d < 0) return impJoinParts0(s); const p = impJoinParts0(s.slice(0, d)); if (p.length) p[p.length - 1] += s.slice(d); return p; };
const impJoinParts0 = s => String(s || "").split(IMP_JOIN).reduce((a, x) => { const l = a[a.length - 1];   // inside a bracket: one part ("(long bars + lens support)")
    if (l != null && (l.split("(").length > l.split(")").length)) a[a.length - 1] = l + " + " + x; else a.push(x); return a; }, []).map(x => x.replace(/^[\s,\-–:]+|[\s,\-–:]+$/g, "")).filter(x => /[a-z]{2}|[א-ת]{2}/i.test(x.replace(/\d\s*mm/gi, " ")));   // a part in Hebrew too ("+ קייג' לריאלטו"); "& 30-80mm": the same lens's other focal, not a part
/* a part matched with the line's first item as context: "Charger for 24v Brick" is the battery's charger */
/* a part that is a thing of the main item stays under it (ACC Boss 29.12): one named only by what it is to the item ("+ סטנד", "+ קייג'",
   "+ מתאם לוילוק": its stand, cage, plate, cable, case), or an item made for the main one ("Rialto … For Sony Venice" after a Venice) */
const IMP_OWNOF = new Set(["cable", "case", "plate", "stand", "cage", "rod", "bracket", "adapter", "adaptor", "housing", "cloth", "vmount", "bmount", "goldmount"]);
function impPartOwn(id, mainId, p) {
  if (!ITEM.has(id)) return false;
  if (impToks(impMatchName(p)).every(w => IMP_GENERIC.has(w) || IMP_OWNOF.has(w) || impNum(w))) return false;
  if (!mainId || !ITEM.has(mainId)) return true;
  const m = ITEM.get(mainId).it, bt = new Set(impToks(m.brand || "")), mw = impToks(m.name).filter(w => w.length >= 3 && /[a-z]/.test(w) && !bt.has(w) && !IMP_GENERIC.has(w));   // "fx3" too
  const f = /\bfor\b(.*)$/i.exec(ITEM.get(id).it.name), ft = f ? new Set(impToks(f[1])) : null;
  return !(ft && mw.some(w => ft.has(w)));
}
function impPartMatch(hid, text, first, mainId) {
  const ctx = String(first || "").replace(/\s+for\s+.*$/i, "").trim();
  // the item's battery system goes with the part ("Swit V-Lock Batteries + Quad Charger": a V-Mount charger, Learning Curve 22.12)
  const bs = IMP_KINDS.find(s => s.has("vmount")), sys = impToks(ctx).find(w => bs.has(w));
  const a = impMatch(hid, text);
  if (sys && !impToks(text).some(w => bs.has(w))) { const c = impMatch(hid, `${text} ${sys}`); const other = a.id && ITEM.has(a.id) && impToks(ITEM.get(a.id).it.name).some(w => bs.has(w) && w !== sys);
    if (c.kind !== "none" && (other || !(a.kind === "sure" && c.kind !== "sure"))) return c; }   // found for sure alone, and of no other system, that ("פלטת וילוק + ננו-קלמפ": a clamp, not a battery; "V-Lock Batteries + Quad Charger": never the B-Mount one)
  const b = ctx && !impToks(text).some(w => impToks(ctx).includes(w)) ? impMatch(hid, `${text} for ${ctx}`) : null;
  return b && b.opts.length && !(a.kind === "sure" && b.kind !== "sure") && !(mainId && b.id === mainId) ? b : a;   // found for sure alone: that ("+ ARRI Cforce Mini Motor" after a Cvolution); never the item itself ("+ בייבי" after a Sachtler 18 is not the head)
}
/* "NDF 0.3, 0.6 (4x5.6)" at a house that has its NDs one by one (Diff-e-rent, Glikson): a line for each filter. At a house
   whose NDs come as sets (Utopia, Fitussi) the line stays one, and the set gets those filters */
function impDens(name) {
  const t = impMatchName(name); if (!/\bnd/i.test(t)) return [];
  return [...new Set(impToks(t).filter(w => /^[0-2]\.\d$/.test(w)))];
}
/* "set TIFFEN black satin", "Soft FX Set 4x5.6" at a house whose filters of that kind are one grade each (Ofir 21.12): a line for each
   grade it has, in the size the line names (or that the best match has), to check */
function impGradeSet(r, hid) {
  const pp = impJoinParts(r.name), fil0 = pp.length > 1 && (m => m.kind !== "none" && m.id && impFil(ITEM.get(m.id)))(impMatch(hid, pp[0], r.sec));
  // a filter set's parts are its details; another set's ("Bolt … Set 1:2 + 6x ספק", Learning Curve 22.12), or a part with its own count, stay parts
  if (fil0 && /\bsets?\b|סט/i.test(pp[0]) && !pp.slice(1).some(p => (impLine(p) || {}).saidQty)) r = { ...r, name: pp[0], note: [pp.slice(1).join(" + "), r.note].filter(Boolean).join(" · ") };   // "סט פרוקסר 138מ"מ + מתאם LMB"
  const t = impMatchName(r.name); if (!/\bsets?\b/i.test(t) || /\d\/\d|[⅛¼½]|\s-\d|(^|[\s,(])[0-2]\.\d/.test(t)) return [r];   // a grade or a density named: as it is
  const m0 = impMatch(hid, r.name, r.sec), e0 = m0.kind !== "none" && m0.id && ITEM.get(m0.id);
  if (e0 && (e0.it.ndset || (impFil(e0) && !impGrade(e0.it.name) && /\bset\b/i.test(e0.it.name)))) return [r];   // the house has it as a set
  const bare = r.name.replace(/\bsets?\b|סט(?![֐-׿])/gi, " "), m = impMatch(hid, bare, r.sec), e = m.kind !== "none" && m.id && ITEM.get(m.id), g0 = e && impFil(e) && impGrade(e.it.name);
  if (!g0) return [r];
  const of = [];
  for (const [id, x] of ITEM) { if (x.h.id !== hid || x.it.removed || !impFil(x)) continue; const g = impGrade(x.it.name); if (g && g.fam === g0.fam) of.push({ id, ...g }); }
  const said = impSize(t) || impSize(r.anchor || ""), sizes = [...new Set(of.map(x => x.size))];
  const size = said ? said : sizes.includes("4x5.6") ? "4x5.6" : g0.size;   // the size the line names, else 4x5.6, the usual one
  for (const [id, x] of ITEM) if (x.h.id === hid && !x.it.removed && impFil(x) && /\bset\b/i.test(x.it.name) && impFam(x.it.name) === g0.fam && impSize(x.it.name) === size)
    return [{ ...r, forceId: id }];   // the house has that set as one item ("Black Pro-Mist Set Of 3 Filters"): that, to check
  const sibs = of.filter(x => x.size === size);
  if (sibs.length < 2) return [r];
  const v = g => g.includes("/") ? g.split("/").reduce((a, b) => a / b) : +g;
  // one panel for the set, asking what it holds (Ofir 21.12, option C): each grade the house has, none ticked by itself
  const g1 = sibs[0].g, gname = ITEM.get(sibs[0].id).it.name.split(/\s+/).filter(w => ![g1, "-" + g1, "–" + g1, "+" + g1, "-", "–", "⅛", "¼", "½"].includes(w) && !/^(?:quarter|eighth?|half)$/i.test(w)).join(" ");
  return [{ ...r, gset: sibs.sort((a, b) => v(a.g) - v(b.g)).map(x => ({ id: x.id, g: x.g })), gname }];
}
const impFil = x => x.it.section === "filters" || x.c.id === "filters";
// a filter's size as one word: 4x5.65" and 4X5.6 are 4x5.6
const impSize = s => { const m = String(s).match(/(\d+(?:\.\d+)?)\s*["”]?\s*[x×]\s*(\d+(?:\.\d+)?)/i); return m ? m[1] + "x" + (/^5\.6/.test(m[2]) ? "5.6" : m[2]) : (String(s).match(/(\d{2,3})\s*mm\b/i) || [])[1] ? String(s).match(/(\d{2,3})\s*mm\b/i)[1] + "mm" : ""; };
/* a filter's grade, kind and size (Ofir 21.12): "Tiffen B.Pro-Mist 4X4 -1/4", "Tiffen B.Promist 1/8 4X5.6", "Black Pro-Mist Quarter ¼ Filter",
   "Tiffen 4X5.6 ND 0.6" → { g: "1/4", fam: "blackpromist", size: "4x4" }; none for a filter that is no grade of a kind */
function impGrade(name) {
  const n = String(name).replace(/⅛/g, " 1/8").replace(/¼/g, " 1/4").replace(/½/g, " 1/2"), size = impSize(n);
  const s = " " + n.toLowerCase().replace(/\d+(?:\.\d+)?\s*["”]?\s*[x×]\s*\d+(?:\.\d+)?\s*["”]?/g, " ").replace(/\d{2,3}\s*mm\b/g, " ") + " ";
  const g = !/\bsets?\b/i.test(n) && [...s.matchAll(/[\s(–+-](1\/8|1\/4|1\/2|[0-2]\.\d|[1-6])(?=[\s),]|-stop)/g)].pop();   // "Set Of 3 Filters" is a set, not a grade
  if (!g) return null;
  const fam = impFam(n);
  return fam ? { g: g[1], fam, size } : null;
}
const impFam = n => impToks(n).filter(w => !/^\d|^stop|^\+/.test(w) && !["tiffen", "filter", "filters", "quarter", "eight", "eighth", "half", "x", "inch", "set", "of"].includes(w)).sort().join(" ");
/* "Zeiss EF Milvus Set – 25mm, 50mm, 85mm" at a house that has no such set (Learning Curve 22.12): a line for each lens, its singles */
function impSplitFocals(r, hid) {
  const m = /^(.*?\D)\s*(\d{1,3}\s*(?:mm)?(?:\s*[,/&]\s*\d{1,3}\s*(?:mm)?)+)\s*\)?\s*$/i.exec(r.name || "");
  if (!m) return [r];
  const fs = m[2].match(/\d{1,3}/g), w = impMatch(hid, r.name, r.sec), we = w.kind !== "none" && w.id && ITEM.get(w.id);
  // "Radiance T1.5 Lens (21mm, 29mm, 40mm, 65mm)" against the house's 5-lens set: its four singles, to check (Learning Curve 22.12)
  const other = we && we.it.lens && we.it.lens.set && w.kind !== "sure" && (String(we.it.lens.focals || "").match(/\d+/g) || []).sort().join() !== [...fs].sort().join();
  if (!other && (!/\b(?:sets?|kits?)\b|סט/i.test(r.name) || w.kind !== "none")) return [r];
  const head = m[1].replace(/\b(?:sets?|kits?)\b|סט|[(–\-:]+\s*$/gi, " ").replace(/\s+/g, " ").trim();
  if (fs.length < 2 || !/[a-z]{2}/i.test(head)) return [r];
  const out = fs.map(f => ({ ...r, name: `${head} ${f}mm` }));
  const singles = out.filter(x => { const m = impMatch(hid, x.name, r.sec), e = m.kind !== "none" && m.id && ITEM.get(m.id); return e && e.it.lens && !e.it.lens.set; }).length;   // a single lens of it, not the house's own set
  return singles >= (other ? 2 : 1) ? out : [r];   // each single as found (ACC Boss's ruling 22.12)
}
function impSplitNd(r, hid) {
  const ds = impDens(r.name); if (ds.length < 2) return [r];
  const m = impMatch(hid, r.name, r.sec), e = m.id && ITEM.get(m.id);
  if (e && e.it.ndset && m.kind !== "none") return [r];
  const base = impMatchName(r.name).replace(/\(\s*[\d.,\s]+\)/g, " ").replace(/(^|[\s,])[0-2]\.\d(?=[\s,]|$)/g, " ").replace(/[,\s]+/g, " ").trim();
  return ds.map(d => ({ ...r, name: base + " " + d }));
}
// a lens set's lenses on lines of their own ("Cooke S4 18", "Cooke S4 25"…) picked as the set: one set, not one per line
function impSetLine(r) {
  const e = r.id && ITEM.get(r.id); if (!e || !((e.it.lens && e.it.lens.set) || e.it.ndset)) return false;   // a lens set, or an ND set (its densities on lines of their own)
  const nums = impToks(impMatchName(r.name)).filter(impNum), own = new Set(impToks(e.it.name));
  return nums.some(n => !own.has(n));
}
/* into the list: the same lines repeated add up; what the catalog doesn't have is typed in, under Other */
/* a set and the TX / RX the line asked for: the house's set comes 1:1 unless its name says 1:2; each one more than it holds is one more
   TX or RX on the set's line, per set (Ofir 21.12: "סט בולט 750 משדר + 2* מקלטים" at Utopia is the set and one more RX) */
const impTxOk = r => { const e = r.id && ITEM.get(r.id); return !!(e && e.it.txrx && !wlEven(r.id)); };   // a set counted in TX and RX (a Teradek, a Hollyland)
/* the review's TX / RX (Ofir 21.12, option B): in place of the count, the pill Add Gear has ("TX 1  RX 2"); a tap slides out the two
   counters under it, over the panel, so nothing moves */
function impTxHtml(r) {
  if (r.tx === undefined) { const v = impTxRxOf(r); r.tx = v.tx ?? r.qty; r.rx = v.rx ?? r.qty; }
  return `<span class="q-sets"><button type="button" class="tx-pill" data-act="imp-tx" data-i="${r.i}" aria-expanded="false" aria-label="${r.tx} transmitters, ${r.rx} receivers: change"><span>TX <b>${r.tx}</b></span><span>RX <b>${r.rx}</b></span></button></span>`;
}
function impTxOpen(b) {
  const row = b.closest(".imp-row"), r = impState && impState.rows[+b.dataset.i]; if (!row || !r) return;
  const was = row.querySelector(".imp-txp"); document.querySelectorAll(".imp-txp").forEach(x => x.remove()); document.querySelectorAll('.imp-row .tx-pill[aria-expanded="true"]').forEach(x => x.setAttribute("aria-expanded", "false"));
  if (was) return;   // tapped again: closed
  const c = f => `<span class="tr"><span>${f.toUpperCase()}</span><span class="stepper sm"><button type="button" data-act="imp-txs" data-i="${r.i}" data-f="${f}" data-d="-1" aria-label="One ${f.toUpperCase()} less">−</button><input type="number" readonly value="${r[f]}" aria-label="${f === "tx" ? "Transmitters" : "Receivers"}" data-f="${f}"><button type="button" data-act="imp-txs" data-i="${r.i}" data-f="${f}" data-d="1" aria-label="One ${f.toUpperCase()} more">+</button></span></span>`;
  row.insertAdjacentHTML("beforeend", `<div class="tx-pop imp-txp" role="group" aria-label="Transmitters and receivers"><div class="tx-in">${c("tx")}${c("rx")}</div></div>`);
  const el = row.querySelector(".imp-txp"), rr = row.getBoundingClientRect(), br = b.getBoundingClientRect();
  el.style.top = (br.bottom - rr.top + 3) + "px"; el.style.right = Math.max(0, rr.right - br.right - 10) + "px"; el.firstElementChild.style.minWidth = Math.ceil(br.width) + "px";
  b.setAttribute("aria-expanded", "true"); void el.offsetHeight; el.classList.add("open");
}
function impTxStep(b) {
  const r = impState && impState.rows[+b.dataset.i], f = b.dataset.f; if (!r || !f) return;
  const v = Math.max(0, Math.min(99, (r[f] || 0) + +b.dataset.d)); if (!v && !(f === "tx" ? r.rx : r.tx)) return;   // never no TX and no RX
  r[f] = v; r.qty = Math.max(1, Math.min(r.tx, r.rx));
  const row = b.closest(".imp-row"), inp = b.parentElement.querySelector("input"); if (inp) inp.value = v;
  const pill = row && row.querySelector(".tx-pill"); if (pill) { pill.querySelectorAll("b")[f === "tx" ? 0 : 1].textContent = v; pill.setAttribute("aria-label", `${r.tx} transmitters, ${r.rx} receivers: change`); }
}
function impTxRxOf(r) {
  const e = r.txrx && ITEM.get(r.id); if (!e || !e.it.txrx || wlEven(r.id)) return {};
  const nm = e.it.name, kr = +((nm.match(/\b1\s*:\s*(\d)\b/) || nm.match(/(\d)\s*x\s*rx\b/i) || [])[1] || 1);
  const tx = r.qty * (1 + Math.max(0, r.txrx.t - 1)), rx = r.qty * (1 + Math.max(0, r.txrx.n - kr));
  return tx === rx ? {} : { tx, rx };
}
function impItems(rows) {
  const by = new Map();
  rows = rows.flatMap(r => r.set || r.scr ? (r.set || r.scr).on.map(j => ({ ...r, set: null, scr: null, id: (r.set || r.scr).gs[j].id, nm: "" })) : [r]);   // a set: each grade ticked, the set's count; screw-in: each size pressed
  for (const r of rows) {
    if (!r.on || !(r.qty > 0)) continue;
    const k = r.id ? "i:" + r.id : "c:" + flat(r.name);
    const nd = r.id ? impNd(r.id, r.name, r.ndc || []) : [];   // an ND set: the filters the lines name, all of them together
    const kids = (r.kids || []).map(c => ({ name: String(c.name).slice(0, 120), qty: c.qty || 0 }));   // what came with it: under it on the list (a saved list's sub-lines keep their count)
    if (by.has(k)) { const x = by.get(k); if (kids.length) x.kids = [...(x.kids || []), ...kids]; if (x.lens && impSetLine(r)) x.qty = Math.max(x.qty, r.qty); else x.qty += r.qty; x.lens = x.lens && impSetLine(r); if (nd.length) x.nd = [...new Set([...(x.nd || []), ...nd])]; }
    else by.set(k, r.id && ITEM.has(r.id) ? { id: r.id, qty: r.qty, ...(impTxOk(r) && r.tx !== undefined ? (r.tx === r.rx ? {} : { tx: r.tx, rx: r.rx }) : impTxRxOf(r)), lens: impSetLine(r), note: (r.note || "").slice(0, 200), ...(nd.length ? { nd } : {}), ...(r.nm ? { name: r.nm } : {}), ...(kids.length ? { kids } : {}) } : { name: (r.nm || r.name).slice(0, 120), section: r.sec || CAT_OTHER, qty: r.qty, note: (r.note || "").slice(0, 200), ...(kids.length ? { kids } : {}) });
  }
  return [...by.values()].map(({ lens, ...x }) => ({ ...x, qty: Math.min(999, x.qty) }));
}

/* --- the screens (Ofir 20.12, R1; placed by option A, 20.12): on New production, Start from is one menu, Empty list first, then the
   saved lists, then "Import a list (file or text)…" last, a quiet way in rather than a button that asks for a file. It opens a sheet: paste the list
   or choose a file, then check it, grouped (to check, not in the catalog, found), each line with its tick and count and the line as
   it was written under it. "Use N lines" keeps it for Create production; nothing is added before that --- */
var impState = null;   // { hid, text, rows, ready } while the New production form is open
const IMP_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>`;
const IMP_ACCEPT = ".docx,.xlsx,.pdf,.csv,.txt,text/plain,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const impOnRows = () => impState ? impState.rows.filter(r => r.on && r.qty > 0 && (!r.set || r.set.on.length) && (!r.scr || r.scr.on.length)) : [];
const impLines = () => impOnRows().reduce((a, r) => a + (r.set || r.scr ? (r.set || r.scr).on.length : 1), 0);   // a set: a line for each grade ticked
const IMP_GO = "__imp", IMP_READY = "__imp_ready";
/* Import a list is the admin's alone for now (ACC Boss 29.12, Ofir: not accurate enough yet for others; one app, not two builds): the
   same mark as the Control room (app.isAdmin, admins/<uid> on the server), kept on this device for this account so it works offline after a
   first sign-in. Everyone else has no way in: no menu entry, and the sheet, the file, the mic, Read and Use refuse. Copy to and a saved list
   of another house (checked against this house's catalog) stay for everyone; lists made by an import and what was learned stay as they are */
const IMP_ADM = "accam-imp-admin-v1";
function impAllowed() {
  if (typeof app !== "undefined" && app.isAdmin) return true;
  const S = typeof window !== "undefined" && window.AC_STATS; if (!S || !S.uid) return false;
  try { return localStorage.getItem(IMP_ADM) === String(S.uid); } catch (e) { return false; }
}
// the server's answer (adminCheck): an admin remembered on this device, a no forgets it; offline or an error keeps what was known
function impAdminSeen(r) {
  const S = typeof window !== "undefined" && window.AC_STATS;
  try { if (r === "ok" && S && S.uid) localStorage.setItem(IMP_ADM, String(S.uid)); else if (r === "missing" || r === "denied") localStorage.removeItem(IMP_ADM); } catch (e) {}
  if (typeof app !== "undefined" && app.view === "form") impSync();   // an option in the menu, or the menu as it was: nothing moves
}
var impPrev = "";   // what Start from showed before "Import a list…" was chosen: shown again when the sheet closes
function impStartHtml(lists, pick, hid = impHid()) {
  if (pick === undefined) { pick = ""; impPrev = ""; }   // a new form starts on Empty list
  const ready = impState && impState.ready, n = impOnRows().length, here = houseById(hid), go = impAllowed();
  if (!lists.length && !ready && !go) return "";   // nothing to start from but an empty list: no menu
  const val = ready ? IMP_READY : pick;
  const o = (v, t) => `<option value="${esc(v)}"${v === val ? " selected" : ""}>${esc(t)}</option>`;
  // another house's list is matched to this one's catalog (Ofir 22.12): "My Alexa list · Fitussi → check against Utopia"
  const lt = L => { const h = (houseById(L.houseId) || {}).name || ""; return here && L.houseId !== hid ? `${L.name} · ${h.split(" ")[0]} → check against ${here.name.split(" ")[0]}` : `${L.name} · ${h}`; };   // the short names, as the house buttons
  return `<div class="field" id="startField"><label for="f-startlist">Start from</label>
    <select id="f-startlist" name="startList">${o("", "Empty list")}${lists.map(L => o(L.id, lt(L))).join("")}${ready ? o(IMP_READY, `${impState.src || "Imported list"} · ${n} line${n === 1 ? "" : "s"}`) : ""}${go ? o(IMP_GO, "Import a list (file or text)…") : ""}</select></div>`;
}
// the menu again, as the import now stands (checked lines, or none); a saved list picked stays picked
function impSync() {
  const f = document.getElementById("startField"); if (!f) return;
  const cur = (document.getElementById("f-startlist") || {}).value || "";
  f.outerHTML = impStartHtml(savedLists(), cur === IMP_GO ? impPrev : cur === IMP_READY ? "" : cur);
}
// a choice on Start from: "Import a list…" opens the sheet (the menu keeps what it showed); anything else is where the list starts,
// so an import checked before is let go
function impStartPick(sel) {
  if (sel.value === IMP_GO) { impSync(); if (impAllowed()) impOpen(); return; }
  const L = savedLists().find(x => x.id === sel.value), hid = impHid();
  if (L && hid && L.houseId !== hid) {   // another house's list: checked against this house's catalog first, as an import is
    const rows = impParse(L, hid); impState = { hid, text: impListText(L), rows, ready: false, src: L.name, file: null, list: L.id };
    const f = document.getElementById("startField"); if (f) f.outerHTML = impStartHtml(savedLists(), impPrev);   // until Use: what it showed before
    if (!rows.length) { toast(`“${L.name}” has no lines to bring in.`); return; }
    impReview(); return;
  }
  if (sel.value !== IMP_READY) impPrev = sel.value;
  if (sel.value !== IMP_READY && impState && impState.ready) { impState.ready = false; impSync(); }
}
const impHid = () => (document.getElementById("housePick") || { dataset: {} }).dataset.value || "";
// its title and a × to close it, as Sign in has (Ofir 21.12)
const impHead = (t, more = "", raw = false, sub = "") => `<div class="au-head">${sub ? `<div class="imp-tt">` : ""}<h3 class="plain">${raw ? t : esc(t)}</h3>${sub ? `${sub}</div>` : ""}${more ? `<span class="grow"></span>${more}` : ""}<button class="au-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>`;
/* the list as the app read it, line by line (Ofir 21.12): to hold what was understood against the list itself; the document icon of
   Add Gear's rental forms opens it, and Back returns to the check as it was */
const impOgBtn = () => { const t = impState && impState.file ? `Open ${impState.file.name}` : "The list as read";
  return `<button class="btn icon-btn lt-ico imp-og" type="button" data-act="imp-og" aria-label="${esc(t)}" title="${esc(t)}">${RF_ICON}</button>`; };
/* the file itself (Ofir 21.12): a list read from a file opens that file, as it was chosen, in the browser's or the phone's own viewer
   (a PDF or text in a tab; Word and Excel go to their app); nothing leaves the phone. A pasted list has no file: its lines as read.
   How it opens goes by what the file is, never by the type the file says it has (Boss 29.12): a PDF by its first bytes, a .txt or .csv
   as plain text; anything else (Word, Excel, any other) is saved, never opened in a tab. Read once, when the file is chosen */
const impKinds = new WeakMap();
async function impFileKind(f) {
  let b = []; try { b = [...new Uint8Array(await f.slice(0, 5).arrayBuffer())]; } catch (e) {}
  if (String.fromCharCode(...b) === "%PDF-") return "pdf";
  return /\.(txt|csv)$/i.test(String(f.name || "")) ? "text" : "save";
}
function impOpenFile(f) {
  const kind = impKinds.get(f) || "save", type = kind === "pdf" ? "application/pdf" : kind === "text" ? "text/plain;charset=utf-8" : "application/octet-stream";
  const url = URL.createObjectURL(new Blob([f], { type })), a = document.createElement("a");
  a.href = url; a.rel = "noopener"; if (kind === "save") a.download = String(f.name || "list"); else a.target = "_blank";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120000);
}
function impOgHtml() {
  const lines = String(impState && impState.text || "").split(String.fromCharCode(10)).map(l => l.trim()).filter(Boolean);
  const from = impState && impState.src ? `From “<bdi dir="auto">${esc(impState.src)}</bdi>”, line by line as the app read it.` : "The text you pasted, line by line as the app read it.";
  return `<div class="sheet imp-sheet">${impHead("The list as read")}<p class="hint">${from}</p>
    <ol class="imp-og-list">${lines.map(l => `<li dir="auto">${esc(l)}</li>`).join("")}</ol>
    <div class="modal-actions"><button class="btn" type="button" data-act="imp-og-back">Back to the check</button></div></div>`;
}
function impOg() {
  if (!impState) return;   // nothing read: no list to show
  if (impState && impState.file) { try { impOpenFile(impState.file); return; } catch (e) { errNote(e, "imp-file-open"); } }
  const L = document.querySelector("#modal .ck-list"); if (impState) impState.scroll = L ? L.scrollTop : 0;
  showModal(impOgHtml());
}
function impOgBack() {
  impReview(); const L = document.querySelector("#modal .ck-list"); if (L && impState && impState.scroll) L.scrollTop = impState.scroll;
}
function impOpen() {
  impMicStop(); if (!impAllowed()) return;
  const hid = impHid();
  if (!houseById(hid)) { const err = document.getElementById("houseErr"); if (err) err.hidden = false; toast("Pick the rental house first: the list is matched to its catalog."); return; }
  const h = houseById(hid);
  showModal(`<div class="sheet imp-sheet">${impHead("Import a list")}
    <p class="hint">Paste a gear list (from WhatsApp, mail, anywhere) or choose a file: Word, Excel, PDF, CSV or text. Each line is matched to ${esc(h.name)}'s catalog, and you check it before anything is added.</p>
    <div class="field"><label for="imp-text">The list</label><textarea id="imp-text" rows="8" dir="auto" maxlength="60000" spellcheck="false" placeholder="2x Alexa Mini&#10;Cooke S4 25mm&#10;Easyrig">${esc(impState && !impState.list && impState.text || "")}</textarea></div>
    <div class="modal-actions"><label class="btn imp-file">${IMP_ICON}Choose a file<input type="file" id="imp-file" accept="${IMP_ACCEPT}" hidden></label>${impMicHtml()}<span class="grow"></span><button class="btn primary" type="button" data-act="imp-read">Read the list</button></div></div>`);
}
// the list's name on Start from, once checked (Ofir 21.12): its file's name; a pasted list stays "Imported list"
var impFileName = "", impFileBody = null, impFileObj = null;
async function impFile(f) {
  impMicStop(); if (!impAllowed()) return;
  try { impKinds.set(f, await impFileKind(f)); const t = await impFileText(f); const ta = document.getElementById("imp-text"); if (ta) ta.value = String(t).slice(0, 60000);
    impFileName = String(f.name || "").replace(/\.[a-z0-9]{1,5}$/i, "").trim().slice(0, 80); impFileBody = ta ? ta.value : ""; impFileObj = f; impRead(); }
  catch (e) {
    const m = e && e.message;
    toast(m === "big" ? "That file is too large (over 12 MB)." : m === "zip" ? "Word and Excel files need the internet the first time. Connect and try again, or paste the list."
      : m === "kind" ? "That file can't be read. Use Word (.docx), Excel (.xlsx), PDF, CSV or text, or paste the list." : "That file couldn't be read. Paste the list instead.");
    if (m !== "big" && m !== "kind" && m !== "zip") errNote(e, "imp-read");
  }
}
function impRead() {
  impMicStop(); if (!impAllowed()) return;
  const ta = document.getElementById("imp-text"), text = ta ? ta.value : "", hid = impHid();
  if (!text.trim()) { toast("Paste a list or choose a file first."); return; }
  const rows = impParse(text, hid);
  if (!rows.length) { toast("No gear lines found in that text."); return; }
  const src = impFileName && text === impFileBody ? impFileName : impState && impState.text === text ? impState.src || "" : "";
  const file = impFileName && text === impFileBody ? impFileObj : impState && impState.text === text ? impState.file || null : null;
  const again = !!impState && impState.text === text && impState.hid === hid;
  impState = { hid, text, rows, ready: false, src, file };
  // every line found for sure: nothing to check, the list is ready (Ofir 21.12); reading the same list again opens the check
  if (!again && rows.every(r => r.kind === "sure")) {
    impState.ready = true; closeModal(); impSync();
    toast(`All ${rows.length} line${rows.length === 1 ? "" : "s"} found. To see them: Import a list…, then Read the list.`);
    return;
  }
  impReview();
}
function impFoldToggle(b) {   // the found lines, folded or open, kept as they are
  if (!impState) return;
  impState.showFound = !impState.showFound;
  const box = document.getElementById("impFound"); if (box) box.hidden = !impState.showFound;
  b.setAttribute("aria-expanded", String(impState.showFound));
  const sm = b.querySelector("small"), tap = impState.showFound ? "Tap to fold them." : "Tap to see them.";
  if (sm) { if (impState.cv) sm.innerHTML = `The same at <span class="nw">${esc((houseById(impState.hid) || {}).name || "the house")}</span>. ${tap}`; else sm.textContent = `Matched for sure. ${tap}`; }
}
const impSay = rows => { const n = k => rows.filter(r => r.kind === k).length;
  return [`${rows.length} line${rows.length === 1 ? "" : "s"}`, n("sure") && `${n("sure")} found`, n("maybe") && `${n("maybe")} to check`, n("none") && `${n("none")} not in the catalog`].filter(Boolean).join(", ") + "."; };
const SPLIT_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-7M12 14 6 8M12 14l6-6M6 3v5h5M18 3v5h-5"/></svg>`;
const impTag = r => r.tag ? ` <span class="imp-unit">${esc(r.tag)}</span>` : "";   // a copied list's unit and camera, when it has more than one
const impPart = r => { if (r.grp == null) return ""; const sib = impState.rows.filter(x => x.grp === r.grp).sort((a, b) => a.part - b.part); return sib.length > 1 ? ` · ${sib.indexOf(r) + 1} of ${sib.length}` : ""; };   // one line read in parts: which part
const IMP_PEN = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>`;
// a line's note (Ofir 23.12, the full-screen check, option C): a Note button beside Split opens the field under the row; a note
// already written always shows. The field: same id each time, so the button names what it opens
const IMP_NOTE_I = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16M4 10h16M4 15h10"/><path d="M17 15v6M14 18h6"/></svg>`;   // lines with a plus: add a note (Design's, from the preview Ofir picked)
const impNoteOpen = r => !!(r.ntOpen || String(r.note || "").trim());
const impNbHtml = r => `<button class="btn sm icon-btn imp-nb" type="button" data-act="imp-nb" data-i="${r.i}" aria-expanded="${impNoteOpen(r)}" aria-controls="impN${r.i}" aria-pressed="${!!String(r.note || "").trim()}" aria-label="Note for “${esc(r.raw)}”" title="Note">${IMP_NOTE_I}<span>Note</span></button>`;
const impNoteHtml = r => `<input class="imp-note" type="text" id="impN${r.i}" data-imp-note="${r.i}" value="${esc(r.note || "")}" maxlength="200" dir="auto" autocomplete="off" placeholder="Note (optional)" aria-label="Note for “${esc(r.raw)}”"${impNoteOpen(r) ? "" : " hidden"}>`;
function impNb(i) {   // the Note button: the field opens under the row (focused), or closes; one with words in it stays
  const r = impState && impState.rows[i]; if (!r) return;
  r.ntOpen = String(r.note || "").trim() ? true : !r.ntOpen;
  const f = document.getElementById && document.getElementById(`impN${i}`), b = document.querySelector && document.querySelector(`[data-act="imp-nb"][data-i="${i}"]`);
  if (f) f.hidden = !impNoteOpen(r);
  if (b) b.setAttribute("aria-expanded", String(impNoteOpen(r)));
  if (f && r.ntOpen && f.focus) f.focus();
}
// the name a line goes in with before it's changed: its item's (an ND set's with the filters the line names), or the line's own words
const impNmOf = r => { const e = r.id && ITEM.get(r.id); return !e ? r.name : (e.it.ndset && ndLineName(e, impNd(r.id, r.name, r.ndc || []))) || e.it.name; };
const impFit = ta => { if (ta) { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; } };   // the field as tall as its name: nothing cut
function impNm(i) {   // the pencil: the name opens as a field, or closes keeping what was typed
  const r = impState && impState.rows[i]; if (!r) return;
  r.nmOpen = !r.nmOpen;
  const el = document.querySelector(`[data-imp-on="${i}"]`)?.closest(".imp-row"); if (!el) return;
  el.outerHTML = impRowHtml(r);
  if (r.nmOpen) { const ta = document.querySelector(`[data-imp-nm="${i}"]`); if (ta) { impFit(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
}
/* a filter set at a house that has it one grade at a time (Ofir 21.12, option C): "What's in this set?", a button for each grade, none
   pressed by itself, how many are ticked and All; each grade ticked goes in as a line of the set's count */
function impSetHtml(r) {
  const h = (houseById(impState && impState.hid) || { name: "the house" }).name, n = r.set.gs.length, k = r.set.on.length, all = k === n;
  return `<label class="ck-row imp-row imp-set"><span class="imp-o" dir="auto">“${esc(r.raw)}”${impTag(r)}</span><input type="checkbox" data-imp-on="${r.i}"${r.on ? " checked" : ""}><span class="ck-n imp-set-n" dir="auto">${esc(r.set.name)} – set</span>`
    + `<span class="imp-set-q">What's in this set? Tick what it holds.</span>`
    + `<span class="imp-grades" role="group" aria-label="Grades in “${esc(r.raw)}”">${r.set.gs.map((x, j) => `<button type="button" class="imp-gr" data-act="imp-gr" data-i="${r.i}" data-g="${j}" aria-pressed="${r.set.on.includes(j)}" aria-label="${esc(ITEM.get(x.id).it.name)}">${esc(x.g)}</button>`).join("")}</span>`
    + `<span class="imp-set-bar"><small>${k} of ${n} grades ${esc(h)} has · each a line of ${r.qty}</small><button class="btn sm" type="button" data-act="imp-gr-all" data-i="${r.i}" aria-pressed="${all}">${all ? "None" : `All ${n}`}</button></span>`
    + `<span class="imp-sub"><span class="imp-ctl">${impNbHtml(r)}<span class="stepper sm"><button type="button" data-act="imp-dec" data-i="${r.i}" aria-label="Fewer">−</button><input type="number" min="1" max="999" inputmode="numeric" data-imp-q="${r.i}" value="${r.qty}" aria-label="How many of each"><button type="button" data-act="imp-inc" data-i="${r.i}" aria-label="More">+</button></span></span></span>`
    + impNoteHtml(r) + `</label>`;
}
/* screw-in filters for the list's lenses (Ofir 21.12, option B): the set panel's look; a button for each size (and step-up ring) the house
   has, pressed; under them which lenses each is for, and what the house lacks or a lens with no front thread, said only */
function impScrewHtml(r) {
  const s = r.scr, f = r.fsz, n = s.gs.length, k = s.on.length, all = k === n;
  const ln = (t, ls, x) => `<b>${esc(t)}:</b> ${esc(impLensKey(ls) + (x.id ? "" : ` (${x.why})`))}`;   // each size in bold, as in the preview Ofir picked
  const key = [...f.sizes.map(x => ln(`${x.mm}mm`, x.lenses, x)), ...f.rings.map(x => ln(`${x.from}–${x.to} ring`, x.lenses, x)),
    ...(f.unknown.length ? [esc(`No screw-in size: ${f.unknown.join(" · ")}`)] : [])];
  return `<label class="ck-row imp-row imp-set"><span class="imp-o" dir="auto">“${esc(r.raw)}”${impTag(r)}</span><input type="checkbox" data-imp-on="${r.i}"${r.on ? " checked" : ""}><span class="ck-n imp-set-n" dir="auto">${esc(s.name)} – screw-in</span>`
    + `<span class="imp-set-q">${f.rings.length ? "One at the largest thread, a step-up ring for each smaller one." : "One for each thread size of the list's lenses."}</span>`
    + `<span class="imp-grades" role="group" aria-label="Sizes for “${esc(r.raw)}”">${s.gs.map((x, j) => `<button type="button" class="imp-gr" data-act="imp-gr" data-i="${r.i}" data-g="${j}" aria-pressed="${s.on.includes(j)}" aria-label="${esc(ITEM.get(x.id).it.name)}">${esc(x.g)}</button>`).join("")}</span>`
    + `<span class="imp-set-bar"><small>${key.join("<br>")}</small></span>`
    + `<span class="imp-set-bar"><small>${k} of ${n} · each a line of ${r.qty}</small><button class="btn sm" type="button" data-act="imp-gr-all" data-i="${r.i}" aria-pressed="${all}">${all ? "None" : `All ${n}`}</button></span>`
    + `<span class="imp-sub"><span class="imp-ctl">${impNbHtml(r)}<span class="stepper sm"><button type="button" data-act="imp-dec" data-i="${r.i}" aria-label="Fewer">−</button><input type="number" min="1" max="999" inputmode="numeric" data-imp-q="${r.i}" value="${r.qty}" aria-label="How many of each"><button type="button" data-act="imp-inc" data-i="${r.i}" aria-label="More">+</button></span></span></span>`
    + impNoteHtml(r) + `</label>`;
}
function impGrTap(b, every) {   // a grade of a set ticked or not, or all of them; a screw-in size the same
  const r = impState && impState.rows[+b.dataset.i], s = r && (r.set || r.scr); if (!s) return;
  if (every) s.on = s.on.length === s.gs.length ? [] : s.gs.map((x, j) => j);
  else { const j = +b.dataset.g; s.on = s.on.includes(j) ? s.on.filter(x => x !== j) : [...s.on, j].sort((a, c) => a - c); }
  const el = b.closest(".imp-row"); if (el) el.outerHTML = impRowHtml(r);
  const u = document.getElementById("impUse"); if (u) u.textContent = impUseText();
}
function impRowHtml(r) {
  if (r.set) return impSetHtml(r);
  if (r.scr) return impScrewHtml(r);
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? " selected" : ""}>${esc(t)}</option>`;
  const nm = id => { const e = ITEM.get(id); return !e ? id : (e.it.ndset && ndLineName(e, impNd(id, r.name, r.ndc || []))) || e.it.name; };   // an ND set: with the filters the line names
  // the chosen item shows the name the line will go in with, when it was changed here
  const pick = r => `<select data-imp-pick="${r.i}" data-search="Search the whole catalog" aria-label="What “${esc(r.name)}” is" dir="auto">${(r.kind === "none" ? ["", ...r.opts] : [...r.opts, ""]).map(id => id ? opt(id, id === r.id && r.nm ? r.nm : nm(id), id === r.id) : opt("", !r.id && r.nm ? r.nm : "Type in as written", !r.id)).join("")}</select>`;
  // the name (Ofir 21.12, option A): a pencil beside it opens it as a field in the same place, to change the words the line goes into the list with
  const name = r.nmOpen ? `<textarea class="imp-nmin" data-imp-nm="${r.i}" rows="1" maxlength="160" dir="auto" spellcheck="false" aria-label="Name on the list">${esc(r.nm || impNmOf(r))}</textarea>`
    : pick(r);   // found for sure too: the same menu, to put the right item in place of a wrong one (Ofir 21.12)
  // the list's own words first, over the item suggested for them (Ofir 21.12)
  return `<label class="ck-row imp-row"><input type="checkbox" data-imp-on="${r.i}"${r.on ? " checked" : ""}><span class="ck-n imp-nmw">${name}<button class="imp-pen" type="button" data-act="imp-nm" data-i="${r.i}" aria-pressed="${!!r.nmOpen}" aria-label="Edit the name of “${esc(r.raw)}”" title="Edit the name">${IMP_PEN}</button></span>${impKidsHtml(r)}<span class="imp-sub"><span class="imp-o" dir="auto">“${esc(r.raw)}”${impPart(r)}${impTag(r)}</span><span class="imp-ctl">`
    + `<button class="btn sm icon-btn imp-split" type="button" data-act="imp-split" data-i="${r.i}" aria-label="Split “${esc(r.raw)}”: one more item from this line">${SPLIT_ICON}<span>Split</span></button>` + impNbHtml(r)
    + (impTxOk(r) ? impTxHtml(r) : `<span class="stepper sm"><button type="button" data-act="imp-dec" data-i="${r.i}" aria-label="Fewer">−</button><input type="number" min="1" max="999" inputmode="numeric" data-imp-q="${r.i}" value="${r.qty}" aria-label="How many"><button type="button" data-act="imp-inc" data-i="${r.i}" aria-label="More">+</button></span>`) + `</span></span>`
    // a note for the line (Ofir 21.12, option 3): what the list's line says under the item, in grey; the line's own details come in it
    + impNoteHtml(r) + `</label>`;
}
// what came with the item on its line and isn't in the catalog (Ofir 21.12, option A): goes in under it, or made a line of its own, or dropped
const impKidsHtml = r => (r.kids || []).map((c, j) => `<span class="imp-kid"><span class="imp-kid-n" dir="auto"><b aria-hidden="true">+</b> ${esc(c.name)} <small>(with this item)</small></span>`
  + `<button class="btn sm" type="button" data-act="imp-kid-own" data-i="${r.i}" data-k="${j}" aria-label="Make “${esc(c.name)}” a line of its own">Own line</button>`
  + `<button class="x" type="button" data-act="imp-kid-x" data-i="${r.i}" data-k="${j}" aria-label="Leave out “${esc(c.name)}”">×</button></span>`).join("");
function impKidX(i, j) {
  const r = impState && impState.rows[i]; if (!r || !(r.kids || [])[j]) return;
  const [c] = r.kids.splice(j, 1); (r.dropped || (r.dropped = [])).push(c.name);
  const el = document.querySelector(`[data-imp-on="${i}"]`)?.closest(".imp-row"); if (el) el.outerHTML = impRowHtml(r);
}
// a split line's parts stay together, in their order, where the line was
const impOrd = r => r.grp != null ? r.grp + r.part / 1000 : r.i;
function impReview() {
  if (!impState) return;   // nothing to check (Back with no list)
  const { rows, hid } = impState, h = houseById(hid) || { name: "the house" }, say = impSay(rows);
  const of = k => rows.filter(r => r.kind === k).sort((a, b) => impOrd(a) - impOrd(b));
  const cv = !!impState.cv;   // a list copied to another house: the same, similar, or not there
  const hn = `<span class="nw">${esc(h.name)}</span>`;   // Diff-e-rent never broken at its hyphens
  // each group in its own block: a copy's (option C) and the import's (the full-screen check, option C, 23.12); imp-grp is both
  const grp = [[cv ? "Similar · check" : "To check", "maybe", cv ? "cv-grp cv-sim" : "imp-chk"], [cv ? `Not in ${hn}: pick another, or keep it typed under Other` : `Not in ${esc(h.name)}'s catalog: typed in, under Other`, "none", cv ? "cv-grp cv-none" : "imp-none"]]
    .map(([t, k, g]) => { const rs = of(k); if (!rs.length) return ""; return `<div class="imp-grp ${g}"><div class="ck-h">${cv ? t : esc(t)}</div>${rs.map(impRowHtml).join("")}</div>`; }).join("");
  // what was found for sure: folded into one line at the top, opened by a tap (Ofir 21.12, option 2); only what's unsure is open
  const sure = of("sure"), open = !!impState.showFound;
  const fold = sure.length ? `<button class="imp-fold" type="button" data-act="imp-fold" aria-expanded="${open}" aria-controls="impFound"><span class="imp-fold-ok" aria-hidden="true">✓</span><span class="imp-fold-t"><b>${sure.length} ${cv ? "the same" : "found"}</b><small>${cv ? `The same at ${hn}.` : "Matched for sure."} ${open ? "Tap to fold them." : "Tap to see them."}</small></span><span class="imp-fold-chev" aria-hidden="true"></span></button>`
    + `<div class="imp-found" id="impFound"${open ? "" : " hidden"}>${sure.map(impRowHtml).join("")}</div>` : "";
  const sayP = `<p class="hint" id="impSay">${esc(say)}</p>`;   // the count under the title, in the head (the full-screen check, option C)
  showModal(`<div class="sheet ck-sheet imp-sheet imp-review">${cv ? impHead(`Copy to ${hn}`, impOgBtn(), true, sayP) : impHead("Check the import", impOgBtn(), false, sayP)}
    <div class="ck-list">${fold}${grp}</div>
    <div class="modal-actions"><button class="btn" type="button" data-act="imp-back">Back</button><span class="grow"></span><button class="btn primary" type="button" data-act="imp-use" id="impUse">${esc(impUseText())}</button></div></div>`);
}
const impUseText = () => { const k = impLines(); return impState && impState.cv && impState.cv.make ? `Create with ${k} line${k === 1 ? "" : "s"}` : `${impState && impState.cv ? "Add" : "Use"} ${k} line${k === 1 ? "" : "s"}`; };
function impEdit(t) {   // a tick, a choice or a count changed in the review
  if (!impState) return false;
  const d = t.dataset, i = +(d.impOn ?? d.impPick ?? d.impQ ?? d.impNote ?? d.impNm), r = impState.rows[i];
  if (!r || (d.impOn === undefined && d.impPick === undefined && d.impQ === undefined && d.impNote === undefined && d.impNm === undefined)) return false;
  if (d.impNote !== undefined) { r.note = String(t.value || "").slice(0, 200); const b = document.querySelector && document.querySelector(`[data-act="imp-nb"][data-i="${i}"]`); if (b) b.setAttribute("aria-pressed", String(!!r.note.trim())); return true; }
  if (d.impNm !== undefined) { const v = String(t.value || "").replace(/\s+/g, " ").trim().slice(0, 160); r.nm = v && v !== impNmOf(r) ? v : ""; impFit(t); return true; }   // as typed; emptied, or as it was: the item's own name again
  if (d.impOn !== undefined) r.on = !!t.checked;
  if (d.impPick !== undefined) { const was = impTxOk(r); r.id = ITEM.has(t.value) && r.opts.includes(t.value) ? t.value : ""; r.nm = ""; if (was !== impTxOk(r)) { const el = t.closest(".imp-row"); if (el) setTimeout(() => { const x = document.querySelector(`[data-imp-on="${r.i}"]`)?.closest(".imp-row"); if (x) x.outerHTML = impRowHtml(r); }, 0); } }   // another item: its own name
  if (d.impQ !== undefined) { r.qty = Math.max(1, Math.min(999, parseInt(t.value, 10) || 1)); t.value = r.qty; }
  const u = document.getElementById("impUse"); if (u) u.textContent = impUseText();
  return true;
}
/* Split (Ofir 21.12): one more item from the same line, right under it, to set on its own (suggestions, search, or typed in); split again for
   another. Where the line names its parts ("Brick + Charger", "with", a comma), the new part is looked for in the catalog, with the first part as
   its context ("Charger for 24v Brick"); otherwise it starts empty, for the search */
const IMP_PARTS = /\s+(?:\+|&|and|with|w\/)\s+|\s*[,;+]\s*/i;
function impSplit(i, kid) {   // kid: a part that came with the item ("+ USB HUB"), made a line of its own
  const rows = impState && impState.rows, r = rows && rows[i]; if (!r) return null;
  if (r.grp == null) { r.grp = r.i; r.part = 0; r.whole = r.name; }
  const sib = rows.filter(x => x.grp === r.grp).sort((a, b) => a.part - b.part), first = sib[0], hid = impState.hid;
  const parts = impMatchName(first.whole).split(IMP_PARTS).map(s => s.trim()).filter(s => /[a-z0-9]/i.test(s));
  if (sib.length === 1 && parts.length > 1) {   // the first split: the line is now its first part, at its best guess
    if (!first.pn) { first.name = parts[0]; first.pn = true; }
    if (!first.id) { const m = impMatch(hid, parts[0]), id = (m.kind !== "none" && m.id) || (m.opts[0] || {}).id; if (id) { first.id = id; first.opts = [...new Set([...m.opts.map(o => o.id), ...first.opts])]; } }
  }
  const kids = first.kids || [], has = new Set(sib.map(x => impKey(x.name)));
  let text = kid != null && kids[kid] ? kids[kid].name : parts.length > 1 ? parts.slice(1).find(p => !has.has(impKey(p))) || "" : "";
  const k = text ? kids.findIndex(c => impKey(c.name) === impKey(text)) : -1; if (k >= 0) kids.splice(k, 1);   // a part that came with the item is now its own line
  const m = text ? impPartMatch(hid, text, first.name) : { kind: "none", opts: [] };
  const id = (m.kind !== "none" && m.id) || (m.opts[0] || {}).id || "";   // a part: its best guess, to check
  const n = { i: rows.length, raw: r.raw, name: text || first.whole, qty: 1, note: "", kind: r.kind, id, init: id, opts: id || m.opts.length ? m.opts.map(o => o.id) : [...first.opts], on: true, ndc: [], grp: r.grp, part: sib[sib.length - 1].part + 1, pn: !!text };
  rows.push(n);
  if (typeof document !== "undefined" && document.querySelector) {   // drawn in place: the lines above stay where they are
    const el = x => document.querySelector(`[data-imp-on="${x.i}"]`)?.closest(".imp-row");
    const last = el(sib[sib.length - 1]);
    if (last) {
      last.insertAdjacentHTML("afterend", impRowHtml(n));
      for (const x of sib) { const e = el(x); if (e) e.outerHTML = impRowHtml(x); }
      const say = document.getElementById("impSay"); if (say) say.textContent = impSay(rows);
      const u = document.getElementById("impUse"); if (u) u.textContent = impUseText();
      el(n)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }
  return n;
}
function impStep(b, by) {
  const r = impState && impState.rows[+b.dataset.i]; if (!r) return;
  r.qty = Math.max(1, Math.min(999, r.qty + by));
  const inp = b.parentElement && b.parentElement.querySelector("input"); if (inp) inp.value = r.qty;
  const sm = (r.set || r.scr) && b.closest(".imp-set") && [...b.closest(".imp-set").querySelectorAll(".imp-set-bar small")].pop(); if (sm) sm.textContent = sm.textContent.replace(/\d+$/, r.qty);   // "each a line of 2"
}
function impUse() {
  if (impState && impState.cv) { if (impState.cv.into) cvAddGo(); else cvMakeGo(); return; }   // Copy to: into one of your lists, or a new one, now
  if (impState && !impState.list && !impAllowed()) return;
  if (!impState || !impOnRows().length) { toast("Tick at least one line."); return; }
  impState.ready = true; closeModal(); impSync();
  toast(`${impLines()} lines go into the list when you tap Create production.`);
}
// the house changed on the form after the import was checked: it was matched to the other house's catalog
function impHouse(hid) {
  if (!impState) {   // the menu's other-house lists say which house they'll be checked against; one picked before the house changed is let go
    const sel = document.getElementById("f-startlist"), L = sel && savedLists().find(x => x.id === sel.value);
    if (L && L.houseId !== hid) { sel.value = ""; impPrev = ""; }
    impSync(); return;
  }
  if (impState.hid === hid) return;
  const was = impState.ready; impState.ready = false; impState.rows = []; impState.hid = hid; impSync();
  if (was) toast(`The import was matched to another house. ${impState.list ? "Pick the list again" : "Choose Import a list"} under Start from to check it against ${(houseById(hid) || {}).name || "this house"}'s catalog.`);
}
// Create production: the checked lines go in, as from a saved list
function impApply(p) {
  if (!impState || !impState.ready || impState.hid !== p.houseId || (!impState.list && !impAllowed())) { impState = null; return null; }
  impLearn(impState.rows, impState.hid);
  const items = impItems(impState.rows), typed = items.filter(x => !x.id).length;
  const r = applySavedList(p, { items }, 1, "add"); impState = null;
  for (const x of items) if (x.nd && p.items[x.id]) { const all = (ITEM.get(x.id)?.it.ndset || []).map(n => n.d); p.items[x.id].nd = all.filter(d => x.nd.includes(d)); touch(p); }   // the set's filters, in its own order
  return { n: r.n, typed };
}

/* ---- a list by voice (ACC Boss ruling 22.12, approved by Ofir) ----
   The mic in the Import sheet writes what you say into the paste box, live; you can edit it, then Read the list as always.
   Privacy: the audio goes to the browser's own speech recogniser (Google's, in Chrome), the same as keyboard dictation.
   The app stores and sends nothing of it: only the words the recogniser returns land in the box, as if typed. */
// the vocabulary is Learning Curve's (IMP_NUMW: number words, IMP_QTYW: a count only at an item's start, IMP_SAYNL: "next item")
const IMP_UNIT = /^(?:mm|מ"מ|מ״מ|מילימטר|millimet(?:er|re)s?|inch(?:es)?|אינץ['׳]?|"|%|kg|wh|w|ק"ג|ft|m|מטר|meters?|metres?)\b|^(?:mm|")/i;
const impSayNum = w => { const N = IMP_NUMW, k = String(w).toLowerCase();
  if (N[k] != null) return { v: N[k], vav: false };
  if (/^ו/.test(k) && N[k.slice(1)] != null) return { v: N[k.slice(1)], vav: true };
  return null; };
// number words to digits: "thirty five" 35, "עשרים וחמש" 25, "one hundred thirty five" 135, "שלוש מאות" 300, "fifteen hundred" 1500,
// "one thousand" 1000, "שתים עשרה" 12; "ושתי" keeps its ו (a new item may start there)
const IMP_MULT = /^(?:hundreds?|thousands?|מאות|אלפים)$/i;
const impP10 = n => { let p = 10; while (p <= n) p *= 10; return p; };
function impNumWords(line) {
  const t = line.replace(/\b([a-z]+)-([a-z]+)\b/gi, (m, a, b) => impSayNum(a) && impSayNum(b) ? a + " " + b : m).split(/\s+/).filter(Boolean), out = [];
  for (let i = 0; i < t.length; i++) {
    const p = t[i].match(/^(.*?)([,.;:!?]*)$/), a = impSayNum(p[1]);
    if (!a) { out.push(t[i]); continue; }
    let big = 0, cur = 0, tail = "", j = i;
    for (; j < t.length; j++) {
      let q = t[j].match(/^(.*?)([,.;:!?]*)$/), w = q[1];
      if (j > i && /^and$/i.test(w) && cur >= 100 && j + 1 < t.length && impSayNum(t[j + 1].replace(/[,.;:!?]+$/, ""))) { j++; q = t[j].match(/^(.*?)([,.;:!?]*)$/); w = q[1]; }
      const n = impSayNum(w); if (!n || (j > i && n.vav && n.v >= 100)) break;
      const k = w.replace(/^ו/, "");
      if (IMP_MULT.test(k)) { if (/^(?:thousands?|אלפים)$/i.test(k)) { big += (cur || 1) * 1000; cur = 0; } else if (cur < 100) cur = (cur || 1) * 100; else break; }
      else if (n.v >= 1000) { if (big || cur) break; big = n.v; }
      else if (j === i || (!cur && big)) cur = n.v;
      else if (cur && cur % impP10(n.v) === 0) cur += n.v;
      else if (cur < 10 && n.v === 10 && !n.vav) cur += 10;
      else if (cur < 10 && !big && out.length && /^[a-z]+$/i.test(p[1] + w) && n.v >= 20 && n.v < 100 && n.v % 10 === 0) cur = cur * 100 + n.v;   // "Bolt seven fifty" 750, "V-Lock one fifty" 150; never as a count ("two fifty mm lenses")
      else break;
      tail = q[2]; if (tail) { j++; break; }
    }
    out.push((a.vav ? "ו" : "") + (big + cur) + tail); i = j - 1;
  }
  return out.join(" ").replace(/(\d) \u2024 (\d)/g, "$1.$2").replace(/ ?\u2024 ?/g, " ");
}
/* a run said without a pause or a word between items ("שתי אלקסה מיני סט עדשות קוק מוניטור סמול"): cut by the house's catalog (ACC Boss 22.12).
   A cut may come before a count (1-99), a count word, a maker the house has, or a Hebrew gear word its names use. Of the ways to cut, the one
   with the most items found for sure wins, then the one found best in all (each line less a little: a weak line on its own is worth less than
   none), then the fewest lines. "with"/"עם"/"for" never end an item; numbers in a row, a number and its unit, a set's receivers and
   transmitter stay together. An item is at most 10 words */
const IMP_SEG_GLUE = /^(?:with|w\/|for|of|and|plus|incl\.?|including|\+|&|-|–|עם|של|ל|בשביל|כולל|ו|וגם|ועוד)$/i;
function impSegCut(w, i, ix) {
  const prev = w[i - 1], cur = w[i], next = w[i + 1] || "";
  if (IMP_SEG_GLUE.test(prev) || /,$/.test(prev) || IMP_UNIT.test(cur) || /^[,(]/.test(cur)) return false;
  if (IMP_QTYW[prev.toLowerCase()] != null || (/^\d{1,2}$/.test(prev) && !/^\d/.test(cur))) return false;   // "a pair", "2 Alexa": the cut comes before the count
  if (/^\d/.test(cur)) return /^\d{1,2}$/.test(cur) && +cur > 0 && !/^\d/.test(next) && !/^(?:and|ו|-|–|to)$/i.test(next) && !IMP_UNIT.test(next) && !/^(?:transmitters?|receivers?|tx|rx|משדרים|משדר|מקלטים|מקלט)$/i.test(next) && /\D/.test(next);
  if (IMP_QTYW[cur.toLowerCase()] != null) return !/^an?$/i.test(cur) || !/^(?:cam|camera|unit)$/i.test(next);
  // the words from here, Hebrew read as the import reads it: do they start with this word, and is it a maker or a Hebrew gear word the house's names use?
  const t = impToks(impHeb(w.slice(i, i + 3).join(" ")));
  if (!t.length || t.length <= impToks(impHeb(w.slice(i + 1, i + 3).join(" "))).length) return false;
  return (ix.brands.has(t[0]) ||(/[\u0590-\u05ff]/.test(cur) && ix.df.has(t[0])));   // a maker, or a Hebrew gear word the house's names use
}
function impSeg(line, hid) {
  const w = line.split(/\s+/).filter(Boolean); if (w.length < 3 || !hid) return [line];
  const ix = impIndex(hid), P = [0];
  for (let i = 1; i < w.length; i++) if (impSegCut(w, i, ix)) P.push(i);
  P.push(w.length); if (P.length < 3) return [line];
  const byId = new Map(ix.items.map(x => [x.id, x])), memo = new Map(), sc = (a, b) => {
    const k = a + ":" + b; if (memo.has(k)) return memo.get(k);
    const ws = w.slice(a, b).join(" ").replace(/^\d+x?\s+/i, "").split(" ");
    while (ws.length > 1 && (IMP_QTYW[ws[0].toLowerCase()] != null || /^(?:of|של)$/i.test(ws[0]))) ws.shift();
    const nm = ws.join(" "), m = /[a-z\u0590-\u05ff]/i.test(nm) ? impMatch(hid, nm) : { kind: "none" };
    const it = m.id && byId.get(m.id), cov = it ? impToks(impMatchName(nm)).filter(t => it.toks.has(t)).length : 0;   // the words of the line its item has
    const v = (m.kind === "sure" ? cov + 0.5 : m.kind === "maybe" ? 0.8 * Math.min(1, (m.opts && m.opts[0] && m.opts[0].sc) || 0) * cov : 0) - 0.3;   // by how well it was found; a little less for each line
    memo.set(k, v); return v; };
  const best = [{ v: 0, c: 0, from: -1 }];   // per cut: the best value up to it, its lines
  for (let k = 1; k < P.length; k++) {
    let b = null;
    for (let j = k - 1; j >= 0 && (j === k - 1 || P[k] - P[j] <= 10); j--) {
      const p = best[j], c = { v: Math.round((p.v + sc(P[j], P[k])) * 100) / 100, c: p.c + 1, from: j };
      if (!b || c.v > b.v || (c.v === b.v && c.c < b.c)) b = c; }
    best.push(b);
  }
  const out = []; for (let k = P.length - 1; k > 0; k = best[k].from) out.unshift(w.slice(P[best[k].from], P[k]).join(" "));
  return out;
}
// a dictated run (no line breaks, numbers as words) to one item a line, each with its count first: "2x Alexa Mini"; with the house, cut by its catalog
function impSpoken(raw, hid) {
  let s = " " + String(raw || "").replace(/\s+/g, " ") + " ";
  const isN = w => /^\d+$/.test(w) || !!impSayNum(w);   // "אפס נקודה שש" 0.6, "two point eight" 2.8: a decimal point, not the end of an item
  s = s.replace(/(\S+) (?:נקודה|point|dot) (?=(\S+))/gi, (m, a, b) => isN(a) && isN(b.replace(/[,.;:!?]+$/, "")) ? a + " ․ " : m);
  for (const w of IMP_SAYNL) s = s.replace(new RegExp(`(^|\\s)${String(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[\\s,.]|$)`, "gi"), "$1\n");
  const lines = [];
  for (let l of s.replace(/[.!?;]+(?=\s|$)/g, "\n").split("\n")) {
    l = impNumWords(l);
    // a comma ends an item unless a list of numbers goes on ("Cooke S4 18, 25, 32 and 50 mm")
    l = l.replace(/\s*,\s*/g, (m, off, str) => /^\d+(?:\.\d+)?(?:\s*(?:,|$)|\s+(?:and\b|ו)|\s*(?:mm|מ"מ|מ״מ|מילימטר|millimet))/i.test(str.slice(off + m.length)) ? ", " : "\n");
    // "and" / "ו" / "plus" with a count after it starts the next item ("Alexa Mini ושלוש עדשות קוק"); "18 and 25 mm" stays
    // ("3 receivers and 1 transmitter" stays one line: the set's TX and RX)
    l = l.replace(/(?:\s+(?:and|plus|וגם|ועוד)\s+|\s+ו-?)(?=(\d+)\s+(\S+))/gi, (m, d, w) => IMP_UNIT.test(w) || /^\d/.test(w) || /^(?:transmitters?|receivers?|tx|rx|משדרים|משדר|מקלטים|מקלט)$/i.test(w) ? m : "\n");
    // "חצובה סאכלטר וראש אוקונור": a ו on a gear word the import knows starts the next item (not "וי לוק", "וידאו")
    l = l.replace(/\s+ו-?([֐-׿]{2,}["'׳״]?)(?=\s|$)/g, (m, w) => IMP_HEB[w] && !IMP_HEB["ו" + w] ? "\n" + w : m);
    lines.push(...l.split("\n"));
  }
  const Q = IMP_QTYW;
  return lines.flatMap(l => hid ? impSeg(l.trim(), hid) : [l]).map(l => {
    l = l.trim().replace(/^[,\s]+|[,\s]+$/g, "").replace(/^(?:and|plus|וגם|ועוד)\s+/i, "").replace(/^ו-?(?=\d)/, ""); if (!l) return "";   // a phrase that began "ושלוש …"
    let q = 0, m;
    while ((m = l.match(/^(\S+)\s+(.*)$/)) && Q[m[1].toLowerCase()] != null && !(/^an?$/i.test(m[1]) && /^(?:cam|camera|unit)\b/i.test(m[2]))) { q = Q[m[1].toLowerCase()]; l = m[2]; }   // "a pair of": the last word's count; "A cam" is the camera's letter
    if (q) { l = l.replace(/^(?:of|של)\s+/i, ""); return `${q}x ${l}`; }
    if ((m = l.match(/^(\d{1,2})\s+(\S.*)$/)) && +m[1] > 0 && !IMP_UNIT.test(m[2])) return `${m[1]}x ${m[2]}`;
    return l;
  }).filter(Boolean).join("\n");
}
// where it works: Chrome (also the Android app, a Trusted Web Activity) and Safari; not Firefox, not a plain Android WebView
let impSrDead = false, impMicSt = null;
var impMicOn = true;    // the mic is on: Ofir picked its look and place (option A, 22.12)
const impSr = () => !impSrDead && typeof window !== "undefined" && !/; wv\)/.test((typeof navigator !== "undefined" && navigator.userAgent) || "")
  && (window.SpeechRecognition || window.webkitSpeechRecognition) || null;
const impSayLang = () => app.settings.impSay || (/^(he|iw)\b/i.test((typeof navigator !== "undefined" && navigator.language) || "") ? "he-IL" : "en-US");
const IMP_MIC = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`;
const impLangLabel = () => impSayLang() === "he-IL" ? "Dictation language: Hebrew. Tap for English" : "Dictation language: English. Tap for Hebrew";
const impMicHtml = () => !impMicOn || !impSr() ? "" : `<span class="imp-voice"><button class="btn icon-btn imp-mic" type="button" data-act="imp-mic" aria-pressed="false" aria-label="Dictate the list" title="Dictate the list">${IMP_MIC}</button>`
  + `<span class="seg sm imp-lang" role="group" aria-label="Dictation language">${[["he-IL", "עב", "Hebrew"], ["en-US", "EN", "English"]].map(([l, t, n]) => `<button type="button" data-act="imp-lang" data-lang="${l}" aria-pressed="${(impSayLang() === "he-IL") === (l === "he-IL")}" aria-label="Dictation language: ${n}">${t}</button>`).join("")}</span></span>`;   // the look and place: Design, option A (Ofir 22.12)
const impMicBtn = () => document.querySelector && document.querySelector('[data-act="imp-mic"]');
function impMicShow(on) { const b = impMicBtn(); if (!b) return; b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Stop dictating" : "Dictate the list"); b.title = on ? "Stop dictating" : "Dictate the list"; }
function impMicGone(msg) {   // the recogniser refused here: no dead button
  impSrDead = true; impMicStop();
  const all = document.querySelectorAll ? [...document.querySelectorAll('.imp-voice, [data-act="imp-mic"], [data-act="imp-lang"]')] : [];   // the mic and its language, whole
  for (const b of all) if (b.isConnected !== false) b.remove();
  toast(msg);
}
// what was said lands at the end of the box: each finished phrase its own lines, the words still being heard after them
function impMicWrite(ta, finals, interim) {
  const st = impMicSt; let v = ta.value;
  if (st.tail && v.endsWith(st.tail)) v = v.slice(0, v.length - st.tail.length);
  for (const f of finals) {
    // Chrome on Android may send a phrase again, grown: the longer one replaces it
    if (st.lastRaw && st.lastOut && f.startsWith(st.lastRaw) && v.endsWith(st.lastOut)) v = v.slice(0, v.length - st.lastOut.length).replace(/\n$/, "");
    const out = impSpoken(f, impHid()); if (!out) continue;
    const sep = v && !/\n$/.test(v) ? "\n" : "";
    v += sep + out; st.lastRaw = f; st.lastOut = sep + out;
  }
  st.tail = interim.trim() ? (v && !/\n$/.test(v) ? "\n" : "") + interim.trim() : "";
  ta.value = (v + st.tail).slice(0, 60000);
  ta.scrollTop = ta.scrollHeight;
}
function impMicStart() {
  const SR = impSr(); if (!SR) return;
  const rec = new SR(), st = impMicSt = { rec, on: true, tail: "", lastRaw: "", lastOut: "", at: Date.now() };
  rec.lang = impSayLang(); rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
  rec.onresult = e => {
    const ta = document.getElementById("imp-text"); if (!ta || impMicSt !== st) { impMicStop(); return; }
    const fin = []; let mid = "";
    for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i], t = r[0] && r[0].transcript || ""; if (r.isFinal) fin.push(t.trim()); else mid += t; }
    impMicWrite(ta, fin, mid);
  };
  rec.onerror = e => {
    const c = e && e.error;
    if (c === "service-not-allowed" || c === "language-not-supported") impMicGone("Dictation isn't available here. Paste or type the list.");
    else if (c === "not-allowed") { impMicStop(); toast("The microphone is blocked. Allow it in the browser's site settings, then tap the mic again."); }
    else if (c === "network") { impMicStop(); toast("Dictation needs the internet. Paste or type the list."); }
    else if (c === "audio-capture") { impMicStop(); toast("No microphone found."); }
  };
  // Chrome ends a recognition by itself after a silence or about a minute: it starts again, the text kept, until you tap stop (Ofir's test, 22.12)
  rec.onend = () => {
    if (impMicSt !== st || !st.on) return;
    const ta = document.getElementById("imp-text"); if (!ta) { impMicStop(); return; }
    if (st.tail) { const v = ta.value; if (v.endsWith(st.tail)) { ta.value = v.slice(0, v.length - st.tail.length); impMicWrite(ta, [st.tail.trim()], ""); } st.tail = ""; }
    st.lastRaw = ""; st.lastOut = "";   // a new recognition: its phrases are new
    const go = () => { if (impMicSt !== st || !st.on) return; try { st.at = Date.now(); rec.start(); } catch (err) { impMicStop(); } };
    if (Date.now() - st.at < 1000) setTimeout(go, 400); else go();   // one that ends at once (no speech) waits a moment
  };
  try { rec.start(); impMicShow(true); impWakeOn(); } catch (err) { impMicStop(); }
}
// the screen stays on while you dictate (its turning off cut the recording, Ofir 22.12); a page sent to the back stops cleanly, what was said kept
let impWake = null, impWakeSet = false;
function impMicVis() { if (!impMicSt) return; if (document.visibilityState === "hidden") impMicStop(); else impWakeOn(); }
async function impWakeOn() {
  if (!impWakeSet && typeof document !== "undefined" && document.addEventListener) { impWakeSet = true;
    document.addEventListener("visibilitychange", impMicVis); }
  try { if (impWake || typeof navigator === "undefined" || !navigator.wakeLock || document.visibilityState === "hidden") return;
    const w = await navigator.wakeLock.request("screen");
    if (!impMicSt) { w.release(); return; }
    impWake = w; if (w.addEventListener) w.addEventListener("release", () => { if (impWake === w) impWake = null; }); } catch (e) {}   // no wake lock (an old browser, battery saver): it records as before
}
function impWakeOff() { const w = impWake; impWake = null; if (w) try { w.release(); } catch (e) {} }
function impMicStop() {
  const st = impMicSt; impMicSt = null; if (!st) return;
  st.on = false; try { st.rec.stop(); } catch (e) {}
  const ta = document.getElementById("imp-text");
  if (ta && st.tail && ta.value.endsWith(st.tail)) { ta.value = ta.value.slice(0, ta.value.length - st.tail.length); impMicSt = st; impMicWrite(ta, [st.tail.trim()], ""); impMicSt = null; }   // words still being heard stay, as said
  impMicShow(false); impWakeOff();
}
function impMic() { if (impMicSt) impMicStop(); else if (impAllowed()) impMicStart(); }
function impLang(b) {   // the language segment (עב | EN, Ofir 22.12): the tapped one is the language; an older single button toggles
  const was = impSayLang(), v = b && b.dataset && b.dataset.lang;
  app.settings.impSay = v === "he-IL" || v === "en-US" ? v : was === "he-IL" ? "en-US" : "he-IL";
  if (app.settings.impSay !== was) touchSettings();
  for (const x of (document.querySelectorAll ? document.querySelectorAll('[data-act="imp-lang"]') : [])) {
    if (x.dataset && x.dataset.lang) x.setAttribute("aria-pressed", String(x.dataset.lang === impSayLang()));
    else { x.textContent = impSayLang() === "he-IL" ? "עב" : "EN"; x.setAttribute("aria-label", impLangLabel()); x.title = impLangLabel(); }
  }
  if (impMicSt && impSayLang() !== was) { impMicStop(); impMicStart(); }   // recording: goes on in the new language
}

/* ---- Copy a list to another rental house (Ofir 23.12, ACC Boss's ruling) ----
   Duplicate › Copy to: a new list (the house can be changed) or one of your lists. At another house each line of the source is checked
   against that house's catalog first, in the import's review: Same (the same item there), Similar (to check, with the best candidates),
   Not in <house> (up to 3 of the same kind to pick from, or kept as a typed line under Other). Nothing is written until Create (or
   Add to list), and the source list is never touched. A pick you change or confirm is learned for that pair of houses, both ways */
var cvOn = true;   // the Copy to buttons: on, Design's look approved (option C, Ofir 23.12)
// what kind of thing an item is, across houses: its category ("Display", "Power"…), the same at every house
const cvCat = e => e && e.c ? (e.c.merged || STD_BY_NAME[String(e.c.name || "").trim().toLowerCase()] || String(e.c.name || "").trim().toLowerCase()) : "";
// "Generic" is no maker: never part of the name matched, never a maker two things share (a generic cart is no generic clamp; Ofir 23.12)
// so is a house's own name ("Utopia Magliner Cart" is a Magliner cart, at any house)
const CV_HOUSEW = /^(?:generic|utopia|fitussi|diff-?e-?rent|different|glikson|ag)$/i;
const cvBrand = e => CV_HOUSEW.test(String(e.it.brand || "").trim()) ? "" : String(e.it.brand || "");
const cvShow = e => { const b = String(e.it.brand || ""); return b && !/^generic$/i.test(b) && !e.it.name.toLowerCase().includes(b.toLowerCase()) ? `${b} ${e.it.name}` : e.it.name; };   // as the list shows it
const cvName = e => { const b = cvBrand(e), n = e.it.name.replace(/^(?:generic|utopia|fitussi|diff-?e-?rent|glikson)\s+/i, ""); return b && !n.toLowerCase().includes(b.toLowerCase()) ? `${b} ${n}` : n; };   // as it is matched
const cvToks = e => impToks(impMatchName(cvName(e)));
const cvPair = (a, b) => a + ">" + b;
const cvLearned = (a, b) => ((app.settings.cvLearn || {})[cvPair(a, b)]) || {};
// no kind swapped (a V-Mount battery is not a Gold Mount one, a CFast card no SD card) and no role lost or gained (a charger stays a charger)
function cvFamOk(A, B) {
  for (const g of IMP_KINDS) { const a = A.filter(t => g.has(t)), b = B.filter(t => g.has(t)); if (a.length && b.length && !a.some(t => b.includes(t))) return false; }
  return IMP_ROLE.every(w => A.includes(w) === B.includes(w));
}
// words that say nothing of which model a thing is ("Set", "Lens", "T2", "3G-SDI", the house's own name)
const CV_GEN = /^(?:sets?|kits?|lens|lenses|primes?|generic|cameras?|the|with|of|for|and|wireless|video|sdi|hdmi|\d+g|t\d+(?:\.\d+)?|f\d+(?:\.\d+)?|mount|monitors?|on|system|support|fluid|head|filters?|cards?|memory|utopia|fitussi|different|glikson|ag)$/;
const CV_VAR = new Set(["mini", "max", "plus", "pro", "lt", "xt", "ultra", "wide", "tele", "lf", "xtreme", "hd", "ii", "iii", "iv", "mkii", "mkiii", "evo", "classic", "lite", "light", "rs"]);
const CV_KINDW = /^(?:box|bag|arm|rig|cap|leg|top|pad|tie)$/;   // short words that name a kind of thing, not a model
const cvModel = t => !CV_GEN.test(t) && !CV_KINDW.test(t) && (/\d/.test(t) || t.length <= 3 || CV_VAR.has(t));
/* a thing filed under another category at the other house (Fitussi has no AKS: its carts are under Grip, Diff-e-rent's under AKS): the
   same kind still when they share a word of what it is ("cart", "magliner"), not only a maker's or a number */
const cvWords = e => { const br = new Set(cpfToks(cvBrand(e))); return cpfToks(cvName(e)).filter(t => t.length >= 4 && /^[a-z]+$/.test(t) && !CV_GEN.test(t) && !br.has(t)); };
const cvNear = (e, x) => cvCat(x) === cvCat(e) || cvWords(e).some(t => cvWords(x).includes(t));
// the same thing at the other house, not a near one: no word of its model ("LF", "35", "Xtreme", "IL") on one side only
function cvSame(e, x) { const A = cpfToks(cvName(e)), B = cpfToks(cvName(x)); return !A.some(t => cvModel(t) && !B.includes(t)) && !B.some(t => cvModel(t) && !A.includes(t)); }
// one kind of thing: a lens is a lens (a set a set), a camera a camera, a wireless set a wireless set
// (a lens with no lens data yet, a set of Diff-e-rent's without its breakdown, is still a lens or a set by its name; a mount is no lens)
const cvIsLens = x => !!x.it.lens || (cvCat(x) === "lenses" && /\d\s*mm\b|\bsets? of\b|\blens(?:es)?\b/i.test(x.it.name) && !/\b(?:mount|adapter|extender|converter)\b/i.test(x.it.name));
const cvIsSet = x => x.it.lens ? !!x.it.lens.set : /\b(?:sets?|kit)\b/i.test(x.it.name);
const cvRx = x => { const t = String(x.it.name).toLowerCase(), r = /\breceivers?\b|\brx\b/.test(t), s = /\btransmitters?\b|\btx\b/.test(t); return r && !s ? "rx" : s && !r ? "tx" : ""; };   // a receiver alone is not the set
const cvKind = (e, x) => cvIsLens(e) === cvIsLens(x) && (!cvIsLens(e) || cvIsSet(e) === cvIsSet(x)) && !!e.it.camera === !!x.it.camera && !!e.it.txrx === !!x.it.txrx && cvRx(e) === cvRx(x);
// a lens near another: a prime of the same focal length, a zoom whose range is mostly the same ("24–290" is no "17–80"); sets go by their name
const cvFoc = L => { const m = String((L && L.focals) || "").match(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/) || String((L && L.focals) || "").match(/^(\d+(?:\.\d+)?)\s*mm$/); return m ? [+m[1], +(m[2] || m[1])] : null; };
function cvLensNear(e, x) {
  const a = !e.it.lens || e.it.lens.set ? null : cvFoc(e.it.lens), b = a && cvFoc(x.it.lens); if (!a) return true; if (!b) return false;
  const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]);
  return a[0] === a[1] || b[0] === b[1] ? a[0] === b[0] && a[1] === b[1] : hi > lo && (hi - lo) / (Math.max(a[1], b[1]) - Math.min(a[0], b[0])) >= 0.5;
}
/* a filter set with its filters, at the other house: its set of that size (and kind: IRND is not ND) holding most of them; the filters
   that set has are chosen. None: the import's reading, a line for each filter, at a house that has them one by one */
function cvNdSet(hid, e, nd) {
  const size = impSize(e.it.name), want = nd.map(parseFloat), ir = t => /\bir\s*-?nd|\birnd|\bnd\s*ir\b/i.test(t), br = flat(e.it.brand || "");
  if (!size || !want.length) return null;
  let best = null, bc = 0, bb = 0;
  for (const x of ITEM.values()) {
    if (x.h.id !== hid || x.it.removed || !x.it.ndset || impSize(x.it.name) !== size || ir(x.it.name) !== ir(e.it.name) || /grad|ndg|edge/i.test(x.it.name)) continue;
    const c = want.filter(d => x.it.ndset.some(n => parseFloat(n.d) === d)).length, b = br && flat(x.it.brand || "") === br ? 1 : 0;
    if (c > bc || (c === bc && c && b > bb)) { best = x; bc = c; bb = b; }
  }
  if (!best) return null;
  const ndc = best.it.ndset.map(n => n.d).filter(d => want.includes(parseFloat(d)));
  const nob = x => !x.it.brand || /^generic$/i.test(x.it.brand);   // a generic filter set is any maker's
  return { id: best.it.id, ndc, kind: bc === want.length && (bb || nob(best) || nob(e)) ? "sure" : "maybe" };
}
// the house's things of the same kind, nearest first: words in common (its maker's, a model number's start: "18" in "18P"), the same
// subcategory and maker counting more; w: how many of them are more than its maker or a bare number
function cvAlts(hid, e, n = 3) {
  const A = cpfToks(cvName(e)), AK = cvToks(e), BR = new Set(cpfToks(cvBrand(e))), cat = cvCat(e), sub = cpfToks((e.s && e.s.name) || "").filter(t => t.length > 3), out = [];
  for (const x of ITEM.values()) {
    if (x.h.id !== hid || x.it.removed || !cvNear(e, x) || !cvKind(e, x) || !cvFamOk(AK, cvToks(x))) continue;
    const near = cvLensNear(e, x);
    const B = cpfToks(cvName(x)), ext = (a, b) => /\d/.test(a) && b.length > a.length && b.length - a.length <= 2 && b.startsWith(a) && /^[a-z]+$/.test(b.slice(a.length)), pre = t => (/^\d{2,}$/.test(t) || /[a-z]/.test(t)) && B.some(b => ext(t, b) || ext(b, t));   // a model's version: "18" in "18P", "S4" in "S4i"
    const ov = A.filter(t => !CV_GEN.test(t) && (B.includes(t) || pre(t))); if (!ov.length) continue;   // "Generic", "Set", "Lens": no likeness
    const w = ov.filter(t => !BR.has(t) && !CV_GEN.test(t) && (!/^\d+(?:\.\d+)?$/.test(t) || pre(t) || t.includes("."))).length;   // (a bare number is a focal length, a count, a size: not the model)
    let s = ov.length / B.length * 0.5 + ov.length / A.length * 0.2;
    if (cvCat(x) === cat && sub.length && cpfToks((x.s && x.s.name) || "").some(t => sub.includes(t))) s += 0.3;
    else if (cvCat(x) !== cat && cvWords(e).some(t => cvWords(x).includes(t))) s += 0.3;   // filed elsewhere, but the same kind of thing by name
    if (BR.size && cpfToks(cvBrand(x) || B[0] || "").some(t => BR.has(t))) s += 0.15;
    out.push({ id: x.it.id, sc: s, w: near ? w : 0 });   // a lens of other focal lengths: offered, never Similar
  }
  return out.sort((a, b) => b.sc - a.sc || ITEM.get(a.id).ord - ITEM.get(b.id).ord).slice(0, n);
}
const CV_SIMILAR = 0.6;   // an alternative this near (same subcategory and maker, most words) is Similar, not Not in the house
/* one line of the source list, as rows of the review (an ND set with its filters may be a line for each, at a house of single NDs) */
function cvLine(sh, hid, it, l) {
  const kids = (it.kids || []).map(c => ({ name: String(c.name).slice(0, 120), qty: c.qty || 0 }));
  const base = { qty: Math.max(1, Math.min(999, it.qty || 1)), note: it.note || "", on: true, ndc: [], ...(kids.length ? { kids } : {}) };
  const e = it.id && ITEM.get(it.id);
  if (!e) { const nm = (l && l.name) || it.name || ""; return nm ? [{ ...base, raw: nm, name: nm, kind: "sure", id: "", init: "", opts: [], sec: it.section || (l && l.section) || CAT_OTHER, typed: true }] : []; }   // a typed line: as it is
  const nm = cvName(e), show = cvShow(e), one = (kind, id, opts, more) => [{ ...base, raw: show, name: nm, kind, id, init: id, opts: [...new Set([id, ...opts].filter(Boolean))], src: it.id, ...more }];
  if (l && l.tx !== undefined && !wlBal(l)) Object.assign(base, { tx: l.tx, rx: l.rx });   // a set with more receivers than transmitters
  const lr = cvLearned(sh, hid)[it.id];
  if (lr && ITEM.has(lr)) return one("sure", lr, [], { learned: true });
  if (e.it.ndset) {   // a filter set with its filters: that house's set of them, else read as the import reads "Tiffen ND 4x5.6 – 0.3, 0.6, 0.9"
    const nd = l && (l.nd || []).length ? l.nd : e.it.ndset.map(n => n.d), raw = ndLineName(e, nd) || show, ns = cvNdSet(hid, e, nd);
    if (ns) return [{ ...base, raw, name: raw, kind: ns.kind, id: ns.id, init: ns.id, opts: [ns.id], ndc: ns.ndc, src: it.id }];
    const rs = impParse(`1* ${raw}`, hid);
    if (rs.some(r => r.kind !== "none")) return rs.map(r => ({ ...r, ...base, ndc: r.ndc || [], qty: Math.min(999, (r.qty || 1) * base.qty), raw, src: it.id }));
  }
  const tw = twinIn(hid, it.id);
  if (tw) return one(cvSame(e, ITEM.get(tw)) ? "sure" : "maybe", tw, []);   // near, not the same ("Alexa Mini LF" → "Alexa Mini"): to check
  const A = cvToks(e), same = id => { const x = ITEM.get(id); return !!x && cvNear(e, x) && cvKind(e, x) && cvLensNear(e, x) && cvFamOk(A, cvToks(x)); };
  const m = impMatch(hid, nm, e.it.section), opts = m.opts.map(o => o.id).filter(same);
  if (m.kind !== "none" && m.id && same(m.id)) return one(m.kind === "sure" && cvSame(e, ITEM.get(m.id)) ? "sure" : "maybe", m.id, opts, m.nd && m.nd.length ? { ndc: m.nd } : {});
  const alts = cvAlts(hid, e), ids = [...new Set([...opts, ...alts.map(a => a.id)])].slice(0, 3);
  if (alts[0] && alts[0].sc >= CV_SIMILAR && alts[0].w) return one("maybe", alts[0].id, ids);
  return [{ ...base, raw: show, name: nm, kind: "none", id: "", init: "", opts: ids, src: it.id }];
}
/* the list a copy is made of: the Camera List it is sent from, each of its cameras (or a whole production: both units, for the tests and later) */
function cvRows(src, hid, whole = false) {
  const m = whole ? mainOf(src) : src, units = whole ? [m, unit2Of(m)].filter(Boolean) : [src], rows = [], many = units.length > 1 || units.some(multicam);
  units.forEach((u, ui) => {
    for (const k of multicam(u) ? camKeys(u) : [""]) {
      const v = k ? camView(u, k) : u;
      for (const it of listItemsOf(v)) {
        const l = v.items[it.id] || Object.values(v.items).find(x => x.custom && x.name === it.name && x.section === it.section);
        const base = rows.length;
        for (const r of cvLine(u.houseId, hid, it, l)) { if (r.grp != null) r.grp += base; r.at = { u: ui, k }; if (many) r.tag = [units.length > 1 ? (ui ? "2nd Unit" : "Main Unit") : "", k && multicam(u) ? "Cam " + k : ""].filter(Boolean).join(" · "); rows.push(r); }
      }
    }
  });
  rows.forEach((r, i) => { r.i = i; });
  return rows;
}
const cvText = rows => rows.map(r => `${r.qty} × ${r.raw}${r.tag ? ` (${r.tag})` : ""}`).join(String.fromCharCode(10));
// what was picked by hand, or confirmed, is found for sure next time, from either house to the other
function cvLearn(rows, sh, hid) {
  if (!sh || sh === hid) return 0;
  const all = app.settings.cvLearn || (app.settings.cvLearn = {}), ab = all[cvPair(sh, hid)] || (all[cvPair(sh, hid)] = {}), ba = all[cvPair(hid, sh)] || (all[cvPair(hid, sh)] = {});
  let n = 0;
  for (const r of rows) {
    if (!r.on || !r.src || r.set || r.scr || !r.id || !ITEM.has(r.id)) continue;
    if (r.kind === "sure" && r.id === r.init) continue;   // the same item, found by itself: nothing to learn
    if (ab[r.src] !== r.id) { delete ab[r.src]; ab[r.src] = r.id; n++; }
    if (ba[r.id] !== r.src) { delete ba[r.id]; ba[r.id] = r.src; }
  }
  impCap(ab); impCap(ba);
  if (n) touchSettings();
  return n;
}
// rows of one list into a list: its active camera's lines, or another camera's
function cvInto(p, k, rows) {
  const put = () => { const items = impItems(rows), r = applySavedList(p, { items }, 1, "add");
    for (const x of items) if (x.nd && p.items[x.id]) { const all = (ITEM.get(x.id)?.it.ndset || []).map(n => n.d); p.items[x.id].nd = all.filter(d => x.nd.includes(d)); }
    return r.n; };
  if (!k || k === camActive(p) || !(p.cams || {})[k]) return put();
  const keep = p.items; p.items = p.cams[k].items || {};
  try { return put(); } finally { p.cams[k].items = p.items; p.items = keep; }
}
const cvAt = (rows, u, k) => rows.filter(r => r.at && r.at.u === u && r.at.k === k);
/* Copy to (Ofir 23.12): the Camera List's copy sheet, Copy from | Copy to. Copy to sends this list's lines out: into one of your lists, or a new
   list at a house you pick. The same house: in at once (a line already there gets the count added). Another house: checked first, then Add
   to list / Create list. The list's own house is the one it's checked against (ACC Boss 23.12); its cameras go into a list's main one,
   asking nothing, each row of the check saying where it came from. The list sent from is never touched */
const cvSrc = () => app.cpf && findProd(app.cpf.to);
const cvDirHtml = dir => cvOn ? `<div class="seg sm cpf-dir" role="group" aria-label="Copy direction"><button type="button" data-act="cpf-dir" data-v="from" aria-pressed="${dir !== "to"}">Copy from</button><button type="button" data-act="cpf-dir" data-v="to" aria-pressed="${dir === "to"}">Copy to</button></div>` : "";
const cvNewName = (src, hid) => `${cpfName(src)} – ${((houseById(hid) || {}).name || "").split(" ")[0]}`.slice(0, 80);
function cvToHtml(src) {
  const at = x => x.updatedAt || x.createdAt || 0, hid = (app.cpf && app.cpf.house) || src.houseId;
  const lists = app.productions.filter(x => !x.browse && x !== src).sort((a, z) => at(mainOf(z)) - at(mainOf(a)) || (a.mainOf ? 1 : 0) - (z.mainOf ? 1 : 0));
  const t = (app.cpf && app.cpf.tgt) || (lists.length ? "old" : "new");   // into one of your lists, or a new one (option C, Ofir 23.12): only the one picked is shown
  const hc = id => `--hc:var(--house-${esc(id)}, var(--accent))`, nw = id => `<span class="nw">${esc((houseById(id) || {}).name || "")}</span>`;
  const tag = x => x.houseId !== src.houseId && houseById(x.houseId) ? `<span class="cpf-h" style="${hc(x.houseId)}">${esc(houseById(x.houseId).name)}</span>` : "";
  const its = x => { const n = totals(x).lines; return `${n} item${n === 1 ? "" : "s"}`; };
  const n = totals(src).lines;
  const tgl = `<div class="seg sm cv-tgt" role="group" aria-label="Copy to"><button type="button" data-act="cv-tgt" data-v="old" aria-pressed="${t === "old"}" aria-label="One of my lists">My lists</button><button type="button" data-act="cv-tgt" data-v="new" aria-pressed="${t === "new"}" aria-label="A new list">New list</button></div>`;
  const body = t === "old"
    ? (lists.length ? `<div class="cpf-list">${lists.map(x => `<button type="button" class="cpf-src" data-act="cv-pick" data-id="${esc(x.id)}" style="${hc(x.houseId)}"><b dir="auto">${esc(cpfName(x))}</b><span class="hint">${[cpfUnit(x), tag(x), its(x)].filter(Boolean).join(" · ")}</span></button>`).join("")}</div>` : `<p class="hint">There's no other list yet.</p>`)
      + `<div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button></div>`
    : `<div class="cv-new" id="cvNew" style="${hc(hid)}">
        <div class="field"><label for="cv-name">Name</label><input id="cv-name" maxlength="80" dir="auto" autocomplete="off" value="${esc((app.cpf && app.cpf.name) || cvNewName(src, hid))}"></div>
        <div class="field"><span class="lbl" id="cv-house-lbl">Rental house</span><div class="house-pick" id="cvHouse" role="group" aria-labelledby="cv-house-lbl" data-value="${esc(hid)}">${HOUSES.map(h => `<button class="house-opt" type="button" data-act="cv-house" data-house="${h.id}" aria-pressed="${h.id === hid}" style="${hc(h.id)}"><b>${esc(h.name.split(" ")[0])}</b></button>`).join("")}</div></div>
        <p class="hint cv-hint"${hid === src.houseId ? " hidden" : ""}>Another house: each line is checked against its catalog first.</p></div>
      <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="cv-new" id="cvNewGo">${hid === src.houseId ? "Create list" : "Check and create"}</button></div>`;
  return `<div class="sheet cpf-sheet"><div class="cs-head"><h3 class="plain">Copy to another list</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    ${cvDirHtml("to")}
    <p class="hint cpf-to">From <b dir="ltr"><bdi>${esc(cpfName(src))}</bdi>${cpfUnit(src) ? " · " + cpfUnit(src) : ""}</b> at ${nw(src.houseId)} · ${n} item${n === 1 ? "" : "s"}.</p>
    ${tgl}${body}</div>`;
}
// One of my lists | A new list: the sheet again, showing the one picked (a name typed for the new list is kept)
function cvTgt(v) {
  if (!app.cpf) return; const inp = document.getElementById("cv-name"); if (inp) app.cpf.name = inp.value;
  app.cpf.tgt = v === "new" ? "new" : "old"; cpfRender();
}
// a house picked for the new list: its name follows it, unless you typed one
function cvHouseTap(b) {
  const src = cvSrc(); if (!src || !app.cpf) return;
  const inp = document.getElementById("cv-name"), was = cvNewName(src, app.cpf.house || src.houseId);
  app.cpf.house = b.dataset.house;
  if (inp && inp.value.trim() === was) inp.value = cvNewName(src, app.cpf.house);
  const w = document.getElementById("cvHouse"); if (w) { w.dataset.value = app.cpf.house; w.querySelectorAll(".house-opt").forEach(o => o.setAttribute("aria-pressed", String(o === b))); }
  const go = document.getElementById("cvNewGo"); if (go) go.textContent = app.cpf.house === src.houseId ? "Create list" : "Check and create";
  const box = document.getElementById("cvNew"); if (box) box.style.setProperty("--hc", `var(--house-${app.cpf.house}, var(--accent))`);
  const hint = box && box.querySelector(".cv-hint"); if (hint) hint.hidden = app.cpf.house === src.houseId;
}
// this list's lines, every camera's, as one list: the same item once, its counts added (as applySavedList wants it)
function cvAllItems(src) {
  const by = new Map();
  for (const it of listItemsOf(multicam(src) ? camMerged(src) : src)) {
    const k = it.id || "c:" + flat(it.name) + "|" + it.section;
    if (!by.has(k)) by.set(k, { ...it, ...(it.kids ? { kids: it.kids.map(c => ({ ...c })) } : {}) });
  }
  return [...by.values()];
}
function cvPick(id) {
  const src = cvSrc(), t = findProd(id); if (!src || !t) return;
  if (t.houseId === src.houseId) {   // the same house: in at once, Undo takes it out
    const r = applySavedList(t, { items: cvAllItems(src) }, 1, "add");
    app.cpf = null; closeModal(); cvGoTo(t, r.n, 0, r.und, "Added"); return;
  }
  const rows = cvRows(src, t.houseId);
  if (!rows.length) { toast("The list is empty."); return; }
  impState = { hid: t.houseId, text: cvText(rows), rows, ready: false, src: cpfName(src), file: null, cv: { from: src.id, into: t.id } };
  impReview();
}
// a new list: named, at the house picked; at another house the lines are checked first
function cvNew() {
  const src = cvSrc(); if (!src || !app.cpf) return;
  const inp = document.getElementById("cv-name"), hid = app.cpf.house || src.houseId, name = String((inp && inp.value) || "").replace(/\s+/g, " ").trim().slice(0, 80) || cvNewName(src, hid);
  app.cpf.name = name;
  const rows = cvRows(src, hid);
  if (hid === src.houseId) { impState = null; cvCreate(src, { name, houseId: hid }, rows); return; }
  if (!rows.length) { cvCreate(src, { name, houseId: hid }, rows); return; }
  impState = { hid, text: cvText(rows), rows, ready: false, src: cpfName(src), file: null, cv: { from: src.id, make: { name, houseId: hid } } };
  impReview();
}
// the new list: this one's production details (its dates unless they have passed), each camera with its own lines
function cvMakeUnit(src, fields, rows) {
  const m = mainOf(src), stale = !!lastDayOf(src) && dayGap(lastDayOf(src), todayIso()) >= 1;
  const p = newProduction({ company: m.company || "", dp: src.dp || "", ac: src.ac || "", acPhone: src.acPhone || "", ...(stale ? {} : { prep: src.prep || "", shootStart: src.shootStart || "", shootEnd: src.shootEnd || "", days: clone(src.days || {}), shootDays: src.shootDays || "" }), byCat: true, ...fields });
  if (multicam(src)) { p.camKeys = [...camKeys(src)]; p.cam = camActive(src); p.cams = {}; for (const k of camKeys(src)) if (k !== p.cam) p.cams[k] = { items: {} }; }
  let n = 0;
  for (const k of multicam(src) ? camKeys(src) : [""]) n += cvInto(p, k, cvAt(rows, 0, k));
  return { p, n, typed: rows.filter(r => r.on && !r.id && !(r.set || r.scr)).length };
}
function cvCreate(src, fields, rows) {
  if (rows.length && !rows.some(r => r.on && r.qty > 0)) { toast("Tick at least one line."); return; }
  cvLearn(rows, src.houseId, fields.houseId);
  const r = cvMakeUnit(src, fields, rows); app.productions.push(r.p); touch(r.p);
  impState = null; app.cpf = null; closeModal();
  cvGoTo(r.p, r.n, r.typed, () => { deleteProductions([r.p.id]); }, "Made");
}
// Add to list: the checked lines into the list picked (every camera's into its main one), learned, and that list opened
function cvAddGo() {
  const c = impState && impState.cv, t = c && findProd(c.into), src = c && findProd(c.from); if (!t || !src) { impState = null; closeModal(); return; }
  if (!impOnRows().length) { toast("Tick at least one line."); return; }
  const und = snapItems(t), rows = impState.rows;
  cvLearn(rows, src.houseId, t.houseId);
  const n = cvInto(t, "", rows), typed = rows.filter(r => r.on && !r.id && !(r.set || r.scr)).length;
  touch(t); impState = null; app.cpf = null; closeModal(); cvGoTo(t, n, typed, und, "Added");
}
// Create list, from the check
function cvMakeGo() {
  const c = impState && impState.cv, src = c && findProd(c.from); if (!src || !c.make) { impState = null; closeModal(); return; }
  if (!impOnRows().length) { toast("Tick at least one line."); return; }
  cvCreate(src, c.make, impState.rows);
}
function cvGoTo(t, n, typed, und, verb) {
  app.pid = t.id; app.view = "production"; app.tab = "list"; app.editing = null; render(); window.scrollTo(0, 0);
  undoable(verb, `${n} line${n === 1 ? "" : "s"}${verb === "Made" ? ` in ${cpfName(t)}` : ` to ${cpfName(t)}`}${typed ? ` · ${typed} typed in, under Other` : ""}`, () => { und(); if (verb === "Made") { app.view = "home"; app.pid = null; render(); } else rerenderKeepScroll(); });
}
