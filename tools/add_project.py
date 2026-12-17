"""Add a project's knowledge base course to the hub, or update it.

    python tools/add_project.py SITE_FOLDER --slug SLUG --title "..." --short "..." --summary "..." \
        --tech "Python, ..." [--level "M.Sc."] [--domain "Security"]

SITE_FOLDER is the project's built course (for example ...\\AST-LLM-VulnPatch\\docs\\kb_site, made by its
tools/build_kb_site.py). It is copied to projects/SLUG/ (with an "All courses" link back to the hub), its size is read from its content.js, and
projects.json, projects.js (the list the hub page shows) and the table in README.md are written again.
Re-running with the same slug replaces that project. Standard library only.

Never add personal details (student names, register numbers, emails, colleges): the hub is public.
The script refuses a site whose content mentions an email address.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from datetime import date
from pathlib import Path

HUB = Path(__file__).resolve().parent.parent
PROJECTS = HUB / "projects"
DATA = HUB / "projects.json"
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def load() -> list[dict]:
    return json.loads(DATA.read_text(encoding="utf-8")) if DATA.is_file() else []


def site_facts(site: Path) -> dict:
    text = (site / "content.js").read_text(encoding="utf-8")
    content = json.loads(text[text.index("=") + 1:].strip().rstrip(";"))
    steps = [p for p in content["pages"] if p.get("step")]
    whole = json.dumps(content)
    emails = sorted(set(m for m in EMAIL.findall(whole) if not m.endswith(("example.com", "example.org"))))
    if emails:
        raise SystemExit(f"{site}: the content mentions {', '.join(emails)}; remove personal details before publishing")
    hours = content.get("hours", sum(p.get("hours", 0) for p in steps))
    return {"steps": content.get("stepCount", len(steps)), "pages": len(content["pages"]),
            "viva": len(content.get("viva", [])), "hours": round(hours, 1)}


def write_lists(projects: list[dict]) -> None:
    projects.sort(key=lambda p: p["title"].lower())
    DATA.write_text(json.dumps(projects, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    (HUB / "projects.js").write_text("window.HUB_PROJECTS = " + json.dumps(projects, ensure_ascii=True) + ";\n",
                                     encoding="utf-8", newline="\n")
    rows = "\n".join(
        f"| [{p['title']}](projects/{p['slug']}/index.html) | {p['summary']} | {p['tech']} | "
        f"{p['steps']} steps, {p['hours']} h, {p['viva']} viva questions | {p['updated']} |" for p in projects)
    table = ("| Course | What you learn | Technologies | Size | Updated |\n|---|---|---|---|---|\n" + rows)
    readme = HUB / "README.md"
    text = readme.read_text(encoding="utf-8")
    start, end = "<!-- projects:start -->", "<!-- projects:end -->"
    if start not in text or end not in text:
        raise SystemExit("README.md has no <!-- projects:start --> ... <!-- projects:end --> markers")
    before, rest = text.split(start, 1)
    after = rest.split(end, 1)[1]
    readme.write_text(f"{before}{start}\n{table}\n{end}{after}", encoding="utf-8", newline="\n")


HUB_LINK = ('<a class="btn small ghost hub-link" href="../../index.html" title="All courses in the Knowledge Base Hub">'
            '&larr; All courses</a>')
# On a phone the top bar is narrow: keep the link on one line and show only the course icon.
HUB_STYLE = ("<style>.hub-link{white-space:nowrap}"
             "@media (max-width:520px){.brand span{display:none}}</style>")


def link_to_hub(course: Path) -> None:
    """Put an "All courses" link in the course's top bar, and give its offline copy a new version.

    The course's service worker serves its saved files first, so a changed index.html is only picked up
    when sw.js changes too: the version gets a "-hub" suffix, which makes returning readers update."""
    index = course / "index.html"
    html = index.read_text(encoding="utf-8")
    spacer = '<span class="spacer"></span>'
    if html.count(spacer) != 1:
        raise SystemExit(f"{index}: cannot find the top bar to add the hub link")
    html = html.replace(spacer, HUB_LINK + "\n  " + spacer).replace("</head>", HUB_STYLE + "\n</head>", 1)
    index.write_text(html, encoding="utf-8", newline="\n")
    sw = course / "sw.js"
    text = sw.read_text(encoding="utf-8")
    start = text.index('var VERSION = "') + len('var VERSION = "')
    end = text.index('"', start)
    sw.write_text(text[:end] + "-hub" + text[end:], encoding="utf-8", newline="\n")


def main() -> None:
    ap = argparse.ArgumentParser(description="Add or update a project's knowledge base course in the hub.")
    ap.add_argument("site", type=Path, help="the project's built course folder (index.html, content.js, sw.js)")
    ap.add_argument("--slug", required=True, help="folder name, lower-case words with hyphens")
    ap.add_argument("--title", required=True)
    ap.add_argument("--short", required=True, help="short name for the card")
    ap.add_argument("--summary", required=True, help="one sentence: what the student learns")
    ap.add_argument("--tech", required=True, help="comma-separated technologies")
    ap.add_argument("--level", default="")
    ap.add_argument("--domain", default="")
    args = ap.parse_args()
    if not SLUG.match(args.slug):
        sys.exit("--slug must be lower-case words joined by hyphens, for example ast-llm-vulnpatch")
    site = args.site.resolve()
    if not all((site / f).is_file() for f in ("index.html", "content.js", "sw.js", "manifest.webmanifest")):
        sys.exit(f"{site} is not a built knowledge base course (index.html, content.js, sw.js, manifest.webmanifest)")
    facts = site_facts(site)
    target = PROJECTS / args.slug
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(site, target)
    link_to_hub(target)
    entry = {"slug": args.slug, "title": args.title, "short": args.short, "summary": args.summary,
             "tech": args.tech, "level": args.level, "domain": args.domain, **facts,
             "updated": date.today().isoformat()}
    existing = load()
    existed = any(p["slug"] == args.slug for p in existing)
    projects = [p for p in existing if p["slug"] != args.slug] + [entry]
    write_lists(projects)
    print(f"{'Updated' if existed else 'Added'} {args.slug}: {facts['steps']} steps, "
          f"{facts['pages']} pages, {facts['viva']} viva questions. The hub lists {len(projects)} course(s).")


if __name__ == "__main__":
    main()
