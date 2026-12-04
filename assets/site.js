{
/* Waitlist sign-up for Lockfold content pages. Same Formspree form as the homepage. */
const FORM_ENDPOINT = "https://formspree.io/f/xqpqvebw";
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
document.querySelectorAll(".form").forEach(box => {
  const form = box.querySelector("form"), err = box.querySelector(".err"), btn = form.querySelector("button");
  const show = m => { err.textContent = m; err.style.display = m ? "block" : "none"; };
  form.addEventListener("submit", async e => {
    e.preventDefault(); show("");
    const email = form.email.value.trim();
    if (!isEmail(email)) { show("Please enter a valid email address."); form.email.focus(); return; }
    if (form.company.value) { box.classList.add("sent"); return; }
    btn.disabled = true; btn.textContent = "Joining…";
    try {
      const r = await fetch(FORM_ENDPOINT, { method: "POST", headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "lockfold.co.uk " + location.pathname }) });
      if (!r.ok) throw new Error();
      box.classList.add("sent");
    } catch { show("Something went wrong. Please try again in a moment."); }
    btn.disabled = false; btn.textContent = "Join the waitlist";
  });
});
}
