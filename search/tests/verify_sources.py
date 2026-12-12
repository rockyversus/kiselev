"""Cross-check the generated corpus using PyMuPDF, independently of Poppler."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json
import re
import fitz

ROOT = Path(__file__).resolve().parents[2]
raw = (ROOT / 'search/corpus.js').read_text(encoding='utf8')
data = json.loads(raw.split('const KISELEV = ', 1)[1].strip().removesuffix(';'))
lessons = (ROOT / 'interactive/index.html').read_text(encoding='utf8')
counts = Counter()


def normalize(text):
    # Only typography at line breaks and spacing may differ between extractors.
    return re.sub(r'\s+', '', re.sub(r'[-\xad]\s*\n\s*(?!нибудь|то\b|либо)', '', text).replace('\xad', ''))


for key, book in data['books'].items():
    pdf = ROOT / book['url']
    assert sha256(pdf.read_bytes()).hexdigest() == book['sha256']
    with fitz.open(pdf) as doc:
        pages = [page.get_text() for page in doc]
    figures = {int(f): i for i, page in enumerate(pages, 1) for f in re.findall(r'Рис\.\s*(\d+)\.', page)}
    rows = [r for r in data['rows'] if r['book'] == key]
    owned = [f for r in rows for f in r['owned']]
    assert sorted(owned) == sorted(figures), (owned, figures)
    counts['figures'] += len(figures)
    for r in rows:
        n = r['n']
        page = r['parts'][0]['page']
        assert re.search(rf'(?m)^\s*{n}\.\s', pages[page-1]), (key, n, page)
        counts['starts'] += 1
        if r.get('lesson'):
            assert f'id="p{r["lesson"]}"' in lessons
            counts['lessons'] += 1
        for f, i in r['figures']:
            assert figures[f] == i, (key, f, i)
            counts['figure_links'] += 1
        for part in r['parts']:
            text = normalize(pages[part['page']-1])
            for quote in [part['quote'], *part['extra']]:
                if not quote:
                    continue
                assert normalize(quote) in text, (key, n, part['page'], quote)
                counts['excerpts'] += 1
print(dict(counts))
