/* ---------- production model ---------- */
function newProduction(fields) {
  const now = Date.now();
  return { id: uid("p"), name: "", company: "", houseId: "", dp: "", ac: "", acPhone: "",
    prep: "", shootStart: "", shootEnd: "", shootDays: "", days: {}, notes: "", items: {}, createdAt: now, updatedAt: now, v: SCHEMA, ...fields };
}
/* a copy of a production with all its items, under a new id (the caller names it) */
function copyProduction(p, fields) {
  const c = JSON.parse(JSON.stringify(p));
  delete c._w; delete c.arch; delete c.check; delete c.forms;   // a copy starts with a fresh prep checklist, and without the house's forms
  return Object.assign(c, { id: uid("p"), createdAt: Date.now(), updatedAt: Date.now() }, fields || {});
}
function lineFromCatalog(id) {
  const e = ITEM.get(id);
  const l = { qty: 1, note: "", name: e.it.name, orig: e.it.name, brand: e.it.brand, section: e.it.section, cat: e.c.name, sub: e.s.name, ord: e.ord, children: [] };
  if (e.it.txrx) { l.sets = 1; l.tx = 1; l.rx = 1; l.qty = 1; }  // wireless video: counted in sets; each set starts with one TX and one RX
  // a kit whose make-up its name fixes ("1:2", "4*TX + 1RX") or a transmitter or receiver alone: catalog "wlk", no txrx: plain pieces (Ofir 28.12)
  return l;
}
/* a wireless video line is either whole sets (as many transmitters as receivers: 2 sets = 2 TX and 2 RX) or, once one of them is
   counted on its own, simply so many TX and so many RX. Its quantity: the sets; when uneven, the whole sets in it (one at least) */
const wlBal = l => (l.tx || 0) === (l.rx || 0);
/* which wireless video sets can come with more receivers than transmitters (or the other way round): every Teradek and every Hollyland
   (Ofir's list, 14.11); every other maker's set comes only 1:1, as whole sets: its counter counts sets, with no TX/RX drawer */
const WL_MULTI = /^(teradek|hollyland)\b/i;
function wlEven(id, l) { const e = ITEM.get(id), n = (e && e.it.name) || (l && l.name) || ""; return !!(l ? l.tx !== undefined : e && e.it.txrx) && !WL_MULTI.test(n.trim()); }
const wlFix = l => { if (l && l.tx !== undefined && !l.tx && !l.rx) { const n = l.sets || l.qty || 1; l.tx = n; l.rx = n; } return l; };  // an older line left with sets but no TX or RX: whole sets
const lineQty = l => l.tx !== undefined ? (wlBal(l) ? (l.tx || l.sets || 1) : Math.max(1, Math.min(l.tx || 0, l.rx || 0))) : (l.qty || 0);
function totals(p) {
  const v = Object.values(p.items || {});
  return { lines: v.length, pcs: v.reduce((a, x) => a + lineQty(x), 0) };
}
/* shoot days: every day from the first to the last, except Fridays and Saturdays, unless a day was switched on or off by hand (p.days) */
const isoDate = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const weekday = s => { const p = parseDate(s); return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() : -1; };
const isWeekend = s => { const w = weekday(s); return w === 5 || w === 6; };
function rangeDates(a, b) {
  const pa = parseDate(a), pb = parseDate(b || a), out = [];
  if (!pa || !pb) return out;
  for (let t = Date.UTC(pa.y, pa.m - 1, pa.d), end = Date.UTC(pb.y, pb.m - 1, pb.d); t <= end && out.length < 400; t += 86400000) {
    const d = new Date(t); out.push(isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
  }
  return out;
}
function dayOn(days, s) { const o = (days || {})[s]; return o !== undefined ? !!o : !isWeekend(s); }
const countShootDays = (a, b, days) => rangeDates(a, b).filter(d => dayOn(days, d)).length;
function shootDays(p) { return p.shootDays ? Number(p.shootDays) : countShootDays(p.shootStart, p.shootEnd, p.days); }
/* shoot days picked one by one (a working weekday off inside the range): the days themselves, in runs: 3–5.11, 10.11, 25.11.26 */
const shootOn = (a, b, days) => rangeDates(a, b).filter(d => dayOn(days, d));
const shootSplit = (a, b, days) => !!a && rangeDates(a, b).some(d => !isWeekend(d) && !dayOn(days, d));
function fmtRuns(on, fmt = fmtShort) {
  const runs = []; let r = null;
  for (const d of on) { const pd = parseDate(d), t = Date.UTC(pd.y, pd.m - 1, pd.d);
    if (r && t - r.t === 86400000) { r.b = d; r.t = t; } else { r = { a: d, b: d, t }; runs.push(r); } }
  const dm = s => { const q = parseDate(s); return fmt === fmtDoc ? `${String(q.d).padStart(2, "0")}.${String(q.m).padStart(2, "0")}` : `${q.d}.${q.m}`; };
  return runs.map((x, i) => { const last = i === runs.length - 1, pa = parseDate(x.a), pb = parseDate(x.b);
    const end = last ? fmt(x.b) : dm(x.b);
    if (x.a === x.b) return end;
    return (pa.m === pb.m && pa.y === pb.y ? (fmt === fmtDoc ? String(pa.d).padStart(2, "0") : String(pa.d)) : dm(x.a)) + "–" + end; }).join(", ");
}
// the shoot dates written short: the range, or the days themselves when they were picked one by one (and fit)
function shootWhenText(a, b, days, fmt = fmtShort, max = 0) {
  if (!a) return "";
  if (days && shootSplit(a, b, days)) { const t = fmtRuns(shootOn(a, b, days), fmt); if (!max || t.length <= max) return t; }
  return b && b !== a ? `${fmt(a)} – ${fmt(b)}` : fmt(a);
}

/* camera default batteries */
/* "Any camera": a package for every camera of a rental house (its id: "<house>:*camera"); one set for each camera on the list */
const isAnyCam = id => /:\*camera$/.test(id || "");
const anyCamOf = hid => hid + ":*camera";
const camCatOf = h => h && h.categories.find(c => [c.direct, ...c.subcategories].some(s => s.items.some(it => it.camera)));
function ruleMatches(r, e) {
  if (r.kind === "item") return !!e && (e.it.id === r.when || (r.also || []).includes(e.it.id) || (isAnyCam(r.when) && e.h.id === r.when.split(":")[0] && !!e.it.camera && !e.it.camera.film)) && (!!r.text || ITEM.has(r.add));
  if (!e || !e.it.camera) return false;
  if (r.kind === "media") return (e.it.camera.media || []).length > 0;
  if (e.it.camera.film || e.it.camera.sensor === "fixed") return false;
  if (r.match.brand) return e.it.brand === r.match.brand;
  if (r.match.key) return flat(e.it.name).includes(r.match.key);
  return false;
}
const capGB = n => { const m = /(\d+(?:\.\d+)?)\s*(TB|GB)/i.exec(n); return m ? parseFloat(m[1]) * (m[2].toUpperCase() === "TB" ? 1000 : 1) : 0; };
function resolveMedia(e, houseId) {
  for (const type of e.it.camera.media) {
    let best = null;
    for (const [id, x] of ITEM) if (x.h.id === houseId && isCardSub(x.s) && cardType(x) === type && (!best || capGB(x.it.name) > capGB(best.label))) best = { id, label: x.it.name, type };
    if (best) return best;
  }
  const t = e.it.camera.media[0];
  return { id: "auto-card-" + flat(t), label: t + " card", type: t };
}
/* a card reader for a camera's cards: one in the house's Card Readers of that card type, else a multi-card reader that names it */
const READER_WORD = { "SD": /\bSD\b/i, "microSD": /micro\s*SD/i, "CF": /\bCF\b/, "CFast 2.0": /CFast/i, "CFexpress Type B": /CFexpress/i, "CFexpress Type A": /CFexpress[^/]*Type A|Type A/i };
function resolveReader(type, houseId) {
  if (!type) return null;
  let multi = null;
  for (const [id, x] of ITEM) {
    if (x.h.id !== houseId || x.s.id !== "card_readers") continue;
    const g = grpOf(x.it, x.s);
    if (g === type) return { id, label: x.it.name };
    if (!multi && READER_WORD[type] && READER_WORD[type].test(x.it.name)) multi = { id, label: x.it.name };
  }
  return multi;
}
const pkTextId = t => "pkt-" + String(t).toLowerCase().replace(/\s+/g, "-").slice(0, 60);   // a package's free-text line on a list
function resolveTarget(r, e, houseId) { return r.kind === "item" ? r.text ? { id: pkTextId(r.text), label: r.text } : { id: r.add, label: ITEM.get(r.add).it.name } : r.kind === "media" ? resolveMedia(e, houseId) : resolveBattery(r, houseId); }
function resolveBattery(r, houseId) {
  const b = r.battery;
  for (const [id, e] of ITEM) {
    if (e.h.id !== houseId || e.it.section !== "power") continue;
    const f = flat(e.it.name);
    if (b.flat ? f === b.flat : (b.tokens || []).every(t => f.includes(t))) return { id, label: e.it.name };
  }
  if (b.flat) {  // a battery picked from the other house: try its words
    const words = norm(b.label).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && /\d/.test(w) || ["fxlion", "swit", "sony", "idx", "anton"].includes(w));
    if (words.length) for (const [id, e] of ITEM) {
      if (e.h.id !== houseId || e.it.section !== "power") continue;
      const f = flat(e.it.name);
      if (words.every(w => f.includes(w))) return { id, label: e.it.name };
    }
  }
  return { id: "auto-" + flat(b.label), label: b.label };
}
/* ---------- cards and recording time ----------
   Each camera on a list keeps, for the Media tab, the card its figures use and the format it records
   (l.rec = { card, gb?, codec, mode, fps } or { card, mbps }): from these, how long one card lasts.
   Where the numbers come from:
   ARRI: ARRI's Formats & Data Rate Calculator (bytes per frame; Codex Compact Drive sizes as the camera sees them).
   RED: RED's recording-time tool (14-bit raw ÷ REDCODE ratio, held to the camera's write speed, + 5%).
   Sony X-OCN: bits per pixel from Sony's VENICE 2 record-time table. Sony XAVC-I/L: Sony's FX9 record-time table.
   Sony XAVC S / HS: Sony's spec sheets (Mbps). Canon: Canon's spec sheets (Mbps at 25p).
   Blackmagic RAW: Blackmagic's own calculator (12-bit ÷ ratio, + 4 KB a frame). ProRes: Apple's ProRes white paper.
   DJI ProRes RAW: the middle of DJI's published range.
   Codec kinds (t): B bytes a frame · bpp bits a pixel · pr Apple ProRes [HD, UHD] bits a pixel · braw ratio [low, high]
   · red least REDCODE ratio · M25 / M24 Mbps at 25p / 23.98p, growing with the frame rate · Mfix [[up to fps, Mbps]] */
const REC_ARRI = {"alexa35":[{"n":"ARRIRAW","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,75,23219804],["4.6K 16:9",4608,2592,75,19032748],["4K 16:9",4096,2304,120,15057612],["3.8K 16:9 → UHD",3840,2160,120,13243186],["4K 2:1",4096,2048,120,13394542],["3.3K 6:5",3328,2790,100,14814618],["3K 1:1",3072,3072,100,15057612]]},{"n":"ProRes 4444 XQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,60,16417365],["4.6K 16:9 → 4K",4096,2304,75,9257057],["4K 16:9",4096,2304,100,10678869],["4K 16:9 → UHD",3840,2160,120,9400917],["4K 16:9 → 2K",2048,1152,120,2777685],["4K 16:9 → HD",1920,1080,120,2458197],["4K 2:1",4096,2048,120,8237328],["3.3K 6:5",3328,2790,75,10506837],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,90,7037525],["3K 1:1",3072,3072,90,9257057],["3K 1:1 → 3.8K 2:1 Ana 2x",3840,1920,100,7248795],["2.7K 8:9 → UHD 16:9 Ana 2x",3840,2160,100,8144956],["2K 16:9 S16",2048,1152,120,2376710]]},{"n":"ProRes 4444","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,60,10986069],["4.6K 16:9 → 4K",4096,2304,75,6201079],["4K 16:9",4096,2304,100,7164501],["4K 16:9 → UHD",3840,2160,120,6312533],["4K 16:9 → 2K",2048,1152,120,1897045],["4K 16:9 → HD",1920,1080,120,1688149],["4K 2:1",4096,2048,120,5520903],["3.3K 6:5",3328,2790,75,7049813],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,90,4735573],["3K 1:1",3072,3072,90,6201079],["3K 1:1 → 3.8K 2:1 Ana 2x",3840,1920,100,4860852],["2.7K 8:9 → UHD 16:9 Ana 2x",3840,2160,100,5456809],["2K 16:9 S16",2048,1152,120,1612650]]},{"n":"ProRes 422 HQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,60,7377493],["4.6K 16:9 → 4K",4096,2304,75,4160652],["4K 16:9",4096,2304,100,4825685],["4K 16:9 → UHD",3840,2160,120,4260437],["4K 16:9 → 2K",2048,1152,120,1315413],["4K 16:9 → HD",1920,1080,120,1172053],["4K 2:1",4096,2048,120,3708635],["3.3K 6:5",3328,2790,75,4751957],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,90,3207765],["3K 1:1",3072,3072,90,4160652],["3K 1:1 → 3.8K 2:1 Ana 2x",3840,1920,100,3268685],["2.7K 8:9 → UHD 16:9 Ana 2x",3840,2160,100,3664739],["2K 16:9 S16",2048,1152,120,1100610]]}],"alexa35xtreme":[{"n":"ARRIRAW","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,80,23835221],["4.6K 16:9",4608,2592,95,19554901],["4K 16:9",4096,2304,125,15479381],["3.8K 16:9 → UHD",3840,2160,140,13623893],["3.8K 2.39:1",3840,1608,190,10179157],["3.3K 6:5",3328,2790,120,15233621],["2K 16:9 S16",2048,1152,330,3977813],["HD 16:9 S16",1920,1080,330,3514965]]},{"n":"ARRICORE","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,10728021],["4.6K 16:9",4608,2592,150,8802901],["4K 16:9",4096,2304,150,7201365],["3.8K 16:9 → UHD",3840,2160,150,6156885],["3.8K 2.39:1",3840,1608,240,4620885],["3.3K 6:5",3328,2790,120,7139925],["2K 16:9 S16",2048,1152,330,1909333],["HD 16:9 S16",1920,1080,330,1647189]]},{"n":"ProRes 4444 XQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,16417365],["4.6K 16:9",4608,2592,150,13476437],["4K 16:9",4096,2304,150,10678869],["4K 16:9 → UHD",3840,2160,150,9400917],["4K 16:9 → 2K",2048,1152,150,2777685],["4K 16:9 → HD",1920,1080,150,2458197],["3.8K 16:9 → UHD",3840,2160,150,9400917],["3.8K 2.39:1",3840,1608,240,7037525],["3.3K 6:5",3328,2790,120,10506837],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,120,7037525],["2K 16:9 S16",2048,1152,330,2777685],["HD 16:9 S16",1920,1080,330,2458197]]},{"n":"ProRes 4444","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,10986069],["4.6K 16:9",4608,2592,150,9028181],["4K 16:9",4096,2304,150,7164501],["4K 16:9 → UHD",3840,2160,150,6312533],["4K 16:9 → 2K",2048,1152,150,1897045],["4K 16:9 → HD",1920,1080,150,1688149],["3.8K 16:9 → UHD",3840,2160,150,6312533],["3.8K 2.39:1",3840,1608,240,4735573],["3.3K 6:5",3328,2790,120,7049813],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,120,4735573],["2K 16:9 S16",2048,1152,330,1897045],["HD 16:9 S16",1920,1080,330,1688149]]},{"n":"ProRes 422 HQ","t":"B","m":[["4.6K 3:2 Open Gate",4608,3164,120,7377493],["4.6K 16:9",4608,2592,150,6070869],["4K 16:9",4096,2304,150,4825685],["4K 16:9 → UHD",3840,2160,150,4260437],["4K 16:9 → 2K",2048,1152,150,1315413],["4K 16:9 → HD",1920,1080,150,1172053],["3.8K 16:9 → UHD",3840,2160,150,4260437],["3.8K 2.39:1",3840,1608,240,3207765],["3.3K 6:5",3328,2790,120,4751957],["3.3K 6:5 → 3.8K 2.39:1 Ana. 2x",3840,1608,120,3207765],["2K 16:9 S16",2048,1152,330,1315413],["HD 16:9 S16",1920,1080,330,1172053]]}],"miniLF":[{"n":"ARRIRAW","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,20180724],["4.5K LF 2.39:1",4448,1856,60,12097704],["3.8K LF 16:9 → UHD",3840,2160,60,12153648],["2.8K LF 1:1",2880,2880,60,12153648],["3.4K S35 3:2",3424,2202,60,11049408]]},{"n":"ProRes 4444 XQ","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,13624663],["4.5K LF 2.39:1",4448,1856,60,8144087],["4.3K LF 16:9 → UHD",3840,2160,48,8068513],["4.3K LF 16:9 → HD",1920,1080,75,2020097],["3.8K LF 16:9 → UHD",3840,2160,60,8068513],["3.8K LF 16:9 → 2K",2048,1152,90,2300098],["3.8K LF 16:9 → HD",1920,1080,90,2020097],["2.8K LF 1:1",2880,2880,60,7173513],["3.2K S35 16:9",3200,1800,75,5604200],["2.8K S35 4:3",2880,2160,75,6456296],["2.8K S35 16:9 → HD",1920,1080,100,2020097]]},{"n":"ProRes 4444","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,9193857],["4.5K LF 2.39:1",4448,1856,60,5447426],["4.3K LF 16:9 → UHD",3840,2160,48,5380390],["4.3K LF 16:9 → HD",1920,1080,75,1348084],["3.8K LF 16:9 → UHD",3840,2160,60,5380390],["3.8K LF 16:9 → 2K",2048,1152,90,1536130],["3.8K LF 16:9 → HD",1920,1080,90,1348084],["2.8K LF 1:1",2880,2880,60,4783890],["3.2K S35 16:9",3200,1800,75,3740000],["2.8K S35 4:3",2880,2160,75,4308064],["2.8K S35 16:9 → HD",1920,1080,100,1348084]]},{"n":"ProRes 422 HQ","t":"B","m":[["4.5K LF 3:2 Open Gate",4448,3096,40,6129238],["4.5K LF 2.39:1",4448,1856,60,3631617],["4.3K LF 16:9 → UHD",3840,2160,48,3588094],["4.3K LF 16:9 → HD",1920,1080,75,900079],["3.8K LF 16:9 → UHD",3840,2160,60,3588094],["3.8K LF 16:9 → 2K",2048,1152,90,1024057],["3.8K LF 16:9 → HD",1920,1080,90,900079],["2.8K LF 1:1",2880,2880,60,3828494],["3.2K S35 16:9",3200,1800,75,2496200],["2.8K S35 4:3",2880,2160,75,2872276],["2.8K S35 16:9 → HD",1920,1080,100,900079]]}],"mini":[{"n":"ARRIRAW","t":"B","m":[["16:9 2.8K",2880,1620,48,6999351],["Open Gate 3.4K",3424,2202,30,11311008],["4:3 2.8K",2880,2160,30,11311008],["16:9 HD Ana.",1920,2160,30,11311008],["2.39:1 2K Ana.",2560,2145,30,11311008]]},{"n":"ProRes 4444 XQ","t":"B","m":[["16:9 HD → HD",1920,1080,120,2322432],["S16 HD → HD",1920,1080,120,2322432],["16:9 HD Ana. → HD",1920,1080,120,2322432],["16:9 2K → 2K",2048,1152,120,2642412],["2.39:1 2K Ana. → 2K",2048,858,120,1968046],["16:9 3.2K",3200,1800,30,6451200],["16:9 4K UHD → UHD",3840,2160,30,9289728],["4:3 2.8K",2880,2160,50,6967296]]},{"n":"ProRes 4444","t":"B","m":[["16:9 HD → HD",1920,1080,200,1548288],["S16 HD → HD",1920,1080,200,1548288],["16:9 HD Ana. → HD",1920,1080,120,1548288],["16:9 2K → 2K",2048,1152,200,1761608],["2.39:1 2K Ana. → 2K",2048,858,120,1312031],["16:9 3.2K",3200,1800,60,4300800],["16:9 4K UHD → UHD",3840,2160,60,6193152],["4:3 2.8K",2880,2160,50,4644864]]},{"n":"ProRes 422 HQ","t":"B","m":[["16:9 HD → HD",1920,1080,200,1032192],["S16 HD → HD",1920,1080,200,1032192],["16:9 HD Ana. → HD",1920,1080,120,1032192],["16:9 2K → 2K",2048,1152,200,1174405],["2.39:1 2K Ana. → 2K",2048,858,120,874687],["16:9 3.2K",3200,1800,60,2867200],["16:9 4K UHD → UHD",3840,2160,60,4128768],["4:3 2.8K",2880,2160,50,3096576]]},{"n":"ProRes 422","t":"B","m":[["16:9 HD → HD",1920,1080,200,688248],["S16 HD → HD",1920,1080,200,688248],["16:9 HD Ana. → HD",1920,1080,120,688248],["16:9 2K → 2K",2048,1152,200,783073],["2.39:1 2K Ana. → 2K",2048,858,120,583226],["16:9 3.2K",3200,1800,60,1911800],["16:9 4K UHD → UHD",3840,2160,60,2752992],["4:3 2.8K",2880,2160,50,2064744]]},{"n":"ProRes 422 LT","t":"B","m":[["16:9 HD → HD",1920,1080,200,479232],["S16 HD → HD",1920,1080,200,479232],["16:9 HD Ana. → HD",1920,1080,120,479232],["16:9 2K → 2K",2048,1152,200,545260],["2.39:1 2K Ana. → 2K",2048,858,120,406105],["16:9 3.2K",3200,1800,60,1331200],["16:9 4K UHD → UHD",3840,2160,60,1916928],["4:3 2.8K",2880,2160,50,1437696]]}],"amira":[{"n":"ARRIRAW","t":"B","m":[["16:9 2.8K",2880,1620,48,6999351]]},{"n":"ProRes 4444 XQ","t":"B","m":[["16:9 HD → HD",1920,1080,120,2322432],["S16 HD → HD",1920,1080,120,2322432],["16:9 2K → 2K",2048,1152,120,2642412],["16:9 3.2K",3200,1800,30,6451200],["16:9 4K UHD → UHD",3840,2160,30,9289728]]},{"n":"ProRes 4444","t":"B","m":[["16:9 HD → HD",1920,1080,200,1548288],["S16 HD → HD",1920,1080,200,1548288],["16:9 2K → 2K",2048,1152,200,1761608],["16:9 3.2K",3200,1800,60,4300800],["16:9 4K UHD → UHD",3840,2160,60,6193152]]},{"n":"ProRes 422 HQ","t":"B","m":[["16:9 HD → HD",1920,1080,200,1032192],["S16 HD → HD",1920,1080,200,1032192],["16:9 2K → 2K",2048,1152,200,1174405],["16:9 3.2K",3200,1800,60,2867200],["16:9 4K UHD → UHD",3840,2160,60,4128768]]},{"n":"ProRes 422","t":"B","m":[["16:9 HD → HD",1920,1080,200,688248],["S16 HD → HD",1920,1080,200,688248],["16:9 2K → 2K",2048,1152,200,783073],["16:9 3.2K",3200,1800,60,1911800],["16:9 4K UHD → UHD",3840,2160,60,2752992]]},{"n":"ProRes 422 LT","t":"B","m":[["16:9 HD → HD",1920,1080,200,479232],["S16 HD → HD",1920,1080,200,479232],["16:9 2K → 2K",2048,1152,200,545260],["16:9 3.2K",3200,1800,60,1331200],["16:9 4K UHD → UHD",3840,2160,60,1916928]]}],"alexaClassic":[{"n":"ProRes 4444 XQ","t":"B","m":[["16:9 → HD",1920,1080,60,2327557],["16:9 → 2K",2048,1152,60,2659333],["4:3 → 2K",2048,1536,48,3544069]]},{"n":"ProRes 4444","t":"B","m":[["16:9 → HD",1920,1080,60,1553413],["16:9 → 2K",2048,1152,60,1774597],["4:3 → 2K",2048,1536,48,2364421]]},{"n":"ProRes 422 HQ","t":"B","m":[["16:9 → HD",1920,1080,120,1037317],["16:9 → 2K",2048,1152,60,1184773],["4:3 → 2K",2048,1536,48,1577989]]},{"n":"ProRes 422","t":"B","m":[["16:9 → HD",1920,1080,120,693253],["16:9 → 2K",2048,1152,60,791557],["4:3 → 2K",2048,1536,48,1053701]]}]};
const PR = { "ProRes 4444 XQ": [8.045, 6.4], "ProRes 4444": [5.31, 4.268], "ProRes 422 HQ": [3.54, 2.844], "ProRes 422": [2.365, 1.895], "ProRes 422 LT": [1.641, 1.319], "ProRes 422 Proxy": [0.724, 0.583] };
const pr = (names, modes) => names.map(n => ({ n, t: "pr", v: PR[n], m: modes }));
const XOCN = { "X-OCN XT": 4.6, "X-OCN ST": 3.16, "X-OCN LT": 1.83 };
const xocn = (names, modes) => names.map(n => ({ n, t: "bpp", v: XOCN[n], m: modes }));
const brawOf = (ratios, modes) => ratios.map(r => typeof r === "number" ? { n: `Blackmagic RAW ${r}:1`, t: "braw", v: [r, r], m: modes } : { n: `Blackmagic RAW ${r[0]}`, t: "braw", v: r[1], m: modes });
const BRAW_Q = [["Q0", [4, 2]], ["Q1", [6, 2.5]], ["Q3", [9, 3.5]], ["Q5", [15, 6]]];
const UHD = ["UHD", 3840, 2160], DCI = ["4K DCI", 4096, 2160], HD = ["HD", 1920, 1080];
const m = (mode, fps, v) => v === undefined ? [mode[0], mode[1], mode[2], fps] : [mode[0], mode[1], mode[2], fps, v];
/* Sony */
const VENICE6K = [["6K 3:2", 6048, 4032, 30], ["6K 2.39:1", 6048, 2534, 90], ["6K 17:9", 6054, 3192, 72], ["5.7K 16:9", 5674, 3192, 72], ["4K 6:5", 4096, 3432, 75], ["4K 4:3", 4096, 3024, 75], ["4K 17:9", 4096, 2160, 110], ["3.8K 16:9", 3840, 2160, 110], ["6K 1.85:1", 6054, 3272, 60], ["4K 2.39:1", 4096, 1716, 110]];
const VENICE8K = [["FF 8.6K 3:2", 8640, 5760, 30], ["FF 8.6K 17:9", 8640, 4556, 48], ["FF 8.2K 17:9", 8192, 4320, 60], ["FF 8.2K 2.39:1", 8192, 3432, 72], ["FF 8.1K 16:9", 8100, 4556, 48], ["FF 7.6K 16:9", 7680, 4320, 60], ["S35 5.8K 6:5", 5792, 4854, 48], ["S35 5.8K 4:3", 5792, 4276, 60], ["S35 5.8K 17:9", 5792, 3056, 90], ["S35 5.5K 2.39:1", 5480, 2296, 120], ["S35 5.4K 16:9", 5434, 3056, 90]];
const BURANO = [["FF 8.6K 16:9", 8632, 4856, 30], ["FF 8.6K 17:9", 8632, 4552, 30], ["FFc 6K 16:9", 6052, 3404, 60], ["FFc 6K 17:9", 6052, 3192, 60], ["FF 5.8K 6:5", 5828, 4856, 30], ["FFc 3.8K 16:9", 3840, 2160, 120], ["S35 5.8K 16:9", 5760, 3240, 60], ["S35 5.8K 17:9", 5760, 3036, 60], ["S35 4.3K 4:3", 4256, 3192, 60], ["S35c 4K 17:9", 4096, 2160, 120], ["S35c 3.8K 16:9", 3840, 2160, 120], ["S35 1.9K 16:9", 1920, 1080, 240]];
const XAVC_I = (fps4k, fpsHd) => [{ n: "XAVC-I 4K", t: "M24", m: [m(DCI, fps4k, 297), m(UHD, fps4k, 297)] }, { n: "XAVC-I HD", t: "M24", m: [m(HD, fpsHd, 123)] }];
const XAVC_L = [{ n: "XAVC-L 4K", t: "Mfix", m: [m(UHD, 60, [[30, 128], [60, 186]])] }, { n: "XAVC-L HD", t: "Mfix", m: [m(HD, 60, [[60, 71]])] }];
const XAVC_S = (si, dci = si) => [...(si ? [{ n: "XAVC S-I 4K", t: "M24", m: [m(UHD, 60, 240), ...(dci ? [m(DCI, 60, 240)] : [])] }, { n: "XAVC S-I HD", t: "M24", m: [m(HD, 60, 89)] }] : []),
  ...(si ? [{ n: "XAVC HS 4K", t: "Mfix", m: [m(UHD, 120, [[30, 100], [60, 200], [120, 280]])] }] : []),
  { n: si ? "XAVC S 4K (4:2:2 10-bit)" : "XAVC S 4K", t: "Mfix", m: [m(UHD, si ? 120 : 30, si ? [[24, 100], [30, 140], [60, 200], [120, 280]] : [[30, 100]])] },
  { n: "XAVC S HD", t: "Mfix", m: [m(HD, si ? 120 : 60, [[60, 50], [120, 100]])] }];
/* Sony FX9, by Sony's operating manual and brochure: the 6K full-frame sensor's imager scan modes and what each records.
   FF 6K: DCI 4K, UHD, HD up to 30p · FFc 5K (full-frame crop) and S35 4K: up to 60p · FF 2K: HD up to 180p ·
   S35 2K: HD up to 120p · S16 2K (firmware 3): HD up to 180p. Rates: the effective ones behind Sony's recording-time table (QD-G128A) */
const FX9M = (sn, out, w, h, fps) => [`${sn} → ${out}`, w, h, fps];
const FX9_4KMODES = [["FF 6K", 30], ["FFc 5K", 60], ["S35 4K", 60]];
const FX9_4K = FX9_4KMODES.flatMap(([sn, f]) => [FX9M(sn, "DCI 4K", 4096, 2160, f), FX9M(sn, "UHD", 3840, 2160, f)]);
const FX9_UHD = FX9_4KMODES.map(([sn, f]) => FX9M(sn, "UHD", 3840, 2160, f));
const FX9_HD = (hs, cap) => [...FX9_4KMODES.map(([sn, f]) => FX9M(sn, "HD", 1920, 1080, Math.min(f, cap))),
  ...(hs ? [FX9M("FF 2K", "HD", 1920, 1080, Math.min(hs.ff, cap)), FX9M("S35 2K", "HD", 1920, 1080, Math.min(hs.s35, cap)), FX9M("S16 2K", "HD", 1920, 1080, Math.min(hs.s16, cap))] : [])];
const withV = (modes, v) => modes.map(x => [...x, v]);
const FX9 = [{ n: "XAVC-I 4K", t: "M24", m: withV(FX9_4K, 297) },
  { n: "XAVC-I HD", t: "Mfix", m: withV(FX9_HD({ ff: 180, s35: 120, s16: 180 }, 180), [[24, 123], [30, 152], [60, 280], [100, 467], [120, 560], [150, 700], [180, 840]]) },
  { n: "XAVC-L 4K", t: "Mfix", m: withV(FX9_UHD, [[30, 128], [60, 186]]) },
  { n: "XAVC-L HD 50", t: "Mfix", m: withV(FX9_HD({ ff: 120, s35: 120, s16: 120 }, 120), [[60, 71], [120, 142]]) },
  { n: "XAVC-L HD 35", t: "Mfix", m: withV(FX9_HD({ ff: 120, s35: 120, s16: 120 }, 120), [[60, 52], [120, 104]]) },
  { n: "XAVC-L HD 25", t: "Mfix", m: withV(FX9_HD(null, 30), [[30, 39]]) },
  { n: "MPEG HD422", t: "Mfix", m: withV(FX9_HD(null, 30), [[30, 73]]) }];
/* Sony FX5, by Sony's FX5 Help Guide (helpguide.sony.net/ilc/2630): the bit-rate table per project frame rate and quality.
   X-OCN: bits a pixel from Sony's rates for FF 5K 3:2 (4992 × 3328: LT 721, C1 537, C2 429 Mbps at 23.98p; LT 1,801 at 59.94p),
   the same for the other areas (the 16:9 and 17:9 heights worked out from the width).
   XAVC by imager mode: UHD from FF 5K / FFc 4.5K 16:9 (to 119.88p), DCI 4K from the 17:9 modes (S-I, to 59.94p), HD from FF 5K / S35 3.2K */
const FX5_XOCN = [["FF 5K 3:2 Open Gate", 4992, 3328, 60], ["FF 5K 17:9", 4992, 2640, 60], ["FF 5K 16:9", 4992, 2808, 60], ["FFc 3.8K 16:9", 3840, 2160, 60]];
const FX5_UHD = f => [FX9M("FF 5K 16:9", "UHD", 3840, 2160, f), FX9M("FFc 4.5K 16:9", "UHD", 3840, 2160, f)];
const FX5_DCI = [FX9M("FF 5K 17:9", "DCI 4K", 4096, 2160, 60), FX9M("FFc 4.5K 17:9", "DCI 4K", 4096, 2160, 60)];
const FX5_HD = f => [FX9M("FF 5K 16:9", "HD", 1920, 1080, f), FX9M("S35 3.2K 16:9", "HD", 1920, 1080, f)];
const FX5 = [...[["X-OCN LT", 1.81], ["X-OCN C1", 1.348], ["X-OCN C2", 1.077]].map(([n, v]) => ({ n, t: "bpp", v, m: FX5_XOCN })),
  { n: "XAVC S-I 4K (4:2:2 10-bit)", t: "M24", m: [...withV(FX5_DCI, 240), ...withV(FX5_UHD(60), 240)] },
  { n: "XAVC S-I HD (4:2:2 10-bit)", t: "M24", m: withV(FX5_HD(60), 89) },
  { n: "XAVC HS-L 422 4K High (4:2:2 10-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[24, 100], [60, 200], [120, 280]]) },
  { n: "XAVC HS-L 422 4K Mid / Low (4:2:2 10-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[24, 50], [60, 100], [120, 280]]) },
  { n: "XAVC HS-L 420 4K High (4:2:0 10-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[24, 100], [60, 150], [120, 200]]) },
  { n: "XAVC HS-L 420 4K Mid (4:2:0 10-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[24, 50], [60, 75], [120, 200]]) },
  { n: "XAVC HS-L 420 4K Low (4:2:0 10-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[24, 30], [60, 45], [120, 200]]) },
  { n: "XAVC S-L 422 4K (4:2:2 10-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[24, 100], [30, 140], [60, 200], [120, 280]]) },
  { n: "XAVC S-L 422 HD (4:2:2 10-bit)", t: "Mfix", m: withV(FX5_HD(60), [[999, 50]]) },
  { n: "XAVC S-L 420 4K High (4:2:0 8-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[30, 100], [60, 150], [120, 200]]) },
  { n: "XAVC S-L 420 4K Mid / Low (4:2:0 8-bit)", t: "Mfix", m: withV(FX5_UHD(120), [[30, 60], [60, 150], [120, 200]]) },
  { n: "XAVC S-L 420 HD (4:2:0 8-bit)", t: "Mfix", m: withV(FX5_HD(120), [[60, 50], [120, 100]]) }];
/* RED */
const KOMODO = [["6K 17:9", 6144, 3240, 40], ["6K 2.4:1", 6144, 2592, 50], ["6K 2:1", 6144, 3072, 40], ["6K 16:9", 5760, 3240, 40], ["5K 17:9", 5120, 2700, 48], ["4K 17:9", 4096, 2160, 60], ["4K 16:9", 3840, 2160, 60], ["2K 17:9", 2048, 1080, 120]];
const HELIUM = [["8K FF", 8192, 4320, 60], ["8K 2.4:1", 8192, 3456, 75], ["8K 16:9", 7680, 4320, 60], ["8K 6:5", 5184, 4320, 60], ["7K FF", 7168, 3780, 60], ["6K FF", 6144, 3240, 75], ["6K 2.4:1", 6144, 2592, 100], ["6K 16:9", 5760, 3240, 75], ["5K FF", 5120, 2700, 96], ["4K FF", 4096, 2160, 120], ["4K 16:9", 3840, 2160, 120]];
const DRAGON = [["6K FF", 6144, 3160, 75], ["6K 2.4:1", 6144, 2560, 100], ["6K 16:9", 5618, 3160, 75], ["6K 6:5", 3792, 3160, 75], ["5K FF", 5120, 2700, 96], ["5K 2.4:1", 5120, 2134, 120], ["4K FF", 4096, 2160, 120], ["4K 16:9", 3840, 2160, 120]];
const redQ = (qs, modes) => qs.map(([n, q]) => ({ n: "REDCODE " + n, t: "red", v: q, m: modes }));
/* Canon (Mbps at 25p) */
const crm = (rows) => ["LT", "ST", "HQ"].map((q, i) => ({ n: "Cinema RAW Light " + q, t: "M25", m: rows.filter(r => r[4][i]).map(r => [r[0], r[1], r[2], i === 2 && r[5] ? r[5] : r[3], r[4][i]]) })).filter(c => c.m.length);
const xfavc = (intra4k, intraHd, lgop4k, hevc) => [{ n: "XF-AVC Intra 4K", t: "M25", m: [m(DCI, 60, intra4k), m(UHD, 60, intra4k)] }, ...(intraHd ? [{ n: "XF-AVC Intra HD", t: "M25", m: [m(HD, 120, intraHd)] }] : []),
  ...(lgop4k ? [{ n: "XF-AVC Long GOP 4K", t: "Mfix", m: [m(DCI, 60, lgop4k), m(UHD, 60, lgop4k)] }] : []), ...(hevc ? [{ n: "XF-HEVC S 4K", t: "Mfix", m: [m(DCI, 60, hevc), m(UHD, 60, hevc)] }] : [])];
/* Blackmagic */
const PYX6K = [["Open Gate 3:2", 6048, 4032, 36], ["Anamorphic 6:5", 4832, 4032, 36], ["6K 16:9", 6048, 3408, 46], ["6K DCI 17:9", 6048, 3200, 48], ["6K 2.4:1", 6048, 2520, 60], ["Super 35 4:3", 4096, 3072, 50], ["4K 16:9", 4096, 2304, 60], ["4K DCI 17:9", 4096, 2160, 60], ["Super 16 16:9", 2112, 1184, 100], ["1080 HD 16:9", 1920, 1080, 120]];
const URSA12K = [["12K DCI", 12288, 6480, 60], ["12K 16:9", 11520, 6480, 60], ["12K 2.4:1", 12288, 5112, 75], ["12K anamorphic", 7680, 6408, 60], ["8K DCI", 8192, 4320, 110], ["8K 16:9", 7680, 4320, 110], ["8K 2.4:1", 8192, 3408, 140], ["8K anamorphic", 5120, 4272, 110], ["6K Super16", 6144, 3240, 120], ["4K Super16", 4096, 2160, 220], ["4K DCI", 4096, 2160, 110], ["4K 16:9", 3840, 2160, 110], ["4K 2.4:1", 4096, 1704, 140], ["4K anamorphic", 2560, 2136, 110]];
const PYX12K = [["12K 3:2 Open Gate", 12288, 8040, 40], ["12K 16:9", 12288, 6912, 50], ["12K 17:9", 12288, 6480, 50], ["12K 2.4:1", 12288, 5112, 50], ["12K 6:5", 9648, 8040, 40], ["9K 3:2", 9408, 6264, 40], ["9K 16:9", 8688, 4896, 50], ["9K 17:9", 9312, 4896, 50], ["9K 2.4:1", 9312, 3864, 50], ["9K 6:5", 7680, 6408, 40], ["8K 3:2 Open Gate", 8192, 5360, 100], ["8K 16:9", 8192, 4608, 100], ["8K 17:9", 8192, 4320, 100], ["8K 2.4:1", 8192, 3408, 100], ["8K 6:5", 6432, 5360, 100], ["4K 3:2 Open Gate", 4096, 2680, 100], ["4K 16:9", 4096, 2304, 100], ["4K 17:9", 4096, 2160, 100], ["4K 2.4:1", 4096, 1704, 100], ["4K 6:5", 3216, 2680, 100]];
const URSA46 = [["4.6K", 4608, 2592, 120], ["4.6K 2.4:1", 4608, 1920, 150], ["4K DCI", 4096, 2160, 150], ["UHD", 3840, 2160, 150], ["HD", 1920, 1080, 300]];
const POCKET4K = [["4K DCI", 4096, 2160, 60], ["4K 2.4:1", 4096, 1720, 75], ["UHD", 3840, 2160, 60], ["2.8K anamorphic", 2880, 2160, 80], ["2.6K 16:9", 2688, 1512, 120], ["HD", 1920, 1080, 120]];
const POCKET6K = [["6K", 6144, 3456, 50], ["6K 2.4:1", 6144, 2560, 60], ["5.7K 17:9", 5744, 3024, 60], ["4K DCI", 4096, 2160, 60], ["3.7K 6:5 anamorphic", 3728, 3104, 60], ["2.8K 17:9", 2880, 1512, 120], ["HD", 1920, 1080, 120]];
/* DJI Ronin 4D 6K: ProRes RAW at the middle of DJI's range */
const R4D = [["6K", 6008, 3168, 60], ["C4K", 4096, 2160, 120], ["2K", 2048, 1080, 120]];
/* Fujifilm (the makers' spec pages). ProRes at Fujifilm's own rates: the HD rate per pixel at every size (GFX100 II's table:
   8K 16:9 29.97p HQ 3520 Mbps). H.265: the bit rates the camera offers; it shows only those its mode allows */
const FUJI_PR = names => names.map(n => ({ n, t: "bpp", v: PR[n][0] }));
const fixM = mbps => [[999, mbps]];
const fujiH = (modes, list) => list.map(([n, mbps]) => ({ n, t: "Mfix", m: modes.map(x => [...x, fixM(mbps)]) }));
const ETERNA = [["8K 17:9", 8192, 4320, 24], ["8K 16:9", 7680, 4320, 30], ["8K 2.76:1", 8192, 2968, 24], ["6.3K 16:9", 6382, 3590, 30], ["5.8K 2.39:1", 5824, 2436, 30], ["5.4K 17:9", 5440, 2868, 30],
  ["4.8K 3:2", 4776, 3184, 24], ["4.8K 16:9", 4776, 2688, 30], ["4.6K 1.38:1", 4664, 3380, 24], ["4K 1.195:1", 4040, 3380, 24], ["4K DCI 17:9", 4096, 2160, 60], ["4K UHD 16:9", 3840, 2160, 60], ["4K 4:3", 3840, 2880, 48],
  ["2K 17:9", 2048, 1080, 60], ["HD 16:9", 1920, 1080, 60]];
const GFX100II = [["8K 16:9", 7680, 4320, 30], ["8K DCI 17:9", 8192, 4320, 24], ["8K 2.76:1 anamorphic", 8192, 2968, 24], ["5.8K 2.35:1", 5824, 2476, 30], ["5.4K 17:9", 5440, 2868, 30], ["4.8K 3:2", 4776, 3184, 24],
  ["4.8K 16:9", 4776, 2688, 30], ["4.6K 1.38:1 anamorphic", 4664, 3380, 24], ["4K DCI 17:9", 4096, 2160, 60], ["4K UHD 16:9", 3840, 2160, 60], ["2K 17:9", 2048, 1080, 120], ["HD 16:9", 1920, 1080, 120]];
const FUJI_H265 = cs => [["H.265 All-Intra 720 Mbps", 720], ["H.265 All-Intra 360 Mbps", 360], ["H.265 Long GOP 720 Mbps", 720], ["H.265 Long GOP 360 Mbps", 360], ["H.265 Long GOP 200 Mbps", 200], ["H.265 Long GOP 100 Mbps", 100], ["H.265 Long GOP 50 Mbps", 50]]
  .map(([n, v]) => [`${n} (${cs(n)})`, v]);
/* Panasonic. Each mode names its sensor area and the file it makes ("Super 35 → 4K DCI") */
const LX = (sn, out, w, h, fps) => [`${sn} → ${out}`, w, h, fps];
const at = (sn, list) => list.map(([out, w, h, fps]) => LX(sn, out, w, h, fps));
const K4 = sn => at(sn, [["4K DCI", 4096, 2160, 60], ["UHD", 3840, 2160, 60]]), K2 = (sn, f = 60) => at(sn, [["2K", 2048, 1080, f], ["HD", 1920, 1080, f]]);
const cap = (modes, f) => modes.map(x => [x[0], x[1], x[2], Math.min(x[3], f)]);
// VariCam: AVC-Intra 4K at Panasonic's recording-time table (256 GB expressP2: 4K422 90 min at 23.98, 73 min at 30; 4K-LT 64 min at 60; AVC-Intra422 130 min at 60)
const varicam = lt => [{ n: "AVC-Intra 4K422", t: "B", m: withV(K4("Super 35"), 1845000) }, { n: "AVC-Intra 4K-LT", t: "B", m: withV(K4("Super 35"), 1044000) }, { n: "AVC-Intra422 (2K / HD)", t: "B", m: withV(K2("Super 35"), 514000) },
  ...pr(["ProRes 4444", "ProRes 422 HQ"], at("Super 35", [["HD", 1920, 1080, 60]])), ...(lt ? [{ n: "AVC-LongG50", t: "Mfix", m: withV(at("Super 35", [["HD", 1920, 1080, 60]]), fixM(50)) }, { n: "AVC-LongG25", t: "Mfix", m: withV(at("Super 35", [["HD", 1920, 1080, 60]]), fixM(25)) }] : [])];
// EVA1 (Panasonic's EVA1 recording formats paper, ALL-I by the 2018 firmware): the 5.7K Super 35 sensor, scaled
const EVA1 = [{ n: "ALL-I 4K 400 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(cap(K4("Super 35 5.7K"), 30), fixM(400)) }, { n: "LongGOP 4K 150 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(cap(K4("Super 35 5.7K"), 30), fixM(150)) },
  { n: "LongGOP 4K (4:2:0 8-bit)", t: "Mfix", m: withV(K4("Super 35 5.7K"), [[30, 100], [60, 150]]) },
  { n: "ALL-I 2K / HD (4:2:2 10-bit)", t: "Mfix", m: withV(K2("Super 35 5.7K"), [[30, 100], [60, 200]]) }, { n: "LongGOP 2K / HD (4:2:2 10-bit)", t: "Mfix", m: withV(K2("Super 35 5.7K"), [[30, 50], [60, 100]]) }];
// LUMIX (Panasonic's spec sheets)
const S1H_4K = (f, ff = true) => [...(ff ? [LX("Full frame", "C4K", 4096, 2160, Math.min(f, 30)), LX("Full frame", "UHD", 3840, 2160, Math.min(f, 30))] : []), LX("Super 35", "C4K", 4096, 2160, f), LX("Super 35", "UHD", 3840, 2160, f), LX("Super 35 anamorphic 4:3", "4K-A", 3328, 2496, Math.min(f, 50))];
const S1H = [{ n: "H.265 6K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: [[...LX("Full frame 3:2", "6K", 5952, 3968, 24), fixM(200)]] },
  { n: "H.265 5.9K / 5.4K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: [[...LX("Full frame 16:9", "5.9K", 5888, 3312, 30), fixM(200)], [...LX("Full frame 3:2", "5.4K", 5376, 3584, 30), fixM(200)]] },
  { n: "H.264 ALL-I 4K 400 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(S1H_4K(30), fixM(400)) },
  { n: "H.264 LongGOP 4K 150 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(S1H_4K(30), fixM(150)) },
  { n: "H.265 4K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: withV(S1H_4K(60, false), fixM(200)) },
  { n: "H.264 LongGOP 4K (4:2:0 8-bit)", t: "Mfix", m: withV(S1H_4K(60).slice(0, 4), [[30, 100], [60, 150]]) },
  { n: "H.264 ALL-I HD 200 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(at("Full frame", [["HD", 1920, 1080, 60]]), fixM(200)) }, { n: "H.264 LongGOP HD 100 Mbps", t: "Mfix", m: withV(at("Full frame", [["HD", 1920, 1080, 60]]), fixM(100)) },
  { n: "H.265 HD high speed 150 Mbps (4:2:0 10-bit)", t: "Mfix", m: withV(at("Super 35", [["HD", 1920, 1080, 120]]), fixM(150)) }];
const MFT4K = (f, fd = f) => [LX("Four Thirds", "C4K", 4096, 2160, fd), LX("Four Thirds", "UHD", 3840, 2160, f), LX("Four Thirds anamorphic 4:3", "4K-A", 3328, 2496, f)];
const GH5S = [{ n: "ALL-I 4K 400 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(MFT4K(30, 24), fixM(400)) },
  { n: "LongGOP 4K 150 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(MFT4K(30), fixM(150)) },
  { n: "LongGOP 4K (4:2:0 8-bit)", t: "Mfix", m: withV(MFT4K(60), [[30, 100], [60, 150]]) },
  { n: "ALL-I HD 200 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(at("Four Thirds", [["HD", 1920, 1080, 60]]), fixM(200)) }, { n: "LongGOP HD 100 Mbps (4:2:2 10-bit)", t: "Mfix", m: withV(at("Four Thirds", [["HD", 1920, 1080, 60]]), fixM(100)) }];
const BGH1 = [...GH5S.slice(0, 2), { n: "H.265 4K 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: withV(MFT4K(60), fixM(200)) }, ...GH5S.slice(2)];
/* Sony, older (Sony's brochures): F55 / F5 XAVC as the FX9's (class 300 4K, class 100 HD), MPEG HD422, the F55's SR codec; F3 and FS700 their HD files */
const S35 = "Super 35", F5X = [{ n: "XAVC-I 4K", t: "M24", m: withV(K4(S35), 297) }, { n: "XAVC-I HD", t: "M24", m: withV(at(S35, [["HD", 1920, 1080, 180]]), 123) }, { n: "MPEG HD422 50 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(50)) }];
const F55 = [...F5X, { n: "SR-Lite 220 Mbps (4:2:2 10-bit)", t: "M24", m: withV(at(S35, [["HD", 1920, 1080, 30]]), 176) }, { n: "SR-SQ 440 Mbps (4:4:4 10-bit)", t: "M24", m: withV(at(S35, [["HD", 1920, 1080, 30]]), 352) }];
const F5 = F5X;
const F3 = [{ n: "XDCAM EX HQ 35 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30], ["720p", 1280, 720, 60]]), fixM(35)) }, { n: "XDCAM EX SP 25 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(25)) }];
const FS700 = [{ n: "AVCHD PS 28 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 60]]), fixM(28)) }, { n: "AVCHD FX 24 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(24)) }, { n: "AVCHD FH 17 Mbps", t: "Mfix", m: withV(at(S35, [["HD", 1920, 1080, 30]]), fixM(17)) }];
/* Blackmagic Micro Cinema Camera: HD to SD; ProRes, and CinemaDNG RAW 3:1 (12-bit over 3: calculated) */
const MICRO = [{ n: "CinemaDNG RAW 3:1", t: "bpp", v: 4, m: at("Super 16", [["HD", 1920, 1080, 30]]) }, ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT", "ProRes 422 Proxy"], at("Super 16", [["HD", 1920, 1080, 60]]))];
/* GoPro (GoPro's support articles). HERO9-11: the Standard / High / 10-bit H.265 (and H.264) bit rate per mode, as GoPro lists them.
   HERO12 / HERO13 / MISSION 1: GoPro gives a variable bit rate and only the camera's maximum (HERO12/13 120 Mbps; MISSION 1 Max 240,
   High up to 160); the rest is calculated from GoPro's own SD-card recording-time tables, scaled so the fullest mode = the stated maximum */
const GP_H264_9_10 = [{ n: "H.264 Standard", t: "Mfix", m: [["16:9 4K", 3840, 2160, 30, fixM(60)], ["16:9 2.7K", 2704, 1520, 60, fixM(60)], ["16:9 1080p", 1920, 1080, 120, [[60, 45], [120, 60]]]] },
  { n: "H.264 High", t: "Mfix", m: [["16:9 4K", 3840, 2160, 30, fixM(100)], ["16:9 2.7K", 2704, 1520, 60, fixM(100)], ["16:9 1080p", 1920, 1080, 120, [[60, 60], [120, 78]]]] }];
const GOPRO9 = [{ n: "H.265 Standard", t: "Mfix", m: [["16:9 5K", 5120, 2880, 30, fixM(60)], ["16:9 4K", 3840, 2160, 60, fixM(60)], ["16:9 2.7K", 2704, 1520, 120, fixM(60)], ["16:9 1080p", 1920, 1080, 240, [[120, 45], [240, 60]]],
    ["4:3 4K", 4000, 3000, 30, fixM(60)], ["4:3 2.7K", 2704, 2028, 60, fixM(60)], ["4:3 1440p", 1920, 1440, 120, [[60, 45], [120, 60]]]] },
  { n: "H.265 High", t: "Mfix", m: [["16:9 5K", 5120, 2880, 30, fixM(100)], ["16:9 4K", 3840, 2160, 60, fixM(100)], ["16:9 2.7K", 2704, 1520, 120, fixM(100)], ["16:9 1080p", 1920, 1080, 240, [[120, 60], [240, 78]]],
    ["4:3 4K", 4000, 3000, 30, fixM(100)], ["4:3 2.7K", 2704, 2028, 60, fixM(100)], ["4:3 1440p", 1920, 1440, 120, [[60, 60], [120, 78]]]] }, ...GP_H264_9_10];
const GOPRO10 = [{ n: "H.265 Standard", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, fixM(60)], ["16:9 4K", 3840, 2160, 120, fixM(60)], ["16:9 2.7K", 2704, 1520, 240, fixM(60)], ["16:9 1080p", 1920, 1080, 240, [[120, 45], [240, 60]]],
    ["4:3 5K", 5120, 3840, 30, fixM(60)], ["4:3 4K", 4000, 3000, 60, fixM(60)], ["4:3 2.7K", 2704, 2028, 120, fixM(60)]] },
  { n: "H.265 High", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, fixM(100)], ["16:9 4K", 3840, 2160, 120, fixM(100)], ["16:9 2.7K", 2704, 1520, 240, fixM(100)], ["16:9 1080p", 1920, 1080, 240, [[120, 60], [240, 78]]],
    ["4:3 5K", 5120, 3840, 30, fixM(100)], ["4:3 4K", 4000, 3000, 60, fixM(100)], ["4:3 2.7K", 2704, 2028, 120, fixM(100)]] }, ...GP_H264_9_10];
const gopro11 = mini => [{ n: "H.265 Standard (4:2:0 8-bit)", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, fixM(60)], ["16:9 4K", 3840, 2160, 120, [[30, 45], [120, 60]]], ["16:9 2.7K", 2704, 1520, 240, [[60, 45], [240, 60]]], ["16:9 1080p", 1920, 1080, 240, [[120, 45], [240, 60]]],
    ["4:3 5.3K", 5120, 3984, 30, fixM(60)], ["4:3 4K", 4000, 3000, 60, fixM(60)], ["4:3 2.7K", 2704, 2028, 120, fixM(60)], ["8:7 5.3K", 5312, 4648, 30, fixM(60)], ["8:7 4K", 3840, 3360, 60, fixM(60)]] },
  { n: "H.265 High (4:2:0 8-bit)", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, [[30, 100], [60, 120]]], ["16:9 4K", 3840, 2160, 120, [[60, 100], [120, 120]]], ["16:9 2.7K", 2704, 1520, 240, fixM(100)], ["16:9 1080p", 1920, 1080, 240, [[120, 60], [240, 78]]],
    ["4:3 5.3K", 5120, 3984, 30, fixM(120)], ["4:3 4K", 4000, 3000, 60, [[30, 100], [60, 120]]], ["4:3 2.7K", 2704, 2028, 120, fixM(100)], ["8:7 5.3K", 5312, 4648, 30, fixM(120)], ["8:7 4K", 3840, 3360, 60, fixM(120)]] },
  { n: "H.265 10-bit (4:2:0 10-bit)", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, fixM(120)], ["16:9 4K", 3840, 2160, mini ? 120 : 60, fixM(120)], ["8:7 5.3K", 5312, 4648, 30, fixM(120)], ["8:7 4K", 3840, 3360, 60, fixM(120)]] }];
const GOPRO12 = [{ n: "H.265 High", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, [[24, 99], [30, 117], [60, 119]]], ["16:9 4K", 3840, 2160, 120, [[24, 75], [30, 89], [60, 119], [120, 120]]], ["16:9 2.7K", 2704, 1520, 240, fixM(120)],
    ["16:9 1080p", 1920, 1080, 240, [[24, 36], [30, 41], [60, 66], [120, 92], [240, 115]]], ["4:3 2.7K", 2704, 2028, 120, [[60, 109], [120, 120]]], ["8:7 5.3K", 5312, 4648, 30, [[24, 99], [30, 117]]], ["8:7 4K", 3840, 3360, 60, [[24, 89], [30, 113], [60, 119]]]] },
  { n: "H.265 Standard", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, [[24, 51], [30, 56], [60, 62]]], ["16:9 4K", 3840, 2160, 120, [[24, 32], [30, 36], [60, 52], [120, 77]]], ["16:9 2.7K", 2704, 1520, 240, fixM(77)],
    ["16:9 1080p", 1920, 1080, 240, [[30, 22], [60, 33], [120, 49], [240, 63]]], ["4:3 2.7K", 2704, 2028, 120, [[60, 43], [120, 63]]], ["8:7 5.3K", 5312, 4648, 30, fixM(60)], ["8:7 4K", 3840, 3360, 60, [[24, 41], [30, 46], [60, 62]]]] }];
const GOPRO13 = [{ n: "H.265 High", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, [[30, 118], [60, 119]]], ["16:9 4K", 3840, 2160, 120, [[24, 74], [30, 89], [60, 119], [120, 120]]], ["4:3 2.7K", 2704, 2028, 120, fixM(120)],
    ["8:7 5.3K", 5312, 4648, 30, fixM(118)], ["8:7 4K", 3840, 3360, 60, [[24, 104], [30, 118], [60, 119]]]] },
  { n: "H.265 Standard", t: "Mfix", m: [["16:9 5.3K", 5312, 2988, 60, [[24, 50], [30, 55], [60, 61]]], ["16:9 4K", 3840, 2160, 120, [[24, 31], [30, 45], [60, 56], [120, 77]]], ["16:9 2.7K", 2704, 1520, 240, fixM(72)],
    ["16:9 1080p", 1920, 1080, 240, [[30, 21], [60, 32], [120, 48], [240, 66]]], ["4:3 2.7K", 2704, 2028, 120, fixM(62)], ["8:7 5.3K", 5312, 4648, 30, fixM(60)], ["8:7 4K", 3840, 3360, 60, [[24, 41], [30, 45], [60, 61]]]] }];
const M1_MAX = [["16:9 8K", 7680, 4320, 60], ["16:9 4K", 3840, 2160, 240], ["16:9 1080p (480p only)", 1920, 1080, 480], ["4:3 8K Open Gate", 7680, 5760, 30], ["4:3 4K", 4000, 3000, 120], ["4:3 1440p (480p only)", 1920, 1440, 480]];
const M1_ALL = [["16:9 8K", 7680, 4320, 60], ["16:9 4K", 3840, 2160, 240], ["16:9 1080p", 1920, 1080, 480], ["4:3 8K Open Gate", 7680, 5760, 30], ["4:3 4K", 4000, 3000, 120], ["4:3 1440p", 1920, 1440, 480]];
const MISSION1PRO = [{ n: "H.265 Max 240 Mbps", t: "Mfix", m: withV(M1_MAX, fixM(240)) }, { n: "H.265 High (up to 160 Mbps)", t: "Mfix", m: withV(M1_ALL, fixM(160)) },
  { n: "H.265 Standard", t: "Mfix", m: [[...M1_ALL[0], [[30, 87], [60, 107]]], [...M1_ALL[1], [[30, 48], [60, 60], [240, 80]]], [...M1_ALL[2], [[30, 25], [60, 34], [120, 51], [240, 69], [480, 80]]],
    [...M1_ALL[3], fixM(87)], [...M1_ALL[4], [[24, 44], [30, 48], [60, 60], [120, 80]]], [...M1_ALL[5], [[30, 25], [60, 40], [120, 56], [240, 74], [480, 80]]]] }];
/* DJI and Insta360 (the makers' spec pages): one maximum bit rate for the camera, used for every mode */
const maxRate = (n, mbps, modes) => [{ n, t: "Mfix", m: withV(modes, fixM(mbps)) }];
const INSTA_X5 = [["360 8K", 7680, 3840, 30], ["360 5.7K", 5760, 2880, 60], ["360 4K", 3840, 1920, 120], ["Single lens 4K", 3840, 2160, 60], ["Single lens 2.7K", 2720, 1536, 60], ["Single lens 1080p", 1920, 1080, 120]];
const INSTA_X4 = [["360 8K", 7680, 3840, 30], ["360 5.7K", 5760, 2880, 60], ["360 4K", 3840, 1920, 100], ["Single lens 4K", 3840, 2160, 60], ["Single lens 2.7K", 2720, 1536, 60], ["Single lens 1080p", 1920, 1080, 60]];
const INSTA_X3 = [["360 5.7K", 5760, 2880, 30], ["360 4K", 3840, 1920, 60], ["Single lens 4K", 3840, 2160, 30], ["Single lens 3.6K", 3584, 2016, 60], ["Single lens 2.7K", 2720, 1530, 60], ["Single lens 1080p", 1920, 1088, 60]];
const ACE_PRO2 = [["8K 16:9", 7680, 4320, 30], ["8K 2.35:1", 7680, 3272, 30], ["4K 4:3", 3840, 2880, 60], ["4K 16:9", 3840, 2160, 120], ["4K 2.35:1", 3840, 1632, 120], ["2.7K 4:3", 2688, 2016, 60], ["2.7K 16:9", 2688, 1520, 120], ["1440p 4:3", 1920, 1440, 60], ["1080p 16:9", 1920, 1080, 240]];
const ACE_PRO = [["8K 16:9", 7680, 4320, 24], ["8K 2.35:1", 7680, 3272, 24], ["4K 4:3", 4032, 3024, 60], ["4K 16:9", 3840, 2160, 120], ["2.7K 4:3", 2688, 2016, 60], ["2.7K 16:9", 2688, 1520, 120], ["1440p 4:3", 1920, 1440, 60], ["1080p 16:9", 1920, 1080, 240]];
const PRO2 = [["8K 3D", 7680, 7680, 30], ["8K 2D", 7680, 3840, 60], ["6K 2D / 3D", 6400, 6400, 60], ["4K 2D / 3D binning", 3840, 3840, 120]];
/* Sony a7 V and a7R V, by their Help Guides' Record Setting tables (helpguide.sony.net/ilc/2540, /ilc/2230). UHD and HD only (no DCI).
   Bands: 24 = 23.98p (NTSC only), 30 = 29.97/25p, 60 = 59.94/50p, 120 = 119.88/100p (the a7 V's 4K 120p; the a7R V's 4K stops at 60p) */
const A7_HS = f => [{ n: "XAVC HS 422 4K High (4:2:2 10-bit)", t: "Mfix", m: [m(UHD, f, [[24, 100], [60, 200], [120, 280]])] },
  { n: "XAVC HS 422 4K Low (4:2:2 10-bit)", t: "Mfix", m: [m(UHD, f, [[24, 50], [60, 100], [120, 280]])] },
  { n: "XAVC HS 420 4K High (4:2:0 10-bit)", t: "Mfix", m: [m(UHD, f, [[24, 100], [60, 150], [120, 200]])] },
  { n: "XAVC HS 420 4K Mid (4:2:0 10-bit)", t: "Mfix", m: [m(UHD, f, [[24, 50], [60, 75], [120, 200]])] },
  { n: "XAVC HS 420 4K Low (4:2:0 10-bit)", t: "Mfix", m: [m(UHD, f, [[24, 30], [60, 45], [120, 200]])] }];
const A7_S = f => [{ n: "XAVC S-I 4K (4:2:2 10-bit)", t: "M24", m: [m(UHD, 60, 240)] }, { n: "XAVC S-I HD (4:2:2 10-bit)", t: "M24", m: [m(HD, 60, 89)] },
  { n: "XAVC S 422 4K (4:2:2 10-bit)", t: "Mfix", m: [m(UHD, f, [[24, 100], [30, 140], [60, 200], [120, 280]])] },
  { n: "XAVC S 420 4K High (4:2:0 8-bit)", t: "Mfix", m: [m(UHD, f, [[30, 100], [60, 150], [120, 200]])] },
  { n: "XAVC S 420 4K Low (4:2:0 8-bit)", t: "Mfix", m: [m(UHD, f, [[30, 60], [60, 150], [120, 200]])] },
  { n: "XAVC S 422 HD (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, [[999, 50]])] },
  { n: "XAVC S 420 HD High (4:2:0 8-bit)", t: "Mfix", m: [m(HD, 120, [[60, 50], [120, 100]])] },
  { n: "XAVC S 420 HD Low (4:2:0 8-bit)", t: "Mfix", m: [m(HD, 120, [[30, 16], [60, 25], [120, 60]])] }];
/* Sony camcorders (Sony Japan's spec sheets and catalogs, the PXW-Z90's operating guide). Each quality is one bit rate (Mbps) at every
   frame rate; 1080 interlaced (59.94i / 50i) counts as 30 / 25 frames */
const HD720 = ["720p", 1280, 720], HD1440 = ["HD 1440", 1440, 1080], SD480 = ["SD 480i", 720, 480], SD486 = ["SD 486i", 720, 486], SD576 = ["SD 576i", 720, 576];
const mf = (n, mbps, modes) => ({ n, t: "Mfix", m: modes.map(x => [...x, [[999, mbps]]]) });
const XAVCL_HD = f => [mf("XAVC-L HD 50", 50, [m(HD, f), m(HD720, 60)]), mf("XAVC-L HD 35", 35, [m(HD, f)]), mf("XAVC-L HD 25", 25, [m(HD, 30)])];
const HD422_50 = (hd720 = true) => mf("MPEG HD422 50 Mbps", 50, [m(HD, 30), ...(hd720 ? [m(HD720, 60)] : [])]);
const HD420_35 = mf("MPEG HD420 HQ 35 Mbps", 35, [m(HD, 30), m(HD1440, 30), m(HD720, 60)]);
const IMX = r => r.map(x => mf(`MPEG IMX ${x} Mbps`, x, [m(SD486, 30), m(SD576, 25)]));
const DVCAM = mf("DVCAM 25 Mbps", 25, [m(SD480, 30), m(SD576, 25)]);
const XAVCL_4K = r => r.map(x => mf(`XAVC-L 4K ${x} Mbps`, x, [m(UHD, 30)]));
/* Fujifilm X series and GFX100S (fujifilm-x.com spec pages): H.265 / H.264 at each bit rate the camera offers, at the sizes it records it;
   the high-speed modes (X-H2S 4K 120p, FHD 240p) take only the higher rates. H.265 is 4:2:2 or 4:2:0 10-bit at the same rates */
const FX_4K = f => [["4K DCI 17:9", 4096, 2160, f], ["4K UHD 16:9", 3840, 2160, f]], FX_HD = [["2K 17:9", 2048, 1080, 60], ["HD 16:9", 1920, 1080, 60]];
const FX_4KHS = [["4K DCI 17:9 high speed", 4096, 2160, 120], ["4K UHD 16:9 high speed", 3840, 2160, 120]], FX_HDHS = [["2K 17:9 high speed", 2048, 1080, 240], ["HD 16:9 high speed", 1920, 1080, 240]];
const FX_62_32 = [["6.2K 3:2", 6240, 4160, 30]], FX_62_169 = [["6.2K 16:9", 6240, 3510, 30]], FX_HQ = [["4K DCI HQ 17:9", 4096, 2160, 30], ["4K UHD HQ 16:9", 3840, 2160, 30]];
/* rows [name, Mbps, modes] */
const fujiX = rows => rows.map(([n, v, modes]) => mf(n, v, modes));
const fujiXT = (six, hq) => { const a = [...six, ...hq, ...FX_4K(60), ...FX_HD], b = [...hq, ...FX_4K(60), ...FX_HD];
  return fujiX([["H.265 All-Intra 360 Mbps (4:2:2 10-bit)", 360, [...a, ...FX_HDHS]], ["H.265 Long GOP 360 Mbps (4:2:2 10-bit)", 360, [...a, ...FX_HDHS]], ["H.265 Long GOP 200 Mbps (4:2:2 10-bit)", 200, [...a, ...FX_HDHS]],
    ["H.265 Long GOP 100 Mbps (4:2:2 10-bit)", 100, a], ["H.265 Long GOP 50 Mbps (4:2:2 10-bit)", 50, a],
    ["H.264 All-Intra 360 Mbps (4:2:0 8-bit)", 360, [...b, ...FX_HDHS]], ["H.264 Long GOP 360 Mbps (4:2:0 8-bit)", 360, [...b, ...FX_HDHS]], ["H.264 Long GOP 200 Mbps (4:2:0 8-bit)", 200, [...b, ...FX_HDHS]],
    ["H.264 Long GOP 100 Mbps (4:2:0 8-bit)", 100, b], ["H.264 Long GOP 50 Mbps (4:2:0 8-bit)", 50, b]]); };
const XH2S_A = [...FX_62_32, ...FX_4K(60), ...FX_HD], XH2S_AHS = [...XH2S_A, ...FX_4KHS, ...FX_HDHS], XH2S_B = [...FX_4K(60), ...FX_HD];
const XH2S = [...FUJI_PR(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"]).map(x => ({ ...x, m: XH2S_A })),
  ...fujiX([["H.265 All-Intra 720 Mbps (4:2:2 10-bit)", 720, XH2S_AHS], ["H.265 All-Intra 360 Mbps (4:2:2 10-bit)", 360, XH2S_AHS],
    ["H.265 Long GOP 720 Mbps (4:2:2 10-bit)", 720, XH2S_AHS], ["H.265 Long GOP 360 Mbps (4:2:2 10-bit)", 360, XH2S_AHS], ["H.265 Long GOP 200 Mbps (4:2:2 10-bit)", 200, XH2S_AHS],
    ["H.265 Long GOP 100 Mbps (4:2:2 10-bit)", 100, XH2S_A], ["H.265 Long GOP 50 Mbps (4:2:2 10-bit)", 50, XH2S_A],
    ["H.264 All-Intra 360 Mbps (4:2:0 8-bit)", 360, [...XH2S_B, ...FX_HDHS]], ["H.264 Long GOP 360 Mbps (4:2:0 8-bit)", 360, [...XH2S_B, ...FX_HDHS]], ["H.264 Long GOP 200 Mbps (4:2:0 8-bit)", 200, [...XH2S_B, ...FX_HDHS]],
    ["H.264 Long GOP 100 Mbps (4:2:0 8-bit)", 100, XH2S_B], ["H.264 Long GOP 50 Mbps (4:2:0 8-bit)", 50, XH2S_B]])];
const GFX100S = fujiX([["All-Intra 400 Mbps", 400, FX_4K(30)], ["All-Intra 200 Mbps", 200, FX_HD], ["Long GOP 400 Mbps", 400, FX_4K(30)],
  ["Long GOP 200 Mbps", 200, [...FX_4K(30), ...FX_HD]], ["Long GOP 100 Mbps", 100, [...FX_4K(30), ...FX_HD]], ["Long GOP 50 Mbps", 50, FX_HD]]);
const XT30II = fujiX([["H.264 Long GOP 200 Mbps", 200, [...FX_4K(30), ...FX_HD, ["HD 16:9 high speed", 1920, 1080, 240]]], ["H.264 Long GOP 100 Mbps", 100, [...FX_4K(30), ...FX_HD]], ["H.264 Long GOP 50 Mbps", 50, FX_HD]]);
/* Panasonic LUMIX, newer (Panasonic's spec sheets on help.na.panasonic.com and the S5 / G9 operating instructions): every [Rec Quality]
   with its bit rate, by frame rate (Mfix bands). ProRes and ProRes RAW at Panasonic's own figures (Mbps at 23.98p, growing with the frame rate).
   Where a camera writes a format only to an external USB-SSD (S5IIX, G9II), the comment says so. Proxies and Slow & Quick left out */
const lxQ = (n, modes, v) => ({ n, t: "Mfix", m: withV(modes, v) });
const lxP = (n, rows) => ({ n, t: "M24", m: rows.map(([sn, out, w, h, f, v]) => [...LX(sn, out, w, h, f), v]) });
const LXB = { hevc4k: [[30, 150], [60, 200], [120, 300]], alli4k: [[30, 400], [60, 800]], lg4224k: [[30, 150], [60, 200]], lg4204k: [[30, 100], [60, 150]],
  allihd: [[60, 200], [120, 400], [240, 800]], lghd: [[60, 100], [120, 150], [240, 200]], hd8: [[30, 25], [60, 50]],
  mp4h265: [[30, 72], [60, 100]], mp4hd: [[24, 24], [30, 20], [60, 28]] };
// S1II: Full frame, APS-C (3.3K) and Pixel/Pixel (ProRes RAW) image areas
const S1M2_4K = f => [...at("Full frame", [["C4K", 4096, 2160, f], ["Cs4K 2.4:1", 4096, 1728, f], ["UHD", 3840, 2160, f]]), LX("APS-C", "3.3K 4:3", 3328, 2496, f)];
const S1M2_HD = f => at("Full frame", [["HD", 1920, 1080, f]]);
const S1M2 = [lxQ("H.265 6K / 5.9K / 5.8K / 5.1K / 4.8K LongGOP (4:2:0 10-bit)", [LX("Full frame 3:2", "6K", 5952, 3968, 30), LX("Full frame 2.4:1", "6K", 5952, 2512, 60), LX("Full frame 16:9", "5.9K", 5888, 3312, 60),
    LX("Full frame 17:9", "5.8K", 5760, 3040, 60), LX("Full frame 3:2", "5.1K", 5088, 3392, 60), LX("Full frame 4:3", "4.8K", 4800, 3600, 60)], [[30, 200], [60, 300]]),
  lxQ("H.265 4K LongGOP (4:2:0 10-bit)", S1M2_4K(120), LXB.hevc4k),
  lxQ("H.264 ALL-Intra 4K (4:2:2 10-bit)", S1M2_4K(60), LXB.alli4k),
  lxQ("H.264 ALL-Intra 4K 600 Mbps, 48p to 60p (4:2:2 10-bit)", S1M2_4K(60), fixM(600)),
  lxQ("H.264 LongGOP 4K (4:2:2 10-bit)", S1M2_4K(60), LXB.lg4224k),
  lxQ("H.264 LongGOP 4K (4:2:0 8-bit)", S1M2_4K(60).slice(0, 3), LXB.lg4204k),
  lxQ("H.264 ALL-Intra HD (4:2:2 10-bit)", S1M2_HD(240), LXB.allihd),
  lxQ("H.264 LongGOP HD (4:2:2 10-bit)", S1M2_HD(240), LXB.lghd),
  lxQ("H.265 LongGOP HD (4:2:0 10-bit)", S1M2_HD(240), LXB.lghd),
  lxQ("H.264 LongGOP HD (4:2:0 8-bit)", S1M2_HD(60), LXB.hd8),
  lxQ("MP4 H.265 4K (4:2:0 10-bit)", at("Full frame", [["UHD", 3840, 2160, 60]]), LXB.mp4h265),
  lxQ("MP4 H.264 4K 100 Mbps (4:2:0 8-bit)", at("Full frame", [["UHD", 3840, 2160, 30]]), fixM(100)),
  lxQ("MP4 H.264 HD (4:2:0 8-bit)", S1M2_HD(60), LXB.mp4hd),
  lxP("ProRes 422 HQ", [["Full frame", "5.8K", 5760, 3040, 30, 1500], ["Full frame", "4.8K", 4800, 3600, 30, 1500], ["Full frame", "C4K", 4096, 2160, 60, 778], ["Full frame", "Cs4K 2.4:1", 4096, 1728, 60, 622],
    ["Full frame", "UHD", 3840, 2160, 60, 729], ["APS-C", "3.3K 4:3", 3328, 2496, 60, 730], ["Full frame", "HD", 1920, 1080, 120, 181]]),
  lxP("ProRes 422", [["Full frame", "5.8K", 5760, 3040, 30, 1000], ["Full frame", "4.8K", 4800, 3600, 30, 1000], ["Full frame", "C4K", 4096, 2160, 60, 519], ["Full frame", "Cs4K 2.4:1", 4096, 1728, 60, 415],
    ["Full frame", "UHD", 3840, 2160, 60, 486], ["APS-C", "3.3K 4:3", 3328, 2496, 60, 487], ["Full frame", "HD", 1920, 1080, 120, 121]]),
  lxP("ProRes RAW HQ", [["Pixel/Pixel", "5.8K", 5760, 3040, 30, 3400], ["Pixel/Pixel", "C4K", 4096, 2160, 60, 1700]]),
  lxP("ProRes RAW", [["Pixel/Pixel", "5.8K", 5760, 3040, 30, 2200], ["Pixel/Pixel", "C4K", 4096, 2160, 60, 1100]])];
// S5IIX: full frame 4K to 30p, APS-C 4K to 60p. External USB-SSD only: ALL-Intra 800 Mbps, and ProRes at 5.8K / C4K / 3.3K (ProRes HD goes to the card)
const S5X_4K = [...at("Full frame", [["C4K", 4096, 2160, 30], ["UHD", 3840, 2160, 30]]), ...at("APS-C", [["C4K", 4096, 2160, 60], ["UHD", 3840, 2160, 60], ["3.3K 4:3", 3328, 2496, 50]])];
const S5X_HD = [...at("Full frame", [["HD", 1920, 1080, 120]]), ...at("APS-C", [["HD", 1920, 1080, 120]])];
const S5M2X = [lxQ("H.265 6K / 5.9K LongGOP 200 Mbps (4:2:0 10-bit)", [LX("Full frame 3:2", "6K", 5952, 3968, 30), LX("Full frame 17:9", "6K", 5952, 3136, 30), LX("Full frame 16:9", "5.9K", 5888, 3312, 30)], fixM(200)),
  lxQ("H.265 4K LongGOP (4:2:0 10-bit)", S5X_4K, LXB.lg4224k),
  lxQ("H.264 ALL-Intra 4K (4:2:2 10-bit)", S5X_4K, LXB.alli4k),
  lxQ("H.264 ALL-Intra 4K 600 Mbps, 48p to 60p (4:2:2 10-bit)", S5X_4K.slice(2), fixM(600)),
  lxQ("H.264 LongGOP 4K (4:2:2 10-bit)", S5X_4K, LXB.lg4224k),
  lxQ("H.264 ALL-Intra HD (4:2:2 10-bit)", S5X_HD, LXB.allihd),
  lxQ("H.264 LongGOP HD (4:2:2 10-bit)", S5X_HD, LXB.lghd),
  lxQ("H.265 LongGOP HD (4:2:0 10-bit)", S5X_HD, LXB.lghd),
  lxQ("MP4 H.265 4K (4:2:0 10-bit)", [LX("Full frame", "UHD", 3840, 2160, 30), LX("APS-C", "UHD", 3840, 2160, 60)], LXB.mp4h265),
  lxQ("MP4 H.264 4K 100 Mbps (4:2:0 8-bit)", at("Full frame", [["UHD", 3840, 2160, 30]]), fixM(100)),
  lxQ("MP4 H.264 HD (4:2:0 8-bit)", at("Full frame", [["HD", 1920, 1080, 60]]), LXB.mp4hd),
  lxP("ProRes 422 HQ", [["Full frame", "5.8K", 5776, 3056, 30, 1600], ["Full frame", "C4K", 4096, 2160, 30, 778], ["APS-C", "C4K", 4096, 2160, 60, 778], ["APS-C", "3.3K 4:3", 3328, 2496, 50, 730], ["Full frame", "HD", 1920, 1080, 60, 181]]),
  lxP("ProRes 422", [["Full frame", "5.8K", 5776, 3056, 30, 1000], ["Full frame", "C4K", 4096, 2160, 30, 519], ["APS-C", "C4K", 4096, 2160, 60, 519], ["APS-C", "3.3K 4:3", 3328, 2496, 50, 487], ["Full frame", "HD", 1920, 1080, 60, 121]])];
// S5 (operating instructions, firmware 2.3): 4K 60p / 50p only in APS-C; anamorphic 4K-A to 30p (59.94 Hz) / 50p (50 Hz)
const S5 = [lxQ("H.265 LongGOP 4K 200 Mbps (4:2:0 10-bit)", [LX("APS-C", "UHD", 3840, 2160, 60), LX("Anamorphic 4:3", "4K-A", 3328, 2496, 50)], fixM(200)),
  lxQ("H.264 LongGOP 4K 150 Mbps (4:2:2 10-bit)", [LX("Full frame", "UHD", 3840, 2160, 30), LX("Anamorphic 4:3", "4K-A", 3328, 2496, 30)], fixM(150)),
  lxQ("H.264 LongGOP 4K (4:2:0 8-bit)", [LX("Full frame", "UHD", 3840, 2160, 30), LX("APS-C", "UHD", 3840, 2160, 60), LX("Anamorphic 4:3", "4K-A", 3328, 2496, 50)], LXB.lg4204k),
  lxQ("H.264 LongGOP HD 100 Mbps (4:2:2 10-bit)", at("Full frame", [["HD", 1920, 1080, 60]]), fixM(100)),
  lxQ("H.264 LongGOP HD 100 Mbps (4:2:0 8-bit)", at("Full frame", [["HD", 1920, 1080, 60]]), fixM(100)),
  lxQ("MP4 H.265 4K (4:2:0 10-bit)", [LX("Full frame", "UHD", 3840, 2160, 30), LX("APS-C", "UHD", 3840, 2160, 60)], LXB.mp4h265),
  lxQ("MP4 H.264 4K 100 Mbps (4:2:0 8-bit)", at("Full frame", [["UHD", 3840, 2160, 30]]), fixM(100)),
  lxQ("MP4 H.264 HD (4:2:0 8-bit)", at("Full frame", [["HD", 1920, 1080, 60]]), LXB.mp4hd)];
// GH6 (spec sheet as published: ProRes in 5.7K only) and G9II (ProRes also C4K and HD; ALL-Intra 800 Mbps and ProRes 5.7K / C4K: external USB-SSD only)
const GH6_4K = f => at("Four Thirds", [["C4K", 4096, 2160, f], ["UHD", 3840, 2160, f]]), GH6_HD = f => at("Four Thirds", [["HD", 1920, 1080, f]]);
const GH6V = [{ n: "H.265 5.8K / 5.7K / 4.4K LongGOP (4:2:0 10-bit)", t: "Mfix", m: [[...LX("Four Thirds 4:3", "5.8K", 5760, 4320, 30), fixM(200)], [...LX("Four Thirds 17:9", "5.7K", 5728, 3024, 60), [[30, 200], [60, 300]]], [...LX("Four Thirds 4:3", "4.4K", 4352, 3264, 60), fixM(300)]] },
  lxQ("H.265 4K LongGOP (4:2:0 10-bit)", GH6_4K(120), LXB.hevc4k),
  lxQ("H.264 ALL-Intra 4K (4:2:2 10-bit)", GH6_4K(60), LXB.alli4k),
  lxQ("H.264 ALL-Intra 4K 600 Mbps, 48p to 60p (4:2:2 10-bit)", GH6_4K(60), fixM(600)),
  lxQ("H.264 LongGOP 4K (4:2:2 10-bit)", GH6_4K(60), LXB.lg4224k),
  lxQ("H.264 ALL-Intra HD (4:2:2 10-bit)", GH6_HD(240), LXB.allihd),
  lxQ("H.264 LongGOP HD (4:2:2 10-bit)", GH6_HD(240), LXB.lghd),
  lxQ("H.265 LongGOP HD (4:2:0 10-bit)", GH6_HD(240), LXB.lghd),
  lxQ("MP4 H.265 4K (4:2:0 10-bit)", at("Four Thirds", [["UHD", 3840, 2160, 60]]), LXB.mp4h265),
  lxQ("MP4 H.264 4K 100 Mbps (4:2:0 8-bit)", at("Four Thirds", [["UHD", 3840, 2160, 30]]), fixM(100)),
  lxQ("MP4 H.264 HD (4:2:0 8-bit)", GH6_HD(60), LXB.mp4hd)];
const GH6 = [...GH6V, lxP("ProRes 422 HQ", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 1500]]), lxP("ProRes 422", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 1000]])];
const G9M2 = [...GH6V, lxP("ProRes 422 HQ", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 1500], ["Four Thirds", "C4K", 4096, 2160, 60, 778], ["Four Thirds", "HD", 1920, 1080, 60, 181]]),
  lxP("ProRes 422", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 1000], ["Four Thirds", "C4K", 4096, 2160, 60, 519], ["Four Thirds", "HD", 1920, 1080, 60, 121]])];
// GH7 (Panasonic's DC-GH7 Complete Guide DVQP3109, [Rec Quality] pp. 142-155, firmware to 1.7: eww.pavc.panasonic.co.jp/dscoi/DC-GH7/pdf/DC-GH7_DVQP3109_full_eng.pdf): the GH6's lines, plus MOV 4:2:0 8-bit LongGOP,
// MP4 (Lite) 3.8K 4:3, ProRes 422 HQ / 422 in C4K and HD, and internal ProRes RAW HQ / RAW (5.7K full area to 30p, C4K Pixel/Pixel to 60p). SD: no MOV of 800 Mbps
// or more and no ProRes but HD (ProRes RAW and 5.7K / C4K ProRes go to CFexpress or a USB-SSD)
const GH7 = [...GH6V, lxQ("H.264 LongGOP 4K (4:2:0 8-bit)", GH6_4K(60), LXB.lg4204k), lxQ("H.264 LongGOP HD (4:2:0 8-bit)", GH6_HD(60), LXB.hd8),
  lxQ("MP4 (Lite) H.265 3.8K (4:2:0 10-bit)", at("Four Thirds 4:3", [["3.8K", 3840, 2880, 30]]), fixM(50)),
  lxP("ProRes 422 HQ", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 1500], ["Four Thirds", "C4K", 4096, 2160, 60, 778], ["Four Thirds", "HD", 1920, 1080, 60, 181]]),
  lxP("ProRes 422", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 1000], ["Four Thirds", "C4K", 4096, 2160, 60, 519], ["Four Thirds", "HD", 1920, 1080, 60, 121]]),
  lxP("ProRes RAW HQ", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 3300], ["Pixel/Pixel", "C4K", 4096, 2160, 60, 1700]]),
  lxP("ProRes RAW", [["Four Thirds 17:9", "5.7K", 5728, 3024, 30, 2200], ["Pixel/Pixel", "C4K", 4096, 2160, 60, 1100]])];
// GH5 II: H.265 4K at 60p / 50p only; anamorphic 6K-A H.265 to 30p
const GH5M2 = [{ n: "H.265 LongGOP 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: withV([...at("Four Thirds", [["C4K", 4096, 2160, 60], ["UHD", 3840, 2160, 60]]), LX("Four Thirds anamorphic 4:3", "6K-A", 4992, 3744, 30)], fixM(200)) },
  lxQ("H.264 ALL-Intra 4K 400 Mbps (4:2:2 10-bit)", MFT4K(30), fixM(400)),
  lxQ("H.264 LongGOP 4K 150 Mbps (4:2:2 10-bit)", MFT4K(30), fixM(150)),
  lxQ("H.264 LongGOP 4K (4:2:0 8-bit)", MFT4K(60), LXB.lg4204k),
  lxQ("H.264 ALL-Intra HD 200 Mbps (4:2:2 10-bit)", GH6_HD(60), fixM(200)),
  lxQ("H.264 LongGOP HD 100 Mbps (4:2:2 10-bit)", GH6_HD(60), fixM(100)),
  lxQ("H.264 LongGOP HD 100 Mbps (4:2:0 8-bit)", GH6_HD(60), fixM(100)),
  lxQ("MP4 H.265 4K (4:2:0 10-bit)", at("Four Thirds", [["UHD", 3840, 2160, 60]]), LXB.mp4h265),
  lxQ("MP4 H.264 4K 100 Mbps (4:2:0 8-bit)", at("Four Thirds", [["UHD", 3840, 2160, 30]]), fixM(100)),
  lxQ("MP4 H.264 HD (4:2:0 8-bit)", GH6_HD(60), LXB.mp4hd)];
// G9 (operating instructions: MP4 / AVCHD at launch; MOV and MP4 HEVC from firmware 2.0). UHD only, no C4K
const G9 = [lxQ("H.264 MP4 / MOV 4K (4:2:0 8-bit)", at("Four Thirds", [["UHD", 3840, 2160, 60]]), LXB.lg4204k),
  lxQ("MOV H.264 4K 150 Mbps (4:2:2 10-bit)", at("Four Thirds", [["UHD", 3840, 2160, 30]]), fixM(150)),
  lxQ("MOV H.264 HD 100 Mbps (4:2:2 10-bit)", GH6_HD(60), fixM(100)),
  lxQ("MOV H.264 HD 100 Mbps (4:2:0 8-bit)", GH6_HD(60), fixM(100)),
  lxQ("MP4 HEVC 4K 72 Mbps (4:2:0 10-bit)", at("Four Thirds", [["UHD", 3840, 2160, 30]]), fixM(72)),
  lxQ("MP4 H.264 HD (4:2:0 8-bit)", GH6_HD(60), [[30, 20], [60, 28]]),
  lxQ("AVCHD HD", GH6_HD(60), [[30, 24], [60, 28]])];
/* Panasonic camcorders (Panasonic's spec sheets and brochures). No sensor-area choice: the modes are the file sizes */
// AG-CX350 (brochure ag-cx350_cat_en_16): MOV HEVC / AVC, AVCHD, P2 MXF. AVC-Intra100 and AVC-LongG25 double at 59.94p / 50p (Panasonic's note)
const CX350 = [{ n: "HEVC LongGOP 4K (4:2:0 10-bit)", t: "Mfix", m: [m(UHD, 60, [[30, 150], [60, 200]])] }, { n: "HEVC LongGOP 100M 4K (4:2:0 10-bit)", t: "Mfix", m: [m(UHD, 60, fixM(100))] },
  { n: "422ALL-I 400M 4K (4:2:2 10-bit)", t: "Mfix", m: [m(UHD, 30, fixM(400))] }, { n: "422LongGOP 150M 4K (4:2:2 10-bit)", t: "Mfix", m: [m(UHD, 30, fixM(150))] },
  { n: "420LongGOP 4K (4:2:0 8-bit)", t: "Mfix", m: [m(UHD, 60, LXB.lg4204k)] },
  { n: "422ALL-I HD (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, [[30, 100], [60, 200]])] }, { n: "422LongGOP HD (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, [[30, 50], [60, 100]])] },
  { n: "AVCHD PH / PS", t: "Mfix", m: [m(HD, 60, [[24, 21], [60, 25]])] },
  { n: "P2 AVC-Intra422 / AVC-Intra200 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, fixM(200))] }, { n: "P2 AVC-Intra100 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, [[30, 100], [60, 200]])] },
  { n: "P2 AVC-LongG50 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 30, fixM(50))] }, { n: "P2 AVC-LongG25 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, [[30, 25], [60, 50]])] }];
// AG-UX180 and AG-DVX200 (their brochures' recording-format tables): 4:2:0 8-bit; DCI 4K at 24.00p only
const AGUX = [{ n: "LongGOP 4K 100 Mbps (4:2:0 8-bit)", t: "Mfix", m: [m(DCI, 24, fixM(100))] }, { n: "LongGOP UHD (4:2:0 8-bit)", t: "Mfix", m: [m(UHD, 60, LXB.lg4204k)] },
  { n: "ALL-Intra HD 200 Mbps (4:2:0 8-bit)", t: "Mfix", m: [m(HD, 60, fixM(200))] }, { n: "LongGOP HD (4:2:0 8-bit)", t: "Mfix", m: [m(HD, 60, [[30, 50], [60, 100]])] },
  { n: "AVCHD PH / PS", t: "Mfix", m: [m(HD, 60, [[24, 21], [60, 25]])] }, { n: "AVCHD HA 17 Mbps", t: "Mfix", m: [m(HD, 30, fixM(17))] }];
// AJ-PX270 (spec sheet): P2 AVC-ULTRA; the bit rate is the format's name, doubled at 1080/59.94p / 50p as Panasonic's AG-CX350 table gives it
const P720 = ["720p", 1280, 720];
const PX270 = [{ n: "AVC-Intra200 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 30, fixM(200)), m(P720, 60, fixM(200))] }, { n: "AVC-Intra100 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, [[30, 100], [60, 200]]), m(P720, 60, fixM(100))] },
  { n: "AVC-Intra50 (4:2:0 10-bit)", t: "Mfix", m: [m(["1080 (1440 wide)", 1440, 1080], 30, fixM(50)), m(["720 (960 wide)", 960, 720], 60, fixM(50))] },
  { n: "AVC-LongG50 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 30, fixM(50)), m(P720, 60, fixM(50))] }, { n: "AVC-LongG25 (4:2:2 10-bit)", t: "Mfix", m: [m(HD, 60, [[30, 25], [60, 50]]), m(P720, 60, fixM(25))] },
  { n: "AVC-LongG12 (4:2:0 8-bit)", t: "Mfix", m: [m(HD, 60, [[30, 12], [60, 24]]), m(P720, 60, fixM(12))] }];
// AG-HPX500 (brochure): P2 DVCPRO HD, 100 Mbps, 8-bit 4:2:2 (1080 recorded 1280 wide, 720 recorded 960 wide)
const HPX500 = [{ n: "DVCPRO HD 100 Mbps (4:2:2 8-bit)", t: "Mfix", m: [m(["1080", 1280, 1080], 30, fixM(100)), m(["720", 960, 720], 60, fixM(100))] }];
// AVCCAM (brochures): AG-AC160 and AG-HMC154 (50 Hz only), AG-3DA1 (one card per eye, PH on each)
const AC160 = [{ n: "AVCHD PH 21 Mbps", t: "Mfix", m: [m(HD, 30, fixM(21)), m(P720, 60, fixM(21))] }, { n: "AVCHD HA 17 Mbps", t: "Mfix", m: [m(HD, 30, fixM(17))] },
  { n: "AVCHD HE 6 Mbps", t: "Mfix", m: [m(["1440 x 1080", 1440, 1080], 30, fixM(6))] }, { n: "AVCHD PM 8 Mbps", t: "Mfix", m: [m(P720, 24, fixM(8))] }];
const HMC154 = [{ n: "AVCHD PH 21 Mbps", t: "Mfix", m: [m(HD, 25, fixM(21)), m(P720, 50, fixM(21))] }, { n: "AVCHD HA 17 Mbps", t: "Mfix", m: [m(HD, 25, fixM(17))] },
  { n: "AVCHD HG 13 Mbps", t: "Mfix", m: [m(HD, 25, fixM(13))] }, { n: "AVCHD HE 6 Mbps", t: "Mfix", m: [m(["1440 x 1080", 1440, 1080], 25, fixM(6))] }];
const DA1 = [{ n: "AVCHD PH 21 Mbps, each eye on its own card", t: "Mfix", m: [m(HD, 30, fixM(21)), m(P720, 60, fixM(21))] }];
// Consumer camcorders (help.na.panasonic.com spec pages): MP4 / iFrame (H.264 4:2:0 8-bit) and AVCHD
const AVCHD5 = [{ n: "AVCHD 1080/60p 28 Mbps", t: "Mfix", m: [m(HD, 60, fixM(28))] }, ...[["PH", 24], ["HA", 17], ["HG", 13], ["HE", 5]].map(([q, v]) => ({ n: `AVCHD ${q} ${v} Mbps`, t: "Mfix", m: [m(HD, 30, fixM(v))] }))];
const MP4HD = [{ n: "MP4 1080 28 Mbps", t: "Mfix", m: [m(HD, 60, fixM(28))] }, { n: "MP4 720 9 Mbps", t: "Mfix", m: [m(P720, 30, fixM(9))] }];
const IFRAME = [{ n: "iFrame 28 Mbps", t: "Mfix", m: [m(["960 x 540", 960, 540], 30, fixM(28))] }];
const PCAM4K = [{ n: "MP4 4K 72 Mbps", t: "Mfix", m: [m(UHD, 30, fixM(72))] }, { n: "MP4 1080 50 Mbps", t: "Mfix", m: [m(HD, 60, fixM(50))] }, ...MP4HD, ...AVCHD5];
const PCAMFHD = [{ n: "MP4 1080 50 Mbps", t: "Mfix", m: [m(HD, 60, fixM(50))] }, ...MP4HD, ...AVCHD5, ...IFRAME];
const TM900 = [{ n: "AVCHD 1080/60p 28 Mbps", t: "Mfix", m: [m(HD, 60, fixM(28))] }, ...[["HA", 17], ["HG", 13], ["HX", 9], ["HE", 5]].map(([q, v]) => ({ n: `AVCHD ${q} ${v} Mbps`, t: "Mfix", m: [m(HD, 30, fixM(v))] })), ...IFRAME];
// AW-UE70 PTZ (spec sheet): MP4 to its microSD card
const UE70 = [{ n: "MP4 4K 72 Mbps", t: "Mfix", m: [m(UHD, 30, fixM(72))] }, { n: "MP4 1080 28 Mbps", t: "Mfix", m: [m(HD, 60, fixM(28))] },
  { n: "MP4 1080 15 Mbps", t: "Mfix", m: [m(HD, 30, fixM(15))] }, { n: "MP4 720 15 Mbps", t: "Mfix", m: [m(P720, 60, fixM(15))] }];
/* AG's cameras (19.12), by the bit-rate table Ofir gave: the formats and Mbps he listed. The HC-VX981 and HC-VXF1 are Panasonic
   4K camcorders of the HC-WXF1 line: its profile (pcam4k) starts at the 72 Mbps 4K his table gives. The PV-500 button camera has no
   published bit rate: 160 minutes of 1080p on a 16 GB card, about 13.3 Mbps */
const EOS5D4 = [mf("MOV Motion JPEG 4K 500 Mbps (4:2:2 8-bit)", 500, [m(DCI, 30)]), mf("MOV ALL-I 1080 180 Mbps", 180, [m(HD, 60)]),
  { n: "MP4 IPB 1080", t: "Mfix", m: [m(HD, 60, [[30, 30], [60, 60]])] }];
const C100II = [{ n: "MP4 1080 35 Mbps", t: "Mfix", m: [m(HD, 60, fixM(35))] }, mf("MP4 1080 24 Mbps", 24, [m(HD, 30)]), mf("MP4 1080 17 Mbps", 17, [m(HD, 30)]),
  { n: "AVCHD 1080 28 Mbps", t: "Mfix", m: [m(HD, 60, fixM(28))] }, mf("AVCHD 1080 24 Mbps", 24, [m(HD, 30)]), mf("AVCHD 1080 17 Mbps", 17, [m(HD, 30)])];
const CX10 = [{ n: "HEVC LongGOP UHD 200 Mbps (4:2:0 10-bit)", t: "Mfix", m: [m(UHD, 60, fixM(200))] }];
const HCV800 = [{ n: "MP4 1080 50 Mbps", t: "Mfix", m: [m(HD, 60, fixM(50))] }, { n: "AVCHD 1080/50p 28 Mbps", t: "Mfix", m: [m(HD, 60, fixM(28))] },
  mf("AVCHD PH 24 Mbps", 24, [m(HD, 30)]), mf("AVCHD HA 17 Mbps", 17, [m(HD, 30)])];
const HS300 = [mf("AVCHD HA 17 Mbps", 17, [m(HD, 30)])];
const X920 = [{ n: "AVCHD / MP4 1080/60p 28 Mbps", t: "Mfix", m: [m(HD, 60, fixM(28))] }];
const XR520 = [mf("AVCHD FH 16 Mbps", 16, [m(HD, 30)]), mf("AVCHD HQ 9 Mbps", 9, [m(HD1440, 30)]), mf("AVCHD SP 7 Mbps", 7, [m(HD1440, 30)]), mf("AVCHD LP 5 Mbps", 5, [m(HD1440, 30)])];
const OSMO1 = maxRate("H.264 (max 60 Mbps)", 60, [["4K UHD", 3840, 2160, 30], ["FHD", 1920, 1080, 120]]);
const PV500 = maxRate("H.264 (about 13.3 Mbps)", 13.3, [["1080p", 1920, 1080, 30]]);
const mfx = (n, modes, v) => ({ n, t: "Mfix", m: withV(modes, v) });
/* Canon EOS C50, by Canon's EOS C50 Advanced User Guide (VIDEO edition), the bit-rate tables per frame rate.
   Cinema RAW Light: Mbps at 25P. XF-AVC (MXF) and XF-AVC S (MP4) share their YCC422 10-bit rates.
   XF-AVC Intra 4K comes in three rates, named here by their 59.94P / 29.97P / 23.98P figures. Slow & Fast records at the
   project frame rate, so the modes stop at 60 */
const C50_4K = [...at("Full frame", [["4K DCI", 4096, 2160, 60], ["UHD", 3840, 2160, 60]]), ...at("Super 35", [["4K DCI", 4096, 2160, 60], ["UHD", 3840, 2160, 60]])];
const C50_HD = [...at("Full frame", [["2K", 2048, 1080, 60], ["HD", 1920, 1080, 60]]), ...at("Super 35", [["2K", 2048, 1080, 60], ["HD", 1920, 1080, 60]]), ...at("Super 16", [["2K", 2048, 1080, 60], ["HD", 1920, 1080, 60]])];
const C50_7K = [LX("Full frame 3:2", "7K", 6912, 4608, 30)];
const C50 = [...crm([["FF 3:2 7K", 6960, 4640, 30, [976, 1510, 0]], ["FF 7K", 6960, 3672, 60, [773, 1190, 2420], 30], ["S35 5K", 5036, 2656, 60, [406, 624, 1270], 30], ["S16 2.5K", 2524, 1332, 60, [103, 158, 321]]]),
  mfx("XF-AVC Intra 4K 1200/600/480 Mbps (4:2:2 10-bit)", C50_4K, [[24, 480], [25, 500], [30, 600], [50, 1000], [60, 1200]]),
  mfx("XF-AVC Intra 4K 900/450/360 Mbps (4:2:2 10-bit)", C50_4K, [[24, 360], [25, 375], [30, 450], [50, 750], [60, 900]]),
  mfx("XF-AVC Intra 4K 600/300/240 Mbps (4:2:2 10-bit)", C50_4K, [[24, 240], [25, 250], [30, 300], [50, 500], [60, 600]]),
  mfx("XF-AVC Long GOP 4K (4:2:2 10-bit)", C50_4K, [[30, 150], [60, 250]]),
  mfx("XF-AVC Intra 2K / HD (4:2:2 10-bit)", C50_HD, [[24, 120], [25, 125], [30, 150], [50, 250], [60, 300]]),
  mfx("XF-AVC Long GOP 2K / HD (4:2:2 10-bit)", C50_HD, [[999, 50]]),
  mfx("XF-HEVC S Intra 7K 1730 Mbps, 24P only (4:2:2 10-bit)", [LX("Full frame 3:2", "7K", 6912, 4608, 24)], [[999, 1730]]),
  mfx("XF-HEVC S Intra 7K 1620/1350/1300 Mbps (4:2:2 10-bit)", C50_7K, [[24, 1300], [25, 1350], [30, 1620]]),
  mfx("XF-HEVC S Intra 7K 1080/900/864 Mbps (4:2:2 10-bit)", C50_7K, [[24, 864], [25, 900], [30, 1080]]),
  mfx("XF-HEVC S Long GOP 7K (4:2:2 10-bit)", C50_7K, [[999, 486]]),
  mfx("XF-HEVC S Long GOP 4K (4:2:2 10-bit)", C50_4K, [[30, 135], [60, 225]]),
  mfx("XF-HEVC S Long GOP 2K / HD (4:2:2 10-bit)", C50_HD, [[999, 50]]),
  mfx("XF-HEVC S Long GOP 7K (4:2:0 10-bit)", C50_7K, [[999, 360]]),
  mfx("XF-HEVC S Long GOP 4K (4:2:0 10-bit)", C50_4K, [[30, 100], [60, 150]]),
  mfx("XF-HEVC S Long GOP 2K / HD (4:2:0 10-bit)", C50_HD, [[999, 35]]),
  mfx("XF-AVC S Long GOP 4K (4:2:0 8-bit)", C50_4K, [[30, 100], [60, 150]]),
  mfx("XF-AVC S Long GOP 2K / HD (4:2:0 8-bit)", C50_HD, [[999, 35]])];
/* Canon EOS C300 Mark III, by Canon's spec sheet (canon.jp): Cinema RAW Light 1 Gbps at 4K (Super 35), 250 Mbps at 2K (Super 16 crop),
   at every frame rate; XF-AVC fixed rates by frame-rate band. Slow & Fast (4K to 120, 2K to 180) records at the project frame rate */
const C3_4K = at("Super 35", [["4K DCI", 4096, 2160, 60], ["UHD", 3840, 2160, 60]]);
const C3_HD = [...at("Super 35", [["2K", 2048, 1080, 60], ["HD", 1920, 1080, 60]]), ...at("Super 16", [["2K", 2048, 1080, 60], ["HD", 1920, 1080, 60]])];
const C300III = [mfx("Cinema RAW Light", [["S35 4K", 4096, 2160, 60]], [[999, 1000]]), mfx("Cinema RAW Light 2K", [["S16 2K", 2048, 1080, 60]], [[999, 250]]),
  mfx("XF-AVC Intra 4K (4:2:2 10-bit)", C3_4K, [[30, 410], [60, 810]]), mfx("XF-AVC Intra 2K / HD (4:2:2 10-bit)", C3_HD, [[30, 160], [60, 310]]),
  mfx("XF-AVC Long GOP 4K (4:2:2 10-bit)", C3_4K, [[30, 160], [60, 260]]), mfx("XF-AVC Long GOP 2K / HD (4:2:2 10-bit)", C3_HD, [[999, 50]])];
/* Canon EOS R5, by Canon's EOS R5 manual (Specifications: movie bit rate). Canon Log / HDR PQ off: 4:2:0 8-bit; on: 4:2:2 10-bit.
   4K Fine is read from the 8K sensor area (to 30p); 4K to 120p is ALL-I only */
const R5_8K = [["8K DCI", 8192, 4320, 30], ["8K UHD", 7680, 4320, 30]];
const R5_4K = f => [LX("Full frame 8K", "4K DCI Fine", 4096, 2160, 30), LX("Full frame 8K", "UHD Fine", 3840, 2160, 30), LX("Full frame", "4K DCI", 4096, 2160, f), LX("Full frame", "UHD", 3840, 2160, f)];
const R5_HD = f => [LX("Full frame", "HD", 1920, 1080, f)];
const R5 = [mfx("RAW 8K", [R5_8K[0]], [[999, 2600]]), mfx("RAW (Light) 8K", [R5_8K[0]], [[24, 1350], [30, 1700]]),
  ...[["", "4:2:0 8-bit", [470, 230], [[30, 470], [60, 940], [120, 1880]], [[30, 120], [60, 230]], [[30, 60], [60, 120]], [[30, 90], [60, 180], [120, 360]], [[30, 30], [60, 60]], [[30, 12], [60, 35]]],
    [" Canon Log / HDR PQ", "4:2:2 10-bit", [680, 340], [[30, 470], [60, 1000], [120, 1880]], [[30, 170], [60, 340]], [[30, 85], [60, 170]], [[30, 135], [60, 230], [120, 470]], [[30, 45], [60, 90]], [[30, 28], [60, 50]]]]
    .flatMap(([lg, cs, k8, ai4, ipb4, lt4, aiHd, ipbHd, ltHd]) => [
      mfx(`ALL-I 8K${lg} (${cs})`, R5_8K, [[999, 1300]]), mfx(`IPB 8K${lg} (${cs})`, R5_8K, [[999, k8[0]]]), mfx(`IPB (Light) 8K${lg} (${cs})`, R5_8K, [[999, k8[1]]]),
      mfx(`ALL-I 4K${lg} (${cs})`, R5_4K(120), ai4), mfx(`IPB 4K${lg} (${cs})`, R5_4K(60), ipb4), mfx(`IPB (Light) 4K${lg} (${cs})`, R5_4K(60), lt4),
      mfx(`ALL-I HD${lg} (${cs})`, R5_HD(120), aiHd), mfx(`IPB HD${lg} (${cs})`, R5_HD(60), ipbHd), mfx(`IPB (Light) HD${lg} (${cs})`, R5_HD(60), ltHd)])];
/* Canon EOS R5 Mark II, by Canon's EOS R5 Mark II manual (Specifications: video bit rate per frame rate).
   4K / 2K / HD Fine to 59.94p (4K Fine to 29.97p), Normal to 119.88p (4K) and 239.76p (2K / HD); 8K High Quality Intra at 24p only */
const R52_8K = f => [LX("Full frame", "8K DCI", 8192, 4320, f), LX("Full frame", "8K UHD", 7680, 4320, f)];
const R52_4K = (f, fine = 30) => [LX("Full frame", "4K DCI Fine", 4096, 2160, fine), LX("Full frame", "UHD Fine", 3840, 2160, fine), LX("Full frame", "4K DCI", 4096, 2160, f), LX("Full frame", "UHD", 3840, 2160, f)];
const R52_HD = [LX("Full frame", "2K DCI Fine", 2048, 1080, 60), LX("Full frame", "HD Fine", 1920, 1080, 60), LX("Full frame", "2K DCI", 2048, 1080, 240), LX("Full frame", "HD", 1920, 1080, 240)];
const R5II = [mfx("RAW (Standard) 8K", [["RAW 8K", 8192, 4320, 30]], [[999, 2600]]), mfx("RAW (Light) 8K", [["RAW 8K", 8192, 4320, 60]], [[24, 1340], [25, 1400], [30, 1670], [60, 2600]]),
  mfx("RAW (Standard) 4K SRAW", [["SRAW 4K", 4096, 2160, 60]], [[23.98, 740], [24, 750], [25, 780], [30, 930], [50, 1550], [60, 1860]]),
  mfx("RAW (Light) 4K SRAW", [["SRAW 4K", 4096, 2160, 60]], [[24, 330], [25, 350], [30, 420], [50, 700], [60, 840]]),
  mfx("XF-HEVC S High Quality Intra 8K (4:2:2 10-bit)", R52_8K(24), [[999, 1920]]),
  mfx("XF-HEVC S Standard Intra 8K (4:2:2 10-bit)", R52_8K(30), [[24, 1440], [25, 1500], [30, 1800]]),
  mfx("XF-HEVC S Light Intra 8K (4:2:2 10-bit)", R52_8K(30), [[24, 960], [25, 1000], [30, 1200]]),
  mfx("XF-HEVC S Standard Long GOP 8K (4:2:2 10-bit)", R52_8K(30), [[999, 540]]),
  mfx("XF-HEVC S Standard Long GOP 8K (4:2:0 10-bit)", R52_8K(30), [[999, 400]]),
  mfx("XF-AVC S High Quality Intra 4K (4:2:2 10-bit)", R52_4K(60), [[24, 480], [25, 500], [30, 600], [50, 1000], [60, 1200]]),
  mfx("XF-AVC S Standard Intra 4K (4:2:2 10-bit)", R52_4K(120), [[24, 360], [25, 375], [30, 450], [50, 750], [60, 900], [100, 1500], [120, 1800]]),
  mfx("XF-AVC S Light Intra 4K (4:2:2 10-bit)", R52_4K(120), [[24, 240], [25, 250], [30, 300], [50, 500], [60, 600], [100, 1000], [120, 1200]]),
  mfx("XF-AVC S Standard Long GOP 4K (4:2:2 10-bit)", R52_4K(120), [[30, 150], [60, 250], [120, 500]]),
  mfx("XF-HEVC S Standard Long GOP 4K (4:2:2 10-bit)", R52_4K(120), [[30, 135], [60, 225], [120, 450]]),
  mfx("XF-HEVC S Standard Long GOP 4K (4:2:0 10-bit)", R52_4K(120), [[30, 100], [60, 150], [120, 300]]),
  mfx("XF-AVC S Standard Long GOP 4K (4:2:0 8-bit)", R52_4K(120), [[30, 100], [60, 150], [120, 300]]),
  mfx("XF-AVC S Standard Intra 2K / HD (4:2:2 10-bit)", R52_HD, [[24, 120], [25, 125], [30, 150], [50, 250], [60, 300], [100, 500], [120, 600], [200, 1000], [240, 1200]]),
  mfx("XF-AVC S Standard Long GOP 2K / HD (4:2:2 10-bit)", R52_HD, [[60, 50], [120, 100], [240, 200]]),
  mfx("XF-HEVC S Standard Long GOP 2K / HD (4:2:2 10-bit)", R52_HD, [[60, 50], [120, 100], [240, 200]]),
  mfx("XF-HEVC S Standard Long GOP 2K / HD (4:2:0 10-bit)", R52_HD, [[60, 35], [120, 70], [240, 140]]),
  mfx("XF-AVC S Standard Long GOP 2K / HD (4:2:0 8-bit)", R52_HD, [[60, 35], [120, 70], [240, 140]])];
/* Canon EOS R6 Mark II, R8, R7, R10, R50 (Canon's manuals, Specifications: movie bit rate). IPB only (ALL-I is for time-lapse).
   Canon Log / HDR PQ off: 4:2:0 8-bit; on (Canon Log on the R6 II, R8, R7): 4:2:2 10-bit; R10 / R50 HDR PQ: 10-bit (sampling not stated) */
const CIPB = (modes4k, modesHd, hd, tag = ["", " Canon Log / HDR PQ"], cs = ["4:2:0 8-bit", "4:2:2 10-bit"]) => [
  [[[30, 120], [60, 230]], [[30, 60], [60, 120]], [[30, 30], [60, 60], [120, 120], [180, 180]], [[30, 12], [60, 35], [120, 70], [180, 105]]],
  [[[30, 170], [60, 340]], [[30, 85], [60, 170]], [[30, 45], [60, 90], [120, 180], [180, 270]], [[30, 28], [60, 50], [120, 100], [180, 150]]]]
  .flatMap(([s4, l4, sHd, lHd], i) => [mfx(`IPB (Standard) 4K${tag[i]} (${cs[i]})`, modes4k, s4), mfx(`IPB (Light) 4K${tag[i]} (${cs[i]})`, modes4k, l4),
    mfx(`IPB (Standard) HD${tag[i]} (${cs[i]})`, modesHd, sHd.filter(b => b[0] <= hd)), mfx(`IPB (Light) HD${tag[i]} (${cs[i]})`, modesHd, lHd.filter(b => b[0] <= hd))]);
const R6II = CIPB([LX("Full frame", "UHD", 3840, 2160, 60), LX("Crop", "UHD", 3840, 2160, 60)], [LX("Full frame", "HD", 1920, 1080, 180), LX("Crop", "HD", 1920, 1080, 60)], 180);
const R7 = CIPB([LX("APS-C 7K", "UHD Fine", 3840, 2160, 30), LX("APS-C", "UHD", 3840, 2160, 60), LX("Crop", "UHD", 3840, 2160, 60)], [LX("APS-C", "HD", 1920, 1080, 120)], 120);
const R10 = CIPB([LX("APS-C", "UHD", 3840, 2160, 30), LX("Crop", "UHD", 3840, 2160, 60)], [LX("APS-C", "HD", 1920, 1080, 120)], 120, ["", " HDR PQ"], ["4:2:0 8-bit", "10-bit"]);
const R50 = CIPB([LX("APS-C", "UHD", 3840, 2160, 30)], [LX("APS-C", "HD", 1920, 1080, 120)], 120, ["", " HDR PQ"], ["4:2:0 8-bit", "10-bit"]);
/* Canon EOS R50 V, by Canon's manual: XF-HEVC S / XF-AVC S, Standard Long GOP. 4K to 29.97p (full width), 4K Crop to 59.94p, HD to 119.88p */
const R50V_4K = [LX("APS-C", "UHD", 3840, 2160, 30), LX("Crop", "UHD", 3840, 2160, 60)], R50V_HD = [LX("APS-C", "HD", 1920, 1080, 120)];
const R50V = [mfx("XF-HEVC S Long GOP 4K (4:2:2 10-bit)", R50V_4K, [[30, 135], [60, 225]]), mfx("XF-HEVC S Long GOP 4K (4:2:0 10-bit)", R50V_4K, [[30, 100], [60, 150]]),
  mfx("XF-AVC S Long GOP 4K (4:2:2 10-bit)", R50V_4K, [[30, 150], [60, 250]]), mfx("XF-AVC S Long GOP 4K (4:2:0 8-bit)", R50V_4K, [[30, 100], [60, 150]]),
  mfx("XF-HEVC S Long GOP HD (4:2:2 10-bit)", R50V_HD, [[60, 50], [120, 100]]), mfx("XF-HEVC S Long GOP HD (4:2:0 10-bit)", R50V_HD, [[60, 35], [120, 70]]),
  mfx("XF-AVC S Long GOP HD (4:2:2 10-bit)", R50V_HD, [[60, 50], [120, 100]]), mfx("XF-AVC S Long GOP HD (4:2:0 8-bit)", R50V_HD, [[60, 35], [120, 70]])];
/* Canon EOS 5D Mark II and EOS 7D (the "D7 PL-Mount" at Utopia: a 7D with a PL mount), H.264 MOV to CF cards.
   Canon gives 330 MB/min for Full HD and 720p, 165 MB/min for 640 x 480: 44 and 22 Mbps */
const EOS5D2 = [mfx("H.264 MOV Full HD", [["Full HD", 1920, 1080, 30]], [[999, 44]]), mfx("H.264 MOV SD", [["SD 640 x 480", 640, 480, 30]], [[999, 22]])];
/* Canon EOS 5D Mark III (its instruction manual, file size per minute): ALL-I 685 MB/min and IPB 235 MB/min at 1080 30/25/24p,
   ALL-I 610 and IPB 205 MB/min at 720 60/50p */
const EOS5D3 = [mfx("H.264 MOV ALL-I Full HD", [["Full HD", 1920, 1080, 30]], [[999, 91.3]]), mfx("H.264 MOV IPB Full HD", [["Full HD", 1920, 1080, 30]], [[999, 31.3]]),
  mfx("H.264 MOV ALL-I HD 720p", [["HD 720p", 1280, 720, 60]], [[999, 81.3]]), mfx("H.264 MOV IPB HD 720p", [["HD 720p", 1280, 720, 60]], [[999, 27.3]])];
const EOS7D = [mfx("H.264 MOV Full HD", [["Full HD", 1920, 1080, 30]], [[999, 44]]), mfx("H.264 MOV HD 720p", [["HD 720p", 1280, 720, 60]], [[999, 44]]), mfx("H.264 MOV SD", [["SD 640 x 480", 640, 480, 60]], [[999, 22]])];
/* RED V-RAPTOR 8K VV (DSMC3), by RED's recording-time tool (tools-20250813.json: 14-bit, REDCODE HQ 3.5 / MQ 5 / LQ 8 / ELQ 11 at least,
   held to 800 MB/s on CFexpress) and its operation guide (ProRes to 4K 17:9, 4K / UHD / 2K / HD, up to 120 fps) */
const VRAPTOR = [["8K 17:9", 8192, 4320, 120], ["8K 2.4:1", 8192, 3456, 150], ["8K 16:9", 7680, 4320, 120], ["8K 6:5 (2x)", 5184, 4320, 120], ["7K 17:9", 7168, 3780, 140], ["6K 17:9", 6144, 3240, 160], ["6K 2.4:1", 6144, 2592, 200],
  ["5K 17:9", 5120, 2700, 192], ["4K 17:9", 4096, 2160, 240], ["4K 16:9", 3840, 2160, 240], ["2K 17:9", 2048, 1080, 480]];
const VRAPTOR_REC = [...redQ([["HQ", 3.5], ["MQ", 5], ["LQ", 8], ["ELQ", 11]], VRAPTOR).map(c => ({ ...c, out: 800e6 })),
  ...pr(["ProRes 4444 XQ", "ProRes 4444", "ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"], [m(DCI, 120), m(UHD, 120), ["2K", 2048, 1080, 120], m(HD, 120)])];
/* Phantom (Vision Research data sheets). Flex4K: Cine RAW to CineMag IV is 10-bit packed (2 TB: 120 min of 4096 x 2160 at 24 fps, 22 min of
   4096 x 2304 at 120), ProRes 422 HQ 2.5x smaller (55 min at 4096 x 2304, 120 fps; to 136 fps on CineMag IV PRO).
   Miro M320S: records to RAM (3 / 6 / 12 GB, 12-bit), saved to CineFlash (60 / 120 / 240 GB); the modes go to the camera's top speed */
const FLEX4K = [{ n: "Phantom Cine RAW (CineMag IV)", t: "bpp", v: 10, m: [["4K 16:9 4096 x 2304", 4096, 2304, 120], ["4K DCI", 4096, 2160, 120]] },
  { n: "ProRes 422 HQ (CineMag IV PRO)", t: "bpp", v: 4, m: [["4K 16:9 4096 x 2304", 4096, 2304, 136], ["2K 16:9 2048 x 1152", 2048, 1152, 136]] }];
const MIRO320S = [{ n: "Phantom Cine RAW", t: "bpp", v: 12, m: [["1920 x 1200", 1920, 1200, 1380], ["HD 1920 x 1080", 1920, 1080, 1530], ["1280 x 720", 1280, 720, 3200]] }];
const REC = {
  ...REC_ARRI,
  gopro13: GOPRO13, gopro12: GOPRO12, gopro11: gopro11(false), gopro11mini: gopro11(true), gopro10: GOPRO10, gopro9: GOPRO9, mission1pro: MISSION1PRO,
  osmoPocket: maxRate("H.264 (max 100 Mbps)", 100, [["4K UHD", 3840, 2160, 60], ["2.7K", 2720, 1530, 60], ["FHD", 1920, 1080, 120]]),
  osmoPocket3: maxRate("H.264 / HEVC (max 130 Mbps)", 130, [["4K 16:9", 3840, 2160, 120], ["2.7K 16:9", 2688, 1512, 120], ["1080p 16:9", 1920, 1080, 240], ["3K 1:1", 3072, 3072, 60], ["3K 9:16", 1728, 3072, 60]]),
  osmoPocket4: maxRate("HEVC (max 180 Mbps)", 180, [["4K 16:9", 3840, 2160, 240], ["1080p 16:9", 1920, 1080, 240], ["3K 9:16", 1728, 3072, 60]]),
  osmoAction5pro: maxRate("HEVC (max 120 Mbps)", 120, [["4K 4:3", 3840, 2880, 120], ["4K 16:9", 3840, 2160, 120], ["2.7K 4:3", 2688, 2016, 120], ["2.7K 16:9", 2688, 1512, 120], ["1080p 16:9", 1920, 1080, 240]]),
  osmo360ii: maxRate("HEVC (max 220 Mbps)", 220, [["360 8K", 7680, 3840, 120], ["360 6K", 6000, 3000, 60], ["360 4K slow motion", 3840, 1920, 240], ["Single lens 4K 4:3", 3840, 2880, 120], ["Single lens 4K 16:9", 3840, 2160, 120],
    ["Single lens 4K 1:1", 3840, 3840, 60], ["Single lens 2.7K 4:3", 2688, 2016, 120], ["Single lens 2.7K 16:9", 2688, 1512, 120]]),
  acePro2: maxRate("H.264 / H.265 (max 180 Mbps)", 180, ACE_PRO2), acePro: maxRate("H.264 / H.265 (max 170 Mbps)", 170, ACE_PRO),
  instaX5: maxRate("H.264 / H.265 (max 180 Mbps)", 180, INSTA_X5), instaX4: maxRate("H.264 / H.265 (max 200 Mbps)", 200, INSTA_X4), instaX3: maxRate("H.264 (max 120 Mbps)", 120, INSTA_X3),
  oneRS1in360: maxRate("360 video, INSV (max 120 Mbps)", 120, [["360 6K (30p)", 5888, 2944, 30], ["360 6K (25 / 24p)", 6144, 3072, 25], ["360 4K", 3840, 1920, 30], ["360 3K", 3040, 1520, 50]]),
  oneR4K: maxRate("4K Wide Angle mod (100 Mbps)", 100, [["4K 4:3", 4000, 3000, 30], ["4K 16:9", 3840, 2160, 60], ["2.7K", 2720, 1530, 100], ["1080p", 1920, 1080, 200]]),
  pro2: maxRate("H.264, per lens (each lens on its own microSD, up to 120 Mbps)", 120, PRO2),
  c50: C50, c300iii: C300III, r5: R5, r5ii: R5II, r6ii: R6II, r7: R7, r10: R10, r50: R50, r50v: R50V,
  eos5d4: EOS5D4, c100ii: C100II, cx10: CX10, hcv800: HCV800, hs300: HS300, x920: X920, xr520: XR520, osmo1: OSMO1, pv500: PV500,
  eos5d2: EOS5D2, eos5d3: EOS5D3, eos7d: EOS7D, vraptor: VRAPTOR_REC, flex4k: FLEX4K, miro320s: MIRO320S,
  a7v: [...A7_HS(120), ...A7_S(120)],
  a7rv: [mf("XAVC HS 8K 400 Mbps (4:2:0 10-bit)", 400, [["8K", 7680, 4320, 25]]), mf("XAVC HS 8K 200 Mbps (4:2:0 10-bit)", 200, [["8K", 7680, 4320, 25]]), ...A7_HS(60), ...A7_S(60)],
  zv1: [mf("XAVC S 4K 100 Mbps", 100, [m(UHD, 30)]), mf("XAVC S 4K 60 Mbps", 60, [m(UHD, 30)]), { n: "XAVC S HD High", t: "Mfix", m: [m(HD, 120, [[60, 50], [120, 100]])] },
    { n: "XAVC S HD Low", t: "Mfix", m: [m(HD, 120, [[30, 16], [60, 25], [120, 60]])] }, mf("AVCHD FX 24 Mbps", 24, [m(HD, 30)]), mf("AVCHD FH 17 Mbps", 17, [m(HD, 30)])],
  pxwx400: [{ n: "XAVC-I HD", t: "Mfix", m: [m(HD, 60, [[30, 112], [60, 233]]), m(HD720, 60, [[999, 112]])] }, ...XAVCL_HD(60), HD422_50(), HD420_35, ...IMX([50]), DVCAM],
  pmw400: [mf("XAVC-I HD", 112, [m(HD, 30), m(HD720, 60)]), ...XAVCL_HD(30), HD422_50(), HD420_35, mf("MPEG HD420 SP 25 Mbps", 25, [m(HD1440, 30)]), ...IMX([50]), DVCAM],
  pdwf800: [HD422_50(false), mf("MPEG HD420 HQ 35 Mbps", 35, [m(HD1440, 30)]), mf("MPEG HD420 SP 25 Mbps", 25, [m(HD1440, 30)]), ...IMX([50, 40, 30]), DVCAM],
  pdw700: [HD422_50(false), mf("MPEG HD420 HQ 35 Mbps", 35, [m(HD1440, 30)]), mf("MPEG HD420 SP 25 Mbps", 25, [m(HD1440, 30)])],
  dsr450: [DVCAM],
  pxwx180: [{ n: "XAVC-I HD", t: "Mfix", m: [m(HD, 30, [[24, 89], [30, 111]]), m(HD720, 60, [[999, 111]])] }, ...XAVCL_HD(60), HD422_50(), HD420_35,
    mf("AVCHD PS 28 Mbps", 28, [m(HD, 60)]), mf("AVCHD FX 24 Mbps", 24, [m(HD, 30), m(HD720, 60)]), DVCAM],
  /* HXR-NX30: AVCHD, Sony's operating guide (4-425-006-11): PS max 28, FX max 24, FH / HQ / LP about 17 / 9 / 5 Mbps average; SD (MPEG-2 PS) has no stated rate.
     The PXW-X160 shares the X180's spec sheet and recording table (sony.jp SPC_PXW-X180_X160.pdf); only Proxy is X180-only */
  nx30: [mf("AVCHD PS 28 Mbps", 28, [m(HD, 60)]), mf("AVCHD FX 24 Mbps", 24, [m(HD, 30), m(HD720, 60)]), mf("AVCHD FH 17 Mbps", 17, [m(HD, 30), m(HD720, 60)]),
    mf("AVCHD HQ 9 Mbps", 9, [m(HD1440, 30)]), mf("AVCHD LP 5 Mbps", 5, [m(HD1440, 30)])],
  pmw100: [HD422_50(), HD420_35, mf("MPEG HD420 SP 25 Mbps", 25, [m(HD1440, 30)]), DVCAM],
  pxwx70: [...XAVCL_4K([60]), ...XAVCL_HD(60), HD422_50(false), mf("AVCHD PS 28 Mbps", 28, [m(HD, 60)]), mf("AVCHD FX 24 Mbps", 24, [m(HD, 30), m(HD720, 60)]),
    mf("AVCHD FH 17 Mbps", 17, [m(HD, 30), m(HD720, 60)]), mf("AVCHD HQ 9 Mbps", 9, [m(HD720, 60)]), mf("DV 25 Mbps", 25, [m(SD480, 30), m(SD576, 25)])],
  pxwz90: [...XAVCL_4K([100, 60]), ...XAVCL_HD(60), HD422_50(), HD420_35, mf("AVCHD PS 28 Mbps", 28, [m(HD, 60)]), mf("AVCHD FX 24 Mbps", 24, [m(HD, 30)]),
    mf("AVCHD FH 17 Mbps", 17, [m(HD, 30)]), mf("AVCHD HQ 9 Mbps", 9, [m(HD720, 60)]), mf("AVCHD LP 5 Mbps", 5, [m(HD1440, 30)])],
  pxwz150: [...XAVCL_4K([100, 60]), ...XAVCL_HD(60), HD422_50(), HD420_35, mf("AVCHD PS 28 Mbps", 28, [m(HD, 60)]), mf("AVCHD FX 24 Mbps", 24, [m(HD, 30), m(HD720, 60)]),
    mf("AVCHD FH 17 Mbps", 17, [m(HD, 30), m(HD720, 60)]), mf("AVCHD HQ 9 Mbps", 9, [m(HD720, 60)])],
  xh2s: XH2S, xt5: fujiXT(FX_62_169, FX_HQ), xs20: fujiXT(FX_62_32, []), gfx100s: GFX100S, xt30ii: XT30II,
  s1m2: S1M2, s5m2x: S5M2X, s5: S5, gh6: GH6, gh7: GH7, g9m2: G9M2, gh5m2: GH5M2, g9: G9,
  cx350: CX350, agux: AGUX, px270: PX270, hpx500: HPX500, ac160: AC160, hmc154: HMC154, ag3da1: DA1,
  pcam4k: PCAM4K, pcam4ki: [...PCAM4K, ...IFRAME], pcamfhd: PCAMFHD, hcv180: [...MP4HD, ...AVCHD5, ...IFRAME], hcv720: [...AVCHD5, ...IFRAME], tm900: TM900, ue70: UE70,
  venice: [...xocn(["X-OCN XT", "X-OCN ST", "X-OCN LT"], VENICE6K), ...pr(["ProRes 4444", "ProRes 422 HQ", "ProRes 422"], [HD]), { n: "XAVC-I Class 480 4K", t: "M24", m: [m(DCI, 60, 476), m(UHD, 60, 476)] }, ...XAVC_I(60, 120).slice(0, 1)],
  venice2: [...xocn(["X-OCN XT", "X-OCN ST", "X-OCN LT"], VENICE8K), ...pr(["ProRes 4444", "ProRes 422 HQ"], [DCI, UHD, HD]), { n: "XAVC-I Class 480 4K", t: "M24", m: [m(DCI, 60, 476), m(UHD, 60, 476)] }, ...XAVC_I(60, 120).slice(0, 1)],
  burano: [...xocn(["X-OCN ST", "X-OCN LT"], BURANO), ...XAVC_I(120, 240), ...XAVC_L],
  fx9: FX9, fx5: FX5, fx6: [...XAVC_I(120, 240), ...XAVC_L], fs7: [...XAVC_I(60, 180), ...XAVC_L],
  fs5: [{ n: "XAVC-L 4K", t: "Mfix", m: [m(UHD, 30, [[30, 100]])] }, { n: "XAVC-L HD", t: "Mfix", m: [m(HD, 60, [[60, 50]])] }],
  sonySI: XAVC_S(true), sonySI4K: XAVC_S(true, false), sonyS: XAVC_S(false),
  komodo: redQ([["HQ", 2], ["MQ", 5], ["LQ", 8]], KOMODO),
  helium: redQ([["3:1", 3], ["5:1", 5], ["8:1", 8], ["12:1", 12]], HELIUM),
  dragon: redQ([["3:1", 3], ["5:1", 5], ["8:1", 8], ["12:1", 12]], DRAGON),
  c400: [...crm([["FF 6K", 6000, 3164, 60, [576, 886, 1800], 30], ["S35 4.3K", 4368, 2304, 60, [306, 470, 954]], ["S16 2K", 2184, 1152, 120, [77, 118, 240]]]), ...xfavc(500, 125, [[30, 150], [60, 250]], [[30, 135], [60, 225]])],
  c500: [...crm([["FF 5.9K", 5952, 3140, 60, [556, 871, 1770], 30], ["4:3 4.2K", 4192, 3140, 60, [400, 615, 1250], 30], ["6:5 3.8K", 3768, 3140, 60, [360, 553, 1350], 30], ["S35 4K", 4096, 2160, 60, [269, 414, 841]], ["S16 2K", 2048, 1080, 120, [69, 105, 213]]]), ...xfavc(410, 160, [[30, 160], [60, 260]])],
  c80: [...crm([["FF 6K", 6000, 3164, 30, [576, 0, 0]], ["S35 4.3K", 4368, 2304, 60, [306, 470, 0]]]), ...xfavc(500, 125, [[30, 150], [60, 250]], [[30, 135], [60, 225]])],
  c70: [...crm([["4K DCI", 4096, 2160, 60, [269, 414, 841]]]), ...xfavc(410, 160, [[30, 160], [60, 260]], [[30, 135], [60, 225]])],
  c300ii: [{ n: "XF-AVC Intra 4K", t: "M25", m: [m(DCI, 30, 410), m(UHD, 30, 410)] }, { n: "XF-AVC Intra HD", t: "M25", m: [m(HD, 60, 160)] }, { n: "XF-AVC Long GOP HD", t: "Mfix", m: [m(HD, 60, [[60, 50]])] }],
  c300: [{ n: "MPEG-2 HD 50 Mbps", t: "Mfix", m: [m(HD, 30, [[30, 50]])] }],
  pyxis6k: brawOf([3, 5, 8, 12, ...BRAW_Q], PYX6K),
  pyxis12k: brawOf([5, 8, 12, 18, ...BRAW_Q], PYX12K), ursa12k: brawOf([5, 8, 12, 18, ...BRAW_Q], URSA12K),
  ursa46: [...brawOf([3, 5, 8, 12, ...BRAW_Q], URSA46), ...pr(["ProRes 4444 XQ", "ProRes 4444", "ProRes 422 HQ", "ProRes 422"], [m(DCI, 60), m(UHD, 60), m(HD, 120)])],
  pocket4k: [...brawOf([3, 5, 8, 12, ...BRAW_Q], POCKET4K), ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"], [m(DCI, 60), m(UHD, 60), m(HD, 120)])],
  pocket6k: [...brawOf([3, 5, 8, 12, ...BRAW_Q], POCKET6K), ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"], [m(DCI, 60), m(UHD, 60), m(HD, 120)])],
  eterna: [...FUJI_PR(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"]).map(x => ({ ...x, m: ETERNA })), ...fujiH(ETERNA, FUJI_H265(() => "4:2:2 10-bit"))],
  gfx100ii: [...FUJI_PR(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"]).map(x => ({ ...x, m: GFX100II })), ...fujiH(GFX100II, FUJI_H265(n => /Intra/.test(n) ? "4:2:0 10-bit" : "4:2:2 10-bit"))],
  varicam35: varicam(false), varicamlt: varicam(true), eva1: EVA1, s1h: S1H, gh5s: GH5S, bgh1: BGH1,
  f55: F55, f5: F5, f3: F3, fs700: FS700, microcinema: MICRO,
  ronin4d: [{ n: "ProRes RAW HQ", t: "bpp", v: 4.0, m: R4D }, { n: "ProRes RAW", t: "bpp", v: 2.5, m: R4D }, ...pr(["ProRes 422 HQ", "ProRes 422", "ProRes 422 LT"], R4D)]
};
/* sizes the maker gives only as a ratio (calculated here from its full format), or doesn't publish */
const REC_NOTE = { komodo: { "6K 2:1": "calculated", "6K 16:9": "calculated", "4K 16:9": "calculated" },
  helium: { "8K 16:9": "calculated", "8K 6:5": "calculated", "6K 16:9": "calculated", "4K 16:9": "calculated" },
  dragon: { "6K 2.4:1": "calculated", "6K 16:9": "calculated", "6K 6:5": "calculated", "5K 2.4:1": "calculated", "4K 16:9": "calculated" },
  ronin4d: { "6K": "size not published" },
  fx5: { "FF 5K 17:9": "calculated", "FF 5K 16:9": "calculated" },
  pdwf800: { "HD 1440": "size not published" }, pdw700: { "HD 1440": "size not published" },
  hpx500: { "1080": "size not published", "720": "size not published" },
  pro2: { "8K 3D": "size not published", "8K 2D": "size not published", "6K 2D / 3D": "size not published", "4K 2D / 3D binning": "size not published" },
  microcinema: { "Super 16 → HD": "RAW: calculated" } };
/* which recording profile a camera from the catalog uses, by its name */
REC.zv1ii = REC.zv1.slice(0, 4);   // the ZV-1 II: the ZV-1's XAVC S without AVCHD (Ofir's table, 19.12: 4K 100 / 60 Mbps, FHD)
const REC_OF = [
  [/gopro hero ?13 black$|^gopro 13$/i, "gopro13"], [/gopro hero ?12( black)?$/i, "gopro12"], [/gopro hero ?11 black mini$/i, "gopro11mini"], [/gopro hero ?11( black)?$/i, "gopro11"],
  [/gopro hero ?10 black$/i, "gopro10"], [/gopro hero ?9 black$/i, "gopro9"], [/gopro mission 1 pro( ils)?$/i, "mission1pro"],
  [/osmo pocket gimbal$/i, "osmoPocket"], [/osmo pocket 3 (creator combo|gimbal camera)$/i, "osmoPocket3"], [/osmo pocket 4 gimbal camera$/i, "osmoPocket4"], [/osmo action 5 pro$/i, "osmoAction5pro"], [/osmo 360 ii\b/i, "osmo360ii"],
  [/insta360 ace pro ?2\b/i, "acePro2"], [/insta360 ace pro( action camera)?$/i, "acePro"], [/insta360 x5(-8k$| 360)/i, "instaX5"], [/insta360 x4 360/i, "instaX4"], [/insta360 x3 action camera$/i, "instaX3"],
  [/insta360 one rs 1-inch( 360 edition)?$/i, "oneRS1in360"], [/insta360 one r 4k edition$/i, "oneR4K"], [/insta360 pro ii spherical/i, "pro2"],
  [/\bc50\b/i, "c50"], [/c300 mark ?(iii|3)\b/i, "c300iii"],
  [/eos r5 mark ii\b/i, "r5ii"], [/\beos r5\b(?! mark)/i, "r5"], [/eos r6 mark ii\b|eos r8\b(?! mark)/i, "r6ii"], [/eos r7\b/i, "r7"], [/eos r10\b/i, "r10"], [/eos r50 v\b/i, "r50v"], [/eos r50\b/i, "r50"],
  [/5d mark iv\b/i, "eos5d4"], [/5d mark iii\b/i, "eos5d3"], [/c100 mark ii\b/i, "c100ii"], [/ag-cx10\b/i, "cx10"], [/hc-v800\b/i, "hcv800"], [/hdc-hs300\b/i, "hs300"], [/hc-x920\b/i, "x920"],
  [/hc-(vx981|vxf1)/i, "pcam4k"], [/hdr-xr520/i, "xr520"], [/\bzv-1 ?(ii|m2)\b/i, "zv1ii"], [/^dji osmo$/i, "osmo1"], [/dji pocket 2\b/i, "osmoPocket"], [/pv-500/i, "pv500"],
  [/5d mark ii\b/i, "eos5d2"], [/canon d7 pl|eos 7d\b(?! mark)/i, "eos7d"],
  [/v-raptor 8k vv/i, "vraptor"], [/phantom flex ?4k/i, "flex4k"], [/miro m320s/i, "miro320s"],
  [/a7r ?v\b|a7r ?m5|ilce-7rm5/i, "a7rv"], [/a7 ?v\b|a7m5|ilce-7m5/i, "a7v"], [/\bzv-1\b(?! ?(ii|m2)\b)/i, "zv1"],
  [/pxw-x400/i, "pxwx400"], [/pmw-400/i, "pmw400"], [/pdw-f?800\b/i, "pdwf800"], [/pdw-700\b/i, "pdw700"], [/dsr-450/i, "dsr450"],
  [/pxw-x1[68]0/i, "pxwx180"], [/\bnx30\b/i, "nx30"], [/pmw-100\b/i, "pmw100"], [/pxw-x70\b/i, "pxwx70"], [/pxw-z90/i, "pxwz90"], [/pxw-z150/i, "pxwz150"],
  [/x-h2s\b/i, "xh2s"], [/x-t50?\b/i, "xt5"], [/x-s20\b/i, "xs20"], [/gfx ?100 ?s\b(?! ?ii)/i, "gfx100s"], [/x-t30 ?ii\b/i, "xt30ii"],[/alexa 35 (xtreme|extreme)/i, "alexa35xtreme"], [/alexa 35/i, "alexa35"], [/alexa mini lf/i, "miniLF"], [/alexa mini/i, "mini"], [/amira/i, "amira"], [/alexa (plus|ev|classic|xt\b)/i, "alexaClassic"],
  [/venice 2/i, "venice2"], [/venice/i, "venice"], [/burano/i, "burano"], [/fx9/i, "fx9"], [/\bfx5\b/i, "fx5"], [/fx6|\bfr7\b/i, "fx6"], [/fs700/i, "fs700"], [/fs7(?!\d)/i, "fs7"], [/fs5/i, "fs5"],
  [/pmw-f55/i, "f55"], [/pmw-f5\b/i, "f5"], [/pmw-f3\b/i, "f3"],
  [/gfx eterna/i, "eterna"], [/gfx ?100 ?ii/i, "gfx100ii"], [/varicam lt/i, "varicamlt"], [/varicam 35/i, "varicam35"], [/\beva1\b/i, "eva1"],
  [/\bb?s1h\b/i, "s1h"], [/\bbgh1\b/i, "bgh1"], [/gh5s/i, "gh5s"], [/micro cinema camera/i, "microcinema"],
  [/a7 iv|a7iv/i, "sonySI4K"], [/fx3|fx30|fx2\b|a7s (mark )?iii|a7s3/i, "sonySI"], [/a7s (mark )?ii\b|alpha a7s$|a7 (mark )?iii|alpha a7 mark iii/i, "sonyS"],
  [/lumix s1 ?ii\b/i, "s1m2"], [/\bs5 ?iix\b/i, "s5m2x"], [/(panasonic|lumix) s5$/i, "s5"], [/\bgh6\b/i, "gh6"], [/\bgh7\b/i, "gh7"], [/\bg9 ?ii\b/i, "g9m2"], [/\bgh5 ?ii\b/i, "gh5m2"], [/\bdc-g9\b/i, "g9"],
  [/ag-cx350/i, "cx350"], [/ag-ux180|dvx-?200/i, "agux"], [/aj-px270/i, "px270"], [/ag-hpx500/i, "hpx500"], [/ag-ac160/i, "ac160"], [/ag-hmc154/i, "hmc154"], [/ag-3da1/i, "ag3da1"],
  [/hc-(wxf1|vx1|vx3)\b/i, "pcam4k"], [/hc-vx870/i, "pcam4ki"], [/hc-(w850|v785)\b/i, "pcamfhd"], [/hc-v180\b/i, "hcv180"], [/hc-v720\b/i, "hcv720"], [/\btm900\b/i, "tm900"], [/aw-ue70\b/i, "ue70"],
  [/komodo/i, "komodo"], [/helium/i, "helium"], [/dragon/i, "dragon"],
  [/c400/i, "c400"], [/c500 mark ii/i, "c500"], [/c80\b/i, "c80"], [/c70\b/i, "c70"], [/c300 mark ii\b/i, "c300ii"], [/c300\b(?! mark ?(iii|3)\b)/i, "c300"],
  [/pyxis 6k/i, "pyxis6k"], [/pyxis 12k/i, "pyxis12k"], [/ursa mini pro 12k/i, "ursa12k"], [/ursa mini pro 4\.6k/i, "ursa46"], [/pocket (cinema camera )?4k/i, "pocket4k"], [/pocket (cinema camera )?6k/i, "pocket6k"],
  [/ronin 4d/i, "ronin4d"]];
const recProfile = name => { const hit = REC_OF.find(([re]) => re.test(name || "")); return hit ? REC[hit[1]] || null : null; };
/* bytes a second for one codec and mode at a frame rate */
function recRate(c, md, fps) {
  const px = md[1] * md[2], v = md[4];
  switch (c.t) {
    case "B": return v * fps;
    case "bpp": return px * c.v / 8 * fps;
    case "pr": return px * (px <= 2.5e6 ? c.v[0] : c.v[1]) / 8 * fps;
    case "braw": return ((px * 1.5 / c.v[0] + px * 1.5 / c.v[1]) / 2 + 4000) * fps + 288000;
    case "red": { const raw = px * 14 / 8 * fps, out = c.out || (/^REDCODE \d/.test(c.n) ? 300e6 : 280e6); return Math.min(raw / c.v, out) * 1.05; }
    case "M25": return v * 1e6 / 8 * fps / 25;
    case "M24": return v * 1e6 / 8 * fps / 23.976;
    case "Mfix": { const band = v.find(b => fps <= b[0]) || v[v.length - 1]; return band[1] * 1e6 / 8; }
  }
  return 0;
}
/* how many bytes a card holds for footage: Codex drives as ARRI gives them, other cards about 94% of the size on the label */
function cardBytes(name, gb) {
  if (/codex compact/i.test(name || "")) return /2\s*TB|1920/i.test(name) ? 1875369984000 : 937687040000;
  const g = gb || capGB(name) || (/AXS-?A?(\d{3,4})/i.exec(name || "") || [])[1] * 1 || (/(\d{2,4})\s*G\b/i.exec(name || "") || [])[1] * 1 || 0;
  return g ? g * 1e9 * 0.94 : 0;
}
/* what a codec records: colour sampling and bit depth */
function csOf(codec, cam) {
  const n = codec || "";
  if (/^ARRIRAW/.test(n)) return /alexa35/.test(cam) ? "RAW · 13-bit" : "RAW · 12-bit";
  if (/^ARRICORE/.test(n)) return "RGB · LogC4";
  if (/X-OCN|REDCODE/.test(n)) return "RAW · 16-bit";
  if (/RAW/.test(n)) return "RAW · 12-bit";
  if (/ProRes 4444/.test(n)) return "4:4:4 · 12-bit";
  if (/ProRes/.test(n)) return "4:2:2 · 10-bit";
  if (/^MPEG IMX/.test(n)) return "4:2:2 · 8-bit";
  if (/MPEG HD420/.test(n)) return "4:2:0 · 8-bit";
  if (/^(MP4 \d|iFrame|H\.264 MOV|DVCAM|DV |XAVC S 4K \d|All-Intra \d|Long GOP \d|H\.264 Long GOP \d+ Mbps$)/.test(n)) return "";   // not stated by the maker
  if (/XAVC-L 4K|XAVC-L HD (35|25)|XAVC S 4K$|XAVC S HD/.test(n)) return "4:2:0 · 8-bit";
  { const cs = /\((4:[024]:[024]) (\d+)-bit\)/.exec(n); if (cs) return `${cs[1]} · ${cs[2]}-bit`; }   // a codec that says it in its name
  if (/^(H\.26[45]|HEVC)( \/ (H\.265|HEVC))?( Standard| High| Max|,| \(max)|^360 video|^4K Wide Angle mod/.test(n)) return "";   // action and 360 cameras: not stated by the maker
  if (/AVCHD|XDCAM EX|MPEG HD422/.test(n)) return /HD422/.test(n) ? "4:2:2 · 8-bit" : "4:2:0 · 8-bit";
  if (/H\.26[45]|LongGOP|Long GOP|ALL-I|All-Intra/.test(n) && !/ProRes/.test(n)) return "4:2:0 · 10-bit";
  if (/MPEG-2|MPEG HD422/.test(n)) return "4:2:2 · 8-bit";
  return "4:2:2 · 10-bit";
}
const REC_FPS = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 72, 75, 90, 96, 100, 120, 150, 180, 200, 240];
const fpsLabel = f => f === 23.976 ? "23.98" : String(f);
function fmtDur(sec) { const mins = Math.floor(sec / 60); if (mins < 60) return `${mins} min`; const h = Math.floor(mins / 60), r = mins % 60; return r ? `${h} h ${r} min` : `${h} h`; }
/* the cards that fit a camera, in its rental house: one of each card the camera takes */
/* a card's kind: the folder it came in from the rental house (Codex Compact Drive, CFast 2.0…), whatever folder or place it has
   been moved to in the catalog since (Ofir, 23.11: the Alexa 35 found no media) */
/* a card's kind: its Media subcategory (one per kind since 20.12), else its card-type folder */
const cardType = x => x.s.card || (x.s.groupBy ? grpOf(x.it, x.s) : x.it.group || grpOf(x.it, x.s));
function cardKind(id, x) {
  const b = BITEM.get(id), at = BLOC.get(id);
  if (b && at && (at.s === "media" || /^media-/.test(at.s)) && b.group) return b.group;
  return x && isCardSub(x.s) ? cardType(x) : "";
}
function cardChoices(e, houseId) {
  const types = (e && e.it.camera && e.it.camera.media) || [], out = [];
  for (const type of types) for (const [id, x] of ITEM) if (x.h.id === houseId && (cardKind(id, x) === type || (isCardSub(x.s) && cardType(x) === type)) && !out.some(o => o.id === id)) out.push({ id, name: x.it.name, type });
  return out;
}
/* every card the house has, by kind: to choose one by hand when none is known to fit the camera */
function allCards(houseId) {
  const out = [];
  for (const [id, x] of ITEM) if (x.h.id === houseId) { const k = cardKind(id, x); if (k && (isCardSub(x.s) || /^media(-|$)/.test(BLOC.get(id)?.s || ""))) out.push({ id, name: x.it.name, type: k, any: true }); }
  return out;
}
/* what a camera's cards hold at its recording format: per card and all together */
function recResult(l, e) {
  const prof = recProfile(e ? e.it.name : l.name), r = l.rec;
  const card = r && r.card ? (ITEM.get(r.card)?.it.name || "") : "";
  const bytes = card ? cardBytes(card, r.gb) : 0;
  let rate = 0, c = null, md = null;
  if (r && r.mbps) rate = r.mbps * 1e6 / 8;
  else if (prof && r) {
    c = prof.find(x => x.n === r.codec) || null; md = c && (c.m.find(x => x[0] === r.mode) || null);
    if (md) rate = recRate(c, md, r.fps);
  }
  const per = rate && bytes ? bytes / rate : 0;
  return { prof, c, md, rate, bytes, per, card, cs: c ? csOf(c.n, recKey(e ? e.it.name : "")) : "" };
}
function shortName(n) { return n.replace(/\s+(Digital Motion Picture Camera|Cinema Camera|Camera).*$/i, "").slice(0, 40); }
/* what the defaults just added, for the notice: [{ label, qty, why }] */
let lastAutoAdds = [];
function applyDefaults(p) {
  // the old "a reader for every list" switch became a tick on each camera's package
  if (app.settings.readers) { const pr = app.settings.pkReaders || (app.settings.pkReaders = {});
    for (const r of app.settings.rules) { const t = r.kind === "item" && ITEM.get(r.add); if (t && isCardSub(t.s)) pr[r.when] = true; }
    app.settings.readers = false; touchSettings(); }
  // cards added with a camera (a short-lived way of doing it) stay on the list as ordinary lines
  for (const l of Object.values(p.items)) if (l.cards) { const c = l.cards.id && p.items[l.cards.id]; if (c && c.auto) { c.auto = 0; delete c.autoWhy; } delete l.cards; }
  const want = new Map();
  lastAutoAdds = [];
  /* what you added yourself sets off its packages; what a package brings sets off its own package too (Ofir, 23.11: the Alexa Mini
     brings a gun mic, and the mic brings its holder). A chain stops where it would come back to an item already in it */
  const queue = [], subs = [];
  for (const [id, l] of Object.entries(p.items)) {
    const e = ITEM.get(id), manual = lineQty(l) - (l.auto || 0);
    if (e && manual > 0) queue.push({ e, manual, sec: l.section, chain: [id] });
  }
  while (queue.length) {
    const { e, manual, sec, chain } = queue.shift();
    for (const r of app.settings.rules) if ((r.kind === "item" || sec === "camera") && ruleMatches(r, e)) {
      if (r.kind === "item" && r.sub) { subs.push({ line: e.it.id, rid: r.id, name: r.text || itName(r.add), qty: manual * r.qty }); continue; }   // grey, under the item
      const t = resolveTarget(r, e, p.houseId);
      const w = want.get(t.id) || { qty: 0, why: [], label: t.label, sec };
      w.qty += manual * r.qty;
      w.why.push(`${r.qty} per ${shortName(e.it.name)}`);
      want.set(t.id, w);
      { const te = ITEM.get(t.id); if (te && !chain.includes(t.id) && chain.length < 5) queue.push({ e: te, manual: manual * r.qty, sec: te.it.section || lineFromCatalog(t.id).section, chain: [...chain, t.id] }); }
      // one card reader for each kind of card on the list
      if (r.kind === "media") { const rd = resolveReader(t.type, p.houseId); if (rd && !want.has(rd.id)) want.set(rd.id, { qty: 1, why: [`for the ${t.type} cards`], label: rd.label }); }
      // a camera whose package asks for it: a reader for each kind of card the package brings
      if (r.kind === "item" && false) {   // a reader for each kind of card: taken out with its tick (23.11) const te = ITEM.get(t.id);
        if (te && isCardSub(te.s)) { const type = cardType(te);
          if (type && !(p.readerOff || {})[type]) { const rd = resolveReader(type, p.houseId) || { id: "auto-reader-" + flat(type), label: type + " card reader" }; if (!want.has(rd.id)) want.set(rd.id, { qty: 1, why: [`for the ${type} cards`], label: rd.label }); } } }
    }
  }
  // a matching card reader for each kind of card on the list, once (unless taken off this list)
  if (app.settings.readers) {
    const kinds = new Set();
    for (const id of new Set([...Object.keys(p.items), ...want.keys()])) { const e = ITEM.get(id); if (e && isCardSub(e.s) && ((p.items[id] && lineQty(p.items[id]) > 0) || (want.get(id) || {}).qty > 0)) kinds.add(cardType(e)); }
    for (const type of kinds) {
      if (!type || (p.readerOff || {})[type]) continue;
      const rd = resolveReader(type, p.houseId) || { id: "auto-reader-" + flat(type), label: type + " card reader" };
      if (!want.has(rd.id)) want.set(rd.id, { qty: 1, why: [`for the ${type} cards`], label: rd.label });
    }
  }
  // a package never brings in what doesn't work with the list: what works comes instead (or nothing), unless you chose to keep both
  for (const r of app.settings.clashes || []) {
    if ((p.clashOk || {})[r.id] || !r.a.some(x => p.items[x] && lineQty(p.items[x]) - (p.items[x].auto || 0) > 0 || want.has(x))) continue;
    for (const id of r.b) {
      const w = want.get(id); if (!w) continue;
      want.delete(id);
      if (r.swap && ITEM.has(r.swap) && !r.a.includes(r.swap)) {
        const s2 = want.get(r.swap) || { qty: 0, why: [], label: itName(r.swap) };
        s2.qty += w.qty; s2.why.push(...w.why.map(x => `${x}, instead of ${shortName(itName(id))}`)); want.set(r.swap, s2);
      }
    }
  }
  const changed = [];
  for (const [id, l] of Object.entries(p.items)) if (l.auto && !want.has(id)) {
    l.qty = Math.max(0, l.qty - l.auto); l.auto = 0; delete l.autoWhy; changed.push(id);
    if (l.qty <= 0) delete p.items[id];
  }
  for (const [id, w] of want) {
    let l = p.items[id];
    if (!l) {
      l = ITEM.has(id) ? { ...lineFromCatalog(id), qty: 0 } : { qty: 0, note: "", name: w.label, brand: "", section: id.startsWith("auto-card-") || id.startsWith("auto-reader-") ? "media" : id.startsWith("pkt-") && w.sec ? w.sec : "power", cat: "", sub: "", custom: true, added: Date.now(), children: [] };
      p.items[id] = l;
    }
    const old = l.auto || 0;
    l.qty = Math.max(0, l.qty - old + w.qty); l.auto = w.qty; l.autoWhy = [...new Set(w.why)].join(", ");
    if (l.tx !== undefined) { l.sets = l.qty; if (!old) { l.tx = l.qty; l.rx = l.qty; } }
    if (l.qty <= 0) delete p.items[id];
    if (old !== w.qty) changed.push(id);
    if (w.qty > old) lastAutoAdds.push({ label: w.label, qty: w.qty - old, why: w.why[0] || "" });
  }
  // a package's subitems: grey lines under the item that brings them, kept in step with it (a quantity of 0: just the words)
  const sw = new Map(); for (const x of subs) { const k = x.line + "\u0001" + x.rid, o = sw.get(k); if (o) o.qty += x.qty; else sw.set(k, { ...x }); }
  for (const [id, l] of Object.entries(p.items)) {
    const mine = [...sw.values()].filter(x => x.line === id), had = (l.children || []).filter(c => c.pkg);
    if (!mine.length && !had.length) continue;
    const kids = (l.children || []).filter(c => !c.pkg || mine.some(x => x.rid === c.pkg));
    for (const x of mine) { const c = kids.find(k => k.pkg === x.rid); if (c) { if (c.qty !== x.qty || c.name !== x.name) { c.qty = x.qty; c.name = x.name; changed.push(id); } } else { kids.push({ name: x.name, qty: x.qty, pkg: x.rid }); changed.push(id); lastAutoAdds.push({ label: x.name, qty: x.qty, why: "under " + shortName(l.name) }); } }
    if (kids.length !== (l.children || []).length) changed.push(id);
    l.children = kids;
  }
  return changed;
}
/* menus: every list to choose from is a quiet field; it opens its choices in place, one line each, in the page's own scroll.
   The real <select> stays underneath (hidden), so choosing still sends its usual change */
/* a choice's name takes its own direction: a Hebrew name runs right to left, aligns right, and is cut (if it must be) on its left */
// a focal range ("18-105mm", "24–70") stays whole where the words wrap (ACC Boss 29.12), as in Find a lens and Add Gear
function nselKeep(t) { return String(t).split(/(\d[\d.]*\s?[-–]\s?\d[\d.]*(?:mm)?)/).map((p, i) => (i % 2 ? `<span class="nw">${esc(p)}</span>` : esc(p))).join(""); }
function nselText(t) { const i = t.lastIndexOf(" · "); return i > 0 ? `<span class="ns-a" dir="auto">${nselKeep(t.slice(0, i))}</span><span class="ns-b">${esc(t.slice(i + 3))}</span>` : `<span class="ns-a" dir="auto">${nselKeep(t)}</span>`; }
function nselSync(w) {
  const sel = w.querySelector("select"), btn = w.querySelector(".nsel-btn"); if (!sel || !btn) return;
  const o = sel.options[sel.selectedIndex];
  if (sel.multiple) {  // several chosen: their names, or how many
    const on = [...sel.selectedOptions].filter(x => x.value), nm = x => (x.dataset.full || x.text).replace(/\s*\(\d+\)$/, "");
    const two = on.map(nm).join(", ");   // two short names side by side; longer ones (or more) by how many
    btn.innerHTML = nselText(on.length ? (on.length === 1 || (on.length === 2 && two.length <= 24) ? two : `${on.length} selected`) : (sel.options[0] ? sel.options[0].text.replace(/\s*\(\d+\)$/, "") : ""));
    btn.disabled = sel.disabled; btn.classList.toggle("ph", !on.length); return;
  }
  const txt = o ? (o.dataset.full ? o.dataset.full + o.text.replace(/^.*?(\s*\(\d+\))?$/, "$1") : o.text) : "", cut = sel.dataset.short ? txt.lastIndexOf(" · ") : -1;
  btn.innerHTML = nselText(cut > 0 ? txt.slice(0, cut) : txt); btn.disabled = sel.disabled; btn.classList.toggle("ph", !o || !o.value || /^Choose/.test(o.text));
}
function niceSelect(sel) {
  if (sel.dataset.nice || !sel.parentNode) return;
  sel.dataset.nice = "1";
  const w = document.createElement("div"); w.className = "nsel";
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "nsel-btn"; btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
  sel.parentNode.insertBefore(w, sel); w.append(btn, sel); sel.hidden = true; sel.tabIndex = -1;
  sel.focus = o => btn.focus(o);  // code that focuses the list focuses its field
  const lab = sel.id && document.querySelector(`label[for="${CSS.escape(sel.id)}"]`);
  if (lab) { btn.id = sel.id + "-nb"; lab.htmlFor = btn.id; } else if (sel.getAttribute("aria-label")) btn.setAttribute("aria-label", sel.getAttribute("aria-label"));
  nselSync(w);
}
function nselClose(except) { document.querySelectorAll(".nsel.open").forEach(w => { if (w === except) return; w.classList.remove("open"); w.querySelector(".nsel-btn")?.setAttribute("aria-expanded", "false"); w.querySelector(".nsel-list")?.remove(); }); }
function nselOpen(w) {
  nselClose(w);
  if (w.classList.contains("open")) { nselClose(); return; }
  const sel = w.querySelector("select"), list = document.createElement("div");
  list.className = "nsel-list" + (sel.multiple ? " multi" : ""); list.setAttribute("role", "listbox"); if (sel.multiple) list.setAttribute("aria-multiselectable", "true");
  const opt = o => `<button type="button" class="nsel-opt" role="option" data-v="${esc(o.value)}" aria-selected="${o.selected}">${nselText(o.text)}</button>`;
  list.innerHTML = [...sel.children].map(c => c.tagName === "OPTGROUP" ? `<div class="nsel-grp">${esc(c.label)}</div>${[...c.children].map(opt).join("")}` : opt(c)).join("");
  if (sel.dataset.search) list.insertAdjacentHTML("afterbegin", `<input class="nsel-q" type="search" autocomplete="off" placeholder="${esc(sel.dataset.search)}" aria-label="${esc(sel.dataset.search)}">`);
  w.append(list); w.classList.add("open"); w.querySelector(".nsel-btn").setAttribute("aria-expanded", "true");
  const on = list.querySelector('[aria-selected="true"]');
  requestAnimationFrame(() => { (on || list).scrollIntoView({ block: "nearest", behavior: "smooth" }); });
}
function nselPick(w, v) {
  const sel = w.querySelector("select");
  if (sel.multiple) {  // tick and untick, the list stays open; "Any" clears the others
    const opts = [...sel.options], any = opts.find(o => !o.value);
    if (!v) opts.forEach(o => { o.selected = !o.value; });
    else { const o = opts.find(x => x.value === v); if (o) o.selected = !o.selected; if (any) any.selected = !opts.some(x => x.value && x.selected); }
    w.querySelectorAll(".nsel-opt").forEach(b => b.setAttribute("aria-selected", String(!!opts.find(o => o.value === b.dataset.v)?.selected)));
    nselSync(w); sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); return;
  }
  nselClose();
  if (sel.value !== v) { sel.value = v; nselSync(w); sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }  // as a real menu does: input, then change
  w.querySelector(".nsel-btn")?.focus({ preventScroll: true });
}
if (typeof document !== "undefined" && document.addEventListener && typeof MutationObserver !== "undefined") {
  /* every text field picks its direction from what is typed: Hebrew runs right to left, aligns right, and its parentheses come out the right way round */
  const autoDir = root => { const f = el => { if (!el.hasAttribute("dir") && (el.tagName === "TEXTAREA" || /^(text|search|)$/.test(el.getAttribute("type") || ""))) el.setAttribute("dir", "auto"); }; if (root.tagName === "INPUT" || root.tagName === "TEXTAREA") f(root); else if (root.querySelectorAll) root.querySelectorAll("input,textarea").forEach(f); };
  const enhance = root => { autoDir(root); if (root.tagName === "SELECT") niceSelect(root); else if (root.querySelectorAll) root.querySelectorAll("select").forEach(niceSelect); };
  new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1) enhance(n); }); }).observe(document.body, { childList: true, subtree: true });
  enhance(document.body);
  document.addEventListener("click", e => {
    const o = e.target.closest && e.target.closest(".nsel-opt");
    if (o) { buzz("tap"); nselPick(o.closest(".nsel"), o.dataset.v); return; }
    const lab = e.target.closest && e.target.closest("label");
    if (lab && lab.control && lab.control.classList.contains("nsel-btn") && !e.target.closest(".nsel-btn")) return;  // a tap on the label's words: the label passes it on to the button; a tap on the button itself opens it here
    const b = e.target.closest && e.target.closest(".nsel-btn");
    if (b) { buzz("tap"); nselOpen(b.closest(".nsel")); return; }
    if (!(e.target.closest && e.target.closest(".nsel"))) nselClose();
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && document.querySelector(".nsel.open")) { e.stopPropagation(); nselClose(); } }, true);
  document.addEventListener("change", e => { const w = e.target.closest && e.target.closest(".nsel"); if (w && !e.target.classList.contains("nsel-q")) nselSync(w); });
  // ticking a choice keeps the search field (and the keyboard) where they are, so the list doesn't jump under the finger
  document.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest(".nsel-list .nsel-opt") && e.target.closest(".nsel-list").querySelector(".nsel-q")) e.preventDefault(); }, true);
  // typing in a menu's search keeps only the choices that match (the first, "Any…", and what you ticked always stay)
  document.addEventListener("input", e => {
    if (!e.target.classList || !e.target.classList.contains("nsel-q")) return;
    e.stopPropagation();
    const q = norm(e.target.value.trim()), list = e.target.closest(".nsel-list");
    list.querySelectorAll(".nsel-opt").forEach((b, i) => { b.hidden = !!q && i > 0 && b.getAttribute("aria-selected") !== "true" && !qHit(b.textContent, q, true); });
  }, true);
}
/* a notice slides in when defaults add something: what, and why */
function notifyDefaults(adds) {
  if (!adds || !adds.length || typeof document === "undefined") return;
  let n = document.getElementById("notice");
  if (!n || !n.classList || !document.body || !document.body.appendChild) return;
  const list = adds.slice(0, 4).map(a => `<li><b class="num">${a.qty}×</b> ${esc(a.label)}</li>`).join("") + (adds.length > 4 ? `<li>+ ${adds.length - 4} more</li>` : "");
  n.innerHTML = `<span class="nt-ico" aria-hidden="true">✦</span><div><b>Added with the package</b><ul>${list}</ul></div><button class="x" type="button" data-act="notice-close" aria-label="Close">×</button>`;
  n.hidden = false; n.classList.remove("in"); void n.offsetWidth; n.classList.add("in");
  clearTimeout(notifyDefaults._t); notifyDefaults._t = setTimeout(() => { n.classList.remove("in"); setTimeout(() => { if (!n.classList.contains("in")) n.hidden = true; }, 320); }, 4200);
}

/* two items that don't work together (an ARRI Amira has no radio inside, so its cforce mini has to be the RF one):
   when a list has one of each you're told why, and can swap in what works or keep both */
const clashRules = () => app.settings.clashes || (app.settings.clashes = []);
const itName = id => { const e = ITEM.get(id); return e ? e.it.name : "(no longer in the catalog)"; };
function clashIssues(p) {
  const out = [], ok = p.clashOk || {};
  for (const r of app.settings.clashes || []) {
    const a = r.a.filter(id => p.items[id]), b = r.b.filter(id => p.items[id]);
    if (a.length && b.length && !ok[r.id]) out.push({ r, a, b });
  }
  return out;
}
/* "keep both" lasts while both stay on the list: take one off and add it again, and you're told again */
function clashSettle(p) {
  if (!p.clashOk) return;
  for (const rid of Object.keys(p.clashOk)) { const r = (app.settings.clashes || []).find(x => x.id === rid); if (!r || !(r.a.some(x => p.items[x]) && r.b.some(x => p.items[x]))) delete p.clashOk[rid]; }
}
const clashPair = i => `<strong>${esc(i.a.map(itName).join(", "))}</strong> + <strong>${esc(i.b.map(itName).join(", "))}</strong>`;
function clashActs(i, inModal) {
  const sw = i.r.swap && ITEM.has(i.r.swap)
    ? `<button class="btn ${inModal ? "primary" : "sm"}" type="button" data-act="clash-swap" data-rid="${esc(i.r.id)}">Swap for ${esc(shortName(itName(i.r.swap)))}</button>`
    : `<button class="btn ${inModal ? "primary" : "sm"}" type="button" data-act="clash-drop" data-rid="${esc(i.r.id)}">Remove ${esc(i.b.map(x => shortName(itName(x))).join(", "))}</button>`;
  const keep = `<button class="btn${inModal ? "" : " ghost sm"}" type="button" data-act="clash-keep" data-rid="${esc(i.r.id)}">Keep both</button>`;
  return inModal ? `<div class="modal-actions">${keep}<span class="grow"></span>${sw}</div>` : `<div class="wb-acts">${sw}${keep}</div>`;
}
/* just added something that clashes with what's on the list: say so */
function clashPrompt(p, ids) {
  const i = clashIssues(p).find(x => ids.some(id => x.a.includes(id) || x.b.includes(id)));
  if (!i) return false;
  buzz("warn");
  showModal(`<h3>Doesn't work together</h3><p>${clashPair(i)}</p>${i.r.why ? `<p>${esc(i.r.why)}</p>` : ""}${clashActs(i, true)}`);
  return true;
}
/* swap: the other item goes, what works comes in at the same quantity, with its note */
function clashSwap(p, rid) {
  const r = (app.settings.clashes || []).find(x => x.id === rid);
  if (!r || !ITEM.has(r.swap)) return [];
  let n = 0, note = "";
  for (const id of r.b) { const l = p.items[id]; if (!l) continue; n += lineQty(l) - (l.auto || 0); if (!note && l.note) note = l.note; delete p.items[id]; }
  // what a package brought in is swapped by the package itself (see applyDefaults); what you added yourself is swapped here
  const had = p.items[r.swap];
  const ids = [...r.b, ...(n > 0 ? setQty(p, r.swap, (had ? lineQty(had) : 0) + n) : applyDefaults(p))];
  clashSettle(p); touch(p);
  if (!had && note && p.items[r.swap] && !p.items[r.swap].note) p.items[r.swap].note = note;
  return ids;
}
function clashDrop(p, rid) {
  const r = (app.settings.clashes || []).find(x => x.id === rid);
  if (!r) return [];
  for (const id of r.b) delete p.items[id];
  const ids = [...r.b, ...applyDefaults(p)]; clashSettle(p); touch(p);
  return ids;
}

/* coverage check */
/* a camera + lens pair marked as checked ("known, it's fine": a crop mode, a lens for one camera only) stays out of the warning;
   a new pair that doesn't fit shows as usual. all: the checked ones too */
const covKey = (c, l) => c + ">" + l;
function coverageIssues(p, all) {
  const cams = [], lenses = [], ok = p.covOk || {};
  for (const [id, l] of Object.entries(p.items)) {
    const e = ITEM.get(id);
    if (!e) continue;
    if (e.it.camera && e.it.camera.lensCheck && COV_RANK[e.it.camera.sensor] !== undefined) cams.push({ id, e });
    if (e.it.lens && e.it.lens.coverage && COV_RANK[e.it.lens.coverage] !== undefined) lenses.push({ id, e });
  }
  const out = [];
  for (const c of cams) {
    const small = lenses.filter(x => COV_RANK[x.e.it.lens.coverage] < COV_RANK[c.e.it.camera.sensor] && (all || !ok[covKey(c.id, x.id)]));
    if (small.length) out.push({ cam: c, lenses: small });
  }
  return out;
}
function issueText(i) {
  const cs = i.cam.e.it.camera;
  return `${i.cam.e.it.name} is ${COV_LABEL[cs.sensor] || cs.sensor}, but ${i.lenses.map(x => `${x.e.it.name} (${COV_LABEL[x.e.it.lens.coverage] || x.e.it.lens.coverage})`).join(", ")} ${i.lenses.length === 1 ? "covers" : "cover"} a smaller image circle.`;
}
// the Camera List's warning: each line with a ✓ to mark it checked; the checked ones fold into one quiet line that opens them again
function covBoxHtml(p, issues) {
  const ok = p.covOk || {}, done = coverageIssues(p, true).map(i => ({ ...i, lenses: i.lenses.filter(x => ok[covKey(i.cam.id, x.id)]) })).filter(i => i.lenses.length);
  const nDone = done.reduce((n, i) => n + i.lenses.length, 0), open = app.covShow === p.id;
  const line = (i, on) => `<p class="cov-line${on ? " ok" : ""}"><button class="cov-ok" type="button" data-act="${on ? "cov-un" : "cov-ok"}" data-id="${esc(i.cam.id)}" role="checkbox" aria-checked="${on}" aria-label="${on ? "Show this warning again" : "Checked: it's fine"}" title="${on ? "Show it again" : "Checked: it's fine"}">${PC_CK}</button><span>${esc(issueText(i))}</span></p>`;
  return (issues.length ? `<div class="warnbox cov-box" role="alert"><b>Coverage warning</b>${issues.map(i => line(i, false)).join("")}</div>` : "")
    + (nDone ? `<div class="cov-done"><button class="cov-quiet" type="button" data-act="cov-show" aria-expanded="${open}">${PC_CK}<span>${nDone} coverage note${nDone === 1 ? "" : "s"} checked</span><span class="cov-sh">${open ? "hide" : "show"}</span></button>${open ? done.map(i => line(i, true)).join("") : ""}</div>` : "");
}
function coverageAlert(p, id) {
  const e = ITEM.get(id);
  if (!e || !(e.it.lens || e.it.camera)) return "";
  const issues = coverageIssues(p).filter(i => i.cam.id === id || i.lenses.some(x => x.id === id));
  if (!issues.length) return "";
  return `<h3>Coverage warning</h3>${issues.map(i => `<p>${esc(issueText(i))}</p>`).join("")}
    <p class="hint">Expect vignetting unless you shoot a cropped mode (for example S35 on a full-frame camera).</p>`;
}
/* a dialog keeps the keyboard inside it (Tab and Shift+Tab go round its own controls), and on closing gives focus back to what
   opened it (launch audit V19) */
let modalOpener = null;
const MODAL_FOCUS = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("keydown", e => {
  if (e.key !== "Tab") return;
  const m = document.getElementById("modal"); if (!m) return;
  const f = [...m.querySelectorAll(MODAL_FOCUS)].filter(x => x.offsetParent !== null || x === document.activeElement); if (!f.length) return;
  const first = f[0], last = f[f.length - 1], at = document.activeElement;
  if (!m.contains(at)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
});
function showModal(html) {
  const was = document.getElementById("modal");
  if (!was) { const a = document.activeElement; modalOpener = a && a !== document.body ? a : null; }
  was?.remove();
  const m = document.createElement("div");
  m.className = "modal"; m.id = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div class="modal-card">${html}</div>`;
  document.body.appendChild(m);
  ltFit();   // a set's lens table at its widest that fits, before the sheet is painted
  fitToKeyboard();
  m.querySelector(".btn.primary")?.focus();
  navSync();
}
/* a drawer closes when pulled down by its top (the grab line, the title row): it follows the finger, and past a third of
   its height or 90 px (or a quick flick) it slides away; let go sooner and it springs back */
const pull = { card: null, y: 0, dy: 0, t: 0 };
document.addEventListener("touchstart", e => {
  pull.card = null;
  const m = document.getElementById("modal"), card = m && m.querySelector(".modal-card"); if (!card || e.touches.length !== 1 || !card.contains(e.target)) return;
  if (e.target.closest("button, input, select, textarea, a, [data-act]")) return;
  const y = e.touches[0].clientY, top = card.getBoundingClientRect().top;
  if (y - top > 64) return;  // only the top of the drawer pulls it
  Object.assign(pull, { card, y, dy: 0, t: Date.now() }); card.style.transition = "none";
}, { passive: true });
document.addEventListener("touchmove", e => {
  if (!pull.card) return;
  pull.dy = Math.max(0, e.touches[0].clientY - pull.y);
  pull.card.style.transform = `translateY(${pull.dy}px)`;
  if (pull.dy > 4 && e.cancelable) e.preventDefault();
}, { passive: false });
const pullEnd = () => {
  const card = pull.card; if (!card) return; pull.card = null;
  const h = card.offsetHeight, fast = pull.dy > 40 && Date.now() - pull.t < 260;
  if (pull.dy > Math.min(90, h / 3) || fast) {
    card.style.transition = "transform .18s ease-in"; card.style.transform = `translateY(${h + 40}px)`;
    setTimeout(() => { if (card.isConnected) closeModal(); }, 170);
  } else { card.style.transition = "transform .2s cubic-bezier(.2,.8,.2,1)"; card.style.transform = ""; setTimeout(() => { card.style.transition = ""; }, 220); }
};
document.addEventListener("touchend", pullEnd); document.addEventListener("touchcancel", pullEnd);
/* a dialog stays above the on-screen keyboard: it takes only the part of the screen the keyboard leaves, and the field being typed in scrolls into view */
function fitToKeyboard() {
  const vv = window.visualViewport, m = document.getElementById("modal");
  if (!vv || !m) return;
  m.style.top = vv.offsetTop + "px"; m.style.height = vv.height + "px"; m.style.bottom = "auto";
  m.classList.toggle("kb", window.innerHeight - vv.height > 120);
}
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => document.body.classList.toggle("kb-up", window.innerHeight - window.visualViewport.height > 120));
if (window.visualViewport) { window.visualViewport.addEventListener("resize", fitToKeyboard); window.visualViewport.addEventListener("scroll", fitToKeyboard); }
document.addEventListener("focusin", e => {
  const t = e.target;
  if (!t || !t.closest || !t.closest("#modal") || !/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
  setTimeout(() => { if (document.activeElement === t) { fitToKeyboard(); t.scrollIntoView({ block: "nearest" }); } }, 320);
});
/* typing anywhere in the app. A search field moves to the top of the part of the screen the keyboard leaves (under any sticky bar),
   so what it brings up shows under it. Any other field stays snug on the keyboard: if the keyboard covers it, its row (or its group
   of rows, when that fits) comes up to sit just above the keyboard, with no gap; a field already in view stays where it is */
const KB_FIELD = /^(INPUT|TEXTAREA)$/, KB_SKIP = /^(checkbox|radio|button|submit|range|color|file)$/;
const kbSearch = t => t.type === "search" || (t.dataset && t.dataset.sug === "search");
function kbRoom() { const vv = window.visualViewport; if (!vv) return; document.body.style.setProperty("--kbh", Math.max(0, Math.round(window.innerHeight - vv.height)) + "px"); }
function kbLift() {
  const t = document.activeElement, vv = window.visualViewport;
  if (!t || !KB_FIELD.test(t.tagName) || KB_SKIP.test(t.type) || t.closest("#modal") || !vv) return;
  kbRoom();
  const bar = [...document.querySelectorAll(".bar")].map(b => b.getBoundingClientRect()).find(r => r.height && r.top <= 1 && r.bottom > 0);
  const top = vv.offsetTop + (bar ? bar.bottom : 0) + 12, room = vv.height, bottom = vv.offsetTop + vv.height - 12;
  if (kbSearch(t)) {
    if (t.closest(".sbar")) return;   // Add Gear's and the Camera List's search (Ofir 24.12): a tap keeps the page where it was, the bar's field never carries the list away
    // a search pinned at the top right now (Find a lens, Ofir 23.12): scrolling can't move it, it would only carry the list away under it.
    // A sticky row not stuck yet (the Camera List's tools at the page's top) is lifted as before
    for (let e = t.parentElement; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e);
      if (c.position === "fixed" || c.position === "sticky" && e.getBoundingClientRect().top <= (parseFloat(c.top) || 0) + 1) return; }
    const r = t.getBoundingClientRect();
    if (r.top >= top && r.bottom <= top + room * 0.45) return;  // already comfortably in view (top half of what's left above the keyboard)
    window.scrollBy({ top: r.top - top, behavior: "smooth" }); return;
  }
  const fits = x => x && x.getBoundingClientRect().height <= bottom - top;
  const blk = [t.closest(".cam-grp, .field"), t.closest(".cam-row, label, li, .row2")].find(fits) || t, r = blk.getBoundingClientRect();
  if (r.top >= top && r.bottom <= bottom) return;
  window.scrollBy({ top: r.bottom - bottom, behavior: "smooth" });
}
document.addEventListener("focusin", e => {
  const t = e.target;
  if (!t || !KB_FIELD.test(t.tagName) || KB_SKIP.test(t.type) || t.closest("#modal")) return;
  // room below only as tall as the keyboard (a search field may rise to the top, so it gets more)
  document.body.classList.add("kb-room"); document.body.classList.toggle("kb-room-top", kbSearch(t)); kbRoom();
  setTimeout(kbLift, 60); setTimeout(kbLift, 380);
});
document.addEventListener("focusout", () => setTimeout(() => { const a = document.activeElement; if (!a || !KB_FIELD.test(a.tagName)) document.body.classList.remove("kb-room", "kb-room-top"); }, 200));
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { kbRoom(); if (document.body.classList.contains("kb-up")) kbLift(); });
/* ---------- memory for typed text: names and words used before come back as suggestions under the field ---------- */
const HIST_MAX = 15, histNorm = x => String(x || "").trim().toLowerCase();
function histAdd(key, val) {
  val = String(val || "").trim(); if (!key || val.length < 2 || val.length > 80) return;
  const hs = app.settings.hist || (app.settings.hist = {}), list = hs[key] || (hs[key] = []), n = histNorm(val), i = list.findIndex(x => histNorm(x) === n);
  if (i === 0 && list[0] === val) return;
  if (i >= 0) list.splice(i, 1);
  list.unshift(val); if (list.length > HIST_MAX) list.length = HIST_MAX;
  touchSettings();
}
function histFor(key, typed) {
  const list = (app.settings.hist || {})[key] || [], q = histNorm(typed);
  if (!q) return [];  // nothing typed yet: no list, suggestions only appear once typing starts
  return list.filter(x => histNorm(x) !== q && (!q || histNorm(x).includes(q) || qHit(x, q))).slice(0, 5);
}
function histDrop(key, val) {
  const list = (app.settings.hist || {})[key]; if (!list) return;
  const i = list.indexOf(val); if (i >= 0) { list.splice(i, 1); touchSettings(); }
}
let sugEl = null, sugIn = null, sugMute = 0;
function sugHide() { if (sugEl) { sugEl.remove(); sugEl = null; } sugIn = null; }
function sugPlace() {
  if (!sugEl || !sugIn) return;
  if (!sugIn.isConnected) { sugHide(); return; }
  // pinned to its field (Design 28.12): in the layer that carries it, so it scrolls with it; placed on show, on typing and when the keyboard comes
  const r = sugIn.getBoundingClientRect(), vv = window.visualViewport, o = sugEl.offsetParent, sc = o && o !== document.body && /auto|scroll/.test(getComputedStyle(o).overflowY) ? o.getBoundingClientRect() : null;
  const lim = Math.min(vv ? vv.offsetTop + vv.height : innerHeight, sc ? sc.top + o.clientTop + o.clientHeight : Infinity), roof = Math.max(vv ? vv.offsetTop : 0, sc ? sc.top : 0);
  sugEl.style.width = Math.min(r.width, innerWidth - 16) + "px"; const h = sugEl.offsetHeight;
  let top = r.bottom + 4; if (top + h > lim - 4) top = Math.max(roof + 4, r.top - h - 4);
  pinAt(sugEl, { left: Math.max(8, r.left), top });
}
function sugShow(inp) {
  if (Date.now() < sugMute) return;
  const items = histFor(inp.dataset.sug, inp.value);
  if (!items.length) { sugHide(); return; }
  if (!sugEl || !sugEl.isConnected) { sugEl = document.createElement("ul"); sugEl.className = "sug"; sugEl.setAttribute("role", "listbox"); }
  const host = pinHost(inp, true); if (sugEl.parentNode !== host) host.appendChild(sugEl);
  sugIn = inp;
  sugEl.innerHTML = items.map(v => `<li role="option"><button type="button" class="sug-pick" data-v="${esc(v)}">${esc(v)}</button><button type="button" class="sug-x" data-v="${esc(v)}" aria-label="Forget ${esc(v)}">×</button></li>`).join("");
  sugPlace();
}
if (typeof document !== "undefined" && document.addEventListener) {
  const rec = t => { if (t && t.dataset && t.dataset.sug) histAdd(t.dataset.sug, t.value); };
  document.addEventListener("focusin", e => { const t = e.target; if (t && t.dataset && t.dataset.sug) { t.setAttribute("autocomplete", "off"); sugShow(t); } });
  document.addEventListener("input", e => { const t = e.target; if (t && t.dataset && t.dataset.sug) sugShow(t); });
  /* brackets in Hebrew: some phone keyboards send ( and ) the other way round, so in Hebrew text they come out reversed.
     Whichever bracket key is pressed, a bracket opens unless an earlier one is still open, then it closes it.
     Not after English text, and not after a digit or : ; = (a list number, a smiley) */
  const brField = t => t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && /^(text|search|)$/.test(t.getAttribute("type") || "")));
  const brWant = (t, at, ch) => {
    const before = t.value.slice(0, at);
    for (let i = before.length - 1; i >= 0; i--) { const c = before[i]; if (/[A-Za-z]/.test(c)) return ch; if (/[\u0590-\u05FF]/.test(c)) break; }
    if (/[0-9:;=]$/.test(before)) return ch;
    let open = 0; for (const c of before) { if (c === "(") open++; else if (c === ")" && open > 0) open--; }
    return open > 0 ? ")" : "(";
  };
  document.addEventListener("beforeinput", e => {
    const t = e.target; if (!brField(t) || e.isComposing || e.inputType !== "insertText" || (e.data !== "(" && e.data !== ")")) return;
    const s0 = t.selectionStart, s1 = t.selectionEnd; if (s0 == null) return;
    const want = brWant(t, s0, e.data); if (want === e.data) return;
    e.preventDefault(); t.setRangeText(want, s0, s1, "end");
    t.dispatchEvent(new Event("input", { bubbles: true }));
  }, true);
  const brAfter = (t, ch) => {  // the bracket is already in: turn it if it should be the other one
    const at = t.selectionStart; if (!at || t.value[at - 1] !== ch) return;
    const want = brWant(t, at - 1, ch); if (want !== ch) t.setRangeText(want, at - 1, at, "end");
  };
  // keyboards that put the bracket in without a beforeinput that can be changed, or as part of a word they were composing
  document.addEventListener("input", e => { const t = e.target; if (brField(t) && !e.isComposing && e.inputType && (e.data === "(" || e.data === ")")) brAfter(t, e.data); }, true);
  document.addEventListener("compositionend", e => { const t = e.target, d = e.data || ""; if (brField(t) && /[()]$/.test(d)) setTimeout(() => brAfter(t, d.slice(-1)), 0); }, true);
  // brackets typed before any letter: a field with only neutral characters reads as right-to-left (Hebrew first), so ( and ) land on the right side
  document.addEventListener("input", e => {
    const t = e.target; if (!t || (t.tagName !== "INPUT" && t.tagName !== "TEXTAREA") || t.getAttribute("dir") !== "auto" && t.getAttribute("dir") !== "rtl" || t.dataset.dirset === "no") return;
    if (t.tagName === "INPUT" && !/^(text|search|)$/.test(t.getAttribute("type") || "")) return;
    t.dataset.dirauto = "1";
  }, true);
  document.addEventListener("input", e => {
    const t = e.target; if (!t || t.dataset.dirauto !== "1") return;
    const hasLetter = /[A-Za-z\u0590-\u05FF\u0600-\u06FF]/.test(t.value);
    t.setAttribute("dir", hasLetter ? "auto" : "rtl");
  });
  document.addEventListener("focusout", e => { rec(e.target); if (e.target === sugIn) setTimeout(() => { if (document.activeElement !== sugIn) sugHide(); }, 150); });
  document.addEventListener("keydown", e => { if (e.key === "Enter") rec(e.target); if (e.key === "Escape" && sugEl) sugHide(); });
  document.addEventListener("submit", e => { for (const t of e.target.querySelectorAll("[data-sug]")) rec(t); }, true);
  // a tap on a suggestion acts at once: the field keeps its focus and the keyboard stays up
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest && e.target.closest(".sug button"); if (!b || !sugIn) return;
    e.preventDefault(); const inp = sugIn, v = b.dataset.v;
    if (b.classList.contains("sug-x")) { histDrop(inp.dataset.sug, v); sugShow(inp); return; }
    // the list fades but stays under the finger a moment, so the tap that follows lands on it and not on the field beneath
    const el = sugEl; sugEl = null; sugIn = null; sugMute = Date.now() + 500; if (el) { el.style.opacity = "0"; setTimeout(() => el.remove(), 450); }
    inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); histAdd(inp.dataset.sug, v);
  }, true);
  window.addEventListener("resize", sugPlace); if (window.visualViewport) window.visualViewport.addEventListener("resize", sugPlace);   // the keyboard came or went; scrolling needs nothing
}
function closeModal() {
  app.camPend = null;   // + a camera's waiting card: closing its picker drops it (Ofir 29.12)
  if (impMicSt) impMicStop();   // dictating into a sheet that closes: the mic stops with it
  const m = document.getElementById("modal"); if (m) { m.remove(); navSync(); const o = modalOpener; modalOpener = null; if (o && o.isConnected && o.focus && !/^(INPUT|TEXTAREA|SELECT)$/.test(o.tagName)) try { o.focus({ preventScroll: true }); } catch (e) {} }
  if (rfPending) { rfPending = null; setTimeout(rfInboxRun, 0); }   // a form's sheet closed unsaved: the next one from mail, if any
}

/* the phone's back button steps back through the app (the standalone app only): a dialog, the preview,
   an open line, selecting several, then up a screen. On the productions screen it leaves the app. */
const NAV = { on: false, guard: false, skip: false };
try { NAV.on = !!window.AC_CONFIG && !!window.history && typeof history.pushState === "function"; } catch (e) {}
// the app puts each page back where it was (histPop); the browser's own restoring, after the phone's back, put it at the top again (31.12)
try { if (NAV.on && "scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
const navDeep = () => !!(document.getElementById("modal") || document.getElementById("preview") || app.sel || selMode.on || !["home", "welcome"].includes(app.view));
function navSync() {
  if (!NAV.on || NAV.skip) return;
  const deep = navDeep();
  try {
    if (deep && !NAV.guard) { history.pushState({ ac: 1 }, ""); NAV.guard = true; }
    else if (!deep && NAV.guard) { NAV.guard = false; NAV.skip = true; history.back(); }  // back on the first screen: drop the extra step
  } catch (e) {}
}
/* where you've been: back (the phone's or the ‹ on the page) returns to the page you came from, as you left it.
   The productions page is the start: arriving there clears the way back, and back there leaves the app.
   A tab inside a production isn't a page of its own, and the production form is passed over on the way back */
const hist = { stack: [], last: null, popping: false };
const pageKey = () => { const p = app.view === "production" ? cur() : null;
  return app.view === "production" ? "p:" + ((p && mainOf(p)) || p || {}).id : app.view; };  // a catalog's house and a rules kind are switches on one page
const pageSnap = () => ({ key: pageKey(), view: app.view, pid: app.pid, tab: app.tab, mcMode: app.mcMode, rulesTo: app.rulesTo, browseP: app.browseP, setFrom: app.setFrom, scroll: 0 });
function histTrack() {
  const key = pageKey(), last = hist.last;
  if (last && last.key !== key && !hist.popping) {
    const top = hist.stack[hist.stack.length - 1];
    if (["form", "welcome"].includes(last.view)) { if (top && top.key === key) hist.stack.pop(); }  // a form passed over: back on the page it came from
    else { hist.stack.push(last); if (hist.stack.length > 30) hist.stack.shift(); }
  }
  if (app.view === "home" || app.view === "welcome") hist.stack.length = 0;
}
function histPop() {
  const s = hist.stack.pop();
  if (!s || (s.view === "production" && !findProd(s.pid)) || (s.view === "browse" && !s.browseP)) { hist.stack.length = 0; app.view = "home"; app.pid = null; app.editing = null; app.lq = ""; app.fq = ""; render(); window.scrollTo(0, 0); return; }
  hist.popping = true;
  try { Object.assign(app, { view: s.view, pid: s.pid, tab: s.tab, mcMode: s.mcMode, rulesTo: s.rulesTo, browseP: s.browseP, setFrom: s.setFrom, editing: null, dupFrom: null }); render(); }
  finally { hist.popping = false; }
  window.scrollTo(0, s.scroll || 0);
  // again once the page's menus are made (a microtask after the drawing, before it is painted): the List picker grew 17px after the
  // first scroll, and the page came back that far off where it was left (31.12)
  if (typeof queueMicrotask === "function") queueMicrotask(() => { if (app.view === s.view) window.scrollTo(0, s.scroll || 0); });
}
function stepBack() {
  if (typeof addMenuBtn !== "undefined" && addMenuBtn) { addMenuClose(true); return; }   // Add Gear's "+" menu: Back closes it first
  if (typeof qa !== "undefined" && qa && !document.getElementById("modal")) { qaClose(); return; }   // the Camera List's add row, open: Back closes it
  if (document.getElementById("modal")) { closeModal(); return; }
  if (document.getElementById("preview")) { closePreview(); return; }
  if (app.view === "production" && app.editing) { app.editing = null; rerenderKeepScroll(); return; }
  if (app.sel) { app.sel = null; render(); return; }
  if (selMode.on) { selDone(); return; }   // picking catalog items: Back ends it, like Done
  if (app.view !== "home") histPop();
}
window.addEventListener("popstate", () => {
  if (!NAV.on) return;
  if (NAV.skip) { NAV.skip = false; navSync(); return; }
  NAV.guard = false; NAV.skip = true;
  try { stepBack(); } finally { NAV.skip = false; }
  navSync();
});

/* motors for a hand unit: the items in the house's Motors group */
const MOTOR_HOST = /\bhi-?5\b|\bwcu-?\d\b|wireless compact unit/i;
function motorsFor(h) {
  const out = [];
  for (const e of ITEM.values()) {
    if (e.h !== h) continue;
    const g = grpOf(e.it, e.s);
    if (g === "Motors" || (e.s.id === "follow_focus" && /\bmotor\b|cforce|\bclm-?\d/i.test(e.it.name) && !/controller|zoom/i.test(e.it.name))) out.push(e);
  }
  return out.sort((a, b) => a.ord - b.ord);
}
// motors already on the list (Ofir 21.12): a hand unit asks for motors only when the list has none
const motorsOn = (p, h) => motorsFor(h).some(m => p.items[m.it.id] && lineQty(p.items[m.it.id]) > 0);
function motorPicker(p, hostId) {
  const e = ITEM.get(hostId); if (!e) return;
  const list = motorsFor(e.h);
  if (!list.length) return;
  showModal(`<form class="form dialog" id="motorForm" data-host="${esc(hostId)}" autocomplete="off">
    <h3 class="plain">Motors for ${esc(e.it.name)}</h3>
    <p class="hint">Which motors go with it? Pick how many of each, for focus, iris and zoom.</p>
    <ul class="pick-list">${list.map(m => `<li><span class="info"><span class="nm-row"><span class="nm">${esc(m.it.name)}</span>${linkHtml(m.it, m.h)}</span><span class="specs">${p.items[m.it.id] ? `<span>${lineQty(p.items[m.it.id])} already on the list</span>` : ""}</span></span>
      <span class="stepper sm"><button type="button" data-act="pk-dec" data-id="${esc(m.it.id)}" aria-label="Fewer">−</button><input type="number" min="0" max="9" inputmode="numeric" value="0" data-pick="${esc(m.it.id)}" aria-label="${esc(m.it.name)} to add"><button type="button" data-act="pk-inc" data-id="${esc(m.it.id)}" aria-label="More">+</button></span></li>`).join("")}</ul>
    <div class="modal-actions"><button class="btn" type="button" data-act="modal-close">Skip</button><span class="grow"></span><button class="btn primary" type="submit">Add motors</button></div>
  </form>`);
}

/* cards for a camera just added (Ofir, 26.11): its card types from the house's catalog, nothing picked ahead; the user sets how many.
   Cards already on the list (a package's) show how many; not asked once the user said "Don't ask again" */
function cardsFor(p, e) {
  const types = (e.it.camera && !e.it.camera.film && e.it.camera.media) || []; if (!types.length) return [];
  const out = [];
  // by the card's own kind, wherever the catalog has moved it since (Ofir 17.12: Utopia's Codex drives, moved to a folder of his own, weren't found)
  for (const t of types) { const cs = []; for (const [id, x] of ITEM) if (x.h === e.h && (cardKind(id, x) === t || (isCardSub(x.s) && cardType(x) === t))) cs.push(x); out.push([t, cs.sort((a, b) => capGB(a.it.name) - capGB(b.it.name) || a.ord - b.ord)]); }
  return out;
}
/* what the camera's package just brought for it (Ofir 18.12): cards, a reader, both or neither. The question after a camera asks only
   for what the package didn't bring: cards and a reader, only a reader, only cards, or nothing at all */
function readersFor(e) {
  const out = [];
  for (const t of (e.it.camera && !e.it.camera.film && e.it.camera.media) || []) { const r = resolveReader(t, e.h.id); if (r && ITEM.has(r.id) && !out.some(o => o.it.id === r.id)) out.push(ITEM.get(r.id)); }
  return out;
}
function pkgBrings(p, camId, changed) {
  const e = ITEM.get(camId), cards = new Set(cardChoices(e, p.houseId).map(c => c.id)), rds = new Set(readersFor(e).map(x => x.it.id));
  const got = changed.filter(id => p.items[id] && p.items[id].auto > 0);
  return { cards: got.some(id => cards.has(id) || id.startsWith("auto-card-")),
    reader: got.some(id => rds.has(id) || id.startsWith("auto-reader-") || ITEM.get(id)?.s.id === "card_readers") };
}
function cardPicker(p, camId, has = {}) {
  if (app.settings.noCardAsk || typeof document === "undefined" || document.getElementById("modal")) return;
  const e = ITEM.get(camId); if (!e || !e.it.camera) return;
  const groups = has.cards ? [] : cardsFor(p, e), rds = has.reader ? [] : readersFor(e);
  if (!groups.length && !rds.length) return;
  const row = m => `<li><span class="info"><span class="nm-row"><span class="nm">${esc(m.it.name)}</span>${linkHtml(m.it, m.h)}</span>${p.items[m.it.id] ? `<span class="specs"><span>${lineQty(p.items[m.it.id])} already on the list</span></span>` : ""}${genNote(m.it.id) ? `<span class="inote">${esc(genNote(m.it.id))}</span>` : ""}</span>
      <span class="stepper sm"><button type="button" data-act="pk-dec" data-id="${esc(m.it.id)}" aria-label="Fewer">−</button><input type="number" min="0" max="9" inputmode="numeric" value="0" data-pick="${esc(m.it.id)}" aria-label="${esc(m.it.name)} to add"><button type="button" data-act="pk-inc" data-id="${esc(m.it.id)}" aria-label="More">+</button></span></li>`;
  const kinds = esc(((e.it.camera.media) || []).join(" and ")), only = !groups.length;
  const head = only ? `A reader for the ${esc(shortName(e.it.name))}` : `Cards for the ${esc(shortName(e.it.name))}`;
  const say = only ? `Its package brings ${kinds} cards, and no reader. Add one from ${esc(e.h.name)}?`
    : `It records on ${kinds}. Pick how many ${rds.length ? "cards and readers" : "of each card"} from ${esc(e.h.name)}.`;
  const go = groups.some(g => g[1].length) || rds.length ? `<button class="btn primary" type="submit">${only ? "Add reader" : rds.length ? "Add to list" : "Add cards"}</button>` : "";
  showModal(`<form class="form dialog" id="cardForm" autocomplete="off">
    <h3 class="plain">${head}</h3>
    <p class="hint">${say}</p>
    ${groups.map(([t, cs]) => `<div class="card-grp"><span class="lbl">${esc(t)}</span>${cs.length ? `<ul class="pick-list">${cs.map(row).join("")}</ul>` : `<p class="hint">${esc(e.h.name)}'s catalog has no ${esc(t)}. Add one by hand in Add Gear.</p>`}</div>`).join("")}
    ${rds.length ? `<div class="card-grp rd-grp"><span class="lbl">Card reader</span><ul class="pick-list">${rds.map(row).join("")}</ul></div>` : ""}
    <div class="modal-actions card-acts"><button class="btn ghost sm" type="button" data-act="card-noask">Don't ask again</button><span class="grow"></span><button class="btn" type="button" data-act="modal-close">Not now</button>${go}</div>
  </form>`);
}

/* quantity changes */
let bulkAdd = false;
function setQty(p, id, qty, field) {
  qty = clampQ(qty);
  const wasNew = !p.items[id];
  let l = wlFix(p.items[id]);
  const last = !!(field && l && l.tx !== undefined && qty === 0 && !(field === "tx" ? l.rx : l.tx));  // its last transmitter or receiver taken away: the line goes
  const und = !wasNew && qty === 0 && (!field || last) ? snapItems(p) : null, gone = und ? p.items[id].name : "";
  if (!l) {
    if (qty === 0 || !ITEM.has(id)) return [];
    l = p.items[id] = lineFromCatalog(id);
    if (l.tx !== undefined) { l.sets = qty; l.tx = qty; l.rx = qty; }
    else l.qty = qty;
  } else if (field && l.tx !== undefined && wlEven(id, l)) {
    l.tx = qty; l.rx = qty; if (!qty) delete p.items[id];   // 1:1 only: one more transmitter is one more set
  } else if (field && l.tx !== undefined) {
    l[field] = qty;  // a transmitter or a receiver counted on its own: the line is then so many TX and so many RX, no longer sets
    if (!l.tx && !l.rx) delete p.items[id];
  } else if (l.tx !== undefined) {
    if (wlBal(l)) { l.tx = qty; l.rx = qty; }  // whole sets: each is one TX and one RX
    else { const d = qty - lineQty(l); l.tx = Math.max(0, (l.tx || 0) + d); l.rx = Math.max(0, (l.rx || 0) + d); }  // uneven: one more (or less) of each
    if (qty === 0 || (!l.tx && !l.rx)) delete p.items[id];
  } else {
    l.qty = qty;
    if (qty === 0) delete p.items[id];
  }
  if (p.items[id]) { const x = p.items[id]; x.qty = lineQty(x); if (x.tx !== undefined) x.sets = x.qty; }
  const changed = [id];
  changed.push(...applyDefaults(p));
  clashSettle(p);
  const adds = lastAutoAdds;
  touch(p);
  const cov = wasNew && p.items[id] && !bulkAdd ? coverageAlert(p, id) : "";
  if (cov) {
    const e = ITEM.get(id);
    showModal(cov + `<div class="modal-actions"><button class="btn" type="button" data-act="modal-undo" data-id="${esc(id)}">Remove ${esc(shortName(e.it.name))}</button><button class="btn primary" type="button" data-act="modal-close">Keep it</button></div>`);
  }
  const clash = !cov && wasNew && !!p.items[id] && typeof document !== "undefined" && !document.getElementById("modal") ? clashPrompt(p, [id]) : false;
  delete p._w;
  notifyDefaults(adds);
  // an ARRI hand unit (Hi-5, WCU-4) needs motors: ask which ones
  if (wasNew && p.items[id] && !cov && !clash && MOTOR_HOST.test(ITEM.get(id)?.it.name || "")) { if (!bulkAdd && !motorsOn(p, ITEM.get(id).h)) motorPicker(p, id); }
  else if (wasNew && p.items[id] && !cov && !clash && !bulkAdd && ITEM.get(id)?.it.camera) { const has = pkgBrings(p, id, changed); if (!has.cards || !has.reader) cardPicker(p, id, has); }
  if (und && !p.items[id]) undoable("Removed", gone, und);
  else if (wasNew && p.items[id] && !cov && !clash) buzz("add");
  return changed;
}

/* favorites */
const favKeyCustom = (name, section) => "c:" + flat(name) + ":" + section;
function isFav(key) { return !!app.settings.favorites[key]; }
function toggleFav(key, info) {
  if (app.settings.favorites[key]) delete app.settings.favorites[key];
  else app.settings.favorites[key] = info;
  touchSettings();
}
function starBtn(key, info) {
  const on = isFav(key);
  return `<button class="star" type="button" data-act="star" data-key="${esc(key)}" data-name="${esc(info.name)}" data-section="${esc(info.section)}" aria-pressed="${on}" aria-label="${on ? "Remove from favorites" : "Add to favorites"}">${on ? "★" : "☆"}</button>`;
}

/* light / dark: Auto follows the device (or the page host); Light and Dark are kept on this device */
const THEME_ICONS = {
  auto: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>`,
  light: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  dark: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>` };
const SHARE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"></path><path d="m7.5 7.5 4.5-4.5 4.5 4.5"></path><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"></path></svg>`;
const THEME_NAMES = { auto: "Auto (follows your device)", light: "Light", dark: "Dark" };
// the page always carries data-theme="light" or "dark", so the CSS writes its dark theme once; Auto is the device's setting, resolved here
// (and before the first paint by the small script in the page's head, which marks what it set with data-theme-boot)
const sysTheme = () => (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
const theme = { pref: "auto", set: null, host: (r => r && r.getAttribute && !(r.hasAttribute && r.hasAttribute("data-theme-boot")) ? r.getAttribute("data-theme") : null)(document.documentElement) };
try { const v = localStorage.getItem("acTheme"); if (v === "light" || v === "dark" || v === "auto") theme.pref = v; } catch (err) {}
function applyTheme() {
  const root = document.documentElement; if (!root || !root.setAttribute) return;
  const want = theme.pref === "auto" ? (theme.host || sysTheme()) : theme.pref;
  theme.set = want; if (root.getAttribute("data-theme") !== want) root.setAttribute("data-theme", want);
  if (root.removeAttribute) root.removeAttribute("data-theme-boot");
  // the phone's top bar in the page's own color, as chosen here, not as the phone is set (launch audit V8)
  try { const bg = getComputedStyle(root).getPropertyValue("--bg").trim(); if (bg) document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.setAttribute("content", bg); m.removeAttribute("media"); }); } catch (e) {}
  if (typeof lookApply === "function") try { lookApply(); } catch (e) {}
  const b = document.getElementById("themeBtn");
  if (b) { b.innerHTML = THEME_ICONS[theme.pref]; b.setAttribute("aria-label", "Theme: " + THEME_NAMES[theme.pref] + ". Tap to change."); b.title = "Theme: " + THEME_NAMES[theme.pref]; }
  const tt = document.getElementById("toolTheme"); if (tt) { tt.querySelector(".tr-i").innerHTML = THEME_ICONS[theme.pref]; tt.querySelector("small").textContent = THEME_NAMES[theme.pref] + " · tap to change"; }
}
function setTheme(v) {
  if (!["light", "dark", "auto"].includes(v)) return;
  theme.pref = v; try { localStorage.setItem("acTheme", v); } catch (err) {}
  applyTheme();
}
function cycleTheme() {
  theme.pref = theme.pref === "light" ? "dark" : theme.pref === "dark" ? "auto" : "light";
  try { localStorage.setItem("acTheme", theme.pref); } catch (err) {}
  applyTheme(); toast(THEME_NAMES[theme.pref]);
}
// if the page host changes its theme later, remember it for Auto, and keep the user's own choice when they made one
if (typeof MutationObserver !== "undefined" && document.documentElement && document.documentElement.setAttribute) new MutationObserver(() => {
  const v = document.documentElement.getAttribute("data-theme");
  if (v === theme.set) return;   // our own
  theme.host = v; applyTheme();
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
// Auto follows the device when it switches
try { if (typeof window !== "undefined" && window.matchMedia) { const mq = window.matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", () => { if (theme.pref === "auto" && !theme.host) applyTheme(); }); } } catch (e) {}
applyTheme();

/* every other row gets a faint shade; the count starts over under each manufacturer or subcategory heading */
function stripe(root) {
  (root || document).querySelectorAll("ul.items, ul.fav-list, ul.lines").forEach(ul => {
    let n = 0;
    for (const li of ul.children) {
      if (li.classList.contains("mfr-head") || li.classList.contains("fav-head")) { n = 0; continue; }
      if (li.hidden) continue;
      if (li.classList.contains("item") || li.classList.contains("line")) li.classList.toggle("alt", n++ % 2 === 1);
    }
  });
}
// after the page changes: once a frame, not once a change (a long list with everything open changes thousands of nodes)
let domQ = 0;
const domSettle = () => { domQ = 0; stripe(); if (document.getElementsByClassName("pdates1").length) fitDates(); else fitName(); };
const domSoon = () => { if (!domQ) domQ = requestAnimationFrame(domSettle); };
if (typeof MutationObserver !== "undefined" && document.body) new MutationObserver(domSoon).observe(document.body, { childList: true, subtree: true });

