"""Rehearse a real cumulative upgrade in a disposable copy, without touching the checkout."""
from pathlib import Path
import shutil
import subprocess as sp
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
PDF = 'assets/kiselev-polyhedra.pdf'
PREVIOUS = '6ee4f2950956c07f773353117056420a57a394d5'
CURRENT = '0c68933ce3eaf40c2d085dc79f9e2d1461ac4c98'


def version(commit):
    return sp.check_output(['git', 'show', commit + ':' + PDF], cwd=ROOT)


def run(folder, *cmd, ok=True):
    result = sp.run(cmd, cwd=folder, capture_output=True, text=True)
    if (result.returncode == 0) != ok:
        raise AssertionError((cmd, result.returncode, result.stdout, result.stderr))
    return result.stdout


with tempfile.TemporaryDirectory() as work:
    clone = Path(work) / 'reader'
    shutil.copytree(ROOT, clone, ignore=shutil.ignore_patterns('.git', '__pycache__'))
    html = (clone / 'index.html').read_text()
    assert '§§ 404–408' in html and version(CURRENT) == (ROOT / PDF).read_bytes(), 'Run on issue 3'
    py = [sys.executable, '-B']
    original = (clone / 'search/corpus.js').read_bytes()
    # Unlinked public PDFs must never create search hits.
    (clone / 'assets/unlinked.pdf').write_bytes(version(CURRENT))
    (clone / PDF).write_bytes(version(PREVIOUS))
    run(clone, *py, 'update_contents.py')
    run(clone, *py, 'update_search.py', ok=False)  # stale card
    assert (clone / 'search/corpus.js').read_bytes() == original
    (clone / 'index.html').write_text(html.replace('§§ 404–408','§§ 404–406'))
    run(clone, *py, 'update_contents.py')
    run(clone, *py, 'update_search.py')
    run(clone, *py, 'update_search.py', '--check')
    print(run(clone, 'node', 'search/tests/smoke.cjs').strip())
    assert 'усечённая пирамида' not in (clone / 'search/corpus.js').read_text().lower()
    # Replay publication of issue 3. Stale contents and index must both be detected.
    (clone / PDF).write_bytes(version(CURRENT))
    old = (clone / 'index.html').read_text()
    (clone / 'index.html').write_text(old.replace('§§ 404–406','§§ 404–408'))
    run(clone, *py, 'update_contents.py', '--check', ok=False)
    run(clone, *py, 'update_search.py', ok=False)
    run(clone, *py, 'update_contents.py')
    run(clone, *py, 'update_search.py', '--check', ok=False)
    run(clone, *py, 'update_search.py')
    run(clone, *py, 'update_contents.py', '--check')
    run(clone, *py, 'update_search.py', '--check')
    print(run(clone, 'node', 'search/tests/smoke.cjs').strip())
    assert (clone / 'index.html').read_text() == html
    assert (clone / 'search/corpus.js').read_bytes() == original
    print('Выпуск 2 → 3. Оглавление и индекс воспроизведены побайтно.')
