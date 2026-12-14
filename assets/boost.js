// Lockfold sign-up boosters: in-article sign-up box, after-tool sign-up box and a sticky bar on phones.
// Loaded before the page's own form script, so the boxes it adds are wired up like the others.
(() => {
const PERK = "Waitlist members get the beta first.";
const CHECKLIST = "/assets/lockfold-iphone-photo-privacy-checklist.pdf";
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } },
                set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

function formBox(title, text, extraClass) {
  const d = document.createElement("div");
  d.className = "lfbox " + (extraClass || "");
  d.innerHTML = `<div class="lfbox-copy"><h3></h3><p></p></div>
  <div class="form">
    <form class="signup" novalidate>
      <label class="hp">Leave this empty <input type="text" name="company" tabindex="-1" autocomplete="off"></label>
      <input type="email" name="email" placeholder="Your email address" autocomplete="email" aria-label="Email address" required>
      <button class="btn" type="submit">Join the waitlist</button>
    </form>
    <p class="err" role="alert"></p>
    <p class="fine">Launch news only. Unsubscribe any time. <a href="/privacy/">Privacy policy</a></p>
    <div class="done" role="status"><strong>You're on the list.</strong><p>We'll email you when the beta opens. <a href="${CHECKLIST}" download>Download your free iPhone Photo Privacy Checklist (PDF)</a></p></div>
  </div>`;
  d.querySelector("h3").textContent = title;
  d.querySelector(".lfbox-copy p").textContent = text;
  return d;
}

const prose = document.querySelector("main .prose");
const tool = document.querySelector(".tool");

// 1. In-article box on guides, scenarios, comparisons and feature pages
if (prose && !tool) {
  const hs = [...prose.querySelectorAll(":scope > h2")];
  let at = hs.find(h => /where lockfold fits|how lockfold|where it differs|which should you choose/i.test(h.textContent))
        || hs.find(h => /faq|sources|references/i.test(h.textContent) || h.id === "faq") || hs[2];
  if (at) prose.insertBefore(formBox("Want your private photos locked properly?",
      "Lockfold keeps photos and videos encrypted on your iPhone, opened only with Face ID and never uploaded. " + PERK, "lfbox-inline"), at);
}

// 2. After-tool box: shown once a tool has done its job
if (tool) {
  const box = formBox("Done ✅ Want every private photo protected like this?",
    "Lockfold keeps photos and videos locked on your iPhone: encrypted, Face ID only, never uploaded. " + PERK, "lfbox-tool");
  box.hidden = true;
  tool.after(box);
  document.addEventListener("lockfold:tooldone", () => { if (box.hidden) { box.hidden = false; } }, { once: true });
}

// 3. Sticky bar on phones
if (!store.get("lf_joined") && !store.get("lf_bar_closed")) {
  const bar = document.createElement("div");
  bar.className = "lfbar";
  bar.innerHTML = `<span>🔒 Get the Lockfold beta first. <b>Join the waitlist.</b></span><button type="button" class="lfbar-go">Join</button><button type="button" class="lfbar-x" aria-label="Close">×</button>`;
  document.body.appendChild(bar);
  const forms = () => [...document.querySelectorAll(".form")].filter(f => f.offsetParent !== null);
  bar.querySelector(".lfbar-go").addEventListener("click", () => {
    const vh = innerHeight;
    const f = forms().sort((a, b) => Math.abs(a.getBoundingClientRect().top - vh / 2) - Math.abs(b.getBoundingClientRect().top - vh / 2))[0];
    if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => f.querySelector("input[type=email]")?.focus({ preventScroll: true }), 500); }
  });
  bar.querySelector(".lfbar-x").addEventListener("click", () => { bar.remove(); store.set("lf_bar_closed", "1"); });
  // hide the bar while a sign-up form is on screen
  const seen = new Set();
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); bar.classList.toggle("off", seen.size > 0); });
  addEventListener("load", () => document.querySelectorAll(".form").forEach(f => io.observe(f)));
  // show the bar when the reader pauses scrolling (after reading a little), hide it while they scroll
  let t = null, startY = scrollY;
  addEventListener("scroll", () => {
    bar.classList.remove("on");
    clearTimeout(t);
    t = setTimeout(() => {
      const read = Math.abs(scrollY - startY) > innerHeight * 0.6 || scrollY > innerHeight;
      if (read) bar.classList.add("on");
    }, 900);
  }, { passive: true });
}

// remember a sign-up so the bar stops showing
new MutationObserver(ms => ms.forEach(m => {
  if (m.target.classList?.contains("form") && m.target.classList.contains("sent")) {
    store.set("lf_joined", "1"); document.querySelector(".lfbar")?.remove();
  }
})).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
})();
