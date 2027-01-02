"""Build a static search index from the same public release cards as the contents."""
import argparse
from hashlib import sha256
import json
import re
import subprocess

from update_contents import ROOT, POINT, ReleaseCards, NUMBER, read_pages, refresh

OUT = ROOT / 'search' / 'corpus.js'
# Current PDF layouts. The printable paragraph ranges come from the *cards*.
BOOKS = {'read': 'I', 'polyhedra': 'II'}
CAPTION = re.compile(r'Рис\.\s*(\d+)\.')
LETTER = re.compile(r'[а-яё]{2,}', re.I)


def compact(value):
    return ' '.join(value.split())


def prose(value):
    # Do not guess formulae, restore dropped indices or quote labelled vertices.
    # Store only contiguous, non-mathematical fragments (no substitutions).
    text = re.sub(r'(?m)^.*Рис\.\s*\d+\..*$', '', value)
    text = re.sub(r'\n\s*\n', '|', text)
    chunks = re.finditer(r'[А-ЯЁа-яё][А-ЯЁа-яё ,—–-]+[.!?;:]?', compact(text))
    found = []
    for m in chunks:
        s = m[0].strip(' ,—–-')
        if len(s) < 29 or 'Прим. ред' in s or 'Г Л А В А' in s:
            continue
        if len(s) > 216:
            s = s[:214].rsplit(' ', 1)[0].rstrip(',')
        if len(s.split()) < 4:
            continue
        found.append(s)
    return found


def parse_pdf(key, url, first, last):
    # read_pages also rejects off-site and unsafe paths.
    positions = read_pages(url)
    raw = subprocess.check_output(['pdftotext', '-layout', '-enc', 'UTF-8', str(ROOT / url), '-']).decode()
    raw = re.split(r'(?m)^ *Заключение *$', raw)[0]
    # Book I includes the separately numbered general introduction before the first chapter.
    expected = list(range(first, last + 1))
    if key == 'read':
        intro = raw.split('Г Л А В А', 1)[0]
        intro_numbers = [int(n) for n, letter in NUMBER.findall(intro) if not letter]
        if not intro_numbers or intro_numbers != list(range(1, max(intro_numbers) + 1)):
            raise ValueError('Проверьте нумерацию введения')
        expected = intro_numbers + expected
    else:
        marker = re.search(r'§§\s*(\d+)\s*[–—-]\s*(\d+)', raw)
        if not marker or tuple(map(int, marker.groups())) != (first, last):
            raise ValueError('Диапазоны выпуска в карточке и в PDF различаются')

    sections, figures, captions = {}, {}, {}
    section_titles = {}
    active = None
    for page, part in enumerate(raw.split('\f'), 1):
        # Remove running page numbers, headers, and chapter names between paragraphs.
        part = re.sub(r'^\s*\d+\s*\n', '', part, count=1)
        part = re.sub(r'(?m)^ +Г Л А В А [IVX]+\.\s*\n\s*[^\n]+\n', '', part)
        part = re.sub(r'(?m)^ {12,}[А-ЯЁ][а-яё ,]+$', '', part)
        part = re.sub(r'(?m)^\s*\d+\s*Прим\. ред\..*\Z', '', part)
        part = re.sub(r'([а-яё])[-\xad] *\n *(нибудь|либо|то)\b', r'\1-\2', part)
        part = re.sub(r'([а-яё])[-\xad] *\n *([а-яё])', r'\1\2', part)
        part = re.sub(r'(?m)^ +Прямая и плоскость, параллельные между собой *$', '', part)
        part = part.replace('\xad', '')
        start = 0
        for m in NUMBER.finditer(part):
            n = int(m[1])
            if key != 'read' and n < first:  # numbered items within a paragraph
                continue
            if m[2] or n not in expected or n in sections:
                raise ValueError(f'Вне диапазона или повтор номера {m[0].strip()} на с. {page}')
            # A left-aligned heading immediately before the paragraph number
            # belongs to the new section, even when it starts a new PDF page.
            prefix = part[start:m.start()]
            label = re.search(r'(?m)^([А-ЯЁ][а-яё ,–-]{3,74}(?:\n[а-яё][а-яё ,–-]{2,74})?)\s*\Z', prefix)
            if label:
                section_titles[n] = compact(label[1])
                prefix = prefix[:label.start()]
            if active is not None:
                sections[active][page] = prefix
            active, start = n, m.end()
            sections[n] = {}
        if active is not None:
            sections[active][page] = part[start:]
        for m in CAPTION.finditer(part):
            f = int(m[1])
            if f in figures:
                raise ValueError(f'Повтор рисунка {f}')
            figures[f] = page
            captions[f] = part[m.end():].split('\n')[0].split('Рис.')[0].strip()
    if list(sections) != expected:
        raise ValueError(f'Проверьте номера и порядок параграфов в {url}')

    # Two captions may be printed side by side just before the second
    # theorem. Keep the PDF page, but index the right caption with the
    # paragraph that explicitly refers to it on that page.
    for previous, current in zip(expected, expected[1:]):
        page = min(sections[current])
        before = sections[previous].get(page, '')
        after = sections[current][page]
        labels = list(CAPTION.finditer(before))
        if len(labels) < 2 or '\n' in before[labels[-2].end():labels[-1].start()]:
            continue
        right = labels[-1]
        ref = rf'рис\.\s*{right[1]}\b'
        if re.search(ref, before) or not re.search(ref, after):
            continue
        if before[right.end():].strip() != captions[int(right[1])]:
            continue
        sections[previous][page] = before[:right.start()]
        sections[current][page] = after + '\n' + before[right.start():]

    rows = []
    for n, pages in sections.items():
        if positions[str(n)] != min(pages):
            raise ValueError(f'Расхождение с оглавлением у § {n}')
        body = compact(' '.join(pages.values()))
        heading = re.match(r'([А-ЯЁ][а-яёА-ЯЁ ,:–-]{3,74}(?: [12])?)\. ', body)
        title = heading[1] if heading else section_titles.get(n, '')
        # Locate actual captions, including several captions on one line. Use references
        # for shared diagrams, but never use a cross-reference as a page locator.
        owned = [int(f) for f in CAPTION.findall(body)]
        refs = [int(f) for f in re.findall(r'рис\.\s*(\d+)', body)]
        related = owned or list(dict.fromkeys(f for f in refs if f in figures))
        caption = ' '.join(' '.join(LETTER.findall(captions[f].lower())) for f in owned)
        # Some titles are printed in the figure legend instead of the paragraph.
        if not title and owned and re.fullmatch('[А-ЯЁ][а-яё ]+', captions[owned[0]]):
            title = captions[owned[0]]
        parts = []
        for page, content in pages.items():
            if not content.strip():
                continue
            quotes = [q for q in prose(content) if q != title + '.' and not q.endswith((' т.', ' перпен', ' гео'))]
            # Select one source fragment per page. Prefer complete statements and
            # definitions. Never join pieces of a sentence around a formula.
            def weight(item):
                i, q = item
                complete = q[0].isupper() and q.endswith('.')
                focus = re.search(r'называется поверхность, обладающая|сумма всех плоских углов|любой третьей прямой|ровно одну плоскость|высотой призмы|перпендикуляр короче|называются скрещивающимися|называется двугранным углом|называют длину перпендикуляра|перпендикулярна и самой наклонной', q)
                return (10 if focus else 0) + 2*complete + q.endswith('.') - i * .7
            quote = max(enumerate(quotes), key=weight)[1] if quotes else ''
            # A numbered theorem may start with a figure reference and end
            # its premise with a colon. Keep the first conclusion with it.
            if quote.endswith('то:'):
                first_claim = re.search(
                    r'Если [А-Яа-яЁё -]+ \(рис\. \d+\) [а-яё ,–-]+, то: 1\. [а-яё ,–-]+(?=;)',
                    compact(content))
                if first_claim and quote in first_claim[0]:
                    quote = first_claim[0]
            # Avoid strings which start inside a table, a footnote, or a formula.
            # Ignore short fragments after math if most of the sentence was lost.
            indexed = (section_titles.get(n, '') + ' ' if page == min(pages) else '') + content
            terms = LETTER.findall(indexed.lower())
            if not terms:
                continue
            # A continuation can start mid-word, or consist of a caption alone.
            # Only use complete sentences or a definition on such pages.
            if page != min(pages) and not (quote and ((quote[0].isupper() and quote.endswith('.')) or
                                      'высотой призмы' in quote or 'длину перпендикуляра' in quote)):
                quote = ''
            if quote.endswith(('меньше', 'больше', 'равна', 'составляет')):
                quote = quote.rsplit(' ', 1)[0]
            extra = [q for q in quotes if q != quote and q.endswith('.') and
                     re.search('называется (апофемой|кубом|диагональной плоскостью)|боковыми рёбрами|боковые рёбра перпендикулярны|число граней|наклонные с равными|проекции равны|называется правильной|линейным углом', q)]
            extra += re.findall(r'Через две (?:пересекающиеся|параллельные) прямые можно провести ровно одну плоскость|то она параллельна самой плоскости\.', compact(content))
            # Keep the complete conditions, including the parenthesised figure
            # reference and the original point names in the three-point theorem.
            extra += re.findall(
                r'Через любую прямую можно провести бесчисленное множество плоскостей\.|'
                r'Через любые три точки(?: \([^)]{1,64}\))?, не лежащие на одной прямой, можно провести ровно одну плоскость\.',
                compact(content))
            parts.append(dict(page=page, text=' '.join(terms), quote=quote, extra=extra))
        if not parts or parts[0]['page'] != min(pages):
            raise ValueError(f'Нет текста на первой странице § {n}')
        rows.append(dict(n=n, book=key, title=title, caption=caption, parts=parts,
                         figures=[[f, figures[f]] for f in related], owned=owned))
    return rows


class Cards(ReleaseCards):
    def __init__(self):
        super().__init__(set(BOOKS))
        self.labels = {key: '' for key in BOOKS}

    def handle_data(self, data):
        if self.active:
            self.labels[self.active] += ' ' + data


def build():
    root = ROOT
    html = (root / 'index.html').read_text(encoding='utf8')
    if refresh(html) != html:
        raise ValueError('Сначала обновите оглавление командой python3 update_contents.py')
    cards = Cards()
    cards.feed(html)
    if {m[2] for m in POINT.finditer(html)} != set(BOOKS) or cards.urls.keys() != BOOKS.keys():
        raise ValueError('Изменилась структура карточек издания')
    data = dict(books={}, rows=[])
    for key, roman in BOOKS.items():
        href = cards.urls[key]
        label = re.search(r'§§\s*(\d+)\s*[–—-]\s*(\d+)', cards.labels[key])
        if not label or not re.fullmatch(r'assets/[\w.-]+\.pdf', href):
            raise ValueError(f'Не распознана карточка книги {roman}')
        first, last = map(int, label.groups())
        digest = sha256((root / href).read_bytes()).hexdigest()
        data['books'][key] = dict(roman=roman, url=href, sha256=digest, first=first, last=last)
        data['rows'] += parse_pdf(key, href, first, last)

    lessons = (root / 'interactive/index.html').read_text(encoding='utf8')
    # The lesson itself links the construction to its proof/definition.
    by_number = {row['n']: row for row in data['rows']}
    for n, article in re.findall(r'<article id="p(\d+)"[^>]*>(.*?)</article>', lessons, re.S):
        if f'href="interactive/#p{n}"' not in html:
            continue
        for target in {n, *re.findall(r'class="read-book"[^>]*>[^<]*§\s*(\d+)', article)}:
            row = by_number[int(target)]
            row['lesson'] = int(n)
            if 'К доказательству в § ' + target + '<' in article:
                row['proof'] = True
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = build()
    output = '// Generated by update_search.py from reader PDFs. Do not edit.\n'
    output += 'const KISELEV = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding='utf8') != output:
            raise SystemExit('Индекс поиска требует обновления')
    else:
        OUT.write_text(output, encoding='utf8')
    print(f"Проверено записей: {len(data['rows'])}")


if __name__ == '__main__':
    main()
