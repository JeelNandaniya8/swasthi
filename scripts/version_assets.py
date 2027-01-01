"""Give every script and style an address that changes exactly when its content does.

Browsers keep an address with a version for a week without asking again, so a changed file under an old address would
stay old on people's phones. Run this after changing any .js or .css file, or a page the service worker keeps.
`--check` only reports, and runs with the tests."""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ADDRESS = re.compile(r'(?<=\.(?:js))\?v=[0-9a-z]+|(?<=\.css)\?v=[0-9a-z]+')
SHELL = re.compile(r'saathi-shell-[0-9a-z]+')


def digest(paths):
    found = hashlib.sha256()
    for path in sorted(paths):
        found.update(path.name.encode() + b'\0' + ADDRESS.sub('', path.read_text(encoding='utf-8')).encode() + b'\0')
    return found.hexdigest()[:10]


def expected():
    """The text every file should have. The service worker names its store after the pages it keeps as well."""
    assets = [path for kind in ('*.js', '*.css') for path in ROOT.glob(kind) if path.name != 'service-worker.js']
    pages = list(ROOT.glob('*.html'))
    version, shell = digest(assets), digest(assets + pages)
    for path in [*assets, *pages, ROOT / 'service-worker.js', *ROOT.glob('*.py')]:
        before = path.read_text(encoding='utf-8')
        after = ADDRESS.sub('?v=' + version, before)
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
