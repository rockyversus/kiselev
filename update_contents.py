"""Refresh the static 1914 contents from the reader PDFs in the release cards."""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
PAGE = ROOT / "index.html"
POINT = re.compile(r'(<span data-pdf-point="([\w-]+):(\w+)">).*?(</span>)')
PARAGRAPHS = re.compile(r'(<span data-pdf-paragraphs="([\w-]+)">).*?(</span>)')
NUMBER = re.compile(r'^\s*(\d+)(?:[,.]?\s*([а-яa-z]))?\.\s+(?=\S)', re.MULTILINE)


class ReleaseCards(HTMLParser):
    """Read the same links the visitor uses to open the release."""
    def __init__(self, wanted):
        super().__init__()
        self.wanted = wanted
        self.active = None
        self.end_tag = None
        self.urls = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id") in self.wanted:
            self.active = attrs["id"]
            self.end_tag = tag
        href = attrs.get("href", "")
        if self.active and tag == "a" and href.endswith(".pdf") and "download" not in attrs:
            self.urls.setdefault(self.active, href)

    def handle_endtag(self, tag):
        if tag == self.end_tag:
            self.active = self.end_tag = None


def read_pages(href):
    url = urlsplit(href)
    if url.scheme or url.netloc or url.path.startswith("/") or ".." in Path(url.path).parts:
        raise ValueError(f"Ожидался локальный PDF из карточки: {href}")
    result = subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", str(ROOT / url.path), "-"],
                            check=True, stdout=subprocess.PIPE)
    positions = {}
    for page, text in enumerate(result.stdout.decode().split("\f"), 1):
        for number, letter in NUMBER.findall(text):
            positions.setdefault(number + letter.replace("a", "а"), page)
    if not positions:
        raise ValueError(f"В PDF не распознаны номера параграфов: {href}")
    return positions


def link(url, page, label):
    return f'<a href="{escape(url, quote=True)}#page={page}">{label}</a>'


def refresh(html):
    cards = ReleaseCards({m[2] for m in POINT.finditer(html)})
    cards.feed(html)
    missing = cards.wanted - cards.urls.keys()
    if missing:
        raise ValueError(f"В карточках отсутствуют ссылки на PDF: {sorted(missing)}")
    pages = {key: read_pages(url) for key, url in cards.urls.items()}

    def point(match):
        start, key, number, end = match.groups()
        page = pages[key].get(number)
        status = link(cards.urls[key], page, f"PDF с. {page}") if page else "Ещё не опубликовано"
        return start + status + end

    def paragraphs(match):
        start, key, end = match.groups()
        # The first paragraph of Book II is § 404. Exercises have separate numbering.
        section_links = []
        number = 404
        while str(number) in pages[key]:
            page = pages[key][str(number)]
            section_links.append(link(cards.urls[key], page, f"§ {number}"))
            number += 1
        if not section_links:
            raise ValueError("В накопительном PDF отсутствует начало § 404")
        return start + " ".join(section_links) + end

    return PARAGRAPHS.sub(paragraphs, POINT.sub(point, html))


if __name__ == "__main__":
    before = PAGE.read_text(encoding="utf-8")
    after = refresh(before)
    if sys.argv[1:] == ["--check"]:
        sys.exit(0 if after == before else "Оглавление требует обновления")
    if sys.argv[1:]:
        sys.exit("python3 update_contents.py [--check]")
    if before != after:
        PAGE.write_text(after, encoding="utf-8")
