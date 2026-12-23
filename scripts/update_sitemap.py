"""Rebuilds sitemap.xml from the pages in this repo, and prints the addresses that are new, changed or gone.

A page is listed when it has a canonical address and is not marked noindex. Its date is when its file last
changed on this branch, so this needs the full git history.
"""
import re
import subprocess
from pathlib import Path
from xml.sax.saxutils import escape, unescape

ROOT = Path(__file__).resolve().parent.parent
SITEMAP = ROOT / "sitemap.xml"


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()


pages = {}
for name in git("ls-files", "*.html").splitlines():
    html = (ROOT / name).read_text(encoding="utf-8")
    canonical = re.search(r'<link rel="canonical" href="([^"]+)"', html)
    if canonical and not re.search(r'<meta name="robots" content="[^"]*noindex', html):
        # --first-parent gives the date a pull request was merged, not when it was written
        pages[canonical[1]] = git("log", "-1", "--first-parent", "--format=%cI", "--", name)

before = SITEMAP.read_text(encoding="utf-8") if SITEMAP.exists() else ""
before = {unescape(url): date for url, date in re.findall(r"<loc>(.+?)</loc>\s*<lastmod>(.+?)</lastmod>", before)}

SITEMAP.write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    "<!-- Rebuilt by .github/workflows/update-sitemap.yml whenever a page changes -->\n"
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(
        f"    <url>\n        <loc>{escape(url)}</loc>\n        <lastmod>{pages[url]}</lastmod>\n    </url>\n"
        for url in sorted(pages)
    )
    + "</urlset>\n",
    encoding="utf-8",
)

for url in sorted({**before, **pages}):
    if before.get(url) != pages.get(url):
        print(url)
