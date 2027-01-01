"""Give every script and style an address that changes exactly when its own content does.

Browsers keep an address with a version for a month without asking again, so a changed file under an old address would
stay old on people's phones, and a file that did not change need not travel again. Run this after changing any .js or
.css file, or a page the service worker keeps. `--check` only reports, and runs with the tests."""
import hashlib
import re
import sys
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ADDRESS = re.compile(r'(/[\w./-]+\.(?:js|css))\?v=[0-9a-z]+')
LOOSE = re.compile(r'\.(?:js|css)\?v=')
SHELL = re.compile(r'saathi-shell-[0-9a-z]+')


def short(text):
    return hashlib.sha256(text.encode()).hexdigest()[:10]


@cache
def fresh(path, above=()):
    """A file's text with the address of every file it names. Two files that name each other are held to their own words."""
    def address(found):
        other = ROOT / found[1].lstrip('/')
        if other in (*above, path):
            return found[1] + '?v=' + short(ADDRESS.sub(r'\1', other.read_text(encoding='utf-8')))
        return found[1] + '?v=' + short(fresh(other, (*above, path)))
    return ADDRESS.sub(address, path.read_text(encoding='utf-8'))


def expected():
    """The text every file should have. The service worker names its store after everything it might keep."""
    assets = sorted(path for kind in ('*.js', '*.css') for path in ROOT.glob(kind) if path.name != 'service-worker.js')
    pages = sorted(ROOT.glob('*.html'))
    shell = short('\0'.join(path.name + '\0' + fresh(path) for path in assets + pages))
    for path in [*assets, *pages, ROOT / 'service-worker.js', *sorted(ROOT.glob('*.py'))]:
        before, after = path.read_text(encoding='utf-8'), fresh(path)
        if len(LOOSE.findall(before)) != len(ADDRESS.findall(before)):
            raise SystemExit(f'{path.name} builds a versioned address out of pieces. Write the whole address, so it can be kept fresh.')
        if path.name == 'service-worker.js':
            after = SHELL.sub('saathi-shell-' + shell, after)
        if after != before:
            yield path, after


def main():
    stale = list(expected())
    if '--check' in sys.argv:
        for path, _ in stale:
            print(f'{path.name} names an old version of a script or style.')
        return bool(stale)
    for path, after in stale:
        path.write_text(after, encoding='utf-8')
    print(f'{len(stale)} files updated.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
