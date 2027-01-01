"""A statement becomes a month of money: read in memory, shown first, kept only on a yes, and taken back whole.

The layouts are written by hand after the shapes these apps use. No real person's statement is in this file."""
import io
import os
import uuid
import zipfile
from datetime import date, datetime, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

import pytest
from statement import Locked, comes_again, from_text, read
from test_database_flows import db_app, one
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
NOW = date(2027, 1, 1)
SHAPES = {
    'gpay': ("""Transaction statement
9876543210, me@example.com
Transaction statement period 01 December 2026 - 31 December 2026 Sent ₹1,320 Received ₹5,000
Date & time Transaction details Amount
01 Dec, 2026
10:15 AM
Paid to RAMESH TEA STALL
UPI Transaction ID: 433412345678
Paid by HDFC Bank 1234
₹20
03 Dec, 2026
06:05 PM
Received from Nita Patel
UPI Transaction ID: 433412345679
Paid to HDFC Bank 1234
₹5,000
05 Dec, 2026
09:00 AM
Paid to Jio Prepaid
UPI Transaction ID: 433412345680
Paid by HDFC Bank 1234
₹1,300
Note: This statement reflects payments made by you on the Google Pay app.
Page 1 of 1""",
        [('2026-12-01', 'spent', '20.00', 'Ramesh Tea Stall'), ('2026-12-03', 'came', '5000.00', 'Nita Patel'), ('2026-12-05', 'spent', '1300.00', 'Jio Prepaid')]),
    'phonepe': ("""Transaction Statement for +919876543210
Dec 01, 2026 - Dec 31, 2026
Date Transaction Details Type Amount
Dec 31, 2026
10:15 am
Paid to Zomato
Transaction ID T2612310000000000
UTR No. 433412345678
Paid by XX1234
DEBIT ₹245
Dec 30, 2026
09:10 pm
Received from KIRAN SHAH
Transaction ID T2612300000
UTR No. 4334
Credited to XX1234
CREDIT ₹500.50""",
        [('2026-12-31', 'spent', '245.00', 'Zomato'), ('2026-12-30', 'came', '500.50', 'Kiran Shah')]),
    'paytm': ("""Paytm Statement for 1 DEC'26 - 31 DEC'26
Date & Time Transaction Details Notes & Tags Your Account Amount
31 Dec
4:20 PM
Paid to Apollo Pharmacy
UPI ID: apollo@ptys on
UPI Ref No: 433412345678
Tag: # Medical
HDFC Bank - 34 - Rs.349
30 Dec
1:20 PM
Money sent to Raju Bhai
UPI ID: raju@ptys on
HDFC Bank - 34 - Rs.1,000
29 Dec
1:20 PM
Received from Dipa
HDFC Bank - 34 + Rs.50""",
        [('2026-12-31', 'spent', '349.00', 'Apollo Pharmacy'), ('2026-12-30', 'spent', '1000.00', 'Raju Bhai'), ('2026-12-29', 'came', '50.00', 'Dipa')]),
    'hdfc': ("""HDFC BANK Statement From : 01/12/2026 To : 31/12/2026
Date Narration Chq./Ref.No. Value Dt Withdrawal Amt. Deposit Amt. Closing Balance
01/12/26 UPI-RAMESH TEA STALL-RAMESH.T@YBL-YESB0YB 0000433412345678 01/12/26 20.00 9,980.00
LUPI-433412345678-PAYMENT FROM PHONE
02/12/26 NEFT CR-SBIN0001234-ACME PVT LTD-SALARY SBIN1234567 02/12/26 25,000.00 34,980.00
05/12/26 NWD-512345XXXXXX1234-S1ACRJ12-RAJKOT 0000000012345 05/12/26 2,000.00 32,980.00
STATEMENT SUMMARY :-
Opening Balance Dr Count Cr Count Debits Credits Closing Bal
10,000.00 2 1 2,020.00 25,000.00 32,980.00""",
        [('2026-12-01', 'spent', '20.00', 'Ramesh Tea Stall'), ('2026-12-02', 'came', '25000.00', 'Acme PVT LTD'), ('2026-12-05', 'spent', '2000.00', 'ATM')]),
    'sbi': ("""Account Statement from 1 Dec 2026 to 31 Dec 2026
Txn Date Value Date Description Ref No./Cheque No. Debit Credit Balance
1 Dec 2026 1 Dec 2026 TO TRANSFER-
UPI/DR/433412345678/RAMESH
K/YESB/ramesh.k@/UPI--
TRANSFER TO 4897692162090
120.00 12,345.60
3 Dec
2026
3 Dec
2026
BY TRANSFER-UPI/CR/4334/NITA PATEL/SBIN/nita@ok/UPI-- 500.00 12,845.60""",
        [('2026-12-01', 'spent', '120.00', 'Ramesh K'), ('2026-12-03', 'came', '500.00', 'Nita Patel')]),
    'icicicsv': ("""DETAILED STATEMENT,,,,,,,
Account Number,123456789012,,,,,,
S No.,Value Date,Transaction Date,Cheque Number,Transaction Remarks,Withdrawal Amount (INR ),Deposit Amount (INR ),Balance (INR )
1,01/12/2026,01/12/2026,-,UPI/433412345678/Payment from Ph/ramesh@ybl/State Bank,120.0,0.0,1000.0
2,02/12/2026,02/12/2026,-,BIL/ONL/0012/NETFLIX COM/x,199.00,,801.0
3,05/12/2026,05/12/2026,-,NEFT-SBIN123-ACME LTD,,"25,000.00",25801""",
        [('2026-12-01', 'spent', '120.00', 'Ramesh'), ('2026-12-02', 'spent', '199.00', 'Netflix Com'), ('2026-12-05', 'came', '25000.00', 'Acme LTD')]),
    'kotak': ("""Sl. No.,Transaction Date,Value Date,Description,Chq / Ref No.,Amount,Dr / Cr,Balance,Dr / Cr
1,01-12-2026 10:20:11,01-12-2026,UPI/RAMESH TEA/433412345678/Payment from Ph,UPI-43,120.00,DR,"1,000.00",CR
2,02-12-2026 10:20:11,02-12-2026,Received from Dipa,UPI-43,50.00,CR,"1,050.00",CR""",
        [('2026-12-01', 'spent', '120.00', 'Ramesh Tea'), ('2026-12-02', 'came', '50.00', 'Dipa')]),
}

said = lambda rows: [(str(row['day']), row['kind'], str(row['amount']), row['note']) for row in rows]


@pytest.mark.parametrize('name', SHAPES)
def test_each_shape_is_read(name):
    text, expected = SHAPES[name]
    rows, unsure = read(text.encode(), '', NOW)
    assert said(rows) == expected and not unsure
    assert not any(part.isdigit() and len(part) > 3 for row in rows for part in row['note'].split())


def test_what_is_not_sure_is_not_guessed():
    rows, unsure = from_text("""01/12/2026 RAMESH 120.00
02/12/2026 Paid to Failed Shop FAILED ₹50
03/12/2026 Paid to Dipa ₹30""", NOW)
    assert said(rows) == [('2026-12-03', 'spent', '30.00', 'Dipa')] and unsure == 1
    assert from_text('The quick brown fox, 5 December 2026', NOW) == ([], 0)


def test_a_balance_tells_the_way_in_either_order():
    lines = ['01/12/26 SHOP ONE 100.00 900.00', '02/12/26 SHOP TWO 50.00 950.00', '03/12/26 SHOP THREE 25.00 925.00']
    for text in ('Opening Balance 1,000.00\n' + '\n'.join(lines), 'Opening Balance 1,000.00\n' + '\n'.join(reversed(lines))):
        assert sorted((str(row['day']), row['kind']) for row in from_text(text, NOW)[0]) == [('2026-12-01', 'spent'), ('2026-12-02', 'came'), ('2026-12-03', 'spent')]


def sheet(rows):
    from xml.sax.saxutils import escape
    cells = ''.join('<row>' + ''.join(f'<c r="{chr(65 + n)}{r}" t="inlineStr"><is><t>{escape(str(v))}</t></is></c>' if not isinstance(v, (int, float)) else f'<c r="{chr(65 + n)}{r}"><v>{v}</v></c>' for n, v in enumerate(row)) + '</row>' for r, row in enumerate(rows, 1))
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as book:
        book.writestr('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + cells + '</sheetData></worksheet>')
    return out.getvalue()


def test_a_spreadsheet_is_read_and_a_strange_file_is_not():
    rows, _ = read(sheet([['My bank'], ['Date', 'Narration', 'Debit', 'Credit', 'Balance'], [46357, 'UPI-SHOP & SONS-a@b', 45.5, '', 100], ['06/12/2026', 'UPI/CR/1/DIPA/SBIN', '', 20, 120]]), '', NOW)
    assert said(rows) == [('2026-12-01', 'spent', '45.50', 'Shop & Sons'), ('2026-12-06', 'came', '20.00', 'Dipa')]
    for content in (b'\xd0\xcf\x11\xe0old excel', b'\x89PNG\r\n\x1a\n\x00\x00'):
        with pytest.raises(ValueError, match='cannot be read here'):
            read(content, '', NOW)


def pdf(lines, password=None):
    from pypdf import PdfReader, PdfWriter
    words = 'BT /F1 11 Tf 40 780 Td 14 TL ' + ' '.join('(' + line.replace('(', '').replace(')', '') + ") Tj T*" for line in lines) + ' ET'
    parts = [b'<</Type/Catalog/Pages 2 0 R>>', b'<</Type/Pages/Kids[3 0 R]/Count 1>>', b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
             b'<</Length %d>>stream\n%s\nendstream' % (len(words), words.encode()), b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']
    data, places = b'%PDF-1.4\n', []
    for n, part in enumerate(parts, 1):
        places.append(len(data))
        data += b'%d 0 obj%s endobj\n' % (n, part)
    start = len(data)
    data += b'xref\n0 6\n0000000000 65535 f \n' + b''.join(b'%010d 00000 n \n' % place for place in places) + b'trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF' % start
    if not password:
        return data
    writer = PdfWriter(clone_from=PdfReader(io.BytesIO(data)))
    writer.encrypt(password, algorithm='AES-256')
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def test_a_locked_file_asks_for_its_password():
    content = pdf(['01/12/2026 Paid to Dipa Rs.30'], 'open')
    for password in ('', 'wrong'):
        with pytest.raises(Locked):
            read(content, password, NOW)
    assert said(read(content, 'open', NOW)[0]) == [('2026-12-01', 'spent', '30.00', 'Dipa')]


def test_what_comes_every_month_is_noticed():
    row = lambda day, note, amount: {'day': date.fromisoformat(day), 'kind': 'spent', 'note': note, 'amount': Decimal(amount)}
    rows = [row(f'2026-{month}-03', 'Shree Hari', '8000') for month in (10, 11, 12)] + [row(f'2026-12-{day:02}', 'Tea', '60') for day in range(1, 20)] + [row('2026-12-31', 'Jio Fiber', '599'), row('2026-12-09', 'New shirt', '900')]
    assert [(item['title'], item['due_date'], item['months']) for item in comes_again(rows, NOW)] == [('Shree Hari', '2027-01-03', 3), ('Jio Fiber', '2027-01-31', 1)]


TODAY = datetime.now(ZoneInfo('Asia/Kolkata')).date()
on = lambda back: (TODAY - timedelta(days=back)).strftime('%d/%m/%Y')


def bring(client, text, **more):
    return client.post('/api/money/statement', data={'file': (io.BytesIO(text if isinstance(text, bytes) else text.encode()), 'statement.csv'), **more}, content_type='multipart/form-data')


@database
def test_a_file_is_seen_kept_once_and_taken_back(db_app):
    _, client, db = db_app
    client.post('/api/money/entries', json={'client_id': str(uuid.uuid4()), 'kind': 'spent', 'amount': '120', 'note': 'Chai', 'day': (TODAY - timedelta(days=3)).isoformat()})
    text = f'Date,Description,Debit,Credit\n{on(3)},UPI/RAMESH/9876543210,120.00,\n{on(3)},UPI/RAMESH/9876543210,120.00,\n{on(2)},Received from Dipa,,500\n{on(900)},Too old,10,\n{on(-3)},Not yet,10,\n'
    got = bring(client, text).json
    assert [(row['amount'], row['kind'], row['note'], row['here']) for row in got['rows']] == [('120.00', 'spent', 'Ramesh', True), ('120.00', 'spent', 'Ramesh', False), ('500.00', 'came', 'Dipa', False)]
    assert one(db, 'SELECT COUNT(*) FROM money_entries')['count'] == 1  # looking keeps nothing
    rows = [{name: row[name] for name in ('day', 'kind', 'amount', 'note')} for row in got['rows'] if not row['here']]
    batch = str(uuid.uuid4())
    first = client.post('/api/money/statement/keep', json={'client_id': batch, 'rows': rows})
    assert first.status_code == 201 and client.post('/api/money/statement/keep', json={'client_id': batch, 'rows': rows}).json == first.json
    money = client.get('/api/money').json
    assert len(money['entries']) == 3 and sum(float(month['whole']) for month in money['where']) == 240
    assert all(row['here'] for row in bring(client, text).json['rows'])
    assert client.post('/api/money/statement/undo', json={'ids': first.json['ids']}).status_code == 200
    assert one(db, 'SELECT COUNT(*) FROM money_entries')['count'] == 1


@database
def test_money_counted_today_is_not_taken_twice(db_app):
    _, client, _ = db_app
    client.post('/api/money/period', json={'client_id': str(uuid.uuid4()), 'amount': '3000', 'ends_on': (TODAY + timedelta(days=9)).isoformat()})
    row = lambda back: {'day': (TODAY - timedelta(days=back)).isoformat(), 'kind': 'spent', 'amount': '100', 'note': 'Bus'}
    client.post('/api/money/statement/keep', json={'client_id': str(uuid.uuid4()), 'rows': [row(0), row(4)]})
    assert client.get('/api/money').json['period']['left'] == '3000.00'


@database
def test_bad_files_and_other_people(db_app):
    app, client, db = db_app
    assert client.post('/api/money/statement').status_code == 400
    assert bring(client, 'nothing here').json['error'].startswith('No payments were found')
    locked = bring(client, pdf([f'{on(1)} Paid to Dipa Rs.30'], 'open'))
    assert locked.status_code == 422 and locked.json['code'] == 'statement_locked'
    assert len(bring(client, pdf([f'{on(1)} Paid to Dipa Rs.30'], 'open'), password='open').json['rows']) == 1
    good = {'day': TODAY.isoformat(), 'kind': 'spent', 'amount': '10', 'note': 'x'}
    for rows in ([], [{**good, 'kind': 'gift'}], [{**good, 'amount': '0'}], [{**good, 'day': '2001-01-01'}], 'all', [good] * 1501):
        assert client.post('/api/money/statement/keep', json={'client_id': str(uuid.uuid4()), 'rows': rows}).status_code == 400
    ids = client.post('/api/money/statement/keep', json={'client_id': str(uuid.uuid4()), 'rows': [good]}).json['ids']
    switch(client, 2)
    client.post('/api/money/statement/undo', json={'ids': ids})
    assert one(db, 'SELECT COUNT(*) FROM money_entries')['count'] == 1
