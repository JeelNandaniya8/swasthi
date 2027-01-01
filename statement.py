"""A month of money from one file: the statement a bank, Google Pay, PhonePe or Paytm gives to its own customer.

The file is read in memory and let go. It is not stored, not sent to any AI, and nothing from it is kept until the
person has seen what was found and said yes. Long numbers (accounts, phones, references) never leave this module."""
import csv
import io
import re
import zipfile
from collections import defaultdict
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from functools import wraps
from uuid import UUID, uuid5
from xml.etree import ElementTree

import psycopg2.extras
from flask import jsonify, request
from pypdf import PdfReader

import alerts
from bills import next_due
from money import ENTRY_LIMIT, amount_of

LARGEST = 6 * 1024 * 1024
PAGES = 60
LETTERS = 700_000
ROWS = 1500
OLDEST = 800

MONTHS = {name: n for n, name in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split(), 1)}
MONTH = r'(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'
DATES = [
    (re.compile(r'(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)'), lambda m: (m[1], m[2], m[3])),
    (re.compile(r'(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)'), lambda m: (m[3], m[2], m[1])),
    (re.compile(r'(\d{1,2})(?:st|nd|rd|th)?[ -]?' + MONTH + r"\.?(?:,? ?-?'?)(\d{4}|\d{2})(?![\d:])", re.I), lambda m: (m[3], MONTHS[m[2].lower()], m[1])),
    (re.compile(MONTH + r' (\d{1,2}),? (\d{4})(?!\d)', re.I), lambda m: (m[3], MONTHS[m[1].lower()], m[2])),
]
# Paytm writes only "01 Dec". The year is then the latest one that is not in the future.
BARE = re.compile(r'(\d{1,2}) ' + MONTH + r'(?![a-z\d])', re.I)
CLOCK = re.compile(r'(?<!\d)\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?', re.I)
MONEY = re.compile(r'(?P<sign>[+-]\s?)?(?:(?:₹|\brs\.?|\binr)\s?(?P<a>\d[\d,]*(?:\.\d{1,2})?)|(?<![\d.,/@-])(?P<b>(?:\d{1,3}(?:,\d{2,3})+|\d+)\.\d{2}))(?![\d,]*\d|%)\s?(?P<side>\(?[cd]r\)?(?![a-z]))?', re.I)
ALONE = re.compile(r'^[^\w\s]?\s?(\d{1,3}(?:,\d{2,3})+|\d{1,7})(?:\.\d{1,2})?$', re.M)
SAID = re.compile(r'\b(?:(?P<out>paid to|sent to|money sent|transfer(?:red)? to|to transfer|upi/dr|debit(?:ed)?|dr|withdraw(?:al|n)?|wdl|purchase|recharge of|bill paid|paid for)|(?P<in>received from|money received|by transfer|upi/cr|credit(?:ed)?|cr|deposit(?:ed)?|refund|cashback|salary|interest))\b', re.I)
FAILED = re.compile(r'\b(?:failed|declined|unsuccessful|cancelled)\b', re.I)
SUMS = re.compile(r'\b(?:opening|closing|available) balance\b|\bb/?f\b|\bbrought forward\b|\bcarried forward\b|\bgrand total\b|\btotal (?:debit|credit|withdraw|deposit|money|paid)', re.I)
OPENING = re.compile(r'(?:opening balance|brought forward|\bb/f)[^\d₹-]{0,90}(?:₹|rs\.?|inr)?\s?([\d,]+\.\d{2})', re.I)
NAMED = re.compile(r'(?:paid to|received from|money sent to|sent to|transferred to|bill paid to|paid for)[ :\n]+(.+?)(?= ?\b(?:upi|transaction|txn|utr|ref(?:erence)?|paid by|debited|credited|using|on)\b| {3}|\n|$)', re.I)
NOISE = re.compile(r'(?:to|by)? ?(?:transfer|(?:neft|imps|rtgs|upi|ach) (?:cr|dr|in|out)|[a-z]{4}\d+|upi|dr|cr|p2[pma]|imps|neft|rtgs|ach|nach|ecs|mmt|inb|pos|na|ecom|payment|pay|collect|sent|using|ref|no|self|others?|bil|onl|bpay|ift|tpt|ib|mb|mob|net ?banking|upi intent|[a-z]{4}0\w*|yesb|hdfc|sbin|utib|icic|pytm|kkbk|punb|barb|ubin|cnrb|ioba|idib|idfb|indb|fdrl|airp|jiop|.*\bbank(?: ltd| limited| of .*)?|payment (?:from|to|via|for).*|paid via.*|transfer (?:to|from).*|pay to.*|withdrawal|deposit|debit|credit|chq.*|value date|dated?|amount)', re.I)
CASH = re.compile(r'\b(?:atm|nwd|atw|eaw|cash (?:wdl|withdrawal))\b', re.I)
# What a home pays again and again. One payment is then enough to ask about it.
AGAIN = re.compile(r'\b(?:rent|emi|insurance|lic|premium|electricity|torrent power|pgvcl|dgvcl|mgvcl|ugvcl|bescom|tata power|adani|gas|broadband|wifi|netflix|hotstar|spotify|youtube|prime|jio|airtel|vi|vodafone|bsnl|school|tuition|society|maintenance|sip|mutual fund)\b', re.I)


class Locked(Exception):
    """The file asks for its password."""


def number(value):
    """A cell or a word as money, or None."""
    text = re.sub(r'(?i)[₹,\s]|rs\.?|inr|\(?[cd]r\)?$', '', str(value or '')).strip()
    try:
        amount = Decimal(text)
    except InvalidOperation:
        return None
    return round(amount, 2) if amount.is_finite() and abs(amount) < 10**10 else None


def day_at(text, today, bare=False):
    """The date that words begin with, and where it ends."""
    for shape, parts in DATES:
        found = shape.match(text)
        if not found:
            continue
        year, month, day = map(int, parts(found))
        year += 2000 if year < 100 else 0
        if month > 12 >= day:
            month, day = day, month
        try:
            return date(year, month, day), found.end()
        except ValueError:
            return None, 0
    found = bare and BARE.match(text)
    if found:
        for year in (today.year, today.year - 1):
            try:
                day = date(year, MONTHS[found[2].lower()], int(found[1]))
            except ValueError:
                continue
            if day <= today:
                return day, found.end()
    return None, 0


def undated(text):
    for shape, _ in DATES:
        text = shape.sub(' ', text)
    return CLOCK.sub(' ', text)


def tidy(words):
    """A name as a person would write it, without one long number in it."""
    words = re.sub(r'\S*\d{4,}\S*|[xX*]{2,}\d*', ' ', words)
    words = ' '.join(re.sub(r"[^\w\s&.'()-]+", ' ', words).split()).strip(" -.'(")
    if words.isupper() or words.islower():
        words = ' '.join(word if len(word) < 4 and words.isupper() and not re.search('[AEIOU]', word) else word.capitalize() for word in words.split())
    return words[:60].strip()


def who(text, kind):
    """Whom the money went to or came from, in the words of the file."""
    if kind == 'spent' and CASH.search(text):
        return 'ATM'
    named = NAMED.search(MONEY.sub('\n', text))
    if named and tidy(named[1]):
        return tidy(named[1])
    text, handle = MONEY.sub(' ', text), ''
    if text.count('/') > 2:  # a bank breaks its long line anywhere, even inside a name
        text = text.replace('\n', ' ')
    for part in re.split(r'[/|:*\n]+|\s*-+\s*| {3,}', text):
        part = ' '.join(part.split())
        if '@' in part:
            handle = handle or re.sub(r'[\d._]+', ' ', part.split('@')[0])
            continue
        clean = tidy(part)
        if len(re.findall(r'[^\W\d_]', clean)) >= 3 and not NOISE.fullmatch(clean):
            return clean
    return tidy(handle) if len(handle.strip()) >= 3 else ''


def side_of(text):
    """The first words that say which way the money went."""
    found = SAID.search(text)
    return None if not found else 'spent' if found['out'] else 'came'


def blocks_of(text, today):
    """A payment begins where a line begins with a date, and runs until the next one."""
    lines = [' '.join(line.replace('\xa0', ' ').split()) if '   ' not in line else re.sub(r' {3,}', '   ', line.strip()) for line in text.splitlines()]
    bare = sum(bool(day_at(re.sub(r'^\d{1,5}[.)]? +(?=\d)', '', line), today)[0]) for line in lines) < 2
    blocks = []
    for line in lines:
        if not line:
            continue
        start = line
        day, end = day_at(line, today, bare)
        if not day:
            start = re.sub(r'^\d{1,5}[.)]?\s+(?=\d|[A-Za-z]{3} \d)', '', line)
            day, end = day_at(start, today, bare)
        if day and re.match(r' ?(?:-|–|to) ?(?=\d|[A-Za-z]{3,9} \d)', start[end:]) and day_at(re.sub(r'^ ?(?:-|–|to) ?', '', start[end:]), today, bare)[0]:
            continue  # "1 December to 31 December" is what the file covers
        if day:
            # A second date with nothing said in between is the value date of the same payment.
            if blocks and not re.search(r'[^\W\d_]', undated(blocks[-1][1])) and not MONEY.search(blocks[-1][1]):
                blocks[-1][1] += '\n' + start[end:]
                continue
            blocks.append([day, start[end:]])
        elif blocks and len(blocks[-1][1]) < 700:
            blocks[-1][1] += '\n' + line
    return blocks


def from_text(text, today):
    """Payments in the running words of a PDF, and how many could not be read surely."""
    found, last = [], OPENING.search(text)
    for day, words in blocks_of(text, today):
        # What follows a page's own sums belongs to the page, not to the payment above it.
        sums = SUMS.search(words)
        if sums:
            words = words[:sums.start()]
        words = undated(words)
        money = [(number(m['a'] or m['b']), (m['sign'] or '').strip(), (m['side'] or '').strip('()').lower()) for m in MONEY.finditer(words)]
        money = [item for item in money if item[0]]
        if not money and SAID.search(words):
            alone = ALONE.search(words)
            if alone and number(alone[1]):
                money = [(number(alone[1]), '', '')]
        if money and not FAILED.search(words):
            found.append({'day': day, 'text': words, 'money': money, 'kind': None})
    # With a running balance, the balance itself says which way each payment went.
    opening = number(last[1]) if last else None

    def walk(order, before):
        said = {}
        for place in order:
            money = [item[0] for item in found[place]['money']]
            if len(money) < 2:
                continue
            for amount in money[:-1]:
                if before is not None and before - amount == money[-1]:
                    said[place] = ('spent', amount)
                elif before is not None and before + amount == money[-1]:
                    said[place] = ('came', amount)
            before = money[-1]
        return said
    places = range(len(found))
    said = max(walk(places, opening), walk(reversed(places), opening), key=len)
    balanced = len(said) * 2 >= sum(len(item['money']) > 1 for item in found) > 0
    rows, unsure = [], 0
    for place, item in enumerate(found):
        amount, sign, side = item['money'][0]
        kind = None
        if place in said:
            kind, amount = said[place]
        elif side:
            kind = 'spent' if side == 'dr' else 'came'
        elif sign:
            kind = 'spent' if sign == '-' else 'came'
        elif len(item['money']) == 1 or balanced:
            kind = side_of(item['text'])
        if not kind:
            unsure += 1
            continue
        rows.append({'day': item['day'], 'kind': kind, 'amount': amount, 'note': who(item['text'], kind)})
    return rows, unsure


HEADS = [('day', r'(?:txn|transaction|tran|post(?:ing)?|value|payment)?[ ._]*date.*|date.*'), ('out', r'.*(?:withdraw|debit).*|dr(?: amount)?|paid out|money out'),
         ('in', r'.*(?:deposit|credit).*|cr(?: amount)?|paid in|money in'), ('side', r'.*(?:dr ?/ ?cr|cr ?/ ?dr).*|type|transaction type|txn type'), ('amount', r'.*amount.*'),
         ('note', r'.*(?:narration|description|particular|details|remark|payee|merchant|to ?/ ?from|name).*'), ('state', r'.*status.*')]


def from_rows(table, today):
    """Payments in a table that has a name over each column. None when it has no such names."""
    for top, row in enumerate(table[:80]):
        at = {}
        for column, cell in enumerate(row):
            name = ' '.join(re.sub(r'[()₹.]', ' ', str(cell or '')).split()).lower()
            for key, shape in [] if not name or len(name) > 40 else [HEADS[3], *HEADS[:3], *HEADS[4:]]:
                if key not in at and re.fullmatch(shape, name) and not ('balance' in name):
                    at[key] = column
                    break
        if 'day' in at and ('amount' in at or 'out' in at or 'in' in at):
            break
    else:
        return None
    rows, unsure = [], 0
    for row in table[top + 1:]:
        cell = lambda key: str(row[at[key]] or '').strip() if key in at and at[key] < len(row) else ''
        words, day = cell('day'), None
        if re.fullmatch(r'\d{5}(?:\.\d+)?', words):  # a spreadsheet counts its days from the end of 1899
            day = date(1899, 12, 30) + timedelta(days=int(float(words)))
        elif words:
            day = day_at(words, today, True)[0]
        if not day or FAILED.search(cell('state')):
            continue
        note, out, came, amount = cell('note'), number(cell('out')), number(cell('in')), number(cell('amount'))
        if out or came:
            kind, amount = ('spent', abs(out)) if out else ('came', abs(came))
        elif amount:
            side = (cell('side') or cell('amount')[-3:]).lower()
            kind = 'spent' if re.search(r'\bdr\b|debit|sent|paid|out', side) or amount < 0 else 'came' if re.search(r'\bcr\b|credit|receiv|in\b', side) or cell('amount').startswith('+') else side_of(note)
            amount = abs(amount)
        else:
            continue
        if not kind:
            unsure += 1
            continue
        rows.append({'day': day, 'kind': kind, 'amount': amount, 'note': who(note, kind) or tidy(note)})
    return rows, unsure


def sheet_rows(content):
    """The first sheet of an .xlsx file, with nothing but what is already in Python."""
    with zipfile.ZipFile(io.BytesIO(content)) as book:
        if sum(item.file_size for item in book.infolist()) > 40 * 1024 * 1024:
            raise ValueError('This file is too large. Choose one month at a time.')
        names = book.namelist()

        def tree(name):
            data = book.read(name)
            if b'<!DOCTYPE' in data or b'<!ENTITY' in data:
                raise ValueError('This file could not be read.')
            return ElementTree.fromstring(data)
        words = [''.join(part.text or '' for part in item.iter() if part.tag.endswith('}t')) for item in tree('xl/sharedStrings.xml')] if 'xl/sharedStrings.xml' in names else []
        sheet = min(name for name in names if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', name))
        table = []
        for line in tree(sheet).iter():
            if not line.tag.endswith('}row') or len(table) >= 6000:
                continue
            row = []
            for cell in line:
                column = 0
                for letter in re.match(r'[A-Z]*', cell.get('r', ''))[0]:
                    column = column * 26 + ord(letter) - 64
                column = min(column or len(row) + 1, 60)
                row += [''] * (column - len(row))
                text = ''.join(part.text or '' for part in cell.iter() if part.tag.endswith('}v') or part.tag.endswith('}t'))
                row[column - 1] = words[int(text)] if cell.get('t') == 's' and text.isdigit() and int(text) < len(words) else text
            table.append(row)
        return table


def read(content, password, today):
    """What a file says: (payments, lines that were unsure)."""
    if content.startswith(b'%PDF-'):
        reader = PdfReader(io.BytesIO(content), strict=False)
        if reader.is_encrypted and not reader.decrypt(''):
            if not password:
                raise Locked('This file has a password. Your bank tells you which one it is.')
            if not reader.decrypt(password):
                raise Locked('That password did not open the file.')
        pages, size = [], 0
        for page in reader.pages[:PAGES]:
            pages.append(page.extract_text() or '')
            size += len(pages[-1])
            if size > LETTERS:
                break
        return from_text('\n'.join(pages)[:LETTERS], today)
    plain = None
    if content.startswith(b'PK\x03\x04'):
        table = sheet_rows(content)
    elif content.startswith(b'\xd0\xcf\x11\xe0') or b'\x00' in content[:2000] and not content.startswith((b'\xff\xfe', b'\xfe\xff')):
        raise ValueError('This kind of file cannot be read here. Choose a PDF, CSV or .xlsx file.')
    else:
        plain = text = content.decode('utf-16' if content.startswith((b'\xff\xfe', b'\xfe\xff')) else 'utf-8-sig', 'replace')[:LETTERS * 3]
        # The mark that parts the columns is the one that stands in the most lines.
        lines = text.splitlines()[:200]
        mark = max(',\t;|', key=lambda one: sum(line.count(one) > 1 for line in lines))
        table = list(csv.reader(text.splitlines(), delimiter=mark))[:6000]
    found = from_rows(table, today)
    return found if found is not None else from_text(plain or '\n'.join('   '.join(str(cell or '') for cell in row) for row in table), today)


def comes_again(rows, today):
    """What went out month after month to the same name: a bill that nobody wrote down yet."""
    names = defaultdict(list)
    for row in rows:
        if row['kind'] == 'spent' and row['note'] and row['note'] != 'ATM':
            names[row['note'].lower()].append(row)
    found = []
    for same in names.values():
        last = max(same, key=lambda row: row['day'])
        months = {(row['day'].year, row['day'].month) for row in same}
        # Once a month, near the same day, near the same amount.
        steady = len(same) == len(months) and all(abs(row['amount'] - last['amount']) * 4 <= last['amount'] and min((row['day'].day - last['day'].day) % 30, (last['day'].day - row['day'].day) % 30) <= 5 for row in same)
        if not steady or last['amount'] < 50 or not (len(months) > 1 or AGAIN.search(last['note'])) or (today - last['day']).days > 62:
            continue
        due = last['day']
        while due <= today:
            due = next_due(due, last['day'].day, 'monthly')
        found.append({'title': last['note'], 'amount': str(last['amount']), 'due_date': due.isoformat(), 'months': len(months)})
    return sorted(found, key=lambda item: (-item['months'], -Decimal(item['amount'])))[:8]


def register(app, b):
    @contextmanager
    def db():
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                yield conn, cur
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def private(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            uid = b['require_user_id']()
            if not uid:
                return jsonify(error='Please log in first.', login_required=True), 401
            try:
                return fn(uid, *args, **kwargs)
            except Locked as error:
                return jsonify(error=str(error), code='statement_locked'), 422
            except ValueError as error:
                return jsonify(error=str(error)), 400
        return wrapped

    def local_today(cur, uid):
        return datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    @app.post('/api/money/statement')
    @private
    def look(uid):
        busy = b['limited']('statement', str(uid), 20, 30)
        if busy:
            return busy
        file = request.files.get('file')
        content = file.stream.read(LARGEST + 1) if file else b''
        if not content:
            raise ValueError('Choose a file first.')
        if len(content) > LARGEST:
            raise ValueError('This file is too large. Choose one month at a time.')
        with db() as (_, cur):
            today = local_today(cur, uid)
        try:
            rows, unsure = read(content, request.form.get('password', '')[:120], today)
        except (Locked, ValueError) as error:
            if type(error) in (Locked, ValueError):
                raise
            raise ValueError('This file could not be read.') from None
        except Exception:
            # The reason may hold words of the file, so only its kind is written down.
            app.logger.info('A statement could not be read')
            raise ValueError('This file could not be read.') from None
        rows = [row for row in rows if 0 < row['amount'] < 10**10 and today - timedelta(days=OLDEST) <= row['day'] <= today]
        rows.sort(key=lambda row: row['day'])
        cut, rows = max(0, len(rows) - ROWS), rows[-ROWS:]
        if not rows:
            raise ValueError('No payments were found in this file. Try the statement as a PDF or CSV from the app itself.')
        with db() as (_, cur):
            first, last = rows[0]['day'] - timedelta(days=4), rows[-1]['day'] + timedelta(days=4)
            cur.execute('''SELECT kind,amount,happened_on AS day,1 AS near FROM money_entries WHERE user_id=%s AND happened_on BETWEEN %s AND %s
                UNION ALL SELECT 'spent',amount,(paid_at AT TIME ZONE %s)::date,3 FROM bill_payments WHERE user_id=%s AND amount IS NOT NULL AND paid_at BETWEEN %s AND %s''',
                        (uid, first, last, str(alerts.zone_of(cur, uid)), uid, first, last + timedelta(days=1)))
            known = defaultdict(list)
            for item in cur.fetchall():
                known[item['kind'], item['amount']].append((item['day'], item['near']))
            cur.execute('SELECT title,amount,due_day FROM bills WHERE user_id=%s AND active', (uid,))
            bills = cur.fetchall()
        for row in rows:
            # Each thing already written down answers for one payment only.
            same = known[row['kind'], row['amount']]
            match = min((item for item in same if abs((item[0] - row['day']).days) <= item[1]), key=lambda item: abs((item[0] - row['day']).days), default=None)
            row['here'] = match is not None
            if match:
                same.remove(match)

        def written(item):
            name, day = item['title'].lower(), int(item['due_date'][8:])
            return any(name in bill['title'].lower() or bill['title'].lower() in name or bill['amount'] == Decimal(item['amount']) and abs(bill['due_day'] - day) <= 4 for bill in bills)
        return jsonify(rows=[{**row, 'day': row['day'].isoformat(), 'amount': str(row['amount'])} for row in rows], unsure=unsure, cut=cut,
                       again=[item for item in comes_again(rows, today) if not written(item)])

    def body():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the money details.')
        return data

    @app.post('/api/money/statement/keep')
    @private
    def keep(uid):
        data = body()
        rows = data.get('rows')
        try:
            batch = UUID(str(data.get('client_id')))
        except ValueError:
            raise ValueError('Check the money details.') from None
        if not isinstance(rows, list) or not 1 <= len(rows) <= ROWS or not all(isinstance(row, dict) and row.get('kind') in ('spent', 'came') for row in rows):
            raise ValueError('Check the money details.')
        with db() as (conn, cur):
            today = local_today(cur, uid)
            cur.execute('''SELECT (SELECT COUNT(*) FROM money_entries WHERE user_id=%s) AS n,p.id,p.starts_on,p.ends_on FROM (SELECT 1) one
                LEFT JOIN LATERAL (SELECT * FROM money_periods WHERE user_id=%s ORDER BY id DESC LIMIT 1) p ON TRUE''', (uid, uid))
            now = cur.fetchone()
            if now['n'] + len(rows) > ENTRY_LIMIT:
                raise ValueError('You have reached the limit for saved entries.')
            values = []
            for place, row in enumerate(rows):
                try:
                    day = date.fromisoformat(row.get('day'))
                except (TypeError, ValueError):
                    raise ValueError('Check the money details.') from None
                if not today - timedelta(days=OLDEST) <= day <= today:
                    raise ValueError('Check the money details.')
                note = tidy(row['note']) if isinstance(row.get('note'), str) else ''
                # What left the bank before the money was counted is already missing from that count.
                inside = now['id'] and now['starts_on'] < day <= now['ends_on']
                values.append((uid, now['id'] if inside else None, str(uuid5(batch, str(place))), row['kind'], amount_of(row.get('amount')), note, day))
            saved = psycopg2.extras.execute_values(cur, '''INSERT INTO money_entries(user_id,period_id,client_id,kind,amount,note,happened_on) VALUES %s
                ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING id''', values, page_size=ROWS, fetch=True)
            conn.commit()
        return jsonify(ids=[row['id'] for row in saved]), 201

    @app.post('/api/money/statement/undo')
    @private
    def undo(uid):
        ids = body().get('ids')
        if not isinstance(ids, list) or not 1 <= len(ids) <= ROWS or not all(type(one) is int for one in ids):
            raise ValueError('Check the money details.')
        with db() as (conn, cur):
            cur.execute('DELETE FROM money_entries WHERE user_id=%s AND id=ANY(%s)', (uid, ids))
            conn.commit()
        return jsonify(ok=True)
