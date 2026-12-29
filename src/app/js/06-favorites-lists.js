/* ----- Favorites tab ----- */
function favoritesFor(p) {
  const favs = app.settings.favorites;
  const starred = [], custom = [];
  for (const [k, f] of Object.entries(favs)) {
    if (k.startsWith("c:")) custom.push({ key: k, ...f });
    else { const e = ITEM.get(k); if (e && e.h.id === p.houseId) starred.push(e); }
  }
  starred.sort((a, b) => a.ord - b.ord);
  const counts = new Map();
  for (const o of app.productions) {
    if (o.id === p.id || o.houseId !== p.houseId) continue;
    for (const id of Object.keys(o.items || {})) if (ITEM.has(id) && !favs[id]) counts.set(id, (counts.get(id) || 0) + 1);
  }
  const used = [...counts.entries()].sort((a, b) => b[1] - a[1] || ITEM.get(a[0]).ord - ITEM.get(b[0]).ord).slice(0, 60).map(([id, n]) => ({ e: ITEM.get(id), n }));
  return { starred, custom, used };
}
function customLineId(p, name, section) { return Object.keys(p.items).find(id => p.items[id].custom && flat(p.items[id].name) === flat(name) && p.items[id].section === section); }
/* the Favorites search: hide items that don't match, then empty subheadings, categories and groups */
function applyFavFilter() {
  const q = norm((app.fq || "").trim()); let shown = 0;
  document.querySelectorAll("#tabpane .fav-group").forEach(g => {
    let gn = 0;
    g.querySelectorAll(".fav-cat").forEach(cat => {
      let cn = 0, head = null, hn = 0;
      const flush = () => { if (head) head.hidden = !!q && !hn; };
      cat.querySelectorAll(".fav-list > li").forEach(li => {
        if (li.classList.contains("fav-head")) { flush(); head = li; hn = 0; return; }
        const hit = !q || qHit(li.querySelector(".nm")?.textContent || "", q, true);
        li.hidden = !hit; if (hit) { cn++; hn++; }
      });
      flush(); cat.hidden = !!q && !cn; cat.classList.toggle("q", !!q); gn += cn;
    });
    g.querySelectorAll(":scope > .hint").forEach(x => { x.hidden = !!q; });
    g.hidden = !!q && !gn; shown += gn;
  });
  const none = document.getElementById("fqNone"); if (none) none.hidden = !q || shown > 0;
}
/* saved lists (Favorites, Lists): a whole list kept under a name, added to any production of the same rental house in one tap */
const savedLists = () => app.settings.lists || (app.settings.lists = []);
const LIST_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/><path d="M12 8v5M9.500 10.500h5"/></svg>`;
function listItemsOf(p) {
  return Object.entries(p.items).map(([id, l]) => {
    const it = l.custom ? { name: l.name, section: l.section } : { id };
    it.qty = Math.max(1, lineQty(l)); if (l.note) it.note = l.note;
    if ((l.children || []).length) it.kids = l.children.map(c => ({ name: c.name, qty: c.qty }));
    return it;
  });
}
const listItemName = it => it.id ? (ITEM.get(it.id) ? ITEM.get(it.id).it.name : "Item no longer in the catalog") : it.name;
const listPcs = L => L.items.reduce((a, it) => a + it.qty, 0);
function listDupes(p, L) { return L.items.filter(it => it.id ? p.items[it.id] : customLineId(p, it.name, it.section)); }
/* ---------- Copy from another list: its gear (and, if wanted, its details: crew, dates, the note) into this one ----------
   The other unit of the same production first, then the same rental house's lists, then the other houses' (with a warning:
   each item is matched to this house's catalog by its name, what has no match comes as a typed line). Then the source can be emptied */
const cpfName = x => { const m = x.mainOf ? findProd(x.mainOf) : null; return (m ? m.name : x.name) || "Untitled production"; };
const cpfUnit = x => x.mainOf ? "2nd Unit" : x.unit2 ? "Main Unit" : "";
function cpfSources(p) {
  const other = otherUnit(p), at = x => x.updatedAt || x.createdAt || 0;
  const has = x => Object.keys(x.items || {}).length || camKeys(x).some(k => Object.keys(camItems(x, k)).length) || x.dp || x.ac || x.shootStart;
  const all = app.productions.filter(x => x !== p && !x.browse && has(x));
  const same = all.filter(x => x !== other && x.houseId === p.houseId).sort((a, z) => at(z) - at(a));
  const diff = all.filter(x => x !== other && x.houseId !== p.houseId).sort((a, z) => at(z) - at(a));
  return [...(multicam(p) ? [p] : []), ...(other && all.includes(other) ? [other] : []), ...same, ...diff];
}
/* multicam (Ofir, 24.11): a source with cameras is copied from one of them (or all, added up). Picked first: the same letter as the
   camera being filled; from this same list, another camera */
const cpfCams = (p, src) => !src || !multicam(src) ? [] : src === p ? camKeys(src).filter(k => k !== camActive(p)) : camKeys(src);
/* the sources as productions (Ofir, 24.11): a row for the production, under it a row for each of its lists, a unit and a camera each.
   A production with one list is one row */
function cpfGroups(p) {
  const seen = new Set(), out = [];
  for (const x of cpfSources(p)) { const m = mainOf(x); if (seen.has(m.id)) continue; seen.add(m.id);
    const units = [m, unit2Of(m)].filter(Boolean), rows = [];
    for (const u of units) for (const k of multicam(u) ? camKeys(u) : [""]) {
      if (u === p && (!k || k === camActive(p))) continue;   // the list being filled
      if (!k && u !== p && !cpfSources(p).includes(u)) continue;
      rows.push({ u, k, n: Object.keys(k ? camItems(u, k) : u.items || {}).length, lbl: [units.length > 1 ? cpfUnit(u) : "", k ? "Camera " + k : ""].filter(Boolean).join(" · ") }); }
    if (rows.length) out.push({ m, rows, one: rows.length === 1 && !rows[0].k && units.length === 1 }); }
  return out;
}
const cpfCamPick = (p, src) => { const ks = cpfCams(p, src); return !ks.length ? "" : ks.includes(camActive(p)) && src !== p ? camActive(p) : ks[0]; };
const cpfView = (src, k) => !k ? src : k === "ALL" ? camMerged(src) : camView(src, k);
const CPF_STOP = new Set(["the", "with", "and", "of", "for", "a"]);
const cpfToks = s => norm(s).replace(/(\d)\s*mm\b/g, "$1").split(/[^a-z0-9.\u0590-\u05ff]+/).map(t => t.replace(/^\.+|\.+$/g, "")).filter(t => t && !CPF_STOP.has(t));
// the same item in another house's catalog: the same numbers (focal length, model) and most of the words; else none
function twinIn(hid, id) {
  const e = ITEM.get(id); if (!e) return null;
  if (e.h.id === hid) return id;
  const A = cpfToks(e.it.name), na = A.filter(t => /\d/.test(t));
  let best = null, s1 = 0, s2 = 0;
  for (const x of ITEM.values()) {
    if (x.h.id !== hid || (e.c && x.c && x.c.id !== e.c.id)) continue;
    const B = cpfToks(x.it.name), nb = B.filter(t => /\d/.test(t));
    if (na.length !== nb.length || na.some(n => !nb.includes(n))) continue;
    const sc = A.filter(t => B.includes(t)).length / new Set([...A, ...B]).size;
    if (sc > s1) { s2 = s1; s1 = sc; best = x; } else if (sc > s2) s2 = sc;
  }
  return best && s1 >= 0.6 && s1 - s2 >= 0.1 ? best.it.id : null;
}
// the source's gear as a list for this production: the same items (or their matches in this house's catalog), typed lines as they are
function cpfItems(p, src) {
  const out = [], matched = [], typed = []; let same = 0;
  for (const it of listItemsOf(src)) {
    if (!it.id || src.houseId === p.houseId) { out.push(it); continue; }
    const e = ITEM.get(it.id), name = e ? e.it.name : "", tw = e ? twinIn(p.houseId, it.id) : null;
    if (tw) { out.push({ ...it, id: tw }); const tn = ITEM.get(tw).it.name; if (qKey(tn) === qKey(name)) same++; else matched.push([name, tn]); }
    else if (name) { const l = src.items[it.id]; out.push({ name, section: (l && l.section) || e.it.section || "accessories", qty: it.qty, note: it.note, kids: it.kids }); typed.push(name); }
  }
  return { items: out, matched, typed, same, cross: src.houseId !== p.houseId };
}
function cpfOpen(p, from) { app.cpf = { to: p.id, from: from || "", mode: "add" }; app.cpf.cam = from ? cpfCamPick(p, findProd(from)) : ""; cpfRender(); }
function cpfRender() {
  const c = app.cpf, p = c && findProd(c.to); if (!p) return;
  if (cvOn && c.dir === "to") { showModal(cvToHtml(p)); return; }   // Copy to: this list's lines sent out (Ofir 23.12; 16-import.js)
  const src0 = c.from ? findProd(c.from) : null, h = houseById(p.houseId), src = src0 && c.cam ? cpfView(src0, c.cam) : src0;
  const camTxt = x => x === p ? "Other cameras" : multicam(x) ? "Cameras " + camKeys(x).join(" + ") : "";
  const sub = x => { const n = Object.keys(x.items || {}).length, xh = houseById(x.houseId);
    return [cpfUnit(x), camTxt(x), x.houseId !== p.houseId && xh ? `<span class="cpf-h" style="--hc:var(--house-${esc(x.houseId)}, var(--accent))">${esc(xh.name)}</span>` : "", x === p ? "" : `${n} item${n === 1 ? "" : "s"}`].filter(Boolean).join(" · "); };
  let body;
  if (!src) {
    const gs = cpfGroups(p), hTag = x => { const xh = houseById(x.houseId); return x.houseId !== p.houseId && xh ? `<span class="cpf-h" style="--hc:var(--house-${esc(x.houseId)}, var(--accent))">${esc(xh.name)}</span>` : ""; };
    const its = n => `${n} item${n === 1 ? "" : "s"}`;
    body = gs.length ? `<div class="cpf-list">${gs.map(g => g.one
      ? `<button type="button" class="cpf-src" data-act="cpf-src" data-id="${esc(g.rows[0].u.id)}" data-cam=""><b dir="auto">${esc(cpfName(g.m))}</b><span class="hint">${[hTag(g.m), its(g.rows[0].n)].filter(Boolean).join(" · ")}</span></button>`
      : `<div class="cpf-grp"><div class="cpf-gh"><b dir="auto">${esc(cpfName(g.m))}</b>${g.m === mainOf(p) ? `<span class="hint">This production</span>` : ""}${hTag(g.m) ? `<span class="hint">${hTag(g.m)}</span>` : ""}</div>
        ${g.rows.map(r => `<button type="button" class="cpf-src cpf-sub" data-act="cpf-src" data-id="${esc(r.u.id)}" data-cam="${r.k}"><b>${esc(r.lbl || "The list")}</b><span class="hint">${its(r.n)}</span></button>`).join("")}</div>`).join("")}</div>`
      : `<p class="hint">There's no other list to copy from yet.</p>`;
    body += `<div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button></div>`;
  } else {
    const n = Object.keys(src.items || {}).length, here = Object.keys(p.items || {}).length, cross = src.houseId !== p.houseId, sh = houseById(src.houseId);
    const det = p.mainOf ? "DP, 1st AC, prep and shoot days" : "Production company, DP, 1st AC, prep and shoot days, the note on the list";
    const ks = cpfCams(p, src0), self = src0 === p;
    const camPick = ks.length ? `<div class="cpf-mode cpf-cam"><span class="hint">From camera:</span><div class="seg sm" role="group" aria-label="From camera">${ks.map(k => `<button type="button" data-act="cpf-cam" data-v="${k}" aria-pressed="${k === c.cam}">${k === "ALL" ? "All" : k}</button>`).join("")}</div></div>` : "";
    const srcLbl = `<bdi>${esc(cpfName(src0))}</bdi>${cpfUnit(src0) ? " · " + cpfUnit(src0) : ""}${c.cam ? c.cam === "ALL" ? " · all cameras" : " · Camera " + c.cam : ""}`;
    body = `<div class="cpf-from"><span><b dir="auto">${esc(cpfName(src0))}</b><span class="hint">${[cpfUnit(src0), c.cam && c.cam !== "ALL" ? "Camera " + c.cam : "", `${n} item${n === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</span></span><button class="btn ghost sm" type="button" data-act="cpf-src" data-id="">Change</button></div>

      ${cross ? `<div class="warnbox" role="alert"><b>From ${esc(sh ? sh.name : "another house")} to ${esc(h.name)}</b><p>Each item is matched to ${esc(h.name)}'s catalog by its name. What has no match comes in as a typed line. You'll see the matches after.</p></div>` : ""}
      <label class="check"><input type="checkbox" id="cpf-gear" ${n ? "checked" : "disabled"}><span>The gear <span class="hint">(${n} item${n === 1 ? "" : "s"})</span></span></label>
      ${here && n ? `<div class="cpf-mode"><span class="hint">Items already on this list:</span><div class="seg sm" role="group" aria-label="Items already on this list"><button type="button" data-act="cpf-mode" data-v="add" aria-pressed="${c.mode === "add"}">Add to the quantity</button><button type="button" data-act="cpf-mode" data-v="skip" aria-pressed="${c.mode === "skip"}">Skip</button></div></div>` : ""}
      ${self ? "" : `<label class="check"><input type="checkbox" id="cpf-det"><span>The details <span class="hint">(${det})</span></span></label>`}
      ${n ? `<label class="check"><input type="checkbox" id="cpf-empty"><span>Then empty <b dir="ltr">${srcLbl}</b>'s list <span class="hint">(Undo brings it back)</span></span></label>` : ""}
      <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="cpf-go">Copy</button></div>`;
  }
  showModal(`<div class="sheet cpf-sheet"><div class="cs-head"><h3 class="plain">Copy from another list</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
    ${cvDirHtml("from")}<p class="hint cpf-to">Into <b dir="ltr"><bdi>${esc(cpfName(p))}</bdi>${cpfUnit(p) ? " · " + cpfUnit(p) : ""}${multicam(p) ? " · Camera " + camActive(p) : ""}</b></p>${body}</div>`);
}
function cpfGo() {
  const c = app.cpf, p = c && findProd(c.to), src0 = c && findProd(c.from); if (!p || !src0) return;
  const src = c.cam ? cpfView(src0, c.cam) : src0;
  const gear = !!document.getElementById("cpf-gear")?.checked, det = !!document.getElementById("cpf-det")?.checked, empty = !!document.getElementById("cpf-empty")?.checked;
  if (!gear && !det && !empty) { toast("Tick what to copy."); return; }
  const DF = p.mainOf ? ["dp", "ac", "acPhone", "prep", "shootStart", "shootEnd", "shootDays", "days"] : ["company", "dp", "ac", "acPhone", "prep", "shootStart", "shootEnd", "shootDays", "days", "notes", "notesRich", "notesBold", "notesSize"];
  const cp = v => v && typeof v === "object" ? clone(v) : v;   // (clone turns a string into {})
  const before = { items: clone(p.items), clashOk: cp(p.clashOk), det: Object.fromEntries(DF.map(k => [k, cp(p[k])])), sameDates: p.sameDates }, srcItems = clone(src0.items), srcCams = cp(src0.cams), srcOk = cp(src0.clashOk);
  const u2 = !p.mainOf ? unit2Of(p) : null, u2Notes = u2 ? { notes: u2.notes, notesRich: clone(u2.notesRich) } : null;
  let r = { items: [], matched: [], typed: [], same: 0, cross: false }, n = 0;
  if (gear) { r = cpfItems(p, src); n = applySavedList(p, { items: r.items }, 1, c.mode).n; }
  if (det) { for (const k of DF) if (src[k] !== undefined) p[k] = cp(src[k]); if (p.mainOf) p.sameDates = false;
    if (u2 && DF.includes("notes")) { u2.notes = p.notes; u2.notesRich = clone(p.notesRich || []); touch(u2); } }
  if (empty) {   // the camera copied from (or every camera, for All); a list without cameras, all of it
    const wipe = k => { if (k === camActive(src0)) src0.items = {}; else if (src0.cams && src0.cams[k]) src0.cams[k].items = {}; };
    if (!c.cam) src0.items = {}; else if (c.cam === "ALL") camKeys(src0).forEach(wipe); else wipe(c.cam);
    if (!c.cam || c.cam === "ALL") src0.clashOk = {}; touch(src0); }
  touch(p); closeModal(); app.cpf = null;
  app.tab = "list"; render();
  const what = [gear ? `${n} item${n === 1 ? "" : "s"}` : "", det ? "the details" : ""].filter(Boolean).join(" and ");
  const undo = () => { const q = findProd(p.id); if (!q) return; q.items = before.items; q.clashOk = before.clashOk; for (const [k, v] of Object.entries(before.det)) { if (v === undefined) delete q[k]; else q[k] = v; } if (q.mainOf) q.sameDates = before.sameDates; touch(q);
    if (u2 && u2Notes) { Object.assign(u2, u2Notes); touch(u2); }
    if (empty) { const sq = findProd(src0.id); if (sq) { sq.items = srcItems; if (srcCams) sq.cams = srcCams; sq.clashOk = srcOk; touch(sq); } } rerenderKeepScroll(); };
  if (r.cross && gear) {   // from another house: what was matched and what came as a typed line, to check
    showModal(`<div class="sheet cpf-sheet"><div class="cs-head"><h3 class="plain">Copied from ${esc((houseById(src.houseId) || {}).name || "another house")}</h3><button class="iconbtn cs-x" type="button" data-act="modal-close" aria-label="Close">×</button></div>
      ${r.same ? `<p class="hint"><b class="num">${r.same}</b> the same item${r.same === 1 ? "" : "s"} in ${esc(houseById(p.houseId).name)}'s catalog.</p>` : ""}
      ${r.matched.length ? `<p class="hint">Matched by name (${r.matched.length}), check them:</p><ul class="cpf-res">${r.matched.map(([a, z]) => `<li><span dir="auto">${esc(a)}</span><span class="cpf-arrow" aria-hidden="true">→</span><b dir="auto">${esc(z)}</b></li>`).join("")}</ul>` : ""}
      ${r.typed.length ? `<p class="hint">No match in ${esc(houseById(p.houseId).name)}'s catalog: typed lines (${r.typed.length}):</p><ul class="cpf-res">${r.typed.map(a => `<li><span dir="auto">${esc(a)}</span></li>`).join("")}</ul>` : ""}
      <div class="modal-actions"><span class="grow"></span><button class="btn primary" type="button" data-act="modal-close">Done</button></div></div>`);
  }
  undoable("Copied", what + (empty ? ", and emptied the other list" : ""), undo);
}
/* put a saved list into a production. Items already there are added to (mode "add") or left alone (mode "skip"); an item's own packages
   come along when it is the trigger, and a package item the list holds itself keeps the list's quantity (no double add) */
function applySavedList(p, L, mult, mode) {
  const und = snapItems(p), before = new Set(Object.keys(p.items)); let n = 0;
  bulkAdd = true;
  try {
    for (const it of L.items) {
      const q = Math.max(1, it.qty * mult);
      let id = it.id;
      if (id) {
        if (!ITEM.has(id)) continue;
        if (before.has(id)) { if (mode === "add") { setQty(p, id, lineQty(p.items[id]) + q); n++; } continue; }
        setQty(p, id, q);
      } else {
        const have = customLineId(p, it.name, it.section);
        if (have) { if (mode === "add") { p.items[have].qty += q; n++; } continue; }
        id = addCustomLine(p, it.name, it.section); p.items[id].qty = q;
      }
      const l = p.items[id]; if (!l) continue;
      if (it.note && !l.note) l.note = it.note;
      if (it.id && it.name && !before.has(id)) l.name = String(it.name).slice(0, 160);   // a name changed in Check the import; the item's own stays as orig
      if ((it.kids || []).length && !(l.children || []).length) l.children = it.kids.map(c => ({ id: uid("k"), name: c.name, qty: c.qty }));
      if (it.tx !== undefined && l.tx !== undefined && !before.has(id) && !wlEven(id, l)) { l.tx = it.tx * mult; l.rx = it.rx * mult; l.qty = lineQty(l); l.sets = l.qty; }   // a set with more TX or RX than it holds (an import)
      n++;
    }
  } finally { bulkAdd = false; }
  touch(p);
  // a saved or imported list with a hand unit: asked for motors once it is all in, and only when none came with it (Ofir 21.12)
  const host = Object.keys(p.items).find(id => !before.has(id) && MOTOR_HOST.test(ITEM.get(id)?.it.name || ""));
  if (host && !motorsOn(p, ITEM.get(host).h)) motorPicker(p, host);
  return { n, und };
}
function saveListDialog(p) {
  const items = listItemsOf(p); if (!items.length) { toast("The list is empty."); return; }
  showModal(`<form class="form dialog" id="saveListForm" autocomplete="off"><h3 class="plain">Save as a list</h3>
    <p class="hint">${items.length} item${items.length === 1 ? "" : "s"} with their quantities, kept in Favorites › Lists for any ${esc(houseById(p.houseId).name)} production.</p>
    <div class="field"><label for="sl-name">Name</label><input id="sl-name" name="name" maxlength="80" required dir="auto" placeholder="e.g. Documentary kit" value=""></div>
    <div class="field"><label for="sl-note">Note <span class="opt">optional</span></label><input id="sl-note" name="note" maxlength="140" dir="auto" placeholder="Shown under the name" value=""></div>
    <p class="hint">A list saved under an existing name updates it.</p>
    <div class="modal-actions"><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save list</button></div></form>`);
  setTimeout(() => document.getElementById("sl-name")?.focus(), 60);
}
function editListDialog(id) {
  const L = savedLists().find(x => x.id === id); if (!L) return;
  showModal(`<form class="form dialog" id="editListForm" data-id="${esc(id)}" autocomplete="off"><h3 class="plain">Edit list</h3>
    <div class="field"><label for="el-name">Name</label><input id="el-name" name="name" maxlength="80" required dir="auto" value="${esc(L.name)}"></div>
    <div class="field"><label for="el-note">Note <span class="opt">optional</span></label><input id="el-note" name="note" maxlength="140" dir="auto" placeholder="Shown under the name" value="${esc(L.note || "")}"></div>
    <div class="field"><span class="lbl">Items · set a quantity of 0 to remove one</span><ul class="sl-rows">${L.items.map((it, i) => `<li class="sl-row"><span class="sl-n" dir="auto">${esc(listItemName(it))}</span><input type="number" name="q${i}" min="0" max="999" inputmode="numeric" value="${it.qty}" aria-label="Quantity of ${esc(listItemName(it))}"></li>`).join("")}</ul></div>
    <div class="modal-actions"><button class="btn danger" type="button" data-act="list-del" data-id="${esc(id)}">Delete</button><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Save</button></div></form>`);
}
function dupListDialog(p, L, mult) {
  const d = listDupes(p, L);
  app.pendingList = { id: L.id, mult };
  showModal(`<div class="dialog"><h3 class="plain">Already on the list</h3>
    <p class="hint">${d.length} of ${L.items.length} items from “${esc(L.name)}” are already in this list.</p>
    <ul class="sl-rows dup">${d.map(it => { const have = it.id ? p.items[it.id] : p.items[customLineId(p, it.name, it.section)]; return `<li class="sl-row"><span class="sl-n" dir="auto">${esc(listItemName(it))}</span><span class="sl-have">${lineQty(have)} → ${lineQty(have) + it.qty * mult}</span></li>`; }).join("")}</ul>
    <div class="modal-actions stack"><button class="btn primary" type="button" data-act="list-dup-add">Add the quantities</button><button class="btn" type="button" data-act="list-dup-skip">Skip these ${d.length}</button><button class="btn ghost" type="button" data-act="modal-close">Cancel</button></div></div>`);
}
function runSavedList(p, id, mult, mode) {
  const L = savedLists().find(x => x.id === id); if (!L) return;
  const { n, und } = applySavedList(p, L, mult, mode);
  closeModal();
  if (n) { tabSave(); app.tab = "list"; app.editing = null; render(); const ls = document.getElementById("listSecs"); window.scrollTo(0, ls ? Math.max(0, ls.getBoundingClientRect().top + window.scrollY - 140) : 0); undoable("Added", `${n} item${n === 1 ? "" : "s"}`, und); }
  else { rerenderKeepScroll(); toast("Nothing new to add."); }
}
const listProd = L => ({ items: Object.fromEntries(L.items.map((it, i) => [it.id || "c" + i, { section: it.id ? (ITEM.get(it.id) ? ITEM.get(it.id).it.section : "accessories") : it.section, qty: it.qty, name: listItemName(it) }])) });
const listMulHtml = (L, m) => `<span class="stepper sm sl-mul"><button type="button" data-act="list-mul" data-id="${esc(L.id)}" data-d="-1" aria-label="One set less">−</button><span class="sl-x" aria-label="${m} set${m === 1 ? "" : "s"}">×${m}</span><button type="button" data-act="list-mul" data-id="${esc(L.id)}" data-d="1" aria-label="One set more">+</button></span>`;
/* Close all / Open all: one icon button, the same on the Camera List and in Favorites */
const FOLD_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20l5-5 5 5M7 4l5 5 5-5"/></svg>`;
const UNFOLD_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 15l5 5 5-5M7 9l5-5 5 5"/></svg>`;
const allBtn = (act, anyOpen) => `<button class="btn icon-btn lt-ico" type="button" data-act="${act}" data-open="${anyOpen ? 0 : 1}" aria-label="${anyOpen ? "Close all" : "Open all"}" title="${anyOpen ? "Close all" : "Open all"}">${anyOpen ? FOLD_ICON : UNFOLD_ICON}</button>`;
const BACK_ICON_L = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
const ADD_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
const BACK_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
const listSub = L => `<span class="sl-sub">${(h => h ? `<span class="pc-house" data-house="${esc(h.id)}">${esc(h.name)}</span><span class="sl-dot" aria-hidden="true">·</span>` : "")(houseById(L.houseId))}${L.note ? `<span class="sl-note" dir="auto">${esc(L.note)}</span><span class="sl-dot" aria-hidden="true">·</span>` : ""}<span class="sl-cnt"><span class="num">${L.items.length}</span> item${L.items.length === 1 ? "" : "s"} · <span class="num">${listPcs(L)}</span> pcs</span></span>`;
function savedListsHtml(p, h) {
  const mine = savedLists().filter(L => L.houseId === p.houseId), others = savedLists().length - mine.length;
  if (app.openList) { const L = savedLists().find(x => x.id === app.openList); if (L && L.houseId === p.houseId) return savedListOpenHtml(L); app.openList = null; }
  if (!mine.length) return `<p class="hint sl-empty">No saved lists yet. Open Camera List and tap Save as a list to keep the whole list under a name. Then add it to any production in one tap.</p>${others ? `<p class="hint">${others} saved list${others === 1 ? "" : "s"} for other rental houses.</p>` : ""}`;
  app.listMul = app.listMul || {};
  return `<ul class="sl-list">${mine.map(L => { const m = app.listMul[L.id] || 1; return `<li class="sl-card"><button class="sl-head" type="button" data-act="list-open" data-id="${esc(L.id)}" aria-label="Open ${esc(L.name)}"><b dir="auto">${esc(L.name)}</b>${listSub(L)}</button>
    <span class="sl-act">${p.browse ? `<button class="btn primary sm sl-add" type="button" data-act="list-start" data-id="${esc(L.id)}" aria-label="Start a production with ${esc(L.name)}">${ADD_ICON}<span>Start</span></button>` : `<button class="btn primary sm sl-add" type="button" data-act="list-add" data-id="${esc(L.id)}" aria-label="Add ${esc(L.name)} to the Camera List${m > 1 ? `, ${m} sets` : ""}">${ADD_ICON}<span>Add${m > 1 ? ` ×${m}` : ""}</span></button>`}</span>
    <span class="sl-bar" data-act="list-open" data-id="${esc(L.id)}">${mixBar(listProd(L))}</span></li>`; }).join("")}</ul>${others ? `<p class="hint">${others} saved list${others === 1 ? "" : "s"} for other rental houses.</p>` : ""}`;
}
/* a saved list opened: the same card in the same place (back and edit beside the name), then the list section by section like the Camera List */
function savedListOpenHtml(L) {
  const pp = listProd(L), by = linesBySection(pp), m = (app.listMul || {})[L.id] || 1;
  const kids = it => (it.kids || []).length ? `<ul class="kids">${it.kids.map(c => `<li>– ${c.qty ? c.qty + "x " : ""}${esc(c.name)}</li>`).join("")}</ul>` : "";
  const byId = Object.fromEntries(L.items.map((it, i) => [it.id || "c" + i, it]));
  const secs = allSections(pp).filter(s => by[s.id].length).map(s => `<div class="section" style="--tape: ${secTape(s)}"><h3><span>${tapeIcon(s.cat ? (s.cat === "_other" ? "custom" : s.cat) : s.custom ? "custom" : s.id, secName(s.id))}${esc(secName(s.id))}</span><span class="cnt num">${by[s.id].reduce((a, [, l]) => a + l.qty, 0)}</span></h3>
      <div class="sec-body"><ul class="lines">${by[s.id].map(([id, l]) => { const it = byId[id]; return `<li class="line sl-line"><span class="sl-q num">${it.qty} x</span><span class="sl-ln"><span dir="auto">${esc(l.name)}</span>${it.note ? `<span class="sl-lnote" dir="auto"> (${esc(it.note)})</span>` : ""}${kids(it)}</span></li>`; }).join("")}</ul></div></div>`).join("");
  return `<div class="sl-open"><div class="sl-card sl-ohead">
      <div class="sl-orow"><button class="iconbtn sl-back" type="button" data-act="list-back" aria-label="Back to the lists">${BACK_ICON}</button><b dir="auto">${esc(L.name)}</b><button class="iconbtn sl-edit" type="button" data-act="list-edit" data-id="${esc(L.id)}" aria-label="Edit ${esc(L.name)}">${PEN_ICON}</button></div>
      ${listSub(L)}<span class="sl-bar">${mixBar(pp)}</span>
      <div class="sl-act wide">${cur() && cur().browse ? `<button class="btn primary sl-add sl-start" type="button" data-act="list-start" data-id="${esc(L.id)}">${ADD_ICON}<span>Start a production with it</span></button>` : `${listMulHtml(L, m)}<button class="btn primary sl-add" type="button" data-act="list-add" data-id="${esc(L.id)}">${ADD_ICON}<span>Add to list</span></button>`}</div></div>${secs}</div>`;
}
function favTabsHtml() { const f = favoritesFor(cur()), n = f.starred.length + f.custom.length, nl = savedLists().filter(L => L.houseId === cur().houseId).length;
  return `${cur().browse ? "" : `<p class="fav-house-note">Favorites are saved per rental house.</p>`}<div class="seg sm fav-tabs" role="group" aria-label="Favorites">${[["items", "Items", n], ["lists", "Lists", nl]].map(([v, t, k]) => `<button type="button" data-act="fav-tab" data-v="${v}" aria-pressed="${(app.favTab || "items") === v}">${t}${k ? ` <span class="num">${k}</span>` : ""}</button>`).join("")}</div>`; }
function viewFavorites(p, h) {
  const f = favoritesFor(p);
  const cRows = f.custom.map(c => {
    const lid = customLineId(p, c.name, c.section);
    const ctl = lid ? stepper("l", lid, p.items[lid].qty, null, false) : `<button class="add" type="button" data-act="addfav" data-name="${esc(c.name)}" data-section="${esc(c.section)}" aria-label="Add">+</button>`;
    return `<li class="item ${lid ? "on" : ""}">${starBtn(c.key, c)}<span class="info"><span class="nm">${esc(c.name)}</span><span class="specs"><span>${esc(secName(c.section))}</span><button class="to-cat" type="button" data-act="to-catalog" data-fav="${esc(c.key)}" data-name="${esc(c.name)}" data-section="${esc(c.section)}">Add to catalog</button></span></span><span class="ctl">${ctl}</span></li>`;
  }).join("");
  const starred = favByCategory(h, f.starred.map(e => [e, rowHtml(p, e.it, "")]));
  const typed = cRows ? favCatHtml("custom", "Not in the catalog", "var(--tape-custom)", tapeIcon("custom"), f.custom.length, cRows) : "";
  const nStar = f.starred.length + f.custom.length;
  if (app.favTab === "lists") return `<section class="pad fav-pad">${favTabsHtml()}${savedListsHtml(p, h)}</section>`;
  const keys = [...new Set(f.starred.map(e => e.c.id))].concat(cRows ? ["custom"] : []), anyOpen = keys.some(k => !app.open.has("favx/" + k));
  return `<section class="pad fav-pad">${favTabsHtml()}
    <div class="list-tools fav-tools" data-keep="tools">
      <label class="search lsearch" for="fq"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
        <input data-sug="search" id="fq" type="search" placeholder="Search favorites" autocomplete="off" value="${esc(app.fq || "")}" aria-label="Search Favorites"></label>
      ${keys.length > 1 ? allBtn("fav-all", anyOpen) : ""}</div>
    <p class="empty" id="fqNone" hidden>No favorites match. Try another word.</p>
    <div class="fav-group" data-fg="star">
      ${starred || typed ? starred + typed : `<p class="hint fav-empty">${tile("star", "fe-t")}<span>Tap ☆ next to any item in Add Gear or in the list to keep it here for quick picking.</span></p>`}</div>
  </section>`;
}
/* a category block in Favorites: tap its heading to close or open it, like the Camera List sections */
function favCatHtml(k, name, tape, icon, n, list) {
  const shut = app.open.has("favx/" + k);
  return `<div class="fav-cat${shut ? " closed" : ""}" style="--tape: ${tape}"><h4 class="fav-cat-h" data-act="fav-cat" data-k="${esc(k)}">${icon}<span class="fc-n">${esc(name)}</span><span class="cnt">${n}</span><button class="iconbtn sec-tog" type="button" data-act="fav-cat" data-k="${esc(k)}" aria-expanded="${!shut}" aria-label="${shut ? "Open" : "Close"} ${esc(name)}">${CHEV}</button></h4><ul class="fav-list">${list}</ul></div>`;
}
/* favorites laid out like the catalog: one open block per category, a small heading per subcategory, catalog order inside */
function favByCategory(h, rows) {
  const cats = h.categories.map(c => ({ c, subs: new Map() }));
  for (const [e, html] of rows.sort((a, b) => a[0].ord - b[0].ord)) {
    const b = cats.find(x => x.c === e.c); if (!b) continue;
    if (!b.subs.has(e.s)) b.subs.set(e.s, []);
    b.subs.get(e.s).push(html);
  }
  return cats.filter(b => b.subs.size).map(({ c, subs }) => {
    const n = [...subs.values()].reduce((a, l) => a + l.length, 0);
    // items placed straight in the category come first, without a heading
    const list = [...subs.entries()].sort((a, b) => (a[0].direct ? 0 : 1) - (b[0].direct ? 0 : 1))
      .map(([s, l]) => (s.direct ? "" : `<li class="fav-head">${esc(s.name)}<span class="cnt">${l.length}</span></li>`) + l.join("")).join("");
    return favCatHtml(c.id, c.name, catTape(c), tapeIcon(c.merged || STD_BY_NAME[String(c.name || "").trim().toLowerCase()] || c.id, c.name), n, list);
  }).join("");
}

/* ----- Gear list: the production's list, in the user's section layout ----- */
/* the order the catalog shows now (categories, subcategories, groups and items as the user arranged them in Add Gear): lists and documents follow it too */
var RANK = null;
function catRank() {
  if (RANK) return RANK;
  RANK = new Map(); let n = 0;
  const add = id => { if (!RANK.has(id)) RANK.set(id, n++); };
  for (const h of HOUSES) for (const c of h.categories) {
    const keys = c.subcategories.map(x => x.key), lb = looseBlocks(h, c.id, c.direct.items, keys, new Set(keys));
    lb.get("").forEach(it => add(it.id));
    for (const sub of c.subcategories) { shownOrder(h, sub).forEach(add); sub.items.forEach(it => add(it.id)); (lb.get(sub.key) || []).forEach(it => add(it.id)); }
    c.direct.items.forEach(it => add(it.id));
  }
  return RANK;
}
function linesBySection(p) {
  const by = Object.fromEntries(allSections(p).map(s => [s.id, []]));
  // a line whose section was deleted goes back to its catalog section, or AKS (a list laid out by categories: its item's category, or Other)
  if (byCat(p)) for (const [id, l] of Object.entries(p.items)) (by[lineSec(p, id, l)] || by[CAT_OTHER]).push([id, l]);
  else for (const [id, l] of Object.entries(p.items)) (by[l.section] || by[ITEM.get(id)?.it.section] || by.aks).push([id, l]);
  // lines the user dragged keep their place; the rest follow catalog order, typed-in items last
  const key = (l, id) => l.pos !== undefined ? [0, l.pos, 0] : [1, l.custom ? 1e9 : (catRank().get(id) ?? l.ord ?? 0), l.added || 0];
  for (const k in by) by[k].sort((a, b) => { const x = key(a[1], a[0]), y = key(b[1], b[0]); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
  return by;
}
function lineHtml(p, id, l) {
  const e = ITEM.get(id);
  const key = l.custom ? favKeyCustom(l.name, l.section) : id;
  const qtys = l.tx !== undefined
    ? (wlEven(id, l) ? stepper("l", id, lineQty(l), null, false) : setsCtl("l", id, l))   // wireless video: sets where every item has its quantity (a 1:1 set: whole sets only)
    : stepper("l", id, l.qty, null, false);
  const kids = (l.children || []).length ? `<ul class="kids">${l.children.map(c => `<li>– ${c.qty ? c.qty + "x " : ""}${esc(c.name)}</li>`).join("")}</ul>` : "";
  const specs = e ? specsHtml(e.it, "", { list: true }) : "";
  // the short details (format, stop, mount) sit under the name; a set's lens-by-lens line takes the whole width below
  const cut = specs.indexOf('<span class="lt-row'), chips = cut >= 0 ? specs.slice(0, cut) : specs, perL = cut >= 0 ? specs.slice(cut) : "";
  const hay = norm([l.name, l.note, l.brand, l.sku || (e && e.it.sku), ...(l.nd || []), ...(l.children || []).map(c => c.name)].filter(Boolean).join(" "));
  const ed = !!app.editList, editing = ed && app.editing === id;   // the line's editor lives in edit mode only (Ofir 24.12: one model with Add Gear)
  /* the line in two columns: the name and its short details on the left, never reaching into the right one, which holds the tools
     (favorite, product page, edit; launch audit V1: Remove is in the editor, so each tool is a full 44px wide) over the counter; a set's lens-by-lens table under both. The grip: centred on the line */
  const ndBtn = e && e.it.ndset ? `<button class="nd-chip" type="button" data-act="ndpick" data-id="${esc(id)}" aria-label="Change the filters in this set">${(l.nd || []).length ? esc(l.nd.join(" · ")) : "Choose filters"} ${EDIT_ICON}</button>` : "";
  const meta = ndBtn + (chips || (l.custom ? `<button class="to-cat" type="button" data-act="to-catalog" data-id="${esc(id)}">Add to catalog</button>` : ""));
  // the line's editor: name, sub-items, note, then Done; Replace, Move to, Duplicate and Remove in its ⋯ (Ofir 28.12). Its section follows where the item lives in the catalog
  const editor = editing ? `<div class="editor">
      <div class="field"><label for="en-${esc(id)}">Name</label><input id="en-${esc(id)}" type="text" data-ename="${esc(id)}" value="${esc(l.name)}">${e ? `<span class="hint">A new name is kept in ${esc(e.h.name)}'s catalog too, for your next lists.</span>` : ""}</div>
      <div class="field"><span class="lbl">Sub-items</span>
        <ul class="children">${(l.children || []).map(c => `<li class="child">${stepper("k", id + "|" + c.id, c.qty || "", null, true).replace('value=""', 'value="" placeholder="—" title="No quantity: − below 1, + to count again"')}<input type="text" data-kname="${esc(id + "|" + c.id)}" value="${esc(c.name)}" aria-label="Sub-item name"><button class="x" type="button" data-act="krm" data-id="${esc(id + "|" + c.id)}" aria-label="Remove ${esc(c.name)}">×</button></li>`).join("")}</ul>
        <form class="custom-add" data-kadd="${esc(id)}" autocomplete="off"><input name="name" placeholder="New sub-item" aria-label="New sub-item"><button type="submit">+ Add</button></form></div>
      <div class="field"><label for="eo-${esc(id)}">Note</label><input data-sug="note" id="eo-${esc(id)}" type="text" data-note="${esc(id)}" aria-describedby="eoh-${esc(id)}" value="${esc(l.note)}"><span class="hint" id="eoh-${esc(id)}">Shown in brackets after the name.</span></div>
      ${edMenu(id, l)}<button class="btn primary ed-done" type="button" data-act="edit-done">Done</button>
    </div>` : "";
  const ext = (e && linkHtml(e.it, e.h)) || `<span class="ext-gap" aria-hidden="true"></span>`;
  /* outside edit mode: the counter at the line's end, the favorite and product page side by side just before it, at one x down the list
     (Ofir 24.12). In edit mode only Edit, the icon role's 44px button, as in Add Gear (the line's editor: name, sub-items, note, Remove,
     Duplicate); an unseen place keeps the icons' column, so a name wraps the same in both modes */
  const right = ed ? `<span class="cap"><button class="btn icon-btn ed-pen" type="button" data-act="edit-line" data-id="${esc(id)}" aria-label="Edit ${esc(l.name)}" aria-expanded="${editing}">${PEN_ICON}</button></span>${ctlGhost(`<span class="l-bottom">${qtys}</span>`, "l-right")}`
    : `<span class="l-right"><span class="l-bottom">${qtys}</span></span>`;
  const tools = ed ? ROW_TOOLS_GAP : ROW_TOOLS(starBtn(key, { name: l.name, section: l.section }), ext);
  return `<li class="line${ed ? " edit" : ""}" data-line="${esc(id)}" data-s="${esc(hay)}">${ed ? `<button class="handle" type="button" data-drag="line" data-id="${esc(id)}" aria-label="Move ${esc(l.name)}: drag, or use the arrow keys"></button>` : ""}
      <div class="l-grid l-g2">${ed ? GRIP : ""}
        <span class="nm-col"><span class="nm">${esc(l.name)}${l.note ? ` <span class="note">(${esc(l.note)})</span>` : ""}</span></span>${tools}
        ${right}
        ${meta ? `<span class="l-meta${e && !perL && !ndBtn && chips ? fl1(e.it, chips, "") : ""}">${meta}</span>` : ""}${perL ? `<span class="l-per">${perL}</span>` : ""}</div>
      ${l.autoWhy ? `<span class="auto">${esc(`${l.auto} auto-added: ${l.autoWhy}`)}</span>` : ""}
      ${kids}
      ${editor}
    </li>`;
}
/* ----- Media: for each camera on the list, how long a card records at the format it shoots, and how many cards go on the list ----- */
const hasRec = e => !!(e && e.it.camera && !e.it.camera.film && ((e.it.camera.media || []).length || recProfile(e.it.name)));
const shortCard = n => String(n || "").replace(/\b(Memory Card|Card|Memory)\b/gi, "").replace(/\s{2,}/g, " ").trim();
/* a card as the Media Calculator shows it: its name, then its size apart, so the size stays in view when a long name is cut */
function cardLabel(name, camName) {
  // a card of the camera's own make goes without the make: an ARRI camera's "Codex Compact Drive", a RED's "Mini-Mag SSD"
  const make = String(camName || "").split(/\s+/)[0], own = make && new RegExp(`^${make.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+(?=\\S)`, "i");
  // its size, and a speed class written in its name (V30, V60, V90), stand apart, so a long name never hides them
  const n = (own ? shortCard(name).replace(own, "") : shortCard(name)).replace(/\s*\b\d{2,4}\s*GB?(?:\s*[,/]\s*\d{2,4}\s*GB?)+\b/i, ""), m = n.match(/\b\d+(?:\.\d+)?\s?[TG]B\b/i), v = n.match(/\bV(30|60|90)\b/i);
  const base = [m, v].reduce((t, x) => x ? t.replace(x[0], "") : t, n).replace(/\s{2,}/g, " ").trim().replace(/[\s\-–]+$/, "");
  const tail = [m ? m[0].replace(/\s/g, "") : "", v ? v[0].toUpperCase() : ""].filter(Boolean).join(" ");
  return tail && base ? `${base} · ${tail}` : base || tail;
}
const recKey = name => (REC_OF.find(([re]) => re.test(name || "")) || [])[1] || "";
/* the card a camera's figures use: the one picked, else one of its kind already on the list, else a 1TB one (or the biggest under that) */
function pickCard(e, houseId) {
  const choices = cardChoices(e, houseId); if (!choices.length) return "";
  const first = choices.filter(c => c.type === choices[0].type), size = c => cardBytes(c.name) || 1;
  return (first.filter(c => size(c) <= 1.01e12).sort((a, b) => size(b) - size(a))[0] || first.sort((a, b) => size(a) - size(b))[0]).id;
}
function recEnsure(l, e, p) {
  const r = l.rec || (l.rec = {});
  if (p && (!r.card || !ITEM.has(r.card))) { const hid = mcHouseOf(p, e), ch = cardChoices(e, hid); r.card = (ch.find(c => p.items[c.id]) || {}).id || pickCard(e, hid); }
  const prof = recProfile(e.it.name); if (!prof || r.mbps) return;
  const last = (app.settings.recLast || {})[recKey(e.it.name)] || {};
  const c = prof.find(x => x.n === r.codec) || prof.find(x => x.n === last.codec) || prof[0];
  r.codec = c.n;
  const md = c.m.find(x => x[0] === r.mode) || c.m.find(x => x[0] === last.mode) || c.m[0];
  r.mode = md[0];
  const fps = r.fps || last.fps || app.settings.recFps || 25, opts = REC_FPS.filter(f => f <= md[3]);
  r.fps = opts.includes(fps) ? fps : opts.filter(f => f <= fps).pop() || opts[0] || 24;
}
/* a recording mode, in its parts: the sensor area it uses (its width in K and its shape), and the file it records */
const OUT_ONLY = /^(UHD|4K DCI|HD|C4K|2K)$/;
function modeParts(label) { const i = label.indexOf(" → "); return i > 0 ? { sensor: label.slice(0, i), out: label.slice(i + 3) } : { sensor: label, out: "" }; }
function sensorText(sn) { return sn.replace(/\bOG\b/, "Open Gate"); }
/* the part of the sensor a recording is read from (Multicam's Sensor coverage), for the cameras whose formats name only the file
   they make (or whose names don't say): each scan mode, the files it records, its area in mm, and the frame rates it allows.
   From the makers' specs and help guides; "≈" marks an area worked out from the pixel's size × the pixels read.
   A row: [scan, the files (| between), area, top frame rate (0: any), lowest frame rate (0: any), a word on it] */
const SCANS = [
  [/\bFX6\b|\bFR7\b/i, [["Full Frame", "4K DCI|UHD", "35.7 × 18.8", 60, 0, "the whole width, scaled"], ["Full Frame, 10% crop", "4K DCI|UHD", "≈32.1 × 18.1", 0, 61, "above 60 fps"],
    ["Full Frame", "HD", "35.7 × 18.8", 0, 0, "the whole width, scaled"], ["Super 35", "HD", "≈23.8 × 13.4", 0, 0, "1.5x crop"]]],
  [/\bFX30\b/i, [["Super 35", "4K DCI|UHD", "≈22.5 × 12.6", 60, 0, "6K read, scaled"], ["Super 35, 1.6x crop", "4K DCI|UHD", "≈14.4 × 8.1", 0, 61, "above 60 fps"],
    ["Super 35", "HD", "≈22.5 × 12.6", 0, 0, "scaled"]]],
  [/\bFX3\b|A7S (Mark )?III\b/i, [["Full Frame", "4K DCI|UHD", "≈35.6 × 20.0", 60, 0, "the whole width, 4.2K read"], ["Full Frame, 1.1x crop", "4K DCI|UHD", "≈32.2 × 18.1", 0, 61, "above 60 fps"],
    ["Full Frame", "HD", "≈35.6 × 20.0", 0, 0, "the whole width, scaled"], ["Super 35", "HD", "≈23.7 × 13.4", 0, 0, "1.5x crop"]]],
  [/\bFX2\b|A7 IV\b/i, [["Full Frame", "4K DCI|UHD", "≈35.9 × 20.2", 30, 0, "7K read, scaled"], ["Super 35", "4K DCI|UHD", "≈23.9 × 13.5", 0, 0, "1.5x crop, 4.6K read; the only choice above 30 fps"],
    ["Full Frame", "HD", "≈35.9 × 20.2", 0, 0, "scaled"], ["Super 35", "HD", "≈23.9 × 13.5", 0, 0, "1.5x crop"]]],
  [/\bA7 ?V\b|ILCE-7M5\b/i, [["Full Frame", "UHD", "≈35.9 × 20.2", 0, 0, "7K read, scaled; at 50/60p only with 4K angle of view Priority On"],
    ["Full Frame, narrowed", "UHD", "", 60, 31, "4K angle of view Priority Off at 50/60p; Sony gives no size"],
    ["Super 35", "UHD", "≈23.9 × 13.5", 0, 0, "1.5x crop; the only choice above 60 fps"],
    ["Super 35, narrowed", "UHD", "", 0, 61, "4K angle of view Priority Off at 100/120p; Sony gives no size"],
    ["Full Frame", "HD", "≈35.9 × 20.2", 0, 0, "scaled"], ["Super 35", "HD", "≈23.9 × 13.5", 0, 0, "1.5x crop"]]],
  [/A7S (Mark )?II\b/i, [["Full Frame", "UHD", "≈35.6 × 20.0", 0, 0, "the whole width"], ["Full Frame", "HD", "≈35.6 × 20.0", 60, 0, "scaled"],
    ["Super 35", "HD", "≈23.3 × 13.1", 60, 0, "1.5x crop"], ["2.2x crop", "HD", "≈16.1 × 9.1", 0, 61, "above 60 fps"]]],
  [/A7S\b(?!\s*(Mark|II))/i, [["Full Frame", "UHD|HD", "≈35.6 × 20.0", 0, 0, "the whole width"], ["Super 35", "UHD|HD", "≈23.3 × 13.1", 0, 0, "1.5x crop"]]],
  [/A7 (Mark )?III\b/i, [["Full Frame", "UHD", "≈35.6 × 20.0", 25, 0, "6K read, scaled"], ["Full Frame, 1.2x crop", "UHD", "≈29.7 × 16.7", 0, 26, "at 30 fps"],
    ["Super 35", "UHD|HD", "≈23.7 × 13.4", 0, 0, "1.5x crop"], ["Full Frame", "HD", "≈35.6 × 20.0", 0, 0, "scaled"]]],
  [/FS7/i, [["Super 35", "4K DCI", "24.0 × 12.7", 0, 0, "the whole sensor"], ["Super 35", "UHD", "≈22.5 × 12.7", 0, 0, ""], ["Super 35", "HD", "≈22.5 × 12.7", 0, 0, "scaled"],
    ["Center Scan (≈S16)", "HD", "≈11.3 × 6.3", 0, 0, "2x crop"]]],
  [/FS5/i, [["Super 35", "UHD|HD", "≈22.5 × 12.7", 0, 0, "full scan"], ["Center Scan (≈S16)", "HD", "≈11.3 × 6.3", 0, 0, "2x crop"]]],
  [/FS700/i, [["Super 35", "4K DCI", "24.0 × 12.7", 0, 0, "the whole sensor"], ["Super 35", "UHD|HD", "≈22.5 × 12.7", 0, 0, ""]]],
  [/C300(?!\s*Mark)/i, [["Super 35", "HD", "24.6 × 13.8", 0, 0, "the whole sensor, scaled"]]],
  [/C300 Mark II\b/i, [["Super 35", "4K DCI", "≈26.2 × 13.8", 0, 0, ""], ["Super 35", "UHD", "24.6 × 13.8", 0, 0, ""], ["Super 35", "HD", "24.6 × 13.8", 60, 0, "scaled"],
    ["Super 16 (2K crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/\bC70\b/i, [["Super 35", "4K DCI", "26.2 × 13.8", 0, 0, ""], ["Super 35", "UHD", "≈24.6 × 13.8", 0, 0, ""], ["Super 35", "HD", "≈24.6 × 13.8", 60, 0, "scaled"],
    ["Super 16 (crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/C500 Mark II/i, [["Full Frame", "FF 5.9K", "38.1 × 20.1"], ["Full Frame 4:3", "4:3 4.2K", "≈26.8 × 20.1", 0, 0, "for anamorphic"], ["Full Frame 6:5", "6:5 3.8K", "≈24.1 × 20.1", 0, 0, "for anamorphic"],
    ["Super 35 (crop)", "S35 4K", "≈26.2 × 13.8"], ["Super 16 (crop)", "S16 2K", "≈13.1 × 6.9"],
    ["Full Frame", "4K DCI", "38.1 × 20.1", 60, 0, "5.9K read, scaled"], ["Full Frame", "UHD|HD", "35.7 × 20.1", 60, 0, "scaled"],
    ["Super 35 (crop)", "4K DCI", "≈26.2 × 13.8", 60], ["Super 35 (crop)", "UHD|HD", "≈24.6 × 13.8", 60], ["Super 16 (crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/\bC400\b/i, [["Full Frame", "FF 6K", "36.0 × 19.0"], ["Super 35 (crop)", "S35 4.3K", "26.2 × 13.8"], ["Super 16 (crop)", "S16 2K", "≈13.1 × 6.9"],
    ["Full Frame", "4K DCI", "36.0 × 19.0", 60, 0, "6K read, scaled"], ["Full Frame", "UHD|HD", "33.8 × 19.0", 60, 0, "scaled"],
    ["Super 35 (crop)", "4K DCI", "26.2 × 13.8", 60], ["Super 35 (crop)", "UHD|HD", "≈24.6 × 13.9", 60], ["Super 35, 6% crop", "4K DCI|UHD", "≈24.7 × 13.0", 0, 61, "above 60 fps"],
    ["Super 16 (crop)", "HD", "≈12.3 × 6.9", 0, 0, "the only choice above 60 fps"]]],
  [/\bC80\b/i, [["Full Frame", "FF 6K", "36.0 × 19.0"], ["Super 35 (crop)", "S35 4.3K", "26.2 × 13.8"],
    ["Full Frame", "4K DCI", "36.0 × 19.0", 60, 0, "6K read, scaled"], ["Full Frame", "UHD|HD", "33.8 × 19.0", 60, 0, "scaled"],
    ["Super 35 (crop)", "4K DCI", "26.2 × 13.8", 60], ["Super 35 (crop)", "UHD", "≈24.6 × 13.9", 60], ["Super 35, 6% crop", "4K DCI|UHD", "≈24.7 × 13.0", 0, 61, "above 60 fps"],
    ["Super 35 (crop)", "HD", "≈24.6 × 13.9", 0, 0, ""]]],
  [/Ronin 4D/i, [["Full Frame", "6K", "36.0 × 19.0"], ["Full Frame", "C4K|2K", "36.0 × 19.0", 60, 0, "6K read, scaled"], ["Super 35", "C4K|2K", "≈24.5 × 12.9", 0, 0, "the only choice above 60 fps"]]],
  [/Ursa Mini Pro 4\.6K/i, [["Full sensor", "4.6K", "25.34 × 14.25"], ["Full width", "4.6K 2.4:1", "25.34 × 10.56"], ["Window", "4K DCI", "22.52 × 11.88"],
    ["Window", "UHD", "21.12 × 11.88"], ["Scaled from 4.6K", "UHD|HD", "25.34 × 14.25"], ["Window", "HD", "10.56 × 5.94"]]],
  [/Pocket Cinema Camera 4K/i, [["Full sensor", "4K DCI", "18.96 × 10.0"], ["Full width", "4K 2.4:1", "≈18.96 × 7.96"], ["Window", "UHD", "≈17.78 × 10.0"],
    ["Window", "2.8K anamorphic", "≈13.33 × 10.0"], ["Window (≈S16)", "2.6K 16:9", "≈12.44 × 7.0"], ["2.6K window, scaled", "HD", "≈12.44 × 7.0"], ["Full sensor, scaled", "HD", "18.96 × 10.0", 60]]],
  [/Pocket Cinema Camera 6K/i, [["Super 35, full", "6K", "23.10 × 12.99"], ["Full width", "6K 2.4:1", "≈23.10 × 9.63"], ["Window", "5.7K 17:9", "≈21.6 × 11.4"],
    ["Scaled from 5.7K", "4K DCI", "≈21.6 × 11.4"], ["Window", "3.7K 6:5 anamorphic", "≈14.0 × 11.7"], ["Window (≈S16)", "2.8K 17:9", "≈10.8 × 5.7"],
    ["Scaled from 6K", "UHD", "23.10 × 12.99"], ["Scaled from 6K", "HD", "23.10 × 12.99", 60], ["2.8K window, scaled", "HD", "≈10.8 × 5.7", 0, 61, "above 60 fps"]]],
  [/\bZV-1\b(?!\s*(II|M2)\b)/i, [["1.0-type, 1.09x crop", "UHD", "≈12.1 × 6.8", 0, 0, "full pixel readout, ≈1.7x the 4K pixels, scaled"],
    ["1.0-type", "HD", "", 0, 0, "Sony gives no size"]]],
  // AG's cameras (19.12): the sensor each records from; no size where the maker gives none
  [/5D Mark IV\b/i, [["Full Frame, 1.74x crop", "4K DCI", "", 0, 0, "a 4096 × 2160 window of the sensor"], ["Full Frame", "HD", "36 × 24 sensor", 0, 0, "the whole width, scaled"]]],
  [/C100 Mark II\b/i, [["Super 35", "HD", "24.6 × 13.8", 0, 0, "the whole sensor, scaled"]]],
  [/AG-CX10\b/i, [["1/2.5-type", "UHD|HD", "", 0, 0, "Panasonic gives no size"]]],
  [/HC-V800\b/i, [["1/2.3-type", "HD", "", 0, 0, "Panasonic gives no size"]]], [/HC-X920\b/i, [["1/2.3-type, 3MOS", "HD", "", 0, 0, "Panasonic gives no size"]]],
  [/HDC-HS300\b/i, [["1/4.1-type, 3MOS", "HD", "", 0, 0, "Panasonic gives no size"]]],
  [/ZV-1 ?(II|M2)\b/i, [["1.0-type", "UHD|HD", "", 0, 0, "Sony gives no size"]]],
  [/AG-CX350/i, [["1.0-type", "UHD|HD", "≈12.9 × 7.3", 0, 0, "the same angle in UHD and FHD"]]],
  [/AG-UX180/i, [["1.0-type, full width", "4K DCI", "≈13.2 × 7.0", 0, 0, "17:9"], ["1.0-type", "UHD|HD", "≈12.5 × 7.0", 0, 0, "16:9, a little narrower than 4K DCI"]]],
  [/DVX-?200/i, [["Four Thirds", "4K DCI", "≈15.6 × 8.2", 0, 0, ""], ["Four Thirds", "UHD", "≈15.1 × 8.5", 30, 0, ""],
    ["Four Thirds, UHD 50/60p crop", "UHD", "≈12.4 × 7.0", 0, 31, "50/60p: a smaller window"],
    ["Four Thirds", "HD", "≈16.5 × 9.3", 0, 0, "the widest mode"]]],
  [/Alexa (Plus|EV)/i, [["16:9", "16:9", "23.76 × 13.37"], ["4:3", "4:3", "23.76 × 17.82"]]],
  [/Venice(?!\s*2)/i, [["4K 17:9, scaled", "HD", "24.3 × 12.8"], ["3.8K 16:9, scaled", "HD", "≈22.8 × 12.8"], ["4K 17:9", "4K DCI", "24.3 × 12.8", 60],
    ["6K 17:9, scaled", "4K DCI", "36.0 × 19.0", 30, 0, "Full Frame licence"], ["3.8K 16:9", "UHD", "≈22.8 × 12.8", 60], ["5.7K 16:9, scaled", "UHD", "≈33.8 × 19.0", 30, 0, "Full Frame licence"]]]];
const camScanRows = e => { for (const [re, rows] of SCANS) if (re.test(e.it.name)) return rows; return null; };
/* the scans a file can be recorded from at this frame rate: the table's rows; a camera with no rows whose formats name only the
   file gets its own named sensor modes (from its other formats) to choose from; null: the format names its sensor area itself */
function camScanOf(e, cd, key, fps) {
  const R = camScanRows(e), keys = cd.m.map(x => modeParts(x[0]).sensor), has = (r, k) => r[1].split("|").includes(k);
  if (R && keys.every(k => R.some(r => has(r, k)))) {
    const f = Number(fps) || 0, seen = new Set(), list = [];
    for (const r of R) if (has(r, key) && (!r[3] || !f || f <= r[3]) && (!r[4] || f >= r[4]) && !seen.has(r[0])) { seen.add(r[0]); list.push({ n: r[0], mm: r[2] || "", note: r[5] || "" }); }
    return list;
  }
  if (keys.every(k => OUT_ONLY.test(k))) {
    const names = [...new Set((recProfile(e.it.name) || []).flatMap(x => x.m.map(m => modeParts(m[0]).sensor)).filter(n => !OUT_ONLY.test(n)))];
    if (names.length) return names.map(n => ({ n: sensorText(n), mm: "", note: "" }));
  }
  return null;
}
/* a Media Calculator value: the camera's format, sensor mode, frame rate, card, card size, or a typed bit rate */
function recSet(l, e, p, k, v) {
  if (k === "mbps") { const n = Math.max(0, Math.min(20000, parseFloat(v) || 0)); if (n) l.rec.mbps = n; else delete l.rec.mbps; return; }
  if (k === "card") { const [id, g] = String(v).split("@"); l.rec.card = id; if (Number(g)) l.rec.gb = Number(g); else delete l.rec.gb; return; }  // "id@256": a plain card, its size
  if (k === "gb") { const g = Number(v); if (g) l.rec.gb = g; else delete l.rec.gb; return; }
  if (k === "fps") { l.rec.fps = Number(v); return; }
  const prof = recProfile(e.it.name); if (!prof) return;
  if (k === "codec") { l.rec.codec = v; recEnsure(l, e, p); }
  if (k === "sensor") {
    const c = prof.find(x => x.n === l.rec.codec); if (!c) return;
    const was = modeParts(l.rec.mode || "").out, opts = c.m.filter(x => modeParts(x[0]).sensor === v);
    const md = opts.find(x => modeParts(x[0]).out === was) || opts[0]; if (!md) return;
    l.rec.mode = md[0]; if (l.rec.fps > md[3]) l.rec.fps = REC_FPS.filter(f => f <= md[3]).pop();
    return;
  }
  if (k === "mode") { l.rec.mode = v; const c = prof.find(x => x.n === l.rec.codec), md = c && c.m.find(x => x[0] === v); if (md && l.rec.fps > md[3]) l.rec.fps = REC_FPS.filter(f => f <= md[3]).pop(); }
}
/* Media Calculator: each camera is one card of tiles, two to a row, a small label over its value.
   A tile to change is filled; a tile that informs is outlined. A tile's choices open in the page, under its row, one line each.
   Under the settings: the card with how many of it, then what they come to */
let mcOpen = null;   // the tile whose choices are open: { id, k }
const splitTail = s => { const i = s.lastIndexOf(" · "); return i > 0 ? [s.slice(0, i), s.slice(i + 3)] : [s, ""]; };
/* "Any camera": a camera from the house's catalog that needn't be on the list, with its own card count (kept per house, apart from the list) */
const isFree = id => /^free\d+$/.test(id || "");
/* with a 2nd unit the calculator shows both units' cameras: "m~<item>" is the main unit's, "u2~<item>" the 2nd unit's */
function mcRoute(p, key) {
  if (/^m~/.test(key || "")) return { p: mainOf(p), id: key.slice(2) };
  if (/^u2~/.test(key || "")) return { p: unit2Of(p) || p, id: key.slice(3) };
  return { p, id: key };
}
function mcFreeList(p) {
  const all = app.settings.mcFree || (app.settings.mcFree = {});
  let list = all[p.houseId];
  if (!Array.isArray(list)) list = all[p.houseId] = list && typeof list === "object" ? [list] : [];  // one camera, as kept before
  if (!list.length) list.push({ id: "", rec: {}, n: 2 });
  for (const f of list) if (f.id && !ITEM.has(f.id)) { f.id = ""; f.rec = {}; }
  return list;
}
const mcFreeOf = (p, id) => { const list = mcFreeList(p); return list[Number(String(id || "free0").slice(4)) || 0] || list[0]; };
/* with more than one camera to compare: each card numbered, with a way to take it away */
const mcFreeHead = (list, id) => list.length > 1 ? `<div class="mc-head"><span>Camera ${Number(id.slice(4)) + 1}</span><button type="button" class="mc-del" data-act="mc-del" data-id="${id}" aria-label="Remove camera ${Number(id.slice(4)) + 1}">Remove</button></div>` : "";
/* the camera list for "Any camera": a search field over every camera of the house, one per line. No past-search suggestions
   on it: the list filters as you type, and their box would cover the cameras under the field (Ofir, 16.12: Sony FX5 couldn't be picked) */
const mcCamList = (p, F, fid) => `<div class="mc-panel mc-cams"><label class="mc-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input type="search" data-mcs placeholder="Search cameras" aria-label="Search cameras" autocomplete="off" enterkeyhint="search"></label>${mcFreeCams(p.houseId).map(k => `<button type="button" class="mc-opt wrap${k === F.id ? " on" : ""}" data-act="mc-pick" data-id="${fid}" data-k="cam" data-v="${esc(k)}" aria-pressed="${k === F.id}"><span class="t-a">${esc(ITEM.get(k).it.name)}</span></button>`).join("")}<p class="mc-none" hidden>No camera by that name</p></div>`;
/* the same camera at both rental houses under different names: one key, so the camera lists show it once */
const CAM_SAME = [[/^sony (ilme-)?fx3$/i, "fx3"], [/^sony venice( 6k)?$/i, "venice"], [/^dji ronin 4d\b/i, "ronin4d"], [/^gopro hero ?black ?7$|^gopro hero7 black$/i, "gopro7"], [/^arri alexa 35( production set.*)?$/i, "alexa35"]];
/* one camera model however a rental house writes it: "Sony FX6 Full-Frame Cinema Camera", "SONY PXW-FX6", "SONY PXW FX6" */
const camModelBase = n => n.trim().replace(/\s+(full-frame |digital |s35 )*(cinema |mirrorless |digital |box |action )*camera$/i, "").replace(/\s+full-frame$/i, "").replace(/^sony (pxw|ilme)[- ]?/i, "Sony ").replace(/^canon (eos )?/i, "Canon ");
const camModelKey = n => { const b = camModelBase(n); for (const [re, k] of CAM_SAME) if (re.test(b)) return "=" + k; return qKey(b); };
const mcFreeCams = houseId => { const seen = new Set();
  return [...ITEM.keys()].filter(k => { const x = ITEM.get(k); if (!(houseId === "any" || x.h.id === houseId) || !hasRec(x) || /\bfor\b/i.test(x.it.name)) return false; const n = camModelKey(x.it.name); if (seen.has(n)) return false; seen.add(n); return true; }).sort((a, b) => ITEM.get(a).it.name.localeCompare(ITEM.get(b).it.name)); };
function mediaCamHtml(p, id) {
  const key = id; ({ p, id } = mcRoute(p, id));
  const unitTag = key !== id ? (/^u2~/.test(key) ? "2nd Unit" : "Main Unit") : "";
  const free = isFree(id), F = free ? mcFreeOf(p, id) : null, list = free ? mcFreeList(p) : null;
  const l = free ? F : p.items[id], e = ITEM.get(free ? F.id : id);
  if (free && !e) {  // no camera chosen yet: only the Camera tile, and its list
    const open = mcOpen && mcOpen.id === id ? mcOpen.k : "";
    return `<div class="media-cam" id="mc-${id}">${mcFreeHead(list, id)}<div class="mc-set"><div class="mc-pair one"><button type="button" class="mc-tile tap${open === "cam" ? " on" : ""}" data-act="mc-open" data-id="${id}" data-k="cam" aria-expanded="${open === "cam"}"><span class="t-l"><span>Camera</span></span><span class="t-v">Choose a camera</span></button></div>${open === "cam" ? mcCamList(p, F, id) : ""}</div></div>`;
  }
  if (!l || !e) return "";
  recEnsure(l, e, p);
  const fit = cardChoices(e, mcHouseOf(p, e)), choices = fit.length ? fit : allCards(mcHouseOf(p, e)), card = l.rec.card, r = recResult(l, e), onList = free ? F.n : card && p.items[card] ? lineQty(p.items[card]) : 0;
  const c = r.c, md = r.md, u = esc(key), open = mcOpen && mcOpen.id === key ? mcOpen.k : "";
  const cardName = card ? ITEM.get(card)?.it.name || "" : "", sizeUnknown = card && !!mediaSizesOf(card);
  const lab = (label, x) => Array.isArray(x) ? `<span class="t-l vs"><span>${label}</span>${x.map(g => `<span aria-hidden="true">${g}</span>`).join("")}</span>` : `<span class="t-l"><span>${label}</span>${x ? `<span class="t-x">${x}</span>` : ""}</span>`;  // x: a note, or other labels the tile may take, laid under it unseen
  // a value, with the tile's other possible values laid under it unseen, so the tile keeps the height of its tallest one and nothing jumps when a setting changes
  const val = (a, all) => all && all.length > 1 ? `<span class="t-v vs"><span>${a}</span>${[...new Set(all)].map(g => `<span aria-hidden="true">${g}</span>`).join("")}</span>` : `<span class="t-v">${a}</span>`;
  const tap = (k, label, a, all, labs) => `<button type="button" class="mc-tile tap${open === k ? " on" : ""}" data-act="mc-open" data-id="${u}" data-k="${k}" aria-expanded="${open === k}">${lab(label, labs)}${val(a, all)}</button>`;
  const info = (label, a, all) => `<div class="mc-tile info">${lab(label)}${val(a, all)}</div>`;
  const opt = (k, v, on, a, b) => `<button type="button" class="mc-opt${on ? " on" : ""}" data-act="mc-pick" data-id="${u}" data-k="${k}" data-v="${esc(String(v))}" aria-pressed="${on}"><span class="t-a">${a}</span>${b ? `<span class="t-b">${b}</span>` : ""}</button>`;
  const grp = t => `<div class="mc-grp">${esc(t)}</div>`;
  const px = x => x.m[1] ? `${x.m[1]}×${x.m[2]}` : "", notes = REC_NOTE[recKey(e.it.name)] || {}, note = x => notes[x.m[0]] || "";
  const parts = (c ? c.m : []).map(x => ({ m: x, ...modeParts(x[0]) })), now = parts.find(x => x.m === md) || parts[0];
  const kOf = sn => (sn.match(/\b\d+(?:\.\d+)?K\b/) || [""])[0];
  const outOnly = parts.length && parts.every(x => !x.out && OUT_ONLY.test(x.sensor));
  const cardOpt = x => { const [a, b] = splitTail(cardLabel(x.name, e.it.name)); return opt("card", x.id, card === x.id, esc(a), esc(b)); };
  // the choices of the open tile
  const panel = k => {
    if (open !== k) return "";
    let body = "";
    if (k === "codec") body = r.prof.map(x => {  // the codec's name, and under it its sampling, small and muted
      const m = x.n.match(/^(.*?)\s*\(([^()]*)\)$/);
      return m ? opt(k, x.n, x === c, esc(m[1]), esc(m[2])).replace('class="mc-opt', 'class="mc-opt samp') : opt(k, x.n, x === c, esc(x.n));
    }).join("");
    else if (k === "fps") body = `<div class="mc-chips">${REC_FPS.filter(f => !md || f <= md[3]).map(f => opt(k, f, l.rec.fps === f, fpsLabel(f))).join("")}</div>`;
    else if (k === "mode" && outOnly) body = parts.map(x => opt(k, x.m[0], x === now, esc(x.sensor), px(x))).join("");
    else if (k === "sensor") {  // only the sensor areas, one line each
      body = [...new Set(parts.map(x => x.sensor))].map(sn => opt(k, sn, sn === now.sensor, esc(sensorText(sn)))).join("");
    } else if (k === "mode") {  // the recording resolutions this sensor area makes
      body = parts.filter(x => x.sensor === now.sensor).map(x => opt(k, x.m[0], x === now, esc(x.out || kOf(x.sensor) || px(x)), px(x) + (note(x) ? ` · ${note(x)}` : ""))).join("");
    } else if (k === "cam") return mcCamList(p, F, id);
    else if (k === "card") {
      const types = [...new Set(choices.map(x => x.type))];
      body = types.length > 1 ? types.map(t => grp(t) + choices.filter(x => x.type === t).map(cardOpt).join("")).join("") : choices.map(cardOpt).join("");
    } else if (k === "gb") body = `<div class="mc-chips three">${(mediaSizesOf(l.rec.card) || []).map(g => opt(k, g, l.rec.gb === g, g >= 1000 ? g / 1000 + "TB" : g + "GB")).join("")}</div>`;
    return `<div class="mc-panel">${body}</div>`;
  };
  const pair = (a, b, ...ks) => `<div class="mc-pair${b ? "" : " one"}">${a}${b || ""}</div>${ks.map(panel).join("")}`;
  // the settings
  const mbps = r.rate ? r.rate * 8 / 1e6 : 0;
  let set = "";
  if (r.prof && c) {
    // Format with what it records; the sensor area with the file it makes; the frame rate with the bit rate it comes to
    const cname = n => n.replace(/\s*\([^()]*\)$/, ""), csAll = r.prof.map(x => esc(csOf(x.n, recKey(e.it.name)) || "–"));  // the sampling has its own tile
    set += pair(tap("codec", "Codec", esc(cname(c.n)), r.prof.map(x => esc(cname(x.n)))), info("Color sampling", r.cs ? esc(r.cs) : "–", csAll), "codec");
    // the recording resolution: its size, and after it the file's name (UHD, 2K…) or a note on a size the maker doesn't give
    const rr = x => { const t = x.out ? esc(x.out) : note(x); return px(x) + (t ? ` <span class="t-b">${t}</span>` : ""); };
    // every codec's areas and files, so the row keeps its height when the codec changes too; File resolution as wide as a menu tile either way
    const every = r.prof.flatMap(x => x.m.map(m => ({ m, ...modeParts(m[0]) }))), rrAll = every.map(rr);
    const labs = r.prof.some(x => x.m.every(m => { const q = modeParts(m[0]); return !q.out && OUT_ONLY.test(q.sensor); }) !== outOnly) ? [outOnly ? "Sensor coverage" : "Resolution"] : null;  // codecs of both kinds: the tile keeps the taller label's height
    if (now) set += outOnly ? pair(tap("mode", "Resolution", esc(now.sensor), every.map(x => esc(x.sensor)), labs), info("File resolution", px(now), every.map(px)), "mode")
      : pair(tap("sensor", "Sensor coverage", esc(sensorText(now.sensor)), every.map(x => esc(sensorText(x.sensor))), labs), parts.filter(x => x.sensor === now.sensor).length > 1 ? tap("mode", "File resolution", rr(now), rrAll) : info("File resolution", rr(now), rrAll).replace('class="mc-tile info"', 'class="mc-tile info as-tap"'), "sensor", "mode");
    set += pair(tap("fps", "Frame rate", `${fpsLabel(l.rec.fps)} fps`, REC_FPS.map(f => `${fpsLabel(f)} fps`)), info("Bit rate", mbps ? `${Math.round(mbps).toLocaleString("en-US")} Mbps` : "–"), "fps");
  } else set += `<div class="mc-pair one"><label class="mc-tile tap mc-inp"><span class="t-l">Bit rate</span><span class="t-v"><input type="number" inputmode="decimal" min="1" max="20000" placeholder="0" data-rec="mbps" data-id="${u}" value="${l.rec.mbps || ""}"><i>Mbps</i></span></label></div>`;
  // the card, how many of it, and what they come to
  let media = "";
  if (!choices.length) media = pair(info("Media", `Not in ${esc(houseById(mcHouseOf(p, e))?.name || "the")} catalog`));
  else {
    const [ca, cb] = card ? splitTail(cardLabel(cardName, e.it.name)) : ["Choose", ""];
    media = `<div class="mc-card${open === "card" ? " on" : ""}"><button type="button" class="mc-tile" data-act="mc-open" data-id="${u}" data-k="card" aria-expanded="${open === "card"}">${lab("Media")}${val(esc(ca) + (cb ? ` <span class="t-b">${esc(cb)}</span>` : ""), choices.map(x => { const [a, b] = splitTail(cardLabel(x.name, e.it.name)); return esc(a) + (b ? ` <span class="t-b">${esc(b)}</span>` : ""); }))}</button>${card ? `<span class="mc-step"><button type="button" data-act="mq" data-id="${u}" data-d="-1" aria-label="One card less"${onList ? "" : " disabled"}>−</button><b>${onList}</b><button type="button" data-act="mq" data-id="${u}" data-d="1" aria-label="One card more">+</button></span>` : `<span class="mc-step" aria-hidden="true" style="visibility:hidden"><button type="button" tabindex="-1">−</button><b>0</b><button type="button" tabindex="-1">+</button></span>`}</div>${panel("card")}`;
    if (sizeUnknown) media += pair(tap("gb", "Media size", l.rec.gb ? (l.rec.gb >= 1000 ? l.rec.gb / 1000 + "TB" : l.rec.gb + "GB") : "Choose"), "", "gb");
  }
  const total = onList && r.per ? fmtDur(r.per * onList) : "–";
  return `<div class="media-cam" id="mc-${u}">
    ${free ? mcFreeHead(list, id) : `<h3 class="mc-name">${tile("cam", "mc-t")}<span class="mc-nm">${esc(l.name)}</span>${lineQty(l) > 1 ? ` <small>× ${lineQty(l)}</small>` : ""}${unitTag ? `<span class="mc-unit">${unitTag}</span>` : ""}</h3>`}
    <div class="mc-set">${free ? pair(tap("cam", "Camera", esc(e.it.name)), "", "cam") : ""}${set}</div>
    <div class="mc-media">${media}<div class="mc-res" aria-live="polite"><div><span class="t-l">Per card</span><b>${r.per ? fmtDur(r.per) : "–"}</b></div><div><span class="t-l">Total</span><b>${total}</b></div></div></div>
  </div>`;
}
/* a tile's choices: open and close them; a tap elsewhere, or Escape, closes them */
function mcToggle(p, id, k) {
  mcOpen = mcOpen && mcOpen.id === id && mcOpen.k === k ? null : { id, k };
  mediaRedraw(p);
  if (mcOpen && k === "cam") { requestAnimationFrame(() => document.getElementById("mc-" + id)?.querySelector("[data-mcs]")?.focus({ preventScroll: true })); return; }
  if (mcOpen) requestAnimationFrame(() => { const pn = document.getElementById("mc-" + id)?.querySelector(".mc-panel"); (pn?.querySelector(".mc-opt.on") || pn)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
}
document.addEventListener("input", e => {
  const t = e.target;
  if (t && t.dataset && t.dataset.pktxt !== undefined && dd[t.dataset.pktxt]) { dd[t.dataset.pktxt].text = t.value; return; } if (!t || !t.matches || !t.matches("[data-mcs]")) return;
  const words = t.value.toLowerCase().split(/\s+/).filter(Boolean), list = t.closest(".mc-cams"); let shown = 0;
  list.querySelectorAll(".mc-opt").forEach(o => { const hit = words.every(w => o.textContent.toLowerCase().includes(w)); o.hidden = !hit; shown += hit; });
  list.querySelector(".mc-none").hidden = shown > 0;
});
/* a sideways swipe moves between the production's pages, in the bottom bar's order, with the Media Calculator's
   two views as two stops: Add Gear · Favorites · Camera List · My list · Any camera. Not on things that scroll sideways
   or are being dragged, not while typing, in a dialog, the preview or the edit mode */
/* each page keeps where you were on it: its scroll, per production */
const tabKey = (tab, mode) => (app.pid || "") + ":" + tab + (tab === "media" ? ":" + (mode || "list") : "");
function tabSave() { if (app.view === "production") (app.scrolls || (app.scrolls = {}))[tabKey(app.tab, app.mcMode)] = window.scrollY; }
const tabSaved = (tab, mode) => (app.scrolls || {})[tabKey(tab, mode)] || 0;
const SWIPE_TABS = [["add"], ["list"], ["fav"]]   /* the order of the bottom bar, left to right: Favorites at the right end */, SWIPE_MEDIA = [["media", "list"], ["media", "free"]];
const swStops = () => app.tab === "media" ? SWIPE_MEDIA : SWIPE_TABS;
const sw = { x: 0, y: 0, t: 0, ok: false, dir: 0, ghost: null, side: 0, gTop: 0 };
const swHere = () => swStops().findIndex(([tab, mode]) => tab === app.tab && (!mode || mode === (app.mcMode || "list")));
const swCalm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const swPane = () => document.getElementById("tabpane");
let swExtra = "";  // what sits under the production's name (dates, unit, info), drawn into the page beside
const swSeg = () => document.getElementById("mcseg");
/* what moves with the finger: the page, and the My list | Any camera bar only when leaving the Media tab */
const swSig = el => el.textContent.replace(/\s+/g, " ").trim() + "|" + [...el.querySelectorAll("input")].map(i => i.placeholder + "=" + i.value).join(",");
function swMove(x, how, side) {
  const fade = how === "none" ? "none" : `${how}, ${how.replace("transform", "opacity")}`, gx = x + (sw.side || side) * innerWidth, k = Math.min(1, Math.abs(x) / innerWidth);
  const pane = swPane(); if (pane) { pane.style.transition = how; pane.style.transform = x ? `translateX(${x}px)` : ""; }
  // what both pages have, at the same place (the name, the dates, the search row): stays where it is; if its words differ they cross-fade
  for (const { live, twin, same, inPane, kept } of sw.keeps || []) {
    if (!kept) { if (!inPane) { live.style.transition = how; live.style.transform = x ? `translateX(${x}px)` : ""; } continue; }  // not at the same place: it goes with its page
    if (inPane) { live.style.transition = fade; live.style.transform = x ? `translateX(${-x}px)` : ""; } else live.style.transition = fade;
    live.style.opacity = x && !same ? Math.max(0, 1 - 2 * k) : "";
    twin.style.transition = fade; twin.style.transform = `translateX(${-gx}px)`; twin.style.opacity = same ? 0 : Math.max(0, 2 * k - 1);  // one out, then the other in
  }
  // with no picture beside it (at the first or last page) the bar under the name goes along with its page
  if (!sw.ghost) { const seg = swSeg(); if (seg) { seg.style.transition = how; seg.style.transform = x ? `translateX(${x}px)` : ""; } }
  const seg = swSeg(), to = swStops()[swHere() + side], segKept = (sw.keeps || []).some(q => q.kept && q.live === seg);
  if (seg) { const m = seg.querySelector(".mc-mode"), base = (app.mcMode || "list") === "free" ? 1 : 0;
    if (m) { m.style.setProperty("--mcd", how === "none" ? "0s" : ".2s"); m.style.setProperty("--mcp", segKept && to && to[0] === "media" ? Math.min(1, Math.max(0, base - x / innerWidth)) : base); } }
}
/* the next page, drawn beside the one under the finger, so it shows while the finger moves */
function swPageHtml(stop) {
  const p = cur(), h = houseById(p.houseId), was = { tab: app.tab, mode: app.mcMode, open: mcOpen };
  app.tab = stop[0]; if (stop[1]) app.mcMode = stop[1]; mcOpen = null;
  let html = ["", ""];
  try { html = [stop[0] === "media" ? mcSegHtml(false) : "", (stop[0] === "media" || stop[0] === "fav" ? "" : swExtra) + (stop[0] === "add" ? viewCatalog(p, h) : stop[0] === "fav" ? viewFavorites(p, h) : stop[0] === "media" ? viewMedia(p, h) : viewList(p, h))]; }
  finally { app.tab = was.tab; app.mcMode = was.mode; mcOpen = was.open; }
  return html;  // a picture of it, drawn after the live page, so the live page's ids stay the ones found first
}
function swGhost(side, toStop) {
  swDropGhost();
  const to = toStop || swStops()[swHere() + side], pane = swPane(), head = document.querySelector('#view > [data-keep="head"]');
  if (!to || !pane || !head) return;
  const [segHtml, body] = swPageHtml(to);
  const g = document.createElement("div");
  g.className = "swghost"; g.setAttribute("aria-hidden", "true");
  g.innerHTML = `<div class="app">${head.outerHTML}${segHtml}<div class="tabpane">${body}</div></div>`;
  // the picture's column exactly where the live page's column is, so nothing changes width when it lands
  const col = pane.closest(".app"), cr = col && col.getBoundingClientRect(), ga = g.firstChild;
  if (cr) Object.assign(ga.style, { width: cr.width + "px", maxWidth: "none", marginLeft: cr.left + "px", marginRight: "0", paddingTop: "0" });
  g.style.transform = `translateX(${side * innerWidth}px)`;
  // the picture stops at the bottom bar: the bar stays on top, all the way (the app's column is a layer of its own, under the picture)
  const nb = document.querySelector(".navbar:not([hidden])"); g.style.bottom = nb ? nb.getBoundingClientRect().height + "px" : "0px";
  g.style.top = "0px"; document.body.appendChild(g);
  // the next page drawn where you left it: its own scroll, as far as it can go
  const headDoc = head.getBoundingClientRect().top + window.scrollY, appPad = parseFloat(getComputedStyle(col).paddingBottom) || 0;
  const most = Math.max(0, headDoc + ga.offsetHeight + appPad + (document.documentElement.scrollHeight - (col.getBoundingClientRect().bottom + window.scrollY)) - innerHeight);
  const S = Math.min(tabSaved(to[0], to[1]), most), top = headDoc - S;
  g.style.top = top + "px";
  sw.keeps = [...document.querySelectorAll('#view [data-keep]')].map(el => { const t = g.querySelector(`[data-keep="${el.dataset.keep}"]`);
    return t && { live: el, twin: t, same: swSig(el) === swSig(t), inPane: pane.contains(el), kept: Math.abs(t.getBoundingClientRect().top - el.getBoundingClientRect().top) < 1 }; }).filter(Boolean);
  // what this page has and the next one doesn't (the bar under the name, the dates) goes with its page
  sw.keeps.push(...[...document.querySelectorAll('#view > [data-keep]')].filter(el => !g.querySelector(`[data-keep="${el.dataset.keep}"]`)).map(el => ({ live: el, twin: null, inPane: false, kept: false })));
  Object.assign(sw, { ghost: g, side, gS: S });
}
function swDropGhost() {
  (sw.keeps || []).forEach(({ live }) => { live.style.transition = live.style.transform = live.style.opacity = ""; });
  const seg = swSeg(); if (seg) seg.style.transition = seg.style.transform = "";
  sw.keeps = [];
  if (sw.ghost) { sw.ghost.remove(); sw.ghost = null; sw.side = 0; }
}
const swEase = "cubic-bezier(.2,.8,.2,1)";
document.addEventListener("touchstart", e => {
  sw.ok = false; sw.dir = 0; swDropGhost();
  if (e.touches.length !== 1 || app.view !== "production" || app.sel || app.editing) return;
  if (document.getElementById("modal") || document.getElementById("preview") || document.body.classList.contains("kb-up")) return;
  const t = e.target;
  if (t.closest && t.closest("input, textarea, select, [data-drag], .chips, .f-ruler, .nsel-list, .navbar, [data-noswipe]")) return;
  for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return;
  Object.assign(sw, { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), ok: true });
}, { passive: true });
document.addEventListener("touchmove", e => {
  if (!sw.ok || e.touches.length !== 1 || (typeof drag !== "undefined" && drag.on)) return;
  const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
  if (!sw.dir) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw.ok = false; return; } if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.8) sw.dir = 1; else return; }
  const pane = swPane(); if (!pane || swCalm()) return;
  const side = dx < 0 ? 1 : -1, edge = !swStops()[swHere() + side];
  if (!edge && sw.side !== side) swGhost(side);
  if (edge) swDropGhost();
  const x = edge ? dx * 0.25 : dx;  // at the first or last page it gives a little, then springs back
  swMove(x, "none", side);
  if (sw.ghost) { sw.ghost.style.transition = "none"; sw.ghost.style.transform = `translateX(${x + side * innerWidth}px)`; }
}, { passive: true });
function swBack() {
  const pane = swPane(), g = sw.ghost, side = sw.side;
  if (pane) { swMove(0, `transform .24s ${swEase}`, side || 1); setTimeout(() => { pane.style.transition = ""; const s2 = swSeg(); if (s2) s2.style.transition = ""; (sw.keeps || []).forEach(({ live }) => { live.style.transition = ""; }); }, 260); }
  if (g) { g.style.transition = `transform .24s ${swEase}`; g.style.transform = `translateX(${side * innerWidth}px)`; setTimeout(() => { if (sw.ghost === g) swDropGhost(); else g.remove(); }, 260); }
}
function swGo(to, side) {
  const pane = swPane(), g = sw.ghost, gS = sw.gS, calm = swCalm() || !g;
  const show = () => {
    tabSave();
    if (to[1]) app.mcMode = to[1];
    mcOpen = null;
    const sameTab = to[0] === app.tab;
    if (!sameTab) { app.tab = to[0]; app.editing = null; }
    render();
    // the new page where its picture was: where you left it
    window.scrollTo(0, g ? gS : tabSaved(app.tab, app.mcMode));
    requestAnimationFrame(() => { if (sw.ghost === g) swDropGhost(); else if (g) g.remove(); });
  };
  // the bottom bar stays where it is; only its pill moves on to the page that's coming
  document.querySelectorAll(".navbar .nav-tab").forEach(t => t.setAttribute("aria-selected", String(t.dataset.tab === to[0])));
  if (calm) { swDropGhost(); show(); return; }
  const d = ".2s";
  swMove(-side * innerWidth, `transform ${d} ${swEase}`, side);
  g.style.transition = `transform ${d} ${swEase}`; g.style.transform = "translateX(0)";
  setTimeout(show, 200);
}
document.addEventListener("touchend", e => {
  if (!sw.ok) return; sw.ok = false;
  if (typeof drag !== "undefined" && drag.on) { swBack(); return; }
  const c = e.changedTouches[0], dx = c.clientX - sw.x, dy = c.clientY - sw.y, dt = Date.now() - sw.t;
  const side = dx < 0 ? 1 : -1, here = swHere(), to = swStops()[here + side];
  // far enough, or a quick flick
  const go = here >= 0 && to && Math.abs(dx) >= Math.abs(dy) * 1.8 && (Math.abs(dx) > innerWidth * 0.3 || (Math.abs(dx) > 50 && dt < 300));
  if (!go) { swBack(); return; }
  buzz("tap");
  if (!sw.ghost && !swCalm()) swGhost(side);  // a quick flick that never drew it
  swGo(to, side);
}, { passive: true });
document.addEventListener("touchcancel", () => { if (sw.ok) { sw.ok = false; swBack(); } }, { passive: true });
function mcClose() { if (!mcOpen) return; mcOpen = null; const p = cur(); if (p) mediaRedraw(p); }
document.addEventListener("keydown", e => { if (e.key === "Escape" && mcOpen) { e.stopPropagation(); mcClose(); } }, true);
/* the bottom bar's icons, in one line style */
const NAV_SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NAV_ICON = {
  add: NAV_SVG(`<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/>`),
  fav: NAV_SVG(`<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>`),
  list: NAV_SVG(`<rect x="4.5" y="4.5" width="15" height="16" rx="3"/><path d="M9 3.5h6v2.5H9zM8.5 11h7M8.5 15h4.5"/>`),
  tools: NAV_SVG(`<path d="M14.500 5.500a4 4 0 0 0-5 5L4 16l4 4 5.500-5.500a4 4 0 0 0 5-5l-2.500 2.500-2.500-.5-.5-2.500z"/>`),
  grid: NAV_SVG(`<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>`),
  media: NAV_SVG(`<path d="M8.5 3.5h7l3.5 3.5v12a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 7 19V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M10.5 7v2.5M13 7v2.5M15.5 7.5v2"/>`)
};
