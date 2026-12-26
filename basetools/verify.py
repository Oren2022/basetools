#!/usr/bin/env python3
"""
BaseTools V2 Automated QA & Verification Suite
"""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"


class PageInspector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.title_chunks: list[str] = []
        self._in_title = False
        self._in_ld = False
        self._ld_chunks: list[str] = []
        self.json_ld_raw: list[str] = []
        self.metas: list[dict[str, str]] = []
        self.links: list[dict[str, str]] = []
        self.anchors: list[str] = []
        self.scripts: list[str] = []
        self.ids: set[str] = set()
        self.h1_count = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        d = {k: (v or "") for k, v in attrs}
        if d.get("id"):
            self.ids.add(d["id"])
        if tag == "title":
            self._in_title = True
        elif tag == "h1":
            self.h1_count += 1
        elif tag == "meta":
            self.metas.append(d)
        elif tag == "link":
            self.links.append(d)
        elif tag == "a" and d.get("href"):
            self.anchors.append(d["href"])
        elif tag == "script":
            if d.get("type") == "application/ld+json":
                self._in_ld = True
                self._ld_chunks = []
            elif d.get("src"):
                self.scripts.append(d["src"])

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False
        elif tag == "script" and self._in_ld:
            self._in_ld = False
            self.json_ld_raw.append("".join(self._ld_chunks))

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title_chunks.append(data)
        elif self._in_ld:
            self._ld_chunks.append(data)


def resolve_local_ref(html_file: Path, ref: str) -> Path | None:
    if ref.startswith(("http://", "https://", "mailto:", "tel:", "#", "javascript:")):
        return None
    clean = urlparse(ref).path
    if not clean:
        return None
    target = (html_file.parent / clean).resolve()
    if target.is_dir():
        target = target / "index.html"
    return target


def verify() -> int:
    errors: list[str] = []
    if not DIST.exists():
        print("FAIL: dist/ does not exist.")
        return 1

    html_files = sorted(DIST.rglob("*.html"))
    print(f"Found {len(html_files)} HTML files in dist/")
    if len(html_files) != 23:
        errors.append(f"Expected 23 HTML files (22 pages + 404.html), found {len(html_files)}")

    page_ids: dict[str, set[str]] = {}
    for hf in html_files:
        rel_name = hf.relative_to(DIST).as_posix()
        p = PageInspector()
        p.feed(hf.read_text(encoding="utf-8"))
        page_ids[rel_name] = p.ids

        if not "".join(p.title_chunks).strip():
            errors.append(f"{rel_name}: missing <title>")
        if p.h1_count != 1:
            errors.append(f"{rel_name}: expected 1 <h1>, found {p.h1_count}")
        if not any(m.get("name") == "description" and len(m.get("content", "")) >= 10 for m in p.metas):
            errors.append(f"{rel_name}: missing meta description")

        if rel_name != "404.html":
            if len([l for l in p.links if l.get("rel") == "canonical" and l.get("href")]) != 1:
                errors.append(f"{rel_name}: missing canonical")
            hreflangs = {l.get("hreflang") for l in p.links if l.get("rel") == "alternate"}
            for req in ("zh-CN", "en", "x-default"):
                if req not in hreflangs:
                    errors.append(f"{rel_name}: missing hreflang={req}")
            if not p.json_ld_raw:
                errors.append(f"{rel_name}: missing JSON-LD")
            for idx, ld in enumerate(p.json_ld_raw):
                try:
                    obj = json.loads(ld)
                    if "@context" not in obj or "@type" not in obj:
                        errors.append(f"{rel_name}: invalid JSON-LD #{idx}")
                except json.JSONDecodeError as exc:
                    errors.append(f"{rel_name}: JSON-LD #{idx} error: {exc}")

        refs = list(p.anchors) + list(p.scripts) + [
            l["href"] for l in p.links if l.get("rel") in ("stylesheet", "icon") and l.get("href")
        ]
        for ref in refs:
            target = resolve_local_ref(hf, ref)
            if target is not None and not target.exists():
                errors.append(f"{rel_name}: broken ref '{ref}' -> {target}")

    tool_js_map = {
        "assets/architect.js": ["index.html", "en/index.html", "games/minecraft/index.html"],
        "assets/pixel-art.js": ["tools/pixel-art/index.html", "en/tools/pixel-art/index.html", "games/terraria/index.html"],
        "assets/raft-planner.js": ["tools/raft-planner/index.html", "en/tools/raft-planner/index.html", "games/raft/index.html"],
        "assets/anvil-calc.js": ["tools/anvil-calc/index.html", "en/tools/anvil-calc/index.html"],
        "assets/server-calc.js": ["tools/server-calc/index.html", "en/tools/server-calc/index.html"],
    }
    id_re = re.compile(r"""(?:querySelector|getElementById)\(\s*['"]#?([a-zA-Z0-9_-]+)['"]\s*\)""")
    for js_rel, pages in tool_js_map.items():
        js_text = (DIST / js_rel).read_text(encoding="utf-8")
        queried = {m.group(1) for m in id_re.finditer(js_text)} - {"bt-toast"}
        for pg in pages:
            missing = queried - page_ids.get(pg, set())
            if missing:
                errors.append(f"{js_rel} queries missing IDs on {pg}: {sorted(missing)}")

    # Validate sitemap, robots, llms.txt
    tree = ET.parse(DIST / "sitemap.xml")
    urls = tree.getroot().findall("{http://www.sitemaps.org/schemas/sitemap/0.9}url")
    if len(urls) != 22:
        errors.append(f"sitemap.xml expected 22 URLs, got {len(urls)}")

    robots = (DIST / "robots.txt").read_text(encoding="utf-8")
    for bot in ("Googlebot", "Baiduspider", "GPTBot", "ClaudeBot", "PerplexityBot", "Sitemap:"):
        if bot not in robots:
            errors.append(f"robots.txt missing {bot}")

    llms = (DIST / "llms.txt").read_text(encoding="utf-8")
    for tok in ("BaseTools", "Minecraft", "Raft", "pixel-art", "anvil-calc"):
        if tok not in llms:
            errors.append(f"llms.txt missing {tok}")

    for cf_file in ("functions/api/generate.js", "wrangler.toml"):
        if not (ROOT / cf_file).exists():
            errors.append(f"Missing Cloudflare serverless file: {cf_file}")

    if errors:
        print(f"FAIL ({len(errors)} issues):")
        for e in errors:
            print("  -", e)
        return 1

    print("PASS: All 23 V2 HTML pages, zero broken links, DOM IDs, JSON-LD, SEO/AEO & sitemap verified!")
    return 0


if __name__ == "__main__":
    sys.exit(verify())
