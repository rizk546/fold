// Lockfold photo metadata remover. Runs entirely in the browser: files are never uploaded.
// JPEG: removes EXIF/XMP (APP1), IPTC (APP13) and comments without re-encoding. PNG: removes text, EXIF and time chunks.
(() => {
const $ = s => document.querySelector(s);
const drop = $("#drop"), input = $("#file"), out = $("#results");
const kb = n => n < 1024 * 1024 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1) + " MB";

function readExif(buf, start, len) {
  // start = offset of "Exif\0\0"
  const v = new DataView(buf), t = start + 6;
  if (t + 8 > buf.byteLength) return {};
  const le = v.getUint16(t) === 0x4949;
  const u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le);
  const info = {};
  const str = (o, n) => { let s = ""; for (let i = 0; i < n; i++) { const c = v.getUint8(o + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); };
  const rat = o => u32(o) / (u32(o + 4) || 1);
  function ifd(off, tags) {
    const p = t + off; if (p + 2 > buf.byteLength) return;
    const n = u16(p);
    for (let i = 0; i < n; i++) {
      const e = p + 2 + i * 12; if (e + 12 > buf.byteLength) return;
      const tag = u16(e), type = u16(e + 2), cnt = u32(e + 4), vo = e + 8;
      const dataOff = (type === 2 && cnt > 4) || type === 5 ? t + u32(vo) : vo;
      tags(tag, type, cnt, dataOff, vo);
    }
  }
  try {
    let exifPtr = 0, gpsPtr = 0;
    ifd(u32(t + 4), (tag, type, cnt, d, vo) => {
      if (tag === 0x010f) info.make = str(d, cnt);
      if (tag === 0x0110) info.model = str(d, cnt);
      if (tag === 0x0132) info.date = str(d, cnt);
      if (tag === 0x8769) exifPtr = u32(vo);
      if (tag === 0x8825) gpsPtr = u32(vo);
    });
    if (exifPtr) ifd(exifPtr, (tag, type, cnt, d) => { if (tag === 0x9003) info.date = str(d, cnt); });
    if (gpsPtr) {
      const g = {};
      ifd(gpsPtr, (tag, type, cnt, d, vo) => {
        if (tag === 1) g.latRef = String.fromCharCode(v.getUint8(vo));
        if (tag === 3) g.lonRef = String.fromCharCode(v.getUint8(vo));
        if (tag === 2 || tag === 4) { const o = t + u32(vo); g[tag] = rat(o) + rat(o + 8) / 60 + rat(o + 16) / 3600; }
      });
      if (g[2] !== undefined && g[4] !== undefined) {
        info.gps = (g.latRef === "S" ? -g[2] : g[2]).toFixed(4) + ", " + (g.lonRef === "W" ? -g[4] : g[4]).toFixed(4);
      } else info.gps = "present";
    }
  } catch (e) { /* partial info is fine */ }
  return info;
}

function cleanJpeg(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf);
  if (v.getUint16(0) !== 0xFFD8) return null;
  const keep = [b.subarray(0, 2)], found = new Set(); let info = {};
  let p = 2;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xFF) return null;
    const m = b[p + 1];
    if (m === 0xDA) { keep.push(b.subarray(p)); break; } // start of scan: rest is image data
    const len = v.getUint16(p + 2), seg = b.subarray(p, p + 2 + len);
    const id = String.fromCharCode(...b.subarray(p + 4, p + 4 + Math.min(28, len - 2)));
    let drop = false;
    if (m === 0xE1) { drop = true; if (id.startsWith("Exif")) { found.add("EXIF"); info = readExif(buf, p + 4, len - 2); } else found.add("XMP"); }
    else if (m === 0xED) { drop = true; found.add("IPTC"); }
    else if (m === 0xFE) { drop = true; found.add("Comment"); }
    else if (m >= 0xE3 && m <= 0xEF) { drop = true; found.add("App data"); }
    if (!drop) keep.push(seg);
    p += 2 + len;
  }
  return { blob: new Blob(keep, { type: "image/jpeg" }), found, info };
}

function cleanPng(buf) {
  const b = new Uint8Array(buf), v = new DataView(buf);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!sig.every((x, i) => b[i] === x)) return null;
  const keep = [b.subarray(0, 8)], found = new Set();
  let p = 8;
  while (p + 12 <= b.length) {
    const len = v.getUint32(p), type = String.fromCharCode(...b.subarray(p + 4, p + 8));
    const chunk = b.subarray(p, p + 12 + len);
    if (["tEXt", "iTXt", "zTXt", "eXIf", "tIME"].includes(type)) found.add(type === "eXIf" ? "EXIF" : type === "tIME" ? "Time" : "Text");
    else keep.push(chunk);
    p += 12 + len;
    if (type === "IEND") break;
  }
  return { blob: new Blob(keep, { type: "image/png" }), found, info: {} };
}

async function handle(file) {
  const buf = await file.arrayBuffer();
  const row = document.createElement("div"); row.className = "res";
  const url = URL.createObjectURL(file);
  let r = /jpe?g$/i.test(file.type) || /\.jpe?g$/i.test(file.name) ? cleanJpeg(buf) : /png/i.test(file.type) ? cleanPng(buf) : null;
  if (!r) {
    row.innerHTML = `<img alt="" src="${url}"><div><b></b><small class="warn">This file type isn't supported. Use a JPEG or PNG. On iPhone, share the photo as "Most Compatible" to get a JPEG.</small></div>`;
    row.querySelector("b").textContent = file.name; out.prepend(row); return;
  }
  const lines = [];
  if (r.info.gps) lines.push(`<span class="warn">Location: ${r.info.gps === "present" ? "included" : r.info.gps}</span>`);
  if (r.info.make || r.info.model) lines.push("Camera: " + [r.info.make, r.info.model].filter(Boolean).join(" ").replace(/</g, ""));
  if (r.info.date) lines.push("Taken: " + r.info.date.replace(/</g, ""));
  const removed = r.found.size ? `<span class="ok">Removed: ${[...r.found].join(", ")}</span>` : `<span class="ok">No hidden data found</span>`;
  const name = file.name.replace(/(\.[^.]+)?$/, "-clean$1");
  const dl = URL.createObjectURL(r.blob);
  row.innerHTML = `<img alt="" src="${url}"><div><b></b><small>${lines.join("<br>")}${lines.length ? "<br>" : ""}${removed} · ${kb(file.size)} → ${kb(r.blob.size)}</small></div><a class="btn2" download>Download</a>`;
  row.querySelector("b").textContent = file.name;
  const a = row.querySelector("a"); a.href = dl; a.download = name;
  out.prepend(row);
  document.dispatchEvent(new Event("lockfold:tooldone"));
}

const go = files => [...files].forEach(handle);
drop.addEventListener("click", () => input.click());
drop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
input.addEventListener("change", () => { go(input.files); input.value = ""; });
["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => go(e.dataTransfer.files));
})();
