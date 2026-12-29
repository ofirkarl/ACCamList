/* ---------- Find a lens, the page (from the start page and More tools): option 3, Ofir 17.12 ----------
   The focal ruler is the search: slide it and the list (every lens of the house, by focal length) runs with it; the mark at the
   centre grows like under a magnifier, and each mark passed gives a soft tick. One word, Filter, just above the list, opens
   the filters over the list: stop, coverage and close focus as sliding scales like the ruler (the mark under the orange index
   is the choice, the number under each mark how many lenses it leaves), lens type, mount and maker as words to underline.
   A tapped lens opens its full card from below; nothing on the page moves. Add Gear's lens button opens this same page on the list's
   house (no house tabs: the same space in their place), and there a lens's card can add it to the list (Ofir, 18.12). The title,
   the tabs, the ruler and Filter stay pinned at the top together while the list scrolls under them. */
const LF_MARKS0 = [4, 6, 8, 10, 12, 14, 16, 18, 21, 24, 25, 28, 32, 35, 40, 50, 65, 75, 85, 100, 135, 150, 200, 300, 600];
const LF_STOPS = [1.3, 1.5, 1.8, 2, 2.8, 4];
const LF_COVS = [["", "Any"], ["LF", "LF"], ["FF", "FF"], ["S35", "S35"], ["S16", "S16"]];   // the largest sensor first (Ofir 18.12)
const LF_CFS = [6, 9, 12, 18, 24, 36, 60];
const LF_KINDS = [["sph", "All spherical"], ["sph-prime", "Spherical primes"], ["sph-zoom", "Spherical zooms"], ["ana", "All anamorphic"], ["ana-prime", "Anamorphic primes"], ["ana-zoom", "Anamorphic zooms"], ["probe", "Probe"], ["macro", "Macro"], ["tilt", "Tilt & shift"], ["fisheye", "Fisheye"]];
const lf = { cur: null, drive: null, pv: null, tR: 0, tL: 0 };
const lfK = sp => sp.zoom ? sp.zoom[0] : sp.zooms ? sp.zooms[0][0] : sp.focals && sp.focals[0];
function lfLenses(h) { return houseLenses(h).map(([id, e, sp]) => ({ id, e, sp, k: lfK(sp) })).filter(x => x.k > 0).sort((a, b) => a.k - b.k || (a.e.it.name > b.e.it.name ? 1 : a.e.it.name < b.e.it.name ? -1 : 0)); }
const lfMarks = L => LF_MARKS0.filter((m, i, a) => L.some(x => x.k >= m && (i === a.length - 1 || x.k < a[i + 1])));
const lfMarkOf = (M, k) => { let g = M[0]; for (const m of M) if (m <= k) g = m; return g; };
/* the filters: the stop this fast or faster; any of the lens types, mounts and makers ticked; covering at least; close focus up to */
const lfText = x => [x.e.it.name, lensShortName(x.e.it, x.sp), x.e.it.brand, x.sp.label, x.sp.cov, x.sp.mounts.join(" "), lfFl(x.sp) + "mm", x.sp.ana ? "anamorphic" : ""].filter(Boolean).join(" ");
/* the Covers scale (Ofir 28.12, option A): "and up", APS-C counted as S35 (the app writes it "APS-C / S35"), or with "Only" ticked just the
   lenses made for that format: S35 with APS-C, LF with MF, FF and S16 that one alone. Ticked is always a part of unticked; Compare's best mark keeps COVER */
const LF_COVRANK = c => c === "APS-C" ? COVER.S35 : COVER[c];
const LF_ONLY = { S35: ["S35", "APS-C"], LF: ["LF", "MF"] };
const lfCovOk = (s, c) => !s.cov || (s.covOnly ? (LF_ONLY[s.cov] || [s.cov]).includes(c) : (LF_COVRANK(c) ?? -1) >= LF_COVRANK(s.cov));
function lfPass(s, x) {
  if (app.lfq && app.lfq.trim() && !qHit(lfText(x), app.lfq.trim(), true)) return false;   // the free search (Ofir 23.12): the app's one search rule
  const sp = x.sp, T = numIn(s.t) > 0 ? numIn(s.t) : null;
  if (T && !(sp.stop && sp.stop[0] <= T + 0.05)) return false;
  const ks = finList(s.kind); if (ks.length && !ks.some(k => kindTest(k)(sp))) return false;
  const ms = finList(s.mount); if (ms.length && !ms.some(m => sp.mounts.includes(m))) return false;
  const bs = finList(s.brand); if (bs.length && !bs.includes(x.e.it.brand || "Generic")) return false;
  const ss = finList(s.set); if (ss.length && !ss.includes(sp.set ? "set" : "single")) return false;
  if (!lfCovOk(s, sp.cov)) return false;
  return !cfOut(s, x.e.it, sp, null);
}
const LF_BIT = { q: 1, t: 2, kind: 4, mount: 8, brand: 16, cov: 32, cf: 64, set: 128 };
const lfScaleOk = (k, s, x) => { const sp = x.sp; if (k === "t") { const T = numIn(s.t) > 0 ? numIn(s.t) : null; return !T || !!(sp.stop && sp.stop[0] <= T + 0.05); } if (k === "cov") return lfCovOk(s, sp.cov); return !cfOut(s, x.e.it, sp, null); };
function lfFails(s, x) {   // lfPass's rule, one bit for each filter the lens fails: the counts take each lens once, not once a mark
  const sp = x.sp, q = app.lfq && app.lfq.trim(); let f = 0;
  if (q && !qHit(lfText(x), q, true)) f |= 1;
  if (!lfScaleOk("t", s, x)) f |= 2;
  const ks = finList(s.kind); if (ks.length && !ks.some(k => kindTest(k)(sp))) f |= 4;
  const ms = finList(s.mount); if (ms.length && !ms.some(m => sp.mounts.includes(m))) f |= 8;
  const bs = finList(s.brand); if (bs.length && !bs.includes(x.e.it.brand || "Generic")) f |= 16;
  if (!lfCovOk(s, sp.cov)) f |= 32;
  if (!lfScaleOk("cf", s, x)) f |= 64;
  const ss = finList(s.set); if (ss.length && !ss.includes(sp.set ? "set" : "single")) f |= 128;
  return f; }
const lfN = s => (numIn(s.t) > 0 ? 1 : 0) + finList(s.set).length + finList(s.kind).length + finList(s.mount).length + finList(s.brand).length + (s.cov ? 1 : 0) + (s.cfOn ? 1 : 0);
const lfFl = sp => sp.zoom ? `${fmtN(sp.zoom[0])}–${fmtN(sp.zoom[1])}` : sp.zooms ? `${fmtN(sp.zooms[0][0])}–${fmtN(sp.zooms[sp.zooms.length - 1][1])}` : sp.focals.length > 1 ? `${fmtN(sp.focals[0])}–${fmtN(sp.focals[sp.focals.length - 1])}` : fmtN(sp.focals[0]);
/* a set's tag (Ofir 28.12: "C, with the colours of A"): "Set · 6" before the range, the lenses known (the catalog's count, else its lenses or zooms);
   "Set" alone where the count would make a row grow, decided once for the house, the width and the text size (lfTagFit); the count stays for a screen reader */
const lfSetN = x => { const sp = x.sp, c = x.e.it.lens && +x.e.it.lens.count; return c > 0 ? c : sp.zooms ? sp.zooms.length : sp.per ? sp.per.length : sp.focals.length; };
const lfTag = x => x.sp.set ? `<span class="lf-tag">Set<span class="lf-tagn"> · ${lfSetN(x)}</span></span>` : "";
function lfTagFit() { const list = document.getElementById("fRes"); if (!list) return; const rows = [...list.querySelectorAll(".lf-row")].filter(r => r.querySelector(".lf-tag"));
  list.classList.remove("lf-tag1"); const full = rows.map(r => r.offsetHeight); list.classList.add("lf-tag1");
  const grows = rows.some((r, i) => full[i] > r.offsetHeight + 0.5); list.classList.toggle("lf-tag1", grows); }
/* a range (a zoom's 18-28mm, a close focus 1'4"–2'5") is one piece on its line, never split at its dash (ACC Boss 29.12, as Add Gear's .zr) */
const lfKeep = t => String(t).split(/(\d[\d.'"]*\s?[-–]\s?\d[\d.'"]*(?:mm)?)/).map((p, i) => (i % 2 ? `<span class="nw">${esc(p)}</span>` : esc(p))).join("");
function lfRowHtml(x, g) {   // g: the ruler mark of its band; a lens that is exactly that focal length carries it (data-hit)
  const sp = x.sp, it = x.e.it, md = lensMod(it, sp), fd = frontShow(it, sp);
  const meta = [sp.cov, sp.mounts.filter(m => m !== "Other").join("/"), sp.ana ? (sp.squeeze ? sp.squeeze + " anamorphic" : "Anamorphic") : "", md && md.one ? "CF " + modText(md) : "", fd && fd.one ? fd.at() : ""].filter(Boolean);
  const hit = g != null && (sp.zoom ? sp.zoom[0] <= g && g <= sp.zoom[1] : sp.focals.includes(g));
  return `<button type="button" class="lf-row" data-act="lf-lens" data-id="${esc(x.id)}" data-k="${x.k}"${hit ? ` data-hit="${g}"` : ""}><span class="l1"><span class="nm" dir="auto">${lfKeep(lensShortName(it, sp))}</span><span class="st num">${esc(sp.label || "–")}</span></span><span class="l2">${lfTag(x)}<span class="f num">${lfFl(sp)}mm</span>${meta.length ? " · " + lfKeep(meta.join(" · ")) : ""}</span></button>`;
}
function viewLensFind() {
  const p = cur(), h = houseById(p.houseId), L = lfLenses(h), M = lfMarks(L);
  let rows = "", last = null;
  for (const x of L) { const g = lfMarkOf(M, x.k); if (g !== last) { rows += `<div class="lf-gh" data-g="${g}"><span><span class="num">${g}</span> mm and up</span><span class="num" data-gn></span></div>`; last = g; } rows += lfRowHtml(x, g); }
  const tabs = app.lensFrom ? `<div class="lf-gap" aria-hidden="true"></div>` : `<div class="lf-tabs" role="group" aria-label="Rental house">${HOUSES.map(x => `<button type="button" data-act="lens-house" data-house="${esc(x.id)}" aria-pressed="${x.id === h.id}">${esc(x.name.split(" ")[0])}</button>`).join("")}</div>`;
  const ruler = `<div class="lf-ruler"><div class="lf-track" id="lfTrack" aria-label="Focal length: slide to run through the lenses"><span class="pad"></span>${M.map(m => `<button type="button" class="lf-tk" data-mm="${m}" aria-label="${m} millimetres"><span>${m}</span><i></i></button>`).join("")}<span class="pad"></span></div><span class="lf-idx" aria-hidden="true"></span></div>`;
  // the free search (Ofir 23.12): the whole width, under the ruler, over Filter
  const q = `<div class="lf-q"><label class="search" for="lfq"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg><input data-sug="search" id="lfq" type="search" placeholder="Search lenses" autocomplete="off" value="${esc(app.lfq || "")}" aria-label="Search the lenses at ${esc(h.name)}"></label></div>`;
  const bar = `<div class="lf-fbar"><span class="lf-cnt num" id="lfCnt"></span><button type="button" class="lf-flt" data-act="lf-filter" aria-expanded="false"><span class="w">Filter</span><span class="n num" id="lfFn"></span>${CHEV}</button></div>`;
  return `<section class="lf-page"><div class="lf-stick" id="lfStick">${pageHead("Find a lens")}${tabs}${ruler}${q}${bar}</div>
      <div class="lf-list" id="fRes">${rows}<p class="lf-none" hidden>No lens at ${esc(h.name)} fits this search and these filters.</p></div>${cmpBarHtml()}</section>`;
}
/* the list follows the filters: rows hidden, each band's count, the total, Filter's mark */
function lfPaint() {
  const p = cur(), list = document.getElementById("fRes"); if (!p || !list || app.view !== "lensfind") return;
  const s = fin(), byId = new Map(lfLenses(houseById(p.houseId)).map(x => [x.id, x]));
  let shown = 0;
  list.querySelectorAll(".lf-row").forEach(r => { const x = byId.get(r.dataset.id), ok = !!x && lfPass(s, x); r.hidden = !ok; if (ok) shown++; r.classList.toggle("sel", r.dataset.id === lf.pv); });
  list.querySelectorAll(".lf-gh").forEach(g => { let n = 0, e = g.nextElementSibling; while (e && e.classList.contains("lf-row")) { if (!e.hidden) n++; e = e.nextElementSibling; } g.hidden = !n; g.querySelector("[data-gn]").textContent = n; });
  list.querySelector(".lf-none").hidden = !!shown;
  const n = lfN(s), c = document.getElementById("lfCnt"), fn = document.getElementById("lfFn"), fb = document.querySelector(".lf-flt");
  if (c) c.textContent = `${shown} lens${shown === 1 ? "" : "es"}`;
  if (fn) fn.textContent = n ? shown : "";
  if (fb) { fb.classList.toggle("on", !!n); fb.setAttribute("aria-expanded", String(!!document.getElementById("lfDrop"))); }
  lf.shown = shown;
  if (document.getElementById("lfDrop")) lfRefresh();
}
/* the free search typed: the list drawn again, the lens nearest the ruler's focal length in its middle (Ofir 23.12) */
function lfSearch(v) {
  app.lfq = v; lfPaint();
  const r = lfRowFor(lf.cur); if (!r) return;
  lf.drive = "list"; lfGoList(lf.cur, false); const m = lfMarkOfRow(r); if (m != null && m !== lf.cur) { lf.cur = m; lfGoRuler(m, false); }
  clearTimeout(lf.tL); lf.tL = setTimeout(() => { lf.drive = null; lfMag(); }, 160);
}
/* ---------- the ruler and the list, each moving the other ---------- */
const lfStickH = () => { const s = document.getElementById("lfStick"); return s ? s.getBoundingClientRect().height : 0; };
function lfLens() {
  const tr = document.getElementById("lfTrack"); if (!tr) return null;
  const mid = tr.scrollLeft + tr.clientWidth / 2; let best = null, bd = 1e9;
  tr.querySelectorAll(".lf-tk").forEach(t => { const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid), k = Math.max(0, 1 - d / 90), e = k * k * (3 - 2 * k), sp = t.firstElementChild;
    sp.style.transform = `scale(${(1 + 0.75 * e).toFixed(3)})`; sp.style.opacity = (0.42 + 0.58 * e).toFixed(2); t.classList.toggle("c", e > 0.85);
    t.lastElementChild.style.transform = `scaleY(${(1 + 1.2 * e).toFixed(2)})`; if (d < bd) { bd = d; best = t; } });
  return best ? +best.dataset.mm : null;
}
function lfGoRuler(mm, smooth) { const tr = document.getElementById("lfTrack"), t = tr && tr.querySelector(`.lf-tk[data-mm="${mm}"]`); if (t) tr.scrollTo({ left: t.offsetLeft + t.offsetWidth / 2 - tr.clientWidth / 2, behavior: smooth ? "smooth" : "auto" }); }
/* the list follows the ruler (Ofir 23.12): the lens at the ruler's focal length (or the nearest one shown) sits in the middle of what shows of
   the list, between the pinned top and the screen's bottom (above the keyboard when it's open), with the shorter lenses above it and the
   longer below; near the ends it goes as far as it can. Only the page's scroll changes; smooth, unless the phone asks for less motion */
const lfView = () => { const top = document.getElementById("lfStick")?.getBoundingClientRect().bottom || 0, vv = window.visualViewport, bot = vv ? vv.offsetTop + vv.height : innerHeight; return { top, bot: Math.max(top + 1, bot) }; };
const lfMarks1 = () => [...document.querySelectorAll("#lfTrack .lf-tk")].map(t => +t.dataset.mm);
const lfMarkOfRow = r => { const M = lfMarks1(); return M.length ? lfMarkOf(M, +r.dataset.k) : null; };
function lfRowFor(mm) {
  const rs = [...document.querySelectorAll("#fRes .lf-row")].filter(r => !r.hidden); if (!rs.length || mm == null) return rs[0] || null;
  return rs.find(r => r.dataset.hit === String(mm)) || rs.reduce((a, r) => Math.abs(+r.dataset.k - mm) < Math.abs(+a.dataset.k - mm) ? r : a, rs[0]);
}
const lfCalm = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
/* all the lenses at the ruler's focal length (Ofir 23.12): the middle of their block, from the first one's top to the last one's bottom, goes to
   the middle of what shows of the list; a block taller than that starts at the list's top. Room before the first lens and after the last
   (lfRoom) lets the ends come to the middle too: half the list's view, set once and only ever grown, so the ruler moving never moves it */
function lfRoom() {
  const l = document.getElementById("fRes"); if (!l) return;
  const need = Math.ceil(Math.max(0, innerHeight - lfStickH()) / 2); if (need > (lf.room || 0)) lf.room = need;
  if (l.style.getPropertyValue("--lf-room") !== lf.room + "px") l.style.setProperty("--lf-room", lf.room + "px");
}
function lfGoList(mm, smooth) {
  const r = lfRowFor(mm); lf.tgt = r ? r.dataset.id : null; if (!r) return; lfRoom();
  const hs = [...document.querySelectorAll("#fRes .lf-row")].filter(x => !x.hidden && x.dataset.hit === String(mm)), bs = (hs.length ? hs : [r]).map(x => x.getBoundingClientRect());
  const top = bs[0].top, h = bs[bs.length - 1].bottom - top, v = lfView(), y = window.scrollY + (h > v.bot - v.top ? top - v.top : top + h / 2 - (v.top + v.bot) / 2);
  window.scrollTo({ top: Math.max(0, y), behavior: smooth && !lfCalm() ? "smooth" : "auto" });
}
/* the ruler follows the list: the lens in the middle of what shows, by its band's mark */
function lfNow() {
  const v = lfView(), mid = (v.top + v.bot) / 2; let best = null, bd = 1e9;
  for (const r of document.querySelectorAll("#fRes .lf-row")) { if (r.hidden) continue; const b = r.getBoundingClientRect(); if (b.bottom < v.top - 400) continue; if (b.top > v.bot + 400) break;
    const d = Math.abs(b.top + b.height / 2 - mid); if (d < bd) { bd = d; best = r; } }
  return best ? lfMarkOfRow(best) : null;
}
/* the row in the middle of what shows grows a little, like under a magnifier (the words, not the row: nothing reaches the edge) */
function lfMag() {
  const v = lfView(), top = v.top, mid = (v.top + v.bot) / 2, hc = String(lf.cur), rows = document.querySelectorAll("#fRes .lf-row");
  const exact = [...rows].some(r => !r.hidden && r.dataset.hit === hc);   // no lens shown at the ruler's focal length: the nearest one, centred, is marked instead
  rows.forEach(r => { r.classList.toggle("hit", r.dataset.hit === hc || (!exact && r.dataset.id === lf.tgt));   // exactly the ruler's focal length (Ofir 18.12)
    if (r.hidden) return; const b = r.getBoundingClientRect(), ps = r._p || (r._p = [r.querySelector(".nm"), r.querySelector(".l2"), r.querySelector(".st")]);
    if (b.bottom < top - 60 || b.top > window.innerHeight + 60) { if (r._z) { ps.forEach(q => q.style.transform = ""); r.style.boxShadow = ""; r._z = 0; } return; }
    const k = Math.max(0, 1 - Math.abs(b.top + b.height / 2 - mid) / 120), e = k * k * (3 - 2 * k), z = e > 0.01 ? `scale(${(1 + 0.07 * e).toFixed(3)})` : "";
    ps.forEach(q => q.style.transform = z); r.style.boxShadow = e > 0.05 ? `inset 0 0 0 999px color-mix(in srgb, var(--accent) ${(4 * e).toFixed(1)}%, transparent)` : ""; r._z = e; });
}
let lfRaf = 0;
if (typeof addEventListener === "function") addEventListener("scroll", () => {
  if (lfRaf || app.view !== "lensfind") return;
  lfRaf = requestAnimationFrame(() => { lfRaf = 0; lfMag();
    // while the ruler glides the list, the list keeps following it until the page stops: a long glide never hands the ruler back halfway
    if (lf.drive === "ruler") { clearTimeout(lf.tR); lf.tR = setTimeout(() => { if (lf.drive === "ruler") lf.drive = null; lfMag(); }, 180); return; }
    const mm = lfNow(); if (mm != null && mm !== lf.cur) { lf.drive = "list"; lf.cur = mm; lf.tgt = null; lfGoRuler(mm, false); }
    clearTimeout(lf.tL); lf.tL = setTimeout(() => { if (lf.drive === "list") lf.drive = null; }, 160); });
}, { passive: true });
function lfInit() {
  const tr = document.getElementById("lfTrack"); if (!tr) return;
  lfTagFit(); lfPaint();
  if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (document.getElementById("fRes")) lfTagFit(); });   // measured again once the numbers' font is in
  if (!lf.tagRs) { lf.tagRs = true; window.addEventListener("resize", () => { clearTimeout(lf.tagT); lf.tagT = setTimeout(() => { if (app.view === "lensfind") lfTagFit(); }, 150); }); }   // a phone turned: a new width
  let raf = 0;
  tr.addEventListener("scroll", () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const mm = lfLens();
    if (mm != null && mm !== lf.cur) { lf.cur = mm; if (lf.drive !== "list") { buzz("tick"); lf.drive = "ruler"; lfGoList(mm, true); } }
    clearTimeout(lf.tR); lf.tR = setTimeout(() => { if (lf.drive === "ruler") lf.drive = null; }, lfCalm() ? 160 : 500); }); }, { passive: true });
  tr.addEventListener("click", e => { const t = e.target.closest(".lf-tk"); if (t) { lf.drive = null; lfGoRuler(+t.dataset.mm, true); } });
  let x0 = null, s0 = 0;   // a mouse drags it too; a finger slides it natively
  tr.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; x0 = e.clientX; s0 = tr.scrollLeft; tr.style.scrollSnapType = "none"; tr.setPointerCapture(e.pointerId); });
  tr.addEventListener("pointermove", e => { if (x0 != null) tr.scrollLeft = s0 - (e.clientX - x0); });
  const up = () => { if (x0 == null) return; x0 = null; tr.style.scrollSnapType = ""; const mm = lfLens(); if (mm != null) lfGoRuler(mm, true); };
  tr.addEventListener("pointerup", up); tr.addEventListener("pointercancel", up);
  // where it opens: where it was, or (coming in) a focal length picked at random, so the list is never empty
  const marks = [...tr.querySelectorAll(".lf-tk")].map(t => +t.dataset.mm), pick = [18, 21, 25, 35, 50, 65, 75, 85, 100].filter(m => marks.includes(m));
  const start = lf.cur != null && marks.length ? lfMarkOf(marks, lf.cur) : (pick.length ? pick[Math.floor(Math.random() * pick.length)] : marks[0]);
  requestAnimationFrame(() => { lf.drive = "ruler"; lf.cur = start; lfGoRuler(start, false); lfGoList(start); lfLens(); setTimeout(() => { lf.drive = null; lfMag(); }, 80); });
}
/* ---------- Filter: over the list, from the bar ---------- */
const lfCur = (s, k) => k === "t" ? (LF_STOPS.find(v => Math.abs(v - numIn(s.t)) < 0.01) != null ? String(LF_STOPS.find(v => Math.abs(v - numIn(s.t)) < 0.01)) : "") : k === "cov" ? (s.cov || "") : (s.cfOn && LF_CFS.includes(s.cfIn) ? String(s.cfIn) : "");
function lfSet(k, v) { const s = fin(); if (k === "t") s.t = v; else if (k === "cov") { s.cov = v; if (!v) s.covOnly = false; } else if (k === "cf") { s.cfOn = v !== ""; if (v !== "") s.cfIn = +v; } s.more = {}; }
const LF_SCALES = () => [["t", "Stop, this fast or faster", [["", "Any"], ...LF_STOPS.map(v => [String(v), "T" + v])]], ["cov", "Covers, and up", LF_COVS], ["cf", "Close focus, up to", [["", "Any"], ...LF_CFS.map(v => [String(v), inTxt(v)])]]];
function lfOpen() {
  const p = cur(), h = houseById(p.houseId), L = lfLenses(h), bar = document.querySelector(".lf-fbar"), view = document.getElementById("view"); if (!bar || !view) return;
  const cnt = (key, fn) => L.filter(fn).length;
  const words = (k, items) => `<div class="lf-words">${items.filter(([, , n]) => n > 0).map(([v, l, n]) => `<button type="button" class="lf-w" data-act="lf-w" data-k="${k}" data-val="${esc(v)}" aria-pressed="false">${esc(l)}<small class="num" style="--lfd:${String(n).length}">${n}</small></button>`).join("")}</div>`;   // --lfd: the box keeps the width of the house total, its largest number
  const nSet = L.filter(x => x.sp.set).length, sets = [["set", "Sets and kits", nSet], ["single", "Single lenses", L.length - nSet]];
  const kinds = LF_KINDS.map(([v, l]) => [v, l, cnt(v, x => kindTest(v)(x.sp))]);
  const mounts = MOUNTS.filter(([m]) => m !== "Other").map(([m, l]) => [m, m, cnt(m, x => x.sp.mounts.includes(m)), l]);
  const bn = new Map(); for (const x of L) { const b = x.e.it.brand || "Generic"; bn.set(b, (bn.get(b) || 0) + 1); }
  const makers = [...bn.entries()].sort((a, b) => brandSort(a[0], b[0])).map(([b, n]) => [b, b, n]);
  const d = document.createElement("div"); d.id = "lfDrop"; d.className = "lf-drop"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Filter");
  const vb = view.getBoundingClientRect(), bb = bar.getBoundingClientRect();
  d.style.top = bb.bottom + "px"; d.style.left = vb.left + "px"; d.style.width = vb.width + "px";
  d.innerHTML = `<div class="lf-lensnote" hidden><span class="t"></span><button type="button" class="btn sm" data-act="lf-clearlens">Clear</button></div>` +
    LF_SCALES().map(([k, hd, items]) => `<div class="lf-sec"><h3>${k === "cov" ? `<span data-hd="cov">${hd}</span><label class="check lf-only"><input type="checkbox" id="lfOnly"><span>Only <b data-hv="cov"></b></span></label>` : `${hd} <b data-hv="${k}"></b>`}</h3><div class="lf-scale" data-k="${k}"><div class="lf-mtrack"><span class="pad"></span>${items.map(([v, l]) => `<button type="button" class="lf-mk" data-val="${esc(v)}" aria-label="${esc(l)}"><span>${esc(l)}</span><em class="num"></em><i></i></button>`).join("")}<span class="pad"></span></div><span class="lf-midx" aria-hidden="true"></span></div></div>`).join("") +
    `<div class="lf-sec"><h3>Sets</h3>${words("set", sets)}</div><div class="lf-sec"><h3>Lens type</h3>${words("kind", kinds)}</div><div class="lf-sec"><h3>Mount</h3>${words("mount", mounts)}</div><div class="lf-sec"><h3>Maker</h3>${words("brand", makers)}</div>
    <div class="lf-df"><button type="button" class="btn" data-act="lf-reset">Reset</button><button type="button" class="btn primary" data-act="lf-filter" id="lfGo"></button></div>`;
  document.body.appendChild(d);
  lfGoFit(d, L.length);
  requestAnimationFrame(() => d.classList.add("on"));
  d.querySelectorAll(".lf-mtrack").forEach(tr => lfWireScale(tr, tr.parentElement.dataset.k));
  lfPaint(); navSync && navSync();
}
/* Show's label (Ofir 28.12, via ACC Boss): "Show 294 lenses", or "Show 294" where that doesn't fit beside Reset (320px with large text);
   decided once for the house's largest count, so it doesn't switch while filtering; the whole words stay for a screen reader */
function lfGoText(go, n) { const t = `Show ${n} lens${n === 1 ? "" : "es"}`; go.innerHTML = `Show <b class="num">${n}</b><span class="lf-gow"> lens${n === 1 ? "" : "es"}</span>`; go.setAttribute("aria-label", t); }
function lfGoFit(d, max) { const go = d.querySelector("#lfGo"), df = go && go.parentElement; if (!go) return; d.classList.remove("lf-short"); lfGoText(go, max);
  d.classList.toggle("lf-short", go.getBoundingClientRect().right > df.getBoundingClientRect().right + 0.5); }
function lfClose() { const d = document.getElementById("lfDrop"); if (d) d.remove(); lfPaint(); }
/* the words' counts follow the other filters (Ofir 28.12, via ACC Boss): each word counts the lenses that pass every filter but its own section's,
   with that word chosen there, so ticking PL doesn't change EF's number; the scales count the same way (lfRefresh's count) */
const LF_WORD = { set: (v, x) => (x.sp.set ? "set" : "single") === v, kind: (v, x) => kindTest(v)(x.sp), mount: (v, x) => x.sp.mounts.includes(v), brand: (v, x) => (x.e.it.brand || "Generic") === v };
function lfWordCounts(s, L, F = L.map(x => lfFails(s, x))) { const out = {};
  for (const k of Object.keys(LF_WORD)) { const b = LF_BIT[k], base = L.filter((x, i) => !(F[i] & ~b)), m = new Map();
    if (k === "brand") for (const x of base) { const b = x.e.it.brand || "Generic"; m.set(b, (m.get(b) || 0) + 1); }
    else for (const [v] of k === "kind" ? LF_KINDS : k === "set" ? [["set"], ["single"]] : MOUNTS) m.set(v, base.filter(x => LF_WORD[k](v, x)).length);
    out[k] = m; }
  return out; }
function lfRefresh() {
  const d = document.getElementById("lfDrop"), p = cur(); if (!d || !p) return;
  const s = fin(), L = lfLenses(houseById(p.houseId)), x = lf.pv ? L.find(y => y.id === lf.pv) : null;
  const F = L.map(y => lfFails(s, y)), cand = {};   // each scale's mark counts the lenses that pass every other filter and that mark
  const count = (k, v) => { const t = { ...s }; if (k === "t") t.t = v; else if (k === "cov") t.cov = v; else { t.cfOn = v !== ""; if (v !== "") t.cfIn = +v; }
    const c = cand[k] || (cand[k] = L.filter((y, i) => !(F[i] & ~LF_BIT[k]))); return c.filter(y => lfScaleOk(k, t, y)).length; };
  const lensOn = (k, v) => !!x && (k === "t" ? v !== "" && x.sp.stop && x.sp.stop[0] <= +v + 0.05 && !LF_STOPS.some(q => q < +v && x.sp.stop[0] <= q + 0.05) : k === "cov" ? v === x.sp.cov : k === "kind" ? kindTest(v)(x.sp) : k === "mount" ? x.sp.mounts.includes(v) : k === "brand" ? (x.e.it.brand || "Generic") === v : k === "set" ? (x.sp.set ? "set" : "single") === v : false);
  const ln = d.querySelector(".lf-lensnote"); ln.hidden = !x; if (x) ln.querySelector(".t").innerHTML = `<b dir="auto">${esc(lensShortName(x.e.it, x.sp))}</b>, marked below`;
  d.querySelectorAll(".lf-scale").forEach(sc => { const k = sc.dataset.k;
    sc.querySelectorAll(".lf-mk").forEach(m => { m.querySelector("em").textContent = count(k, m.dataset.val); m.classList.toggle("lens", lensOn(k, m.dataset.val)); });
    const cv = lfCur(s, k), lab = [...sc.querySelectorAll(".lf-mk")].find(m => m.dataset.val === cv); d.querySelector(`[data-hv="${k}"]`).textContent = lab ? lab.querySelector("span").textContent : "Any";
    if (k === "cov") { const ip = d.querySelector("#lfOnly"); ip.disabled = !cv; ip.checked = !!(cv && s.covOnly); ip.closest("label").classList.toggle("off", !cv);   // Any: nothing to narrow, dimmed in its place
      if (!cv) d.querySelector('[data-hv="cov"]').textContent = "\u2014"; d.querySelector('[data-hd="cov"]').textContent = cv && s.covOnly ? "Covers, only" : "Covers, and up"; }
    const tr = sc.querySelector(".lf-mtrack"); if (!tr._drag && tr._val !== cv) lfCenter(tr, cv, false); });
  const wc = lfWordCounts(s, L, F);
  d.querySelectorAll(".lf-w").forEach(w => { const k = w.dataset.k, v = w.dataset.val, on = finList(s[k]).includes(v), n = wc[k].get(v) || 0;
    w.setAttribute("aria-pressed", String(on)); w.classList.toggle("lens", lensOn(k, v)); w.querySelector("small").textContent = n;
    w.classList.toggle("zero", !n && !on); w.disabled = !n && !on; });   // at 0: faint in its place; one already ticked stays ticked and can be unticked
  const go = d.querySelector("#lfGo"); if (go) lfGoText(go, lf.shown);
}
/* the scales read from the left (Ofir 18.12): the reading mark sits on the first mark, under the section's title; a mark is chosen by sliding it there */
const lfAt = m => m.offsetLeft;   // the track is the marks' offsetParent, its first pad is empty
function lfCenter(tr, v, smooth) { const m = [...tr.querySelectorAll(".lf-mk")].find(x => x.dataset.val === v); if (!m) return; tr._sync = true; tr._val = v;
  tr.scrollTo({ left: lfAt(m), behavior: smooth ? "smooth" : "auto" }); clearTimeout(tr._st); tr._st = setTimeout(() => { tr._sync = false; }, smooth ? 450 : 60); lfScaleLens(tr); }
function lfScaleLens(tr) { const at = tr.scrollLeft; let best = null, bd = 1e9;
  tr.querySelectorAll(".lf-mk").forEach(m => { const dd = Math.abs(lfAt(m) - at), k = Math.max(0, 1 - dd / 80), e = k * k * (3 - 2 * k), sp = m.firstElementChild;
    sp.style.transform = `scale(${(1 + 0.6 * e).toFixed(3)})`; sp.style.opacity = (0.45 + 0.55 * e).toFixed(2); m.classList.toggle("c", e > 0.85);
    m.lastElementChild.style.transform = `scaleY(${(1 + 1.1 * e).toFixed(2)})`; if (dd < bd) { bd = dd; best = m; } });
  return best; }
/* a scale: slide it, and the mark that stops under the index is the choice (a tick at each mark); tap a mark to slide it there */
function lfWireScale(tr, k) {
  let raf = 0, last = null, st = 0;
  tr.addEventListener("scroll", () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const m = lfScaleLens(tr); if (!m) return;
    if (m !== last) { if (last && !tr._sync) buzz("tick"); last = m; }
    clearTimeout(st); st = setTimeout(() => { if (tr._sync) return; tr._drag = false; const v = m.dataset.val; if (v !== lfCur(fin(), k)) { tr._val = v; lf.pv = null; lfSet(k, v); lfPaint(); lfRefocus(); } }, 150); }); }, { passive: true });
  let tx0 = 0;
  tr.addEventListener("touchstart", () => { tr._drag = true; tr._sync = false; tx0 = tr.scrollLeft; }, { passive: true });
  tr.addEventListener("touchend", () => { if (tr.scrollLeft === tx0) tr._drag = false; }, { passive: true });   // a swipe up or down that only passed over the scale
  tr.addEventListener("click", e => { const m = e.target.closest(".lf-mk"); if (m) { tr._sync = false; tr.scrollTo({ left: lfAt(m), behavior: "smooth" }); } });
  let x0 = null, s0 = 0;
  tr.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; tr._drag = true; tr._sync = false; x0 = e.clientX; s0 = tr.scrollLeft; tr.style.scrollSnapType = "none"; tr.setPointerCapture(e.pointerId); });
  tr.addEventListener("pointermove", e => { if (x0 != null) tr.scrollLeft = s0 - (e.clientX - x0); });
  const up = () => { if (x0 == null) return; x0 = null; tr.style.scrollSnapType = ""; const m = lfScaleLens(tr); if (m) tr.scrollTo({ left: lfAt(m), behavior: "smooth" }); };
  tr.addEventListener("pointerup", up); tr.addEventListener("pointercancel", up);
}
/* after a filter changes, the list goes back to the focal length on the ruler */
function lfRefocus() { if (lf.cur == null) return; lf.drive = "ruler"; lfGoList(lf.cur); setTimeout(() => { lf.drive = null; lfMag(); }, 80); }
/* ---------- a lens's full card, from below ---------- */
function lfSheet(id) {
  const p = cur(); if (!p) return; const x = lfLenses(houseById(p.houseId)).find(y => y.id === id); if (!x) return;
  const it = x.e.it, sp = x.sp, md = lensMod(it, sp), fd = frontShow(it, sp);
  const per = sp.per && md ? sp.per.map(q => ({ ...q, mod: md.per ? md.per[q.f] || "" : md.one ? modText(md) : "" })) : sp.per;
  const facts = [
    ["Focal length", sp.zoom ? `${fmtN(sp.zoom[0])}–${fmtN(sp.zoom[1])}mm zoom` : sp.zooms ? `${sp.zooms.length} zooms, ${fmtN(sp.zooms[0][0])}–${fmtN(sp.zooms[sp.zooms.length - 1][1])}mm` : sp.per ? `${lfSetN(x)} lenses, ${sp.focals.length > 1 ? `${fmtN(sp.focals[0])}–${fmtN(sp.focals[sp.focals.length - 1])}` : fmtN(sp.focals[0])}mm` : `${fmtN(sp.focals[0])}mm`, "fl"],
    ["Stop", sp.label ? sp.label + (sp.per ? (sp.zooms ? " (the kit)" : " (the set)") : "") : "", "sp"],
    ["Covers", COV_LABEL[sp.cov] || sp.cov], ["Mount", sp.mounts.filter(m => m !== "Other").join(", ")],
    ["Type", [sp.ana ? (sp.squeeze ? sp.squeeze + " anamorphic" : "Anamorphic") : "Spherical", sp.probe ? "probe" : sp.tilt ? "tilt and shift" : sp.macro ? "macro" : sp.fisheye ? "fisheye" : ""].filter(Boolean).join(", ")],
    ["Maker", it.brand || ""], ["Close focus", md ? md.one ? modText(md) : md.per ? "Lens by lens, below" : "" : ""], [fd ? fd.label : "", fd ? frontDd(fd) : ""]].filter(f => f[1] && !(sp.per && f[1] === "Lens by lens, below"));   // a set's table comes first (Ofir 28.12): no "below" lines
  const on = finCmp().includes(id), url = safeUrl(it.url), lst = !p.browse && app.lensFrom, n = lst && p.items[id] ? lineQty(p.items[id]) : 0;
  showModal(`<div class="sheet lf-sheet"><div class="lf-sh"><h3 class="plain" dir="auto">${esc(it.name)}</h3><button class="iconbtn lf-x" type="button" data-act="modal-close" aria-label="Close">${XS_ICON}</button></div>
    ${sp.per ? `<div class="f-set"><span class="f-set-h">${sp.zooms ? "Zoom by zoom" : "Lens by lens"}</span>${perTableHtml(per, null, fd)}${it.lens && it.lens.note ? `<p class="lf-snote">${esc(it.lens.note.charAt(0).toUpperCase() + it.lens.note.slice(1))}</p>` : ""}</div>` : ""}
    <dl class="lf-dl">${facts.map(([k, v, c]) => `<div><dt>${esc(k)}</dt><dd${c ? ` class="${c}"` : ""}>${esc(v)}</dd></div>`).join("")}</dl>
    ${noteOf(id) ? `<p class="inote">${esc(noteOf(id))}</p>` : ""}
    <div class="lf-acts">${url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Product page</a>` : ""}<button type="button" class="btn${lst ? "" : " primary"} f-cmp" data-act="fin-cmp" data-id="${esc(id)}" aria-pressed="${on}">Compare</button>
      ${lst ? `<button type="button" class="btn primary lf-add" data-act="lf-add" data-id="${esc(id)}">${lfAddTxt(n)}</button>` : ""}</div></div>`);
}
const XS_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
const lfAddTxt = n => `<span>${n ? `On the list · <b class="num">${n}</b> · Add another` : "Add to the list"}</span>`;
