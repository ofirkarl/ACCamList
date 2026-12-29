/* ---------- the catalog for everyone: load the published layers; the maker publishes his and can take the last one back ---------- */
function sharedSave() { try { localStorage.setItem(LS_SHARED, JSON.stringify(SHARED)); } catch (e) {} }
/* read on every start of the app; on coming back to it at most once an hour (ACC Boss 29.12: each read is one per house), except
   on the maker's own devices, where a publish or undo made on another of them shows at once */
const SHARED_EVERY = 36e5;
let sharedAt = 0;
const sharedDue = now => !sharedAt || !!app.isAdmin || now - sharedAt >= SHARED_EVERY;
async function loadShared(force) {
  const A = typeof window !== "undefined" && window.AC_SHARED; if (!A) return;
  const now = Date.now(); if (!force && !sharedDue(now)) return;
  sharedAt = now;
  let all; try { all = await A.all(); } catch (e) { sharedAt = 0; return; }   // not read: tried again on the next return
  if (!all || typeof all !== "object" || sameV(all, SHARED)) return;
  SHARED = all; sharedSave(); applyCatalog();
  if (!typing() && !document.getElementById("modal")) rerenderKeepScroll();
}
if (typeof window !== "undefined" && window.AC_SHARED) {
  setTimeout(() => loadShared(true), 0);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") loadShared(); });
}
/* what the maker changed since his last publish of a house: his own edits against the published layer. Each change also
   keeps its item's name (and where it is now), so the Publish dialog can show what will reach everyone, not only how many */
function sharedDiff(hid) {
  const a = fullEdits((SHARED[hid] && SHARED[hid].data) || {}), b = peekEdits(hid), n = { renamed: 0, moved: 0, added: 0, removed: 0, order: 0, other: 0 }, L = {};
  const put = (k, t) => { n[k]++; if (t) (L[k] = L[k] || []).push(t); };
  const nm = (id, ...ds) => { for (const d of ds) if (d && d.name) return d.name; const x = ITEM.get(id) || {}; return (x.it && x.it.name) || (BITEM.get(id) || {}).name || id; };
  const where = id => { const x = ITEM.get(id); return x ? [x.c && x.c.name, x.s && x.s.name].filter(Boolean).join(" › ") : ""; };
  // what changed in one item, in words (Ofir 18.12: "Other changes" alone didn't say what): the fields that differ
  const FL = { name: "name", brand: "maker", sku: "SKU", url: "link", section: "Camera List section", lens: "lens details", g: "folder", c: "place", s: "place" };
  const what = (x, y) => [...new Set([...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => k !== "id" && !sameV(x[k], y[k])).map(k => FL[k] || k))].join(", ");
  const one = (id, x, y) => { if (sameV(x, y)) return;
    if ((x.name || "") !== (y.name || "")) put("renamed", `${x.name || (BITEM.get(id) || {}).name || id} → ${nm(id, y)}`);
    else if (x.c !== y.c || x.s !== y.s || x.g !== y.g) put("moved", `${nm(id, y)}${where(id) ? ` → ${where(id)}` : ""}`);
    else put("other", `${nm(id, y)}: ${what(x, y)}`); };
  const ai = a.items || {}, bi = b.items || {};
  for (const id of new Set([...Object.keys(ai), ...Object.keys(bi)])) one(id, ai[id] || {}, bi[id] || {});
  const an = new Map((a.newItems || []).map(d => [d.id, d])), bn = new Map((b.newItems || []).map(d => [d.id, d]));
  for (const [id, d] of bn) if (!an.has(id)) put("added", nm(id, d)); else one(id, an.get(id), d);   // an item of his own: renamed, moved or changed, like any other
  for (const [id, d] of an) if (!bn.has(id)) put("removed", nm(id, d));
  for (const id of Object.keys(b.hidden || {})) if (!(a.hidden || {})[id]) put("removed", nm(id));
  for (const id of Object.keys(a.hidden || {})) if (!(b.hidden || {})[id]) put("added", nm(id));
  const h = houseById(hid), place = x => { const [c, s, g] = String(x).split("|")[0].split("/"), C = h && (h.categories || []).find(q => q.id === c), S = C && s && C.subcategories.find(q => q.key === c + "/" + s);
    return [C && C.name, S && S.name, g].filter(Boolean).join(" › "); };
  for (const k of ["subOrder", "groupOrder", "itemOrder", "brandOrder"]) for (const x of new Set([...Object.keys(a[k] || {}), ...Object.keys(b[k] || {})])) if (!sameV((a[k] || {})[x], (b[k] || {})[x])) put("order", place(x));
  if (!sameV(a.catOrder || [], b.catOrder || [])) put("order", "Categories");
  const KL = { heads: "heading renamed", subMoves: "subcategory moved", groups: "folders made or removed", brandSplit: "split by maker turned on or off", flat: "folders shown or hidden", looseAt: "where loose items sit" };
  for (const k of Object.keys(KL)) for (const x of new Set([...Object.keys(a[k] || {}), ...Object.keys(b[k] || {})])) if (!sameV((a[k] || {})[x], (b[k] || {})[x])) put("other", `${place(x) || x}: ${KL[k]}`);
  for (const k of ["cats", "subs"]) if (!sameV(a[k] || [], b[k] || [])) put("other", k === "cats" ? "Categories added or removed" : "Subcategories added or removed");
  n.total = n.renamed + n.moved + n.added + n.removed + n.order + n.other;
  n.list = L;
  return n;
}
const sharedWhen = at => { const d = new Date(at); return isNaN(d) ? "" : `${d.getDate()}.${d.getMonth() + 1} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
function sharedHtml() {
  if (!(typeof window !== "undefined" && window.AC_SHARED && app.isAdmin)) return "";
  const rows = HOUSES.map(h => { const sh = SHARED[h.id], n = sharedDiff(h.id).total;
    const st = !sh ? (n ? `${n} change${n === 1 ? "" : "s"}, never published` : "Nothing to publish") : n ? `${n} change${n === 1 ? "" : "s"} since ${sharedWhen(sh.at)}` : `Up to date · published ${sharedWhen(sh.at)}`;
    return `<div class="sh-row"><div><b>${esc(h.name)}</b><div class="hint">${esc(st)}</div></div><button class="btn sm${n ? " primary" : ""}" type="button" data-act="sh-pub" data-house="${h.id}"${n ? "" : " disabled"}>Publish</button></div>`; }).join("");
  const last = HOUSES.map(h => [h, SHARED[h.id]]).filter(([, x]) => x && x.at).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)))[0];
  const undo = last ? `<div class="sh-row sh-undo"><div><b>Last publish</b><div class="hint">${esc(last[0].name)} · ${esc(sharedWhen(last[1].at))}</div></div><button class="btn sm" type="button" data-act="sh-undo" data-house="${last[0].id}" aria-label="Undo last publish (${esc(last[0].name)}, ${esc(sharedWhen(last[1].at))})">Undo</button></div>` : "";
  return `<div class="set-group"><h3>Catalog for everyone</h3><p class="hint">Your catalog changes (order, names, moves, added and removed items) reach every user only when you publish them. Each user's own changes stay on top.</p>${rows}${undo}</div>`;
}
function sharedConfirm(hid) {
  const h = houseById(hid), n = sharedDiff(hid);
  const li = [["renamed", "Renamed"], ["moved", "Moved"], ["added", "Added"], ["removed", "Removed"], ["order", "New order"], ["other", "Other changes"]].filter(x => n[x[0]]).map(([k, t]) => {
    const names = [...new Set(n.list[k] || [])];
    return `<li><b>${t} (${n[k]})</b>${names.length ? `<ul>${names.map(x => `<li dir="auto">${esc(x)}</li>`).join("")}</ul>` : ""}</li>`; }).join("");
  showModal(`<div class="sheet"><h3 class="plain">Publish ${esc(h.name)} to everyone?</h3><p class="hint">Every user gets these on their next open:</p><ul class="hint sh-list">${li}</ul>
    <p class="hint">A user's own changes stay as they are. You can undo this publish.</p>
    <div class="modal-actions"><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Cancel</button><button class="btn primary" type="button" data-act="sh-pub-go" data-house="${hid}">Publish</button></div></div>`);
}
const SH_FAIL = "Couldn't publish. If it says it isn't allowed, the Firebase rules need the shared part (tools/firestore.rules).";
async function sharedPublish(hid) {
  const A = window.AC_SHARED; if (!A) return;
  const data = clone(peekEdits(hid)); delete data.gone;
  let r; try { r = await A.publish(hid, data); } catch (e) { toast(SH_FAIL + (e && e.code ? ` (${e.code})` : "")); return; }
  SHARED[hid] = { data, at: r.at, prevAt: r.prevAt || "" }; sharedSave();
  const all = app.settings.catalog || (app.settings.catalog = {}); all[hid] = {};   // the maker's edits are the published layer now
  applyCatalog(); touchSettings(); rerenderKeepScroll(); toast(`${houseById(hid).name} published to everyone`);
}
async function sharedUndo(hid) {
  const A = window.AC_SHARED; if (!A) return;
  const was = SHARED[hid]; let r;
  try { r = await A.undo(hid); } catch (e) { toast("Couldn't undo the publish" + (e && e.code ? ` (${e.code})` : "")); return; }
  if (r) SHARED[hid] = r; else delete SHARED[hid];
  sharedSave();
  if (was && was.data) { const all = app.settings.catalog || (app.settings.catalog = {}); all[hid] = clone(was.data); }   // what was taken back stays as the maker's own edits
  applyCatalog(); touchSettings(); rerenderKeepScroll(); toast(`Last publish of ${houseById(hid).name} taken back`);
}
