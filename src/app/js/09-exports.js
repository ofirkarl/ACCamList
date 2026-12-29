/* ---------- exports ---------- */
/* the document's top block, as in the user's own Word list: production line (large), crew line, then dates.
   Each line is label/value pairs (labels bold) or plain text. The rental house is not printed. */
function headerParts(p) {
  const days = shootDays(p), L = [];
  const seg = (lbl, v) => v ? [{ lbl, v }] : [];
  const a = [...seg("Production", p.name), ...seg("Production company", p.company)];
  if (a.length) L.push({ big: true, segs: a });
  const b = [...seg("DP", p.dp), ...seg("1st AC", p.ac && p.ac + (p.acPhone ? " " + p.acPhone : ""))];
  if (b.length) L.push({ segs: b });
  if (p.prep) L.push({ plain: `- Prep: ${fmtDoc(p.prep)}` });
  if (p.shootStart) {
    const range = shootWhenText(p.shootStart, p.shootEnd, p.shootDays && !Object.keys(p.days || {}).length ? null : p.days || {}, fmtDoc).replace(" – ", "–");
    L.push({ plain: `- Shoot: ${range}${days ? ` // ${days} shoot day${days === 1 ? "" : "s"} total` : ""}` });
  }
  if (unitLine(p)) L.push({ plain: unitLine(p) });
  return L;
}
const headerLines = p => headerParts(p).map(l => l.plain || l.segs.map(s => `${s.lbl}: ${s.v}`).join(" // "));
/* colors from the user's Word list: peach header block, green labels for camera/lens/support, blue for the rest */
const DOC_HEAD_FILL = "FBE4D5";
const secFill = id => ["camera", "lens", "support"].includes(id) ? "C5E0B3" : "DEEAF6";
/* one exported row per line; a wireless video line counts sets, with its transmitters and receivers as sub-items under it */
const skuOn = () => true;   // a list for Utopia always goes with its SKUs, no switch to take them off (Ofir 20.12)
/* a set's SKUs in little room: what they share once, then each one's own end ("FIL-N53, FIL-N56, FIL-N59" -> "FIL-N5 3/6/9"),
   so the SKU column is no taller than the set's two lines */
function skuPack(list) {
  if (list.length < 2) return list.join("");
  let pre = list[0]; for (const k of list) while (pre && !k.startsWith(pre)) pre = pre.slice(0, -1);
  while (pre && list.some(k => k.length === pre.length)) pre = pre.slice(0, -1);
  return pre.length >= 3 ? `${pre}\u00a0${list.map(k => k.slice(pre.length)).join("/")}` : list.join(", ");
}
/* Display in the final list (option C, Ofir 21.12): monitors, then wireless video, then cables & distribution (cables, splitters,
   converters), each group under a small grey label when the section has more than one; what fits none of the three comes last, under a
   thin hairline and no label. A catalog item goes by its subcategory (the same ids in every house); a line typed in, or an item moved
   here from another category, by its name. */
const DISP_GROUPS = ["Monitors", "Wireless video", "Cables & distribution"];
function dispGroup(id, l) {
  const e = ITEM.get(id), s = e && e.s && e.s.id, n = String((l && l.name) || (e && e.it.name) || "").toLowerCase();
  // a monitor's or a link's accessory, or a projector, that a house files with the monitors or the wireless: with the rest
  const acc = /\b(cage|holder|arm|plate|module|loupe|eyepiece|bracket|sun ?hood)\b|(?<!\bv[ -]?)\bmount\b|projector/.test(n) || (/\bz-?finder\b/.test(n) && !/\bevf\b/.test(n));   // a Z-Finder is a loupe; the Z-Finder EVF is a viewfinder
  if (s === "monitors") return acc ? 3 : 0;
  if (s === "wireless_video") return acc ? 3 : 1;
  if (s === "video_distribution") return 2;
  if (/\b(monitors?|evf|viewfinder|on-?board)\b/.test(n) && !/\b(mount|holder|bracket|arm|cage|stand|cable|plate|clamp|hood|sunhood|batter(y|ies)|adapter|charger)\b/.test(n)) return 0;
  if (/\b(wireless|transmitters?|receivers?|tx|rx|bolt|hollyland|cine ?eye|vaxis|cosmo|mars)\b/.test(n) && !/\b(fib(er|re)|extender|cable|duplex)\b/.test(n)) return 1;
  if (/\b(cables?|converters?|splitters?|distribution|switchers?|extenders?|jumpers?|capture|decimator|router|fib(er|re)|bnc|hdmi|sdi|scaler)\b/.test(n)) return 2;
  return 3;
}
const isDisplaySec = sid => sid === "display" || /^display$/i.test(String(secName(sid) || "").trim());
function secRows(sid, entries) {   // a section's rows for the list; Display's grouped, the first row of each group carrying its label
  if (!isDisplaySec(sid)) return entries.flatMap(([id, l]) => exportRows(id, l));
  const g = entries.map(([id, l], i) => ({ id, l, i, g: dispGroup(id, l) })).sort((a, b) => a.g - b.g || a.i - b.i);
  const many = new Set(g.map(x => x.g)).size > 1;
  return g.flatMap(x => exportRows(x.id, x.l).map(r => ({ ...r, grp: x.g }))).map((r, i, a) => !many || (i && a[i - 1].grp === r.grp) ? r : r.grp === 3 ? { ...r, hr: true } : { ...r, gl: DISP_GROUPS[r.grp] });
}
/* an ND set with its filters chosen, written as the trade writes it (Ofir 21.12): "Tiffen NDF 4X5.6 – 0.3, 0.6", not "… Set (0.3, 0.6)";
   a line renamed by hand keeps its name, and the filters after it */
const ndLineName = (e, nd) => e && e.it.ndset && (nd || []).length ? `${String(e.it.name).replace(/\s+set$/i, "")} – ${nd.join(", ")}` : "";
function exportRows(id, l) {
  const e = ITEM.get(id);
  const extra = [], ndName = (!l.name || l.name === e?.it.name || l.name === l.orig) ? ndLineName(e, l.nd) : "";
  if (l.note) extra.push(l.note);
  if (e && e.it.lens && e.it.lens.set && e.it.lens.focals) extra.push(e.it.lens.focals);
  if ((l.nd || []).length && !ndName) extra.unshift(l.nd.join(", "));
  const kids = (l.children || []).map(c => `${c.qty ? c.qty + "x " : ""}${c.name}`);
  const ndSku = e && e.it.ndset && (l.nd || []).length ? skuPack(e.it.ndset.filter(x => l.nd.includes(x.d) && x.sku).map(x => x.sku)) : "";
  const base = { extra, kids, sku: l.sku || ndSku || (e && e.it.sku) || "", l };
  // whole sets: just the sets. A set broken up: how many of each, on one line ("2x TX · 3x RX")
  if (l.tx !== undefined) return [{ ...base, kids: [wlBal(l) ? "" : [l.tx ? `${l.tx}x TX` : "", l.rx ? `${l.rx}x RX` : ""].filter(Boolean).join(" · "), ...kids].filter(Boolean), qty: wlBal(l) ? lineQty(l) : "", name: l.name }];   // a broken set has no count of sets: its TX and RX say it
  return [{ ...base, qty: l.qty, name: ndName || l.name }];
}
function listText(p, o = {}) {
  const by = linesBySection(p);
  const out = [docTitle(p).toUpperCase() + (o.noVer ? "" : ` · VERSION ${docVer(p)} · ${verStamp()}`), ...headerLines(p), ""];
  for (const s of allSections(p)) {
    if (!by[s.id].length) continue;
    out.push(secName(s.id).toUpperCase());
    for (const [id, l] of by[s.id]) for (const r of exportRows(id, l)) {
      out.push(`${r.qty === "" ? "" : r.qty + "x "}${r.name}${skuOn() && r.sku ? ` [${r.sku}]` : ""}${r.extra.length ? ` (${r.extra.join("; ")})` : ""}`);
      for (const k of r.kids) out.push(`   - ${k}`);
    }
    out.push("");
  }
  if (p.notes) out.push("NOTES", p.notes, "");
  return out.join("\n").trim() + "\n";
}
function csvText(p) {
  const q = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const by = linesBySection(p), rows = [["Section", "Qty", "Item", "Note", "Sub-items", "SKU", "Brand", "Catalog category", "Catalog subcategory"]];
  for (const s of allSections(p)) for (const [id, l] of by[s.id]) for (const r of exportRows(id, l))
    rows.push([secName(s.id), r.qty, r.name, r.extra.join("; "), r.kids.join("; "), r.sku, l.brand || "", l.cat || "", l.sub || ""]);
  return "﻿" + rows.map(r => r.map(q).join(",")).join("\r\n") + "\r\n";
}
function fileBase(p) { const pr = docPair(p); if (pr && pr.length > 1) return fileBase0(pr[0]).replace(/ Main Unit(?= |$)/, " Main + 2nd Unit"); if (pr) return fileBase0({ ...p, camKey: "ALL" }); return fileBase0(p); }
function fileBase0(p) { return ("Camera list - " + (p.name || "production") + (unitLine(p) ? " " + unitLine(p) : "") + (p.shootStart ? " " + fmtDoc(p.shootStart).replace(/\./g, "-") : "") + " v" + docVer(p)).replace(/[\\/:*?"<>|]+/g, " ").trim(); }

/* ----- the clean layout (default), after the camlist look: the production's name with "Camera List" across from it on every page,
   a short block of details, then each section between two thin rules: "2 x" and the item in bold, its sub-items and notes under it,
   the SKU in its own column on the right ----- */
const layoutOf = () => app.settings.exportLayout === "table" ? "table" : "clean";
/* the list's version: one more each time a changed list is saved (Word, PDF or Send); saving the same list again keeps its number */
function docSigOf(p) {
  const o = otherUnit(p), t = JSON.stringify([listText(p, { noVer: true }), p.notesBold, p.notesSize, p.notesRich || 0, o && p.mainOf ? [o.dp, acText(o), o.prep, o.shootStart, o.shootEnd] : 0]);
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
  return String(h >>> 0);
}
const docVer = p => p.camKey && p.camKey !== camActive(p) ? (posInt(p.docVer) || 1) : p.docSig && p.docSig === docSigOf(p) ? (posInt(p.docVer) || 1) : posInt(p.docVer) + 1;
function commitVer(p) { statCount("exports"); const sig = docSigOf(p); if (p.docSig !== sig) { p.docVer = docVer(p); p.docSig = sig; touch(p); } }
/* the title at the top of the list ("Camera List", or the one set in Settings) */
const docTitle = p => String((p && p.docTitle) || app.settings.docTitle || "Camera List").slice(0, 60);
const CLEAN_FONT = "Futura, 'Century Gothic', 'Avenir Next', 'IBM Plex Sans', Arial, Helvetica, sans-serif";
/* a details value as its lines: Shoot's dates on one, its count of shoot days on the next (Ofir, 24.11: long runs of dates pushed a column off the page) */
const kvLines = r => { const m = r.k === "Shoot" && /^(.*) · (\d+ shoot days?)$/.exec(r.v); return m ? [m[1].replace(/ ?– ?/g, x => "\u2060" + x.replace(/ /g, "\u00a0") + "\u2060"), m[2]] : [r.v]; };   // a run of days never breaks at its dash
function shootRangeText(p) {
  if (!p.shootStart) return "";
  const days = shootDays(p), range = shootWhenText(p.shootStart, p.shootEnd, p.shootDays && !Object.keys(p.days || {}).length ? null : p.days || {}, fmtDoc);
  return range + (days ? ` · ${days} shoot day${days === 1 ? "" : "s"}` : "");
}
/* the details block, one centered line each. With a 2nd Unit, both units' camera crew, each role by unit:
   DP Main Unit, DP 2nd Unit, 1st AC Main Unit, 1st AC 2nd Unit; this list's unit reads in full, the other one quieter.
   Then the unit, then the notes. The rental house is not printed. */
const acText = p => p ? [p.ac, p.acPhone].filter(Boolean).join("  ") : "";
const KV_GAP = 22;   // the least room between a detail's title and its value
function infoRows(p) {
  const o = otherUnit(p);
  if (!o || !p.mainOf) return [{ k: "Production company", v: p.company }, { k: "DP", v: p.dp }, { k: "1st AC", v: acText(p) }, { k: "Prep", v: p.prep ? fmtDoc(p.prep) : "" }, { k: "Shoot", v: shootRangeText(p) }].filter(r => r.v);
  const sameDates = (o.prep || "") === (p.prep || "") && shootRangeText(o) === shootRangeText(p);
  return [{ k: "Production company", v: p.company }, ...(sameDates ? [{ k: "Prep", v: p.prep ? fmtDoc(p.prep) : "" }, { k: "Shoot", v: shootRangeText(p) }] : [])].filter(r => r.v);
}
/* with a 2nd Unit: each unit's crew in its own column, 2nd Unit on the left and Main Unit on the right. This list's unit reads in full, the other quieter.
   Each column also has its unit's dates when the two units' dates differ. */
function crewCols(p) {
  const o = otherUnit(p); if (!o || !p.mainOf) return null;  // only the 2nd Unit's list shows both crews
  const m = p.mainOf ? o : p, q = p.mainOf ? p : o;
  const sameDates = (o.prep || "") === (p.prep || "") && shootRangeText(o) === shootRangeText(p);
  const col = (x, name) => ({ name, dim: x !== p, rows: [{ k: "DP", v: x.dp }, { k: "1st AC", v: acText(x) }, ...(sameDates ? [] : [{ k: "Prep", v: x.prep ? fmtDoc(x.prep) : "" }, { k: "Shoot", v: shootRangeText(x) }])].filter(r => r.v) });
  return [col(q, "2nd Unit"), col(m, "Main Unit")];
}
const unitLine = p => [otherUnit(p) ? (p.mainOf ? "2nd Unit" : "Main Unit") : "", p.camKey === "ALL" ? "Cameras " + camKeys(p).join(" + ") : multicam(p) ? "Camera " + (p.camKey || camActive(p)) : ""].filter(Boolean).join(" · ");
const hasHebrew = t => /[\u0590-\u05FF]/.test(String(t || ""));
/* a note that starts in Hebrew reads right to left (Ofir 21.12: "(נעול עם תומך PL) מתאם עדשות" came out of order): its words keep their
   order, its brackets and stops their side; it stays where it is, under its item on the left */
const heFirst = t => /^[^A-Za-z\u0590-\u05FF]*[\u0590-\u05FF]/.test(String(t || ""));
// a mixed line for Word: the English words in runs of their own, the Hebrew (with what's between) right to left
const wHe = t => heFirst(t) ? "\u202B" + t + "\u202C" : t;   // Word: the note's order right to left, the paragraph where it was
const wMix = (t, run) => hasHebrew(t) ? String(t).split(/([A-Za-z][A-Za-z0-9.\/'’+×-]*(?:[ ]+[A-Za-z0-9][A-Za-z0-9.\/'’+×-]*)*)/).filter(x => x !== "").map(run).join("") : run(String(t));
/* when the file is saved: "5.11.26 · 23:40" */
function verStamp(d = new Date()) { const two = n => String(n).padStart(2, "0"); return `${d.getDate()}.${d.getMonth() + 1}.${String(d.getFullYear()).slice(2)} · ${two(d.getHours())}:${two(d.getMinutes())}`; }
/* in the title of every page: "Generated by" and the app's logo (its camera, its name, the color bars under the name) on the left,
   the user's own logo (one for all lists) on the right */
const APP_CAM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="88 66 344 280"><g transform="translate(0 -19)"><defs><linearGradient id="rb" gradientUnits="userSpaceOnUse" x1="96" x2="432" y1="0" y2="0"><stop offset="0.00000" stop-color="#e5484d"/><stop offset="0.16667" stop-color="#e5484d"/><stop offset="0.16667" stop-color="#f5a524"/><stop offset="0.33333" stop-color="#f5a524"/><stop offset="0.33333" stop-color="#22b45e"/><stop offset="0.50000" stop-color="#22b45e"/><stop offset="0.50000" stop-color="#1e9be8"/><stop offset="0.66667" stop-color="#1e9be8"/><stop offset="0.66667" stop-color="#6d5df6"/><stop offset="0.83333" stop-color="#6d5df6"/><stop offset="0.83333" stop-color="#d946ef"/><stop offset="1.00000" stop-color="#d946ef"/></linearGradient></defs><g transform="translate(-8 0)"><g stroke="url(#rb)" stroke-width="20" fill="url(#rb)"><circle cx="184" cy="150" r="55"/><circle cx="292" cy="150" r="55"/><rect x="106" y="214" width="248" height="138" rx="22"/><path d="M330 258 h24 l68 -38 v126 l-68 -38 h-24z" stroke-linejoin="round"/></g><g fill="#f3ecdf"><circle cx="184" cy="150" r="55"/><circle cx="292" cy="150" r="55"/><rect x="106" y="214" width="248" height="138" rx="22"/><path d="M330 258 h24 l68 -38 v126 l-68 -38 h-24z" stroke-linejoin="round"/></g><circle cx="184.0" cy="124.2" r="13.2" fill="#1b1b22"/><circle cx="206.4" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="161.6" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="184" cy="150" r="7" fill="#1b1b22"/><circle cx="292.0" cy="124.2" r="13.2" fill="#1b1b22"/><circle cx="314.4" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="269.6" cy="162.9" r="13.2" fill="#1b1b22"/><circle cx="292" cy="150" r="7" fill="#1b1b22"/><path d="M136 240 l9 9 l17 -19" fill="none" stroke="#1b1b22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="178" y="238" width="136" height="12" rx="6" fill="#1b1b22"/><path d="M136 276 l9 9 l17 -19" fill="none" stroke="#1b1b22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="178" y="274" width="104" height="12" rx="6" fill="#1b1b22"/><path d="M136 312 l9 9 l17 -19" fill="none" stroke="#1b1b22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="178" y="310" width="120" height="12" rx="6" fill="#1b1b22"/></g></g></svg>`;
const CREDIT_H = 14;   // its height on the page (px of the 794-px page)
/* the credit prints in black and white: each of the logo's colors as its own grey */
const toGrey = hex => { const n = parseInt(hex.slice(1), 16), v = Math.round(.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)), g = v.toString(16).padStart(2, "0"); return "#" + g + g + g; };
const APP_CAM_BW = APP_CAM_SVG.replace(/#[0-9a-f]{6}/gi, toGrey);
const APP_CAM_URL = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(APP_CAM_BW);
const CREDIT_BARS = "linear-gradient(90deg," + ["#e5484d", "#f5a524", "#22b45e", "#1e9be8", "#6d5df6", "#d946ef"].map((c, i) => `${toGrey(c)} 0 ${((i + 1) * 100 / 6).toFixed(2)}%`).join(",") + ")";
const creditHtml = () => `<span style="display:inline-grid;justify-items:center;gap:4px;font-size:8.5px;line-height:1;color:#8a8a8a;white-space:nowrap">Generated by<span style="font:700 10px/1 Rubik,${CLEAN_FONT};color:#1b1b22;padding-bottom:2.5px;background:${CREDIT_BARS} left bottom/100% 1.3px no-repeat">AC CamList</span><img src="${APP_CAM_URL}" alt="" style="height:${CREDIT_H}px;width:${Math.round(CREDIT_H * 344 / 280)}px;margin-top:1px"></span>`;
const docLogo = () => { const l = app.settings.docLogo; return l && typeof l.data === "string" && /^data:image\/(png|jpeg);base64,/.test(l.data) && l.w > 0 && l.h > 0 ? l : null; };
/* the logo can be left off one list's document (a checkbox in the preview), and stays for the others: kept on the main production */
const logoShown = p => { const m = mainOf(p || cur()); return !(m && m.logoOff); };
const docLogoFor = p => logoShown(p) ? docLogo() : null;
const LOGO_H = 40, LOGO_W = 150;   // the user's logo at most, in the title (px of the 794-px page)
const logoSize = l => { const k = Math.min(LOGO_H / l.h, LOGO_W / l.w); return { w: Math.round(l.w * k), h: Math.round(l.h * k) }; };
/* where the logo sits on every page, and how big: moved and sized freely in the preview (px of the 794×1123 page). At first, top right */
const logoOpacity = (l = docLogo()) => { const o = +(l && l.pos && l.pos.op); return o >= .05 && o <= 1 ? o : 1; };
const logoBehind = () => false;   // the logo always sits in front of the text (the Front/Behind choice was taken out)
const logoLocked = (l = docLogo()) => !!(l && l.pos && l.pos.lock);   // set in place: no frame, no corners, not moved by a touch
const LOCK_ICON = on => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="${on ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V7a4 4 0 0 1 7.5-1.9"}"/></svg>`;
/* the logo as a picture with its see-through-ness made in */
function logoFaded(l, op) {
  return new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.globalAlpha = op; x.drawImage(im, 0, 0); res({ im, url: op < 1 ? c.toDataURL("image/png") : l.data }); }; im.onerror = () => res(null); im.src = l.data; });
}
function logoBox(l = docLogo()) {
  if (!l) return null;
  const r = l.w / l.h, d = logoSize(l), pos = l.pos || { x: 794 - 56 - d.w, y: 76, h: d.h };
  const h = Math.min(Math.max(pos.h || d.h, 12), 400, 760 / r), w = h * r;
  return { x: Math.min(Math.max(pos.x, 0), 794 - w), y: Math.min(Math.max(pos.y, 0), 1123 - h), w, h };
}
/* a picked logo: made at most 600×240, keeping its see-through parts */
function readLogo(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = () => rej(new Error("read"));
    r.onload = () => { const im = new Image(); im.onerror = () => rej(new Error("image")); im.onload = () => {
      const k = Math.min(1, 600 / im.naturalWidth, 240 / im.naturalHeight), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(im, 0, 0, w, h);
      let data = c.toDataURL("image/png");
      if (data.length > 180000) { const c2 = document.createElement("canvas"); c2.width = w; c2.height = h; const x = c2.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(c, 0, 0); data = c2.toDataURL("image/jpeg", .88); }
      res({ data, w, h });
    }; im.src = r.result; };
    r.readAsDataURL(file);
  });
}
const PG_BOTTOM = 70;   // the clean pages' bottom margin: room for "Generated by" in the middle of it
let CREDIT = null;
function creditImage() {
  if (CREDIT) return CREDIT;
  return CREDIT = (async () => {
    try { await document.fonts.load("700 48px Rubik"); } catch (e) {}
    const cam = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = APP_CAM_URL; });
    const S = 4, H = CREDIT_H * S, c = document.createElement("canvas"), x = c.getContext("2d");
    const gen = "Generated by", fGen = `400 ${9 * S}px ${CLEAN_FONT}`, fName = `700 ${12 * S}px Rubik, ${CLEAN_FONT}`;
    x.font = fGen; const wg = x.measureText(gen).width; x.font = fName; const wn = x.measureText("AC CamList").width;
    const camW = Math.round(H * 344 / 280);   // stacked, centered on each other (the block itself sits at the left): "Generated by", the name with its color bars, the camera
    const W = Math.ceil(Math.max(wg, wn, camW) + 2), yName = 11.5 * S + 9.5 * S, yBar = yName + 2.5 * S, yCam = yBar + 1.3 * S + 5 * S;
    c.width = W; c.height = Math.ceil(yCam + H);
    x.textBaseline = "alphabetic"; x.textAlign = "center";
    x.font = fGen; x.fillStyle = "#8a8a8a"; x.fillText(gen, W / 2, 8.5 * S);
    x.font = fName; x.fillStyle = "#1b1b22"; x.fillText("AC CamList", W / 2, yName);
    const bars = ["#e5484d", "#f5a524", "#22b45e", "#1e9be8", "#6d5df6", "#d946ef"], bw = wn / 6, tx = (W - wn) / 2;   // the color bars under the name, as in the logo
    bars.forEach((b, i) => { x.fillStyle = toGrey(b); x.fillRect(tx + i * bw, yBar, bw + .5, 1.3 * S); });
    if (cam) x.drawImage(cam, (W - camW) / 2, yCam, camW, H);
    const data = c.toDataURL("image/png");
    const img = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = data; });
    return { data, img, w: c.width / S, h: c.height / S };
  })();
}
function cleanTitleHtml(p, page, stamp = verStamp()) {
  const unit = unitLine(p);
  return `<div style="font-family:${CLEAN_FONT};color:#111">
    <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:16px">
      <div style="text-align:left;font-size:10.5px;line-height:1.45;color:#8a8a8a;white-space:nowrap">${esc(stamp)}<br>Version ${docVer(p)}${page ? `<br>${esc(page)}` : ""}</div>
      <div style="font-size:18px;line-height:1.2;white-space:nowrap;text-align:center">${esc(docTitle(p))}</div>
      <div></div></div>
    <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;margin-top:6px">
      <div></div>
      <div style="text-align:center"><div style="font-size:25px;line-height:1.15;font-weight:700"><bdi>${esc(p.name || "Production")}</bdi></div>${unit ? `<div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-top:3px">${esc(unit)}</div>` : ""}</div>
      <div></div></div></div>`;
}
/* how the sections sit on the page: one under another, Media beside Camera and Lens, or two columns (the Camera List's left and
   right sections) */
const docCols = () => ["media", "two"].includes(app.settings.docCols) ? app.settings.docCols : "one";
function docArrange(parts, one, band, plan) {   // one(part): a section across the page; band(left parts, right parts): side by side
  const mode = docCols(), out = [];
  if (mode === "two") {
    const seq = [...parts.filter(x => x.col !== "R"), ...parts.filter(x => x.col === "R")];
    if (plan === "measure") return [band(seq, [])];
    // as a newspaper (Ofir, 23.11): each page fills its left column, then its right one, a section never cut; the last page's
    // sections shared out so both columns end about level. A plan from the page's measures; without one, the sections side by side
    if (plan && plan.length) { const by = new Map(parts.map(x => [x.id, x])), pick = ids => ids.map(i => by.get(i)).filter(Boolean); return plan.map(pg => band(pick(pg.L), pick(pg.R))); }
    const L = parts.filter(x => x.col !== "R"), R = parts.filter(x => x.col === "R"); return L.length && R.length ? [band(L, R)] : parts.map(one);
  }
  if (mode === "media") {
    // the Word layout's sections, or a list made by its house's categories (c:camera, c:lenses, c:media; Ofir 21.12: 2 looked like 1 there)
    const top = parts.filter(x => ["camera", "lens", "c:camera", "c:lenses"].includes(x.id)), med = parts.filter(x => x.id === "media" || x.id === "c:media");
    if (top.length && med.length) {
      let placed = false;
      for (const x of parts) {
        if (top.includes(x) || med.includes(x)) { if (!placed) { out.push(band(top, med)); placed = true; } continue; }
        out.push(one(x));
      }
      return out;
    }
  }
  return parts.map(one);
}
function exportHtmlClean(p, o = {}) {
  const by = linesBySection(p), sku = skuOn();
  const parts = [];
  for (const s of allSections(p)) {
    const rows = secRows(s.id, by[s.id]);
    if (!rows.length) continue;
    parts.push({ id: s.id, col: s.column, html: `<div class="cl-sec" data-sec="${esc(s.id)}"><div class="cl-sh">${esc(secName(s.id))}</div>` + rows.map(r => `<div class="cl-r${r.gl ? " cl-g" : ""}${r.hr ? " cl-hr" : ""}" data-break>${r.gl ? `<div class="cl-gl">${esc(r.gl)}</div>` : ""}<span class="cl-q">${r.qty === "" ? "" : r.qty + " x"}</span><div class="cl-n"><b>${esc(r.name)}</b>${r.kids.map(t => `<div class="cl-k" dir="auto">${esc(t)}</div>`).join("")}${r.extra.map(t => `<div class="cl-x" dir="auto">${esc(t)}</div>`).join("")}</div>${sku ? `<span class="cl-s">${esc(r.sku).replace(/\//g, "/<wbr>")}</span>` : ""}</div>`).join("") + `</div>` });
  }
  const body = docArrange(parts, x => x.html, (L, R) => `<div class="cl-band"><div>${L.map(x => x.html).join("")}</div><div>${R.map(x => x.html).join("")}</div></div>`, o.measure ? "measure" : docCols() === "two" ? flowPlan(p) : null).join("");
  const info = infoRows(p), cols = crewCols(p);
  const line = r => `<div class="cl-i"><b>${esc(r.k)}:</b> <bdi>${esc(r.v)}</bdi></div>`;
  /* the details as a small table (Ofir, 24.11): the titles in a column at the left, the values held to the right, the table as narrow
     as its longest title and value with a fixed gap between them, in the middle */
  const kv = rows => rows.length ? `<div class="cl-kv">${rows.map(r => `<b>${esc(r.k)}</b><span class="v">${kvLines(r).map(t => `<bdi>${esc(t)}</bdi>`).join("<br>")}</span>`).join("")}</div>` : "";
  const coRow = cols ? info.filter(r => r.k === "Production company") : [], rest = cols ? info.filter(r => r.k !== "Production company") : info;
  const tee = !!cols && !rest.length && !p.notes;   // the crews end the details: their divider meets the rule (Ofir, 24.11)
  const infoHtml = info.length || cols || p.notes ? `<div class="cl-inf${tee ? " cl-tee" : ""}" data-break>${coRow.map(line).join("")}
      ${cols ? `<div class="cl-crew">${cols.map(c => `<div class="cl-col${c.dim ? " cl-dim" : ""}"><div class="cl-ch">${esc(c.name)}</div>${kv(c.rows)}</div>`).join("")}</div>` : ""}
      ${kv(rest)}
      ${p.notes ? `<div class="cl-i cl-notes">${ntHtml(ntModel(p), true, NT_PX.m)}</div>` : ""}</div><div class="cl-rule"></div>` : "";
  return `<div class="cl${docCols() === "two" ? " cl-two" : ""}" style="width:794px;box-sizing:border-box;padding:0 56px;background:#fff">
    <style>.cl{color:#111;font-family:${CLEAN_FONT};font-size:11.5px;line-height:1.3}.cl .cl-inf{margin:14px 0 0;text-align:center}.cl .cl-i{font-size:11px;line-height:1.4;color:#111}.cl .cl-i b{font-weight:700}.cl .cl-dim{color:#9a9a9a}.cl .cl-dim b{font-weight:600}.cl .cl-crew{display:grid;grid-template-columns:1fr 1fr;margin:6px auto 4px}.cl .cl-col{padding:2px 14px}.cl .cl-col+.cl-col{border-left:1px solid #ccc}.cl .cl-kv{display:grid;grid-template-columns:max-content max-content;column-gap:${KV_GAP}px;row-gap:1px;width:max-content;max-width:100%;margin:4px auto 0;text-align:left;font-size:11px;line-height:1.4}.cl .cl-kv .v{text-align:right}.cl .cl-col .cl-kv{margin-top:2px}.cl .cl-rule{border-top:2px solid #111;margin:10px 0 0}.cl .cl-rule+.cl-sec>.cl-sh,.cl .cl-rule+.cl-band>div>.cl-sec:first-child>.cl-sh{border-top:0;margin-top:0}.cl .cl-tee .cl-crew{margin-bottom:0}.cl .cl-tee .cl-col{padding-bottom:10px}.cl .cl-tee .cl-col+.cl-col{border-left-color:#111}.cl .cl-tee+.cl-rule{margin-top:0}.cl .cl-ch{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-bottom:2px}.cl .cl-dim .cl-i{color:#9a9a9a}.cl .cl-notes{white-space:pre-wrap;margin-top:5px;unicode-bidi:plaintext}.cl .cl-sh{border-top:1px solid #111;border-bottom:1px solid #111;margin-top:13px;padding:4px 0 3px;font-weight:700;font-size:11px}.cl .cl-r{display:flex;padding-top:4px}.cl .cl-r.cl-g{flex-wrap:wrap}.cl .cl-gl{flex:0 0 100%;margin:4px 0 1px;font-size:8.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8a}.cl .cl-sh+.cl-r.cl-g .cl-gl{margin-top:0}.cl .cl-r.cl-hr{margin-top:6px;border-top:1px solid #dcdcdc;padding-top:6px}.cl .cl-q{width:38px;flex:none;font-weight:700;white-space:nowrap}.cl .cl-n{flex:1;min-width:0;font-size:11.5px}.cl .cl-n b{font-weight:700}.cl .cl-k{font-size:10.5px;padding-top:0}.cl .cl-x{font-size:10.5px;font-style:italic;color:#555;padding-top:0}.cl .cl-x,.cl .cl-k{text-align:left}.cl .cl-s{flex:none;width:96px;padding-left:10px;text-align:right;color:#777;font-size:10px;font-family:'Courier New',monospace;padding-top:2px;overflow-wrap:anywhere}.cl .cl-nt{margin-top:12px;border-top:1px solid #111;padding-top:6px}.cl .cl-band{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:26px;align-items:start}.cl .cl-band .cl-s{width:64px;font-size:9px}.cl .cl-band .cl-q{width:30px}.cl.cl-two .cl-sh{margin-top:9px;padding:3px 0 2px}.cl.cl-two .cl-r{padding-top:2px}.cl.cl-two .cl-inf{margin-top:8px}</style>
    ${o.pdf ? "" : `<div style="padding-top:4px">${cleanTitleHtml(p)}</div>`}
    ${infoHtml}
    ${body}
    ${o.pdf ? "" : `<div data-break class="cl-credit" style="margin-top:28px;text-align:center">${creditHtml()}</div>`}
    <div style="height:8px"></div>
  </div>`;
}
const exportHtml = (p, o) => layoutOf() === "table" ? exportHtmlTable(p) : exportHtmlClean(p, o);
/* Word, clean: the same, with the title line as the page header ("Mizrahi (1 out of 3)" … "Camera List") */
const xmlEsc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const wRun = (t, o = {}) => `<w:r><w:rPr>${o.b ? "<w:b/><w:bCs/>" : ""}${o.i ? "<w:i/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}${o.mono ? '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>' : ""}${o.caps ? "<w:caps/>" : ""}<w:sz w:val="${o.sz || 20}"/><w:szCs w:val="${o.sz || 20}"/>${hasHebrew(t) ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>`;
const W_TEXT = 9638;
/* a picture in a line of Word (sizes in px of the 794-px page) */
function wPic(rid, id, w, h, name, at, op = 1, behind = false) {   // at {x, y}: placed on the page there, over nothing (not in the line)
  const cx = Math.round(w * 7560000 / 794), cy = Math.round(h * 7560000 / 794), E = v => Math.round(v * 7560000 / 794);
  const pic = `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="pic${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}">${op < 1 ? `<a:alphaModFix amt="${Math.round(op * 100000)}"/>` : ""}</a:blip><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
  if (at) return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="2" behindDoc="${behind ? 1 : 0}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${E(at.x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${E(at.y)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${name}" descr="${name}"/><wp:cNvGraphicFramePr/>${pic}</wp:anchor></w:drawing></w:r>`;
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${id}" name="${name}" descr="${name}"/><wp:cNvGraphicFramePr/>${pic}</wp:inline></w:drawing></w:r>`;
}
/* the title lines: "Camera List" in the middle; the version, the save time and the page in gray at the left; the production; its unit.
   In Word they're the header of the pages after the first (Word shows a header grayed while you write), and the first page's own
   first lines, so there the title is black (Ofir, 24.11) */
function docxTitleParas(p, logoXml = "") {
  const fld = code => `<w:fldSimple w:instr="${code}"><w:r><w:rPr><w:color w:val="8A8A8A"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`;
  const unit = unitLine(p), gray = { sz: 16, color: "8A8A8A" };
  const P = (runs, jc, after = 0) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${after}" w:line="240" w:lineRule="auto"/>${jc ? `<w:jc w:val="${jc}"/>` : ""}</w:pPr>${runs}</w:p>`;
  const L = Math.round(W_TEXT / 4), C = W_TEXT - 2 * L, nb = ["top", "left", "bottom", "right", "insideH", "insideV"].map(v => `<w:${v} w:val="nil"/>`).join("");
  const cell = (w, inner) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${inner}</w:tc>`;
  // the date, then the version, then the page: three lines with nothing between them (Ofir, 24.11)
  const left = P(wRun("\u200E" + verStamp() + "\u200E", gray)) + P(wRun("Version " + docVer(p), gray)) + P(wRun("Page ", gray) + fld("PAGE") + wRun(" of ", gray) + fld("SECTIONPAGES"));
  const mid = P(wRun(docTitle(p), { sz: 28 }), "center") + P(wRun(p.name || "Production", { b: true, sz: 36 }), "center", unit ? 0 : 120) + (unit ? P(wRun(unit, { b: true, caps: true, sz: 17 }), "center", 120) : "");
  return (logoXml ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${logoXml}</w:p>` : "")
    + `<w:tbl><w:tblPr><w:tblW w:w="${W_TEXT}" w:type="dxa"/><w:tblBorders>${nb}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${L}"/><w:gridCol w:w="${C}"/><w:gridCol w:w="${L}"/></w:tblGrid><w:tr>${cell(L, left)}${cell(C, mid)}${cell(L, P(""))}</w:tr></w:tbl>`
    + P("");   // (a table can't end a header, and it keeps the next table apart)
}
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
function docxHeaderClean(p, media = {}) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W_NS}>${docxTitleParas(p, media.logo ? wPic("rIdLogo", 1, media.logo.w, media.logo.h, "Logo", media.logo, 1, false) : "")}</w:hdr>`;
}
function docxXmlClean(p) {
  const by = linesBySection(p), sku = skuOn();
  const para = (runs, o = {}) => `<w:p><w:pPr>${o.keep ? "<w:keepNext/>" : ""}${o.bdr ? `<w:pBdr><w:top w:val="single" w:sz="6" w:space="2" w:color="111111"/><w:bottom w:val="single" w:sz="6" w:space="2" w:color="111111"/></w:pBdr>` : ""}<w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 0}"/>${o.ind ? `<w:ind w:left="${o.ind}"/>` : ""}${o.right ? '<w:jc w:val="right"/>' : ""}</w:pPr>${runs}</w:p>`;
  const noBorders = `<w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(v => `<w:${v} w:val="nil"/>`).join("")}</w:tblBorders>`;
  const cell = (w, content) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${content || para("")}</w:tc>`;
  const table = (cols, rows, tw = W_TEXT) => `<w:tbl><w:tblPr><w:tblW w:w="${tw}" w:type="dxa"/>${noBorders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.join("")}</w:tbl>`;
  const info = infoRows(p), cols = crewCols(p), center = runs => `<w:p><w:pPr><w:spacing w:before="0" w:after="20"/><w:jc w:val="center"/></w:pPr>${runs}</w:p>`;
  const line = (r, dim) => center(wRun(r.k + ": ", { b: true, sz: 19, color: dim ? "9A9A9A" : "" }) + wRun(r.v, { sz: 19, color: dim ? "9A9A9A" : "" }));
  const half = W_TEXT / 2, edge = v => `<w:${v} w:val="nil"/>`;
  // the details as a small centered table: the titles at the left, the values held right, as narrow as the longest of each and a fixed gap
  const tw = (t, b) => { try { const c = tw.c || (tw.c = document.createElement("canvas").getContext("2d")); c.font = `${b ? "bold " : ""}9.5pt Arial`; return Math.ceil(c.measureText(String(t)).width * 15) + 40; } catch (e) { return String(t).length * 110 + 40; } };
  const kvXml = (rows, dim, max) => { if (!rows.length) return ""; const col = dim ? "9A9A9A" : "", K = Math.max(...rows.map(r => tw(r.k, true)));
    let L = K + KV_GAP * 12, V = Math.max(...rows.flatMap(r => kvLines(r).map(t => tw(t))));
    // in a unit's column (half the page) a long value would run past the column: the gap gets smaller first, then the value wraps
    if (max && L + V > max) { L = K + Math.max(120, Math.min(KV_GAP * 12, max - K - V)); V = Math.min(V, max - L); }
    const P = (runs, jc) => `<w:p><w:pPr><w:spacing w:before="0" w:after="10"/>${jc ? `<w:jc w:val="${jc}"/>` : ""}</w:pPr>${runs}</w:p>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${L + V}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(edge).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${L}"/><w:gridCol w:w="${V}"/></w:tblGrid>`
      + rows.map(r => `<w:tr><w:tc><w:tcPr><w:tcW w:w="${L}" w:type="dxa"/></w:tcPr>${P(wRun(r.k, { b: true, sz: 19, color: col }))}</w:tc><w:tc><w:tcPr><w:tcW w:w="${V}" w:type="dxa"/></w:tcPr>${P(kvLines(r).map((t, i) => (i ? "<w:r><w:br/></w:r>" : "") + wRun(t, { sz: 19, color: col })).join(""), "right")}</w:tc></w:tr>`).join("") + `</w:tbl>`; };
  const coRow = cols ? info.filter(r => r.k === "Production company") : [], rest = cols ? info.filter(r => r.k !== "Production company") : info;
  const tee = !!cols && !rest.length && !p.notes;   // the crews end the details: the table's bottom edge is the rule, its divider meets it
  const crew = cols ? `<w:tbl><w:tblPr><w:tblW w:w="${W_TEXT}" w:type="dxa"/><w:tblBorders>${["top", "left", "right", "insideH"].map(edge).join("")}${edge("bottom")}<w:insideV w:val="single" w:sz="${tee ? 6 : 4}" w:space="0" w:color="${tee ? "111111" : "CCCCCC"}"/></w:tblBorders><w:tblCellMar><w:bottom w:w="${tee ? 140 : 0}" w:type="dxa"/></w:tblCellMar><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="${half}"/><w:gridCol w:w="${half}"/></w:tblGrid><w:tr>${cols.map(c => `<w:tc><w:tcPr><w:tcW w:w="${half}" w:type="dxa"/></w:tcPr>${center(wRun(c.name, { b: true, caps: true, sz: 16, color: c.dim ? "9A9A9A" : "" }))}${kvXml(c.rows, c.dim, half - 260)}${center("")}</w:tc>`).join("")}</w:tr></w:tbl>` : "";
  let body = coRow.map(r => line(r)).join("") + crew + (rest.length ? (cols ? "" : '<w:p><w:pPr><w:spacing w:before="0" w:after="40"/></w:pPr></w:p>') + kvXml(rest) + '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>' : "")
    + (p.notes ? ntDocx(ntModel(p), { center: true }) : "")
    + (info.length || cols || p.notes ? `<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="16" w:space="0" w:color="111111"/></w:pBdr><w:spacing w:before="${tee ? 0 : 140}" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>` : "");   // a strong rule across the page under the details: the first headings hang from it
  // a section: its heading, then its rows. In a column (half the width) the count and the SKU take less room
  const GAP = 400, HALF = (W_TEXT - GAP) / 2;
  const secXml = (s, rows, tw) => { const S = sku ? (tw < W_TEXT ? 1050 : 1500) : 0, Q = tw < W_TEXT ? 520 : 640, N = tw - Q - S; let x = ""; const col = tw < W_TEXT, z = v => col ? v - 2 : v;   // in a column: a size smaller, and the rows don't hold together (Word splits the column across pages)
    x += para(wRun(secName(s.id), { b: true, sz: z(20) }), { bdr: true, keep: true, before: col ? 110 : 200, after: 30 });
    // every row but a section's last keeps with the next: Word moves a section that doesn't fit to the next page whole
    x += table(sku ? [Q, N, S] : [Q, N], rows.map((r, ri) => { const keep = col || rows.length > 32 ? ri === 0 : ri < rows.length - 1; /* a section longer than about a page isn't held together (Word would push it whole to a new page and leave this one empty) */
      const gl = r.gl ? `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${tw}" w:type="dxa"/><w:gridSpan w:val="${sku ? 3 : 2}"/></w:tcPr>${para(wRun(r.gl, { b: true, caps: true, sz: z(14), color: "8A8A8A" }), { keep: true, before: ri ? 60 : 0, after: 0 })}</w:tc></w:tr>` : "";   // Display's group label, kept with its first row
      const hr = r.hr ? `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${tw}" w:type="dxa"/><w:gridSpan w:val="${sku ? 3 : 2}"/></w:tcPr><w:p><w:pPr><w:keepNext/><w:pBdr><w:top w:val="single" w:sz="4" w:space="0" w:color="DCDCDC"/></w:pBdr><w:spacing w:before="80" w:after="0" w:line="60" w:lineRule="exact"/></w:pPr></w:p></w:tc></w:tr>` : "";   // and the hairline over what fits none of its groups
      return gl + hr + `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(Q, para(wRun(r.qty === "" ? "" : r.qty + " x", { b: true, sz: z(19) }), { keep }))}${cell(N, para(wRun(r.name, { b: true, sz: z(19) }), { keep }) + r.kids.map(t => para(wMix(wHe(t), x => wRun(x, { sz: z(17) })), { keep })).join("") + r.extra.map(t => para(wMix(wHe(t), x => wRun(x, { i: true, color: "555555", sz: z(17) })), { keep })).join(""))}${sku ? cell(S, para(wRun(r.sku, { color: "777777", sz: z(15), mono: true }), { right: true })) : ""}</w:tr>`; }), tw);
    return x; };
  const parts = allSections(p).map(s => ({ id: s.id, col: s.column, rows: secRows(s.id, by[s.id]) })).filter(x => x.rows.length);
  const cellOf = (w, xml) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${xml}<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p></w:tc>`;
  const band = (L, R) => `<w:tbl><w:tblPr><w:tblW w:w="${W_TEXT}" w:type="dxa"/>${noBorders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${HALF}"/><w:gridCol w:w="${GAP}"/><w:gridCol w:w="${HALF}"/></w:tblGrid><w:tr>${cellOf(HALF, L.map(x => secXml(x, x.rows, HALF)).join(""))}${cellOf(GAP, "")}${cellOf(HALF, R.map(x => secXml(x, x.rows, HALF)).join(""))}</w:tr></w:tbl>`;
  const plan = docCols() === "two" ? flowPlan(p) : null;
  const blocks = docArrange(parts, x => secXml(x, x.rows, W_TEXT), band, plan);
  // the first headings (one in each column) take the strong rule above them as their top line: no line of their own (Ofir, 24.11)
  const noTop = x => x.replace(/<w:pBdr><w:top [^>]*\/>([\s\S]*?)w:before="\d+"/, '<w:pBdr>$1w:before="50"');
  if (blocks.length && (info.length || cols || p.notes)) blocks[0] = blocks[0].startsWith("<w:tbl>") && blocks[0].includes("<w:tc>") && /<w:gridCol w:w="\d+"\/><w:gridCol w:w="\d+"\/><w:gridCol/.test(blocks[0].slice(0, 900)) ? blocks[0].split("<w:tc>").map((c, i) => i ? noTop(c) : c).join("<w:tc>") : noTop(blocks[0]);
  body += blocks.join(plan && plan.length > 1 ? '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>' : "");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rIdHdr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="600" w:right="1134" w:bottom="1134" w:left="1134" w:header="560" w:footer="230" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
const docxXml = p => layoutOf() === "table" ? docxXmlTable(p) : docxXmlClean(p);

/* Word document in the user's two-column layout: Section | Qty | Item, twice */
function docxXmlTable(p) {
  const x = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const r = (t, o = {}) => `<w:r><w:rPr>${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}<w:sz w:val="${o.sz || 20}"/>${hasHebrew(t) ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const para = (runs, o = {}) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${o.after ?? 60}"/>${o.center ? '<w:jc w:val="center"/>' : ""}</w:pPr>${runs}</w:p>`;
  const W = { lbl: 1420, qty: 400, item: 2680 };
  const by = linesBySection(p);
  const side = col => { const rows = []; for (const s of allSections(p).filter(s => s.column === col)) { let first = true; for (const [id, l] of by[s.id]) for (const er of exportRows(id, l)) { rows.push({ sec: secName(s.id), fill: secFill(s.id), first, er }); first = false; } } return rows; };
  const L = side("L"), R = side("R"), n = Math.max(L.length, R.length);
  const cell = (w, content, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.vmerge === "restart" ? '<w:vMerge w:val="restart"/>' : o.vmerge === "cont" ? "<w:vMerge/>" : ""}${o.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shade}"/>` : ""}<w:vAlign w:val="top"/></w:tcPr>${content || para("", { after: 0 })}</w:tc>`;
  const half = row => {
    if (!row) return cell(W.lbl, "") + cell(W.qty, "") + cell(W.item, "");
    const lbl = row.first ? cell(W.lbl, para(r(row.sec, { b: true }), { after: 0, center: true }), { vmerge: "restart", shade: row.fill }) : cell(W.lbl, "", { vmerge: "cont", shade: row.fill });
    const er = row.er;
    const item = para(r(er.name) + (skuOn() && er.sku ? r("  " + er.sku, { color: "7F7F7F", sz: 16 }) : ""), { after: 0 })
      + er.extra.map(t => para(wMix("– " + wHe(t), x => r(x, { i: true, color: "595959", sz: 18 })), { after: 0 })).join("")
      + er.kids.map(t => para(wMix("- " + wHe(t), x => r(x, { sz: 18 })), { after: 0 })).join("");
    return lbl + cell(W.qty, para(r(String(er.qty), { b: true }), { after: 0, center: true })) + cell(W.item, item);
  };
  let rows = "";
  for (let i = 0; i < n; i++) rows += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${half(L[i])}${half(R[i])}</w:tr>`;
  const border = v => `<w:${v} w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/>`;
  const table = n ? `<w:tbl><w:tblPr><w:tblW w:w="${2 * (W.lbl + W.qty + W.item)}" w:type="dxa"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(border).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${[W.lbl, W.qty, W.item, W.lbl, W.qty, W.item].map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows}</w:tbl>` : "";
  // compact top block: a small title, then shaded lines with no space between them, straight into the table
  const shaded = runs => `<w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="${DOC_HEAD_FILL}"/><w:spacing w:before="0" w:after="0" w:line="252" w:lineRule="auto"/></w:pPr>${runs}</w:p>`;
  const head = para(r(docTitle(p) + ":", { b: true }) + r("   Version " + docVer(p), { color: "7F7F7F", sz: 16 }), { after: 0 })
    + headerParts(p).map(ln => { const sz = ln.big ? 32 : 20; return shaded(ln.plain ? r(ln.plain, { sz }) : ln.segs.map(g => r(g.lbl + ": ", { b: true, sz }) + r(g.v, { sz })).join(r(" // ", { sz }))); }).join("")
    + `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p>`;
  const notes = p.notes ? para("", { after: 120 }) + para(r("Notes", { b: true, sz: 22 })) + ntDocx(ntModel(p), { scale: 1.67 }) : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${head}${table}${notes}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1453" w:bottom="1134" w:left="1453" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
async function buildDocx(p) {
  if (!window.JSZip) throw new Error("zip");
  const z = new JSZip();
  const clean = layoutOf() === "clean";
  z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>${clean ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>' : ""}</Types>`);
  z.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  z.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${clean ? '<Relationship Id="rIdHdr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : ""}</Relationships>`);
  z.file("word/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  let docXml = docxXml(p);
  // every Word file says it's for today's Word (no "Compatibility Mode")
  const parts = [["/word/settings.xml", "settings+xml"]], rels = [`<Relationship Id="rIdSet" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>`];
  z.file("word/settings.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  if (clean) {
    const R = (id, type, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
    const credit = await creditImage().catch(() => null), logo = docLogoFor(p), hrels = [], media = {};
    let ext = "png";
    if (logo) { const op = logoOpacity(logo), url = op < 1 ? ((await logoFaded(logo, op)) || {}).url || logo.data : logo.data;   // its see-through-ness made into the picture (every Word reader shows it)
      ext = /^data:image\/jpeg/.test(url) ? "jpeg" : "png"; z.file("word/media/logo." + ext, url.split(",")[1], { base64: true }); hrels.push(R("rIdLogo", "image", "media/logo." + ext)); media.logo = logoBox(logo); }
    // the pages after the first: the title lines (and the logo) in the header
    if (hrels.length) z.file("word/_rels/header1.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hrels.join("")}</Relationships>`);
    const units = docPair(p) || [p];
    units.forEach((u, i) => { if (!i) return; if (hrels.length) z.file(`word/_rels/header${i + 2}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hrels.join("")}</Relationships>`);
      z.file(`word/header${i + 2}.xml`, docxHeaderClean(u, media)); parts.push([`/word/header${i + 2}.xml`, "header+xml"]); rels.push(R("rIdHdrU" + i, "header", `header${i + 2}.xml`)); });
    z.file("word/header1.xml", docxHeaderClean(units[0], media));
    // the first page: an empty header, the title lines in the page itself (black), the logo in front of the text
    z.file("word/header2.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W_NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p></w:hdr>`);
    parts.push(["/word/header1.xml", "header+xml"], ["/word/header2.xml", "header+xml"]);
    rels.push(R("rIdHdr", "header", "header1.xml"), R("rIdHdr1", "header", "header2.xml"));
    const first = u => (media.logo ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${wPic("rIdLogoB", 3, media.logo.w, media.logo.h, "Logo", media.logo, 1, false)}</w:p>` : "") + docxTitleParas(u);
    if (media.logo) rels.push(R("rIdLogoB", "image", "media/logo." + ext));
    let refs = '<w:headerReference w:type="default" r:id="rIdHdr"/><w:headerReference w:type="first" r:id="rIdHdr1"/>';
    // every page's foot: "Generated by" and the app's logo, in the middle
    if (credit) {
      z.file("word/media/credit.png", credit.data.split(",")[1], { base64: true });
      z.file("word/_rels/footer1.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${R("rIdCredit", "image", "media/credit.png")}</Relationships>`);
      z.file("word/footer1.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W_NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/></w:pPr>${wPic("rIdCredit", 4, credit.w, credit.h, "Generated by AC CamList")}</w:p></w:ftr>`);
      parts.push(["/word/footer1.xml", "footer+xml"]); rels.push(R("rIdFtr", "footer", "footer1.xml"));
      refs += '<w:footerReference w:type="default" r:id="rIdFtr"/><w:footerReference w:type="first" r:id="rIdFtr"/>';
    }
    // each unit: its own section, from a new page, its first page's title in the page, its pages counted from 1
    const sec = (u, i) => { const x = (u === p ? docXml : docxXml(u)).replace("<w:body>", "<w:body>" + first(u)).replace(/<w:headerReference w:type="default" r:id="rIdHdr"\/>/, i ? refs.replace('r:id="rIdHdr"', `r:id="rIdHdrU${i}"`) : refs).replace("</w:sectPr>", '<w:pgNumType w:start="1"/><w:titlePg/></w:sectPr>');
      return { body: x.slice(x.indexOf("<w:body>") + 8, x.lastIndexOf("<w:sectPr>")), sect: x.slice(x.lastIndexOf("<w:sectPr>"), x.lastIndexOf("</w:sectPr>") + 11), head: x.slice(0, x.indexOf("<w:body>") + 8), tail: x.slice(x.lastIndexOf("</w:sectPr>") + 11) }; };
    const S = units.map(sec);
    docXml = (S[0].head + S.map((x, i) => i < S.length - 1 ? x.body + `<w:p><w:pPr>${x.sect}</w:pPr></w:p>` : x.body + x.sect).join("") + S[0].tail)
      .replace('xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">', 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">');
  }
  z.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.join("")}</Relationships>`);
  z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>${parts.map(([n, t]) => `<Override PartName="${n}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${t}"/>`).join("")}</Types>`);
  z.file("word/document.xml", docXml);
  return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
/* PDF: the same two-column layout, drawn as HTML and paged at row boundaries */
function exportHtmlTable(p) {
  const by = linesBySection(p);
  const side = col => { const rows = []; for (const s of allSections(p).filter(s => s.column === col)) { const rs = secRows(s.id, by[s.id]); rs.forEach((er, i) => rows.push({ sec: secName(s.id), fill: secFill(s.id), span: i === 0 ? rs.length : 0, er })); } return rows; };
  const L = side("L"), R = side("R"), n = Math.max(L.length, R.length);
  const cellsFor = row => {
    if (!row) return `<td class="lb"></td><td></td><td></td>`;
    const er = row.er;
    const item = `${esc(er.name)}${skuOn() && er.sku ? ` <span class="sk">${esc(er.sku)}</span>` : ""}${er.extra.map(t => `<div class="ex" dir="auto" style="text-align:left">– ${esc(t)}</div>`).join("")}${er.kids.map(t => `<div class="kd" dir="auto" style="text-align:left">- ${esc(t)}</div>`).join("")}`;
    return (row.span ? `<td class="lb" rowspan="${row.span}" style="background:#${row.fill}">${esc(row.sec)}</td>` : "") + `<td class="q">${er.qty}</td><td>${item}</td>`;
  };
  // a row whose label cell was swallowed by a rowspan above gets no label cell
  let body = "";
  for (let i = 0; i < n; i++) body += `<tr data-break>${L[i] || i >= L.length ? cellsFor(L[i]) : ""}${R[i] || i >= R.length ? cellsFor(R[i]) : ""}</tr>`;
  return `<div style="width:794px;box-sizing:border-box;padding:0 48px;font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;font-size:12px;line-height:1.35">
    <style>.pdf{color:#000;font-size:12px;font-family:Arial,Helvetica,sans-serif}.pdf td{color:#000;border:1px solid #a6a6a6;padding:4px 6px;vertical-align:top;font-size:12px}.pdf .lb{font-weight:700;width:86px;text-align:center}.pdf .q{font-weight:700;text-align:center;width:24px}.pdf .ex{font-style:italic;color:#595959;font-size:11px}.pdf .kd{font-size:11px}.pdf .sk{color:#7f7f7f;font-size:10px;font-family:'Courier New',monospace;white-space:nowrap}</style>
    <div data-break style="padding-top:8px"><div style="font-size:13px;font-weight:700;line-height:1.3">${esc(docTitle(p))}: <span style="font-weight:400;color:#7f7f7f;font-size:11px">Version ${docVer(p)}</span></div>${(() => { const hp = headerParts(p); return hp.length ? `<div style="background:#${DOC_HEAD_FILL};padding:1px 6px 2px;line-height:1.3">${hp.map(ln => `<div style="font-size:${ln.big ? 21 : 13}px">${ln.plain ? esc(ln.plain) : ln.segs.map(g => `<b>${esc(g.lbl)}:</b> ${esc(g.v)}`).join(" // ")}</div>`).join("")}</div>` : ""; })()}<div style="height:7px"></div></div>
    ${n ? `<table class="pdf" style="width:100%;border-collapse:collapse;table-layout:fixed">${body}</table>` : ""}
    ${p.notes ? `<div data-break style="margin-top:14px"><b>Notes</b><div>${ntHtml(ntModel(p), true, 12)}</div></div>` : ""}
  </div>`;
}
/* preview: the export document on a page, scaled to the screen, with the export buttons under it */
// the preview's bar and its save and send buttons (Ofir 21.12, B): each button its name, and on a wide screen a line on what it's for
const pvMeta = p => ["Camera list", unitLine(p), `Version ${docVer(p)}`].filter(Boolean).join(" · ");
// the line between the paper and the edit panel on a wide screen (Ofir 21.12, C): its width from where it's dragged, kept between 340px
// (the buttons stay roomy) and what leaves the paper 480px; 380 when never dragged or after a double tap
const PV_W = 380, pvPanelW = (w, vw) => Math.round(Math.max(340, Math.min(w, 640, vw - 14 - 480)));
const pvW = () => pvPanelW(app.settings.pvW || PV_W, typeof innerWidth === "number" ? innerWidth : 1280);
const pvBtn = (act, kind, label, icon, name, sub, id) => `<button class="btn pv-b ${kind}" type="button" data-act="${act}"${id ? ` id="${id}"` : ""} aria-label="${label}">${icon}<span class="pv-l"><b>${name}</b><small>${sub}</small></span></button>`;
function openPreview(p) {
  closePreview(true);
  const o = document.createElement("div");
  o.className = "preview"; o.id = "preview";
  o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Document preview");
  if (app.settings.exportLayout === "table") { app.settings.exportLayout = "clean"; touchSettings(); }  // one layout now
  // the bar (Ofir 21.12, B): the production's name, and under it the list, its unit, its version and its pages
  o.innerHTML = `<div class="pv-bar"><b class="pv-tt${hasHebrew(mainOf(p).name) ? " rtl" : ""}"><span class="pv-t" dir="auto">${esc(mainOf(p).name || "Untitled production")}</span><span class="pv-m"><span class="hint">${esc(pvMeta(p))}</span><span class="pv-pages" id="pvPages"></span></span></b>
      <button class="x" type="button" data-act="preview-close" aria-label="Close preview">×</button></div>
    ${(() => { const m = mainOf(p), q = unit2Of(p); return q ? `<div class="pv-units"><span class="seg sm" role="group" aria-label="Unit">${[[m.id, "Main Unit"], [q.id, "2nd Unit"], ["both", "Both"]].map(([x, t]) => `<button type="button" data-act="pv-unit" data-id="${esc(x)}" aria-pressed="${x === "both" ? !!bothOn(p) : !bothOn(p) && x === p.id}" ${x === "both" ? 'aria-label="Both units in one document"' : ""}>${t}</button>`).join("")}</span></div>` : ""; })()}
    ${multicam(p) ? `<div class="pv-units pv-cams"><span class="seg sm" role="group" aria-label="Camera">${[...camKeys(p), "all"].map(k => `<button type="button" data-act="pv-cam" data-id="${k}" aria-pressed="${k === "all" ? !!app.settings.pvAllCams : !app.settings.pvAllCams && k === camActive(p)}" ${k === "all" ? 'aria-label="Every camera in one document"' : `aria-label="Camera ${k}"`}>${k === "all" ? "All" : k}</button>`).join("")}</span></div>` : ""}
    <div class="pv-dvh" role="separator" aria-orientation="vertical" aria-label="Drag to size the document and the edit panel" tabindex="0"><i aria-hidden="true"><b></b><b></b><b></b></i></div>
    <div class="pv-scroll"><div class="pv-fit"><div class="pv-paper">${paperHtml(p)}</div></div></div>
    <div class="pv-actions${app.settings.pvFold ? " folded" : ""}" id="pvActions">
      <button class="pv-fold" type="button" data-act="pv-fold" aria-expanded="${!app.settings.pvFold}" aria-controls="pvEdit"><span>Edit document</span>${CHEV}</button>
      <h4 class="pv-h pv-h-doc">Document</h4><div class="pv-edit" id="pvEdit">
        <div class="pv-row"><span class="pv-k" id="pv-fmt-l">Format</span>
          <span class="pv-mini" role="group" aria-labelledby="pv-fmt-l">${[["one", "1"], ["media", "2"], ["two", "3"]].map(([k, t], i) => `<button class="btn" type="button" data-act="pv-cols" data-id="${k}" aria-pressed="${docCols() === k}" aria-label="Format ${t}: ${["one column", "Media beside Camera and Lens", "two columns"][i]}">${t}</button>`).join("")}</span>
</div>
        <div class="pv-row"><span class="pv-k" id="pv-logo-l">Logo</span>
          <label class="check pv-logo-on" id="pvLogoOnRow" ${docLogo() ? "" : "hidden"}><input type="checkbox" id="pvLogoOn" ${logoShown(p) ? "checked" : ""} aria-label="Show the logo on this list's document"> Show</label><span class="pv-mini" role="group" aria-labelledby="pv-logo-l"><button class="btn" type="button" data-act="pv-logo" id="pvLogoBtn">${docLogo() ? "Change" : "Add"}</button><button class="btn" type="button" data-act="pv-logo-rm" id="pvLogoRm" aria-label="Remove the logo" ${docLogo() ? "" : "disabled"}>${TRASH_SM}</button><button class="btn" type="button" data-act="pv-logo-lock" id="pvLogoLock" aria-label="Lock the logo in place" aria-pressed="${logoLocked()}" ${docLogo() ? "" : "disabled"}>${LOCK_ICON(logoLocked())}</button></span>
</div>
        <label class="pv-row pv-op" id="pvLogoOpRow" ${docLogoFor(p) ? "" : "hidden"}><span class="pv-k">Opacity</span><input type="range" id="pvLogoOp" min="10" max="100" step="5" value="${Math.round(logoOpacity() * 100)}" aria-label="Logo opacity"><b id="pvLogoOpV">${Math.round(logoOpacity() * 100)}%</b></label>
        <input type="file" id="pvLogoFile" accept="image/png,image/jpeg,image/webp" hidden>
      </div>
      <div class="pv-go" role="group" aria-label="Save or send">
        <div class="pv-gs" role="group" aria-label="Save"><h4 class="pv-h">Save</h4><div class="pv-g">${pvBtn("export-docx", "pv-save", "Save as Word", SAVE_ICON, "Word", "To edit, .docx")}${pvBtn("export-pdf", "pv-save", "Save as PDF", SAVE_ICON, "PDF", "To print, A4")}</div></div>
        <div class="pv-gs" role="group" aria-label="Send"><h4 class="pv-h">Send</h4><div class="pv-g">${pvBtn("copy", "pv-send", "Copy the list as text", COPY_ICON, "Copy", "As text")}${pvBtn("wa-send", "pv-send", "Send the file in WhatsApp", WA_ICON, "WhatsApp", "The file", "waGo")}${pvBtn("send-open", "pv-send", "Send the file by email", MAIL_ICON, "Email", "The file")}</div></div>
      </div></div>`;
  document.body.appendChild(o);
  o.querySelector("#pvLogoOp")?.addEventListener("input", e => {   // the logo's opacity, seen on the paper as it moves
    const L = docLogo(); if (!L) return; const v = Math.min(100, Math.max(10, +e.target.value || 100));
    const b = logoBox(L); L.pos = { ...(L.pos || { x: Math.round(b.x), y: Math.round(b.y), h: Math.round(b.h) }), op: v / 100 };
    document.getElementById("pvLogoOpV").textContent = v + "%"; pvLogo();
  });
  o.querySelector("#pvLogoOp")?.addEventListener("change", () => touchSettings());
  o.querySelector("#pvLogoOn")?.addEventListener("change", e => {   // this list's document with or without the logo (the logo stays for the others)
    const m = mainOf(p); if (e.target.checked) delete m.logoOff; else m.logoOff = true; touch(m); pvRepaint(p);
  });
  o.querySelector("#pvLogoFile")?.addEventListener("change", async e => {   // the user's logo, for every list's document (top right)
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    try { app.settings.docLogo = await readLogo(f); touchSettings(); pvRepaint(p); toast("Logo added: it shows at the top right of every list's document."); }
    catch (err) { toast("That picture couldn't be read. Try a PNG or JPG."); }
  });
  pvDivider(o);
  document.body.style.overflow = "hidden";
  fitPreview();
  setTimeout(() => { if (document.getElementById("waGo")) waPrep(p); }, 250);
  o.querySelector(".x").focus();
  navSync();
}
/* the preview's paper: the list's document, or both units' (the 2nd one marked as starting on a new page) */
function paperHtml(p) {
  const pr = docPair(p); if (!pr) return exportHtml(p);
  return pr.map((u, i) => (i ? `<div class="pv-ubrk"><span>2nd Unit · from a new page</span></div>` : "") + `<div class="pv-u">${exportHtml(u)}</div>`).join("");
}
function pvRepaint(p) {   // the preview's paper and logo buttons, after a change to the document's look
  const paper = document.querySelector("#preview .pv-paper"); if (paper) paper.innerHTML = paperHtml(p);
  const b = document.getElementById("pvLogoBtn"), r = document.getElementById("pvLogoRm");
  if (b) b.textContent = docLogo() ? "Change" : "Add"; if (r) r.disabled = !docLogo();
  const lk = document.getElementById("pvLogoLock"); if (lk) { lk.disabled = !docLogo(); lk.setAttribute("aria-pressed", String(logoLocked())); lk.innerHTML = LOCK_ICON(logoLocked()); lk.setAttribute("aria-label", logoLocked() ? "Unlock the logo to move it" : "Lock the logo in place"); }
  const opr = document.getElementById("pvLogoOpRow"); if (opr) opr.hidden = !docLogoFor(p);
  const onr = document.getElementById("pvLogoOnRow"); if (onr) { onr.hidden = !docLogo(); const cb = onr.querySelector("input"); if (cb) cb.checked = logoShown(p); }
  document.querySelectorAll('#preview [data-act="pv-logo-layer"]').forEach(x => x.setAttribute("aria-pressed", String((x.dataset.id === "behind") === logoBehind())));
  const rg = document.getElementById("pvLogoOp"); if (rg) { rg.value = Math.round(logoOpacity() * 100); document.getElementById("pvLogoOpV").textContent = rg.value + "%"; }
  fitPreview();
}
// the open preview drawn again (after a setting in it changed)
function paperRedraw(p) { const paper = document.querySelector("#preview .pv-paper"); if (paper) { paper.innerHTML = paperHtml(p); fitPreview(); } }
function pvDivider(o) {
  const d = o.querySelector(".pv-dvh"); if (!d) return;
  const put = w => { o.dataset.w = w; o.style.setProperty("--pvw", w + "px"); d.setAttribute("aria-valuenow", String(w)); fitPreview(); };
  const keep = w => { app.settings.pvW = w === PV_W ? undefined : w; touchSettings(); };
  o.dataset.w = pvW(); o.style.setProperty("--pvw", o.dataset.w + "px");
  d.addEventListener("pointerdown", e => {
    if (e.button) return; e.preventDefault(); d.setPointerCapture(e.pointerId); d.classList.add("on");
    const at = w => pvPanelW(innerWidth - w - 7, innerWidth);
    const mv = ev => put(at(ev.clientX));
    const up = ev => { d.removeEventListener("pointermove", mv); d.removeEventListener("pointerup", up); d.removeEventListener("pointercancel", up); d.classList.remove("on"); keep(at(ev.clientX)); };
    d.addEventListener("pointermove", mv); d.addEventListener("pointerup", up); d.addEventListener("pointercancel", up);
  });
  d.addEventListener("dblclick", () => { put(PV_W); keep(PV_W); });
  d.addEventListener("keydown", e => {   // the arrows move it too: right makes the panel smaller, as the drag does
    const s = { ArrowLeft: 20, ArrowRight: -20, Home: 999, End: -999 }[e.key]; if (!s) return;
    e.preventDefault(); const w = pvPanelW(+o.dataset.w + s, innerWidth); put(w); keep(w);
  });
}
function fitPreview() {
  const o = document.getElementById("preview");
  if (!o) return;
  if (o.classList.contains("rfv")) { rfvFit(); return; }
  if (o.dataset.w) o.style.setProperty("--pvw", pvPanelW(+o.dataset.w, innerWidth) + "px");   // a narrower window keeps the paper its room
  const sc = o.querySelector(".pv-scroll"), fit = o.querySelector(".pv-fit"), paper = o.querySelector(".pv-paper");
  const k = Math.min(1.6, (sc.clientWidth - 24) / 794);   // the paper grows as the panel is dragged smaller
  paper.style.transform = `scale(${k})`; paper.style.setProperty("--pvk", String(1 / k));   // things on the paper meant for the finger keep their size
  fit.style.width = 794 * k + "px";
  fit.style.height = paper.offsetHeight * k + "px";
  pvPages(cur());
  pvLogo();
}
/* the logo on the preview's paper: drag it anywhere, drag its corner to size it. It sits there on every page of the PDF and Word */
function pvLogo() {
  const paper = document.querySelector("#preview .pv-paper"); if (!paper) return;
  let el = paper.querySelector(".pv-logo-box"); const l = docLogoFor(cur()), b = logoBox(l);
  if (!b) { el?.remove(); return; }
  if (!el) {
    el = document.createElement("div"); el.className = "pv-logo-box"; el.setAttribute("aria-label", "Your logo: drag to move, drag the corner to size it");
    el.innerHTML = `<img alt="" draggable="false">${["nw", "ne", "sw", "se"].map(c => `<span class="pv-logo-c" data-c="${c}" aria-hidden="true"></span>`).join("")}`;
    paper.appendChild(el);
    el.addEventListener("pointerdown", e => {
      const L = docLogo(); if (!L || logoLocked(L)) return;
      e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
      const k = paper.getBoundingClientRect().width / 794, s = logoBox(L), cn = e.target.dataset && e.target.dataset.c, x0 = e.clientX, y0 = e.clientY, r = s.w / s.h;
      el.classList.add("on");
      const mv = ev => {
        const dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k;
        const keep = { op: L.pos && L.pos.op, behind: L.pos && L.pos.behind };
        if (cn) {   // a corner: the logo grows or shrinks from it, the opposite corner stays, its proportions kept
          const gx = cn.includes("e") ? dx : -dx, gy = cn.includes("s") ? dy : -dy, h = Math.max(12, s.h + Math.max(gy, gx / r)), w = h * r;
          L.pos = { x: cn.includes("w") ? s.x + s.w - w : s.x, y: cn.includes("n") ? s.y + s.h - h : s.y, h };
        } else L.pos = { x: s.x + dx, y: s.y + dy, h: s.h };
        const b2 = logoBox(L); L.pos = { x: Math.round(b2.x), y: Math.round(b2.y), h: Math.round(b2.h), ...keep }; place();
      };
      const up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.classList.remove("on"); touchSettings(); };
      el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    });
  }
  const place = () => { const q = logoBox(); if (!q) return; Object.assign(el.style, { left: q.x + "px", top: q.y + "px", width: q.w + "px", height: q.h + "px" }); };
  const img = el.querySelector("img"); if (img.getAttribute("src") !== l.data) img.src = l.data;
  img.style.opacity = logoOpacity(l); el.classList.toggle("behind", logoBehind(l)); el.classList.toggle("locked", logoLocked(l));
  place();
}
/* the preview moves to the other unit's list: the page slides out toward the side you came from, the other slides in, and its crew lines fade up */
function swapPreview(p, dir) {
  const o = document.getElementById("preview"); if (!o) { openPreview(p); return; }
  o.querySelector(".pv-bar .hint").textContent = pvMeta(p);
  o.querySelectorAll('[data-act="pv-unit"]').forEach(x => x.setAttribute("aria-pressed", String(bothOn(p) ? x.dataset.id === "both" : x.dataset.id === p.id)));
  const paper = o.querySelector(".pv-paper"), still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const put = () => { paper.innerHTML = exportHtml(p); fitPreview(); };
  if (still || !paper.animate) { put(); return; }
  const k = (paper.style.transform.match(/scale\(([\d.]+)\)/) || [, 1])[1];
  paper.animate([{ opacity: 1, transform: `translateX(0) scale(${k})` }, { opacity: 0, transform: `translateX(${-dir * 28}px) scale(${k})` }], { duration: 150, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" })
    .onfinish = () => {
      put();
      const k2 = (paper.style.transform.match(/scale\(([\d.]+)\)/) || [, 1])[1];
      paper.getAnimations().forEach(a => a.cancel());
      paper.animate([{ opacity: 0, transform: `translateX(${dir * 28}px) scale(${k2})` }, { opacity: 1, transform: `translateX(0) scale(${k2})` }], { duration: 260, easing: "cubic-bezier(.2, .8, .2, 1)" });
      paper.querySelectorAll(".cl-inf > *").forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 80 + i * 45, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }));
    };
}
/* a saved or sent list: its version number is taken, and the preview says so */
function savedVer(p, sent) {
  const was = p.docSig === docSigOf(p);
  commitVer(p);
  if (sent) { toast(`✓ Sent · version ${p.docVer}`); buzz("done"); }
  else if (!was) toast(`Saved as version ${p.docVer}`);
  paperRedraw(p);
}
/* the app itself, to send to someone */
const APP_URL = "https://accamlist.ofiwan.com/";
/* Word files on Android: Chrome won't put them in the share menu, so a small helper app (AC CamList Send) does.
   The file goes to it in an intent:// link; it opens the share menu with the file attached. Whether it's installed is per phone. */
const SEND_PKG = "com.ofirkarl.accamlist.send";
const LS_APP = "accam-android-app";   // this phone has the Android app (it opened the site once)
const hasAndroidApp = () => { try { return localStorage.getItem(LS_APP) === "1"; } catch (e) { return false; } };
const HELPER_APK = "https://github.com/ofirkarl/ACCamList/releases/latest/download/AC_CamList.apk";
const LS_HELPER = "accam-send-helper";
const isAndroid = () => { try { return /Android/i.test(navigator.userAgent); } catch (e) { return false; } };
const helperOn = () => { try { return localStorage.getItem(LS_HELPER) === "1"; } catch (e) { return false; } };
const setHelper = on => { try { if (on) localStorage.setItem(LS_HELPER, "1"); else localStorage.removeItem(LS_HELPER); } catch (e) {} };
const useHelper = fmt => fmt === "docx" && isAndroid() && helperOn();
/* the file rides in the intent:// link, and Android hands an app at most about 1MB (its text counted twice): a bigger Word file
   (a heavy logo) never arrived (launch audit B3, 19.12). Above this it's saved to Downloads, to attach by hand */
const HELPER_MAX = 380000;
const helperFits = b64 => !!b64 && b64.length <= HELPER_MAX;
const helperBig = (p, name, blob) => saveFile(name, blob).then(ok => { if (ok) { savedVer(p); toast("The Word file is too big to attach for you: it's in your Downloads. Attach it from there, or send a PDF."); } });
const blobB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(blob); });
// app: "whatsapp" goes straight to WhatsApp, "mail" offers only mail apps (Ofir 17.12: the two buttons did the same)
function helperUrl(name, mime, subject, text, b64, app) {
  const e = encodeURIComponent;
  return `intent://send#Intent;scheme=accamlist;package=${SEND_PKG};S.name=${e(name)};S.mime=${e(mime)};S.subject=${e(subject)};S.text=${e(text)};S.data=${e(b64)};${app ? `S.app=${e(app)};` : ""}S.browser_fallback_url=${e(APP_URL + "#send-app")};end`;
}
const onPhone = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
/* the invite is the link alone: WhatsApp and the like draw the page's own title, description and logo card from it (a text with it said
   it twice, Ofir 17.12). A phone shares it; a computer opens a new WhatsApp message with the link in it, where WhatsApp Web draws the
   card (it doesn't for a link that comes through Windows' share window, and a copy to paste wasn't wanted, Ofir 20.12) */
const APP_BLURB = "Camera equipment lists tool for camera assistants. Pick the rental house, build the list and send it to any contact via email or WhatsApp. Anytime, anywhere.";   // Ofir's words (20.12)
const waInvite = (url = APP_URL) => "https://wa.me/?text=" + encodeURIComponent(APP_BLURB + String.fromCharCode(10) + url);   // the description in the message itself, the link under it (Ofir 20.12)
/* first the recipient's phone (Ofir 24.12): Android gets the app's download page, iPhone the site itself; on every device, as it's
   about the phone the link goes to. Then the same paths as before, only the link differs */
const DL_URL = APP_URL + "download/";
const shareLink = os => os === "android" ? DL_URL : APP_URL;
/* the phone's own mark beside its name (Ofir 24.12, option B): one colour, in the button's ink, the size of the app's other button icons */
const ANDROID_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M2 17.8a10 10 0 0 1 20 0zM6.9 13.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0zM14.5 13.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0z"/><path d="M7.3 9.2 5.3 5.8M16.7 9.2l2-3.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const APPLE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8zM14.1 5.9c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.7-1 2.8 1 .1 2.1-.5 2.7-1.3z"/></svg>`;
const shareAskHtml = () => `<div class="sheet share-ask"><div class="cs-head"><h3 class="plain">Which phone do they have?</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    <div class="modal-actions pair"><button class="btn" type="button" data-act="share-to" data-os="android">${ANDROID_ICON}<span>Android</span></button><button class="btn" type="button" data-act="share-to" data-os="ios">${APPLE_ICON}<span>iPhone</span></button></div></div>`;
async function shareApp(os) {
  if (os !== "android" && os !== "ios") { showModal(shareAskHtml()); return; }
  statCount("shares"); const url = shareLink(os);
  if (onPhone()) try { if (navigator.share) { await outWrap(navigator.share({ title: "AC CamList", url })); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  if (!onPhone() && typeof window !== "undefined" && window.open) { const w = window.open(waInvite(url), "_blank"); if (w) { try { w.opener = null; } catch (e) {} return; } }
  try { await navigator.clipboard.writeText(url); toast("Link copied: paste it in a message"); } catch (e) { toast(url); }
}
// the preview, or a form open in the app (which goes back to its forms, unless something else is opening in its place)
function closePreview(quiet) {
  const o = document.getElementById("preview"); if (!o) return;
  const rf = o.classList.contains("rfv"), back = !quiet && o._back;
  o.remove(); if (rf) rfvClose(); document.body.style.overflow = ""; navSync();
  if (back) back();
}
/* Send: the file goes out through the phone's share menu (Gmail, WhatsApp…) with a subject and message the user can edit */
const TRASH_SM = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`;
const SAVE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>`;
/* when a rental house's catalog was last updated: its site's scrape, or a shared catalog published after it */
const catUpdated = h => { const at = [h.scraped_at, SHARED[h.id] && SHARED[h.id].at].filter(Boolean).map(x => new Date(x)).filter(d => !isNaN(d)).sort((a, b) => b - a)[0]; return at ? `${at.getDate()}.${at.getMonth() + 1}.${at.getFullYear()}` : "–"; };
const COPY_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V4H4v13h4"/></svg>`;
const WA_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8z"/><path d="M9 9.5c0 3 2.5 5.500 5.500 5.500l1-1.500-2-1-.8.8c-.8-.3-1.700-1.200-2-2l.8-.8-1-2z"/></svg>`;
const MAIL_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>`;
const SEND_DEFAULT = { subject: "Camera list – {production}", message: "Hi,\n\nAttached is the camera list for {production}.\n\nThanks,\n{ac}", fmt: "pdf" };
const sendFill = (t, p) => String(t || "").replace(/\{production\}/g, p.name || "the production").replace(/\{ac\}/g, p.ac || "").replace(/\s+$/, "");
const sendUnfill = (t, p) => { let s = String(t || ""); if (p.name && p.name.length > 1) s = s.split(p.name).join("{production}"); if (p.ac && p.ac.length > 1) s = s.split(p.ac).join("{ac}"); return s; };
const sendJob = { key: "", blob: null, wait: null };
/* a file, once built, is kept while the list stays the same: saving or sending it again uses the same file straight away */
const fileCache = new Map();
/* a built file is used again only while nothing that shows in it changed: the list, its version, and the document's look (the format,
   the logo: where, how big, how see-through; Ofir 24.11: the Word file kept the logo where it first was) */
const logoSig = p => { const l = docLogoFor(p); return l ? [l.data.length, l.data.slice(-24), JSON.stringify(l.pos || {})].join("~") : ""; };
const fileKey0 = (p, fmt) => [p.id, p.camKey || camActive(p), fmt, docSigOf(p), docVer(p), skuOn(), layoutOf(), docTitle(p), docCols(), logoSig(p)].join(":");
const fileKey = (p, fmt) => { const pr = docPair(p); return pr ? pr.map(x => fileKey0(x, fmt)).join("|") + ":both" : fileKey0(p, fmt); };
const docText = p => { const pr = docPair(p); return pr ? pr.map(listText).join("\n\n————————————\n\n") : listText(p); };
const fileReady = (p, fmt) => fileCache.has(fileKey(p, fmt)) && fileCache.get(fileKey(p, fmt)).done;
function getFile(p, fmt) {
  const k = fileKey(p, fmt), hit = fileCache.get(k);
  if (hit) return hit.job;
  const e = { done: false, job: null };
  e.job = (fmt === "pdf" ? buildPdf(p) : buildDocx(p)).then(b => { e.done = true; e.blob = b; return b; }).catch(err => { fileCache.delete(k); throw err; });
  fileCache.set(k, e);
  while (fileCache.size > 6) fileCache.delete(fileCache.keys().next().value);
  return e.job;
}
function sendDialog(p) {
  const s = { ...SEND_DEFAULT, ...(app.settings.send || {}) }, word = wordSendable();
  if (word) s.fmt = "docx";   // where the Word file goes out attached, it's the file: no PDF choice (Ofir, 17.12)
  showModal(`<form class="form dialog" id="sendForm" autocomplete="off">
    <h3 class="plain">Email the list</h3>
    ${word ? `<input type="hidden" name="fmt" value="docx">` : `<div class="field"><span class="lbl" id="sd-fmt">File</span><div class="seg" role="radiogroup" aria-labelledby="sd-fmt">${[["pdf", "PDF"], ["docx", "Word"]].map(([v, t]) => `<label><input type="radio" name="fmt" value="${v}" ${s.fmt === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></div>`}
    <div class="field"><label for="sd-subj">Subject</label><input data-sug="subject" id="sd-subj" name="subject" maxlength="200" value="${esc(sendFill(s.subject, p))}"></div>
    <div class="field"><label for="sd-msg">Message</label><textarea id="sd-msg" name="message" rows="6" maxlength="2000" dir="auto" placeholder="Write a message (optional)"></textarea></div>
    <p class="hint send-how" id="sendHow">${sendHowText(s.fmt)}</p>
    <div class="modal-actions"><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit" id="sendGo" disabled>Preparing…</button></div>
  </form>`);
  sendPrep(p, s.fmt);
}
/* can this browser put a file of this kind in the share menu? Chrome on Android shares PDFs but not Word files */
const SEND_MIME = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
/* some phones say they can share a Word file and then refuse when asked (Chrome on Android): once that happens, this phone saves it instead */
const LS_NODOCX = "accam-no-docx-share";
const noDocxShare = () => { try { return localStorage.getItem(LS_NODOCX) === "1"; } catch (e) { return false; } };
function canShareKind(fmt) {
  if (useHelper(fmt)) return true;
  if (fmt === "docx" && noDocxShare()) return false;
  try { return typeof File === "function" && !!navigator.canShare && navigator.canShare({ files: [new File(["x"], "x." + fmt, { type: SEND_MIME[fmt] })] }); } catch (e) { return false; }
}
const isTouch = () => { try { return matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } };
function sendHowText(fmt) {
  if (canShareKind(fmt)) return "This opens your phone's share menu with the file attached: pick Gmail, WhatsApp or any other app.";
  if (fmt === "docx" && canShareKind("pdf")) return "This phone can't attach Word files to the share menu (PDF can). Save & email puts the Word file in Downloads and opens an email: attach it there. To attach Word files straight away, get the helper app in Settings.";
  return "Sending with the file attached works from your phone. Here, Send saves the file and copies the message for you to paste.";
}
/* the file is built as soon as the dialog opens, so tapping Send shares it straight away (phones only open the share menu right after a tap) */
function sendPrep(p, fmt) {
  const key = fileKey(p, fmt);
  const how = document.getElementById("sendHow"); if (how) how.textContent = sendHowText(fmt);
  const go = document.getElementById("sendGo");
  const ready = () => { const g = document.getElementById("sendGo"); if (g && sendJob.key === key) { g.disabled = false; g.textContent = sendLabel(fmt); } };
  if (sendJob.key === key && sendJob.blob) { ready(); return; }
  if (go) { go.disabled = true; go.textContent = fmt === "pdf" ? "Preparing the PDF…" : "Preparing…"; }
  sendJob.key = key; sendJob.blob = null;
  sendJob.b64 = "";
  sendJob.wait = getFile(p, fmt).then(async b => { if (useHelper(fmt)) { const t = await blobB64(b); if (sendJob.key === key) sendJob.b64 = t; } if (sendJob.key === key) { sendJob.blob = b; ready(); } return b; })
    .catch(() => { if (sendJob.key === key) { sendJob.key = ""; const g = document.getElementById("sendGo"); if (g) g.textContent = "Couldn't build the file"; } });
}
/* WhatsApp: one tap. The file is built while the preview is open, so the tap goes straight to the share menu.
   Chrome on Android can't put a Word file in the share menu, so there it goes out as a PDF (or as Word through the helper app).
   A phone opens the share menu only within a few seconds of a tap: a tap while the file is still being built waits that long, then asks for one more tap */
// the Word file can go out attached: through the Android app, or straight from the share menu off Android (iPhone)
const wordSendable = () => useHelper("docx") || (!isAndroid() && canShareKind("docx"));
/* on a computer WhatsApp gets the Word file, saved under its own name to drag into WhatsApp: Windows' share window sent a PDF there,
   and a Hebrew file name came out garbled (Ofir 21.12, Brave) */
const waFmt = () => { if (wordSendable() || !onPhone()) return "docx"; let f = (app.settings.send && app.settings.send.fmt) || "pdf"; if (f === "docx" && !useHelper("docx") && (isAndroid() || !canShareKind("docx"))) f = "pdf"; return f; };
// the WhatsApp button's words, in each state: none wider than "WhatsApp", so it never leaves its button (Ofir 23.12; layout_check measures all three)
const WA_LBL = { idle: "WhatsApp", busy: "Loading…", again: "Send now" };
const waSet = txt => { const btn = document.getElementById("waGo"), span = btn && (btn.querySelector(".pv-l b") || btn.querySelector("span")); if (span) span.textContent = txt; return btn; };
function waReady(p, fmt) {
  return getFile(p, fmt).then(async b => {
    const hit = fileCache.get(fileKey(p, fmt));
    if (hit && useHelper(fmt) && !hit.b64) hit.b64 = await blobB64(b);
    return hit;
  });
}
function waPrep(p) { try { waReady(p, waFmt()).catch(() => {}); } catch (e) {} }
function waGoNow(p, fmt, hit, waited) {
  const name = fileBase(p) + (fmt === "pdf" ? ".pdf" : ".docx");
  waSet(WA_LBL.idle);
  if (useHelper(fmt) && !helperFits(hit.b64)) { helperBig(p, name, hit.blob); return; }
  if (useHelper(fmt)) { location.href = helperUrl(name, SEND_MIME.docx, "", "", hit.b64, "whatsapp"); commitVer(p); return; }  // the Android app hands it to WhatsApp
  const file = onPhone() ? shareable(hit.blob, name, SEND_MIME[fmt]) : null;
  if (!file) { saveFile(name, hit.blob).then(ok => { if (ok) { savedVer(p); toast(`${fmt === "docx" ? "Word file" : "PDF"} saved. Drag it into WhatsApp.`); } }); return; }
  outWrap(navigator.share({ files: [file] })).then(() => savedVer(p, true)).catch(e => {
    if (e && e.name === "AbortError") return;  // the share menu was closed
    if (waited && e && e.name === "NotAllowedError") { waSet(WA_LBL.again); return; }  // the file took too long: the next tap sends it
    if (fmt === "docx") { try { localStorage.setItem(LS_NODOCX, "1"); } catch (x) {} waPrep(p); toast("This phone can't share Word files. Tap WhatsApp to send a PDF."); return; }
    toast("The share menu didn't open. Tap WhatsApp again.");
  });
}
function waSend(p) {
  const fmt = waFmt(), hit = fileCache.get(fileKey(p, fmt));
  if (hit && hit.blob && (!useHelper(fmt) || hit.b64)) { waGoNow(p, fmt, hit, false); return; }
  const t0 = Date.now(); waSet(WA_LBL.busy);
  waReady(p, fmt).then(h => {
    if (!document.getElementById("waGo")) return;
    if (Date.now() - t0 < 4000) waGoNow(p, fmt, h, true); else waSet(WA_LBL.again);
  }).catch(() => { waSet(WA_LBL.idle); toast("Couldn't build the file. Try again."); });
}
const sendLabel = fmt => canShareKind(fmt) ? "Send…" : isTouch() ? "Save & email" : "Save file";
async function sendNow(p, f) {
  const fmt = f.elements.fmt.value || "pdf", subject = f.elements.subject.value.trim(), message = f.elements.message.value;
  app.settings.send = { subject: sendUnfill(subject, p), fmt }; touchSettings();
  const blob = sendJob.blob; if (!blob) return;
  const name = fileBase(p) + (fmt === "pdf" ? ".pdf" : ".docx");
  if (useHelper(fmt) && sendJob.b64 && !helperFits(sendJob.b64)) { closeModal(); helperBig(p, name, blob); return; }
  if (useHelper(fmt) && sendJob.b64) {  // AC CamList Send opens the share menu with the Word file attached
    location.href = helperUrl(name, SEND_MIME.docx, subject, message, sendJob.b64, "mail");
    closeModal(); commitVer(p); toast("Opening the share menu…"); buzz("done");
    return;
  }
  const file = shareable(blob, name, blob.type || (fmt === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
  if (file && !(fmt === "docx" && noDocxShare())) {
    try { await outWrap(navigator.share({ files: [file], title: subject, text: message })); closeModal(); savedVer(p, true); }
    catch (e) {
      if (e && e.name === "AbortError") return;  // you closed the share menu
      if (fmt === "docx") {  // the phone won't attach Word files: remember it, and offer to save it instead (the next tap)
        try { localStorage.setItem(LS_NODOCX, "1"); } catch (x) {}
        const how = document.getElementById("sendHow"), go = document.getElementById("sendGo");
        if (how) { how.textContent = sendHowText("docx"); how.classList.add("warn"); }
        if (go) go.textContent = sendLabel("docx");
        return;
      }
      toast("The share menu didn't open. Try again.");
    }
    return;
  }
  // no sharing for this file here: save it, copy the message, and on a phone open an email with the subject and message filled in
  closeModal();
  try { await navigator.clipboard.writeText(subject + "\n\n" + message); } catch (e) {}
  if (await saveFile(name, blob)) savedVer(p);
  if (isTouch()) {
    setTimeout(() => { location.href = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(message); }, 700);
    toast(`${fmt === "docx" ? "Word file" : "PDF"} saved. Attach it to the email that opens.`);
  } else toast("File saved, and the message copied for your email.");
}
window.addEventListener("resize", fitPreview);
/* the dates bar (Shoot · Prep) stays one line (Ofir, 24.11): when it doesn't fit (a narrow phone, large text), a little tighter and smaller, nothing cut */
function fitDates() {
  const over = b => b.scrollWidth > b.clientWidth + 1 || [...b.querySelectorAll(".pd1-t")].some(t => t.scrollWidth > t.clientWidth + 1);
  document.querySelectorAll(".pdates1").forEach(b => { b.classList.remove("tight", "wrap");
    if (over(b)) b.classList.add("tight");
    if (over(b)) b.classList.add("wrap"); });   // still too long (a narrow phone, large text): Prep goes under Shoot, every word kept (28.12)
  fitName();
}
/* the production's name (Ofir 28.12): the largest size where its title holds one line, down to a floor; under it, two balanced lines, never cut */
// the size it was fitted to, per name, width and text size: a redraw draws it at once, so nothing moves a frame later (the edit
// switch keeps the row under the toolbar where it was; a name settling after it would push it)
const phFit = new Map(), phKey = nm => `${nm}|${innerWidth}|${getComputedStyle(document.documentElement).getPropertyValue("--fs-display")}`;
function fitName() {
  for (const h of document.querySelectorAll(".prod-head .ph-blk .ph-name")) {
    const t = h.querySelector(".t"); if (!t || !h.clientWidth) continue;
    const key = phKey(h.getAttribute("aria-label") || t.textContent);
    const cs = getComputedStyle(document.documentElement), px = n => parseFloat(cs.getPropertyValue("--fs-" + n)) || 0, w = h.clientWidth;
    const max = px("display"), one = px("4xl"), floor = px("3xl"); if (!max || !one || !floor) continue;
    t.style.whiteSpace = "nowrap"; let f = max; for (; f >= one; f -= .5) { t.style.fontSize = f + "px"; if (t.scrollWidth <= w) break; }
    t.style.whiteSpace = ""; if (f >= one) { phFit.set(key, f); continue; }
    for (f = px("5xl"); f >= floor; f -= .5) { t.style.fontSize = f + "px"; if (t.getBoundingClientRect().height <= parseFloat(getComputedStyle(t).lineHeight) * 2 + 1) break; }
    if (f < floor) { f = floor; t.style.fontSize = floor + "px"; }
    phFit.set(key, f);
  }
}
window.addEventListener("resize", domSoon);
/* the PDF helpers, with their fingerprints (integrity): a changed file is refused. From the site itself (lib/, kept on the phone by the
   service worker with the app), so a network that blocks the CDN doesn't stop a PDF; the CDN only when the site's copy can't be had */
const CDN = "https://cdnjs.cloudflare.com/ajax/libs/";
const PDF_LIBS = [["html2canvas", "html2canvas/1.4.1/html2canvas.min.js", "sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H", "lib/html2canvas-1.4.1.min.js"],
  ["jspdf", "jspdf/4.2.1/jspdf.umd.min.js", "sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3", "lib/jspdf-4.2.1.umd.min.js"]]   // 4.2.1: launch audit A6 (2.5.1 had CVE-2025-29907, CVE-2025-57810);
function loadScript(src, integrity) { return new Promise((res, rej) => { const s = document.createElement("script"); if (integrity) { s.integrity = integrity; s.crossOrigin = "anonymous"; } s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error("offline")); }; document.head.appendChild(s); }); }
// a file the phone can share (WhatsApp, Mail…): the File, or null where sharing files isn't possible
function shareable(blob, name, type) {
  const file = typeof File === "function" ? new File([blob], name, { type: type || blob.type }) : null;
  try { return file && navigator.canShare && navigator.canShare({ files: [file] }) ? file : null; } catch (e) { return null; }
}
// a printable PDF (lens cards, camera cards): shared, or saved when sharing isn't there
async function pdfOut(blob, name, share) {
  if (share) {
    const file = shareable(blob, name, "application/pdf");
    if (file) { try { await outWrap(navigator.share({ files: [file], title: name })); buzz("done"); return; } catch (err) { if (err && err.name === "AbortError") return; } }
    toast("Sharing isn't available here, so the PDF is saved instead.");
  }
  if (await saveFile(name, blob)) { buzz("done"); toast("PDF saved. Print it at actual size."); }
}
async function pdfLibs() {
  for (const [g, path, sri, own] of PDF_LIBS) if (!window[g]) {
    try { await loadScript(own, sri); } catch (e) { try { await loadScript(CDN + path, sri); } catch (e2) { throw new Error("libs"); } }
    if (!window[g]) throw new Error("libs");
  }
}
/* html2canvas (1.4.1) can't read the newer CSS colors (color(srgb …), oklch, lab…) that newer Chrome reports for color-mix and the like
   (Ofir's phone, 10.12): in the copy it draws, each such color is turned into plain rgb first */
const H2C_COLOR = /\b(color|oklch|oklab|lch|lab|hwb)\(/i;
const H2C_PROPS = ["color", "background-color", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color", "outline-color", "text-decoration-color", "column-rule-color", "caret-color", "fill", "stroke", "-webkit-text-stroke-color", "-webkit-text-fill-color"];
function h2cRgb(v, cx) {   // a color the canvas can draw, read back as rgba
  try { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = v; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; return `rgba(${r}, ${g}, ${b}, ${Math.round(a / 255 * 1000) / 1000})`; }
  catch (e) { return "rgba(0, 0, 0, 0)"; }
}
function h2cPlainColors(root) {
  const win = root.ownerDocument.defaultView || window, cv = root.ownerDocument.createElement("canvas"); cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true }); if (!cx) return;
  for (const el of [root, ...root.querySelectorAll("*")]) {
    const cs = win.getComputedStyle(el);
    for (const k of H2C_PROPS) { const v = cs.getPropertyValue(k); if (v && H2C_COLOR.test(v)) el.style.setProperty(k, h2cRgb(v, cx), "important"); }
    for (const k of ["box-shadow", "text-shadow", "background-image"]) { const v = cs.getPropertyValue(k); if (v && H2C_COLOR.test(v)) el.style.setProperty(k, "none", "important"); }
  }
}
/* every PDF's drawing goes through here */
const h2c = (node, opts) => window.html2canvas(node, { ...opts, onclone: (doc, el) => h2cPlainColors(el || doc.body) });
/* a lens or camera card PDF that couldn't be made: the helpers didn't load (the network), or the drawing failed (and why) */
const pdfMadeFail = err => toast(err && err.message === "libs" ? "The PDF tools didn't load. Check the connection and try again." : `The PDF couldn't be made${err && err.message ? ` (${String(err.message).slice(0, 80)})` : ""}. Try again.`);
// the first PDF needs the helpers from the internet; after that they're kept on the phone
const pdfFail = () => toast(typeof navigator !== "undefined" && navigator.onLine === false ? "The first PDF needs an internet connection. Word and Text work offline." : "The PDF couldn't be built here. Use Word or Text.");
/* where the pages end. A page ends between sections: a section that won't fit in what's left of the page starts the next one,
   so a section is never split, unless it is longer than a whole page (then it ends at a row). Before the first section, the details. */
function pageEnds(node, usable) {
  const top0 = node.getBoundingClientRect().top, H = node.scrollHeight, bot = el => el.getBoundingClientRect().bottom - top0;
  const secs = [...node.querySelectorAll(".cl-band, .cl-sec")].filter(el => !el.parentElement.closest(".cl-band")), cuts = [];   // a band of side-by-side sections is one block
  for (const el of node.querySelectorAll("[data-break]")) if (!el.closest(".cl-sec")) cuts.push(bot(el));
  for (const sc of secs) {
    cuts.push(bot(sc));
    if (sc.offsetHeight > usable) {   // too long for one page: it may end at a row (in two columns, where no row of the other column is cut)
      const rs = [...sc.querySelectorAll("[data-break]")].map(r => { const q = r.getBoundingClientRect(); return [q.top - top0, q.bottom - top0]; });
      for (const [, b] of rs) if (!rs.some(([t, b2]) => t < b - .5 && b2 > b + .5)) cuts.push(b);
    }
  }
  if (!secs.length) for (const el of node.querySelectorAll("[data-break]")) cuts.push(bot(el));
  cuts.sort((a, b) => a - b);
  const ends = [];
  for (let start = 0; start < H - 1;) {
    const limit = start + usable;
    if (limit >= H) { ends.push(H); break; }
    let best = start;
    for (const c of cuts) if (c > start + 40 && c <= limit) best = c;
    if (best === start) best = limit;
    ends.push(best); start = best;
  }
  return ends;
}
/* Format 3, as a newspaper: the sections measured in a column, then laid out page by page. Each page takes, in order, what fits
   in its left column, then in its right one; a section never cut (one taller than a whole column has one to itself). When the
   rest fits in the page's two columns, it is shared so the columns end about level. Returns [{L: [ids], R: [ids]}, ...] */
function flowPlan(p) { try { return flowPlan0(p); } catch (e) { return null; } }   // nowhere to measure (no page): the sections side by side
function flowPlan0(p) {
  if (typeof document === "undefined" || !document.body) return null;
  const mk = html => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;background:#fff;visibility:hidden"; d.innerHTML = html; document.body.appendChild(d); return d; };
  const host = mk(exportHtmlClean(p, { pdf: true, measure: true })), head = mk(`<div style="box-sizing:border-box;width:794px;padding:0 56px">${cleanTitleHtml(p, "Page 9 of 9")}</div>`);
  try {
    const band = host.querySelector(".cl-band"); if (!band) return null;
    const col = band.firstElementChild, secs = [...col.querySelectorAll(":scope > .cl-sec")];
    if (secs.length < 2) return null;
    const top0 = band.getBoundingClientRect().top, y0 = top0 - host.firstElementChild.getBoundingClientRect().top;
    const tops = secs.map(el => el.getBoundingClientRect().top - top0), end = col.getBoundingClientRect().bottom - top0;
    const items = secs.map((el, i) => ({ id: el.dataset.sec, h: (i + 1 < secs.length ? tops[i + 1] : end) - tops[i] }));
    const usable = 1123 - (40 + head.firstElementChild.offsetHeight + 10) - PG_BOTTOM, SLACK = 14;
    const pages = []; let i = 0, cap = usable - y0 - SLACK;
    while (i < items.length) {
      const rest = items.slice(i), sum = a => a.reduce((t, x) => t + x.h, 0);
      // what's left fits in this page's two columns: share it out, level
      let best = null;
      for (let k = 1; k <= rest.length; k++) { const a = sum(rest.slice(0, k)), b = sum(rest.slice(k)); if (a <= cap && b <= cap && (!best || Math.max(a, b) < best.m)) best = { k, m: Math.max(a, b) }; }
      if (best) { pages.push({ L: rest.slice(0, best.k).map(x => x.id), R: rest.slice(best.k).map(x => x.id) }); break; }
      const fill = () => { const out = []; let t = 0; while (i < items.length && t + items[i].h <= cap) { t += items[i].h; out.push(items[i++].id); } return out; };
      let L = fill();
      if (!L.length && !pages.length && cap < usable - SLACK) { pages.push({ L: [], R: [] }); cap = usable - SLACK; continue; }   // nothing fits under the details: start on page 2
      if (!L.length) L = [items[i++].id];   // taller than a column: it has the column to itself
      let R = fill(); if (!R.length && i < items.length && items[i].h > cap) R = [items[i++].id];
      pages.push({ L, R }); cap = usable - SLACK;
    }
    return pages.filter(pg => pg.L.length || pg.R.length);
  } finally { host.remove(); head.remove(); }
}
/* how many pages the PDF comes to (the preview says it) */
function pagePlan(p) {
  const clean = layoutOf() === "clean";
  const mk = html => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;background:#fff;visibility:hidden"; d.innerHTML = html; document.body.appendChild(d); return d; };
  const host = mk(exportHtml(p, { pdf: true })), head = clean ? mk(`<div style="box-sizing:border-box;width:794px;padding:0 56px">${cleanTitleHtml(p, "Page 9 of 9")}</div>`) : null;
  try {
    const TOP = 40, BOTTOM = clean ? PG_BOTTOM : 44, headH = head ? head.firstElementChild.offsetHeight : 0, bodyTop = clean ? TOP + headH + 10 : TOP;
    return { ends: pageEnds(host.firstElementChild, 1123 - bodyTop - BOTTOM), H: host.firstElementChild.scrollHeight };
  } finally { host.remove(); head?.remove(); }
}
/* the preview shows where the printed pages end: a dashed line with "Page 2" … across the paper, and the count by the title */
function pvPages(p) {
  const el = document.getElementById("pvPages"), paper = document.querySelector("#preview .pv-paper"); if (!el || !paper) return;
  paper.querySelectorAll(".pv-brk").forEach(x => x.remove());
  const pr = docPair(p);
  if (pr) {   // both units: each one's pages, the count of the two
    let total = 0; const docs = [...paper.querySelectorAll(":scope > .pv-u > *")];
    pr.forEach((u, i) => { if (docs[i]) total += pvPagesOf(u, docs[i], paper); });
    el.textContent = total ? `${total} page${total === 1 ? "" : "s"}` : ""; return;
  }
  const n = pvPagesOf(p, paper.firstElementChild, paper); el.textContent = n ? `${n} page${n === 1 ? "" : "s"}` : "";
}
function pvPagesOf(p, doc, paper) {
  try {
    const { ends, H } = pagePlan(p), n = ends.length;
    const cr = doc.querySelector(".cl-credit"), dr0 = doc.getBoundingClientRect(), k0 = dr0.height / (doc.offsetHeight || 1) || 1, extra = cr ? cr.getBoundingClientRect().height / k0 + 28 : 0;   // the preview's "Generated by" at the end (the PDF has it in each page's foot)
    const off = doc.offsetTop + doc.scrollHeight - extra - H;   // the preview has the title over the body; the PDF prints it in each page's header
    // a band across the paper where each new page starts, put in between the blocks, so it covers nothing; a cut inside a
    // two-column block (a section longer than a page) gets a line over the paper instead
    const dr = doc.getBoundingClientRect(), k = dr.height / (doc.offsetHeight || 1) || 1, lift = doc.scrollHeight - extra - H;   // the paper is shown shrunk
    const blocks = [...doc.querySelectorAll(".cl-band, .cl-sec, [data-break]:not(.cl-credit)")], y = el => (el.getBoundingClientRect().top - dr.top) / k - lift;
    const at = ends.slice(0, -1).map(e => blocks.find(el => y(el) >= e - 3));
    let shift = 0;
    ends.slice(0, -1).forEach((e, i) => {
      const b = document.createElement("div"), el = at[i]; b.innerHTML = `<span>Page ${i + 2} starts here</span>`;
      if (el && !el.parentElement.closest(".cl-band")) { b.className = "pv-brk pv-brk-in"; el.before(b); shift += b.offsetHeight; }
      else { b.className = "pv-brk"; b.style.top = off + e + shift + 12 + "px"; paper.appendChild(b); }
    });
    return n;
  } catch (e) { return 0; }
}
async function buildPdf(p) {
  const pr = docPair(p); if (!pr) return buildPdf1(p);
  let pdf = null; for (const u of pr) pdf = await buildPdf1(u, pdf);   // the 2nd unit from a new page, its pages counted on their own
  return pdf.output("blob");
}
async function buildPdf1(p, into) {
  await pdfLibs();
  const clean = layoutOf() === "clean";
  const mk = html => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;background:#fff"; d.innerHTML = html; document.body.appendChild(d); return d; };
  const host = mk(exportHtml(p, { pdf: true }));
  // the clean layout repeats its title line at the top of every page: "Mizrahi (1 out of 3)" … "Camera List"
  const stamp = verStamp(), head = clean ? mk(`<div style="box-sizing:border-box;width:794px;padding:0 56px;background:#fff">${cleanTitleHtml(p, "Page 9 of 9", stamp)}</div>`) : null;
  try {
    const node = host.firstElementChild;
    const PAGE_PX = 1123, TOP = 40, BOTTOM = clean ? PG_BOTTOM : 44, headH = head ? head.firstElementChild.offsetHeight : 0, credit = clean ? await creditImage().catch(() => null) : null;
    const bodyTop = clean ? TOP + headH + 10 : TOP, USABLE = PAGE_PX - bodyTop - BOTTOM, H = node.scrollHeight;
    const SCALE = Math.min(2, Math.sqrt(14e6 / (794 * Math.max(H, 1))));  // stay under mobile canvas limits
    const canvas = await h2c(node, { scale: SCALE, backgroundColor: "#ffffff" });
    const ends = pageEnds(node, USABLE);
    const pdf = into || new window.jspdf.jsPDF({ unit: "pt", format: "a4" });
    const pw = pdf.internal.pageSize.getWidth(), k = pw / 794, n = ends.length, logo = docLogoFor(p), lb = logoBox(logo);
    let s0 = 0;
    // the user's logo, where it was put, as see-through as set; in front of the text, or behind it (blended in under the type, so the type stays black)
    const op = logoOpacity(logo), behind = logoBehind(logo), lf = lb ? await logoFaded(logo, op) : null;
    const under = (cv, top, sc) => { if (!lf || !behind) return; const x = cv.getContext("2d"); x.globalAlpha = op; x.globalCompositeOperation = "multiply"; x.drawImage(lf.im, lb.x * sc, (lb.y - top) * sc, lb.w * sc, lb.h * sc); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; };
    const putLogo = () => lf && pdf.addImage(lf.url, op < 1 || /^data:image\/png/.test(logo.data) ? "PNG" : "JPEG", lb.x * k, lb.y * k, lb.w * k, lb.h * k);
    for (let i = 0; i < n; i++) {
      const e = ends[i], h = e - s0, c2 = document.createElement("canvas");
      c2.width = canvas.width; c2.height = Math.max(1, Math.round(h * SCALE));
      const ctx = c2.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c2.width, c2.height);
      ctx.drawImage(canvas, 0, Math.round(s0 * SCALE), canvas.width, c2.height, 0, 0, canvas.width, c2.height);
      under(c2, bodyTop, SCALE);
      if (i || into) pdf.addPage();
      if (behind) putLogo();   // in the margins, where no part of the page is drawn over it
      if (head) {
        head.firstElementChild.innerHTML = cleanTitleHtml(p, `Page ${i + 1} of ${n}`, stamp);
        const hc = await h2c(head.firstElementChild, { scale: 2, backgroundColor: "#ffffff" });
        under(hc, TOP, 2);
        pdf.addImage(hc.toDataURL("image/jpeg", 0.92), "JPEG", 0, TOP * k, pw, head.firstElementChild.offsetHeight * k);
      }
      pdf.addImage(c2.toDataURL("image/jpeg", 0.92), "JPEG", 0, bodyTop * k, pw, h * k);
      if (!behind) putLogo();
      if (credit) pdf.addImage(credit.data, "PNG", (794 - credit.w) / 2 * k, (PAGE_PX - 14 - credit.h) * k, credit.w * k, credit.h * k);   // "Generated by", at the foot of the page, in the middle
      s0 = e;
    }
    return into === undefined ? pdf.output("blob") : pdf;
  } finally { host.remove(); head?.remove(); }
}
let DL;
async function saveFile(filename, data) {
  if (DL === undefined) { try { DL = window.claude && typeof window.claude.use === "function" ? await window.claude.use("downloads") : null; } catch (e) { DL = null; } }
  if (!DL) {  // nowhere to save here: the text goes to the clipboard instead
    if (/\.txt$/.test(filename) && typeof data === "string") { copyText(data); return false; }
    toast("Files can't be saved in this view. Try Text."); return false;
  }
  try { await DL.save({ filename, data }); return true; }
  catch (e) {
    if (e && e.code === "declined") return false;
    toast(e && e.code === "rate_limited" ? "A download prompt is already open." : "The file couldn't be saved here. Try again, or Send it.");
    return false;
  }
}
function copyText(text, done) {
  const fallback = () => {
    const box = document.getElementById("copyFallback");
    if (!box) return;
    box.innerHTML = `<div class="field" style="padding-bottom:12px"><label for="copyArea">Copy this text</label><textarea class="copybox" id="copyArea" readonly></textarea></div>`;
    const ta = document.getElementById("copyArea"); ta.value = text; ta.focus(); ta.select();
  };
  try { navigator.clipboard.writeText(text).then(() => done ? done() : toast("List copied"), fallback); } catch (e) { fallback(); }
}

