/* ---------- drag to move: catalog items onto headings, gear list lines within and between sections ---------- */
function moveLine(p, id, sec, ref, after) {
  const l = p.items[id];
  if (!l || !allSections(p).some(s => s.id === sec)) return false;
  const from = lineSec(p, id, l);
  const rows = (linesBySection(p)[sec] || []).map(([i]) => i).filter(i => i !== id);
  let at = ref ? rows.indexOf(ref) : -1;
  at = at < 0 ? rows.length : at + (after ? 1 : 0);
  rows.splice(at, 0, id);
  l.section = sec; if (byCat(p) && from !== sec) l.secSet = true;   // a list by categories: a line dragged to another category stays there
  rows.forEach((i, n) => { p.items[i].pos = n; });
  touch(p);
  return from !== sec;
}
const drag = { pending: false, on: false };
function dragTarget(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  if (drag.kind === "cat") {
    const t = el.closest("#tree [data-drop]"); if (!t) return null;
    if (t.matches("li[data-row]")) {  // over another item: land before or after it
      if (t.dataset.row === drag.id) return { el: t, self: true };
      const r = t.getBoundingClientRect();
      return { el: t, key: t.dataset.drop, ref: t.dataset.row, after: y > r.top + r.height / 2, brand: t.dataset.brand };
    }
    return looseZone(t, y) || { el: t, key: t.dataset.drop, brand: t.dataset.brand };
  }
  if (drag.kind === "cmfr") {
    const mh = el.closest("#tree .mfr-head[data-list]");
    if (mh) {
      if (mh.dataset.list === drag.id && mh.dataset.brand === drag.brand) return { el: mh, self: true };
      const r = mh.getBoundingClientRect();
      return { el: mh, list: mh.dataset.list, ref: mh.dataset.brand, after: y > r.top + r.height / 2 };
    }
    const gd = el.closest("#tree details.brand");
    if (gd) return gd.dataset.k === drag.id ? null : { el: gd.querySelector(":scope > summary"), list: gd.dataset.k, ref: null };
    const sd = el.closest("#tree details.sub");
    if (sd) return sd.dataset.k === drag.id ? null : { el: sd.querySelector(":scope > summary"), list: sd.dataset.k, ref: null };
    return null;
  }
  if (drag.kind === "cgrp") {
    const d = el.closest("#tree details.brand");
    if (d) {   // a folder: by its heading's top or bottom third, beside it; its middle, or anywhere in it open, inside it
      if (d.dataset.k === drag.id || d.dataset.k.startsWith(drag.id + GSEP)) return { el: d, self: true };
      const sm = d.querySelector(":scope > summary"), r = sm.getBoundingClientRect(), e = Math.max(12, r.height * .3), g = splitKey(d.dataset.k)[2], sub = d.closest("details.sub").dataset.k;
      if (y >= r.top && y < r.top + e) return { el: d, sub, ref: g, after: false };
      if (y <= r.bottom && y > r.bottom - e && !d.open) return { el: d, sub, ref: g, after: true };
      return { el: sm, sub, into: g };
    }
    const sd = el.closest("#tree details.sub");
    if (sd) {
      const r = sd.querySelector(":scope > summary").getBoundingClientRect(), e = Math.max(14, r.height * .3), cat = sd.closest("details.cat").dataset.k;
      if (y < r.top + e) return { el: sd, promote: true, cat, refSub: sd.dataset.k, after: false, side: "before" };
      if (y > r.bottom - e && y <= r.bottom) return { el: sd, promote: true, cat, refSub: sd.dataset.k, after: true, side: "after" };
      return { el: sd.querySelector(":scope > summary"), sub: sd.dataset.k, ref: null };
    }
    const cd = el.closest("#tree details.cat");   // on a category: a subcategory of it, at its end
    return cd ? { el: cd.querySelector(":scope > summary"), promote: true, cat: cd.dataset.k, refSub: null, after: true } : null;
  }
  if (drag.kind === "ccat") {
    const d = el.closest("#tree details.cat"); if (!d) return null;
    if (d.dataset.k === drag.id) return { el: d, self: true };
    const r = d.querySelector(":scope > summary").getBoundingClientRect();
    return { el: d, ref: d.dataset.k, after: y > r.top + r.height / 2 };
  }
  if (drag.kind === "csub") {
    const ul = el.closest("#tree .cat-body > ul.items.direct");   // a block of the category's own items: above it or below it
    if (ul) {
      const r = ul.getBoundingClientRect(), prev = ul.previousElementSibling, ids = [...ul.querySelectorAll("li[data-row]")].map(li => li.dataset.row);
      return { el: ul, cat: ul.closest("details.cat").dataset.k, block: true, ref: "_", anchor: prev && prev.matches("details.sub") ? prev.dataset.k : "", ids, after: y > r.top + r.height / 2 };
    }
    const d = el.closest("#tree details.sub");
    if (d) {
      if (d.dataset.k === drag.id) return { el: d, self: true };
      const r = d.querySelector(":scope > summary").getBoundingClientRect();
      return { el: d, cat: d.closest("details.cat").dataset.k, ref: d.dataset.k, after: y > r.top + r.height / 2 };
    }
    const c = el.closest("#tree details.cat");
    if (!c) return null;
    const cs = c.querySelector(":scope > summary"), r = cs.getBoundingClientRect(), e = Math.max(14, r.height * .3);
    if (y >= r.top && y < r.top + e) return { el: c, toCat: true, refCat: c.dataset.k, after: false, side: "before" };   // a category's heading, top or bottom third: a category of its own there
    if (y <= r.bottom && y > r.bottom - e) return { el: c, toCat: true, refCat: c.dataset.k, after: true, side: "after" };
    return { el: cs, cat: c.dataset.k, ref: null };
  }
  if (drag.kind === "mcc") {   // Compare's rows: before or after the row under the finger
    const g = el.closest(".mcx tbody.rg"); if (!g) return null;
    if (g.dataset.k === drag.id) return { el: g, self: true };
    const r = g.getBoundingClientRect(); return { el: g, ref: g.dataset.k, after: y > r.top + r.height / 2 };
  }
  if (drag.kind === "sec") {
    const sc = el.closest("#listSecs .section[data-sec]"); if (!sc) return null;
    if (sc.dataset.sec === drag.id) return { el: sc, self: true };
    const r = sc.getBoundingClientRect(), col = (allSections(cur()).find(x => x.id === sc.dataset.sec) || {}).column || "L";
    return { el: sc, ref: sc.dataset.sec, after: y > r.top + r.height / 2, col };
  }
  const line = el.closest("[data-line]");
  if (line) {
    if (line.dataset.line === drag.id) return { el: line, self: true };
    const r = line.getBoundingClientRect();
    return { el: line, sec: line.closest("[data-sec]").dataset.sec, ref: line.dataset.line, after: y > r.top + r.height / 2 };
  }
  const sec = el.closest("[data-sec]");
  return sec ? { el: sec, sec: sec.dataset.sec, ref: null } : null;
}
/* where a drop would land, in words, for the label that follows the finger */
function dropLabel(t) {
  if (drag.kind === "mcc") return t.ref ? (t.after ? "after " : "before ") + (MCC_LABEL[t.ref] || "") : "";
  const p = cur(), h = p && houseById(p.houseId);
  if (!h) return "";
  const at = name => (t.after ? "after " : "before ") + name;   // a move within its own list says where in it
  if (drag.kind === "cat" && t.side) return t.side + " " + t.label;
  if (drag.kind === "cat" && t.ref) {
    const e = ITEM.get(drag.id), r = ITEM.get(t.ref);
    if (e && r && e.s === r.s && grpOf(e.it, e.s) === grpOf(r.it, r.s) && (!t.brand || t.brand === e.it.brand)) return at(r.it.name);
  }
  if (drag.kind === "cat" && t.key) {
    const [c, s, g] = splitKey(t.key), sub = subOf(h, c, s);
    if (!sub) return "";
    const into = t.ref ? "" : "into ";
    if (sub.direct) return into + (catOfSub(h, sub)?.name || "");
    return into + sub.name + (g && g !== NOFOLDER ? " › " + headLabel(h, sub.key + "/" + g, g) : "") + (t.brand ? " › " + t.brand : "");
  }
  if (drag.kind === "csub" && t.toCat) return `category ${t.after ? "after" : "before"} ${h.categories.find(c => c.id === t.refCat)?.name || ""}`;
  if (drag.kind === "csub" && t.block) { const n = t.ids[t.after ? t.ids.length - 1 : 0]; return at(ITEM.get(n)?.it.name || ""); }
  if (drag.kind === "csub" && t.ref && catOfSub(h, subByKey(h, drag.id))?.id === t.cat) return at(subByKey(h, t.ref)?.name || "");
  if (drag.kind === "csub" && t.cat) return h.categories.find(c => c.id === t.cat)?.name || "";
  if (drag.kind === "cgrp" && t.promote) return t.refSub ? `subcategory ${t.after ? "after" : "before"} ${subByKey(h, t.refSub)?.name || ""}` : `subcategory of ${h.categories.find(c => c.id === t.cat)?.name || ""}`;
  if (drag.kind === "cgrp" && t.into) return "into " + headLabel(h, t.sub + "/" + t.into, t.into);
  if (drag.kind === "cgrp" && t.ref && splitKey(drag.id).slice(0, 2).join("/") === t.sub) return at(headLabel(h, t.sub + "/" + t.ref, t.ref));
  if (drag.kind === "cgrp" && t.sub) return subByKey(h, t.sub)?.name || "";
  if (drag.kind === "ccat" && t.ref) return at(h.categories.find(c => c.id === t.ref)?.name || "");
  if (drag.kind === "cmfr") {
    if (t.list === drag.id && t.ref) return (t.after ? "after " : "before ") + t.ref;
    const [c, sId, g] = splitKey(t.list || ""), sub = subOf(h, c, sId);
    return sub ? sub.name + (g ? " › " + headLabel(h, t.list, g) : "") : "";
  }
  if (drag.kind === "line" && t.ref && p.items[drag.id] && p.items[t.ref] && t.sec === p.items[drag.id].section) return at(p.items[t.ref].name || ITEM.get(t.ref)?.it.name || "");
  if (drag.kind === "line" && t.sec) return secName(t.sec);
  if (drag.kind === "sec" && t.ref) return `${t.col === "R" ? "right" : "left"} column, ${t.after ? "after" : "before"} ${secName(t.ref)}`;
  return "";
}
function paintTarget(t) {
  document.querySelectorAll(".drop-on, .drop-before, .drop-after").forEach(n => n.classList.remove("drop-on", "drop-before", "drop-after"));
  if (t && !t.self) t.el.classList.add(t.side ? "drop-" + t.side : t.ref ? (t.after ? "drop-after" : "drop-before") : "drop-on");
}
/* an item held by a folder's heading: its top edge puts the item just above that folder, its bottom edge (or the foot of the open
   folder) just below it, the middle in it. The same below the last folder, and between them. Where the folder sits among
   others: a subcategory among its category's, a folder among its type-grouped subcategory's. */
function looseZone(t, y) {
  const h = houseById(cur().houseId), at = (d, side) => {
    const sub = d.classList.contains("sub"), sd = !sub && d.closest("details.sub");
    if (!sub && !(d.classList.contains("brand") && !d.classList.contains("fmt") && sd && subByKey(h, sd.dataset.k)?.groupBy)) return null;
    const boxId = sub ? d.closest("details.cat").dataset.k : sd.dataset.k, folder = sub ? d.dataset.k : splitKey(d.dataset.k)[2];
    const label = sub ? subByKey(h, folder)?.name || "" : headLabel(h, d.dataset.k, folder);
    return { el: d, key: sub ? boxId + "/_" : boxId + "/" + NOFOLDER, side, boxId, folder, label };
  };
  const fd = t.closest("details.brand, details.sub, details.cat"); if (!fd) return null;
  const sm = fd.querySelector(":scope > summary");
  if (sm && (t === sm || sm.contains(t)) && !fd.classList.contains("cat")) {
    const r = sm.getBoundingClientRect(), e = Math.max(16, r.height * .3);   // the heading's top and bottom thirds: beside the folder; its middle: into it
    return y < r.top + e ? at(fd, "before") : !fd.open && y > r.bottom - e ? at(fd, "after") : null;
  }
  if (t !== fd) return null;   // an empty folder's "drag here", a manufacturer's heading: in it
  if (!fd.classList.contains("cat") && y > fd.getBoundingClientRect().bottom - 14) return at(fd, "after");
  // in an open category or type-grouped subcategory, below its folders (by "+ New item"): after the last one above
  const kids = [...fd.querySelectorAll(fd.classList.contains("cat") ? ":scope > .cat-body > details.sub" : ":scope > details.brand")].filter(d => d.getBoundingClientRect().bottom <= y + 1);
  return kids.length ? at(kids[kids.length - 1], "after") : null;
}
/* the part of the screen the list shows in: below the bar at the top, above the tab bar at the bottom */
function dragBounds() {
  const nav = document.querySelector(".navbar");
  const top = stickyBottom(), H = window.innerHeight;   // Add Gear's search row or the Camera List's tools, pinned at the top
  const bot = nav && !nav.hidden && nav.offsetHeight ? Math.min(H, nav.getBoundingClientRect().top) : H;
  return { top, bot: bot > top + 40 ? bot : H };
}
/* the label that follows the finger: what is moved, and where it would land. It rides above the finger, so the place it would
   land (under the finger) stays in sight */
function ghostSet(dest) {
  const g = drag.ghost; if (!g) return;
  g.innerHTML = `<b>${esc(drag.label0)}</b>${dest ? `<span>→ ${esc(dest)}</span>` : ""}`;
  const w = g.offsetWidth, hh = g.offsetHeight;
  g.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, drag.x - w / 2)))}px, ${Math.round(Math.max(4, drag.y - hh - 44))}px)`;
}
function moveDrag() {
  if (trashOver(drag.x, drag.y)) { paintTarget(null); drag.target = { trash: true }; clearTimeout(drag.ht); drag.hover = null; ghostSet(trashWhat()); return; }
  // a finger over the bar at the top or the tab bar at the bottom (where the page scrolls) drops at the list's edge
  const { top, bot } = dragBounds(), y = Math.min(Math.max(drag.y, top + 2), bot - 2);
  drag.target = dragTarget(drag.x, y);
  paintTarget(drag.target);
  ghostSet(drag.target && !drag.target.self ? dropLabel(drag.target) : "");
  // hovering a closed heading opens it, so an item can travel into a collapsed group
  const sum = drag.kind === "ccat" ? null : document.elementFromPoint(drag.x, y)?.closest(drag.kind === "csub" ? "#tree details.cat > summary" : drag.kind === "cgrp" || drag.kind === "cmfr" ? "#tree details.cat > summary, #tree details.sub > summary" : "#tree summary");
  const d = sum && !(drag.target && drag.target.side) && sum.parentElement;   // not by a heading's edge: that's above or below it
  if (d && !d.open) {
    const moved = drag.hx === undefined || Math.hypot(drag.x - drag.hx, drag.y - drag.hy) > 24;
    if (drag.hover !== d || moved) {
      clearTimeout(drag.ht); drag.hover = d; drag.hx = drag.x; drag.hy = drag.y;
      drag.ht = setTimeout(() => { if (drag.on && drag.hover === d) { d.open = true; moveDrag(); } }, d.classList.contains("cat") ? 600 : 800);
    }
  } else { clearTimeout(drag.ht); drag.hover = null; drag.hx = undefined; }
}
function startDrag() {
  drag.on = true;
  const g = document.createElement("div");
  if (drag.kind === "cat" && catSel.has(drag.id) && catSel.size > 1) {   // several picked: they all go together, in the catalog's order
    drag.multi = [...catSel].filter(x => ITEM.get(x)).sort((a, b) => ITEM.get(a).ord - ITEM.get(b).ord);
    drag.label = drag.multi.length + " items";
    drag.multi.forEach(x => document.querySelector(`#tree li[data-row="${CSS.escape(x)}"]`)?.classList.add("dragging"));
  }
  drag.label0 = drag.label || drag.row?.querySelector(".nm")?.textContent.trim() || "";
  g.className = "drag-ghost"; g.textContent = drag.label0;
  document.body.appendChild(g); drag.ghost = g;
  drag.row?.classList.add("dragging"); document.body.classList.add("is-dragging");
  trashShow();
  if (drag.kind === "sec") {  // the sections fold to their headings while one is moved, with the page's two columns marked; the one held stays under the finger
    const wrap = document.getElementById("listSecs"), t0 = drag.row ? drag.row.getBoundingClientRect().top : 0;
    if (wrap) { wrap.classList.add("sec-drag"); if (drag.row) window.scrollBy(0, drag.row.getBoundingClientRect().top - t0); }
  }
  if (drag.kind === "mcc") {  // Compare: every row folds to its title bar while one is moved; the one held stays under the finger (room kept below if the page got shorter)
    const tb = drag.row && drag.row.closest("table"), t0 = drag.row ? drag.row.getBoundingClientRect().top : 0;
    if (tb) { tb.classList.add("mcc-drag"); mccPin(); const d = drag.row.getBoundingClientRect().top - t0; if (d > 0) holdHeight(d); window.scrollBy(0, d); }
  }
  if (["ccat", "csub", "cgrp", "cmfr"].includes(drag.kind)) {  // the same in the catalog: while a heading is moved, every list folds to its headings, the one held stays under the finger
    const tree = document.getElementById("tree"), t0 = drag.row ? drag.row.getBoundingClientRect().top : 0;
    if (tree) { tree.classList.add("fold-" + drag.kind); if (drag.row) window.scrollBy(0, drag.row.getBoundingClientRect().top - t0); }
  }
  const loop = () => {
    if (!drag.on) return;
    const { top, bot } = dragBounds();
    const m = 44, H = bot, y = drag.y;   // a narrow band at each edge, so the rows next to the tab bar can still be dropped by
    // nothing above the catalog takes a drop, so once its top is in view, stop scrolling up
    const tree = drag.kind !== "line" && document.getElementById("tree");
    const atTop = tree && tree.getBoundingClientRect().top >= top;
    const v = y < top ? 0 : y < top + m ? (atTop ? 0 : -Math.min(18, Math.ceil((top + m - y) / 5))) : y > H - m ? Math.min(18, Math.ceil((y - (H - m)) / 5)) : 0;
    if (v && !(drag.target && drag.target.trash)) { window.scrollBy(0, v); moveDrag(); }
    drag.raf = requestAnimationFrame(loop);
  };
  drag.raf = requestAnimationFrame(loop);
}
/* after a drop in the catalog: what was moved shows where the finger let it go and lights up a moment, so even a move of one place is seen */
function dropFlash(sel, y0) {
  const el = document.querySelector(sel); if (!el) return;
  const r = el.getBoundingClientRect(), { top, bot } = dragBounds();
  if (y0 != null) window.scrollBy(0, r.top + r.height / 2 - y0);
  else if (r.top < top || r.bottom > bot) window.scrollBy(0, r.top - (top + bot - r.height) / 2);
  const r2 = el.getBoundingClientRect();   // all of it in sight, clear of the bars
  if (r2.bottom > bot - 6) window.scrollBy(0, r2.bottom - bot + 6); else if (r2.top < top + 6) window.scrollBy(0, r2.top - top - 6);
  replay(el, "flash");
}
function endDrag(drop) {
  const { on, target: t, kind, id, brand: dragBrand, multi, sel } = drag;
  cancelAnimationFrame(drag.raf); clearTimeout(drag.ht); drag.origin = null;
  document.getElementById("dragHold")?.remove();
  drag.ghost?.remove(); drag.row?.classList.remove("dragging"); document.body.classList.remove("is-dragging"); paintTarget(null);
  trashHide();
  document.getElementById("listSecs")?.classList.remove("sec-drag");
  // the catalog opens back up around the heading that was held, which stays where the finger left it
  const tree = document.getElementById("tree"), held = drag.row, heldY = tree && /\bfold-c/.test(tree.className) && held && held.isConnected ? held.getBoundingClientRect().top : null;
  if (tree) tree.classList.remove("fold-ccat", "fold-csub", "fold-cgrp", "fold-cmfr");
  const mt = on && kind === "mcc" && held && held.isConnected && held.closest("table");   // Compare: its rows open back around the one held, which stays where the finger left it
  if (mt) { const y = held.getBoundingClientRect().top; mt.classList.add("mcc-now"); mt.classList.remove("mcc-drag"); window.scrollBy(0, held.getBoundingClientRect().top - y); requestAnimationFrame(() => mt.classList.remove("mcc-now")); mccPin(); }
  if (heldY !== null) window.scrollBy(0, held.getBoundingClientRect().top - heldY);
  const eb = dragBounds(), dropY = Math.min(Math.max(drag.y, eb.top + 2), eb.bot - 2);   // where it was let go: what moved shows there
  Object.assign(drag, { pending: false, on: false, ghost: null, target: null, hover: null, row: null, multi: null, sel: false });
  document.querySelectorAll("#tree li.item.dragging").forEach(r => r.classList.remove("dragging"));
  if (!on) {
    if (drop && kind === "cat" && !sel && cur()) catEditDialog(houseById(cur().houseId), id);
    return;
  }
  drag.until = Date.now() + 400; drag.ux = drag.x; drag.uy = drag.y;  // swallow the click that follows the drop, at the drop point
  const p = cur();
  if (!drop || !t || t.self || !p) return;
  if (t.trash) { trashDrop(p, kind, id, dragBrand, multi); if (multi) selClear(); return; }
  if (kind === "cat") {
    const h = houseById(p.houseId), ids = multi || [id];
    if (multi && t.ref && ids.includes(t.ref)) return;   // let go on one of the items being moved: nothing to do
    const e0 = ITEM.get(id), before = e0 && e0.s.key + "/" + grpOf(e0.it, e0.s);
    let moved = false, prev = null;
    for (const x of ids) {   // the first lands where the finger let go, each next one right after the one before it
      let m = moveCatItem(h, x, t.key);
      if (t.side) { m = placeLoose(h, x, t) || m; if (prev) m = reorderItem(h, x, prev, true) || m; }
      else {
        const ref = prev || t.ref, after = prev ? true : t.after;
        if (ref) m = reorderItem(h, x, ref, after) || m;
        if (t.brand && t.brand !== ITEM.get(x)?.it.brand) m = setItemBrand(h, x, t.brand) || m;
        m = syncLoose(h, x, ref) || m;
      }
      moved = m || moved; prev = x;
    }
    if (multi) selClear();
    if (moved) {
      const e = ITEM.get(id), g = grpOf(e.it, e.s);
      app.open.add(e.c.id); app.open.add(e.s.key); app.open.add(e.s.key + "/" + g);
      rerenderKeepScroll(); dropFlash(`#tree li[data-row="${CSS.escape(id)}"]`, dropY);
      const where = t.brand ? t.brand : e.s.direct ? e.c.name : e.s.name + (g ? " › " + headLabel(h, e.s.key + "/" + g, g) : "");
      if (multi) toast(`Moved ${ids.length} items to ${where}`);
      else if (t.brand) toast(`Moved to ${t.brand}`);
      else if (before !== e.s.key + "/" + g) toast(`Moved to ${where}`);
    } else if (multi) rerenderKeepScroll();
  } else if (kind === "cmfr") {
    const h = houseById(p.houseId);
    if (moveBrand(h, id, dragBrand, t.list, t.ref, t.after)) {
      const [c, sId, g] = splitKey(t.list), sub = subOf(h, c, sId);
      if (sub) { app.open.add(catOfSub(h, sub)?.id); app.open.add(sub.key); if (g) app.open.add(t.list); }
      rerenderKeepScroll(); dropFlash(`#tree li.mfr-head[data-list="${CSS.escape(t.list)}"][data-brand="${CSS.escape(dragBrand)}"]`, dropY);
      if (t.list !== id && sub) toast(`${dragBrand} moved to ${sub.name}${g ? " › " + headLabel(h, t.list, g) : ""}`);
    }
  } else if (kind === "cgrp" && t.promote) {
    const h = houseById(p.houseId), snap = clone((app.settings.catalog || {})[h.id] || {}), r = promoteGroup(h, id, t.cat, t.refSub, t.after);
    if (r) {
      app.open.add(t.cat); rerenderKeepScroll(); dropFlash(`#tree details.sub[data-k="${CSS.escape(r.key)}"] > summary`, dropY);
      undoable(r.removed ? `Made a subcategory; removed the empty ${r.removed}:` : "Made a subcategory:", r.name, () => { (app.settings.catalog || (app.settings.catalog = {}))[h.id] = snap; applyCatalog(); touchSettings(); rerenderKeepScroll(); });
    }
  } else if (kind === "cgrp") {
    const h = houseById(p.houseId), nk = placeGroup(h, id, t.sub, t.into ? t : t.ref ? t : { into: "", ref: null });
    if (nk) {
      const to = subByKey(h, t.sub);
      app.open.add(t.sub); if (to) app.open.add(catOfSub(h, to).id);
      for (let x = gParent(splitKey(nk)[2]); x; x = gParent(x)) app.open.add(t.sub + "/" + x);   // the folders it is now in, open
      rerenderKeepScroll(); dropFlash(`#tree details.brand[data-k="${CSS.escape(nk)}"] > summary`, dropY);
      if (splitKey(id)[0] + "/" + splitKey(id)[1] !== t.sub && to) toast(`Moved to ${to.name}`);
    }
  } else if (kind === "mcc") {
    if (mccMove(id, t.ref, t.after)) { rerenderKeepScroll(); dropFlash(`.mcx tbody.rg[data-k="${CSS.escape(id)}"] > .band > th`, dropY); }
  } else if (kind === "sec") {
    if (moveSection(id, t.ref, t.after, t.col, p)) {
      rerenderKeepScroll();
      const el = document.querySelector(`#listSecs [data-sec="${CSS.escape(id)}"]`), bar = document.querySelector(".bar");
      if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - (bar ? bar.getBoundingClientRect().height : 0) - 12));
      replay(el, "sec-moved");
      toast(`${secName(id)}: ${t.col === "R" ? "right" : "left"} column of the page`);
    } else rerenderKeepScroll();
  } else if (kind === "ccat") {
    if (moveCat(houseById(p.houseId), id, t.ref, t.after)) { rerenderKeepScroll(); dropFlash(`#tree details.cat[data-k="${CSS.escape(id)}"] > summary`, dropY); }
  } else if (kind === "csub") {
    const h = houseById(p.houseId);
    if (t.toCat) {
      const snap = clone((app.settings.catalog || {})[h.id] || {}), r = promoteSub(h, id, t.refCat, t.after);
      if (r) { app.open.add(r.id); rerenderKeepScroll(); dropFlash(`#tree details.cat[data-k="${CSS.escape(r.id)}"] > summary`, dropY); undoable("Made a category:", r.name, () => { (app.settings.catalog || (app.settings.catalog = {}))[h.id] = snap; applyCatalog(); touchSettings(); rerenderKeepScroll(); }); }
      return;
    }
    const from = catOfSub(h, subByKey(h, id))?.id;
    if (t.block ? subByBlock(h, id, t) : moveSub(h, id, t.cat, t.ref, t.after)) { app.open.add(t.cat); rerenderKeepScroll(); dropFlash(`#tree details.sub[data-k="${CSS.escape(id)}"] > summary`, dropY); if (from !== t.cat) toast(`Moved to ${h.categories.find(c => c.id === t.cat)?.name || ""}`); }
  } else {
    const moved = moveLine(p, id, t.sec, t.ref, t.after);
    rerenderKeepScroll();
    if (moved) toast(`Moved to ${secName(t.sec)}`);
  }
}
/* the trash: while something is dragged (a catalog item, folder, subcategory, category or manufacturer while editing the
   catalog, or a Camera List line), a bin floats up above the tab bar. Let go on it and it's deleted, with Undo.
   In the catalog, everything inside goes with it: rental house items are removed (Settings → Catalog → "<house> removed" brings them back),
   items the user made are deleted, and the user's own folders and headings go too */
const TRASH_KINDS = ["cat", "cgrp", "csub", "ccat", "cmfr", "line"];
function trashShow(any) {   // any: the start page's productions, dragged while selected (10-events.js)
  if (!any && !TRASH_KINDS.includes(drag.kind)) return;
  trashHide(true);
  const b = document.createElement("div");
  b.id = "dragTrash"; b.setAttribute("role", "img"); b.setAttribute("aria-label", "Delete");
  b.innerHTML = TRASH_ICON;   // the icon alone (Ofir 22.12)
  const { bot } = dragBounds();
  b.style.top = Math.round(bot - 44 - 64 - 16) + "px";   // above the band at the bottom that scrolls the page
  document.body.appendChild(b);
  requestAnimationFrame(() => b.classList.add("on"));
}
function trashHide(now) {
  const b = document.getElementById("dragTrash"); if (!b) return;
  b.id = ""; b.classList.remove("on", "hot");
  if (now) b.remove(); else setTimeout(() => b.remove(), 220);
}
function trashOver(x, y) {
  const b = document.getElementById("dragTrash"), on = !!b && (r => x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12)(b.getBoundingClientRect());
  if (b) b.classList.toggle("hot", on);
  return on;
}
function trashWhat() {
  return drag.kind === "line" ? "remove from the list" : drag.kind === "cat" ? (drag.multi ? "delete all " + drag.multi.length : "delete") : "delete it and all in it";
}
/* the catalog items under a heading: a category, a subcategory, a folder (and the folders in it), or one manufacturer in a list */
function itemsUnder(h, kind, key, brand) {
  const [c, s, g] = splitKey(key), out = [];
  for (const [id, e] of ITEM) {
    if (e.h !== h) continue;
    if (kind === "ccat") { if (e.c.id === c) out.push(id); continue; }
    if (e.s.key !== c + "/" + s) continue;
    const eg = grpOf(e.it, e.s);
    if (kind === "csub") out.push(id);
    else if (kind === "cgrp") { if (eg === g || eg.startsWith(g + GSEP)) out.push(id); }
    else if (kind === "cmfr") { if ((g ? eg === g : true) && (e.it.brand || "Generic") === brand) out.push(id); }
  }
  return out;
}
function trashCatItems(h, ids) {
  const ed = catEdits(h.id), own = new Set();
  for (const id of ids) { const e = ITEM.get(id); if (!e) continue; if (e.it.own) own.add(id); else ed.hidden[id] = true; }
  if (own.size) {
    ed.newItems = ed.newItems.filter(d => !own.has(d.id));
    if (SHARED[h.id]) { const gn = ed.gone || (ed.gone = {}); for (const id of own) gn[id] = 1; }
    if (app.settings.notes) for (const id of own) delete app.settings.notes[id];
  }
}
function trashDrop(p, kind, id, brand, multi) {
  if (kind === "line") {
    const l = p.items[id]; if (!l) return;
    const und = snapItems(p), name = l.name;
    if (l.auto && /^for the .* cards$/.test(l.autoWhy || "")) (p.readerOff || (p.readerOff = {}))[l.autoWhy.slice(8, -6)] = true;
    delete p.items[id]; if (app.editing === id) app.editing = null;
    applyDefaults(p); clashSettle(p); touch(p); rerenderKeepScroll(); undoable("Removed", name, und);
    return;
  }
  const h = houseById(p.houseId); if (!h) return;
  const all = app.settings.catalog || (app.settings.catalog = {}), snap = clone(all[h.id] || {}), notes = clone(app.settings.notes || {});
  let name = "";
  if (kind === "cat") { name = multi ? multi.length + " items" : ITEM.get(id)?.it.name || ""; trashCatItems(h, multi || [id]); }
  else {
    const [c, s, g] = splitKey(id), ids = itemsUnder(h, kind, id, brand);
    name = kind === "cmfr" ? brand : kind === "ccat" ? (h.categories.find(x => x.id === c) || {}).name || "" : g ? headLabel(h, id, gLeaf(g)) : (subByKey(h, id) || {}).name || "";
    trashCatItems(h, ids);
    const ed = catEdits(h.id);
    if (kind === "cgrp") {   // the user's own folders in it go too
      const sk = c + "/" + s;
      for (const x of [...(ed.groups[sk] || [])]) if (x === g || x.startsWith(g + GSEP)) { ed.groups[sk] = ed.groups[sk].filter(y => y !== x); delete ed.heads[sk + "/" + x]; if (ed.groupOrder[sk]) ed.groupOrder[sk] = ed.groupOrder[sk].filter(y => y !== x); }
      if (ed.groups[sk] && !ed.groups[sk].length) delete ed.groups[sk];
    } else if (kind === "csub" || kind === "ccat") {
      if (customDef(h, id)) { applyCatalog(); deleteCustom(h, id); }
      else {
        const keys = kind === "csub" ? [id] : (h.categories.find(x => x.id === c)?.subcategories || []).map(x => x.key);
        const hs = ed.hideSubs || (ed.hideSubs = []);
        for (const k of keys) if (!hs.includes(k)) hs.push(k);
        if (kind === "ccat") { const hc = ed.hideCats || (ed.hideCats = []); if (!hc.includes(c)) hc.push(c); }
      }
    }
  }
  applyCatalog(); touchSettings(); rerenderKeepScroll();
  undoable("Deleted", name, () => { all[h.id] = snap; app.settings.notes = notes; applyCatalog(); touchSettings(); rerenderKeepScroll(); });
}
/* picking several catalog items in Edit mode: a long press picks one and starts picking; then a tap picks or unpicks; dragging
   any picked item moves them all (to a heading, a folder, or the trash). A small bar above the tab bar counts them: Clear unpicks
   them all, Done ends picking. Picking stays on with nothing picked until Done (Ofir, 2.12) */
const catSel = new Set();   // selMode (picking on or off) is in 01-core.js: Back reads it
function selClear() { catSel.clear(); selPaint(); }
function selDone() { selMode.on = false; catSel.clear(); selPaint(); }
function selPaint() {
  const p = cur(), on = app.view === "production" && app.tab === "add" && app.editCat && p;
  if (!on) { catSel.clear(); selMode.on = false; }
  else for (const x of [...catSel]) { const e = ITEM.get(x); if (!e || e.h.id !== p.houseId) catSel.delete(x); }
  if (catSel.size) selMode.on = true;
  document.querySelectorAll("#tree li.item.edit").forEach(r => r.classList.toggle("picked", catSel.has(r.dataset.row)));
  let b = document.getElementById("selBar");
  if (!selMode.on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement("div"); b.id = "selBar"; b.setAttribute("role", "status"); document.body.appendChild(b); }
  b.innerHTML = selBarHtml();
}
const selBarHtml = () => `<span class="sel-n"><b>${catSel.size}</b> selected · ${catSel.size ? "drag one to move all" : "tap items to pick"}</span>${catSel.size ? `<button class="btn sm" type="button" data-act="sel-clear">Clear</button>` : ""}<button class="btn sm primary" type="button" data-act="sel-done">Done</button>`;
document.addEventListener("click", e => {   // while picking, a tap on an item's row picks or unpicks it
  if (!selMode.on || !app.editCat || (press.fired && Date.now() - press.fired < 1500)) return;   // the click that ends the long press itself
  const row = e.target.closest && e.target.closest("#tree li.item.edit[data-row]");
  if (!row || e.target.closest("button, a, input, [data-drag]")) return;
  e.preventDefault(); e.stopPropagation();
  const id = row.dataset.row; if (catSel.has(id)) catSel.delete(id); else catSel.add(id);
  selPaint();
}, true);
/* the grip's touch strip (Ofir 24.12): the 44px before where a row's name starts, over its start padding, its rail and the page margin
   beside the block. The handle button covers the part inside the row; a touch outside it (the margin, clipped by the block) finds the
   row to its right on the same height. A vertical swipe there drags the row; anywhere else the page scrolls as ever */
const GRIP_ROWS = "#tree li.item, #listSecs li.line, #tree details > summary, #tree .mfr-head, #listSecs .section > h3";
function gripAt(x, y) {
  if (typeof document === "undefined" || !document.elementFromPoint) return null;
  for (let dx = 0; dx <= 44; dx += 4) {
    const el = document.elementFromPoint(x + dx, y), row = el && el.closest && el.closest(GRIP_ROWS);
    if (!row) { if (el && el.closest && el.closest("button, a, input, select, textarea, label, .chip, .navbar, .bar, .list-tools")) return null; continue; }
    const h = row.matches("li") ? row.querySelector(":scope > .handle, :scope > span > .handle") : row.querySelector(".handle");
    if (!h) return null;
    const r = h.getBoundingClientRect();
    return x >= r.right - 44 && x < r.right && y >= r.top && y < r.bottom ? h : null;
  }
  return null;
}
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("touchstart", e => {   // on the strip the finger moves the row, not the page
  const t = e.touches && e.touches[0]; if (!t || e.touches.length > 1 || (e.target.closest && e.target.closest("[data-drag]"))) return;
  if (gripAt(t.clientX, t.clientY)) e.preventDefault();
}, { passive: false });
const press = { t: 0 };
function cancelPress() { clearTimeout(press.t); press.t = 0; }
document.addEventListener("pointerdown", e => {
  const grip = !e.target.closest("[data-drag]") && e.button <= 0 ? gripAt(e.clientX, e.clientY) : null;
  const row = !grip && !e.target.closest("[data-drag], button:not(.nm-btn), a, input, select, textarea, summary") && e.target.closest("#tree li.item[data-row]");
  if (row && e.button <= 0) {
    cancelPress();
    Object.assign(press, { x: e.clientX, y: e.clientY, row });
    press.t = setTimeout(() => {
      press.t = 0;
      if (!row.isConnected) return;
      press.fired = Date.now();  // the click that ends this press must not open the note
      if (!row.classList.contains("edit")) return;   // outside edit mode a long press does nothing (Ofir 24.12); its click still opens nothing
      // a long press picks the item (and starts picking: from now a tap picks or unpicks); moving the finger on drags what's picked
      catSel.add(row.dataset.row); selPaint();
      Object.assign(drag, { kind: "cat", id: row.dataset.row, brand: undefined, label: "", row, origin: row, x0: press.x, y0: press.y, x: press.x, y: press.y, pending: true, on: false, target: null, sel: true });
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (err) {}
    }, 420);
  }
  const hd = e.target.closest("[data-drag]") || grip;
  if (!hd || e.button > 0) return;
  e.preventDefault();
  const k = hd.dataset.drag;
  Object.assign(drag, { kind: k, id: hd.dataset.id, brand: hd.dataset.b, label: hd.dataset.label || "", origin: hd.closest("li, details") || hd, row: ["ccat", "csub", "cgrp"].includes(k) ? hd.closest("details") : k === "sec" ? hd.closest(".section") : k === "mcc" ? hd.closest("tbody") : hd.closest("li"), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pending: true, on: false, target: null });
  try { hd.setPointerCapture(e.pointerId); } catch (err) {}
});
document.addEventListener("pointermove", e => {
  if (press.t && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) cancelPress();  // it's a scroll, not a long press
  if (!drag.pending) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (!drag.on) { if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 6) return; startDrag(); }
  e.preventDefault();
  moveDrag();
}, { passive: false });
document.addEventListener("pointerup", () => { cancelPress(); if (drag.pending) endDrag(true); });
// once a long-press drag is on, the finger moves the item, not the page
document.addEventListener("touchmove", e => { if (drag.on) e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", e => { if (drag.on || (press.t && e.target.closest && e.target.closest("#tree li.item"))) e.preventDefault(); });
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("summary [data-drag]")) e.preventDefault(); }, true);
document.addEventListener("pointercancel", () => { cancelPress(); if (drag.pending) endDrag(false); });
document.addEventListener("click", e => { if (press.fired && Date.now() - press.fired < 1500) { press.fired = 0; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("click", e => { if (drag.until && Date.now() < drag.until && Math.hypot(e.clientX - drag.ux, e.clientY - drag.uy) < 16) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('span[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
});
/* keyboard: arrow keys on a category's or subcategory's handle move it */
document.addEventListener("keydown", e => {
  const hd = e.target.closest && e.target.closest('[data-drag="ccat"], [data-drag="csub"], [data-drag="cgrp"], [data-drag="cmfr"]');
  if (!hd || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const p = cur(), h = p && houseById(p.houseId), id = hd.dataset.id, up = e.key === "ArrowUp";
  if (!h) return;
  if (hd.dataset.drag === "cmfr") {
    const names = brandsIn(h, id), i = names.indexOf(hd.dataset.b);
    if (up && i > 0) moveBrand(h, id, hd.dataset.b, id, names[i - 1], false); else if (!up && i < names.length - 1) moveBrand(h, id, hd.dataset.b, id, names[i + 1], true); else return;
    rerenderKeepScroll();
    document.querySelector(`[data-drag="cmfr"][data-id="${CSS.escape(id)}"][data-b="${CSS.escape(hd.dataset.b)}"]`)?.focus();
    return;
  } else if (hd.dataset.drag === "cgrp") {
    const [c, sId, g] = splitKey(id), sub = subOf(h, c, sId); if (!sub) return;
    const gs = subGroupNames(h, sub), i = gs.indexOf(g);
    if (up && i > 0) moveGroup(h, id, sub.key, gs[i - 1], false); else if (!up && i < gs.length - 1) moveGroup(h, id, sub.key, gs[i + 1], true); else return;
  } else if (hd.dataset.drag === "ccat") {
    const ids = h.categories.map(c => c.id), i = ids.indexOf(id);
    if (up && i > 0) moveCat(h, id, ids[i - 1], false); else if (!up && i < ids.length - 1) moveCat(h, id, ids[i + 1], true); else return;
  } else {
    const sub = subByKey(h, id), c = sub && catOfSub(h, sub); if (!c) return;
    const keys = c.subcategories.map(x => x.key), i = keys.indexOf(id), ci = h.categories.indexOf(c);
    if (up && i > 0) moveSub(h, id, c.id, keys[i - 1], false);
    else if (!up && i < keys.length - 1) moveSub(h, id, c.id, keys[i + 1], true);
    else if (up && ci > 0) { const pc = h.categories[ci - 1]; moveSub(h, id, pc.id, null); app.open.add(pc.id); }
    else if (!up && ci < h.categories.length - 1) { const nc = h.categories[ci + 1]; moveSub(h, id, nc.id, nc.subcategories[0]?.key || null, false); app.open.add(nc.id); }
    else return;
  }
  rerenderKeepScroll();
  document.querySelector(`[data-drag="${hd.dataset.drag}"][data-id="${CSS.escape(id)}"]`)?.focus();
});
/* keyboard: arrow keys on a grip of Compare's rows move that row up or down */
document.addEventListener("keydown", e => {
  const hd = e.target.closest && e.target.closest('[data-drag="mcc"]');
  if (!hd || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const o = mccOrder(), i = o.indexOf(hd.dataset.id), nb = o[e.key === "ArrowUp" ? i - 1 : i + 1];
  if (i < 0 || !nb || !mccMove(hd.dataset.id, nb, e.key === "ArrowDown")) return;
  rerenderKeepScroll(); document.querySelector(`[data-drag="mcc"][data-id="${CSS.escape(hd.dataset.id)}"]`)?.focus();
});
/* keyboard: arrow keys on a section's grip move it up or down (past the last of the left column it goes to the right column) */
document.addEventListener("keydown", e => {
  const hd = e.target.closest && e.target.closest('[data-drag="sec"]');
  if (!hd || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const AS = allSections(cur()), i = AS.findIndex(s => s.id === hd.dataset.id), up = e.key === "ArrowUp", nb = AS[up ? i - 1 : i + 1];
  if (i < 0 || !nb) return;
  if (moveSection(hd.dataset.id, nb.id, !up, nb.column, cur())) { rerenderKeepScroll(); document.querySelector(`[data-drag="sec"][data-id="${CSS.escape(hd.dataset.id)}"]`)?.focus(); }
});
/* keyboard: arrow keys on a line's handle move it up or down, across sections at the ends */
document.addEventListener("keydown", e => {
  const hd = e.target.closest && e.target.closest('[data-drag="line"]');
  if (!hd || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const p = cur(), id = hd.dataset.id, l = p && p.items[id];
  if (!l) return;
  const by = linesBySection(p), ls = Object.keys(by).find(k => by[k].some(([x]) => x === id)) || l.section, ids = by[ls].map(([i]) => i), i = ids.indexOf(id), up = e.key === "ArrowUp";
  const AS = allSections(p), si = AS.findIndex(s => s.id === ls);
  if (up && i > 0) moveLine(p, id, ls, ids[i - 1], false);
  else if (!up && i < ids.length - 1) moveLine(p, id, ls, ids[i + 1], true);
  else if (up && si > 0) moveLine(p, id, AS[si - 1].id, null);
  else if (!up && si < AS.length - 1) { const nx = AS[si + 1].id, first = by[nx][0]; moveLine(p, id, nx, first ? first[0] : null, false); }
  else return;
  rerenderKeepScroll();
  document.querySelector(`[data-drag="line"][data-id="${CSS.escape(id)}"]`)?.focus();
});

/* the duplicates review of 26.11 (Utopia): what the user chose, done once on his own catalog. True when it changed something */
function migrateDups1() {
  const st = app.settings; if ((st.migr || {}).dups1) return false;
  const ed = (st.catalog || {}).utopia; (st.migr || (st.migr = {})).dups1 = 1;
  if (!ed) return true;
  const cat = n => (ed.cats || []).find(c => c.name.trim().toLowerCase() === n);
  const grip = cat("grip"), aks = cat("aks");
  if (Array.isArray(ed.newItems)) {
    ed.newItems = ed.newItems.filter(d => !(grip && d.c === grip.id && ["Danna Dolly", "Apple Box 10", "Apple Box 20", "Mafer"].includes(d.name)));
    for (const d of ed.newItems) {
      const m = /^Metallini (Long|Short)$/.exec(d.name);
      if (m) Object.assign(d, { name: "Matthews Matthellini " + m[1], brand: "Matthews", sku: "LA-MET", c: "grip", s: "clamps", section: "grip" });
    }
  }
  const io = ed.items || (ed.items = {});
  for (const n of ["5", "10", "20", "30", "40"]) io["utopia:utopia-apple-box-50x30x" + n] = { ...(io["utopia:utopia-apple-box-50x30x" + n] || {}), name: "Utopia Apple Box " + n };
  (ed.hidden || (ed.hidden = {}))["utopia:matthews-matthellini-clamp"] = true;
  if (aks) io["utopia:utopia-magliner-cart"] = { ...(io["utopia:utopia-magliner-cart"] || {}), c: aks.id, s: "_", section: "accessories" };
  return true;
}

