"""One question about your own life, answered from what you wrote. Plain reads of owned rows; no AI and nothing stored."""
import re
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from textwrap import shorten

from flask import jsonify, request

import alerts
import body
import classes
import dreams
import food
import household
import money
import month
import people
import daily
import results
import applications
import gifts
import trips
import supplies
import someday
import cycles
import kin
import moves
import balance
import nights
import pegs
import daysoff
import bring
import water
import week
from together import read_all
from workspace_hub import other_names, search_pattern

READINGS = ('pressure', 'sugar', 'weight', 'temperature', 'oxygen')
DEEDS = ('off', 'move', 'out', 'away', 'paid', 'talked', 'more', 'ate', 'back', 'finished', 'lived', 'eased')
COMING = ('plan', 'bill', 'birthday', 'exam', 'meeting', 'class', 'supply')
WIDEST = timedelta(days=366)
SHOWN = 4
# What has to be done by its day. A birthday or a meeting only happens.
EXAM = re.compile(r'(?<!\w)(?:exams?|examination|paper|test|quiz|viva|midsem|mid sem|પરીક્ષા|પેપર|ટેસ્ટ|परीक्षा|पेपर|टेस्ट|एग्ज़ाम|एग्जाम)(?!\w)', re.I)
BESIDE_EXAM = re.compile(r'fees?|form|ticket|result|blood|urine|sugar|report|lab|syllabus|ફી|ફોર્મ|રિઝલ્ટ|પરિણામ|લોહી|फ़?ीस|फॉर्म|फ़ॉर्म|रिज़ल्ट|ख़ून|खून', re.I)
DATED = ('bill', 'task', 'exam', 'closing', 'home', 'reminder')


def day_of(value):
    try:
        day = date.fromisoformat(value or '')
    except ValueError:
        raise ValueError('Choose a valid date.') from None
    if not 2000 <= day.year <= 2100:
        raise ValueError('Choose a valid date.')
    return day


def words_of(value):
    words = (value or '').split()
    if len(words) > 6 or len(value or '') > 100:
        raise ValueError('Ask it in fewer words.')
    return words


def named(column, words):
    """Every word must be there, by any of the names people use for it."""
    return ''.join(f' AND ({column} ILIKE %s OR {column} ~* %s)' for _ in words), [part for word in words for part in (search_pattern(word), other_names(word))]


# Food, travel and the like are asked for by one word and written down by many.
SORTS = [({'food', 'eating', 'eatingout', 'khava', 'jamva', 'khavama', 'khana', 'khane', 'nasta', 'snacks', 'ખાવા', 'ખાવાનું', 'જમવા', 'નાસ્તા', 'खाना', 'खाने', 'नाश्ते'},
          ('food lunch dinner breakfast brunch snacks? nasto nasta nashta tea chai chaha coffee juice zomato swiggy restaurant hotel dhaba canteen mess tiffin thali pizza burger sandwich samosa vada ?pav dosa idli pani ?puri bhaji ice ?cream maggi biryani roti '
           'khavanu jamvanu khana jaman cake sabji sabzi shak shaak vegetables? fruits? grocery groceries kirana kariyana kariyanu ration raashan milk dudh doodh', 'ચા|કોફી|નાસ્ત|જમવા|ખાવા|ટિફિન|સમોસા|પીઝા|વડાપાઉં|ઢોસા|આઈસ્ક્રીમ|શાક|દૂધ|કરિયાણ|રેશન|ફળ|सब्ज़?ी|दूध|किरान|राशन|फल|चाय|कॉफ़?ी|नाश्त|खान|टिफ़?िन|समोस|पिज़?्ज़?ा')),
         ({'travel', 'transport', 'commute', 'travelling', 'musafari', 'safar', 'મુસાફરી', 'પ્રવાસ', 'सफ़र', 'सफर', 'यात्रा'},
          ('travel uber ola rapido auto rickshaw taxi cab bus train metro petrol diesel cng fuel toll parking flight ticket brts fare bhadu kiraya', 'ઓટો|રિક્ષા|બસ|ટ્રેન|પેટ્રોલ|ટિકિટ|મેટ્રો|ऑटो|रिक्शा|बस|ट्रेन|पेट्रोल|टिकट|मेट्रो'))]


def of_sort(words):
    """The pattern for a whole sort of spending, and the words that are still to be found beside it."""
    for names, (latin, indic) in SORTS:
        if any(word.lower() in names for word in words):
            plain = latin.replace(' ?', '~').split()
            return '(?:^|[^[:alnum:]])(?:' + '|'.join(word.replace('~', ' ?') for word in plain) + ')(?![[:alnum:]])|' + indic, [word for word in words if word.lower() not in names | {'bahar', 'outside', 'out', 'બહાર', 'बाहर'}]
    return None, words


def spent(cur, uid, words, ask, now, zone):
    if ask.get('kind') == 'most':
        return heaviest(cur, uid, ask, now, zone)
    first, last = day_of(ask.get('from')), day_of(ask.get('to'))
    if not timedelta(0) <= last - first <= WIDEST:
        raise ValueError('Choose a valid date.')
    since, until = (datetime.combine(day, time(), zone) for day in (first, last + timedelta(days=1)))
    sort, words = of_sort(words)
    note, values = named('note', words)
    title, more = named('b.title', words)
    if sort:
        note, values, title, more = note + ' AND note ~* %s', [*values, sort], title + ' AND b.title ~* %s', [*more, sort]
    total, most, paid = read_all(cur, [
        (f"SELECT COALESCE(SUM(amount),0) AS amount,COUNT(*) AS many FROM money_entries WHERE user_id=%s AND kind='spent' AND happened_on BETWEEN %s AND %s{note}", (uid, first, last, *values)),
        (f"""SELECT MIN(note) AS note,SUM(amount) AS amount FROM money_entries WHERE user_id=%s AND kind='spent' AND note<>'' AND happened_on BETWEEN %s AND %s{note}
            GROUP BY LOWER(note) ORDER BY 2 DESC,1 LIMIT 3""", (uid, first, last, *values)),
        (f'SELECT COALESCE(SUM(p.amount),0) AS amount FROM bill_payments p JOIN bills b ON b.id=p.bill_id WHERE p.user_id=%s AND p.paid_at>=%s AND p.paid_at<%s{title}', (uid, since, until, *more)),
    ])
    return {'amount': str(total[0]['amount']), 'many': total[0]['many'], 'bills': str(paid[0]['amount']), 'items': [{'title': row['note'], 'amount': str(row['amount'])} for row in most]}


def heaviest(cur, uid, ask, now, zone):
    """What took the most, a paid bill standing among the rest."""
    first, last = day_of(ask.get('from')), day_of(ask.get('to'))
    if not timedelta(0) <= last - first <= WIDEST:
        raise ValueError('Choose a valid date.')
    since, until = (datetime.combine(day, time(), zone) for day in (first, last + timedelta(days=1)))
    cur.execute("""SELECT MIN(title) AS title,SUM(amount) AS amount FROM (
            SELECT note,amount FROM money_entries WHERE user_id=%s AND kind='spent' AND note<>'' AND happened_on BETWEEN %s AND %s
            UNION ALL SELECT b.title,p.amount FROM bill_payments p JOIN bills b ON b.id=p.bill_id WHERE p.user_id=%s AND p.amount>0 AND p.paid_at>=%s AND p.paid_at<%s
        ) AS gone(title,amount) GROUP BY LOWER(title) ORDER BY 2 DESC,1 LIMIT 4""", (uid, first, last, uid, since, until))
    return {'kind': 'most', 'items': [{'title': row['title'], 'amount': str(row['amount'])} for row in cur.fetchall()]}


def owed(cur, uid, words, ask, now, zone):
    name, values = named('name', words)
    cur.execute(f'''SELECT MIN(name) AS name,way,SUM(amount-returned) AS amount FROM debts WHERE user_id=%s AND closed IS NULL AND amount>returned{name}
        GROUP BY LOWER(name),way ORDER BY 3 DESC,1''', (uid, *values))
    rows = cur.fetchall()
    total = lambda way: str(sum(row['amount'] for row in rows if row['way'] == way))
    return {'lent': total('lent'), 'took': total('took'), 'items': [{'title': row['name'], 'way': row['way'], 'amount': str(row['amount'])} for row in rows[:6]],
            'comes': None if rows or not words else counted(cur, uid, words, now, zone)}


# The one who brings a thing is asked for by the thing: "dudhvala", દૂધવાળા, दूध वाले.
BRINGER = re.compile(r'(?:wal[aei]|val[aei]|vada|વાળ[ાીોે]|वाल[ाीे]|man)$')


def counted(cur, uid, words, now, zone):
    """What is to be given to someone who comes every day: first the month that is over and not settled, then this one."""
    bare = [word for word in (BRINGER.sub('', word) for word in words) if word] or words
    today = now.astimezone(zone).date()
    known = {one['id']: one for one in daily.load(cur, uid, today)}
    found = meant(cur, {number: one['name'] for number, one in known.items()}, bare)
    if not found:
        return None
    due = known[found[0]]['due']
    return every_day(cur, uid, bare, {'from': due['month'] + '-01'} if due else {}, now, zone)


def left(cur, uid, words, ask, now, zone):
    purse = money.state(cur, uid, now.astimezone(zone).date())
    return {'money': purse and {name: purse.get(name) for name in ('left', 'over', 'ends_on', 'today_left', 'kept', 'short', 'days')}}


def talked(cur, uid, words, ask, now, zone):
    name, values = named('p.name', words)
    today = now.astimezone(zone).date()
    cur.execute(people.ROWS + name + ' ORDER BY p.id LIMIT 50', (uid, *values))
    found = [people.person_dict(row, today) for row in cur.fetchall()]
    # Without a name the question is who has been waiting longest.
    found = sorted(found, key=lambda one: (one['paused'], not one['due'], -one['days'])) if not words else found
    return {'items': [{'title': one['name'], 'day': one['last'], 'days': one['days'], 'due': one['due'], 'phone': one['phone']} for one in found if words or not one['paused']][:SHOWN]}


def coming(cur, uid, words, ask, now, zone):
    kind = ask.get('kind')
    if kind not in COMING:
        raise ValueError('Ask it in another way.')
    today = now.astimezone(zone).date()
    clock = now.astimezone(zone).strftime('%H:%M')
    items = [item for item in month.gather(cur, uid, today, today + WIDEST - timedelta(days=1), zone, today, True) if (item['kind'] == kind or kind == 'plan' and item['kind'] in ('meeting', 'reminder', 'task', 'home', 'bill', 'exam')) and (item['day'] > today.isoformat() or not item['time'] or item['time'] >= clock)]
    if kind == 'exam' and not items:
        # An exam written as a meeting or a task is an exam all the same. Its fee and its form are not.
        items = [item for item in month.gather(cur, uid, today, today + WIDEST - timedelta(days=1), zone, today, True)
                 if item['kind'] in ('meeting', 'reminder', 'task') and EXAM.search(item['title']) and not BESIDE_EXAM.search(item['title'])]
    if kind == 'supply':
        # Something that has already run out is still what was asked about.
        items = [{'title': one['name'], 'day': one['ends_on'], 'time': None} for one in supplies.load(cur, uid, today)]
    if kind == 'bill':
        cur.execute('SELECT id,title,amount,due_date FROM bills WHERE user_id=%s AND active ORDER BY due_date,id', (uid,))
        rows = cur.fetchall()
        late = [{'id': row['id'], 'day': row['due_date'].isoformat(), 'time': None, 'title': row['title']} for row in rows if row['due_date'] < today]
        amounts = {row['id']: row['amount'] for row in rows}
        items = [{**item, 'amount': None if amounts.get(item['id']) is None else str(amounts[item['id']])} for item in late + items]
    if words and items:
        # The same names as in search: whoever asks for the light bill finds Electricity.
        titles = sorted({item['title'] for item in items})
        title, values = named('title', words)
        cur.execute(f'SELECT title FROM UNNEST(%s::text[]) AS known(title) WHERE TRUE{title}', (titles, *values))
        known = {row['title'] for row in cur.fetchall()}
        items = [item for item in items if item['title'] in known]
    if words and not items and kind == 'plan':
        # A passport can end years from now, well past the year that is looked through above.
        title, values = named('title', words)
        cur.execute(f'SELECT title,next_on FROM home_things WHERE user_id=%s AND next_on>=%s{title} ORDER BY next_on,id LIMIT {SHOWN}', (uid, today, *values))
        items = [{'title': row['title'], 'day': row['next_on'].isoformat(), 'time': None} for row in cur.fetchall()]
    # Each thing once, on the day it comes next.
    seen, first = set(), []
    for item in items:
        if kind == 'exam' or item['title'] not in seen:
            seen.add(item['title'])
            first.append({'title': item['title'], 'day': item['day'], 'time': item['time'], 'days': (date.fromisoformat(item['day']) - today).days, 'amount': item.get('amount')})
    return {'kind': kind, 'items': first[:SHOWN]}


def day(cur, uid, words, ask, now, zone):
    wanted = day_of(ask.get('from'))
    today = now.astimezone(zone).date()
    if not timedelta(0) <= wanted - today <= WIDEST:
        raise ValueError('Choose a valid date.')
    items = month.gather(cur, uid, wanted, wanted, zone, today)
    # What happens every day does not fill a day. It is left out, as on the calendar.
    told = [{'title': item['title'], 'time': item['time'], 'kind': item['kind'], 'quiet': item['quiet'] and item['kind'] == 'reminder'} for item in items]
    # What happens every day does not fill a day, as on the calendar, but it is never passed over in silence.
    return {'day': wanted.isoformat(), 'items': [{key: item[key] for key in ('title', 'time', 'kind')} for item in told if not item['quiet']][:12],
            'daily': [{key: item[key] for key in ('title', 'time')} for item in told if item['quiet']][:8]}


def past(cur, uid, words, ask, now, zone):
    """What a person wrote of one day that is over, or of today so far."""
    wanted = day_of(ask.get('from'))
    if not timedelta(0) <= now.astimezone(zone).date() - wanted <= WIDEST:
        raise ValueError('Choose a valid date.')
    end = day_of(ask.get('to')) if ask.get('to') else wanted
    if not timedelta(0) <= end - wanted <= timedelta(days=31):
        raise ValueError('Choose a valid date.')
    since, until = (datetime.combine(one, time(), zone) for one in (wanted, end + timedelta(days=1)))
    done, money_out, pages = read_all(cur, [
        (week.FINISHED, {'uid': uid, 'start': wanted, 'end': end, 'since': since, 'until': until, 'shown': 60}),
        ("SELECT COALESCE(SUM(amount),0) AS amount FROM money_entries WHERE user_id=%s AND kind='spent' AND happened_on BETWEEN %s AND %s", (uid, wanted, end)),
        ('SELECT content FROM journal_entries WHERE user_id=%s AND entry_date BETWEEN %s AND %s ORDER BY entry_date DESC,id LIMIT 3', (uid, wanted, end))])
    return {'day': wanted.isoformat(), 'spent': str(money_out[0]['amount']), # A whole week is told without the journal: a heavy page is not put before someone who asked only what they did.
            'pages': [shorten(row['content'], 160, placeholder='…') for row in pages] if end == wanted else [],
            'items': [{'kind': row['kind'], 'title': row['title']} for row in done if row['title'] and row['kind'] != 'journal'][:12]}


def reading(cur, uid, words, ask, now, zone):
    if ask.get('kind') not in READINGS:
        raise ValueError('Ask it in another way.')
    cur.execute('SELECT TRIM_SCALE(value) AS value,TRIM_SCALE(second) AS second,meal,taken_at FROM body_readings WHERE user_id=%s AND kind=%s ORDER BY taken_at DESC,id DESC LIMIT 3', (uid, ask.get('kind')))
    return {'kind': ask.get('kind'), 'items': [{'value': str(row['value']) + (f"/{row['second']}" if row['second'] is not None else ''), 'meal': row['meal'], 'at': row['taken_at'].isoformat()} for row in cur.fetchall()]}


def hurt(cur, uid, words, ask, now, zone):
    """Since when something hurts, or when it last did. What still hurts comes first."""
    said, values = named('words', words)
    cur.execute(f'SELECT id,words,began_on,ended_on FROM body_aches WHERE user_id=%s{said} ORDER BY ended_on IS NOT NULL,COALESCE(ended_on,began_on) DESC,id DESC LIMIT 4', (uid, *values))
    today = now.astimezone(zone).date()
    return {'items': [{'title': one['words'], **{key: one[key] for key in ('began_on', 'ended_on', 'days')}} for one in (body.ache_dict(row, today) for row in cur.fetchall())]}


def slept(cur, uid, words, ask, now, zone):
    cur.execute('SELECT slept_at,woke_at FROM sleeps WHERE user_id=%s AND woke_at>%s ORDER BY woke_at DESC LIMIT 14', (uid, now - timedelta(days=7)))
    nights = [(row['woke_at'].astimezone(zone).date(), round((row['woke_at'] - row['slept_at']).total_seconds() / 60)) for row in cur.fetchall()]
    whole = {}
    for woke, minutes in nights:
        whole[woke] = whole.get(woke, 0) + minutes
    last = max(whole) if whole else None
    return {'nights': len(whole), 'day': last and last.isoformat(), 'last': last and whole[last], 'usual': round(sum(whole.values()) / len(whole)) if whole else None}


def waiting(cur, uid, words, ask, now, zone):
    many, first = read_all(cur, [
        ('SELECT COUNT(*) AS many FROM tasks WHERE user_id=%s AND NOT completed', (uid,)),
        ('SELECT title,due_at FROM tasks WHERE user_id=%s AND NOT completed ORDER BY due_at NULLS LAST,id LIMIT 3', (uid,)),
    ])
    return {'many': many[0]['many'], 'items': [{'title': row['title'], 'at': row['due_at'] and row['due_at'].isoformat()} for row in first]}


def done(cur, uid, words, ask, now, zone):
    """Which bill, person or task was meant by "I paid the light bill". It only finds them: marking is the work of their own addresses."""
    today = now.astimezone(zone).date()
    kind = ask.get('kind')
    if kind not in DEEDS or not words and kind not in ('paid', 'eased') and not (kind in ('off', 'move') and ask.get('of') == 'meeting'):
        raise ValueError('Ask it in another way.')
    if kind in ('off', 'move'):
        rows = planned(cur, uid, words, ask.get('of'), today, zone, kind == 'move')
    elif kind == 'paid':
        title, values = named('b.title', words)
        # Said twice on one day, it is still one payment.
        cur.execute(f"""SELECT id,title,amount,due_date,(SELECT MAX(p.paid_at) FROM bill_payments p WHERE p.bill_id=b.id) AS paid FROM bills b
            WHERE user_id=%s{title} AND (active OR EXISTS(SELECT 1 FROM bill_payments p WHERE p.bill_id=b.id AND p.paid_at>=%s)) ORDER BY due_date,id LIMIT 6""", (uid, *values, now - timedelta(days=1)))
        rows = [{'id': row['id'], 'title': row['title'], 'amount': None if row['amount'] is None else str(row['amount']), 'day': row['due_date'].isoformat(),
                 'already': bool(row['paid'] and row['paid'].astimezone(zone).date() == today)} for row in cur.fetchall()]
    elif kind == 'talked':
        name, values = named('p.name', words)
        cur.execute(people.ROWS + name + ' ORDER BY p.id LIMIT 6', (uid, *values))
        rows = [{'id': one['id'], 'title': one['name'], 'already': one['last'] == today.isoformat()} for one in (people.person_dict(row, today) for row in cur.fetchall())]
    elif kind in ('more', 'out'):
        known = {one['id']: one for one in supplies.load(cur, uid, today)}
        rows = [{**{key: value for key, value in known[number].items() if key != 'name'}, 'title': known[number]['name'], 'already': kind == 'out' and known[number]['left'] == '0'} for number in meant(cur, {number: one['name'] for number, one in known.items()}, words)]
        if kind == 'more':
            # Not one of the jars, or named on the list just as it was said: then it is what was to be brought.
            exact, here = ' '.join(words).lower(), {one['id']: one for one in bring.waiting(cur, uid)}
            if not rows or exact not in (row['title'].lower() for row in rows) and exact in (one['name'].lower() for one in here.values()):
                listed = [{'id': number, 'title': here[number]['name'], 'of': 'bring'} for number in meant(cur, {number: one['name'] for number, one in here.items()}, words)]
                rows = [row for row in listed if row['title'].lower() == exact] or listed
        if kind == 'more' and ask.get('amount') and not rows:
            # What comes every day came in another amount today.
            rows = coming_daily(cur, uid, words, today)
    elif kind == 'away':
        rows = coming_daily(cur, uid, words, today)
    elif kind == 'ate':
        known = {one['id']: one for one in food.dishes(cur, uid)}
        rows = [{'id': number, 'title': known[number]['name']} for number in meant(cur, {number: one['name'] for number, one in known.items()}, words)]
    elif kind == 'back':
        name, values = named('name', words)
        cur.execute(f'SELECT id,name,way,amount,returned FROM debts WHERE user_id=%s AND closed IS NULL AND amount>returned{name} ORDER BY since,id LIMIT 6', (uid, *values))
        rows = [{'id': row['id'], 'title': row['name'], 'way': row['way'], 'amount': str(row['amount']), 'returned': str(row['returned'])} for row in cur.fetchall()]
        # A thing comes back too. A sum of money was said only of money.
        if not ask.get('amount'):
            rows = [{'id': one['id'], 'title': one['name'], 'who': one['who'], 'way': one['way'], 'of': 'peg'} for one in lying(cur, uid, words)] + rows
    elif kind == 'eased':
        said, values = named('words', words)
        cur.execute(f'SELECT id,words FROM body_aches WHERE user_id=%s AND ended_on IS NULL{said} ORDER BY began_on DESC,id DESC LIMIT 6', (uid, *values))
        rows = [{'id': row['id'], 'title': row['words']} for row in cur.fetchall()]
    elif kind == 'lived':
        title, values = named('title', words)
        cur.execute(f"SELECT id,title,lived_on FROM someday WHERE user_id=%s AND (lived_on IS NULL OR lived_on=%s){title} ORDER BY lived_on NULLS FIRST,id LIMIT 6", (uid, today, *values))
        rows = [{'id': row['id'], 'title': row['title'], 'of': 'wish', 'already': bool(row['lived_on'])} for row in cur.fetchall()]
        if not rows:
            cur.execute(f'SELECT id,title FROM tasks WHERE user_id=%s AND NOT completed{title} ORDER BY due_at NULLS LAST,id LIMIT 6', (uid, *values))
            rows = [{'id': row['id'], 'title': row['title'], 'of': 'task'} for row in cur.fetchall()]
    else:
        # A thing to do once, something the house needs again, or a habit that has no moon yet today.
        title, values = named('title', words)
        cur.execute(f'SELECT id,title FROM tasks WHERE user_id=%s AND NOT completed{title} ORDER BY due_at NULLS LAST,id LIMIT 6', (uid, *values))
        rows = [{'id': row['id'], 'title': row['title'], 'of': 'task'} for row in cur.fetchall()]
        cur.execute(f'SELECT * FROM home_things WHERE user_id=%s AND (next_on IS NOT NULL OR done_on=%s){title} ORDER BY next_on,id LIMIT 6', (uid, today, *values))
        rows += [{**household.thing_dict(row), 'of': 'thing', 'already': row['done_on'] == today} for row in cur.fetchall()]
        name, values = named('name', words)
        cur.execute(f'SELECT id,name,EXISTS(SELECT 1 FROM habit_entries e WHERE e.habit_id=habits.id AND e.entry_date=%s) AS already FROM habits WHERE user_id=%s AND active{name} ORDER BY id LIMIT 6', (today, uid, *values))
        rows += [{'id': row['id'], 'title': row['name'], 'of': 'habit', 'already': row['already']} for row in cur.fetchall()]
        rows = rows[:6]
    return {'kind': kind, 'items': rows}


def coming_daily(cur, uid, words, today):
    known = {one['id']: one for one in daily.load(cur, uid, today) if not one['ended_on']}
    return [{'id': number, 'title': known[number]['name'], 'unit': known[number]['unit'], 'monthly': known[number]['monthly'], 'of': 'daily'} for number in meant(cur, {number: one['name'] for number, one in known.items()}, words)]


def planned(cur, uid, words, of, today, zone, moving):
    """What is still to come and can be called off or put on another day: each thing once, on the day it comes next."""
    wanted = ('meeting',) if of == 'meeting' else ('meeting', 'reminder', 'home') if moving else ('meeting', 'reminder', 'bill')
    found = {}
    for item in month.gather(cur, uid, today, today + WIDEST - timedelta(days=1), zone, today, True):
        if item['kind'] in wanted:
            found.setdefault((item['kind'], item['id']), {'id': item['id'], 'title': item['title'], 'of': 'thing' if item['kind'] == 'home' else item['kind'], 'day': item['day'], 'time': item['time'], 'every': item['every']})
    if of != 'meeting':
        cur.execute('SELECT id,title,due_at FROM tasks WHERE user_id=%s AND NOT completed ORDER BY due_at NULLS LAST,id LIMIT 300', (uid,))
        for row in cur.fetchall():
            local = row['due_at'] and row['due_at'].astimezone(zone)
            found['task', row['id']] = {'id': row['id'], 'title': row['title'], 'of': 'task', 'day': local and local.date().isoformat(), 'time': local.strftime('%H:%M') if local and (local.hour, local.minute) != (23, 59) else None, 'every': None}
    items = list(found.values())
    if words:
        items = [items[place] for place in meant(cur, {place: item['title'] for place, item in enumerate(items)}, words)]
    return items[:6]


def meant(cur, names, words):
    """The numbers of those names that fit every word, in the order they were given."""
    if not names:
        return []
    name, values = named('name', words)
    cur.execute(f'SELECT id FROM UNNEST(%s::int[],%s::text[]) WITH ORDINALITY AS known(id,name,place) WHERE TRUE{name} ORDER BY place LIMIT 6', (list(names), list(names.values()), *values))
    return [row['id'] for row in cur.fetchall()]


def attendance(cur, uid, words, ask, now, zone):
    """How often they were there, the class that needs them most first."""
    known = {one['id']: one for one in classes.load(cur, uid, now, zone)['classes'] if one['held']}
    rows = [known[number] for number in (meant(cur, {number: one['name'] for number, one in known.items()}, words) if words else known)]
    rows.sort(key=lambda one: one['there'] / one['held'])
    return {'items': [{'id': one['id'], 'title': one['name'], **{key: one[key] for key in ('held', 'there', 'need', 'spare', 'climb')}} for one in rows[:SHOWN]]}


def saved(cur, uid, words, ask, now, zone):
    name, values = named('d.name', words)
    cur.execute(f'{dreams.SEEN} WHERE d.user_id=%s{name} ORDER BY d.id DESC LIMIT %s', (uid, *values, SHOWN))
    return {'items': [{'id': row['id'], 'title': row['name'], 'saved': str(row['saved']), 'left': str(row['amount'] - row['saved'])} for row in cur.fetchall()]}


def came(cur, uid, words, ask, now, zone):
    """Money that came in between two days: pay, a pension, what the shop took."""
    first, last = day_of(ask.get('from')), day_of(ask.get('to'))
    if not timedelta(0) <= last - first <= WIDEST:
        raise ValueError('Choose a valid date.')
    note, values = named('note', words)
    total, most = read_all(cur, [
        (f"SELECT COALESCE(SUM(amount),0) AS amount FROM money_entries WHERE user_id=%s AND kind='came' AND happened_on BETWEEN %s AND %s{note}", (uid, first, last, *values)),
        (f"""SELECT MIN(note) AS note,SUM(amount) AS amount FROM money_entries WHERE user_id=%s AND kind='came' AND note<>'' AND happened_on BETWEEN %s AND %s{note}
            GROUP BY LOWER(note) ORDER BY 2 DESC,1 LIMIT 3""", (uid, first, last, *values)),
    ])
    return {'amount': str(total[0]['amount']), 'items': [{'title': row['note'], 'amount': str(row['amount'])} for row in most]}


def last(cur, uid, words, ask, now, zone):
    """The day something was last done: the tank cleaned, the rent paid, the cylinder filled."""
    if not words:
        raise ValueError('Ask it in another way.')
    _, values = named('title', words)
    cur.execute(f"""SELECT MIN(title) AS title,MAX(day) AS day FROM (
            SELECT title,done_on AS day FROM home_things WHERE user_id=%(uid)s AND done_on IS NOT NULL
            UNION ALL SELECT title,(completed_at AT TIME ZONE %(zone)s)::date FROM tasks WHERE user_id=%(uid)s AND completed AND completed_at IS NOT NULL
            UNION ALL SELECT b.title,(p.paid_at AT TIME ZONE %(zone)s)::date FROM bill_payments p JOIN bills b ON b.id=p.bill_id WHERE p.user_id=%(uid)s
            UNION ALL SELECT h.name,e.entry_date FROM habit_entries e JOIN habits h ON h.id=e.habit_id WHERE h.user_id=%(uid)s
            UNION ALL SELECT title,(starts_at AT TIME ZONE %(zone)s)::date FROM meetings WHERE user_id=%(uid)s AND repeats<>'weekly' AND starts_at<%(now)s
            UNION ALL SELECT TRIM(t.title||' '||e.words),e.day FROM home_events e JOIN home_things t ON t.id=e.thing_id WHERE e.user_id=%(uid)s AND e.kind IN ('done','fixed')
            UNION ALL SELECT subject,day FROM study_times WHERE user_id=%(uid)s
            UNION ALL SELECT {moves.NAMED}||CASE WHEN kind='gym' AND what='' THEN ' (gym)' ELSE '' END,day FROM moves WHERE user_id=%(uid)s
            UNION ALL SELECT name,counted_on FROM supplies WHERE user_id=%(uid)s AND amount=filled
        ) AS things(title,day) WHERE day<=%(today)s{''.join(f' AND (title ILIKE %(like{n})s OR title ~* %(name{n})s)' for n in range(len(words)))}
        GROUP BY LOWER(title) ORDER BY 2 DESC,1 LIMIT {SHOWN}""",
                {'uid': uid, 'zone': str(zone), 'now': now, 'today': now.astimezone(zone).date(), **{f'like{n}': values[2 * n] for n in range(len(words))}, **{f'name{n}': values[2 * n + 1] for n in range(len(words))}})
    today = now.astimezone(zone).date()
    found = [(row['title'], row['day']) for row in cur.fetchall()]
    plates = {one['id']: one for one in food.dishes(cur, uid) if one['eaten']}
    found += [(plates[number]['name'], date.fromisoformat(max(meal['on'] for meal in plates[number]['eaten']))) for number in meant(cur, {number: one['name'] for number, one in plates.items()}, words)]
    if not found:
        # Nothing was marked as done, but the day may hold a line about it.
        return {'items': [], 'written': said(cur, uid, words, ask, now, zone)['items']}
    return {'items': [{'title': title, 'day': day.isoformat(), 'days': (today - day).days} for title, day in sorted(found, key=lambda one: one[1], reverse=True)[:SHOWN]]}


def said(cur, uid, words, ask, now, zone):
    """The newest lines that hold these words: what a report showed, the day the hair was cut. Notes may be read out, journal pages only shown."""
    if not words:
        raise ValueError('Ask it in another way.')
    text, values = named('content', words)
    notes, pages = read_all(cur, [
        (f'SELECT content,(created_at AT TIME ZONE %s)::date AS day FROM quick_notes WHERE user_id=%s{text} ORDER BY created_at DESC,id DESC LIMIT 4', (str(zone), uid, *values)),
        (f'SELECT content,entry_date AS day FROM journal_entries WHERE user_id=%s{text} ORDER BY entry_date DESC,id DESC LIMIT 4', (uid, *values))])
    found = [{'title': shorten(row['content'], 160, placeholder='…'), 'day': row['day'].isoformat(), 'page': page} for page, rows in ((False, notes), (True, pages)) for row in rows]
    return {'items': sorted(found, key=lambda one: one['day'], reverse=True)[:SHOWN]}


def compare(cur, uid, words, ask, now, zone):
    """This month up to today beside the last one up to the same day, paid bills with the rest."""
    today = now.astimezone(zone).date()
    before = (today.replace(day=1) - timedelta(days=1)).replace(day=1)
    same = min(before + timedelta(days=today.day - 1), today.replace(day=1) - timedelta(days=1))
    sums = {}
    for name, first, last_ in (('now', today.replace(day=1), today), ('before', before, same)):
        sums[name] = str(sum(Decimal(part) for part in (lambda got: (got['amount'], got['bills']))(spent(cur, uid, words, {'from': first.isoformat(), 'to': last_.isoformat()}, now, zone))))
    return {**sums, 'until': same.isoformat()}


def ate(cur, uid, words, ask, now, zone):
    """What was on the plate that day, from morning to evening."""
    wanted = day_of(ask.get('from'))
    if not timedelta(0) <= now.astimezone(zone).date() - wanted <= WIDEST:
        raise ValueError('Choose a valid date.')
    meals = [(food.MEALS.index(one['meal']), one['meal'], dish['name']) for dish in food.dishes(cur, uid) for one in dish['eaten'] if one['on'] == wanted.isoformat()]
    return {'day': wanted.isoformat(), 'items': [{'title': name, 'meal': meal} for _, meal, name in sorted(meals)]}


def where(cur, uid, words, ask, now, zone):
    """Where the keys are. Only what was given a place can answer."""
    if not words:
        raise ValueError('Ask it in another way.')
    title, values = named('title', words)
    cur.execute(f"SELECT id,title,place FROM home_things WHERE user_id=%s AND place<>''{title} ORDER BY id DESC LIMIT %s", (uid, *values, SHOWN))
    return {'items': [{'title': row['title'], 'place': row['place']} for row in cur.fetchall()], 'away': lying(cur, uid, words)}


def times(cur, uid, words, ask, now, zone):
    """On how many days a habit was kept, and when it last was."""
    first, last = day_of(ask.get('from')), day_of(ask.get('to'))
    if not timedelta(0) <= last - first <= WIDEST:
        raise ValueError('Choose a valid date.')
    name, values = named('h.name', words)
    cur.execute(f"""SELECT h.name,COUNT(e.id) FILTER (WHERE e.entry_date>=%s) AS many,MAX(e.entry_date) AS day FROM habits h LEFT JOIN habit_entries e ON e.habit_id=h.id AND e.entry_date<=%s
        WHERE h.user_id=%s AND (h.active OR %s){name} GROUP BY h.id,h.name ORDER BY many DESC,h.id LIMIT 6""", (first, last, uid, bool(words), *values))
    rows = cur.fetchall()
    if words:
        # A habit is ticked and a walk is written down. Either way, it happened on that day.
        name, values = named("m.name||CASE WHEN m.kind='gym' THEN ' gym' ELSE '' END", words)
        cur.execute(f"""SELECT MIN(m.name) AS name,COUNT(DISTINCT m.day) FILTER (WHERE m.day>=%s) AS many,MAX(m.day) AS day FROM (SELECT *,{moves.NAMED} AS name FROM moves WHERE user_id=%s AND day<=%s) m
            WHERE TRUE{name} GROUP BY LOWER(m.name) ORDER BY many DESC LIMIT 3""", (first, uid, last, *values))
        rows += cur.fetchall()
    return {'items': [{'title': row['name'], 'many': row['many'], 'day': row['day'] and row['day'].isoformat()} for row in rows]}


def number(cur, uid, words, ask, now, zone):
    """Somebody's telephone number, or a number that was kept as a place: the locker, the account."""
    if not words:
        raise ValueError('Ask it in another way.')
    name, values = named('name', words)
    cur.execute(f'SELECT name,phone FROM people WHERE user_id=%s{name} ORDER BY phone=%s,id LIMIT %s', (uid, *values, '', SHOWN))
    items = [{'title': row['name'], 'phone': row['phone']} for row in cur.fetchall()]
    if not any(item['phone'] for item in items):
        title, values = named('title', words)
        cur.execute(f"SELECT title,place FROM home_things WHERE user_id=%s AND place ~ '[0-9]'{title} ORDER BY id DESC LIMIT %s", (uid, *values, SHOWN))
        items = [{'title': row['title'], 'place': row['place']} for row in cur.fetchall()] or items
    return {'items': items}


def glad(cur, uid, words, ask, now, zone):
    """What was good once. Three of them by chance, so the answer is not always the same."""
    cur.execute('SELECT words,MAX(day) AS day FROM moments WHERE user_id=%s GROUP BY words ORDER BY random() LIMIT 3', (uid,))
    return {'items': [{'title': row['words'], 'day': row['day'].isoformat()} for row in cur.fetchall()]}


def drank(cur, uid, words, ask, now, zone):
    return water.drunk(cur, uid, now.astimezone(zone).date())


def every_day(cur, uid, words, ask, now, zone):
    """What the milk comes to this month, or how many days someone did not come."""
    today = now.astimezone(zone).date()
    wanted = day_of(ask.get('from')).replace(day=1) if ask.get('from') else today.replace(day=1)
    if not today - timedelta(days=366) <= wanted <= today:
        raise ValueError('Choose a valid date.')
    known = {one['id']: one for one in daily.load(cur, uid, today, wanted) if one['days']}
    words = [word for word in (BRINGER.sub('', word) for word in words) if word] or words
    rows = [known[number] for number in (meant(cur, {number: one['name'] for number, one in known.items()}, words) if words else known)]
    return {'month': wanted.isoformat()[:7], 'items': [{'title': one['name'], **{key: one[key] for key in ('id', 'unit', 'monthly', 'count', 'came', 'away', 'total')}} for one in rows[:SHOWN]]}


def marks(cur, uid, words, ask, now, zone):
    """What a subject brought so far, and what it still needs. The one written last comes first."""
    known = {one['id']: one for one in results.load(cur, uid) if one['tests'] or one['total']}
    if words:
        rows = [known[number] for number in meant(cur, {number: one['name'] for number, one in known.items()}, words)]
    else:
        rows = sorted(known.values(), key=lambda one: (one['tests'][-1]['day'], one['tests'][-1]['id']) if one['tests'] else ('', 0), reverse=True)
    return {'items': [{'id': one['id'], 'title': one['name'], 'last': one['tests'][-1] if one['tests'] else None, **{key: one[key] for key in ('total', 'aim', 'got', 'out_of', 'percent', 'left', 'need', 'best')}} for one in rows[:SHOWN]]}


def journey(cur, uid, words, ask, now, zone):
    """The journeys still to come, and what is not in the bag yet."""
    today = now.astimezone(zone).date()
    known = {one['id']: one for one in trips.load(cur, uid, today)}
    rows = [known[number] for number in meant(cur, {number: one['place'] for number, one in known.items()}, words)] if words else list(known.values())
    return {'items': [{'id': one['id'], 'title': one['place'], 'day': one['leaves_on'], 'back_on': one['back_on'], 'days': (date.fromisoformat(one['leaves_on']) - today).days,
                       'things': len(one['things']), 'left': [thing['name'] for thing in one['things'] if not thing['done']][:12]} for one in rows[:SHOWN]]}


def chances(cur, uid, words, ask, now, zone):
    """What was asked for, and how far each has come. A no is told only when that one is asked about by its name."""
    known = {one['id']: one for one in applications.load(cur, uid)}
    rows = [known[number] for number in meant(cur, {number: one['place'] for number, one in known.items()}, words)] if words else [one for one in known.values() if one['stage'] in applications.OPEN]
    return {'items': [{'id': one['id'], 'title': one['place'], 'stage': one['stage'], 'day': one['day'], 'sent_on': one['sent_on'] or one['moved_on']} for one in rows[:SHOWN]]}


def given(cur, uid, words, ask, now, zone):
    """What went between this home and another, the last gift each way."""
    known = dict(enumerate(gifts.homes(cur, uid)))
    return {'items': [{'id': number, 'title': known[number]['name'], 'gave': known[number]['gave'], 'got': known[number]['got']} for number in meant(cur, {number: one['name'] for number, one in known.items()}, words)[:3]]}


def cared(cur, uid, words, ask, now, zone):
    """How far something has run and when it next wants looking after, or what at home is not working now."""
    cur.execute('SELECT id,title FROM home_things WHERE user_id=%s ORDER BY id', (uid,))
    names = {row['id']: row['title'] for row in cur.fetchall()}
    lives = household.life(cur, uid, now.astimezone(zone).date())
    if ask.get('kind') == 'broken':
        return {'kind': 'broken', 'items': [{'id': number, 'title': names[number], 'day': one['broke_on']} for number, one in lives.items() if one['broke_on']][:SHOWN]}
    return {'kind': 'km', 'items': [{'id': number, 'title': names[number], **{key: lives[number][key] for key in ('km', 'km_on', 'km_next', 'km_near')}}
                                    for number in (meant(cur, names, words) if words else names) if lives[number]['km']][:SHOWN]}


def to_bring(cur, uid, words, ask, now, zone):
    """What is still to be brought from the market."""
    return {'items': [{'title': one['name'], 'amount': one['amount']} for one in bring.waiting(cur, uid)]}


def runs_out(cur, uid, words, ask, now, zone):
    """What ends next at home, soonest first."""
    return {'items': [{'title': one['name'], 'days': one['days'] - 1} for one in supplies.load(cur, uid, now.astimezone(zone).date())[:6]]}


def leaning(cur, uid, words, ask, now, zone):
    """Which parts of life the last four weeks went to, the most first."""
    parts = balance.load(cur, uid, zone)['parts']
    return {'items': [{'title': one['part'], 'days': one['days']} for one in sorted(parts, key=lambda one: -one['days'])]}


def one_day(cur, uid, words, ask, now, zone):
    """Something for a free evening. By chance, so the answer is not always the same."""
    kind = ask.get('kind') if ask.get('kind') in someday.KINDS else None
    cur.execute('SELECT id,kind,title,told_by FROM someday WHERE user_id=%s AND lived_on IS NULL AND (%s::text IS NULL OR kind=%s) ORDER BY random() LIMIT 3', (uid, kind, kind))
    return {'items': [dict(row) for row in cur.fetchall()]}


def cycle(cur, uid, words, ask, now, zone):
    """Only when this person asks. It is never part of what the day holds."""
    rows = cycles.load(cur, uid)
    return {'items': [cycles.cycle_dict(row) for row in rows[:1]], 'now': cycles.shape(rows, now.astimezone(zone).date())}


def rest(cur, uid, words, ask, now, zone):
    """The next days off, or whether one day is off."""
    today = now.astimezone(zone).date()
    wanted = day_of(ask.get('from')) if ask.get('from') else None
    first, last = (wanted, wanted) if wanted else (today, today + timedelta(days=400))
    cur.execute('SELECT * FROM days_off WHERE user_id=%s AND until_on>=%s AND from_on<=%s ORDER BY from_on,id LIMIT 3', (uid, first, last))
    return {'day': wanted and wanted.isoformat(), 'items': [daysoff.off_dict(row) for row in cur.fetchall()]}


def now_do(cur, uid, words, ask, now, zone):
    """One thing for this moment: what starts next today, one task that fits before it, and something pleasant when nothing waits."""
    local = now.astimezone(zone)
    today, clock = local.date(), local.strftime('%H:%M')
    fixed = [item for item in month.gather(cur, uid, today, today, zone, today) if item['time'] and item['time'] >= clock and item['kind'] in ('meeting', 'class', 'reminder', 'trip', 'chance')]
    cur.execute('''SELECT id,title,due_at FROM tasks WHERE user_id=%s AND NOT completed ORDER BY (due_at IS NULL OR due_at>=%s),due_at NULLS LAST,
        CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,id LIMIT 1''', (uid, datetime.combine(today + timedelta(days=1), datetime.min.time(), zone)))
    task = cur.fetchone()
    cur.execute('SELECT kind,title FROM someday WHERE user_id=%s AND lived_on IS NULL ORDER BY random() LIMIT 1', (uid,))
    wish, first = cur.fetchone(), fixed[0] if fixed else None
    minutes = first and (int(first['time'][:2]) * 60 + int(first['time'][3:]) - local.hour * 60 - local.minute)
    return {'next': first and {'title': first['title'], 'time': first['time'], 'minutes': minutes}, 'task': task and {'id': task['id'], 'title': task['title'], 'today': bool(task['due_at'] and task['due_at'].astimezone(zone).date() <= today)},
            'wish': wish and dict(wish), 'hour': local.hour}


def at_home(cur, uid, words, ask, now, zone):
    """What was seen in someone this person looks after. The name may be written in another script."""
    people = {one['id']: one for one in kin.load(cur, uid, now.astimezone(zone).date())}
    # "Dikra" and "dikro" are one child.
    likely = meant(cur, {number: one['name'] for number, one in people.items()}, words) if words else []
    if not likely:
        return {'items': [], 'name': ' '.join(words)}
    one = people[likely[0]]
    kind = ask.get('kind') or 'all'
    # How someone is comes before what is always true of them.
    notes = sorted(one['notes'], key=lambda note: note['kind'] in kin.FACTS) if kind == 'all' else [note for note in one['notes'] if note['kind'] == kind]
    return {'name': one['name'], 'id': one['id'], 'items': notes[:4], 'next': one['next'], 'born_on': one['born_on']}


def ahead(cur, uid, words, ask, now, zone):
    """Everything with a day in a stretch of days. What comes every day, and the timetable, would bury it and are left out."""
    since, until = day_of(ask.get('from')), day_of(ask.get('to'))
    today = now.astimezone(zone).date()
    if not timedelta(0) <= until - since <= timedelta(days=31) or not timedelta(0) <= since - today <= WIDEST:
        raise ValueError('Choose a valid date.')
    items = [item for item in month.gather(cur, uid, since, until, zone, today) if not item['quiet'] and item['kind'] != 'class']
    late = []
    if ask.get('kind') in ('due', 'bill'):
        items = [item for item in items if (item['kind'] in DATED if ask['kind'] == 'due' else item['kind'] == 'bill')]
    if since == today:
        late = [{'title': title, 'days': (on - today).days} for title, on in
                [(row['title'], row['due_date']) for row in read_all(cur, [('SELECT title,due_date FROM bills WHERE user_id=%s AND active AND due_date<%s ORDER BY due_date LIMIT 3', (uid, today))])[0]]]
    return {'items': [{key: item[key] for key in ('title', 'day', 'time', 'kind')} for item in items[:24]], 'more': max(0, len(items) - 24), 'late': late}


def cook(cur, uid, words, ask, now, zone):
    """The dishes of this home that have waited longest and belong to this meal."""
    if ask.get('kind') not in food.MEALS:
        raise ValueError('Choose when it is eaten.')
    today = now.astimezone(zone).date()
    wanted = [dish for dish in food.dishes(cur, uid) if 'any' in (dish['meal'], ask.get('kind')) or dish['meal'] == ask.get('kind')]
    eaten = {dish['id']: max((one['on'] for one in dish['eaten']), default=None) for dish in wanted}
    wanted.sort(key=lambda dish: (eaten[dish['id']] or dish['since'], dish['id']))
    return {'items': [{'title': dish['name'], 'needs': dish['needs'], 'days': eaten[dish['id']] and max(0, (today - date.fromisoformat(eaten[dish['id']])).days)} for dish in wanted[:3]]}


def study(cur, uid, words, ask, now, zone):
    """The next piece of an exam plan, or the exam that comes first."""
    today = now.astimezone(zone).date()
    exams, piece = read_all(cur, [
        ('SELECT title,exam_date FROM exam_plans WHERE user_id=%s AND exam_date>=%s ORDER BY exam_date,id LIMIT 3', (uid, today)),
        ('''SELECT t.title,p.title AS exam,p.exam_date FROM exam_plan_tasks e JOIN exam_plans p ON p.id=e.plan_id JOIN tasks t ON t.id=e.task_id
            WHERE p.user_id=%s AND t.user_id=%s AND NOT t.completed AND p.exam_date>=%s ORDER BY t.due_at NULLS LAST,t.id LIMIT 1''', (uid, uid, today))])
    found = [{'title': row['title'], 'day': row['exam_date'].isoformat(), 'days': (row['exam_date'] - today).days} for row in exams]
    if not found:
        found = coming(cur, uid, [], {'kind': 'exam'}, now, zone)['items']
    if piece:
        found = [{'title': piece[0]['exam'], 'day': piece[0]['exam_date'].isoformat(), 'days': (piece[0]['exam_date'] - today).days}]
    return {'task': piece[0]['title'] if piece else None, 'items': found}


def learnt(cur, uid, words, ask, now, zone):
    """Time with books in a stretch of days, of one subject or of all, and the pieces of an exam plan that were finished."""
    since, until = day_of(ask.get('from')), day_of(ask.get('to'))
    if not timedelta(0) <= until - since <= timedelta(days=366):
        raise ValueError('Choose a valid date.')
    where = nights.span(uid, since, until, zone)
    subject, values = named('subject', words)
    subject = re.sub('%s', lambda _, n=iter(range(99)): f'%(w{next(n)})s', subject)
    cur.execute(f'SELECT COALESCE(SUM(minutes),0)::int AS minutes FROM {nights.ALL} s WHERE TRUE{subject}', {**where, **{f'w{n}': value for n, value in enumerate(values)}})
    minutes, pieces = cur.fetchone()['minutes'], []
    if not words:
        cur.execute("""SELECT t.title FROM exam_plan_tasks e JOIN tasks t ON t.id=e.task_id WHERE t.user_id=%(uid)s AND t.completed AND t.completed_at>=%(start)s AND t.completed_at<%(end)s
            ORDER BY t.completed_at DESC LIMIT 5""", where)
        pieces = cur.fetchall()
    return {'minutes': minutes, 'subjects': [] if words else nights.by_subject(cur, where, 4), 'items': [{'title': row['title']} for row in pieces]}


def felt(cur, uid, words, ask, now, zone):
    """How the days were, one line for a day, from the check-ins. The last one of a day speaks for it."""
    since, until = day_of(ask.get('from')), day_of(ask.get('to'))
    if not timedelta(0) <= until - since <= timedelta(days=31):
        raise ValueError('Choose a valid date.')
    cur.execute('SELECT mood,note,created_at FROM check_ins WHERE user_id=%s AND created_at>=%s AND created_at<%s ORDER BY created_at DESC LIMIT 200',
                (uid, datetime.combine(since, time(), zone), datetime.combine(until + timedelta(days=1), time(), zone)))
    days = {}
    for row in cur.fetchall():
        days.setdefault(row['created_at'].astimezone(zone).date().isoformat(), {'mood': row['mood'], 'note': shorten(row['note'], 120, placeholder='…')})
    return {'items': [{'day': day, **one} for day, one in days.items()][:7]}


def story(cur, uid, words, ask, now, zone):
    if not words:
        raise ValueError('Ask it in another way.')
    who, values = named('who', words)
    cur.execute(f'SELECT who,words,day FROM stories WHERE user_id=%s{who} ORDER BY day DESC,id DESC LIMIT 3', (uid, *values))
    return {'items': [{'who': row['who'], 'title': shorten(row['words'], 90 if place else 900, placeholder='…'), 'day': row['day'].isoformat()} for place, row in enumerate(cur.fetchall())]}


def fact(cur, uid, words, ask, now, zone):
    """The words of the person, as they stand on their own health page."""
    if ask.get('kind') not in body.FACTS:
        raise ValueError('Ask it in another way.')
    cur.execute('SELECT value FROM body_facts WHERE user_id=%s AND kind=%s', (uid, ask.get('kind')))
    row = cur.fetchone()
    return {'kind': ask.get('kind'), 'words': row and row['value']}


DOSE = r'\mdav|\mdaw|\mgoli|tablet|medicine|\mpills?\M|insulin|દવા|ગોળી|दवा|गोली'
WAKING = re.compile(r'wake|alarm|\bu+th|ઉઠ|ઊઠ|જગાડ|उठ|जगा', re.I)


def wake(cur, uid, words, ask, now, zone):
    """The hour set for waking, the first thing of tomorrow and how long a night usually is."""
    tomorrow = now.astimezone(zone).date() + timedelta(days=1)
    cur.execute("SELECT title,next_run_at FROM reminders WHERE user_id=%s AND kind='general' AND active AND next_run_at>=%s AND next_run_at<%s ORDER BY next_run_at LIMIT 60", (uid, now, now + timedelta(days=2)))
    call = next((row['next_run_at'].astimezone(zone) for row in cur.fetchall() if WAKING.search(row['title'])), None)
    first = next((item for item in month.gather(cur, uid, tomorrow, tomorrow, zone, tomorrow - timedelta(days=1)) if item['time'] and not WAKING.search(item['title'])), None)
    return {'wake': call and {'day': call.date().isoformat(), 'time': call.strftime('%H:%M')}, 'first': first and {'title': first['title'], 'time': first['time']}, 'usual': slept(cur, uid, [], ask, now, zone)['usual']}


def listed(cur, uid, words, ask, now, zone):
    """Whether something is already on the list for the market, or among the tasks."""
    if not words:
        raise ValueError('Ask it in another way.')
    title, values = named('title', words)
    cur.execute(f'SELECT title FROM tasks WHERE user_id=%s AND NOT completed{title} ORDER BY id LIMIT 3', (uid, *values))
    tasks = [{'title': row['title']} for row in cur.fetchall()]
    waiting_ = dict(enumerate(one['name'] for one in bring.waiting(cur, uid)))
    return {'items': [{'title': waiting_[number]} for number in meant(cur, waiting_, words)][:3] + tasks}



def doses(cur, uid, words, ask, now, zone):
    """The medicine reminders a person wrote for today, read back as written. Nothing here says what was taken or missed."""
    today = now.astimezone(zone).date()
    title, values = named('title', words)
    cur.execute(f'''SELECT title,at,recurrence FROM (SELECT title,next_run_at AT TIME ZONE %s AS at,recurrence FROM reminders WHERE user_id=%s AND kind='general' AND active
            UNION ALL SELECT title,due_at AT TIME ZONE %s,'once' FROM tasks WHERE user_id=%s AND NOT completed AND due_at IS NOT NULL) AS things
        WHERE title ~* %s{title} ORDER BY at::time,title LIMIT 60''', (str(zone), uid, str(zone), uid, DOSE, *values))
    falls = lambda row: row['recurrence'] == 'daily' or row['recurrence'] == 'weekly' and row['at'].weekday() == today.weekday() or row['at'].date() == today
    return {'items': [{'title': row['title'], 'time': row['at'].strftime('%H:%M')} for row in cur.fetchall() if falls(row)][:12]}


def did(cur, uid, words, ask, now, zone):
    """When something was last done by what is written, and whether it still waits."""
    today = now.astimezone(zone).date()
    title, values = named('title', words)
    if ask.get('kind') == 'dose':
        cur.execute(f'''SELECT title,MAX(day) AS day FROM (SELECT h.name AS title,e.entry_date AS day FROM habit_entries e JOIN habits h ON h.id=e.habit_id WHERE h.user_id=%s
                UNION ALL SELECT title,(completed_at AT TIME ZONE %s)::date FROM tasks WHERE user_id=%s AND completed AND completed_at IS NOT NULL) AS things
            WHERE day<=%s AND title ~* %s{title} GROUP BY title ORDER BY 2 DESC LIMIT 1''', (uid, str(zone), uid, today, DOSE, *values))
        taken = cur.fetchone()
        return {'done': taken and {'title': taken['title'], 'day': taken['day'].isoformat(), 'days': (today - taken['day']).days}, 'open': None}
    if not words:
        raise ValueError('Ask it in another way.')
    if ask.get('kind') == 'bill':
        # "Electric current" in a study plan is not the light bill. Money is looked for only where money is kept.
        cur.execute(f'SELECT title,due_date AS day FROM bills WHERE user_id=%s AND active{title} ORDER BY due_date,id LIMIT 1', (uid, *values))
        due = cur.fetchone()
        cur.execute(f'''SELECT title,day FROM (SELECT b.title,(p.paid_at AT TIME ZONE %s)::date AS day FROM bill_payments p JOIN bills b ON b.id=p.bill_id WHERE p.user_id=%s
                UNION ALL SELECT note,happened_on FROM money_entries WHERE user_id=%s AND kind='spent') AS things WHERE day<=%s{title} ORDER BY day DESC LIMIT 1''', (str(zone), uid, uid, today, *values))
        paid = cur.fetchone()
        return {'done': paid and {'title': paid['title'], 'day': paid['day'].isoformat(), 'days': (today - paid['day']).days}, 'open': due and {'title': due['title'], 'day': due['day'].isoformat(), 'late': due['day'] < today}}
    cur.execute(f"""SELECT title,day FROM (SELECT title,due_date AS day FROM bills WHERE user_id=%s AND active
            UNION ALL SELECT title,(due_at AT TIME ZONE %s)::date FROM tasks WHERE user_id=%s AND NOT completed) AS things WHERE TRUE{title} ORDER BY day NULLS LAST LIMIT 1""", (uid, str(zone), uid, *values))
    open_ = cur.fetchone()
    done_ = last(cur, uid, words, ask, now, zone)['items']
    return {'done': done_[0] if done_ else None, 'open': open_ and {'title': open_['title'], 'day': open_['day'] and open_['day'].isoformat(), 'late': bool(open_['day'] and open_['day'] < today)}}


def person(cur, uid, words, ask, now, zone):
    """One person, from every page that knows the name."""
    if not words:
        raise ValueError('Ask it in another way.')
    of, values = named('name', words)
    cur.execute(f'SELECT name FROM kin WHERE user_id=%s{of} ORDER BY id LIMIT 1', (uid, *values))
    near = cur.fetchone()
    return {'kin': near and near['name'], 'talked': talked(cur, uid, words, ask, now, zone), 'coming': coming(cur, uid, words, {'kind': 'birthday'}, now, zone),
            'owed': owed(cur, uid, words, ask, now, zone), 'gift': given(cur, uid, words, ask, now, zone)}


def habits(cur, uid, words, ask, now, zone):
    """The habits of today, and which of them are done."""
    cur.execute("""SELECT h.name,EXISTS(SELECT 1 FROM habit_entries e WHERE e.habit_id=h.id AND e.entry_date=%s) AS done FROM habits h
        WHERE h.user_id=%s AND h.active ORDER BY h.id LIMIT 30""", (now.astimezone(zone).date(), uid))
    return {'items': [{'title': row['name'], 'done': row['done']} for row in cur.fetchall()]}


def moved(cur, uid, words, ask, now, zone):
    """How far or how long in a stretch of days."""
    first, last_ = day_of(ask.get('from')), day_of(ask.get('to'))
    if not timedelta(0) <= last_ - first <= WIDEST:
        raise ValueError('Choose a valid date.')
    kind = ask.get('kind') if ask.get('kind') in moves.KINDS else 'all'
    return {'kind': kind, **moves.total(cur, uid, first, last_, kind)}


def lying(cur, uid, words, way=None):
    """What is away, found by its own name or by who has it."""
    here = {one['id']: one for one in pegs.away(cur, uid) if way in (None, one['way'])}
    return [here[number] for number in (meant(cur, {number: one['name'] + ' ' + one['who'] for number, one in here.items()}, words) if words else here)][:SHOWN]


def who_has(cur, uid, words, ask, now, zone):
    return {'items': lying(cur, uid, words, 'in' if ask.get('way') == 'in' else 'out')}


# What makes two things the same: the name, and the day or the hour they are for.
TWINS = {
    'reminder': ('reminders', 'title', 'active', 'a.next_run_at=b.next_run_at AND a.recurrence=b.recurrence'),
    'meeting': ('meetings', 'title', 'TRUE', 'a.starts_at=b.starts_at'),
    'bill': ('bills', 'title', 'active', "(a.due_date=b.due_date OR a.repeats=b.repeats AND a.repeats<>'once')"),
    'task': ('tasks', 'title', 'NOT completed', 'a.due_at IS NOT DISTINCT FROM b.due_at'),
    'habit': ('habits', 'name', 'active', 'TRUE'),
    'birthday': ('people', 'name', 'birthday IS NOT NULL', 'a.birthday=b.birthday'),
    'thing': ('home_things', 'title', 'TRUE', 'a.next_on IS NOT DISTINCT FROM b.next_on'),
}


def twins(cur, uid, words, ask, now, zone):
    """Whether what was just kept stood here already. Someone who is not sure writes the same pill down twice."""
    title = (ask.get('title') or '').strip()
    if ask.get('kind') not in TWINS or not title or len(title) > 200:
        raise ValueError('Ask it in another way.')
    table, name, live, same = TWINS[ask['kind']]
    cur.execute(f'''WITH known AS (SELECT * FROM {table} WHERE user_id=%s AND {live} AND LOWER(BTRIM({name}))=LOWER(%s)),
        a AS (SELECT * FROM known ORDER BY id DESC LIMIT 1) SELECT COUNT(*) AS n FROM known b, a WHERE b.id<>a.id AND {same}''', (uid, title))
    return {'n': cur.fetchone()['n']}


ANSWERS = {'twins': twins, 'said': said, 'balance': leaning, 'runs': runs_out, 'compare': compare, 'learnt': learnt, 'doses': doses, 'pegs': who_has, 'moved': moved, 'did': did, 'person': person, 'habits': habits, 'week': ahead, 'cook': cook, 'study': study, 'felt': felt, 'story': story, 'fact': fact, 'wake': wake, 'listed': listed, 'kin': at_home, 'rest': rest, 'now_do': now_do, 'cycle': cycle, 'someday': one_day, 'bring': to_bring, 'care': cared, 'gift': given, 'chance': chances, 'trip': journey, 'marks': marks, 'ate': ate, 'daily': every_day, 'times': times, 'number': number, 'glad': glad, 'water': drank, 'last': last, 'came': came, 'where': where, 'attendance': attendance, 'saved': saved, 'done': done, 'spent': spent, 'owed': owed, 'left': left, 'talked': talked, 'coming': coming, 'day': day, 'reading': reading, 'hurt': hurt, 'past': past, 'slept': slept, 'waiting': waiting}


def register(app, b):
    @app.get('/api/answer')
    def answer():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        conn = b['get_db']()
        try:
            about = request.args.get('about')
            if about not in ANSWERS:
                raise ValueError('Ask it in another way.')
            words = words_of(request.args.get('words'))
            with conn.cursor() as cur:
                return jsonify(about=about, **ANSWERS[about](cur, uid, words, request.args, datetime.now(timezone.utc), alerts.zone_of(cur, uid)))
        except ValueError as error:
            return jsonify(error=str(error)), 400
        finally:
            conn.close()
