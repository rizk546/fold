// Lockfold photo blur and redact tool. Runs entirely in the browser: the photo is never uploaded.
(() => {
const $ = s => document.querySelector(s);
const drop = $("#drop"), input = $("#file"), stage = $("#stage"), cv = $("#cv"), ctx = cv.getContext("2d");
const controls = $("#controls");
let img = null, boxes = [], mode = "pixel", start = null, live = null;

function load(file) {
  if (!file || !/^image\//.test(file.type)) return;
  const i = new Image();
  i.onload = () => {
    const max = 4000, s = Math.min(1, max / Math.max(i.width, i.height));
    cv.width = Math.round(i.width * s); cv.height = Math.round(i.height * s);
    img = i; boxes = []; draw();
    stage.hidden = false; controls.hidden = false; drop.hidden = true;
  };
  i.src = URL.createObjectURL(file);
}

function pixelate(x, y, w, h) {
  if (w < 2 || h < 2) return;
  const n = Math.max(6, Math.round(Math.max(cv.width, cv.height) / 60));
  const sw = Math.max(1, Math.round(w / n)), sh = Math.max(1, Math.round(h / n));
  const t = document.createElement("canvas"); t.width = sw; t.height = sh;
  const tc = t.getContext("2d"); tc.imageSmoothingEnabled = true;
  tc.drawImage(cv, x, y, w, h, 0, 0, sw, sh);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(t, 0, 0, sw, sh, x, y, w, h); ctx.imageSmoothingEnabled = true;
}

function draw() {
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  for (const b of boxes) {
    if (b.mode === "black") { ctx.fillStyle = "#000"; ctx.fillRect(b.x, b.y, b.w, b.h); }
    else { pixelate(b.x, b.y, b.w, b.h); pixelate(b.x, b.y, b.w, b.h); }
  }
  if (live) { ctx.strokeStyle = "#FF6A3D"; ctx.lineWidth = Math.max(2, cv.width / 400); ctx.setLineDash([8, 6]); ctx.strokeRect(live.x, live.y, live.w, live.h); ctx.setLineDash([]); }
}

function pt(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
}
const rect = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
cv.addEventListener("pointerdown", e => { if (!img) return; cv.setPointerCapture(e.pointerId); start = pt(e); });
cv.addEventListener("pointermove", e => { if (!start) return; live = rect(start, pt(e)); draw(); });
cv.addEventListener("pointerup", e => {
  if (!start) return; const r = rect(start, pt(e)); start = null; live = null;
  if (r.w > 4 && r.h > 4) boxes.push({ ...r, mode }); draw();
});

document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
  mode = b.dataset.mode; document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === b));
}));
$("#undo").addEventListener("click", () => { boxes.pop(); if (img) draw(); });
$("#new").addEventListener("click", () => { img = null; boxes = []; stage.hidden = true; controls.hidden = true; drop.hidden = false; });
$("#save").addEventListener("click", () => {
  live = null; draw();
  const type = $("#fmt").value;
  cv.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "redacted." + (type === "image/png" ? "png" : "jpg"); a.click();  document.dispatchEvent(new Event("lockfold:tooldone")); }, type, 0.92);
});

drop.addEventListener("click", () => input.click());
drop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
input.addEventListener("change", () => { load(input.files[0]); input.value = ""; });
["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => load(e.dataTransfer.files[0]));
})();
