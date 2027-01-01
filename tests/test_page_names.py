"""Two things on one page must never carry the same id: a label or a test would find the wrong one."""
import re
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class PageNamesTest(unittest.TestCase):
    def test_every_id_on_the_dashboard_is_its_own(self):
        written = re.findall(r'\bid="([^"]+)"', (ROOT / 'dashboard.html').read_text())
        self.assertEqual([name for name, times in Counter(written).items() if times > 1], [])
        made = {(path.name, name) for path in ROOT.glob('*.js') for name in re.findall(r"\.id='([\w-]+)'", path.read_text())}
        self.assertEqual(sorted(pair for pair in made if pair[1] in written), [])


if __name__ == '__main__':
    unittest.main()
