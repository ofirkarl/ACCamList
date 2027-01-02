/* ---------- Multicam: a sideways swipe moves from camera to camera (the unit shown, in letter order), then to Compare. The page
   in front follows the finger; the next one waits under it and comes up as the front one slides away ---------- */
function camStops(p) {
  const list = camsOf(p), two = camTwo(p), u = two && camUnitShown(p), shown = two ? list.filter(x => !!x.u2 === u) : list;
  return [...shown.map(c => ({ k: c.k, c })), ...(list.length > 1 ? [{ cmp: true }] : [])];
}
function camStopHere(p) { const st = camStops(p), c = camSel(p); return app.camCmp && camsOf(p).length > 1 ? st.findIndex(x => x.cmp) : st.findIndex(x => x.c === c); }
function camStopHtml(p, s) { const make = camsOf(p).length ? `<button type="button" class="btn primary cam-create" ${camPrintable(p).length ? "" : "disabled"}>Create cards</button>` : ""; return (s.cmp ? camCompareHtml(p, camOrdered(p)) : camFormHtml(p, s.c)) + make; }
const cs = { ok: false, dir: 0, side: 0, under: null };
function csUnder(side) {
  csDrop();
  const p = cur(), st = camStops(p), to = st[camStopHere(p) + side], live = document.querySelector(".cam-page:not(.cam-under)"); if (!to || !live) return null;
  const u = document.createElement("section"); u.className = "pad cam-page cam-under"; u.setAttribute("aria-hidden", "true"); u.inert = true;
  u.innerHTML = camStopHtml(p, to);
  // beside the live page, in the same layer, so the live one stays in front
  Object.assign(u.style, { top: live.offsetTop + "px", left: live.offsetLeft + "px", width: live.offsetWidth + "px" });
  live.parentElement.insertBefore(u, live); live.classList.add("cam-front");
  Object.assign(cs, { under: u, side, to }); return u;
}
function csDrop() { if (cs.under) { cs.under.remove(); cs.under = null; } cs.side = 0; const live = document.querySelector(".cam-page:not(.cam-under)"); if (live) { live.classList.remove("cam-front"); live.style.transition = live.style.transform = ""; } }
function csMove(x, how) {
  const live = document.querySelector(".cam-page:not(.cam-under)"); if (!live) return;
  live.style.transition = how; live.style.transform = x ? `translateX(${x}px)` : "";
  if (cs.under) { const k = Math.min(1, Math.abs(x) / innerWidth); cs.under.style.transition = how === "none" ? "none" : how.replace("transform", "transform") + ", opacity .22s"; cs.under.style.transform = `scale(${.94 + .06 * k})`; cs.under.style.opacity = String(.55 + .45 * k); }
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("touchstart", e => {
    cs.ok = false; cs.dir = 0;
    if (e.touches.length !== 1 || app.view !== "cams" || document.getElementById("modal") || document.body.classList.contains("kb-up")) return;
    const t = e.target; if (!t.closest || !t.closest(".cam-page") || t.closest("input, textarea, select, [data-drag], [data-noswipe]")) return;
    for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return;
    Object.assign(cs, { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), ok: true });
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!cs.ok || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - cs.x, dy = e.touches[0].clientY - cs.y;
    if (!cs.dir) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { cs.ok = false; return; } if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.8) cs.dir = 1; else return; }
    if (swCalm()) return;
    const p = cur(), side = dx < 0 ? 1 : -1, edge = !camStops(p)[camStopHere(p) + side];
    if (!edge && cs.side !== side) csUnder(side);
    if (edge && cs.under) csDrop();
    csMove(edge ? dx * .25 : dx, "none");   // at the first or the last it gives a little, then springs back
  }, { passive: true });
  const back = () => { csMove(0, `transform .26s ${swEase}`); setTimeout(() => { if (!cs.ok) csDrop(); }, 280); };
  document.addEventListener("touchend", e => {
    if (!cs.ok) return; cs.ok = false; if (!cs.dir) return;
    const c = e.changedTouches[0], dx = c.clientX - cs.x, dy = c.clientY - cs.y, dt = Date.now() - cs.t, p = cur();
    const side = dx < 0 ? 1 : -1, to = camStops(p)[camStopHere(p) + side];
    const go = to && Math.abs(dx) >= Math.abs(dy) * 1.8 && (Math.abs(dx) > innerWidth * .3 || (Math.abs(dx) > 50 && dt < 300));
    if (!go) { back(); return; }
    buzz("tap");
    const land = () => { if (to.cmp) app.camCmp = true; else { app.camK = to.k; app.camCmp = false; } app.camU = undefined; rerenderKeepScroll(); csDrop(); };
    if (swCalm() || (!cs.under && !csUnder(side))) { land(); return; }
    csMove(-side * innerWidth * 1.05, `transform .24s ${swEase}`); cs.under.style.transition = `transform .24s ${swEase}, opacity .24s`; cs.under.style.transform = "scale(1)"; cs.under.style.opacity = "1";
    setTimeout(land, 230);
  }, { passive: true });
  document.addEventListener("touchcancel", () => { if (cs.ok) { cs.ok = false; back(); } }, { passive: true });
}
/* a camera's field labels are words alone: a value under its label starts on the label's line (Ofir 20.12) */
const NONE_PV = `<span class="cr-none">None</span>`;   // wireless video or focus set to none on purpose
function camFormHtml(p, c) {
  const v = camVals(p, c), e = camE(c), k = esc(c.k), has = !!(e || c.name);
  const chev = `<svg class="cr-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  const inp = (f, val, ph, more, cls) => `<input class="cr-in${cls ? " " + cls : ""}" data-camf="${f}" data-k="${k}" value="${esc(val || "")}" placeholder="${ph}" autocomplete="off" dir="auto" ${more || ""}>`;
  // a cell: its label over a picked value (a menu), a typed value, or a value shown; two cells to a row, like the card
  // a menu: a small caret by its label (so the value keeps the whole width); a tap anywhere on it opens the choices
  const caret = `<svg class="cr-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>`;
  const cPick = (kk, label, val, sub) => ({ l: label.replace(/(\S+)$/, `<span class="nw">$1${caret}</span>`),   // the caret keeps to its last word when a label wraps
     h: `<button type="button" class="cr-pick" data-act="cam-pick" data-k="${kk}" aria-label="${esc(label)}"><span class="cr-pv">${val || `<span class="cr-ph">Choose</span>`}</span></button>`, sub });
  // a typed value: its label read out by a screen reader too, not only shown beside it (launch audit V15)
  const cIn = (f, label, val, ph, more, cls) => ({ l: label, h: inp(f, val, ph, `aria-label="${esc(String(label).replace(/<[^>]*>/g, "").trim())}" ${more || ""}`, cls) });
  const cInfo = (label, val, sub) => ({ l: label, h: `<span class="cr-pv cr-info">${val || "—"}</span>`, sub });
  const scanSub = esc([v.sensorMm, v.sensorNote].filter(Boolean).join(" · "));
  const row = (a, b, cls) => `<div class="cam-row dual${cls ? " " + cls : ""}${b ? "" : " one"}"><span class="cr-l">${a.l}</span>${b ? `<span class="cr-l">${b.l}</span>` : ""}${a.h}${b ? b.h : ""}${a.sub !== undefined || (b && b.sub !== undefined) ? `<span class="cr-sub">${a.sub || ""}</span>${b ? `<span class="cr-sub">${b.sub || ""}</span>` : ""}` : ""}</div>`;
  const row3 = (a, b, d) => `<div class="cam-row dual tri"><span class="cr-l">${a.l}</span><span class="cr-l">${b.l}</span><span class="cr-l">${d.l}</span>${a.h}${b.h}${d.h}</div>`;
  const fileHtml = v.fileA ? `${esc(v.fileA)} <span class="mono">${v.px}</span>` : `<span class="mono">${v.px}</span>`;
  let rec = "";
  if (!has) rec = `<p class="hint cam-first">Choose the camera, and its recording choices show here.</p>`;
  else {
    const media = v.cards.length ? (() => { const [a, b0] = splitTail(cardLabel(ITEM.get(c.rec.card)?.it.name || "", e.it.name)), b = v.gbAsk && c.rec.gb ? camGb(c.rec.gb) : b0; const m = cPick("card", "Media", a ? esc(a) + (b ? ` <span class="cr-d">· ${esc(b)}</span>` : "") : ""); m.sub = v.per ? `${v.per} a card` : v.gbAsk ? "Tap to choose its size" : ""; return m; })()
      : cIn("mediaT", "Media", c.mediaT, "Type and size");
    const size = null;
    if (v.prof) rec = `<div class="cam-grp">${row(cPick("codec", "Codec", esc(v.codec), ""), cPick("fps", "Frame rate", v.fps ? `${fpsLabel(v.fps)} fps` : "", "Not printed"))}
      ${row(v.scans ? (v.scans.length > 1 ? cPick("scan", "Sensor coverage", esc(v.sensor), scanSub) : cInfo("Sensor coverage", esc(v.sensor), scanSub)) : v.outOnly ? cIn("sensorT", "Sensor coverage", c.sensorT, "e.g. FF 4.2K") : cPick("sensor", "Sensor coverage", esc(v.sensor)))}
      ${row((v.outOnly || v.multi || v.scans) && v.modes > 1 ? cPick("mode", "File resolution", fileHtml) : cInfo("File resolution", fileHtml))}
      ${size ? row(media, size, "t-gb") : row(media)}</div>`;
    else rec = `<div class="cam-grp">${row(cIn("codecT", "Codec", c.codecT, "e.g. ProRes 422 HQ"), cIn("sensorT", "Sensor coverage", c.sensorT, "e.g. S35 4K"))}${row(cIn("fileT", "File resolution", c.fileT, "e.g. UHD 3840×2160"), media)}</div>`;
  }
  const notes = (c.notes || []).map((n, i) => `<div class="cam-row in note"><span class="cr-v"><input class="cr-in cr-nt" data-camnote="t" data-i="${i}" data-k="${k}" value="${esc(n.t || "")}" placeholder="Title, e.g. Lens" maxlength="24" autocomplete="off" dir="auto" enterkeyhint="next" aria-label="Note title"><input class="cr-in" data-camnote="v" data-i="${i}" data-k="${k}" value="${esc(n.v || "")}" placeholder="Text" maxlength="60" autocomplete="off" dir="auto" aria-label="Note text"></span><button type="button" class="iconbtn cr-x-del" data-act="cam-note-del" data-i="${i}" aria-label="Remove this note">×</button></div>`).join("");
  const others = camsOf(p).filter(x => x !== c && (camE(x) || x.name)).length;
  return `<div class="cam-head" style="--c:${c.col}">
      <button type="button" class="cam-ring" data-act="cam-pick" data-k="letter" aria-label="Camera ${esc(c.L)}: letter and color">${esc(c.L)}</button>
      <button type="button" class="ch-cam" data-act="cam-pick" data-k="cam"><span class="ch-n">${v.mk ? `<span class="ch-mk">${esc(v.mk)}</span>` : ""}<span class="ch-md${has ? "" : " ph"}">${esc(v.md || "Choose a camera")}</span></span>${chev}</button>
      <span class="ch-acts">${others ? `<button type="button" class="iconbtn ch-ico" data-act="cam-pick" data-k="copy" aria-label="Copy another camera's setup" title="Copy setup">${CAM_COPY_ICON}</button>` : ""}<button type="button" class="iconbtn ch-ico del" data-act="cam-del" aria-label="Delete camera ${esc(c.L)}" title="Delete camera">${TRASH_ICON}</button></span>
    </div>
    <div class="cam-grp">${row(cIn("op", "Camera operator", c.op, "Name", 'data-sug="camCrew" enterkeyhint="next"'), cIn("fp", "Focus puller", c.fp, "Name", 'data-sug="camCrew" enterkeyhint="done"'), "t-crew")}</div>
    ${rec}
    <div class="cam-grp">${!c.vid && c.vidU ? row(cPick("vid", "Wireless video", NONE_PV)) : row3(cPick("vid", "Wireless video", c.vid ? esc(c.vid) : ""), cIn("sn", "TX SN", c.sn, "0000", 'inputmode="numeric" enterkeyhint="next" aria-label="Transmitter: last 4 digits of its serial number"'), cIn("snr", "RX SN", c.snr, "", 'inputmode="numeric" enterkeyhint="done" aria-label="Receiver: last 4 digits of its serial number"'))}
      ${!c.foc && c.focU ? row(cPick("foc", "Focus", NONE_PV)) : row(cPick("foc", "Focus", c.foc ? esc(c.foc) : ""), cIn("ch", "Ch / freq", c.ch, "Ch 3", 'enterkeyhint="done" aria-label="Channel or frequency"'), "t-ch")}</div>
    <div class="cam-grp cam-notes">${notes}${(c.notes || []).length < 2 ? `<button type="button" class="cam-row add-note" data-act="cam-note-add"><span class="cr-l">Notes</span><span class="cr-ph">+ Add a line</span></button>` : ""}</div>`;
}
/* all the cameras side by side, one column each; two focus units on the same channel are marked */
/* two cameras that would fight: the same focus system on the same channel, or the same wireless video serial; the other camera's letter */
function camClash(list, c, k) {
  if (k === "foc") { if (!(c.ch || "").trim()) return ""; const o = list.find(x => x !== c && norm(x.ch || "").trim() === norm(c.ch).trim() && norm(x.foc || "").trim() === norm(c.foc || "").trim()); return o ? o.L : ""; }
  if (k === "vid") {  // the same transmitter or receiver (model and serial) on two cameras
    const t = (c.sn || "").trim(), r = (c.snr || "").trim(); if (!t && !r) return "";
    const o = list.find(x => x !== c && norm(x.vid || "").trim() === norm(c.vid || "").trim() && ((t && (x.sn || "").trim() === t) || (r && (x.snr || "").trim() === r))); return o ? o.L : ""; }
  return "";
}
function camCompareHtml(p, list) {
  const vs = list.map(c => camVals(p, c)), n = list.length;
  const clash = (c, i) => camClash(list, c, "foc");
  const td = (a, s, cls) => `<td${cls ? ` class="${cls}"` : ""}>${a ? `<span class="cv">${a}</span>` : `<span class="na">—</span>`}${s ? `<span class="s">${s}</span>` : ""}</td>`;
  const rows = [
    ["Camera operator", (c, v) => td(esc(c.op || ""))],
    ["Sensor coverage", (c, v) => td(esc(v.sensor), esc(v.sensorMm))],
    ["File resolution", (c, v) => td(v.px ? `<span class="mono">${v.px}</span>` : esc(v.file), esc([v.fileA, v.codec].filter(Boolean).join(" · ")))],
    ["Media", (c, v) => td(esc(v.media), v.per ? esc(v.per) : "")],
    ["Wireless video", (c, v) => { const x = camClash(list, c, "vid"); return td(esc(c.vid || ""), [esc(camSnText(c)), x ? `same as ${x}!` : ""].filter(Boolean).join(" · "), x ? "clash" : ""); }],
    ["Focus puller", (c, v) => td(esc(c.fp || ""))],
    ["Focus", (c, v, i) => { const x = clash(c, i); return td(esc([c.foc, c.ch].filter(Boolean).join(" · ")), x ? `Same as ${x}!` : "", x ? "clash" : ""); }]];
  if (list.some(c => camNotes(c).length)) rows.push(["Notes", c => td(camNotes(c).map(x => esc([x.t, x.v].filter(Boolean).join(": "))).join("<br>"))]);
  if (camTwo(p)) rows.unshift(["Unit", c => td(c.u2 ? "2nd Unit" : "Main Unit")]);
  return `<div class="cmp-wrap"><table class="cmp" style="--n:${n}"><thead><tr>${list.map((c, i) => `<th scope="col" style="--c:${c.col}"><button type="button" data-act="cam-sel" data-k="${esc(c.k)}" aria-label="Open camera ${esc(c.L)}"><span class="cl">${esc(c.L)}</span><span class="mk">${esc(vs[i].mk)}</span><span class="md">${esc(vs[i].md || "—")}</span></button></th>`).join("")}</tr></thead>
    <tbody>${rows.map(([label, f]) => `<tr class="band"><th colspan="${n}" scope="colgroup">${label}</th></tr><tr>${list.map((c, i) => f(c, vs[i], i)).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="hint cam-cmp-hint">Tap a camera's letter to fill in its card.</p>`;
}
/* the choices for one row of the card, in a sheet: the same choices as the Media Calculator's */
function camPicker(k) {
  const p = cur(), c = camPicked(p); if (!c) return;
  const e = camE(c);
  const opt = (v, on, a, b, more) => `<button type="button" class="mc-opt${on ? " on" : ""}" data-act="cam-set" data-k="${k}" data-v="${esc(String(v))}" aria-pressed="${on}"${more || ""}><span class="t-a">${a}</span>${b ? `<span class="t-b">${b}</span>` : ""}</button>`;
  const grp = t => `<div class="mc-grp">${esc(t)}</div>`;
  const search = ph => `<label class="mc-search cs-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input type="search" data-camq placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="search"></label>`;
  const sheet = (title, top, body, end) => { showModal(`<div class="sheet cam-sheet"><div class="cs-head"><h3 class="plain">${title}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>${top || ""}<div class="mc-panel cs-list">${body}</div>${end || ""}</div>`); };
  if (k === "letter") {
    const unit = camTwo(p) ? `<div class="seg sm cs-unit" role="group" aria-label="Unit">${[["", "Main Unit"], ["2", "2nd Unit"]].map(([v, t]) => `<button type="button" data-act="cam-unit" data-v="${v}" aria-pressed="${!!c.u2 === !!v}">${t}</button>`).join("")}</div>` : "";
    sheet(`Camera ${esc(c.L)}`, `<p class="hint cs-note">${unit ? "Its unit, its letter" : "Its letter"} (taken by another camera: the two swap) and its color.</p>${unit}`, `<div class="mc-chips">${CAM_LETTERS.map(L => opt(L, c.L === L, L)).join("")}</div>`,
      `<div class="cs-cols" role="group" aria-label="Color">${CAM_COLORS.map(x => `<button type="button" class="ch-sw${x === c.col ? " on" : ""}" style="--k:${x}" data-act="cam-col" data-v="${x}" aria-pressed="${x === c.col}" aria-label="Color ${CAM_COLORS.indexOf(x) + 1}"></button>`).join("")}</div>`); return;
  }
  if (k === "copy") {
    const others = camsOf(p).filter(x => x !== c && (camE(x) || x.name));
    sheet("Copy setup from", `<p class="hint cs-note">The camera, how it records, media and systems. Not the people, serial or channel.</p>`,
      others.map(x => { const nm = camName(x); return `<button type="button" class="mc-opt cs-cam" data-act="cam-copy" data-k="${esc(x.k)}"><span class="cam-mini" style="--k:${x.col}">${esc(x.L)}</span><span class="t-a">${esc([nm.mk, nm.md].filter(Boolean).join(" "))}</span>${x.op ? `<span class="t-b" dir="auto">${esc(x.op)}</span>` : ""}</button>`; }).join("")); return;
  }
  if (k === "cam") {
    const us = camUnitSrcs(p, c), from = us.some(s => camLines(s).length) ? us : camSrcs(p), qn = new Map();
    for (const s of from) for (const [id, l] of camLines(s)) qn.set(id, (qn.get(id) || 0) + lineQty(l));
    const onList = [...qn].map(([id, n]) => opt(id, c.id === id, esc(shortName(ITEM.get(id).it.name)), n > 1 ? `${n} on the list` : "On the list")).join(""), h = camHome(p, c);
    // every camera under its maker's name, the makers in the catalog's order
    const byMk = new Map(); for (const id of mcFreeCams(p.browse ? "any" : h.houseId)) { const b = ITEM.get(id).it.brand || "Other"; if (!byMk.has(b)) byMk.set(b, []); byMk.get(b).push(id); }
    const all = [...byMk.keys()].sort(brandSort).map(b => grp(b) + byMk.get(b).map(id => opt(id, c.id === id, esc(ITEM.get(id).it.name), "", ` data-n="${esc(norm(ITEM.get(id).it.name))}"`)).join("")).join("");
    sheet("Camera", search("Search cameras"), (onList ? grp("On the list") + onList : "") + `<div class="cs-all">${grp(p.browse ? "All cameras" : `All cameras at ${houseById(h.houseId)?.name || "the rental house"}`)}${all}</div>`
      + `<form class="cs-other" id="camOther" autocomplete="off"><input name="n" maxlength="60" placeholder="Not listed? Type its name" aria-label="Another camera, by name" dir="auto" value="${esc(c.id ? "" : c.name || "")}"><button class="btn sm" type="submit">Use</button></form>`);
    const on = document.querySelector("#modal .mc-opt.on"); if (on) on.scrollIntoView({ block: "center" });
    return;
  }
  if (k === "vid" || k === "foc") {  // wireless video or focus: makers and models, and the ones on the list first
    const us = p.browse ? [] : camUnitSrcs(p, c), now = c[k] || "", flat = camDevFlat(k);
    // the rental house's own (no list: every house's, each with the houses that have it)
    const houses = p.browse ? HOUSES.map(h => h.id) : [...new Set([camHome(p, c).houseId, ...us.map(s => s.houseId)])].filter(Boolean);
    const at = camDevAt(k, houses), have = flat.filter(d => at.has(d.full));
    const onList = [...new Set(us.flatMap(s => camDevOnList(s, k)))].map(f => flat.find(d => d.full === f)).filter(Boolean);
    const where = d => houses.length > 1 ? [...at.get(d.full) || []].map(id => (houseById(id) || {}).name || id).map(x => esc(x.split(" ")[0])).join(" · ") : "";
    const one = (d, sub) => opt(d.full, now === d.full, `${esc(d.mk)} <b>${esc(d.m)}</b>`, sub || "", ` data-n="${esc(norm(d.full))}"`);
    const custom = now && !have.some(d => d.full === now) && !onList.some(d => d.full === now) ? grp("Typed") + opt(now, true, esc(now), "", ` data-n="${esc(norm(now))}"`) : "";
    const makers = [...new Set(have.map(d => d.mk))];
    const none = opt("__none", !now && !!c[k + "U"], "None", k === "vid" ? "No wireless video on this camera" : "No wireless focus on this camera");
    sheet(k === "vid" ? "Wireless video" : "Focus", search(k === "vid" ? "Search wireless video" : "Search focus systems"),
      none + custom + (onList.length ? grp("On the list") + onList.map(d => one(d)).join("") : "") + `<div class="cs-all">${makers.map(mk => grp(mk) + have.filter(d => d.mk === mk).map(d => one(d, where(d))).join("")).join("")}</div>`
      + `<form class="cs-other" id="camDevOther" data-k="${k}" autocomplete="off"><input name="n" maxlength="60" placeholder="Not listed? Type it" aria-label="Another device, by name" dir="auto"><button class="btn sm" type="submit">Use</button></form>`);
    return;
  }
  if (!e) return;
  const h = camHome(p, c); c.rec = c.rec || {}; recEnsure(c, e, h);
  const r = recResult(c, e), cd = r.c, md = r.md; if (!r.prof && k !== "card") return;
  const parts = (cd ? cd.m : []).map(x => ({ m: x, ...modeParts(x[0]) })), now = parts.find(x => x.m === md) || parts[0];
  const outOnly = parts.length && parts.every(x => !x.out && OUT_ONLY.test(x.sensor)), px = x => `${x.m[1]}×${x.m[2]}`;
  if (k === "codec") sheet("Codec", "", r.prof.map(x => opt(x.n, x === cd, esc(x.n))).join(""));
  else if (k === "scan") { const v = camVals(p, c); sheet("Sensor coverage", `<p class="hint cs-note">The part of the sensor this file is read from. ≈ an area worked out from the pixel size.</p>`, (v.scans || []).map(x => opt(x.n, x.n === v.sensor, esc(x.n), esc([x.mm ? x.mm + " mm" : "", x.note].filter(Boolean).join(" · ")))).join("")); }
  else if (k === "sensor") sheet("Sensor coverage", "", [...new Set(parts.map(x => x.sensor))].map(sn => opt(sn, now && sn === now.sensor, esc(sensorText(sn)))).join(""));
  else if (k === "mode") sheet("File resolution", `<p class="hint cs-note">${outOnly ? "The file this camera records." : `The files ${esc(sensorText(now.sensor))} makes.`}</p>`,
    parts.filter(x => outOnly || x.sensor === now.sensor).map(x => opt(x.m[0], x === now, esc(outOnly ? x.sensor : x.out || (x.sensor.match(/\b\d+(?:\.\d+)?K\b/) || [""])[0] || px(x)), px(x))).join(""));
  else if (k === "fps") sheet("Frame rate", `<p class="hint cs-note">For the recording time only. It isn't printed on the card.</p>`, `<div class="mc-chips">${REC_FPS.filter(f => !md || f <= md[3]).map(f => opt(f, c.rec.fps === f, fpsLabel(f))).join("")}</div>`);
  else if (k === "gb") {  // a card the catalog names without its size
    const one = g => { const t = recResult({ rec: { ...c.rec, gb: g } }, e).per; return opt(g, c.rec.gb === g, camGb(g), t ? fmtDur(t) : ""); };
    sheet("Media size", `<p class="hint cs-note">The catalog doesn't say this card's size. With the recording time each size holds.</p>`, (mediaSizesOf(c.rec.card) || []).map(one).join(""));
  }
  else if (k === "card") {
    const choices = camCardChoices(p, c, e), types = [...new Set(choices.map(x => x.type))];
    // a card named with its size is one row; one named without it: its name, then its sizes to choose from
    const one = x => { const [a, b] = splitTail(cardLabel(x.name, e.it.name)), g = mediaSizes(x.name, x.type), at = c.rec.card === x.id;
      if (!g) { const t = recResult({ rec: { ...c.rec, card: x.id, gb: 0 } }, e).per; return opt(x.id, at, esc(a) + (b ? ` · ${esc(b)}` : ""), t ? fmtDur(t) : "").replace('class="mc-opt', 'class="mc-opt wrap'); }
      const chip = gb => { const t = recResult({ rec: { ...c.rec, card: x.id, gb } }, e).per, on = at && c.rec.gb === gb;
        return `<button type="button" class="mc-opt stack${on ? " on" : ""}" data-act="cam-set" data-k="card" data-v="${x.id}@${gb}" aria-pressed="${on}" aria-label="${esc(a)} ${camGb(gb)}"><span class="t-a">${camGb(gb)}</span>${t ? `<span class="t-b">${fmtDur(t)}</span>` : ""}</button>`; };
      return `<div class="mc-cn${at ? " on" : ""}"><span>${esc(/card|drive|ssd|mag/i.test(a) ? a : a + " card")}</span>${b ? `<span class="t-b">${esc(b)}</span>` : ""}</div><div class="mc-chips">${g.map(chip).join("")}</div>`; };
    sheet("Media", `<p class="hint cs-note">With the recording time each one holds.</p>`, types.length > 1 ? types.map(t => grp(t) + choices.filter(x => x.type === t).map(one).join("")).join("") : choices.map(one).join(""));
  }
}
function camSetVal(p, c, k, v) {
  if (k === "letter") { const o = camsOf(p).find(x => x !== c && x.L === v); if (o) o.L = c.L; c.L = v; return; }  // a letter taken: the two cameras swap
  if (k === "cam") { if (c.id !== v && ITEM.has(v)) { c.id = v; c.name = ""; delete c.from; c.rec = {}; const l = [...camUnitSrcs(p, c), ...camSrcs(p)].map(s => s.items[v]).find(Boolean); if (l && l.rec) c.rec = clone(l.rec); } return; }
  if (k === "vid" || k === "foc") {
    if (v === "__none") { c[k] = ""; c[k + "U"] = 1; if (k === "vid") { c.sn = ""; c.snr = ""; } else c.ch = ""; return; }   // none on this camera: its fields go too, and the list's free units stay off it
    c[k] = String(v).slice(0, 60); c[k + "U"] = 1; return; }
  if (k === "scan") { c.rec = c.rec || {}; c.rec.scan = String(v).slice(0, 60); return; }
  const e = camE(c); if (!e) return;
  const h = camHome(p, c); c.rec = c.rec || {}; recEnsure(c, e, h); recSet(c, e, h, k, v);
}
/* one camera's setup onto another: the camera, how it records, its media and the systems; not the letter, color, people, serial or channel */
function camCopy(p, to, from) {
  const keep = { id: to.id, name: to.name, rec: clone(to.rec), vid: to.vid, foc: to.foc, codecT: to.codecT, sensorT: to.sensorT, fileT: to.fileT, mediaT: to.mediaT };
  const marks = { from: to.from, vidU: to.vidU, focU: to.focU };
  Object.assign(to, { id: from.id || "", name: from.name || "", rec: clone(from.rec), vid: from.vid || "", foc: from.foc || "", codecT: from.codecT || "", sensorT: from.sensorT || "", fileT: from.fileT || "", mediaT: from.mediaT || "" });
  if (to.id !== keep.id) delete to.from; if (to.vid) to.vidU = 1; if (to.foc) to.focU = 1;  // copied: the user's
  return () => Object.assign(to, keep, marks);
}
/* a typed field: kept as you type */
function camField(p, t) {
  const c = camsOf(p).find(x => x.k === t.dataset.k); if (!c) return;
  if (t.dataset.camnote) { const n = (c.notes || [])[Number(t.dataset.i)]; if (n) { n[t.dataset.camnote] = t.value.slice(0, t.dataset.camnote === "t" ? 24 : 60); camSave(p); } return; }
  const f = t.dataset.camf;
  if (f === "sn" || f === "snr") { const d = t.value.replace(/\D/g, "").slice(-4); if (d !== t.value) t.value = d; c[f] = d; }  // the last 4 digits, even from a whole serial pasted in
  else { c[f] = t.value.slice(0, 60); if (f === "vid" || f === "foc") c[f + "U"] = 1; }  // typed: the user's own
  camSave(p);
}
/* ----- the printed card: white paper whatever the theme; sizes in --u (1mm on the standard card) ----- */
const CC_CLOCK = `<svg class="cc-ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
/* the card's layout: the order of its fields (two columns, left then right) and the ones hidden; one layout for every card */
const CC_KEYS = ["op", "fp", "sensor", "file", "media", "vid", "foc", "notes"];
const CC_NAMES = { op: "Camera operator", fp: "Focus puller", sensor: "Sensor coverage", file: "File resolution", media: "Media", vid: "Wireless video", foc: "Focus", notes: "Notes" };
function camLayout() {
  const L = app.settings.camLayout || {}, order = (L.order || []).filter(k => CC_KEYS.includes(k));
  return { order: [...new Set([...order, ...CC_KEYS])], hidden: (L.hidden || []).filter(k => CC_KEYS.includes(k)) };
}
function camLayoutSet(order, hidden) { const L = camLayout(); app.settings.camLayout = { order: [...new Set([...(order || L.order).filter(k => CC_KEYS.includes(k)), ...CC_KEYS])], hidden: (hidden || L.hidden).filter(k => CC_KEYS.includes(k)) }; touchSettings(); }
function camCardHtml(p, c, bw, edit) {
  const v = camVals(p, c), na = `<span class="cc-na">—</span>`;
  const f = (k, l, a, s) => `<div class="cc-f" data-fk="${k}"><div class="cc-l">${l}</div><div class="cc-v">${a || na}</div>${s !== undefined ? `<div class="cc-s">${s || "&nbsp;"}</div>` : ""}${edit ? `<button type="button" class="cc-hide" data-act="cl-hide" data-fk="${k}" aria-label="Hide ${CC_NAMES[k]}">×</button>` : ""}</div>`;
  const nm = camProdName(p), when = camWhen(p, c), notes = camNotes(c);
  const prod = nm || when ? `<div class="cc-prod">${nm ? `<div dir="auto">${esc(nm)}</div>` : ""}${when ? `<div class="cc-when">${esc(when)}</div>` : ""}</div>` : "";
  const dirs = x => x ? `<span dir="auto">${esc(x)}</span>` : "";
  const cell = {
    op: () => f("op", "Camera operator", dirs(c.op)), fp: () => f("fp", "Focus puller", dirs(c.fp)),
    sensor: () => f("sensor", "Sensor coverage", esc(v.sensor), esc(v.sensorMm)), file: () => f("file", "File resolution", v.px ? `${v.fileA ? esc(v.fileA) + " " : ""}<span class="cc-mono">${v.px}</span>` : esc(v.file), esc(v.codec)),
    media: () => f("media", "Media", esc(v.media), v.per ? `${CC_CLOCK}${esc(v.per)} a card` : ""), vid: () => f("vid", "Wireless video", dirs(c.vid), esc(camSnText(c))),
    foc: () => f("foc", "Focus", dirs(c.foc), esc(c.ch || "")),
    // the notes: each its own field; while arranging, all of them as one field
    notes: () => edit ? f("notes", notes.length ? esc(notes[0].t || "Note") : "Notes", notes.length ? dirs(notes[0].v) + (notes.length > 1 ? ` <span class="cc-more">+${notes.length - 1}</span>` : "") : `<span class="cc-na">Your notes</span>`, "") : notes.map(x => f("notes", esc(x.t || "Note"), dirs(x.v), "")).join("") };
  const L = camLayout(), cells = L.order.filter(k => !L.hidden.includes(k)).map(k => cell[k]()).join("");
  return `<div class="ccard${bw ? " bw" : ""}${edit ? " cc-edit" : ""}" style="--c:${bw ? "#18171d" : c.col}">
    <div class="cc-top"><div class="cc-ring">${esc(c.L)}</div><div class="cc-cam">${v.mk ? `<div class="cc-mk">${esc(v.mk)}</div>` : ""}<div class="cc-md">${esc(v.md || "")}</div></div>${prod}</div>
    <div class="cc-g">${cells}</div></div>`;
}
/* arranging the card: press a field and drag it; the fields in the way glide aside to make room (as icons do on a phone's home screen) */
let ccDrag = null;
function ccFlip(cells, move) {
  const first = new Map(cells.map(el => [el, el.getBoundingClientRect()])); move();
  for (const el of cells) {
    const a = first.get(el), b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (!dx && !dy) continue;
    el.style.transition = "none"; el.style.transform = `translate(${dx}px, ${dy}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = "transform .24s cubic-bezier(.2, .8, .2, 1)"; el.style.transform = ""; }));
  }
}
document.addEventListener("pointerdown", e => {
  const cell = e.target.closest && e.target.closest(".ccard.cc-edit .cc-f[data-fk]");
  if (!cell || e.target.closest(".cc-hide") || ccDrag) return;
  e.preventDefault();
  const r = cell.getBoundingClientRect(), card = cell.closest(".ccard"), ghost = cell.cloneNode(true);
  ghost.classList.add("cc-ghost"); ghost.querySelector(".cc-hide")?.remove();
  Object.assign(ghost.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px" });
  ghost.style.setProperty("--u", getComputedStyle(card).getPropertyValue("--u")); ghost.style.setProperty("--c", getComputedStyle(card).getPropertyValue("--c"));
  document.body.appendChild(ghost); cell.classList.add("cc-hole");  // on the page itself, so it follows the finger anywhere
  ccDrag = { cell, grid: cell.parentElement, ghost, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
  try { cell.setPointerCapture(e.pointerId); } catch (x) {}
  buzz("tap");
});
document.addEventListener("pointermove", e => {
  if (!ccDrag) return;
  const d = ccDrag; d.ghost.style.left = e.clientX - d.dx + "px"; d.ghost.style.top = e.clientY - d.dy + "px";
  // the slot under the finger, from the grid's own place: while arranging, every field has a slot of the same size (two to a row),
  // so moving the gap never moves the slots, and the fields can't swap back and forth under a still finger
  const cells = [...d.grid.children], g = d.grid.getBoundingClientRect(), rows = Math.ceil(cells.length / 2);
  if (!rows || !g.width || !g.height) return;
  const col = e.clientX < g.left + g.width / 2 ? 0 : 1, row = Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - g.top) / (g.height / rows))));
  const to = Math.min(cells.length - 1, row * 2 + col), from = cells.indexOf(d.cell);
  if (to === from || from < 0) return;
  const el = cells[to];
  ccFlip(cells, () => { if (from < to) el.after(d.cell); else el.before(d.cell); });
  d.moved = true; buzz("tick");
});
function ccDrop() {
  if (!ccDrag) return;
  const d = ccDrag; ccDrag = null;
  d.ghost.remove(); d.cell.classList.remove("cc-hole");
  if (!d.moved) return;
  const shown = [...new Set([...d.grid.children].map(x => x.dataset.fk))], L = camLayout();
  // the hidden fields keep their places among the shown ones
  const order = []; let i = 0; for (const k of L.order) order.push(L.hidden.includes(k) ? k : shown[i++] || k);
  camLayoutSet(order); camPdfMade = null; rerenderKeepScroll();
}
document.addEventListener("pointerup", ccDrop); document.addEventListener("pointercancel", ccDrop);
const camPrintable = p => camOrdered(p).filter(c => camE(c) || (c.name || "").trim());
/* card sizes: the standard 10 × 6.6 cm card (8 on an A4), or small, 8.6 × 5.6 cm (10 on an A4) */
const CAM_SIZES = { std: { s: 1, t: "Standard", d: "8.6 × 5.7 cm" }, sm: { s: .86, t: "Small", d: "7.4 × 4.9 cm" } };
const CC_W = 86;  // the card's width in --u (mm on the standard card)
const camPrintOpts = () => { const o = app.settings.camPrint || (app.settings.camPrint = {}); if (!CAM_SIZES[o.size]) o.size = "std"; if (o.ink !== "bw") o.ink = "color"; if (o.what !== "table") o.what = "cards"; return o; };
function viewCamPrint() {
  const p = cur(), o = camPrintOpts(), list = camPrintable(p), S = CAM_SIZES[o.size];
  const hmax = Math.max(57, ...list.map(c => camNotes(c).length > 1 ? 65 : 57)) * S.s, per = 2 * Math.max(1, Math.floor(297 / (hmax + 3)));
  // the head as on Multicam management: back and the page's name, one row
  const pages = Math.ceil(list.length / per) || 0, head = pageHead(o.what === "table" && !app.camLayoutEdit ? "Camera table" : app.camLayoutEdit ? "Card layout" : "Camera cards");
  if (app.camLayoutEdit && list.length) {  // arranging: one card, its fields to drag, the hidden ones to bring back
    const L = camLayout(), c = list.includes(camSel(p)) ? camSel(p) : list[0];
    return `${head}<section class="pad cam-out cl-edit">
      <p class="hint cl-hint">Press a field and drag it to its place. × hides it. Every card follows this layout.</p>
      <div class="cp-prev">${camCardHtml(p, c, o.ink === "bw", true)}</div>
      ${L.hidden.length ? `<div class="cl-hidden"><span class="cr-l">Hidden</span>${L.hidden.map(k => `<button type="button" class="cl-chip" data-act="cl-show" data-fk="${k}">+ ${CC_NAMES[k]}</button>`).join("")}</div>` : ""}
      <div class="co-acts"><button class="btn" type="button" data-act="cl-reset">Reset</button><button class="btn primary" type="button" data-act="cl-edit">Done</button></div>
    </section>`;
  }
  const seg = (k, v, t, sub, ic) => `<button type="button" data-act="cp-opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}"><b>${ic || ""}${t}</b>${sub ? `<span>${sub}</span>` : ""}</button>`;
  const what = `<div class="seg cp-seg cp-what">${seg("what", "cards", "Cards", "One per camera", tile("idcard", "lt"))}${seg("what", "table", "Table", "All on one page", tile("grid", "lt"))}</div>`;
  setTimeout(() => camPdfPrep(p), 400);  // made ahead, so Save and Share are ready at a tap
  if (o.what === "table") return `${head}
    <section class="pad cam-out">${what}
      ${list.length ? `<button type="button" class="ct-prev${app.ctZoom ? " zoom" : ""}" data-act="ct-zoom" aria-label="${app.ctZoom ? "Fit the table to the screen" : "Zoom in on the table"}">${camTableHtml(p, o.ink === "bw")}</button><p class="hint ct-tip">${app.ctZoom ? "Swipe to see it all. Tap to fit it back." : "Tap the table to zoom in."}</p>` : `<p class="hint">No cameras chosen yet.</p>`}
      <div class="cp-opts"><span class="cr-l">Colors</span><div class="seg cp-seg">${seg("ink", "color", "Color")}${seg("ink", "bw", "Black & white")}</div></div>
      <p class="hint cp-note">One A4 page, landscape. Two cameras on the same focus channel, or with the same video serial, are marked in red.</p>
      <div class="co-acts"><button class="btn primary" type="button" data-act="cam-save" ${list.length ? "" : "disabled"}>PDF</button><button class="btn" type="button" data-act="cam-share" ${list.length ? "" : "disabled"}>Share</button></div>
    </section>`;
  return `${head}
    <section class="pad cam-out${o.size === "sm" ? " sm" : ""}">${what}
      ${list.length ? `<div class="cl-bar"><button class="btn sm cl-btn" type="button" data-act="cl-edit">${LAYOUT_ICON}<span>Edit layout</span></button></div><div class="co-cards">${list.map(c => `<div class="cp-prev">${camCardHtml(p, c, o.ink === "bw")}</div>`).join("")}</div>` : `<p class="hint">No cameras chosen yet.</p>`}
      <div class="cp-opts"><span class="cr-l">Size</span><div class="seg cp-seg">${seg("size", "std", CAM_SIZES.std.t, CAM_SIZES.std.d)}${seg("size", "sm", CAM_SIZES.sm.t, CAM_SIZES.sm.d)}</div>
        <span class="cr-l">Colors</span><div class="seg cp-seg">${seg("ink", "color", "Color")}${seg("ink", "bw", "Black & white")}</div></div>
      <p class="hint cp-note"><span class="num">${list.length}</span> card${list.length === 1 ? "" : "s"} on <span class="num">${pages}</span> A4 page${pages === 1 ? "" : "s"}, with lines to cut along. Print at actual size (100%).</p>
      <div class="co-acts"><button class="btn primary" type="button" data-act="cam-save" ${list.length ? "" : "disabled"}>PDF</button><button class="btn" type="button" data-act="cam-share" ${list.length ? "" : "disabled"}>Share</button></div>
    </section>`;
}
function camTableHtml(p, bw) {
  const list = camPrintable(p), vs = list.map(c => camVals(p, c)), nm = camProdName(p), when = camProdWhen(p);
  const dirs = x => x ? `<span dir="auto">${esc(x)}</span>` : "", sub = x => x ? `<span class="ct-s">${x}</span>` : "", na = `<span class="ct-na">—</span>`;
  const rows = [
    ["Camera operator", c => dirs(c.op)], ["Focus puller", c => dirs(c.fp)],
    ["Codec", (c, v) => esc(v.codec)], ["Sensor coverage", (c, v) => esc(v.sensor) + (v.sensorMm ? sub(esc(v.sensorMm)) : "")],
    ["File resolution", (c, v) => v.px ? `${v.fileA ? esc(v.fileA) + " " : ""}<span class="ct-mono">${v.px}</span>` : esc(v.file)],
    ["Frame rate", (c, v) => v.fps ? `${fpsLabel(v.fps)} fps` : ""],
    ["Media", (c, v) => esc(v.media) + sub(v.per ? `${esc(v.per)} a card` : "")],
    ["Wireless video", c => { const x = camClash(list, c, "vid"); return [dirs(c.vid) + sub([esc(camSnText(c)), x ? `same as ${x}!` : ""].filter(Boolean).join(" · ")), x]; }],
    ["Focus", c => { const x = camClash(list, c, "foc"); return [dirs(c.foc) + sub(esc(c.ch || "") + (x ? ` · same as ${x}!` : "")), x]; }]];
  if (list.some(c => camNotes(c).length)) rows.push(["Notes", c => camNotes(c).map(x => `<div><b>${esc(x.t || "Note")}</b> ${dirs(x.v)}</div>`).join("")]);
  if (camTwo(p)) rows.unshift(["Unit", c => c.u2 ? "2nd Unit" : "Main Unit"]);
  const made = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `<div class="ctable${bw ? " bw" : ""}">
    <div class="ct-head"><div><div class="ct-title">Camera setup</div>${nm || when ? `<div class="ct-prod">${nm ? `<span dir="auto">${esc(nm)}</span>` : ""}${nm && when ? " · " : ""}${esc(when)}</div>` : ""}</div><div class="ct-n">${list.length} camera${list.length === 1 ? "" : "s"}</div></div>
    <table class="ct"><thead><tr><th class="ct-lc"></th>${list.map((c, i) => `<th style="--c:${bw ? "#18171d" : c.col}"><span class="ct-ring">${esc(c.L)}</span><span class="ct-cam"><span class="ct-mk">${esc(vs[i].mk)}</span><span class="ct-md">${esc(vs[i].md || "—")}</span></span></th>`).join("")}</tr></thead>
    <tbody>${rows.map(([label, f]) => `<tr><th class="ct-lc">${label}</th>${list.map((c, i) => { const r = f(c, vs[i]), [h, x] = Array.isArray(r) ? r : [r, ""]; return `<td${x ? ` class="ct-clash"` : ""}>${h || na}</td>`; }).join("")}</tr>`).join("")}</tbody></table>
    <div class="ct-foot">AC CamList · ${esc(made)}</div></div>`;
}
const LAYOUT_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M14 17h6M17 14v6"/></svg>`;
const camPdfKey = p => { const o = camPrintOpts(); return JSON.stringify(o.what === "table" ? ["table", o.ink, camTableHtml(p, o.ink === "bw")] : [o.size, o.ink, camPrintable(p).map(c => camCardHtml(p, c, o.ink === "bw"))]); };
let camPdfMade = null;  // { key, blob }
async function camPdfPrep(p) { if (app.view !== "camprint") return; const key = camPdfKey(p); if (camPdfMade && camPdfMade.key === key) return; try { const blob = await camPdf(p); if (camPdfKey(p) === key) camPdfMade = { key, blob }; } catch (e) {} }
async function camPdf(p) {
  await pdfLibs();
  const o = camPrintOpts(), S = CAM_SIZES[o.size], bw = o.ink === "bw", list = camPrintable(p);
  if (o.what === "table") {  // the table: one A4 page, landscape, 10 mm margins; a tall table is made smaller to fit
    const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-12000px;top:0;background:#fff"; host.innerHTML = camTableHtml(p, bw); document.body.appendChild(host);
    try {
      try { await document.fonts.ready; } catch (e) {}
      const node = host.firstElementChild, cv = await h2c(node, { scale: 2.5, backgroundColor: "#ffffff" });
      const pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
      let w = 277, h = w * node.offsetHeight / node.offsetWidth; if (h > 190) { w = w * 190 / h; h = 190; }
      pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", (297 - w) / 2, 10, w, h);
      return pdf.output("blob");
    } finally { host.remove(); }
  }
  const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-12000px;top:0;background:#fff";
  host.innerHTML = list.map(c => camCardHtml(p, c, bw)).join(""); document.body.appendChild(host);
  try {
    try { await document.fonts.ready; } catch (e) {}
    const pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    // an A4 in 2 columns of 105 mm and as many rows as the tallest card allows; each card in the middle of its cell, at its own height
    const nodes = [...host.querySelectorAll(".ccard")], MM = nodes.length ? nodes[0].offsetWidth / CC_W : 3.78;
    const hs = nodes.map(n => n.offsetHeight / MM * S.s), rows = Math.max(1, Math.floor(297 / (Math.max(...hs, 1) + 3))), per = rows * 2;
    const W = 105, H = 297 / rows, cw = CC_W * S.s;
    const cuts = () => { pdf.setDrawColor(190); pdf.setLineWidth(0.2); pdf.setLineDashPattern([1.5, 1.5], 0); pdf.line(W, 0, W, 297); for (let r = 1; r < rows; r++) pdf.line(0, H * r, 210, H * r); pdf.setLineDashPattern([], 0); };
    for (let i = 0; i < nodes.length; i++) {
      if (i % per === 0) { if (i) pdf.addPage(); cuts(); }
      const cv = await h2c(nodes[i], { scale: 3, backgroundColor: "#ffffff" });
      const j = i % per, ch = hs[i], x = (j % 2) * W + (W - cw) / 2, y = Math.floor(j / 2) * H + (H - ch) / 2;
      pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", x, y, cw, ch);
    }
    return pdf.output("blob");
  } finally { host.remove(); }
}
/* Save PDF or Share: the PDF made ahead when it's ready, else made now */
async function camPdfGo(b, share) {
  const p = cur(), key = camPdfKey(p), was = b.textContent;
  let blob = camPdfMade && camPdfMade.key === key ? camPdfMade.blob : null;
  if (!blob) { b.disabled = true; b.textContent = "Making the PDF…"; try { blob = await camPdf(p); camPdfMade = { key, blob }; } catch (err) { console.warn(err); pdfMadeFail(err); b.disabled = false; b.textContent = was; return; } b.disabled = false; b.textContent = was; }
  const what = camPrintOpts().what === "table" ? "Camera table" : "Camera cards";
  const nm = camProdName(p).replace(/[\\/:*?"<>|]+/g, " ").trim(), name = (nm ? `${nm} - ${what}` : what) + ".pdf";
  await pdfOut(blob, name, share);
}
/* My list | Any camera: drawn above the moving page, so a swipe between the two moves only the pill */
function mcSegHtml(id) {
  const on = (app.mcMode || "list") === "free" ? 1 : 0;
  return `<section class="pad mc-segwrap" data-keep="seg"${id ? ` id="mcseg"` : ""}><div class="mc-mode" role="tablist" style="--mcp:${on}"><span class="mc-pill" aria-hidden="true"></span>${[["list", "My list"], ["free", "Any camera"]].map(([v, t]) => `<button type="button" role="tab" data-act="mc-mode" data-v="${v}" aria-selected="${(app.mcMode || "list") === v}">${t}</button>`).join("")}</div></section>`;
}
function viewMedia(p, h, solo) {
  const freeMode = solo === undefined ? app.mcMode === "free" : !!solo;
  if (mcOpen && (freeMode ? !isFree(mcOpen.id) : (() => { const R = mcRoute(p, mcOpen.id); return !R.p.items[R.id]; })())) mcOpen = null;
  const m = mainOf(p), u2 = unit2Of(p), camsOf = (q, pre) => Object.entries(q.items).filter(([id]) => hasRec(ITEM.get(id))).map(([id]) => pre + id);
  const cams = u2 ? [...camsOf(m, "m~"), ...camsOf(u2, "u2~")] : camsOf(p, "");
  const body = freeMode ? mcFreeList(p).map((f, i) => mediaCamHtml(p, "free" + i)).join("") + `<button type="button" class="mc-add" data-act="mc-add"><span aria-hidden="true">+</span> Add camera to compare</button>` + mcCmpBtn(p, true)
    : cams.length ? cams.map(id => mediaCamHtml(p, id)).join("") + mcCmpBtn(p, false) : `<div class="empty-state"><h3>No cameras on this list yet</h3><button class="btn primary" type="button" data-act="${app.view === "mcalc" ? `open" data-id="${esc(p.id)}` : "tab\" data-tab=\"add"}">Add Gear</button></div>`;
  return `<section class="pad media-tab" data-free="${freeMode ? 1 : 0}">${body}</section>`;
}
/* Compare (Ofir 31.12, via ACC Boss: "a page that appears as an option, for compare"): from 2 cameras up, a Compare button at the end
   of the cameras, under "+ Add camera to compare"; it opens a page of its own with the cameras side by side in Find a lens's table.
   The two times first, large, in the accent band; then what the camera writes an hour, the media and the settings. A camera's
   name goes back to its card; back (the arrow or the phone's) returns to the calculator where it was */
function mcKeys(p, free) {
  if (free) return mcFreeList(p).map((f, i) => "free" + i);
  const m = mainOf(p), u2 = unit2Of(p), of = (q, pre) => Object.entries(q.items).filter(([id]) => hasRec(ITEM.get(id))).map(([id]) => pre + id);
  return u2 ? [...of(m, "m~"), ...of(u2, "u2~")] : of(p, "");
}
// each camera as its card shows it; a card with no camera chosen yet isn't one
/* Compare's shown name (Ofir 1.1: "no additions like PL mount or EOS, a rule for details of that kind, only a short model name").
   A word stays only if without it you wouldn't know which camera it is. In steps, each one a kind of word:
   1 what it is (Cinema Camera, Camcorder, Mirrorless…), the maker's full name (Blackmagic Design → Blackmagic, RED Digital Cinema → RED);
   2 the mount in any spelling; the region or the bundle ((Pal), Creator Combo);
   3 a family or a code prefix before a model code (EOS, Lumix, Alpha, DSMC2, PXW-, DC-, AG-…), kept when no model code follows;
   4 the resolution and sensor size (6K, 8K, VV, S35), kept only when the model comes in more than one: the makers' own
     (CAM_MULTI) or two of the catalogs' names that differ only there.
   Generations (II, Mark II, G2) and editions that are other cameras (Mini LF, Monochrome, HFR, Pro, 4K Edition) always stay.
   Only here: the catalog, lists, exports and the aria-label keep the name as it is. Two different cameras in one comparison with
   one shown name get back their last dropped step, the two only (camNames) */
const CAM_DESC = [
  [/^blackmagic design\b/i, "Blackmagic"], [/^vision research (?=phantom\b)/i, ""], [/^red digital cinema\b/i, "RED"],
  [/\s*[–-]\s*button spy hd camera\s*\(1080p\)/i, ""],
  [/\s+camera with farsight monitoring\b/i, ""], [/\s+spherical vr 360\b/i, ""], [/\s+\(hi speed\)/i, ""],
  [/\s+brain with\b/i, ""], [/\s+sensor$/i, ""],
  [/\s+integrated day\/night ptz camera\b/i, ""], [/\s+cinema line ptz camera\b/i, ""],
  [/\s+3mos ultrafine\b/i, ""], [/\s+120gb\b/i, ""],
  [/\s+4-axis cinema camera\b/i, ""],
  [/\s+(full-frame\s+)?digital (motion picture|cinema) camera\b/i, ""],
  [/\s+(mirrorless\s+)?(micro four thirds\s+)?digital camera\b/i, ""], [/\s+mirrorless( camera)?\b/i, ""], [/\s+dslr camera\b/i, ""],
  [/\s+(cinema box|box cinema) camera\b/i, ""], [/\s+(gimbal|action) camera\b/i, ""], [/\s+gimbal$/i, ""],
  [/\bpocket cinema camera\b/i, "Pocket"], [/(?<!\bmicro)\s+cinema camera\b/i, ""],
  [/\s+(3d\s+)?(compact\s+)?camcorder\b/i, ""], [/\s+handycam\b/i, ""], [/\s+(full hd|ultra hd|uhd)\b/i, ""],
  [/\s+xdcam\b/i, ""], [/\s+hdr(?=\s|$)/i, ""], [/\s+super ?35(mm)?\b/i, ""], [/\s+full-frame\b/i, ""], [/\s+ff$/i, ""], [/\s+medium format\b/i, ""], [/\s+mft$/i, ""],
  [/\s+360°/i, ""], [/(?<!\bcinema)\s+camera$/i, ""], [/\((\d+(\.\d)?K)\)/, "$1"],
];
const CAM_MNT = "(?:rf|ef|pl|lpl|e|l|g|f|z|x|mft)";
const CAM_KIT = [[new RegExp(`\\s*\\((?:canon |leica |sony |nikon |fuji(?:film)? )?${CAM_MNT}(?:\\/${CAM_MNT})*(?:[ -]mount)?\\)`, "i"), ""],
  [new RegExp(`\\s+${CAM_MNT}(?:\\/${CAM_MNT})*-mount\\b`, "i"), ""], [/\s*\((?:pal|ntsc)\)/i, ""], [/\s+creator combo\b/i, ""], [/\s+kit$/i, ""]];
const CAM_FAM = [[/^(\S+ )?(?:cinema eos|eos|lumix|alpha) (?=(?=[a-z0-9-]*[a-z])[a-z0-9-]*\d)/i, "$1"], [/^(\S+ )?dsmc\d (?=\S)/i, "$1"],
  [/\b(?:pxw|pmw|ilme|dc|ag|au|aj|hc|hdc|aw|hdr)[- ](?=[a-z][a-z0-9]*\d)/i, ""]];
const CAM_RES = /(?<=[\s-])(?:\d{1,2}(?:\.\d)?K(?! edition)|VV|S35)\b/gi;
// models that come in more than one resolution or sensor size (the makers' line-ups); and, below, any the catalogs name both ways
const CAM_MULTI = /\b(?:venice 2|pocket|ursa mini pro|pyxis|ronin 4d|v-raptor|dragon-x|osmo 360|phantom flex)\b/i;
const camStep = (s, L) => s.reduce((a, [re, to]) => a.replace(re, to), L);
const camTidy = s => s.replace(/\s{2,}/g, " ").replace(/-(?=\s|$)/g, "").trim();
const camBase = s => camTidy(s.replace(CAM_RES, "")).toLowerCase();
let camResSeen = null;
function camResMulti(s) {
  if (CAM_MULTI.test(s)) return true;
  if (!camResSeen) { camResSeen = new Map();
    if (typeof ITEM !== "undefined") for (const [, x] of ITEM) if (x.it && typeof hasRec === "function" && hasRec(x)) { const t = camLevels(x.it.name, 1)[1], r = (t.match(CAM_RES) || []).map(v => v.toUpperCase()).sort().join(" ");
      if (r) { const b = camBase(t); (camResSeen.get(b) || camResSeen.set(b, new Set()).get(b)).add(r); } } }
  const got = camResSeen.get(camBase(s)); return !!got && got.size > 1;
}
// the name at each step: [0] minimal … [4] only step 1 done
function camLevels(n, raw) {
  const full = String(n || "").trim(); if (!full || /\bfor\b/i.test(full)) return [full, full, full, full, full];
  const s1 = camTidy(camStep(CAM_DESC, full)), s2 = camTidy(camStep(CAM_KIT, s1)), s3 = camTidy(camStep(CAM_FAM, s2));
  const s4 = raw || camResMulti(s3) ? s3 : camTidy(s3.replace(CAM_RES, ""));
  return [s4 || full, s3 || full, s2 || full, s1 || full, full];
}
const camShort = n => camLevels(n)[0];
// the maker a shown name starts with: the catalog's brand, its first word (Blackmagic of Blackmagic Design), or a short form of it (Fuji of Fujifilm)
function camMaker(nm, brand) {
  const f = (brand || "").split(/[\s/]+/)[0], w = nm.split(" ")[0];
  return [brand, f].find(m => m && nm.startsWith(m + " ")) || (nm.includes(" ") && w.length > 2 && f.toLowerCase().startsWith(w.toLowerCase()) ? w : "");
}
// one comparison's names: two different cameras (by their recording formats) never share one; those that would take a step back together
function camNames(C) {
  const lv = C.map(() => 0), L = C.map(c => camLevels(c.name));
  for (let pass = 0; pass < 4; pass++) { const by = new Map(); C.forEach((c, i) => { const k = L[i][lv[i]].toLowerCase(); (by.get(k) || by.set(k, []).get(k)).push(i); });
    let more = false; for (const g of by.values()) if (new Set(g.map(i => C[i].rk || C[i].name)).size > 1) { g.forEach(i => { if (lv[i] < 4) { lv[i]++; more = true; } }); }
    if (!more) break; }
  return C.map((c, i) => L[i][lv[i]]);
}
function mcCmpCams(p, free) {
  const cname = n => n.replace(/\s*\([^()]*\)$/, "");
  return mcKeys(p, free).map(key => {
    const R = mcRoute(p, key), isF = isFree(R.id), F = isF ? mcFreeOf(R.p, R.id) : null, l = isF ? F : R.p.items[R.id], e = l && ITEM.get(isF ? F.id : R.id);
    if (!l || !e) return null;
    recEnsure(l, e, R.p);
    const r = recResult(l, e), c = r.c, md = r.md, card = l.rec.card, n = isF ? F.n : card && R.p.items[card] ? lineQty(R.p.items[card]) : 0;
    let sensor = "", file = "", fileB = "";
    if (c && md) { const x = modeParts(md[0]), outOnly = c.m.every(m => { const q = modeParts(m[0]); return !q.out && OUT_ONLY.test(q.sensor); });
      sensor = outOnly ? x.sensor : sensorText(x.sensor); file = md[1] ? `${md[1]}×${md[2]}` : ""; fileB = outOnly ? "" : (x.out || (REC_NOTE[recKey(e.it.name)] || {})[md[0]] || ""); }
    const [media, size] = card ? splitTail(cardLabel(ITEM.get(card)?.it.name || "", e.it.name)) : ["", ""], mbps = r.rate ? r.rate * 8 / 1e6 : 0;
    return { key, name: isF ? e.it.name : l.name, brand: e.it.brand || "", rk: recKey(e.it.name), unit: /^u2~/.test(key) ? "2nd Unit" : /^m~/.test(key) ? "Main Unit" : "", qty: isF ? 1 : lineQty(l),
      codec: c ? cname(c.n) : "", cs: r.cs || "", sensor, file, fileB, fps: c ? `${fpsLabel(l.rec.fps)} fps` : "", mbps: mbps ? `${Math.round(mbps).toLocaleString("en-US")} Mbps` : "",
      media, size, notIn: !card && !cardChoices(e, mcHouseOf(R.p, e)).length, cards: card ? n : null,
      per: r.per ? fmtDur(r.per) : "", total: n && r.per ? fmtDur(r.per * n) : "", gbh: r.rate ? Math.round(r.rate * 3600 / 1e9).toLocaleString("en-US") + " GB" : "" };
  }).filter(Boolean);
}
const mcCmpBtn = (p, free) => mcCmpCams(p, free).length > 1 ? `<button type="button" class="btn mc-cmp-go" data-act="mc-cmp">${COLS_ICON}<span>Compare</span></button>` : "";
// after a card is redrawn in place: the button comes or goes at the end of the cameras, where it moves nothing above it
function mcCmpSync(p) {
  const tab = document.querySelector(".media-tab"); if (!tab || !tab.querySelector) return;
  const was = tab.querySelector(".mc-cmp-go"), want = mcCmpBtn(p, tab.dataset.free === "1");
  if (!want) { if (was) was.remove(); } else if (!was) tab.insertAdjacentHTML("beforeend", want);
}
// the calculator's cameras: any camera (no list), or a list's own, both units of it
const mcCmpFree = () => !mcListId();
// a hyphenated word (PXW-FX6, 10-bit) kept whole, and a figure kept with its unit (42 min)
const nbWords = s => s.replace(/(\d) (min|h|fps|Mbps|GB|TB)\b/g, "$1\u00a0$2").replace(/(^|\s)([^\s<>]*[^\s<>-]-[^\s<>-][^\s<>]*)/g, '$1<span class="nw">$2</span>');
/* its rows, in the calculator card's order (Ofir 1.1): Data per hour isn't on the card, so right after Bit rate; the card's own words.
   He folds a row to its title bar and, with the pencil (B, 1.1), moves rows by their grip; both kept on his account for every comparison */
const MCC_ROWS = ["codec", "cs", "sensor", "file", "fps", "mbps", "gbh", "media", "cards", "per", "total"];
const MCC_LABEL = { codec: "Codec", cs: "Color sampling", sensor: "Sensor coverage", file: "File resolution", fps: "Frame rate", mbps: "Bit rate", gbh: "Data per hour", media: "Media", cards: "Cards", per: "Per card", total: "Total" };
function mccOrder() {   // his order: rows he no longer has dropped, a row added later in its own place (after the one before it in the card's order)
  const out = []; for (const k of Array.isArray(app.settings.mccOrder) ? app.settings.mccOrder : []) if (MCC_ROWS.includes(k) && !out.includes(k)) out.push(k);
  MCC_ROWS.forEach((k, i) => { if (out.includes(k)) return; const prev = MCC_ROWS.slice(0, i).reverse().find(x => out.includes(x)); out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, k); });
  return out;
}
const mccShut = () => new Set((Array.isArray(app.settings.mccShut) ? app.settings.mccShut : []).filter(k => MCC_ROWS.includes(k)));
const mccMoved = () => mccOrder().join() !== MCC_ROWS.join();
function mccMove(k, ref, after) {
  const o = mccOrder().filter(x => x !== k); let i = o.indexOf(ref); if (!MCC_ROWS.includes(k) || i < 0) return false;
  o.splice(i + (after ? 1 : 0), 0, k); if (o.join() === mccOrder().join()) return false;
  app.settings.mccOrder = o; touchSettings(); return true;
}
function viewMcCmp() {
  const p = cur(), C = mcCmpCams(p, mcCmpFree()), n = C.length, x = s => nbWords(esc(s || ""));
  const sizes = new Set(C.filter(c => c.per && c.size).map(c => c.size));   // as the table shows them: a 1TB Codex and a 1TB AXS are one size
  const why = c => c.notIn ? "Not in the house's catalog" : !c.codec ? "No bit rate" : c.cards === 0 ? "No cards" : "";
  // a cell's words sit in .fx, whose row folds away (the app's fold: .pinfo's curve)
  const td = (a, s, cls) => `<td${cls ? ` class="${cls}"` : ""}><div class="fx"><div>${a ? `<span class="cv">${a}</span>` : `<span class="na">—</span>`}${s ? `<span class="s">${s}</span>` : ""}</div></div></td>`;
  const cell = { codec: c => td(x(c.codec)), cs: c => td(x(c.cs)), sensor: c => td(x(c.sensor)), file: c => td(c.file ? `<span class="mono">${x(c.file)}</span>` : "", x(c.fileB)),
    fps: c => td(x(c.fps)), mbps: c => td(x(c.mbps)), gbh: c => td(x(c.gbh)), media: c => td(x(c.media), x(c.size)), cards: c => td(c.cards == null ? "" : String(c.cards)),
    per: c => td(x(c.per), c.per ? `on ${x(c.size)}` : x(why(c)), "big"), total: c => td(x(c.total), c.total ? `${c.cards} card${c.cards === 1 ? "" : "s"}` : x(why(c)), "big") };
  const ed = !!app.editCmp, shut = mccShut();
  const group = k => { const L = MCC_LABEL[k], open = !shut.has(k);
    return `<tbody class="rg${open ? "" : " shut"}" data-k="${k}"><tr class="band${k === "per" || k === "total" ? " sec" : ""}"><th colspan="${n}" scope="colgroup"><div class="bb">` +
      (ed ? `<button class="handle mcc-grip" type="button" data-drag="mcc" data-act="mcc-grip" data-id="${k}" data-label="${L}" aria-label="Move ${L}: drag, or use the arrow keys">${GRIP}</button>` : "") +
      `<button class="bb-t" type="button" data-act="mcc-fold" data-k="${k}" aria-expanded="${open}" aria-controls="mcc-${k}"><span class="bb-l">${L}</span>${CHEV}</button></div></th></tr><tr class="vals" id="mcc-${k}">${C.map(cell[k]).join("")}</tr></tbody>`; };
  /* the camera heading (Ofir 1.1, option 2; 2.1, 3a): the column's number in a small circle, the maker in the quiet ink beside it, the
     short model (camNames) under them, larger; the accent line under it. Once it has scrolled away, a slim line stays at the top, drawn the
     same way: number and quiet maker on one line, the model bold under it, never cut. A name in either goes back to its card, and the
     aria-label says the whole catalog name */
  const shown = camNames(C), cam = (c, i, pin) => { const nm = shown[i], b = camMaker(nm, c.brand), model = b ? nm.slice(b.length + 1) : nm, xm = s => s.split(/(?<=\/)/).map(x).join("<wbr>"), q = c.qty > 1 ? ` <small>× ${c.qty}</small>` : "";
    return `<button type="button" class="mc-go" data-act="mcc-go" data-k="${esc(c.key)}"${pin ? ' tabindex="-1"' : ""} aria-label="Camera ${i + 1}: back to ${esc(c.name)}'s card"><span class="hl"><i class="hn">${i + 1}</i>` +
      (pin ? `<span class="mp"${listDir(c.name)}>${b ? `<span class="pm">${esc(b)}</span> ` : ""}<b>${xm(model)}</b>${q}</span></span>`
        : `${b ? `<span class="mm">${esc(b)}</span>` : ""}</span>${c.unit ? `<span class="mk">${esc(c.unit)}</span>` : ""}<span class="md"${listDir(c.name)}>${xm(model)}${q}</span>`) + "</button>"; };
  const head = C.map((c, i) => `<th scope="col">${cam(c, i)}</th>`).join("");
  const pin = `<div class="mcx-pin" aria-hidden="true"><div class="mcx-pin-in">${C.map((c, i) => `<div class="pc">${cam(c, i, 1)}</div>`).join("")}</div></div>`;
  const more = (n > 2 ? "Swipe sideways for the others. " : "") + (sizes.size > 1 ? "The cards are of different sizes, so compare Data per hour: what each camera writes in an hour of shooting." : "");
  // the pencil, as Add Gear's and the Camera List's: bare, and while on, the primary ✓ in its place
  const pen = ed ? `<button class="btn icon-btn lt-ico primary cb-ed" type="button" data-act="mcc-edit" aria-pressed="true" aria-label="Done moving rows" title="Done">${DONE_ICON}</button>`
    : `<button class="btn icon-btn lt-ico cb-ed" type="button" data-act="mcc-edit" aria-pressed="false" aria-label="Move rows" title="Move rows">${PEN_ICON}</button>`;
  return `${pageHead("Compare", `${n} cameras`, pen)}
    <section class="pad mc-cmp"><div class="cmp-wrap"><table class="cmp fcmp mcmp mcx${ed ? " gon" : ""}" style="--n:${n}"><thead><tr>${head}</tr></thead>${mccOrder().map(group).join("")}</table></div>${pin}
      ${more ? `<p class="hint mc-cmp-hint">${more.trim()}</p>` : ""}${mccMoved() ? `<div class="mcc-foot"><button class="btn ghost mcc-reset" type="button" data-act="mcc-reset">Back to the calculator's order</button></div>` : ""}</section>`;
}
/* a row's title bar stays in sight when the table is swiped sideways: as wide as the frame, pinned to its left */
function mccFit() { if (typeof document === "undefined" || !document.querySelector) return; const w = document.querySelector(".mc-cmp .cmp-wrap"), t = w && w.querySelector("table"); if (t && t.style) t.style.setProperty("--ww", w.clientWidth + "px"); }
if (typeof addEventListener === "function") addEventListener("resize", () => { if (app.view === "mccmp") mccFit(); });
/* the slim line: shown once the heading has scrolled away under the top of the screen, while the table is still in sight; never while a
   row is being moved (it would cover the row held). It lines up with the columns and moves with the table's sideways swipe, both ways */
function mccPin() {
  if (typeof document === "undefined" || !document.querySelector) return;
  const pin = document.querySelector(".mc-cmp .mcx-pin"), w = document.querySelector(".mc-cmp .cmp-wrap"), t = w && w.querySelector("table"); if (!pin || !t || !t.tHead) return;
  const r = w.getBoundingClientRect(), top = parseFloat(getComputedStyle(pin).top) || 0, inr = pin.firstElementChild, th = [...t.tHead.rows[0].cells];
  pin.style.left = r.left + w.clientLeft + "px"; pin.style.width = w.clientWidth + "px"; inr.style.width = t.offsetWidth + "px";
  [...inr.children].forEach((d, i) => { if (th[i]) d.style.width = th[i].getBoundingClientRect().width + "px"; });
  pin.scrollLeft = w.scrollLeft;
  pin.classList.toggle("on", app.view === "mccmp" && t.tHead.getBoundingClientRect().bottom <= top + 1 && r.bottom > top + pin.offsetHeight + 44 && !t.classList.contains("mcc-drag"));
}
/* the number sits beside the name's first line; only when a word of the name can't fit beside it does it take a row of its own, so no
   word is ever broken in the middle */
/* a column as wide as its longest word when one wouldn't fit in 132px (Ofir 2.1, 3a: with large text, "Monochrome"): a word is never
   broken and never runs past its column; the others keep 132px, and the slim line follows the heading's widths */
function mccWide() {
  const t = document.querySelector(".mc-cmp table.mcmp"); if (!t || !t.tHead || !document.createRange) return;
  const th = [...t.tHead.rows[0].cells], pc = [...document.querySelectorAll(".mc-cmp .mcx-pin .pc")], rg = document.createRange();
  const word = el => { let w = 0; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n; (n = tw.nextNode());) {
    const s = n.nodeValue; for (const m of s.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); w = Math.max(w, rg.getBoundingClientRect().width); } } return w; };
  const col = 132;   // .fcmp's column
  const want = th.map((c, i) => { let w = 0; for (const e of [...c.querySelectorAll(".mm, .md"), ...(pc[i] ? pc[i].querySelectorAll(".pm, b") : [])]) w = Math.max(w, word(e)); return Math.max(col, Math.ceil(w + 18)); });
  const wide = want.some(w => w > col);
  th.forEach((c, i) => { c.style.width = wide ? want[i] + "px" : ""; }); t.style.minWidth = wide ? want.reduce((a, b) => a + b, 0) + "px" : "";
  if (wide) mccPin();
}
function mccWords() {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  mccWide();
  document.querySelectorAll(".mc-cmp .mc-go .hl").forEach(h => { h.classList.remove("st"); const t = h.querySelector(".mm, .mp"); if (t && t.scrollWidth > t.clientWidth + 1) h.classList.add("st"); });
}
if (typeof addEventListener === "function") {
  addEventListener("scroll", () => { if (app.view === "mccmp") mccPin(); }, { passive: true });
  addEventListener("resize", () => { if (app.view === "mccmp") { mccPin(); mccWords(); } });
  document.addEventListener("scroll", e => { const el = e.target; if (!el.classList || app.view !== "mccmp") return;   // the swipe, either way: the table moves the line, the line moves the table
    const w = document.querySelector(".mc-cmp .cmp-wrap"), pin = document.querySelector(".mc-cmp .mcx-pin"); if (!w || !pin) return;
    if (el === w && Math.abs(pin.scrollLeft - w.scrollLeft) > .5) pin.scrollLeft = w.scrollLeft; else if (el === pin && Math.abs(w.scrollLeft - pin.scrollLeft) > .5) w.scrollLeft = pin.scrollLeft; }, { capture: true, passive: true });
}
/* fold or open a row: no redraw, so it folds as it should; the bar tapped stays where it is on the screen, even at the page's end */
function mccFold(b) {
  const k = b.dataset.k, s = mccShut(); if (s.has(k)) s.delete(k); else s.add(k);
  app.settings.mccShut = MCC_ROWS.filter(x => s.has(x)); touchSettings();
  const g = b.closest("tbody"), y0 = b.getBoundingClientRect().top, t1 = Date.now() + 420;
  g.classList.toggle("shut", s.has(k)); b.setAttribute("aria-expanded", String(!s.has(k)));
  const step = () => { if (!b.isConnected) return; const d = b.getBoundingClientRect().top - y0; if (Math.abs(d) > .5) { if (d > 0) holdHeight(d); window.scrollBy(0, d); } if (Date.now() < t1) requestAnimationFrame(step); };
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(step);
}
/* a change in the Media tab: kept on the camera's line, and that camera's card redrawn in place */
function recApply(p, id, fn) {
  const home = p; ({ p, id } = mcRoute(p, id));
  if (isFree(id)) { const F = mcFreeOf(p, id), e = ITEM.get(F.id); if (e) { recEnsure(F, e, p); fn(F, e); } touchSettings(); mediaRedraw(p); return; }
  const l = p.items[id], e = ITEM.get(id); if (!l || !e) return;
  recEnsure(l, e, p); fn(l, e);
  if (l.rec && l.rec.codec) { const k = recKey(e.it.name); if (k) { (app.settings.recLast || (app.settings.recLast = {}))[k] = { codec: l.rec.codec, mode: l.rec.mode, fps: l.rec.fps }; app.settings.recFps = l.rec.fps; touchSettings(); } }
  touch(p); mediaRedraw(home);
}
function mediaRedraw(p) {
  if (app.tab !== "media" && app.view !== "mcalc") return;
  document.querySelectorAll(".media-cam").forEach(el => { const id = el.id.slice(3); const html = mediaCamHtml(p, id); if (html) el.outerHTML = html; });
  mcCmpSync(p); refreshRows(p, []); boxFit();
}
const SEC_CAT = { camera: "camera", lens: "lenses", filters: "filters", accessories: "camera_accessories" };
const secTape = s => s.cat ? (s.cat === "_other" ? "var(--sec-custom, var(--pal-slate))" : catTape({ id: s.cat })) : SEC_CAT[s.id] && (app.settings.catColors || {})[SEC_CAT[s.id]] ? catTape({ id: SEC_CAT[s.id] }) : `var(--sec-${s.custom ? "custom" : s.id}, var(--pal-slate))`;
/* the Camera List's bar (Ofir 25.12, via ACC Boss): [search][Open all][⋯]. ⋯ opens a small menu under it, as Apple's pull-down
   menus: Edit, Copy to/from (the sheet with its Copy from / Copy to switch), Save as a list, and apart, in red, Clear list (a tap arms
   it, a second clears; the menu stays open between them). Save and Clear are in it only when the list has lines. It floats (the "+"'s
   menu machinery: fixed under ⋯, a tap elsewhere, Escape or Back closes it, the arrow keys move in it), so nothing moves when it opens.
   In edit mode a filled ✓ (Done) takes ⋯'s place, to leave in one tap. Add Gear keeps its pencil */
const MORE_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;
const DONE_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const BIN_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"></path></svg>`;
const LT_DONE = `<button class="btn icon-btn lt-ico lt-slot primary" type="button" data-act="list-editmode" aria-pressed="true" aria-label="Done editing the list" title="Done">${DONE_ICON}</button>`;
const ltMore = lines => `<button class="btn icon-btn lt-ico lt-slot lt-more" type="button" data-act="add-menu" aria-haspopup="menu" aria-expanded="false" aria-label="More: edit, copy, save or clear the list" title="More">${MORE_ICON}</button>` +
  `<div class="add-menu lt-menu" role="menu" aria-label="The list" hidden><button type="button" role="menuitem" data-act="list-editmode" aria-pressed="false"><span>Edit</span>${PEN_ICON}</button>` +
  `<button type="button" role="menuitem" data-act="cpf-open"><span>Copy to/from</span>${COPY_ICON}</button>` +
  (lines ? `<button type="button" role="menuitem" data-act="list-save" aria-label="Save as a list in Favorites"><span>Save as a list</span>${LIST_ICON}</button><hr aria-hidden="true">` +
    `<button class="danger" type="button" role="menuitem" data-act="reset-gear" id="resetBtn"><span>Clear list</span>${BIN_ICON}</button>` : "") + `</div>`;
function viewList(p, h) {
  const ou = otherUnit(p);   // the production's other unit: its gear one tap away when this list is empty
  const t = totals(p), by = linesBySection(p), issues = coverageIssues(p), clashes = clashIssues(p);
  const secs = allSections(p), closed = s => app.open.has("secx/" + s.id);
  // edit mode (Ofir 24.12, one model with Add Gear): the pencil in the bar; only there the section's ✎, the line's editor (its end-cap) and Clear list (in Copy's place)
  const ed = !!app.editList;
  /* the bar (Ofir 24.12, S2, one bar in both screens): [search][Open all][Edit], the same height and slots as Add Gear's, where Lens
     sits beside the field: here the field takes that slot, so the field's start, Open all and Edit stand where they stand there.
     Open all keeps its place, unseen, while the list is empty. The page's tools (Copy from, Save as a list, Clear) are edit mode's,
     on one line at the top of the list */
  const anyOpen = secs.some(s => by[s.id].length && !closed(s));
  const sections = secs.map(s => {
    const rows = by[s.id], shut = closed(s);
    const pcs = rows.reduce((a, [, l]) => a + lineQty(l), 0);
    const colHead = s.column !== (secs[secs.indexOf(s) - 1] || {}).column ? `<p class="sec-col" aria-hidden="true">${s.column === "R" ? "Right" : "Left"} column of the page</p>` : "";
    return `${colHead}<div class="section${shut ? " closed" : ""}" data-sec="${esc(s.id)}" style="--tape: ${secTape(s)}"><h3 data-act="sec-toggle" data-k="${esc(s.id)}"><span>${ed ? `<button class="handle sec-grip" type="button" data-drag="sec" data-act="sec-grip" data-id="${esc(s.id)}" data-label="${esc(secName(s.id))}" aria-label="Move ${esc(secName(s.id))}: drag, or use the arrow keys. The page follows this order">${GRIP}</button>` : ""}${tapeIcon(s.cat ? (s.cat === "_other" ? "custom" : s.cat) : s.custom ? "custom" : s.id, secName(s.id))}${esc(secName(s.id))}${s.custom && ed ? `<button class="iconbtn pen" type="button" data-act="rename-sec" data-k="${esc(s.id)}" aria-label="Rename ${esc(secName(s.id))}">${PEN_ICON}</button>` : ""}</span><span class="sumr"><span class="cnt">${rows.length ? `${rows.length}&nbsp;· ${pcs}&nbsp;pcs` : ""}</span><button class="iconbtn sec-tog" type="button" data-act="sec-toggle" data-k="${esc(s.id)}" aria-expanded="${!shut}" aria-label="${shut ? "Open" : "Close"} ${esc(secName(s.id))}">${CHEV}</button></span></h3>
      <div class="sec-body">${rows.length ? `<ul class="lines">${rows.map(([id, l]) => lineHtml(p, id, l)).join("")}</ul>` : `<p class="section-empty">${["grip", "aks"].includes(s.id) ? "Add items by name below." : s.custom ? "Drag lines here, or add items by name below." : "Nothing here yet."}</p>`}
      ${qaHtml(p, s.id, rows)}</div>
    </div>`;
  }).join("");
  return `<section class="pad">
    <div class="list-tools lt-one sbar${(app.lq || "").trim() ? " open" : ""}" data-keep="tools" style="--sbn: 2">
      <label class="search lsearch" for="lq"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
        <input data-sug="search" id="lq" type="search" placeholder="Search" autocomplete="off" value="${esc(app.lq || "")}" aria-label="Search the Camera List (${t.lines} items, ${t.pcs} pcs)"></label>
      ${t.lines ? allBtn("sec-all", anyOpen) : allBtn("sec-all", false).replace('class="btn icon-btn lt-ico"', 'class="btn icon-btn lt-ico gone" tabindex="-1" aria-hidden="true"')}${ed ? LT_DONE : ltMore(t.lines)}${SB_CANCEL}</div>
    ${!t.lines && ou && Object.keys(ou.items || {}).length ? `<button class="btn ghost sm u2-pull" type="button" data-act="cpf-open" data-from="${esc(ou.id)}">${COPY_ICON}<span>Copy from ${ou.mainOf ? "2nd Unit" : "Main Unit"}</span></button>` : ""}
    <div id="copyFallback"></div>
    ${byCat(p) ? "" : `<div class="bycat-ask"><span class="hint">This list uses the old fixed sections.</span><button class="btn sm" type="button" data-act="list-bycat">Use categories</button></div>`}
    ${covBoxHtml(p, issues)}
    ${clashes.map(i => `<div class="warnbox" role="alert"><b>Doesn't work together</b><p>${clashPair(i)}${i.r.why ? ` · ${esc(i.r.why)}` : ""}</p>${clashActs(i, false)}</div>`).join("")}
    ${t.lines ? "" : `<div class="empty-state"><h3>The list is empty</h3><p>Open Add Gear to pick items from ${esc(h.name)}'s catalog, or type items into any section below.</p><div class="es-acts"><button class="btn primary" type="button" data-act="tab" data-tab="add">Add Gear</button><button class="btn" type="button" data-act="cpf-open">${COPY_ICON}<span>Copy a list…</span></button></div></div>`}
    <p class="empty" id="lqNone" hidden>Nothing on the list matches. Try another word.</p>
    <div id="listSecs">${sections}</div>
    ${byCat(p) ? "" : `<div class="section"><button class="add-head big" type="button" data-act="new-section">+ New section</button></div>`}
  </section>`;
}
/* the Camera List after a + or −: only the lines that changed are drawn again, with their section's count and the totals,
   so the page stays still under the finger. When a line comes or goes, or a warning changes, the whole page is drawn again. */
const listSig = p => Object.keys(p.items).sort().join("|") + "#" + coverageIssues(p).map(issueText).join("|") + "#" + clashIssues(p).map(clashPair).join("|");
const lineSnap = p => Object.fromEntries(Object.entries(p.items).map(([k, l]) => [k, JSON.stringify(l)]));
function listQty(p, fn) {
  const sig = listSig(p), was = lineSnap(p);
  fn();
  const wrap = typeof document !== "undefined" && document.getElementById("listSecs");
  if (!wrap || app.view !== "production" || app.tab !== "list" || document.getElementById("modal") || listSig(p) !== sig) { rerenderKeepScroll(); return; }
  const now = lineSnap(p), secs = new Set();
  for (const id of Object.keys(now)) {
    if (now[id] === was[id]) continue;
    const li = wrap.querySelector(`li.line[data-line="${CSS.escape(id)}"]`);
    if (!li) { rerenderKeepScroll(); return; }
    const tmp = document.createElement("ul"); tmp.innerHTML = lineHtml(p, id, p.items[id]);
    const nl = tmp.firstElementChild; nl.className = li.className; nl.hidden = li.hidden;
    li.replaceWith(nl);
    const sec = nl.closest(".section[data-sec]"); if (sec) secs.add(sec);
  }
  if (secs.size) { const by = linesBySection(p); for (const sec of secs) { const rows = by[sec.dataset.sec] || [], c = sec.querySelector("h3 .cnt"); if (c) c.textContent = rows.length ? `${rows.length} · ${rows.reduce((a, [, l]) => a + lineQty(l), 0)} pcs` : ""; } }
  refreshRows(p, []); txSync();
}
/* the Cam list search: hide lines that don't match, and sections left empty */
function applyListFilter() {
  const q = norm((app.lq || "").trim()), wrap = document.getElementById("listSecs");
  if (!wrap) return;
  let shown = 0;
  wrap.querySelectorAll(".section[data-sec]").forEach(sec => {
    let n = 0;
    sec.querySelectorAll("li.line").forEach(li => { const hit = !q || qHit(li.dataset.s || "", q, true); li.hidden = !hit; if (hit) n++; });
    sec.classList.toggle("searching", !!q);
    sec.hidden = !!q && !n; shown += n;
  });
  const none = document.getElementById("lqNone"); if (none) none.hidden = !q || shown > 0;
  stripe(wrap);
}
/* a typed-in item (a favorite "Not in the catalog", or a line on the Camera List) joins the rental house's catalog:
   if the catalog already has it, it's linked at once; otherwise the new-item dialog opens with its name and a best guess of where it goes */
function toCatalog(p, o) {
  const h = houseById(p.houseId); if (!h || !o.name) return;
  const g = catalogGuess(h, o.name, o.section) || {};
  if (g.match) { fromCustomDone(p, o, g.match, false); return; }
  // the line's own place wins for the category (Ofir 22.12): the guess stays only inside it, else that category's first subcategory
  let sub = g.sub, group = g.group; const cid = placeCat(p, h, o);
  if (cid && (!sub || (catOfSub(h, sub) || {}).id !== cid)) { const c = h.categories.find(x => x.id === cid); sub = c.subcategories[0] || c.direct; group = undefined; }
  catEditDialog(h, null, sub ? sub.key + (group ? "/" + group : "") : null, { name: o.name, brand: g.brand, fromName: o.name, fromSec: o.section, fromFav: o.favKey, fromLine: o.lineId });
}
/* the catalog category a typed-in line (or favorite) already sits in: on a byCat list its section (dragged there or not), on an older
   list its fixed section's category, a favorite's stored section the same way; "" for Other or a category with nothing to put it in */
function placeCat(p, h, o) {
  const l = o.lineId && p.items[o.lineId], s = String((l ? lineSec(p, o.lineId, l) : o.section) || "");
  if (!s || s === CAT_OTHER) return "";
  const cid = s.startsWith("c:") ? s.slice(2) : secCatOf(h.id, s) || secCatByName(h.id, s);
  return h.categories.some(c => c.id === cid && (c.subcategories.length || c.direct)) ? cid : "";
}
/* the star and this production's lines move from the typed-in item to the catalog item; nothing is left twice */
function fromCustomDone(p, o, id, made) {
  const e = ITEM.get(id); if (!e) return;
  const fav = app.settings.favorites, fk = o.favKey || favKeyCustom(o.name, o.section);
  if (fav[fk]) { delete fav[fk]; fav[id] = { name: e.it.name, section: e.it.section }; touchSettings(); }
  const n = flat(o.name);
  for (const q of [mainOf(p) || p, unit2Of(mainOf(p) || p)].filter(Boolean)) {
    for (const [lid, l] of Object.entries(q.items)) {
      if (!l.custom || (lid !== o.lineId && flat(l.name) !== n)) continue;
      const had = q.items[id] ? lineQty(q.items[id]) : 0;
      setQty(q, id, had + lineQty(l));
      const nl = q.items[id]; if (nl) { if (!nl.note && l.note) nl.note = l.note; if ((l.children || []).length && !(nl.children || []).length) nl.children = l.children; }
      delete q.items[lid]; touch(q);
    }
  }
  rerenderKeepScroll();
  toast(made ? `In ${e.h.name}'s catalog now › ${e.c.name}${e.s.direct ? "" : " › " + e.s.name}` : `${e.h.name}'s catalog already has ${e.it.name}: linked to it`);
}
/* ----- The add row at the end of each category (Ofir 28.12, approved from its preview): "+ Add" opens Item | Sub-item | Note out of
   itself to the right, inside the row, with the search field's duration and easing; "+" turns into × and closes it at the same place. A
   word stretches over the row into its field and writes at once. Sub-item and Note go to an item (the category's last added, one tap on its
   chip for another); a note already there opens for change. Enter adds and the field stays; left empty, × or Escape, back to the words;
   a tap outside or Back closes. One row open at a time; its state lives here, so a redraw keeps it. Only clip, transform and opacity move ----- */
let qa = null;   // the open row: { sec, t (a word's field, or null), target (a line's id), x0 (where the words start) }
const qaLast = {};   // per category: the line its row last added
const QA_LBL = { item: "Item", sub: "Sub-item", note: "Note" }, QA_PH = { item: "New item", sub: "Sub-item", note: "Note" };
function qaTarget(p, sec, rows) {
  const ids = rows.map(([id]) => id);
  return [qa && qa.target, qaLast[sec]].find(x => x && ids.includes(x)) || ids[ids.length - 1] || "";
}
function qaHtml(p, sec, rows) {
  const n = esc(secName(sec)), on = !!qa && qa.sec === sec, t = on ? qa.t : null, empty = !rows.length;
  const tg = t && t !== "item" ? qaTarget(p, sec, rows) : "", l = tg && p.items[tg];
  if (on && t) qa.target = tg;
  return `<div class="qa${on ? " open" : ""}${t ? " field f-" + t : ""}" data-qa="${esc(sec)}"${on && qa.x0 ? ` style="--x0: ${qa.x0}px"` : ""}>` +
    `<button class="qa-tg" type="button" data-act="qa-tg" aria-expanded="${on}" aria-label="${on ? "Close" : "Add to " + n}"><span class="pl" aria-hidden="true">+</span><span class="aw">Add</span></button>` +
    `<div class="qa-w" role="group" aria-label="Add to ${n}">${["item", "sub", "note"].map(k => `<button type="button" data-act="qa-w" data-t="${k}" tabindex="${on && !t ? 0 : -1}"${empty && k !== "item" ? ' aria-disabled="true"' : ""}>${QA_LBL[k]}</button>`).join("")}</div>` +
    `<form class="custom-add qa-f" data-custom="${esc(sec)}" data-qt="${t || "item"}" data-target="${esc(tg)}" autocomplete="off">` +
    `<button class="qt" type="button" data-act="qa-pick" aria-label="${t === "note" ? "The note goes on" : "Goes under"}: ${l ? esc(l.name) : ""}. Tap to choose another"><span dir="auto">${l ? esc(l.name) : ""}</span></button>` +
    `<input data-sug="${t === "sub" ? "sub" : t === "note" ? "note" : "item"}" name="name" type="text" dir="auto" enterkeyhint="done" maxlength="${t === "note" ? 200 : 120}" placeholder="${QA_PH[t || "item"]}" aria-label="${t === "sub" ? "New sub-item" : t === "note" ? "Note" : "New item for " + n}" value="${t === "note" && l ? esc(l.note || "") : ""}" data-was="${t === "note" && l ? esc(l.note || "") : ""}">` +
    `<button class="go" type="submit">${t === "note" ? "Save" : "Add"}</button></form></div>`;
}
const qaRow = sec => document.querySelector(`.qa[data-qa="${CSS.escape(sec)}"]`);
function qaFilled(row) { const i = row && row.querySelector(".qa-f input"); if (!i) return false; const v = i.value.trim(); row.classList.toggle("filled", !!v && v !== (i.dataset.was || "")); return row.classList.contains("filled"); }
function qaOpen(row) {
  if (qa && qa.sec !== row.dataset.qa) qaClose();
  const r = row.getBoundingClientRect(), pl = row.querySelector(".pl").getBoundingClientRect(), x0 = Math.max(44, Math.ceil(pl.right - r.left + 6));
  qa = { sec: row.dataset.qa, t: null, target: "", x0 }; row.style.setProperty("--x0", x0 + "px");
  row.classList.add("open"); const tg = row.querySelector(".qa-tg"); tg.setAttribute("aria-expanded", "true"); tg.setAttribute("aria-label", "Close");
  row.querySelectorAll(".qa-w button").forEach(b => b.tabIndex = 0);
}
function qaClose() {
  const row = qa && qaRow(qa.sec); qa = null; if (!row) return;
  qaBack(row, true); row.classList.remove("open"); const tg = row.querySelector(".qa-tg"); tg.setAttribute("aria-expanded", "false"); tg.setAttribute("aria-label", "Add to " + secName(row.dataset.qa));
  row.querySelectorAll(".qa-w button").forEach(b => b.tabIndex = -1);
}
function qaField(row, t) {
  const p = cur(), b = row.querySelector(`.qa-w [data-t="${t}"]`); if (!p || !b || b.getAttribute("aria-disabled") === "true") return;
  if (!qa || qa.sec !== row.dataset.qa) qaOpen(row);
  qa.t = t;
  // the field is drawn anew in place (its words, its item), then grows from the word's own box over the row
  const F0 = row.querySelector(".qa-f"), fr = F0.getBoundingClientRect(), q = b.getBoundingClientRect();
  const tmp = document.createElement("div"); tmp.innerHTML = qaHtml(p, qa.sec, linesBySection(p)[qa.sec] || []); const F = tmp.querySelector(".qa-f"); F0.replaceWith(F);
  const bg = getComputedStyle(row.closest(".section") || document.body).backgroundColor;
  row.style.setProperty("--qbg", bg && bg !== "rgba(0, 0, 0, 0)" ? bg : getComputedStyle(document.body).backgroundColor);
  row.classList.add("snap"); row.style.setProperty("--fl", (q.left - fr.left) + "px"); row.style.setProperty("--fr", (fr.right - q.right) + "px"); void F.offsetWidth; row.classList.remove("snap");
  row.classList.remove("f-item", "f-sub", "f-note"); row.classList.add("field", "f-" + t);
  row.querySelectorAll(".qa-w button").forEach(x => x.tabIndex = -1);
  qaMark(); qaChip(row); qaFilled(row);
  const i = F.querySelector("input"); i.focus({ preventScroll: true });
}
function qaBack(row, now) {
  if (!row) return; if (qa) { qa.t = null; qa.target = ""; }
  row.classList.remove("field", "filled"); const i = row.querySelector(".qa-f input"); if (i) { if (document.activeElement === i) i.blur(); i.value = ""; }
  row.querySelectorAll(".qa-w button").forEach(b => b.tabIndex = row.classList.contains("open") ? 0 : -1);
  qaMark(); setTimeout(() => { if (!row.classList.contains("field")) row.classList.remove("f-item", "f-sub", "f-note"); }, now ? 0 : 250);
}
// the item a sub-item or note goes to: marked in the list while its field is open
function qaMark() {
  document.querySelectorAll("#listSecs li.line.qtarget").forEach(e => e.classList.remove("qtarget"));
  if (qa && qa.t && qa.t !== "item" && qa.target) document.querySelector(`#listSecs li.line[data-line="${CSS.escape(qa.target)}"]`)?.classList.add("qtarget");
}
// the field's word keeps its ink: short of room, the item's chip gives first (its name ends in …)
function qaChip(row) {
  const i = row.querySelector(".qa-f input"), c = row.querySelector(".qa-f .qt"); if (!i || !c) return; c.style.maxWidth = "";
  if (!qa || !qa.t || qa.t === "item") return;
  const cx = document.createElement("canvas").getContext("2d"), cs = getComputedStyle(i); cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const short = Math.ceil(cx.measureText(i.placeholder).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 2 - i.clientWidth;
  if (short > 0) c.style.maxWidth = Math.max(64, c.getBoundingClientRect().width - short) + "px";
}
// one tap on the chip: the category's items, the one it goes to ticked
function qaPick() {
  const p = cur(); if (!p || !qa || !qa.t) return; const rows = linesBySection(p)[qa.sec] || [];
  showModal(`<div class="cs-head"><h3 class="plain">${qa.t === "note" ? "The note goes on" : "The sub-item goes under"}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div><div class="add-menu lt-menu qa-list" role="menu">${rows.map(([id, l]) =>
    `<button type="button" role="menuitemradio" data-act="qa-to" data-id="${esc(id)}" aria-checked="${id === qa.target}"><span dir="auto">${esc(l.name)}</span>${id === qa.target ? CS_CHECK : ""}</button>`).join("")}</div>`);
}
function qaTo(id) {
  if (!qa) return; qa.target = id; closeModal(); const row = qaRow(qa.sec), p = cur(); if (!row || !p) return;
  const t = qa.t, tmp = document.createElement("div"); tmp.innerHTML = qaHtml(p, qa.sec, linesBySection(p)[qa.sec] || []);
  row.querySelector(".qa-f").replaceWith(tmp.querySelector(".qa-f")); qaMark(); qaChip(row); qaFilled(row);
  if (t) row.querySelector(".qa-f input").focus({ preventScroll: true });
}
if (typeof document !== "undefined" && document.addEventListener) {
  // a tap outside closes an open row with nothing written in it (its item sheet aside)
  document.addEventListener("pointerdown", e => { if (!qa || !e.target.closest || e.target.closest(".qa, #modal")) return; const row = qaRow(qa.sec); if (row && !qaFilled(row)) qaClose(); else if (!row) qa = null; }, true);
  document.addEventListener("input", e => { if (e.target.closest && e.target.closest(".qa-f")) qaFilled(e.target.closest(".qa")); });
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || !qa) return; const row = qaRow(qa.sec); if (!row) return; e.preventDefault(); if (qa.t) qaBack(row); else qaClose(); }, true);
  // left empty: back to the words (not when the page is drawn anew under it, nor while its item sheet is open)
  document.addEventListener("focusout", e => { const i = e.target; if (!i.closest || !i.closest(".qa-f")) return; const row = i.closest(".qa");
    setTimeout(() => { if (!qa || !qa.t || !row.isConnected || document.getElementById("modal") || document.activeElement === i || (document.activeElement && document.activeElement.closest && document.activeElement.closest(".qa") === row)) return; if (!qaFilled(row)) qaBack(row); }, 120); });
}
/* ----- the line editor's one ⋯ menu (Ofir 28.12, approved from its preview; ACC Boss's five answers for Replace): Replace, Move to,
   Duplicate, Remove. The menu is the page's own (the Camera List's ⋯): pinned to its button, upward near the bottom ----- */
const REP_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>`;
const MOV_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3z"/><path d="M10 14h7m-3-3 3 3-3 3"/></svg>`;
const SEARCH_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>`;
const edMenu = (id, l) => `<button class="btn icon-btn lt-ico ed-more" type="button" data-act="add-menu" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(`More for ${l.name}: replace, move, duplicate or remove`)}" title="More">${MORE_ICON}</button>` +
  `<div class="add-menu lt-menu ed-menu" role="menu" aria-label="This line" hidden><button type="button" role="menuitem" data-act="ln-rep" data-id="${esc(id)}"><span>Replace…</span>${REP_ICON}</button>` +
  `<button type="button" role="menuitem" data-act="ln-mov" data-id="${esc(id)}"><span>Move to…</span>${MOV_ICON}</button>` +
  `<button type="button" role="menuitem" data-act="dup-line" data-id="${esc(id)}"><span>Duplicate</span>${COPY_ICON}</button><hr aria-hidden="true">` +
  `<button class="danger" type="button" role="menuitem" data-act="remove" data-id="${esc(id)}" aria-label="Remove ${esc(l.name)}"><span>Remove</span>${BIN_ICON}</button></div>`;
const unitName = p => p.mainOf ? "2nd Unit" : "Main Unit";
const secLabel = (p, sec) => byCat(p) ? catSecName(sec) : ((allSections(p).find(s => s.id === sec) || {}).name || sec);
/* a line dragged to its place by hand keeps it (Boss 28.12): in a list by categories its secSet, in an older list a section other than its item's */
const lnHand = (p, id, l) => { const e = ITEM.get(id); return byCat(p) ? !!l.secSet : !!(e && l.section !== e.it.section); };
let rep = null;   // the Replace sheet: { id, q }
function repOpen(id) {
  const p = cur(), l = p && p.items[id]; if (!l) return;
  const h = houseById(p.houseId), e0 = ITEM.get(id), n = Math.max(1, lineQty(l) - (l.auto || 0)), kids = (l.children || []).length;
  rep = { id, q: "" };
  const stays = [`quantity ${n}`, l.note ? "the note" : "", kids ? `${kids} sub-item${kids === 1 ? "" : "s"}` : "", lnHand(p, id, l) ? "its place" : "its place (an item of another category goes to its own)"].filter(Boolean);
  const goes = [e0 && l.orig && l.name !== e0.it.name ? `the name you gave it: the new line takes the catalog's name` : "", l.rec && e0 && e0.it.camera ? "its recording format in the Media calculator" : "", (l.nd || []).length ? "its chosen filters" : ""].filter(Boolean);
  showModal(`<h3 class="plain">Replace</h3><p class="rp-was" dir="auto">${esc(l.name)}</p>
    <p class="rp-keep"><b>Stays:</b> ${esc(stays.join(", "))}.${goes.length ? `<span class="rp-go"><b>Goes:</b> ${esc(goes.join("; "))}.</span>` : ""}</p>
    <label class="search rp-search" for="rp-q">${SEARCH_ICON}<input id="rp-q" type="search" placeholder="Search ${esc(h ? h.name : "the catalog")}" aria-label="Search the catalog" autocomplete="off" dir="auto"></label>
    <div class="rp-res" id="rpRes">${repRes(p)}</div>`);
}
function repRes(p) {
  const l = rep && p && p.items[rep.id]; if (!l) return "";
  const h = houseById(p.houseId), s0 = lineSec(p, rep.id, l), t = norm(rep.q.trim()), typed = rep.q.trim().slice(0, 120), rank = catRank();
  const inCat = e => byCat(p) ? "c:" + e.c.id === s0 : e.it.section === s0;
  const pool = [...ITEM.values()].filter(e => e.h === h && e.it.id !== rep.id && (!t || norm(`${e.it.name} ${e.it.brand || ""} ${e.it.sku || ""}`).includes(t)))
    .sort((a, b) => (rank.get(a.it.id) ?? 1e9) - (rank.get(b.it.id) ?? 1e9));
  const first = pool.filter(inCat), rest = t ? pool.filter(e => !inCat(e)) : [];
  const row = e => `<button type="button" role="menuitem" data-act="rep-to" data-id="${esc(e.it.id)}"><span dir="auto">${esc(e.it.name)}</span>${p.items[e.it.id] ? `<small>On the list</small>` : inCat(e) ? "" : `<small>${esc(e.c.name)}</small>`}</button>`;
  const grp = (title, xs) => xs.length ? `<p class="rp-grp">${esc(title)}</p><div class="add-menu lt-menu qa-list rp-list" role="menu">${xs.join("")}</div>` : "";
  return grp(`In ${secLabel(p, s0)}`, first.slice(0, 40).map(row)) + grp("Elsewhere in the catalog", rest.slice(0, 30).map(row))
    + (typed ? grp("Not in the catalog?", [`<button type="button" role="menuitem" class="rp-typed" data-act="rep-typed"><span dir="auto">Use “${esc(typed)}” as typed</span></button>`]) : "")
    + (!first.length && !rest.length && !typed ? `<p class="hint">Nothing else in this category. Search the whole catalog above.</p>` : "");
}
/* the new item already on the list: the two lines become one */
function repTo(to) {
  const p = cur(), l = rep && p && p.items[rep.id], on = p && p.items[to]; if (!l) return;
  if (!on) { repApply(to); return; }
  const n = Math.max(1, lineQty(l) - (l.auto || 0));
  showModal(`<h3 class="plain">Already on the list</h3><p class="rp-keep" dir="auto">${esc(`${on.name} is on the list already (${lineQty(on)}). Replacing adds this line's ${n} to it, with its note and sub-items.`)}</p>
    <div class="modal-actions pair"><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="rep-sum" data-id="${esc(to)}">Add together: ${lineQty(on) + n}</button></div>`);
}
/* Replace (Boss 28.12): as a swap. The old line's own quantity (what a package added stays the package's), its note and sub-items go to
   the new item; the lines the old item's package added go when untouched (applyDefaults), the new one's come in; one Undo. The new line
   takes the old one's exact place in the same category; an item of another category goes to its own, unless the line was dragged there
   by hand. Its name and SKU are the new item's. A clash is shown, cards are offered when the new item is a camera and no card on the list
   fits, motors as when adding. Nothing is learned */
function repApply(to, typed) {
  const p = cur(), id = rep && rep.id, l = p && p.items[id]; closeModal(); rep = null; if (!l) return;
  const und = snapItems(p), was = l.name, s0 = lineSec(p, id, l), hand = lnHand(p, id, l), n = Math.max(1, lineQty(l) - (l.auto || 0));
  const on = !typed && p.items[to], kids = clone(l.children || []).map(k => Object.assign(k, { id: uid("k") }));
  let nid = to, changed = [];
  bulkAdd = true;
  try {
    if (typed) { nid = uid("custom-"); p.items[nid] = { qty: n, note: l.note || "", name: String(to).slice(0, 120), brand: "", section: byCat(p) ? s0 : l.section, cat: "", sub: "", custom: true, added: Date.now(), children: kids }; }
    else { changed = setQty(p, to, (on ? lineQty(on) : 0) + n); const nl = p.items[to]; if (!nl) return;
      if (on) { if (!nl.note && l.note) nl.note = l.note; nl.children = [...(nl.children || []), ...kids]; } else { nl.note = l.note || ""; nl.children = kids; } }
    const nl = p.items[nid];
    if (!on && (typed || hand || lineSec(p, nid, nl) === s0)) moveLine(p, nid, s0, id, true);
    delete p.items[id];
    if (app.editing === id) app.editing = on ? null : nid;
    applyDefaults(p); clashSettle(p); touch(p);
  } finally { bulkAdd = false; }
  rerenderKeepScroll(); undoable("Replaced", was, und);
  const e = !typed && ITEM.get(nid); if (!e || on) return;
  if (clashPrompt(p, [nid])) return;
  if (MOTOR_HOST.test(e.it.name)) { if (!motorsOn(p, e.h)) motorPicker(p, nid); }
  else if (e.it.camera && !cardChoices(e, p.houseId).some(c => p.items[c.id])) { const has = pkgBrings(p, nid, changed); if (!has.cards || !has.reader) cardPicker(p, nid, has); }
}
/* Move to: a category of this list, or of its other unit */
function movOpen(id) {
  const p = cur(), l = p && p.items[id]; if (!l) return; const here = lineSec(p, id, l), u = otherUnit(p);
  const row = (s, unit) => { const on = !unit && s.id === here; return `<button type="button" role="menuitemradio" data-act="mov-to" data-id="${esc(id)}" data-sec="${esc(s.id)}"${unit ? ' data-u="1"' : ""} aria-checked="${on}"><span dir="auto">${esc(s.name)}</span>${on ? CS_CHECK : ""}</button>`; };
  const list = (q, unit) => `<div class="add-menu lt-menu qa-list" role="menu">${allSections(q).map(s => row(s, unit)).join("")}</div>`;
  showModal(`<div class="cs-head"><h3 class="plain">Move to</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div><p class="rp-was" dir="auto">${esc(l.name)}</p>${u ? `<p class="rp-grp">${esc(unitName(p))}</p>` : ""}${list(p)}${u ? `<p class="rp-grp">${esc(unitName(u))}</p>${list(u, true)}` : ""}`);
}
function movTo(id, sec, unit) {
  const p = cur(), l = p && p.items[id]; closeModal(); if (!l) return;
  if (!unit) { if (sec === lineSec(p, id, l)) return; const und = snapItems(p); moveLine(p, id, sec); rerenderKeepScroll(); undoable("Moved", l.name, und); return; }
  const q = otherUnit(p); if (!q || !allSections(q).some(s => s.id === sec)) return;
  const u1 = snapItems(p), u2 = snapItems(q), t = q.items[id];
  if (t) { if (t.tx !== undefined && l.tx !== undefined) { t.tx = (t.tx || 0) + (l.tx || 0); t.rx = (t.rx || 0) + (l.rx || 0); } else t.qty = lineQty(t) + lineQty(l);
    t.qty = lineQty(t); if (!t.note && l.note) t.note = l.note; t.children = [...(t.children || []), ...clone(l.children || []).map(k => Object.assign(k, { id: uid("k") }))]; }
  else { const c = clone(l); delete c.pos; delete c.auto; delete c.autoWhy; delete c.secSet; c.qty = lineQty(l); q.items[id] = c; moveLine(q, id, sec); }
  delete p.items[id]; if (app.editing === id) app.editing = null;
  applyDefaults(p); applyDefaults(q); clashSettle(p); clashSettle(q); touch(p); touch(q);
  rerenderKeepScroll(); undoable("Moved", `${l.name} to the ${unitName(q)}`, () => { u2(); u1(); });
}
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("input", e => {
  if (!rep || !e.target || e.target.id !== "rp-q") return; rep.q = e.target.value; const r = document.getElementById("rpRes"); if (r) r.innerHTML = repRes(cur()); });
function addCustomLine(p, name, sec) {
  const id = uid("custom-");
  p.items[id] = { qty: 1, note: "", name: String(name).slice(0, 120), brand: "", section: sec, cat: "", sub: "", custom: true, added: Date.now(), children: [] };
  touch(p);
  return id;
}
/* an item typed into the Cam list: is it already in the house's catalog, and if not, where would it go?
   Each subcategory holding items of that list section is scored by the words its items share with the name (rare words count more). */
const GUESS_STOP = new Set(["the", "and", "for", "with", "set", "kit", "mm", "inch", "pro", "mini", "new", "black", "of", "to", "x"]);
const words = s => norm(s).replace(/[^a-z0-9.]+/g, " ").split(" ").filter(w => w.length >= 2 && !GUESS_STOP.has(w));
function catalogGuess(h, name, sec) {
  const n = flat(name), all = [...ITEM.values()].filter(e => e.h === h);
  const exact = all.find(e => flat(e.it.name) === n);
  if (exact) return { match: exact.it.id };
  if (n.length >= 5) { const inc = all.filter(e => flat(e.it.name).includes(n)); if (inc.length === 1) return { match: inc[0].it.id }; }
  const pool = all.filter(e => e.it.section === sec);
  if (!pool.length) return { none: true };
  const df = new Map();
  for (const e of all) for (const w of new Set(words(e.it.name))) df.set(w, (df.get(w) || 0) + 1);
  const ws = [...new Set(words(name))];
  const brands = new Map(all.map(e => [norm(e.it.brand), e.it.brand]));
  const brand = ws.map(w => brands.get(w)).find(b => b && b !== "Generic") || "";
  const hits = new Map(), best = new Map();
  for (const e of pool) {
    const iw = new Set(words(e.it.name + " " + e.s.name)); let sc = 0;
    for (const w of ws) if (iw.has(w) && norm(e.it.brand) !== w) sc += 1 / Math.log2(1.5 + (df.get(w) || 1));
    if (!sc) continue;
    hits.set(e.s, (hits.get(e.s) || 0) + 1);
    if (!best.has(e.s) || sc > best.get(e.s).sc) best.set(e.s, { sc, e });
  }
  const subs = [...new Set(pool.map(e => e.s))];
  // the closest single item counts most; a few more alike in the same subcategory tip the balance
  const ranked = [...best.entries()].map(([s, b]) => [s, b.sc + 0.1 * Math.min(5, hits.get(s))]).sort((a, b) => b[1] - a[1]);
  let sub = ranked.length ? ranked[0][0] : null, sure = false;
  if (subs.length === 1) { sub = subs[0]; sure = true; }
  else if (ranked.length) sure = best.get(sub).sc >= 0.9 && (ranked.length === 1 || ranked[0][1] >= ranked[1][1] * 1.4);
  if (!sub) sub = subs.sort((a, b) => pool.filter(e => e.s === b).length - pool.filter(e => e.s === a).length)[0];
  const like = best.has(sub) ? best.get(sub).e : null;
  const group = sub.groupBy && like ? grpOf(like.it, like.s) : undefined;
  return { sub, sure, brand, group };
}

