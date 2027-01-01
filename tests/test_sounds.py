"""A name written in one script is found when it is asked for in another."""
import os

import pytest

from sounds import sounds_like

URL = os.getenv('TEST_DATABASE_URL')
pytestmark = pytest.mark.skipif(not URL, reason='needs a disposable database')
SAME = '''gas ગેસ|gas गैस|rice રાઇસ|milk મિલ્ક|soap સોપ|powder પાવડર|cylinder સિલિન્ડર|cylinder सिलेंडर|doctor ડૉક્ટર|passport પાસપોર્ટ|passport पासपोर्ट|ramesh રમેશ|ramesh रमेश
riya રિયા|harsh હર્ષ|priya પ્રિયા|asha આશા|amit અમિત|school સ્કૂલ|light લાઇટ|cake કેક|cooking કૂકિંગ|oil ઓઇલ|sharma શર્મા|insurance ઇન્સ્યોરન્સ|maths મેથ્સ|physics ફિઝિક્સ
chemistry કેમિસ્ટ્રી|biology બાયોલોજી|company કંપની|petrol પેટ્રોલ|dal દાળ|krishna કૃષ્ણ|charger ચાર્જર|netflix નેટફ્લિક્સ|computer કમ્પ્યુટર|coffee કૉફી|neha नेहा|dudh દૂધ|ગેસ गैस|ડોક્ટર ડૉક્ટર'''
OTHER = 'came કામ|come કામ|goose ગેસ|goes ગેસ|sun સોની|class ગ્લાસ|ramesh રમણ|milk મલાઈ|coffee કાફલો|mahesh મહેતા|take ટોક|his હસ|gas ગોસ|test તસ્વીર|note નાટક|rice રસ|some સમય|like લોક'


def pairs(text):
    return [pair.split() for pair in text.replace('\n', '|').split('|')]


@pytest.fixture(scope='module')
def heard():
    import psycopg2
    connection = psycopg2.connect(URL)
    with connection.cursor() as cur:
        def ask(word, text):
            pattern = sounds_like(word)
            if not pattern:
                return False
            cur.execute('SELECT %s ~* %s', (text, pattern))
            return cur.fetchone()[0]
        yield ask
    connection.close()


def test_the_same_word_is_heard_in_another_script(heard):
    missed = [(asked, kept) for pair in pairs(SAME) for asked, kept in (pair, pair[::-1]) if not heard(asked, f'my {kept} here')]
    assert not missed


def test_a_word_that_only_looks_near_is_not(heard):
    wrong = [(asked, kept) for pair in pairs(OTHER) for asked, kept in (pair, pair[::-1]) if heard(asked, f'my {kept} here')]
    assert not wrong


def test_endings_are_allowed_and_the_middle_of_a_word_is_not(heard):
    assert heard('gas', 'ગેસનું બિલ') and heard('ramesh', 'रमेश को') and heard('ટેબ્લેટ', 'BP tablets')
    assert not heard('ગેસ', 'Vegas') and not heard('gas', 'નગેસ') and not heard('ગેસ', 'gasket')


def test_short_and_odd_words_make_no_pattern():
    assert [sounds_like(word) for word in ('ba', 'બા', 'a', '12kg', 'ગેસ2', '', 'é', 'a' * 40, 'k' * 40, '(', '\\')] == [''] * 11
