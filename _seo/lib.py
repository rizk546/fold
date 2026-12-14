"""Shared page builder for lockfold.co.uk content pages (keeps the existing template)."""
import html, json, os, re

import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
SITE = "https://lockfold.co.uk"
_ref = open(f"{ROOT}/features/recovery-phrase/index.html").read()
SVG_DEFS = re.search(r'<svg width="0" height="0".*?</svg>\n', _ref, re.S).group(0)

NAV = [("Features", "/features/"), ("Compare", "/compare/"), ("Guides", "/guides/"),
       ("Scenarios", "/scenarios/"), ("Tools", "/tools/"), ("Pricing", "/#pricing"), ("FAQ", "/#faq")]

FOOT = {}
TOOLS = [
 ("Photo metadata remover", "/tools/photo-metadata-remover/", "See and remove hidden location, camera and date data from photos, without uploading them."),
 ("Photo blur and redact", "/tools/photo-blur-redact/", "Pixelate faces or black out text, card numbers and addresses before you share a photo."),
 ("Image compressor and resizer", "/tools/image-compressor/", "Shrink photos to a file size or dimension for forms and uploads, right in your browser."),
]
FOOT.update({
 "Features": [("Secure camera", "/features/secure-camera/"), ("Photo and video vault", "/features/video-vault/"), ("Face ID lock", "/features/face-id-photo-lock/"),
              ("AES-256 encryption", "/features/encryption/"), ("Your own recovery phrase", "/features/recovery-phrase/"), ("Lockfold Pro", "/features/lockfold-pro/")],
 "Compare": [("vs iPhone Hidden album", "/compare/lockfold-vs-iphone-hidden-album/"), ("vs Google Photos Locked Folder", "/compare/lockfold-vs-google-photos-locked-folder/"),
             ("vs Keepsafe", "/compare/lockfold-vs-keepsafe/"), ("vs Private Photo Vault", "/compare/lockfold-vs-private-photo-vault/"), ("vs Calculator#", "/compare/lockfold-vs-calculator-hide-photos/")],
 "Guides": [("How to hide photos on iPhone", "/guides/how-to-hide-photos-on-iphone/"), ("How to lock photos on iPhone", "/guides/how-to-lock-photos-on-iphone/"),
            ("Permanently delete photos", "/guides/permanently-delete-photos-iphone/"), ("Stop photos showing in Memories", "/guides/stop-photos-showing-in-memories-widget/"),
            ("Remove location from photos", "/guides/remove-location-from-photos-iphone/")],
 "Scenarios": [("Passport photos", "/scenarios/passport-photo-camera-roll/"), ("Medical photos", "/scenarios/medical-photos-records-iphone/"),
               ("Handing your phone to a child", "/scenarios/hand-phone-to-child/"), ("Kids' photos and the cloud", "/scenarios/kids-photos-cloud-privacy/"), ("All scenarios", "/scenarios/")],
 "Tools": [(t, u) for t, u, _ in TOOLS] + [("All free tools", "/tools/"), ("Privacy policy", "/privacy/")],
})


def esc(s):
    return html.escape(s, quote=True)


def nav_html(section):
    out = ['    <nav aria-label="Main">']
    for name, href in NAV:
        cur = ' aria-current="page"' if href == section else ""
        out.append(f'      <a href="{href}"{cur}>{name}</a>')
    out.append("    </nav>")
    return "\n".join(out)


def footer_html():
    cols = "".join(
        f'<div><h4>{esc(h)}</h4><ul>' + "".join(f'<li><a href="{u}">{esc(t)}</a></li>' for t, u in links) + "</ul></div>"
        for h, links in FOOT.items())
    return f"""<footer>
  <div class="wrap">
    <div class="foot">
      <div>
        <a class="logo" href="/" aria-label="Lockfold home"><svg viewBox="0 0 932 220"><use href="#wordmark"/></svg></a>
        <p>Lockfold is a private photo and video vault for iPhone. Your private photos and videos. Only on your phone. Coming soon.</p>
      </div>
      {cols}
    </div>
    <p class="copy">© 2026 Lockfold · lockfold.co.uk</p>
  </div>
</footer>"""


CTA = """<section class="wrap" id="join">
  <div class="cta">
    <div><h2>Want Lockfold first?</h2><p>Join the waitlist. Waitlist members get the beta first, and the first 500 get 3 months of Lockfold Pro free.</p></div>
    <div class="form">
      <form class="signup" novalidate>
        <label class="hp">Leave this empty <input type="text" name="company" tabindex="-1" autocomplete="off"></label>
        <input type="email" name="email" placeholder="Your email address" autocomplete="email" aria-label="Email address" required>
        <button class="btn" type="submit">Join the waitlist</button>
      </form>
      <p class="err" role="alert"></p>
      <p class="fine">Launch news only. Unsubscribe any time. <a href="/privacy/">Privacy policy</a></p>
      <div class="done" role="status"><strong>You're on the list.</strong><p>We'll email you when the beta opens. <a href="/assets/lockfold-iphone-photo-privacy-checklist.pdf" download>Download your free iPhone Photo Privacy Checklist (PDF)</a></p></div>
    </div>
  </div>
</section>"""


def faq_html(faqs):
    if not faqs:
        return ""
    return '<h2 id="faq">Frequently asked questions</h2><div class="faq">' + "".join(
        f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in faqs) + "</div>"


def page(path, *, title, desc, crumbs, kicker, h1, lede, body="", faqs=(), side=None, section="",
         cards=None, extra_head="", extra_body="", schema_extra=None, wide=False):
    """path like '/scenarios/foo/'. crumbs: list of (name, url or None). h1 may contain <span class="acc">."""
    url = SITE + path
    bc = [{"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + (u or path)} for i, (n, u) in enumerate(crumbs)]
    graph = [{"@type": "BreadcrumbList", "itemListElement": bc}]
    if faqs:
        graph.append({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]})
    if schema_extra:
        graph += schema_extra
    crumbs_html = '<nav class="crumbs" aria-label="Breadcrumb">' + '<span aria-hidden="true">/</span>'.join(
        (f'<a href="{u}">{esc(n)}</a>' if u else f"<span>{esc(n)}</span>") for n, u in crumbs) + "</nav>"
    if cards is not None:
        mid = '<div class="cards">' + "".join(
            f'<a class="card" href="{u}"><h2>{esc(t)}</h2><p>{esc(d)}</p><span class="more">Read more →</span></a>'
            for t, u, d in cards) + "</div>" + (f'<div class="prose" style="padding-bottom:60px">{body}</div>' if body else "")
    else:
        side = side or []
        side_html = ('<div class="box"><h3>Lockfold is coming to iPhone</h3><p>A private photo and video vault. Encrypted on your phone, never uploaded, no account.</p><a class="btn" href="#join">Join the waitlist</a></div>'
                     + ('<div class="box"><h3>Read next</h3><ul>' + "".join(f'<li><a href="{u}">{esc(t)} →</a></li>' for t, u in side) + "</ul></div>" if side else ""))
        if wide:
            mid = f'<div style="padding:40px 0 80px"><article class="prose" style="max-width:none">\n{body}\n{faq_html(faqs)}\n</article></div>'
        else:
            mid = f"""<div class="layout">
      <article class="prose">
{body}
{faq_html(faqs)}
      </article>
      <aside class="side">
      {side_html}
    </aside>
    </div>"""
    t = esc(title); d = esc(desc)
    doc = f"""<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon-180x180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Lockfold">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og-share-image-1200x630.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}/og-share-image-1200x630.png">
<meta name="theme-color" content="#0D0E12">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/boost.css">
{extra_head}<script type="application/ld+json">
{json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False)}
</script>
</head>
<body>
{SVG_DEFS}<header>
  <div class="wrap nav">
    <a class="logo" href="/" aria-label="Lockfold home"><svg viewBox="0 0 932 220"><use href="#wordmark"/></svg></a>
{nav_html(section)}
    <a class="btn" href="#join">Join the waitlist</a>
  </div>
</header>
<main>
  <div class="wrap">
    {crumbs_html}
    <div class="hero">
      <p class="kicker">{esc(kicker)}</p>
      <h1>{h1}</h1>
      <p class="lede">{lede}</p>
    </div>
    {mid}
  </div>
{CTA}
</main>
{footer_html()}
<script src="/assets/boost.js"></script>
<script src="/assets/site.js"></script>
{extra_body}</body>
</html>
"""
    out = ROOT + path + "index.html"
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w").write(doc)
    return path
