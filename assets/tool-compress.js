// Lockfold image compressor and resizer. Runs entirely in the browser: files are never uploaded.
(() => {
const $ = s => document.querySelector(s);
const drop = $("#drop"), input = $("#file"), out = $("#results");
const kb = n => n < 1024 * 1024 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1) + " MB";
const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));

async function handle(file) {
  if (!/^image\//.test(file.type)) return;
  const bmp = await createImageBitmap(file);
  const max = +$("#max").value || 0, type = $("#fmt").value, target = (+$("#target").value || 0) * 1024;
  const s = max ? Math.min(1, max / Math.max(bmp.width, bmp.height)) : 1;
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const x = c.getContext("2d");
  if (type === "image/jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(bmp, 0, 0, c.width, c.height);
  let q = +$("#q").value / 100, blob = await toBlob(c, type, q);
  if (target && blob.size > target) {   // binary search on quality to hit the size limit
    let lo = 0.05, hi = q, best = null;
    for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2, b = await toBlob(c, type, m); if (b.size <= target) { best = b; lo = m; } else hi = m; }
    blob = best || await toBlob(c, type, 0.05);
  }
  const row = document.createElement("div"); row.className = "res";
  const saved = Math.round((1 - blob.size / file.size) * 100);
  row.innerHTML = `<img alt=""><div><b></b><small>${bmp.width}×${bmp.height} → ${c.width}×${c.height}<br>${kb(file.size)} → <span class="ok">${kb(blob.size)}</span>${saved > 0 ? ` (${saved}% smaller)` : ""}${target && blob.size > target ? ' <span class="warn">· couldn\'t reach the size limit, try a smaller max size</span>' : ""}</small></div><a class="btn2">Download</a>`;
  row.querySelector("img").src = URL.createObjectURL(blob);
  row.querySelector("b").textContent = file.name;
  const a = row.querySelector("a"); a.href = URL.createObjectURL(blob);
  a.download = file.name.replace(/\.[^.]+$/, "") + "-small." + (type === "image/webp" ? "webp" : "jpg");
  out.prepend(row);
  document.dispatchEvent(new Event("lockfold:tooldone"));
}

$("#q").addEventListener("input", () => $("#qv").textContent = $("#q").value);
const go = files => [...files].forEach(handle);
drop.addEventListener("click", () => input.click());
drop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
input.addEventListener("change", () => { go(input.files); input.value = ""; });
["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => go(e.dataTransfer.files));
})();
