/* ---------- production notes, formatted like in a word processor: bold, italic, underline, three sizes, a font, text color, a
   highlighter marker and bullets. Kept as paragraphs of runs (p.notesRich) beside the plain text (p.notes) that the text exports,
   the search and older versions use. Every export draws them the same way: the PDF as HTML, Word as its own runs. ---------- */
const NT_PX = { s: 10.5, m: 12, l: 14.5, xl: 18 };          // on the page (PDF); Word in half points
const NT_ED = { s: 13, m: 16, l: 20, xl: 24 };              // in the editor
const NT_FONTS = { sans: ["Sans", "Arial, Helvetica, sans-serif", "Arial"], serif: ["Serif", "Georgia, 'Times New Roman', serif", "Georgia"], mono: ["Mono", "'Courier New', Courier, monospace", "Courier New"] };
const NT_COLORS = [["#18171d", "Black"], ["#2f7593", "Blue"], ["#c0392b", "Red"], ["#d35400", "Orange"], ["#1e8449", "Green"], ["#7d3c98", "Purple"], ["#7f8c8d", "Grey"]];
const NT_AL = { l: "left", c: "center", r: "right" };
const NT_AL_ICON = { l: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', c: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', r: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>' };
const ntAlSvg = k => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${NT_AL_ICON[k]}</svg>`;
const NT_MARKS = [["#fff176", "Yellow"], ["#b9f6ca", "Green"], ["#ffcdd2", "Pink"], ["#bbdefb", "Blue"], ["#ffe0b2", "Orange"]];
/* the notes as paragraphs of runs: the formatted ones, or the plain text with the older whole-note size and bold */
function ntModel(p) {
  if (p && Array.isArray(p.notesRich) && p.notesRich.length) return p.notesRich;
  const t = String((p && p.notes) || ""); if (!t.trim()) return [];
  return t.split(/\n/).map(line => ({ runs: line ? [{ t: line, ...(p.notesBold ? { b: 1 } : {}), ...(p.notesSize && p.notesSize !== "m" ? { s: p.notesSize } : {}) }] : [] }));
}
const ntPlain = m => m.map(pg => (pg.li ? "• " : "") + pg.runs.map(r => r.t).join("")).join("\n").replace(/\s+$/, "");
const ntHex = v => { const m = String(v || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); if (m) return m[4] !== undefined && +m[4] === 0 ? "" : "#" + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, "0")).join(""); return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : /^#[0-9a-f]{3}$/i.test(v) ? "#" + v.slice(1).split("").map(c => c + c).join("").toLowerCase() : ""; };
const ntSizeOf = v => { v = String(v || "").trim(); const k = { "x-small": "s", small: "s", "xx-small": "s", medium: "m", large: "l", "x-large": "xl", "xx-large": "xl", "xxx-large": "xl" }[v]; if (k) return k; const px = parseFloat(v); if (!px) return ""; return px <= 14 ? "s" : px <= 17.5 ? "m" : px <= 21.5 ? "l" : "xl"; };
const ntFontOf = v => { v = String(v || "").toLowerCase(); return !v ? "" : /mono|courier|consol/.test(v) ? "mono" : /(^|[^-])serif|georgia|times/.test(v) ? "serif" : /sans|arial|helvetica|rubik|inter|system/.test(v) ? "sans" : ""; };
/* the editor's content as paragraphs of runs (the browser's own markup, cleaned: only what the toolbar makes is kept) */
function ntRead(root) {
  const paras = []; let cur = null;
  const open = (li, al) => { cur = { runs: [] }; if (li) cur.li = 1; if (al) cur.al = al; paras.push(cur); };
  const alOf = v => ({ left: "l", center: "c", right: "r" })[String(v || "").trim()] || "";
  const same = (a, b) => ["b", "i", "u", "c", "h", "s", "f"].every(k => (a[k] || "") === (b[k] || ""));
  const walk = (n, st, li, al) => {
    if (n.nodeType === 3) {
      const t = n.nodeValue.replace(/\u00a0/g, " ").replace(/[\r\n]+/g, " "); if (!t) return;
      if (!cur) open(li, al); const last = cur.runs[cur.runs.length - 1];
      if (last && same(last, st)) last.t += t; else cur.runs.push({ t, ...st });
      return;
    }
    if (n.nodeType !== 1) return;
    const tag = n.tagName, css = n.style || {}, s2 = { ...st };
    if (tag === "BR") { if (!cur) open(li, al); cur = null; return; }   // a line break ends the paragraph; one on its own is an empty line
    if (/^(B|STRONG)$/.test(tag) || css.fontWeight === "bold" || +css.fontWeight >= 600) s2.b = 1; else if (css.fontWeight === "normal" || (+css.fontWeight && +css.fontWeight < 600)) delete s2.b;
    if (/^(I|EM)$/.test(tag) || css.fontStyle === "italic") s2.i = 1; else if (css.fontStyle === "normal") delete s2.i;
    if (tag === "U" || /underline/.test(css.textDecoration || css.textDecorationLine || "")) s2.u = 1;
    const c = ntHex(css.color || (tag === "FONT" ? n.getAttribute("color") : "") || ""); if (c) { if (c === "#18171d" || c === "#000000") delete s2.c; else s2.c = c; }
    if (css.backgroundColor) { const h = ntHex(css.backgroundColor); if (h && h !== "#ffffff") s2.h = h; else delete s2.h; }
    const sz = ntSizeOf(css.fontSize) || (tag === "FONT" && n.getAttribute("size") ? ({ 1: "s", 2: "s", 3: "m", 4: "l", 5: "l", 6: "xl", 7: "xl" })[n.getAttribute("size")] : ""); if (sz) { if (sz === "m") delete s2.s; else s2.s = sz; }
    const fo = ntFontOf(css.fontFamily || (tag === "FONT" ? n.getAttribute("face") : "") || ""); if (fo) { if (fo === "sans") delete s2.f; else s2.f = fo; }
    const block = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|UL|OL)$/.test(tag), al2 = block ? alOf(css.textAlign || n.getAttribute("align")) || al : al;   // a block's alignment, else its parent's
    if (block) cur = null;
    if (tag === "LI") open(true, al2);
    for (const k of n.childNodes) walk(k, s2, tag === "LI" || li, al2);
    if (block) cur = null;
  };
  for (const k of root.childNodes) walk(k, {}, false, "");
  while (paras.length && !paras[0].runs.length) paras.shift(); while (paras.length && !paras[paras.length - 1].runs.length) paras.pop();
  return paras;
}
/* runs as HTML: in the editor (px for the screen) or on the page (the PDF's sizes) */
function ntRunHtml(r, page) {
  const st = []; if (r.c) st.push(`color:${r.c}`); if (r.h) st.push(`background-color:${r.h}`); if (r.s && r.s !== "m") st.push(`font-size:${(page ? NT_PX : NT_ED)[r.s]}px`); if (r.f && NT_FONTS[r.f]) st.push(`font-family:${NT_FONTS[r.f][1]}`);
  let h = esc(r.t); if (r.u) h = `<u>${h}</u>`; if (r.i) h = `<i>${h}</i>`; if (r.b) h = `<b>${h}</b>`;
  return st.length ? `<span style="${st.join(";")}">${h}</span>` : h;
}
function ntHtml(m, page, base) {
  let out = "", inList = false;
  for (const pg of m) {
    const body = pg.runs.map(r => ntRunHtml(r, page)).join("") || "<br>";
    if (pg.li && !inList) { out += `<ul${page ? ` style="margin:2px 0;padding:0 18px;text-align:start;display:inline-block"` : ""}>`; inList = true; }
    if (!pg.li && inList) { out += "</ul>"; inList = false; }
    const ta = pg.al && NT_AL[pg.al] ? `text-align:${NT_AL[pg.al]}` : "", st = [ta, page && base ? `font-size:${base}px` : ""].filter(Boolean).join(";");
    out += pg.li ? `<li dir="auto"${ta ? ` style="${ta}"` : ""}>${body}</li>` : `<div dir="auto"${st ? ` style="${st}"` : ""}>${body}</div>`;
  }
  return out + (inList ? "</ul>" : "");
}
/* Word: each paragraph its runs, each run its own format */
function ntDocx(m, o = {}) {
  return m.map(pg => {
    const txt = pg.runs.map(r => r.t).join(""), rtl = hasHebrew(txt);
    const runs = (pg.li ? [{ t: "• " }] : []).concat(pg.runs).map(r => `<w:r><w:rPr>${r.f && NT_FONTS[r.f] ? `<w:rFonts w:ascii="${NT_FONTS[r.f][2]}" w:hAnsi="${NT_FONTS[r.f][2]}" w:cs="${NT_FONTS[r.f][2]}"/>` : ""}${r.b ? "<w:b/><w:bCs/>" : ""}${r.i ? "<w:i/><w:iCs/>" : ""}${r.u ? '<w:u w:val="single"/>' : ""}${r.c ? `<w:color w:val="${r.c.slice(1).toUpperCase()}"/>` : ""}<w:sz w:val="${Math.round(NT_PX[r.s || "m"] * 1.5 * (o.scale || 1.22))}"/><w:szCs w:val="${Math.round(NT_PX[r.s || "m"] * 1.5 * (o.scale || 1.22))}"/>${r.h ? `<w:shd w:val="clear" w:color="auto" w:fill="${r.h.slice(1).toUpperCase()}"/>` : ""}${hasHebrew(r.t) ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${xmlEsc(r.t)}</w:t></w:r>`).join("");
    const jc = pg.al === "c" ? "center" : pg.al === "l" ? (rtl ? "right" : "left") : pg.al === "r" ? (rtl ? "left" : "right") : o.center ? "center" : "";
    return `<w:p><w:pPr>${rtl ? "<w:bidi/>" : ""}<w:spacing w:before="0" w:after="0"/>${jc ? `<w:jc w:val="${jc}"/>` : ""}</w:pPr>${runs}</w:p>`;
  }).join("");
}
/* the editor: its toolbar, and the box itself (a page: dark text on light, as it prints) */
const NT_ICONS = {
  b: `<b class="nt-gl">B</b>`, i: `<i class="nt-gl nt-it">I</i>`, u: `<u class="nt-gl">U</u>`,
  s: `<span class="nt-a nt-a1">A</span>`, m: `<span class="nt-a nt-a2">A</span>`, l: `<span class="nt-a nt-a3">A</span>`,
  font: `<span class="nt-gl nt-ff">Aa</span>`,
  color: `<span class="nt-gl nt-col">A<i class="nt-bar" style="background:var(--nt-c, #c0392b)"></i></span>`,
  mark: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4.5l5 5-8.5 8.5H6v-5z"/><path d="M12 7l5 5"/></svg><i class="nt-bar" style="background:var(--nt-h, #fff176)"></i>`,
  list: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor" stroke="none"/></svg>`,
  align: `<span class="nt-al">${ntAlSvg("r")}</span>`,
  clear: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 6h11M10.5 6l-3 12M15 14l5 5M20 14l-5 5"/></svg>` };
function ntBarHtml() {
  const b = (k, lab, more) => `<button type="button" class="nt-btn" data-nt="${k}" aria-label="${lab}" title="${lab}"${more || ""}>${NT_ICONS[k]}</button>`;
  return `<div class="nt-bar-row" role="toolbar" aria-label="Text format">
    <span class="nt-grp">${b("b", "Bold", ' aria-pressed="false"')}${b("i", "Italic", ' aria-pressed="false"')}${b("u", "Underline", ' aria-pressed="false"')}</span>
    <span class="nt-grp">${b("s", "Small text", ' aria-pressed="false"')}${b("m", "Normal text", ' aria-pressed="false"')}${b("l", "Large text", ' aria-pressed="false"')}</span>
    <span class="nt-grp">${b("font", "Font", ' aria-haspopup="true"')}${b("color", "Text color", ' aria-haspopup="true"')}${b("mark", "Highlighter", ' aria-haspopup="true"')}</span>
    <span class="nt-grp">${b("align", "Align", ' aria-haspopup="true"')}${b("list", "Bullets", ' aria-pressed="false"')}${b("clear", "Clear the format")}</span></div>`;
}
let ntPop = null;
function ntPopClose() { if (ntPop) { const el = ntPop; ntPop = null; el.classList.remove("open"); setTimeout(() => el.remove(), 260); } }
function ntPopOpen(btn, k) {
  if (ntPop && ntPop.dataset.k === k) { ntPopClose(); return; }
  ntPopClose();
  const el = document.createElement("div"); el.className = "nt-pop"; el.dataset.k = k; el.setAttribute("role", "menu");
  el.innerHTML = `<div class="nt-pop-in">${k === "align" ? [["l", "Align left"], ["c", "Center"], ["r", "Align right"]].map(([v, n]) => `<button type="button" class="nt-alb" data-ntv="align:${v}" aria-label="${n}" title="${n}">${ntAlSvg(v)}</button>`).join("")
    : k === "font" ? Object.entries(NT_FONTS).map(([v, f]) => `<button type="button" class="nt-fo" data-ntv="font:${v}" style="font-family:${f[1]}">${f[0]}</button>`).join("")
    : k === "color" ? NT_COLORS.map(([c, n]) => `<button type="button" class="nt-sw" data-ntv="color:${c}" style="--sw:${c}" aria-label="${n}" title="${n}"></button>`).join("")
    : NT_MARKS.map(([c, n]) => `<button type="button" class="nt-sw mk" data-ntv="mark:${c}" style="--sw:${c}" aria-label="${n} marker" title="${n}"></button>`).join("") + `<button type="button" class="nt-sw none" data-ntv="mark:none" aria-label="No marker" title="None">×</button>`}</div>`;
  pinHost(btn, true).appendChild(el); ntPop = el;   // pinned to its button (Design 28.12): it scrolls with the pad's bar
  const r = btn.getBoundingClientRect(), w = el.offsetWidth;
  pinAt(el, { left: Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)), top: r.bottom + 4 });
  void el.offsetWidth; el.classList.add("open");
}
const ntEd = () => document.getElementById("f-notes");
function ntSync() {   // the hidden fields the form sends, and the toolbar's pressed buttons
  const ed = ntEd(); if (!ed) return;
  ed.querySelectorAll("div, p, li").forEach(x => { if (!x.hasAttribute("dir")) x.setAttribute("dir", "auto"); });   // each line right to left when it's Hebrew (the bullet too)
  const m = ntRead(ed), f = ed.closest("form");
  if (f) { f.elements.notesRich.value = JSON.stringify(m); f.elements.notes.value = ntPlain(m); }
  ed.classList.toggle("empty", !m.length);
  ntState();
}
function ntState() {
  const ed = ntEd(), sel = document.getSelection(); if (!ed || !sel || !sel.anchorNode || !ed.contains(sel.anchorNode)) return;
  const q = c => { try { return document.queryCommandState(c); } catch (e) { return false; } };
  const at = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode, cs = at && getComputedStyle(at);
  const sz = cs ? ntSizeOf(cs.fontSize) || "m" : "m";
  const blk = at && at.closest && at.closest("div, p, li"), al = blk && blk !== ed ? getComputedStyle(blk).textAlign : "", rtl = blk && getComputedStyle(blk).direction === "rtl";
  const alK = al === "center" ? "c" : al === "left" ? "l" : al === "right" ? "r" : al === "end" ? (rtl ? "l" : "r") : rtl ? "r" : "l";
  const alb = document.querySelector('.nt-btn[data-nt="align"] .nt-al'); if (alb && alb.dataset.k !== alK) { alb.dataset.k = alK; alb.innerHTML = ntAlSvg(alK); }
  for (const [k, on] of [["b", q("bold")], ["i", q("italic")], ["u", q("underline")], ["list", q("insertUnorderedList")], ["s", sz === "s"], ["m", sz === "m"], ["l", sz === "l" || sz === "xl"]]) document.querySelector(`.nt-btn[data-nt="${k}"]`)?.setAttribute("aria-pressed", String(!!on));
}
/* where the caret is, as a count of characters from the start, and back (the markup changes under it) */
function ntCaret(ed) { const sl = getSelection(); if (!sl.rangeCount || !ed.contains(sl.anchorNode)) return null; const r = document.createRange(); r.selectNodeContents(ed); r.setEnd(sl.anchorNode, sl.anchorOffset); return r.toString().length; }
function ntCaretTo(ed, n) {
  const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let t, last = null;
  while ((t = w.nextNode())) { last = t; if (n <= t.nodeValue.length) break; n -= t.nodeValue.length; }
  const r = document.createRange(); if (t) r.setStart(t, n); else if (last) r.setStart(last, last.nodeValue.length); else r.setStart(ed, 0); r.collapse(true);
  const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r);
}
function ntDo(k, v) {
  const ed = ntEd(); if (!ed) return;
  if (document.activeElement !== ed) ed.focus();
  const ex = (c, a) => { try { document.execCommand(c, false, a); } catch (e) {} };
  ex("styleWithCSS", true);
  // nothing selected: the format is for the whole note, at once (bullets stay with the line the caret is on)
  const sl = getSelection(), none = !sl.rangeCount || sl.isCollapsed || !ed.contains(sl.anchorNode);
  let back = null;
  if (none && k !== "list" && ed.textContent.trim()) { back = ntCaret(ed); const r = document.createRange(); r.selectNodeContents(ed); sl.removeAllRanges(); sl.addRange(r); }
  if (k === "b") ex("bold"); else if (k === "i") ex("italic"); else if (k === "u") ex("underline");
  else if (k === "s" || k === "m" || k === "l") {   // the browser's biggest size marks the words, then each mark takes our own size
    ex("fontSize", "7");
    ed.querySelectorAll("font[size='7']").forEach(x => { const sp = document.createElement("span"); sp.style.fontSize = NT_ED[k] + "px"; while (x.firstChild) sp.appendChild(x.firstChild); x.replaceWith(sp); });
    ed.querySelectorAll("[style*='font-size']").forEach(x => { if (/xxx-large|-webkit-xxx-large/.test(x.style.fontSize)) x.style.fontSize = NT_ED[k] + "px"; });
  }
  else if (k === "list") ex("insertUnorderedList");
  else if (k === "clear") { ex("removeFormat"); ex("hiliteColor", "transparent"); }
  else if (k === "align" && NT_AL[v]) ex({ l: "justifyLeft", c: "justifyCenter", r: "justifyRight" }[v]);
  else if (k === "font") ex("fontName", NT_FONTS[v] ? NT_FONTS[v][1] : NT_FONTS.sans[1]);
  else if (k === "color") { ex("foreColor", v); document.querySelector(".nt-btn[data-nt=color]")?.style.setProperty("--nt-c", v); }
  else if (k === "mark") { ex("hiliteColor", v === "none" ? "transparent" : v); if (v !== "none") document.querySelector(".nt-btn[data-nt=mark]")?.style.setProperty("--nt-h", v); }
  if (back !== null) ntCaretTo(ed, back);   // the caret back where it was
  buzz("tap"); ntSync();
}
if (typeof document !== "undefined" && document.addEventListener) {
  // the toolbar keeps the editor's selection: its buttons act on pointerdown and never take the focus
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest && e.target.closest(".nt-btn, .nt-pop button"); if (!b) { if (ntPop && !(e.target.closest && e.target.closest(".nt-pop"))) ntPopClose(); return; }
    e.preventDefault();
    if (b.dataset.ntv) { const [k, v] = b.dataset.ntv.split(":"); ntPopClose(); ntDo(k, v); return; }
    const k = b.dataset.nt; if (k === "font" || k === "color" || k === "mark" || k === "align") { ntPopOpen(b, k); return; }
    ntDo(k);
  }, true);
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest(".nt-btn, .nt-pop")) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("input", e => { if (e.target && e.target.id === "f-notes") ntSync(); });
  document.addEventListener("selectionchange", () => { const ed = ntEd(); if (ed && document.activeElement === ed) ntState(); });
  // pasted text comes in plain (no foreign fonts or colors from another app)
  document.addEventListener("paste", e => { if (!(e.target && e.target.closest && e.target.closest("#f-notes"))) return; const t = (e.clipboardData || window.clipboardData)?.getData("text/plain"); if (t == null) return; e.preventDefault(); document.execCommand("insertText", false, t); });
}
/* ---------- a text line is confirmed with Enter (the keyboard's ✓) or with the small ✓ at the line's end: either one keeps what was
   typed and closes the keyboard (a field marked "next" goes on to the next one). A line with its own button (Add, Use) keeps it:
   Enter there still adds. In a form of several fields Enter never sends the whole form by surprise. ---------- */
const OK_TEXT = /^(text|tel|email|url|number)$/;
const OK_OWN = "#pc-add, #lc-add, #lc-addcf, .pc-addrow input, .lc-addrow input";
const okFields = f => [...f.querySelectorAll("input")].filter(x => OK_TEXT.test(x.type) || x.type === "search");
/* the form sends itself on Enter only when the line is its only field and it has a button for it (Add, Use) */
const okFormSends = el => !!(el.form && el.form.querySelector('button[type="submit"], button:not([type])') && okFields(el.form).length === 1);
function okLine(el) {   // does this field get the ✓?
  if (!el || el.tagName !== "INPUT" || !OK_TEXT.test(el.type) || el.readOnly || el.disabled) return false;
  if (el.closest(".stepper, .nsel, .tx-pop, .ln-grid, .ln-chips") || el.matches(OK_OWN) || okFormSends(el)) return false;
  // only a long line gets it: a short field (a serial number, a channel, a name in half a row) needs no ✓ (Enter still closes it)
  if (el.getBoundingClientRect().width < 200 || (el.maxLength > 0 && el.maxLength <= 12)) return false;
  return true;
}
function okNext(el) {   // the next line to type in, below this one (in the same form, dialog or page)
  const box = el.form || el.closest(".dialog, .modal-card, .sheet, section, #view") || document.body;
  const all = [...box.querySelectorAll("input, textarea")].filter(x => !x.disabled && !x.readOnly && x.offsetParent && (x.tagName === "TEXTAREA" || OK_TEXT.test(x.type)));
  return all[all.indexOf(el) + 1] || null;
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.isComposing || !(e.key === "Enter" || e.keyCode === 13)) return;
    const el = e.target; if (!el || el.tagName !== "INPUT" || !(OK_TEXT.test(el.type) || el.type === "search")) return;
    if (el.matches(OK_OWN) || okFormSends(el)) return;   // Add / Use: its own button's job
    e.preventDefault();
    if (el.getAttribute("enterkeyhint") === "next") { const nx = okNext(el); if (nx) { nx.focus(); return; } }
    el.blur();
  });
  // the small ✓: one button that sits at the end of the line being typed in, and goes when the line is left
  let okEl = null, okFor = null, okRaf = 0;
  const okPlace = () => {
    if (!okEl || !okFor) return;
    const r = okFor.getBoundingClientRect(), rtl = getComputedStyle(okFor).direction === "rtl" || (okFor.dir === "auto" && /[\u0590-\u05FF\u0600-\u06FF]/.test(okFor.value || okFor.placeholder || ""));
    if (!r.width) { okEl.hidden = true; return; }
    const sz = Math.min(20, Math.max(16, r.height - 16)); okEl.style.width = okEl.style.height = sz + "px"; okEl.hidden = false;
    pinAt(okEl, { left: rtl ? r.left + 6 : r.right - sz - 6, top: r.top + (r.height - sz) / 2 });   // pinned (Design 28.12): in its line's layer, it scrolls with it
    okFor.classList.toggle("ok-rtl", rtl);
  };
  const okFollow = () => { if (okRaf || !okFor) return; okRaf = requestAnimationFrame(() => { okRaf = 0; okPlace(); }); };
  // while a line is being typed in, the ✓ keeps to it when the line moves within its layer (a row above it grew, the line's own size changed);
  // scrolling, or the sheet sliding, carry both together, so they place nothing
  let okLoop = 0, okLast = "";
  const okWatch = () => { cancelAnimationFrame(okLoop); const step = () => { if (!okFor) return; const r = okFor.getBoundingClientRect(), o = okEl && okEl.offsetParent, q = o ? o.getBoundingClientRect() : { left: 0, top: 0 }, k = `${r.left - q.left},${r.top - q.top},${r.width},${r.height}`; if (k !== okLast) { okLast = k; okPlace(); } okLoop = requestAnimationFrame(step); }; okLoop = requestAnimationFrame(step); };
  document.addEventListener("focusin", e => {
    const el = e.target; if (!okLine(el)) return;
    if (!okEl) {
      okEl = document.createElement("button"); okEl.type = "button"; okEl.className = "ok-tick"; okEl.setAttribute("aria-label", "Done"); okEl.hidden = true;
      okEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
      // a tap: the ring fills for a moment, then the next line below takes the typing (or, the last one, the keyboard closes)
      okEl.addEventListener("pointerdown", ev => { ev.preventDefault(); const f = okFor; if (!f || okEl.classList.contains("on")) return; buzz("tap"); okEl.classList.add("on");
        setTimeout(() => { okEl.classList.remove("on"); if (okFor !== f) return; const nx = okNext(f); if (nx) nx.focus(); else f.blur(); }, 170); });
    }
    { const host = pinHost(el); if (okEl.parentNode !== host) host.appendChild(okEl); }   // in the layer that carries this line
    if (okFor && okFor !== el) okFor.classList.remove("ok-pad", "ok-rtl");
    okFor = el; if (getComputedStyle(el).boxSizing === "border-box") el.classList.add("ok-pad");
    okLast = ""; okPlace(); okWatch();
  });
  document.addEventListener("focusout", e => { if (e.target !== okFor) return; okFor.classList.remove("ok-pad", "ok-rtl"); okFor = null; cancelAnimationFrame(okLoop); if (okEl) okEl.hidden = true; });
  if (typeof window !== "undefined" && window.addEventListener) { window.addEventListener("resize", okFollow); if (window.visualViewport) window.visualViewport.addEventListener("resize", okFollow); }
  document.addEventListener("input", e => { if (e.target === okFor && e.target.dir === "auto") okFollow(); });
}
/* ---------- Rental forms, reading: a page's words (as the PDF reader gives them: text, where it sits, which way it reads, its font)
   become lines, the table's columns are found by its header row (כמות · דגם · תכולה פיסית · הערות · מספר אוטופי, right to left),
   and each row with a quantity starts an item. Utopia's forms (any of its kinds: issue, credit, gear with the client) share this table ---------- */
const RF_HEAD = { "כמות": "qty", "דגם": "model", "תכולה": "cont", "הערות": "note", "מספר": "nums" };
// a page's words in lines, top to bottom; each line's words right to left (the order a Hebrew line reads)
function rfLines(items) {
  const lines = [];
  for (const it of [...items].sort((a, b) => b.y - a.y)) {
    const L = lines.find(l => Math.abs(l.y - it.y) <= 2.2);
    if (L) L.items.push(it); else lines.push({ y: it.y, items: [it] });
  }
  for (const l of lines) l.items.sort((a, b) => (b.x + b.w) - (a.x + a.w));
  return lines.sort((a, b) => b.y - a.y);
}
// a line's words as text: Hebrew words in their right-to-left order, a run of Latin words and numbers read left to right
function rfText(items) {
  const out = []; let run = [];
  const flush = () => { if (run.length) { out.push(run.reverse().map(i => i.s.trim()).join(" ")); run = []; } };
  for (const it of items) { if (it.r) { flush(); out.push(it.s.trim()); } else run.push(it); }
  flush();
  return out.join(" ").replace(/\s+/g, " ").replace(/\s+([:;,.])/g, "$1").trim();
}
const rfNum = s => { const m = /^\s*(\d+(?:\.\d+)?)\s*$/.exec(s || ""); return m ? +m[1] : null; };
// dd/mm/yy (hh:mm) → yyyy-mm-dd
const rfIso = s => { const m = /(\d{2})\/(\d{2})\/(\d{2,4})/.exec(s || ""); return m ? `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2]}-${m[1]}` : ""; };
function rfParse(pages) {
  const f = { house: "", title: "", no: "", nos: [], project: "", client: "", out: "", outIso: "", rows: [], pages: pages.length };
  const all = pages.flat(), first = rfLines(pages[0] || []);
  if (all.some(i => /אוטופי/.test(i.s))) f.house = "utopia";
  // the head: the title on top; a label (word + ":") with its value to its left, on the right half of the page
  if (first.length) f.title = rfText(first[0].items.filter(i => i.x > 250));
  const valueOf = re => {
    for (const l of first) {
      // a label is a word with its colon right after it (to its left)
      const lab = l.items.find(i => i.r && re.test(i.s.trim()) && i.x > 300 && l.items.some(c => c.s.trim() === ":" && Math.abs(c.x + c.w - i.x) < 6)); if (!lab) continue;
      const v = rfText(l.items.filter(i => i.x + i.w < lab.x - 1 && i.x > 300 && i.s.trim() !== ":"));
      if (v) return v;
    }
    return "";
  };
  f.project = valueOf(/^פרויקט$/); f.client = valueOf(/^לקוח$/);
  for (const l of first) {   // the rental number(s): on the line of השכרה / השכרות
    if (!l.items.some(i => /^השכר(ה|ות)$/.test(i.s.trim()))) continue;
    for (const i of l.items) for (const m of i.s.matchAll(/\b\d{3}\/\d{5,7}\b/g)) if (!f.nos.includes(m[0])) f.nos.push(m[0]);
  }
  f.no = f.nos[0] || "";
  const outLine = first.find(l => l.items.some(i => /^Date Out:?$/.test(i.s.trim()))) || first.find(l => l.items.some(i => /^הנפקה$/.test(i.s.trim())));
  const dt = outLine && outLine.items.find(i => /\d{2}\/\d{2}\/\d{2}/.test(i.s));
  if (dt) f.out = (/\d{2}\/\d{2}\/\d{2,4}(?: \d{1,2}:\d{2})?/.exec(dt.s) || [""])[0];
  else { const asOf = first.find(l => l.items.some(i => /^לתאריך$/.test(i.s.trim()))), d2 = asOf && asOf.items.find(i => /\d{2}\/\d{2}\/\d{2}/.test(i.s)); if (d2) f.out = (/\d{2}\/\d{2}\/\d{2,4}/.exec(d2.s) || [""])[0]; }
  f.outIso = rfIso(f.out);
  // the table: its header row gives each column's right edge (the columns are right-aligned, as the page reads right to left)
  let cols = null, catFont = "", catSize = 0, row = null, cat = "", done = false;
  for (let pi = 0; pi < pages.length && !done; pi++) {
    const lines = rfLines(pages[pi]); let on = false;
    for (const l of lines) {
      const txt = rfText(l.items);
      if (/טבלת עזר|הסכם חתימה|^סה"כ/.test(txt)) { done = true; break; }
      const hd = l.items.filter(i => RF_HEAD[i.s.trim()]);
      if (hd.length >= 3 && hd.some(i => i.s.trim() === "כמות")) {
        if (!cols) { cols = hd.map(i => ({ k: RF_HEAD[i.s.trim()], R: i.x + i.w })).sort((a, b) => a.R - b.R); const q = hd.find(i => i.s.trim() === "כמות"); catFont = q.f; catSize = q.h; }
        on = true; continue;
      }
      if (!cols) continue;
      if (!on) { if (/המשך/.test(txt)) on = true; continue; }   // a later page: its own head first, then "המשך..." and the rows go on
      if (l.y < 40 || (l.items.some(i => i.s.trim() === "עמוד") && l.items.some(i => i.s.trim() === "מתוך"))) continue;   // the page number
      const cell = {};
      for (const it of l.items) { const r = it.x + it.w, c = cols.find(c => c.R + 14 >= r) || cols[cols.length - 1]; (cell[c.k] || (cell[c.k] = [])).push(it); }
      const q = cell.qty ? rfNum(rfText(cell.qty)) : null;
      const model = cell.model ? rfText(cell.model) : "";
      if (q !== null) { row = { cat, qty: q, model, cont: [], note: "", nums: "" }; f.rows.push(row); }
      else if (cell.model && !cell.cont && !cell.nums && !cell.note && cell.model.every(i => i.f === catFont || Math.abs((i.h || 0) - catSize) < .05)) { cat = model; row = null; continue; }
      else if (row && model) row.model = (row.model + " " + model).trim();
      if (!row) continue;
      if (cell.cont) row.cont.push(rfText(cell.cont));
      if (cell.note) row.note = (row.note + " " + rfText(cell.note)).trim();
      if (cell.nums) row.nums = (row.nums + " " + rfText(cell.nums)).trim();
    }
  }
  f.ok = !!(cols && f.rows.length);
  return f;
}

/* ---------- Rental forms: the house's own form for the gear that actually went out (Utopia sends it as a PDF, by WhatsApp or mail,
   once prep is done). It comes in by Share (from WhatsApp or the mail app, to AC CamList) or from the production's Forms sheet; the app
   reads its head when it can (rental no., project, date out) to know which production it belongs to, and keeps it there as it is:
   the file in this browser and, in pieces, in the account; what it read of it with the production ---------- */
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/";
let pdfjsP = null;
function pdfLib() {
  return pdfjsP || (pdfjsP = import(PDFJS + "pdf.min.mjs").then(m => { m.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs"; return m; })
    .catch(e => { pdfjsP = null; throw e; }));
}
const RF_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>`;
const rfClean = s => String(s || "").replace(/\s*(["'״׳])\s*/g, "$1").replace(/\s+-\s+/g, "-").trim();
const rfHouseName = f => (houseById(f.house) || {}).name || "Rental house";
const rfDate = iso => { const q = parseDate(iso); return q ? `${q.d}.${q.m}.${String(q.y).slice(2)}` : ""; };
const formsOf = p => (p && Array.isArray(p.forms) ? p.forms : []);

/* the file itself: in this browser (IndexedDB), and in the account in pieces small enough for one database document each */
const RF_PART = 180000;   // characters of base64 in one piece
const RF_MAX_BYTES = 12e6;   // the largest form file taken
const RF_MAXP = Math.ceil(Math.ceil(RF_MAX_BYTES / 3) * 4 / RF_PART);   // so the most pieces a form can have in the account (its base64 in RF_PART pieces)
let FCOL = null;
function rfIdb() {
  return new Promise((res, rej) => { const r = indexedDB.open("accam-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); }; r.onerror = () => rej(r.error); });
}
async function rfLocal(op, id, val) {
  const db = await rfIdb();
  return new Promise((res, rej) => {
    const t = db.transaction("f", op === "get" ? "readonly" : "readwrite"), st = t.objectStore("f");
    const q = op === "get" ? st.get(id) : op === "put" ? st.put(val, id) : st.delete(id);
    t.oncomplete = () => res(q.result); t.onerror = () => rej(t.error);
  });
}
const rfB64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const rfUnB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function rfUp(f, bytes) {
  if (!FCOL) return false;
  const b = rfB64(bytes), n = Math.max(1, Math.ceil(b.length / RF_PART));
  for (let i = 0; i < n; i++) await FCOL.doc(f.id + "_" + i).set({ d: b.slice(i * RF_PART, (i + 1) * RF_PART), i, n, type: f.type });
  f.parts = n; f.up = true; return true;
}
async function rfBytes(f) {
  try { const r = await rfLocal("get", f.id); if (r && r.bytes) return r.bytes; } catch (e) {}
  if (!FCOL || !f.up) return null;
  let s = "";
  for (let i = 0; i < (f.parts || 1); i++) { const d = await FCOL.doc(f.id + "_" + i).get(); if (!d || !d.exists) return null; s += d.data().d || ""; }
  const bytes = rfUnB64(s);
  try { await rfLocal("put", f.id, { bytes, type: f.type }); } catch (e) {}
  return bytes;
}
// a form's file off this phone and, signed in, off the account: true once the server has confirmed every piece is deleted
async function rfDropFile(f) {
  try { await rfLocal("del", f.id); } catch (e) {}
  if (!FCOL) return !signInOn();
  try { await Promise.all(Array.from({ length: f.parts || 1 }, (_, i) => FCOL.doc(f.id + "_" + i).delete())); return true; } catch (e) { return false; }
}
/* a deleted production's forms: their files stay until its Undo is over, so Undo brings the forms back whole. They are listed in
   this browser (accam-rf-drop) and dropped by rfSweep once the time is up and no production on the phone refers to them, here and
   in the account. A list left over when the app closed is swept at the next start, once the account has given its first answer */
const LS_RF_DROP = "accam-rf-drop";
let rfUid = null;   // the account the forms belong to: an entry is deleted only by its own account, never by another one on this phone
const rfGoing = new Set();
let rfSweepT = 0;
// every delete of a form's file goes through this one queue (at 0: no Undo to wait for, it goes at once)
function rfDropLater(forms, at = Date.now()) {
  const q = lsGet(LS_RF_DROP, []), list = Array.isArray(q) ? q : [];
  for (const f of forms) if (f && typeof f.id === "string") list.push({ id: f.id, parts: Math.max(1, Math.min(RF_MAXP, +f.parts || 1)), at, u: rfUid });
  if (!forms.length) return;
  lsPut(LS_RF_DROP, list);
  if (!at) rfSweep(); else setTimeout(() => rfSweep(), UNDO_MS + 1000);
}
const rfMine = e => !e.u || e.u === rfUid;   // an entry from before accounts were noted is this account's
// this account's entries whose Undo is over (or all of them, at sign-out), still waiting for the server
const rfDropDue = (now = Date.now(), all = true) => { const q = lsGet(LS_RF_DROP, []); return Array.isArray(q) ? q.filter(e => e && typeof e.id === "string" && rfMine(e) && (all || now - (+e.at || 0) >= UNDO_MS)) : []; };
// an entry leaves the list only once its delete is confirmed; one kept for its Undo time is swept again when that time is up
function rfSweep(now = Date.now(), force = false) {
  const q = lsGet(LS_RF_DROP, []);
  if (!Array.isArray(q) || !q.length) return 0;
  if (signInOn() && !(COL && FCOL)) return 0;   // the account's copy goes too, and its lists are known: wait for its first answer
  const live = new Set(app.productions.flatMap(p => formsOf(p).map(f => f.id))), keep = [], go = [];
  let wait = Infinity;
  for (const e of q) {
    if (!e || typeof e.id !== "string" || (rfMine(e) && live.has(e.id))) continue;   // brought back (Undo, or on another phone): no longer to delete
    keep.push(e);
    if (!rfMine(e) || rfGoing.has(e.id)) continue;   // another account's, or under way
    const left = UNDO_MS - (now - (+e.at || 0));
    if (left > 0 && !force) { wait = Math.min(wait, left); continue; }
    go.push(e);
  }
  lsPut(LS_RF_DROP, keep);
  if (wait < Infinity) { clearTimeout(rfSweepT); rfSweepT = setTimeout(() => rfSweep(), wait + 500); }
  return go.map(e => { rfGoing.add(e.id);
    return rfDropFile({ id: e.id, parts: Math.max(1, Math.min(RF_MAXP, +e.parts || 1)) }).then(done => { rfGoing.delete(e.id);
      if (done) { const q2 = lsGet(LS_RF_DROP, []); lsPut(LS_RF_DROP, Array.isArray(q2) ? q2.filter(x => !(x && x.id === e.id && (x.u || null) === (e.u || null))) : []); }
      return done; }); }).length;
}
// at sign-out: every delete of this account now, waiting up to ms for the server; how many are still left
async function rfDropNow(ms) {
  rfSweep(Date.now(), true);
  const end = Date.now() + ms;
  while (rfDropDue().length && Date.now() < end) await new Promise(r => setTimeout(r, 200));
  return rfDropDue().length;
}
// back online, or back in the app: whatever is still waiting goes
if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("online", () => rfSweep());
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") rfSweep(); });
if (typeof document !== "undefined" && document.addEventListener) setTimeout(() => rfSweep(), 3000);   // no account: the start's sweep
// forms saved while the account couldn't be reached go up once it can
async function rfSyncUp() {
  if (!FCOL) return;
  for (const p of app.productions) for (const f of formsOf(p)) {
    if (f.up) continue;
    try { const r = await rfLocal("get", f.id); if (r && r.bytes && await rfUp(f, r.bytes)) touch(p); } catch (e) {}
  }
}

/* reading: the PDF's words, page by page (text, where it sits, which way it reads, its font and size) */
async function rfRead(bytes) {
  const L = await pdfLib();
  const doc = await L.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise, pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    pages.push(tc.items.filter(it => it.str && it.str.trim()).map(it => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width, r: it.dir === "rtl", f: it.fontName, h: Math.abs(it.transform[0]) })));
  }
  return { doc, pages };
}

/* which production a form is for, best first: the same rental number already there, the project's name, the date it went out
   (from three days before prep to the last shoot day), the rental house */
const rfNorm = s => String(s || "").toLowerCase().replace(/[֑-ׇ]/g, "").replace(/["'״׳`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function rfMatch(f) {
  const ft = rfNorm(f.project).split(" ").filter(Boolean), out = f.outIso;
  const back = (iso, n) => { const q = parseDate(iso); if (!q) return ""; const d = new Date(Date.UTC(q.y, q.m - 1, q.d - n)); return d.toISOString().slice(0, 10); };
  return app.productions.filter(p => !p.browse).map(p => {
    let sc = 0; const pt = rfNorm(p.name).split(" ").filter(Boolean);
    if (ft.length && pt.length) { sc += 6 * ft.filter(t => pt.includes(t)).length / Math.max(ft.length, pt.length); if (rfNorm(p.name) === rfNorm(f.project)) sc += 4; }
    const a = p.prep || p.shootStart, z = p.shootEnd || p.shootStart || p.prep;
    if (out && a && out >= back(a, 3) && out <= z) sc += 3;
    if (f.house && p.houseId === f.house) sc += 1;
    if (f.no && formsOf(p).some(x => x.no === f.no)) sc += 10;
    return { p, sc };
  }).sort((a, b) => b.sc - a.sc || (b.p.updatedAt || 0) - (a.p.updatedAt || 0));
}

/* a form comes in: read, matched, then a short sheet says what it is and which list it goes to */
var rfPending = null;   // var: closeModal (far above) asks about it
async function rfImport(file, pid) {
  if (!file) return;
  const pdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name || ""), img = /^image\//.test(file.type);
  if (!pdf && !img) { toast("That file isn't a PDF or a photo."); return; }
  if (file.size > RF_MAX_BYTES) { toast(`That file is too large (over ${RF_MAX_BYTES / 1e6} MB).`); return; }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const f = { id: uid("rf"), name: file.name || (pdf ? "form.pdf" : "form.jpg"), type: pdf ? "application/pdf" : file.type || "image/jpeg", size: bytes.length, at: Date.now(), house: "", title: "", no: "", project: "", out: "", outIso: "", pages: 1 };
  if (pdf) {
    try { const r = rfParse((await rfRead(bytes)).pages); Object.assign(f, { house: r.house, title: r.title, no: r.no, project: rfClean(r.project), client: rfClean(r.client), out: r.out, outIso: r.outIso, pages: r.pages, read: r.ok }); }
    catch (e) { errNote(e, "rf-read"); }
  }
  const m = rfMatch(f), best = pid ? app.productions.find(x => x.id === pid) : m.length && m[0].sc >= 3 ? m[0].p : cur() && !cur().browse ? cur() : m.length ? m[0].p : null;
  if (rfPending && rfPending.f.mail) rfInboxDone.delete(rfPending.f.id), rfInboxQ.unshift({ id: rfPending.f.id, name: rfPending.f.name, type: rfPending.f.type, size: rfPending.f.size, at: rfPending.f.at, parts: rfPending.f.parts });
  rfPending = { f, bytes };
  rfConfirm(best, m);
}
/* versions: a production's forms from one rental house are versions of its form, in the order they came in (the first is version 1).
   The newest leads, marked Latest; the earlier ones stay under it, newest first. Nothing is replaced or thrown away */
const rfWhen = f => +f.filed || +f.at || 0;
function rfVersions(p) {   // [[newest, …, first], …] a list per house, the house with the newest form first; ver: form → its number
  const g = new Map(), ver = new Map();
  for (const f of formsOf(p)) { const k = f.house || ""; if (!g.has(k)) g.set(k, []); g.get(k).push(f); }
  const lists = [...g.values()].map(l => { const up = l.slice().sort((a, z) => rfWhen(a) - rfWhen(z)); up.forEach((f, i) => ver.set(f, i + 1)); return up.reverse(); });
  return { lists: lists.sort((a, z) => rfWhen(z[0]) - rfWhen(a[0])), ver };
}
const rfNextVer = (p, f) => formsOf(p).filter(x => (x.house || "") === (f.house || "") && x.id !== f.id).length + 1;
function rfFormLine(f) {
  const t = [f.house ? rfHouseName(f) : "", f.no].filter(Boolean).join(" · ") || f.name;
  const s = [f.outIso ? "Out " + rfDate(f.outIso) : "", f.pages > 1 ? f.pages + " pages" : "", f.mail ? "by mail" : "", f.title].filter(Boolean).join(" · ");
  return { t, s };
}
function rfConfirm(best, m) {
  const { f } = rfPending, L = rfFormLine(f);
  if (!app.productions.length) { toast("Make a list first; the form goes into it."); rfPending = null; return; }
  const order = [...new Set([...(best ? [best] : []), ...m.map(x => x.p)])];
  const opt = p => `<option value="${esc(p.id)}"${p === best ? " selected" : ""}${listDir(p.name)}>${esc((p.name || "Untitled production") + (p.mainOf ? " · 2nd Unit" : "") + (p.prep || p.shootStart ? " · " + fmtDM(p.prep || p.shootStart) : ""))}</option>`;
  showModal(`<div class="sheet rf-sheet"><h3 class="plain">${f.mail ? "Rental form from your mail" : "Rental form"}</h3>
    <div class="rf-card"><span class="rf-ic">${RF_ICON}</span><span class="rf-ct"><b>${esc(L.t)}</b><span>${esc(L.s)}</span>${f.project ? `<span>Project <bdi dir="auto">${esc(f.project)}</bdi></span>` : ""}</span></div>
    <div class="field"><label for="rf-to">Goes into</label><select id="rf-to"${listDir(best && best.name)}>${order.map(opt).join("")}</select></div>
    <p class="hint" id="rf-rep" hidden></p>
    <div class="modal-actions">${f.mail ? `<button class="btn" type="button" data-act="rf-skip">Leave out</button>` : `<button class="btn" type="button" data-act="modal-close">Cancel</button>`}<span class="grow"></span><button class="btn primary" type="button" data-act="rf-save">Save the form</button></div></div>`);
  rfRepHint();
}
function rfRepHint() { const s = document.getElementById("rf-to"), h = document.getElementById("rf-rep"); if (!s || !h || !rfPending) return; const p = app.productions.find(x => x.id === s.value), v = p ? rfNextVer(p, rfPending.f) : 1; h.hidden = v < 2; if (v > 1) h.textContent = `That list has this house's form already: this one goes in as version ${v}, and the earlier ones stay.`; }
async function rfSave(pid) {
  const pend = rfPending, p = app.productions.find(x => x.id === pid); if (!pend || !p) return;
  rfPending = null; closeModal();
  await rfFile(p, pend.f, pend.bytes);
  rfInboxRun();
}
async function rfFile(p, f, bytes) {
  const same = formsOf(p).find(x => x.id !== f.id && (x.house || "") === (f.house || "") && x.no === f.no && +x.size === +f.size && (x.pages || 1) === (f.pages || 1) && (f.no || x.name === f.name));
  if (same) {   // the very same file again (sent twice): nothing new
    if (f.mail && ICOL) ICOL.doc(f.id).delete().catch(() => {});
    toast(`This form is already in ${p.name || "the list"}.`); return; }
  try { await rfLocal("put", f.id, { bytes, type: f.type }); } catch (e) { errNote(e, "rf-store"); }
  const v = rfNextVer(p, f); f.filed = Date.now();
  p.forms = [f, ...formsOf(p).filter(x => x.id !== f.id)];   // a form already there stays: this one is its next version
  touch(p);
  const where = (v > 1 ? `version ${v} in ` : "in ") + (p.name || "the list");
  toast(f.mail ? `Rental form ${f.no || ""} came by mail: ${where}.`.replace("  ", " ") : `Form saved: ${where}.`);
  if (app.view === "production" && app.pid === p.id) rerenderKeepScroll();
  if (f.mail) { if (ICOL) ICOL.doc(f.id).delete().catch(() => {}); app.settings.mailAt = Date.now(); touchSettings(); }
  if (!f.up) try { if (await rfUp(f, bytes)) touch(p); } catch (e) { /* the account can't be reached now: it goes up later (rfSyncUp) */ }
}

const MAIL_GS = String.raw`/* AC CamList · rental forms from your mail
   Every 10 minutes this looks in your Gmail for new mail from Utopia with a rental form (a PDF whose name has "טופס") and
   puts the form in your AC CamList account. The app files it into its production the next time it opens (or right away,
   if it's open). It runs in your own Google account and only reads mail; nothing is sent anywhere else.
   To start it: choose "setup" in the bar above and press ▶ Run, then allow it (Advanced → Go to ...). That's all. */

const PROJECT = "ac-cam-list";
const FROM = "utopiacam.com";
const PART = 180000;   // characters of base64 in one database document (the app reads the same pieces)
const FS = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/";

function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("check").timeBased().everyMinutes(10).create();
  const P = PropertiesService.getScriptProperties();
  if (!P.getProperty("since")) P.setProperty("since", String(Math.floor(Date.now() / 1000) - 3 * 86400));   // the last 3 days too
  P.deleteProperty("uid");
  const n = check();
  Logger.log("Ready. Your AC CamList account: " + uid_() + ". Forms brought in now: " + n + ". From now on every 10 minutes.");
}

function check() {
  const P = PropertiesService.getScriptProperties();
  const since = +(P.getProperty("since") || Math.floor(Date.now() / 1000) - 86400);
  const seen = JSON.parse(P.getProperty("seen") || "[]");
  const res = Gmail.Users.Messages.list("me", { q: "from:" + FROM + " has:attachment filename:pdf after:" + since, maxResults: 20 });
  let n = 0;
  (res.messages || []).forEach(function (ref) {
    if (seen.indexOf(ref.id) >= 0) return;
    const m = Gmail.Users.Messages.get("me", ref.id);
    const head = {}; (m.payload.headers || []).forEach(function (h) { head[h.name.toLowerCase()] = h.value; });
    parts_(m.payload).forEach(function (part, k) {
      const name = part.filename || "";
      if (!/\.pdf$/i.test(name) || !/טופס/.test(name) || !part.body || !part.body.attachmentId) return;
      const att = Gmail.Users.Messages.Attachments.get("me", ref.id, part.body.attachmentId);
      const b64 = typeof att.data === "string" ? att.data.replace(/-/g, "+").replace(/_/g, "/") : Utilities.base64Encode(att.data);
      put_("mail-" + ref.id + "-" + k, b64, { name: name, size: part.body.size || 0, at: +m.internalDate || Date.now(), subject: head.subject || "" });
      n++;
    });
    seen.push(ref.id);
  });
  P.setProperty("seen", JSON.stringify(seen.slice(-300)));
  return n;
}

// the form into the account: its pieces (users/<uid>/files/<id>_<i>), then a note that it came (users/<uid>/inbox/<id>)
function put_(id, b64, meta) {
  const u = uid_(), n = Math.max(1, Math.ceil(b64.length / PART));
  for (let i = 0; i < n; i++) fs_("users/" + u + "/files/" + id + "_" + i, { d: { stringValue: b64.slice(i * PART, (i + 1) * PART) }, i: { integerValue: String(i) }, n: { integerValue: String(n) }, type: { stringValue: "application/pdf" } });
  fs_("users/" + u + "/inbox/" + id, { name: { stringValue: meta.name }, type: { stringValue: "application/pdf" }, size: { integerValue: String(meta.size) }, parts: { integerValue: String(n) }, at: { integerValue: String(meta.at) }, subject: { stringValue: meta.subject }, src: { stringValue: "mail" } });
}

// your account in the app: the one listed as the app's maker (admins/<uid>)
function uid_() {
  const P = PropertiesService.getScriptProperties();
  let u = P.getProperty("uid");
  if (u) return u;
  const r = JSON.parse(UrlFetchApp.fetch(FS + "admins?pageSize=5", { headers: auth_(), muteHttpExceptions: true }).getContentText());
  if (!r.documents || !r.documents.length) throw new Error("No account found under admins/ in the app's database: " + JSON.stringify(r).slice(0, 300));
  u = r.documents[0].name.split("/").pop();
  P.setProperty("uid", u);
  return u;
}

function fs_(path, fields) {
  const r = UrlFetchApp.fetch(FS + path, { method: "patch", contentType: "application/json", headers: auth_(), payload: JSON.stringify({ fields: fields }), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error("Couldn't save to the app's database (" + r.getResponseCode() + "): " + r.getContentText().slice(0, 300));
}

function auth_() { return { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Goog-User-Project": PROJECT }; }

function parts_(p) { const out = []; (function walk(x) { if (!x) return; out.push(x); (x.parts || []).forEach(walk); })(p); return out.filter(function (x) { return x.filename; }); }
`;
const MAIL_MANIFEST = String.raw`{
  "timeZone": "Asia/Jerusalem",
  "runtimeVersion": "V8",
  "exceptionLogging": "STACKDRIVER",
  "dependencies": {
    "enabledAdvancedServices": [{ "userSymbol": "Gmail", "serviceId": "gmail", "version": "v1" }]
  },
  "oauthScopes": [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/datastore",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/script.scriptapp"
  ]
}
`;
/* forms that come by mail: a small script in the user's own Google account (tools/mail-forms.gs) finds the house's form in Gmail
   and leaves it in the account (its pieces under files/, a note under inbox/). Each is read here and filed into its production: by
   itself when the production is clear (the rental number already there, or the project's name), else the sheet asks */
let ICOL = null, rfInboxQ = [], rfInboxBusy = false, rfInboxOn = false;
const rfInboxDone = new Set();
function rfInboxWatch() {
  if (!ICOL || rfInboxOn) return; rfInboxOn = true;
  try { ICOL.onSnapshot(s => { rfInboxQ = s.docs.filter(d => !rfInboxDone.has(d.id)).map(d => Object.assign({ id: d.id }, d.data())); rfInboxRun(); }, () => {}); } catch (e) { errNote(e, "rf-inbox"); }
}
async function rfInboxRun() {
  if (rfInboxBusy || rfPending) return; rfInboxBusy = true;
  try { while (rfInboxQ.length && !rfPending) { const m = rfInboxQ.shift(); if (rfInboxDone.has(m.id)) continue; rfInboxDone.add(m.id); await rfFromMail(m); } }
  catch (e) { errNote(e, "rf-inbox"); }
  finally { rfInboxBusy = false; }
}
const rfSure = m => !!(m[0] && m[0].sc >= 6 && (!m[1] || m[0].sc - m[1].sc >= 2));
async function rfFromMail(m) {
  if (app.productions.some(p => formsOf(p).some(x => x.id === m.id))) { ICOL.doc(m.id).delete().catch(() => {}); return; }   // filed already (another phone)
  const f = { id: m.id, name: m.name || "form.pdf", type: m.type || "application/pdf", size: +m.size || 0, at: +m.at || Date.now(), parts: +m.parts || 1, up: true, mail: true, house: "", title: "", no: "", project: "", out: "", outIso: "", pages: 1 };
  const bytes = await rfBytes(f).catch(() => null);
  if (!bytes) { rfInboxDone.delete(m.id); return; }   // not all of it up yet: next time
  try { const r = rfParse((await rfRead(bytes)).pages); Object.assign(f, { house: r.house, title: r.title, no: r.no, project: rfClean(r.project), client: rfClean(r.client), out: r.out, outIso: r.outIso, pages: r.pages, read: r.ok }); }
  catch (e) { errNote(e, "rf-read"); }
  const mt = rfMatch(f);
  if (rfSure(mt)) { await rfFile(mt[0].p, f, bytes); return; }
  rfPending = { f, bytes };
  rfConfirm(mt.length ? mt[0].p : null, mt);
}
// a form from mail the user leaves out: gone from the app (it stays in the mail)
function rfSkip() {
  const pend = rfPending; rfPending = null; closeModal();
  if (pend && pend.f.mail) { if (ICOL) ICOL.doc(pend.f.id).delete().catch(() => {}); rfDropLater([pend.f], 0); toast("Left out. It's still in your mail."); }
  rfInboxRun();
}

/* the production's Forms sheet: its forms by version (the newest leads, marked Latest; the earlier ones under it), and a way to add one */
function rfList(p) {
  const fs = formsOf(p), V = rfVersions(p);
  const row = (f, n, latest) => { const L = rfFormLine(f), vt = n ? `Version ${V.ver.get(f)}${latest ? " · Latest" : ""}` : ""; return `<div class="rf-row${n && !latest ? " old" : ""}"><button type="button" class="rf-open" data-act="rf-open" data-id="${esc(f.id)}" aria-label="Open the form ${esc(L.t)}${vt ? ", " + vt : ""}"><span class="rf-ic">${RF_ICON}</span><span class="rf-ct">${vt ? `<i class="rf-v${latest ? " on" : ""}">${vt}</i>` : ""}<b>${esc(L.t)}</b><span>${esc(L.s)}</span></span></button><button class="iconbtn" type="button" data-act="rf-share" data-id="${esc(f.id)}" aria-label="Share the form" title="Share">${SHARE_ICON}</button><button class="iconbtn rf-del" type="button" data-act="rf-del" data-id="${esc(f.id)}" aria-label="Delete the form" title="Delete">${TRASH_ICON}</button></div>`; };
  showModal(`<div class="sheet rf-sheet"><div class="cs-head"><h3 class="plain">Rental forms</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    ${fs.length ? V.lists.map(l => `<div class="rf-rows">${row(l[0], l.length > 1, true)}${l.length > 1 ? `<span class="rf-vh">Earlier versions</span>${l.slice(1).map(f => row(f, true, false)).join("")}` : ""}</div>`).join("") : `<p class="hint">The rental house's form for the gear that went out. Share it to AC CamList from WhatsApp or your mail, or add it here.</p>`}
    <label class="btn rf-add"><input type="file" accept="application/pdf,.pdf,image/*" data-rfimport="${esc(p.id)}" hidden>+ Add a form</label></div>`);
}

/* a form opens right here, in the app, as it is: its pages one under the other, the width of the screen. Pinch to zoom in on it,
   or double-tap (again: back to the whole width). Share at the top sends the file itself (WhatsApp, mail, Drive); back or ×
   returns to the forms. Delete asks twice */
async function rfFileOf(f) {
  const bytes = await rfBytes(f).catch(() => null);
  if (!bytes) toast("This form isn't on this phone, and the account can't be reached now.");
  return bytes ? new Blob([bytes], { type: f.type }) : null;
}
const rfv = { tok: 0, doc: null, pages: [], z: 1, fitW: 0, url: "", busy: false, paintT: 0 };
const RFV_MAX = 4, RFV_PX = 2560;   // the most it zooms; the widest a page is drawn, in pixels (what a phone's memory holds well)
async function rfOpenFile(f) {
  const blob = await rfFileOf(f); if (!blob) return;
  const p = cur(), L = rfFormLine(f);
  closeModal(); closePreview(true);
  const o = document.createElement("div");
  o.className = "preview rfv"; o.id = "preview";
  o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "The form: " + L.t);
  o.innerHTML = `<div class="pv-bar"><span class="rfv-t"><b>${esc(L.t)}</b>${L.s ? `<span class="hint">${esc(L.s)}</span>` : ""}</span><button class="iconbtn" type="button" data-act="rf-share" data-id="${esc(f.id)}" aria-label="Share the form" title="Share">${SHARE_ICON}</button><button class="x" type="button" data-act="preview-close" aria-label="Close the form">×</button></div>
    <div class="pv-scroll rfv-scroll"><div class="rfv-pages"><p class="hint rfv-wait">Opening the form…</p></div></div>`;
  o._back = p ? () => { if (app.view === "production" && cur() === p && formsOf(p).length) rfList(p); } : null;   // back: to the forms
  document.body.appendChild(o); document.body.style.overflow = "hidden";
  o.querySelector(".x").focus(); navSync();
  const tok = ++rfv.tok, box = o.querySelector(".rfv-pages");
  Object.assign(rfv, { doc: null, pages: [], z: 1 });
  try {
    if (/^image\//.test(f.type)) { rfv.url = URL.createObjectURL(blob); box.innerHTML = `<img class="rfv-page rfv-img" src="${rfv.url}" alt="The form">`; }
    else {
      const lib = await pdfLib(), doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
      if (tok !== rfv.tok) { doc.destroy(); return; }
      rfv.doc = doc; box.innerHTML = "";
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i); if (tok !== rfv.tok) return;
        const vp = pg.getViewport({ scale: 1 }), el = document.createElement("div");
        el.className = "rfv-page"; el.style.aspectRatio = `${vp.width} / ${vp.height}`; el.setAttribute("aria-label", `Page ${i} of ${doc.numPages}`);
        box.appendChild(el); rfv.pages.push({ pg, el, w: 0 });
      }
    }
    rfvFit(); rfvWire(o);
  } catch (e) {
    errNote(e, "rf-view"); if (tok !== rfv.tok) return;
    box.innerHTML = `<div class="rfv-fail"><p class="hint">The form can't be shown here right now.</p><button class="btn" type="button" data-act="rf-dl" data-id="${esc(f.id)}">${SAVE_ICON}<span>Save it to this ${isTouch() ? "phone" : "computer"}</span></button></div>`;
  }
}
// the pages the width of the screen (on a computer, a comfortable reading width), times the zoom
function rfvFit() {
  const o = document.getElementById("preview"); if (!o || !o.classList.contains("rfv")) return;
  const sc = o.querySelector(".rfv-scroll"), box = o.querySelector(".rfv-pages");
  rfv.fitW = Math.max(200, Math.min(sc.clientWidth - 24, 980));
  box.style.width = Math.round(rfv.fitW * rfv.z) + "px";
  rfvPaint();
}
/* each page drawn sharp for how big it is on the screen now: the ones in view first, sharp at the zoom; the rest at the whole width */
function rfvPaint() { clearTimeout(rfv.paintT); rfv.paintT = setTimeout(rfvPaintNow, 40); }
async function rfvPaintNow() {
  if (rfv.busy || !rfv.doc) return;
  rfv.busy = true; const tok = rfv.tok;
  try {
    for (let guard = 0; guard < 60; guard++) {
      const sc = document.querySelector("#preview.rfv .rfv-scroll"); if (!sc || tok !== rfv.tok) break;
      const r = sc.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
      const todo = rfv.pages.map(P => {
        const b = P.el.getBoundingClientRect(), near = b.bottom > r.top - r.height * .5 && b.top < r.bottom + r.height * .5;
        const want = near ? Math.min(RFV_PX, Math.round(b.width * dpr)) : Math.min(1400, Math.round(rfv.fitW * Math.min(dpr, 2)));
        return { P, want, d: Math.abs(b.top + b.height / 2 - (r.top + r.height / 2)) };
      }).filter(x => !x.P.w || Math.abs(x.P.w - x.want) / x.want > .12).sort((a, b) => a.d - b.d);
      if (!todo.length) break;
      const { P, want } = todo[0], vp = P.pg.getViewport({ scale: want / P.pg.getViewport({ scale: 1 }).width });
      const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await P.pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
      if (tok !== rfv.tok) break;
      const old = P.el.querySelector("canvas"); if (old) { old.width = old.height = 0; old.remove(); }   // the old drawing let go of right away
      P.el.appendChild(cv); P.w = want;
    }
  } catch (e) { errNote(e, "rf-draw"); }
  finally { rfv.busy = false; }
}
/* zoom to z, keeping the point (cx, cy) on the screen where it is */
function rfvZoom(z, cx, cy) {
  const o = document.getElementById("preview"); if (!o || !o.classList.contains("rfv")) return;
  const sc = o.querySelector(".rfv-scroll"), box = o.querySelector(".rfv-pages"), r = sc.getBoundingClientRect();
  z = Math.min(RFV_MAX, Math.max(1, z));
  const mx = cx - r.left, my = cy - r.top, px = (sc.scrollLeft + mx - box.offsetLeft) / box.offsetWidth, py = (sc.scrollTop + my - box.offsetTop) / box.offsetHeight;
  box.style.transition = box.style.transform = "";
  rfv.z = z; box.style.width = Math.round(rfv.fitW * z) + "px";
  sc.scrollLeft = box.offsetLeft + px * box.offsetWidth - mx; sc.scrollTop = box.offsetTop + py * box.offsetHeight - my;
  rfvPaint();
}
// the same, gliding there (a double-tap)
function rfvGlide(z, cx, cy) {
  const o = document.getElementById("preview"), sc = o && o.querySelector(".rfv-scroll"), box = o && o.querySelector(".rfv-pages"); if (!box) return;
  z = Math.min(RFV_MAX, Math.max(1, z));
  if (swCalm()) { rfvZoom(z, cx, cy); return; }
  const r = sc.getBoundingClientRect();
  box.style.transformOrigin = `${sc.scrollLeft + cx - r.left - box.offsetLeft}px ${sc.scrollTop + cy - r.top - box.offsetTop}px`;
  box.style.transition = `transform .22s ${swEase}`; box.style.transform = `scale(${z / rfv.z})`;
  setTimeout(() => rfvZoom(z, cx, cy), 230);
}
function rfvWire(o) {
  const sc = o.querySelector(".rfv-scroll"), box = o.querySelector(".rfv-pages");
  let pin = null, tap = null, last = null, touchAt = 0, scrollT = 0;
  sc.addEventListener("touchstart", e => {
    touchAt = Date.now();
    if (e.touches.length === 2) {   // pinch: the pages scale around the point between the fingers; let go, and they're drawn sharp at that size
      const [a, b] = e.touches, r = sc.getBoundingClientRect(), cx = (a.clientX + b.clientX) / 2, cy = (a.clientY + b.clientY) / 2;
      pin = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, cx, cy, s: 1 }; tap = null;
      box.style.transition = ""; box.style.transformOrigin = `${sc.scrollLeft + cx - r.left - box.offsetLeft}px ${sc.scrollTop + cy - r.top - box.offsetTop}px`;
      e.preventDefault(); return;
    }
    if (e.touches.length === 1) { const t = e.touches[0]; tap = { x: t.clientX, y: t.clientY, t: Date.now() }; }
  }, { passive: false });
  sc.addEventListener("touchmove", e => {
    if (pin && e.touches.length === 2) {
      e.preventDefault();
      const [a, b] = e.touches, z = Math.min(RFV_MAX * 1.15, Math.max(.8, rfv.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pin.d));
      pin.s = z / rfv.z; box.style.transform = `scale(${pin.s})`; return;
    }
    if (tap && e.touches.length === 1) { const t = e.touches[0]; if (Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 10) tap = null; }
  }, { passive: false });
  sc.addEventListener("touchend", e => {
    touchAt = Date.now();
    if (pin) { if (e.touches.length < 2) { const P = pin; pin = null; tap = null; last = null; rfvZoom(rfv.z * P.s, P.cx, P.cy); } return; }
    if (!tap || e.touches.length || Date.now() - tap.t > 300) { tap = null; return; }
    const here = { x: tap.x, y: tap.y, t: Date.now() }; tap = null;
    if (last && here.t - last.t < 320 && Math.hypot(here.x - last.x, here.y - last.y) < 36) { last = null; e.preventDefault(); rfvGlide(rfv.z > 1.05 ? 1 : 2.5, here.x, here.y); return; }
    last = here;
  }, { passive: false });
  sc.addEventListener("touchcancel", () => { if (pin) { const P = pin; pin = null; rfvZoom(rfv.z * P.s, P.cx, P.cy); } tap = null; });
  sc.addEventListener("dblclick", e => { if (Date.now() - touchAt < 800) return; rfvGlide(rfv.z > 1.05 ? 1 : 2.5, e.clientX, e.clientY); });   // a mouse
  sc.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); rfvZoom(rfv.z * Math.exp(-e.deltaY * .01), e.clientX, e.clientY); }, { passive: false });   // a trackpad's pinch, ctrl + wheel
  sc.addEventListener("scroll", () => { clearTimeout(scrollT); scrollT = setTimeout(rfvPaint, 120); }, { passive: true });
}
function rfvClose() {
  rfv.tok++; clearTimeout(rfv.paintT);
  if (rfv.doc) { try { rfv.doc.destroy(); } catch (e) {} }
  if (rfv.url) URL.revokeObjectURL(rfv.url);
  Object.assign(rfv, { doc: null, pages: [], url: "", z: 1 });
}
// when it can't be shown here: the file saved to the phone (Downloads), as it is
async function rfSaveFile(f) {
  const blob = await rfFileOf(f); if (!blob) return;
  const url = URL.createObjectURL(blob), a = document.createElement("a"); setTimeout(() => URL.revokeObjectURL(url), 120000);
  a.href = url; a.download = f.name || "form.pdf"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => toast(isAndroid() ? "The form is in Downloads: tap Open." : "The form was saved to Downloads."), 400);
}
async function rfShareFile(f) {
  const blob = await rfFileOf(f); if (!blob) return;
  const name = f.name || "form.pdf";
  try { const file = new File([blob], name, { type: f.type }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await outWrap(navigator.share({ files: [file], title: name })); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  rfSaveFile(f);   // no sharing here (most computers): saved to Downloads instead
}
function rfDelete(p, f) {
  p.forms = formsOf(p).filter(x => x !== f); touch(p); rfDropLater([f], 0);
  toast("Form deleted."); if (formsOf(p).length) rfList(p); else closeModal();
  if (app.view === "production") rerenderKeepScroll();
}

/* Share → AC CamList: the service worker keeps the shared files for a moment and opens the app with ?shared; they're taken here */
async function rfTakeShared() {
  if (typeof location === "undefined" || !/[?&]shared=/.test(location.search) || typeof caches === "undefined") return;
  try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
  try {
    const c = await caches.open("accam-share"), keys = await c.keys(), files = [];
    for (const k of keys) { const r = await c.match(k); if (r) files.push(new File([await r.blob()], decodeURIComponent(r.headers.get("x-name") || "form.pdf"), { type: r.headers.get("content-type") || "" })); await c.delete(k); }
    if (!files.length) { toast("Nothing came with the share. Try again from the file itself."); return; }
    for (const f of files.slice(0, 1)) await rfImport(f);
  } catch (e) { errNote(e, "rf-share-in"); }
}

render();
initAccount();
labInit();
rfTakeShared();
/* is this the maker's account? Asked once the installed app's sign-in has answered, again each time Settings opens, and on demand
   (then it says why not: no admin mark for this account, rules not published, or no connection) */
const ADMIN_SAY = { ok: "Control room is open for this account.", missing: "Firebase has no document in 'admins' named with this Account ID. Check the Document ID (not an auto-ID, no spaces).",
  denied: "Firebase refused to answer: the new database rules aren't published yet.", offline: "No connection. Try again when online." };
function adminCheck(say) {
  const S = typeof window !== "undefined" && window.AC_STATS; if (!S || !S.check) { if (say) { app.adminSay = "The app hasn't connected to Firebase yet. Try again in a moment."; rerenderKeepScroll(); } return; }
  S.check().then(r => { app.isAdmin = r === "ok"; app.adminWhy = r; impAdminSeen(r); if (say) app.adminSay = ADMIN_SAY[r] || `Couldn't check (${r}).`; if (app.view === "settings" && !typing()) rerenderKeepScroll(); });
}
if (typeof window !== "undefined" && window.claude && typeof window.claude.use === "function") Promise.resolve(window.claude.use("user")).then(() => adminCheck(false)).catch(() => {});

