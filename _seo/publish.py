"""Publish one new content page on lockfold.co.uk using the site's own template.

Usage:  python3 _seo/publish.py path/to/spec.py
The spec file defines SPEC = dict(
    section="guides" | "scenarios" | "compare",
    slug="how-to-hide-videos-on-iphone",          # lowercase-hyphens, becomes /<section>/<slug>/
    name="How to hide videos on iPhone",          # short name for breadcrumb and hub card
    title="How to Hide Videos on iPhone (2026) | Lockfold",   # <title>, under ~60 chars before "| Lockfold"
    desc="...",                                    # meta description, 140-160 chars
    h1='How to hide videos <span class="acc">on iPhone.</span>',
    lede="...",                                    # 1-2 sentence intro (plain text)
    body="<h2>...</h2><p>...</p>...",              # HTML using h2/h3/p/ul/ol class="steps"/table in div.tablewrap/div.note
    faqs=[("Question?", "Answer."), ...],          # 2-4, plain text
    side=[("Link text", "/path/"), ...],           # 3 related existing pages
    card="One-sentence summary for the hub card.",
    group="Everyday privacy",                     # scenarios only: Documents and ID | Everyday privacy | Family | Work | Surveillance
    keyword="hide videos iphone",                 # main target search
    reason="why this topic was picked",           # for the log
)
It writes the page, adds a card to the section hub, adds the URL to sitemap.xml and logs it in _seo/published.csv.
"""
import csv, datetime, os, re, runpy, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from lib import esc, ROOT

spec = runpy.run_path(sys.argv[1])["SPEC"]
sec, slug = spec["section"], spec["slug"]
assert sec in ("guides", "scenarios", "compare"), "section must be guides, scenarios or compare"
assert re.fullmatch(r"[a-z0-9-]+", slug), "slug must be lowercase-hyphens"
path = f"/{sec}/{slug}/"
if os.path.exists(ROOT + path + "index.html"):
    sys.exit(f"{path} already exists: pick another topic")
hub_name = {"guides": "Guides", "scenarios": "Scenarios", "compare": "Compare"}[sec]
kicker = {"guides": "Guide", "scenarios": spec.get("group", "Scenario"), "compare": "Compare"}[sec]
body = spec["body"] + '\n<div class="note"><p>Lockfold is in development and coming soon to iPhone. Features may change before launch.</p></div>'
lib.page(path, title=spec["title"], desc=spec["desc"], crumbs=[("Home", "/"), (hub_name, f"/{sec}/"), (spec["name"], None)],
         kicker=kicker, h1=spec["h1"], lede=spec["lede"], body=body, faqs=spec["faqs"], side=spec["side"], section=f"/{sec}/")

# hub card
hub = ROOT + f"/{sec}/index.html"; s = open(hub).read()
card = f'<a class="card" href="{path}"><h2>{esc(spec["name"])}</h2><p>{esc(spec["card"])}</p><span class="more">Read more →</span></a>'
if sec == "scenarios":
    g = spec.get("group", "Everyday privacy")
    m = re.search(rf'<h2>{re.escape(esc(g))}</h2><div class="cards"[^>]*>', s)
    if m:
        # insert as first card of the group
        s = s[:m.end()] + card + s[m.end():]
    else:
        s = s.replace("</article>", f'<h2>{esc(g)}</h2><div class="cards" style="padding:8px 0 24px">{card}</div></article>', 1)
else:
    s = s.replace('<div class="cards">', '<div class="cards">' + card, 1)
open(hub, "w").write(s)

# sitemap
today = datetime.date.today().isoformat()
sm = ROOT + "/sitemap.xml"; x = open(sm).read()
loc = lib.SITE + path
if f"<loc>{loc}</loc>" not in x:
    x = x.replace("</urlset>", f"  <url><loc>{loc}</loc><lastmod>{today}</lastmod></url>\n</urlset>")
open(sm, "w").write(x)

# log
log = os.path.join(os.path.dirname(os.path.abspath(__file__)), "published.csv")
new = not os.path.exists(log)
with open(log, "a", newline="") as f:
    w = csv.writer(f)
    if new:
        w.writerow(["date", "url", "keyword", "reason"])
    w.writerow([today, loc, spec.get("keyword", ""), spec.get("reason", "")])
print("published", loc)
