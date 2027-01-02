"""Small owned queries and a server-clock focus timer; no AI requests."""
import re
from contextlib import contextmanager
from datetime import datetime, time, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
import classes
import daysoff
import kin
import moves
import pegs
import family
import household
import meetings
import money
import notice
import people
import sleep
import supplies
import applications
import trips
from sounds import sounds_like
from together import read_all, together


def focus_elapsed(row, now):
    elapsed = row['elapsed_seconds']
    if row['status'] == 'running' and row['last_started_at']:
        elapsed += max(0, int((now - row['last_started_at']).total_seconds()))
    return min(row['duration_seconds'], elapsed)


# Words that only ask. What is left of "where did I keep the passport?" is "passport".
ASKING = frozenset("""where what when which who how is are was the my our did do does i kept keep put find me mine say said called
    kahyu kidhu kya kyaa kyan che chhe hatu hati rakhyu rakhyo rakhya rakhi mukyu mukyo mukya muki maro mari maru mara kyare ketla
    kaha kahan kidhar kab hai hain rakha rakhe mera meri mere ne ko no ni nu na
    next last much many owe owes have has on of to for it do due there latest long ago shu su kevu ketlu ketlo ketli kitna kitne kitni baki pase thi
    bharvanu bharvani bharvana bharna aapvana aapvanu apvana levana levanu dena dene lena lene thay thashe aavse avse avyo aavyo karvanu java janu
    કેટલા કેટલું કેટલો કેટલી બાકી પાસે પાસેથી થી ભરવાનું ભરવાની ભરવાના આપવાના આપવાનું લેવાના થાય થશે આવશે આવ્યો છેલ્લું છેલ્લી
    कितना कितने कितनी बाकी पास भरना भरनी देने देना लेने लेना होगा आएगा आया आख़िरी आखिरी
    ક્યાં ક્યારે શું છે રાખ્યું રાખ્યો રાખી રાખ્યા મૂક્યું મૂક્યો મૂકી મૂક્યા મુક્યું મારો મારી મારું મારા કહ્યું કીધું
    park parked parking kari karyu mane mujhe yaad nathi nahi remember પાર્ક કરી મને યાદ નથી पार्क की मुझे याद नहीं
    we eat ate eaten khadhi khadhu khadho khadha khaya khayi banavi banavyu ખાધી ખાધું ખાધો ખાધા બનાવી બનાવ્યું खाया खाई खाए बनाया बनाई
    कहाँ कहां कहा कब क्या है हैं रखा रखी रखे मेरा मेरी मेरे ने को का के की से""".split())
# What people call the things that are kept without a title: a birthday, a blood group, a reading.
BIRTHDAY = "CASE WHEN birthday IS NULL THEN '' ELSE 'birthday birth day janmdivas janamdivas janmadivas janmdin janamdin જન્મદિવસ जन्मदिन' END"
HEALTH = """CASE kind WHEN 'blood' THEN 'blood group બ્લડ ગ્રુપ લોહી ब्लड ग्रुप खून' WHEN 'allergies' THEN 'allergy allergies allergic એલર્જી एलर्जी'
    WHEN 'conditions' THEN 'illness condition conditions bimari disease બીમારી बीमारी' WHEN 'medicines' THEN 'medicine medicines dava dawa davai tablet દવા દવાઓ दवा दवाई'
    WHEN 'pressure' THEN 'bp b.p blood pressure reading બીપી બ્લડ પ્રેશર बीपी ब्लड प्रेशर' WHEN 'sugar' THEN 'sugar diabetes glucose reading સુગર શુગર शुगर'
    WHEN 'weight' THEN 'weight vajan reading વજન वज़न वजन' WHEN 'temperature' THEN 'fever temperature tav bukhar reading તાવ बुखार' WHEN 'oxygen' THEN 'oxygen spo2 reading ઓક્સિજન ऑक्सीजन' END"""
# A weekly meeting is shown on the day it comes next, not on the day it first began.
COMES = "CASE WHEN repeats='weekly' AND starts_at<NOW() THEN starts_at+INTERVAL '7 days'*CEIL(EXTRACT(EPOCH FROM NOW()-starts_at)/604800) ELSE starts_at END"
WHEN = re.compile(r"(?:^|\s)(?:when|next|kyare|kyaare|kab|ક્યારે|कब)(?=\W|$)", re.I)
ENDING = re.compile('(?:(?<=.)[\'’]s|(?<=..)(?:ને|નો|ની|નું|નાં|ના|એ))$')
SEARCH_LIMIT = 24


# One thing has many names at home. Whoever asks for the light bill finds the one saved as Electricity, in any of the three languages.
NAMES = [group.split(',') for group in '''headache,head,mathu,matha,mathano,sir,sar,migraine,માથું,માથા,सिर,सर,माथा
stomach,stomachache,tummy,belly,pet,પેટ,पेट
back,backache,kamar,કમર,कमर
knee,knees,ghutan,ghuntan,ghutna,ghutne,ઘૂંટણ,ઘુંટણ,घुटना,घुटने,घुटनों
tooth,teeth,toothache,dant,daant,daat,દાંત,दाँत,दांत
throat,galu,gala,ગળું,ગળા,गला,गले
eye,eyes,aankh,ankh,આંખ,आँख,आंख
leg,legs,foot,feet,pag,paav,પગ,पैर,पाँव
fever,tav,taav,bukhar,તાવ,बुखार,बुख़ार
cough,udhras,khansi,khaansi,ઉધરસ,ખાંસી,खाँसी,खांसी
cold,sardi,shardi,zukam,jukam,શરદી,सर्दी,ज़ुकाम,जुकाम
electricity,electric,light,lite,vijli,vijali,bijli,વીજળી,લાઇટ,લાઈટ,इलेक्ट्रिसिटी,बिजली,लाइट
bill,bills,બિલ,बिल
rent,bhadu,kiraya,ભાડું,ભાડુ,किराया
water,pani,paani,પાણી,पानी
fee,fees,ફી,फीस
mobile,phone,recharge,મોબાઇલ,મોબાઈલ,ફોન,રિચાર્જ,मोबाइल,फ़ोन,फोन,रिचार्ज
internet,wifi,wi-fi,broadband,ઇન્ટરનેટ,વાઇફાઇ,इंटरनेट,वाईफाई
insurance,vimo,bima,policy,વીમો,બીમા,बीमा
loan,emi,hapto,લોન,હપ્તો,लोन,किस्त
doctor,dr,daktar,ડૉક્ટર,ડોક્ટર,ડોકટર,डॉक्टर,डाक्टर
medicine,medicines,dava,dawa,davai,દવા,દવાઓ,दवा,दवाई
exam,exams,test,pariksha,પરીક્ષા,परीक्षा
birthday,janmdivas,janamdivas,janmadivas,janmdin,janamdin,જન્મદિવસ,जन्मदिन
key,keys,chavi,chaavi,chabi,ચાવી,चाबी
mom,mother,mummy,mammi,maa,મમ્મી,मम्मी,माँ
dad,father,papa,pappa,પપ્પા,पापा
ba,બા,बा
dadi,દાદી,दादी
nani,નાની,नानी
dada,દાદા,दादा
school,nishal,શાળા,સ્કૂલ,સ્કુલ,स्कूल
rice,chokha,chawal,ચોખા,चावल
milk,dudh,doodh,દૂધ,दूध
oil,tel,તેલ,तेल
sugar,khand,cheeni,chini,ખાંડ,चीनी,शक्कर
salt,mithu,namak,મીઠું,नमक
flour,wheat,atta,aata,ghau,લોટ,ઘઉં,आटा,गेहूँ
vegetables,vegetable,shaak,shak,sabzi,sabji,શાક,શાકભાજી,सब्ज़ी,सब्जी
tea,chai,cha,चाय
soap,sabu,sabun,સાબુ,साबुन
tablet,tablets,goli,goliyo,ગોળી,ગોળીઓ,गोली,गोलियाँ
clothes,kapda,kapada,કપડાં,कपड़े
wife,patni,પત્ની,पत्नी
husband,pati,પતિ,पति
brother,bhai,ભાઈ,भाई
sister,ben,bahen,behen,બહેન,बहन
friend,mitra,dost,મિત્ર,दोस्त
homework,gruhkarya,ગૃહકાર્ય,લેસન,गृहकार्य
book,chopdi,kitab,પુસ્તક,ચોપડી,किताब'''.splitlines()]


def other_names(word):
    """A pattern for whatever else people call the same thing, as whole words, so that "fee" is not found in "coffee"."""
    same = next((group for group in NAMES if word.lower() in group), [])
    # Gujarati and Hindi join endings to a name, so only its beginning is held to.
    names = [name + r'(?![[:alnum:]])' if name.isascii() else name for name in same if name != word.lower() and (name.isascii() or len(name) > 2)]
    # And the same word in another script: "Gas cylinder" is found by ગેસ.
    return '|'.join(filter(None, ['(?:^|[^[:alnum:]])(?:' + '|'.join(names) + ')' if names else '', sounds_like(word)])) or '^$.'


def search_pattern(value):
    return '%' + value.replace('\\', '\\\\').replace('%', '\\%').replace('_', '\\_') + '%'


def search_words(value):
    """Up to six words that must all be there, in any order."""
    query = value.strip()
    if not 2 <= len(query) <= 100:
        raise ValueError('Search using 2 to 100 characters.')
    words = [word.strip('?.,!।"\'()') for word in query.split()]
    # Gujarati joins "of", "to" and "by" to the name: બાને and બાએ are both about બા.
    words = [ENDING.sub('', word) for word in words]
    return ([word for word in words if word and word.lower() not in ASKING] or [query])[:6]


# kind, table, id, title, where else to look, a line to show, a day or a moment, an amount, what counts as still there
SOURCES = (
    ('note', 'quick_notes', 'id', 'title', 'content', 'content', 'NULL', 'NULL', 'TRUE'),
    ('task', 'tasks', 'id', 'title', 'details', 'details', 'NULL', 'NULL', 'TRUE'),
    ('thing', 'home_things', 'id', 'title', 'place', 'place', 'next_on::text', 'NULL', 'TRUE'),
    ('bring', '(SELECT *,created_at AS updated_at FROM bring_items) n', 'id', 'name', 'amount', "''", 'NULL', 'NULL', 'brought_at IS NULL'),
    ('kin', 'kin', 'id', 'name', "''", "''", 'NULL', 'NULL', 'TRUE'),
    ('learnt', "(SELECT *,created_at AS updated_at FROM study_times WHERE subject<>'') st", 'id', 'subject', "''", "''", 'day::text', 'NULL', 'TRUE'),
    ('move', f'(SELECT *,{moves.NAMED} AS name,created_at AS updated_at FROM moves) mv', 'id', 'name', 'what', "''", 'day::text', 'NULL', 'TRUE'),
    ('peg', 'pegs', 'id', 'name', 'who', 'who', 'due_on::text', 'NULL', 'back_on IS NULL'),
    ('wish', 'someday', 'id', 'title', 'told_by', 'told_by', 'lived_on::text', 'NULL', 'TRUE'),
    ('supply', 'supplies', 'id', 'name', 'unit', "''", supplies.ENDS + '::text', 'NULL', 'TRUE'),
    ('gift', "(SELECT DISTINCT ON (user_id,LOWER(name)) * FROM gifts ORDER BY user_id,LOWER(name),day DESC,id DESC) g", 'id', 'name', 'occasion', 'occasion', 'NULL', 'amount::text', 'TRUE'),
    ('chance', 'applications', 'id', 'place', 'role', 'note', 'day::text', 'NULL', "stage NOT IN ('yes','no')"),
    ('trip', 'trips', 'id', 'place', 'ticket', "''", 'leaves_on::text', 'NULL', 'back_on>=CURRENT_DATE'),
    ('result', 'result_subjects', 'id', 'name', "''", "''", 'NULL', 'NULL', 'TRUE'),
    ('comer', 'daily_comers', 'id', 'name', 'unit', "''", 'NULL', 'NULL', 'ended_on IS NULL'),
    ('key', 'home_keys', '0', 'kind', "''", 'words', 'NULL', 'NULL', 'TRUE'),
    ('bill', 'bills', 'id', 'title', "'bill'", "''", 'due_date::text', 'amount::text', 'active'),
    ('reminder', 'reminders', 'id', 'title', 'note', 'note', 'next_run_at', 'NULL', "active AND kind='general'"),
    ('meeting', 'meetings', 'id', 'title', 'place', 'place', COMES, 'NULL', 'TRUE'),
    ('person', 'people', 'id', 'name', BIRTHDAY, "COALESCE(birthday,'')::text", 'NULL', 'NULL', 'TRUE'),
    ('debt', 'debts', 'id', 'name', 'note', 'note', 'since::text', '(amount-returned)::text', 'closed IS NULL'),
    ('dream', 'dreams', 'id', 'name', "''", "''", 'NULL', 'amount::text', 'TRUE'),
    ('health', 'body_facts', '0', 'kind', "CONCAT_WS(' ',value," + HEALTH + ')', 'value::text', 'NULL', 'NULL', 'TRUE'),
    ('exam', 'exam_plans', 'id', 'title', "'exam'", "''", 'exam_date::text', 'NULL', 'exam_date>=CURRENT_DATE'),
    ('journal', 'journal_entries', 'id', 'title', 'content', 'content', 'entry_date::text', 'NULL', 'TRUE'),
    ('moment', 'moments', 'id', 'words', "''", 'day::text', 'NULL', 'NULL', 'TRUE'),
)


def search_query(uid, words):
    """One question to the database, whatever the number of places. Table and column names come only from SOURCES."""
    patterns, parts, values = [pattern for word in words for pattern in (search_pattern(word), other_names(word))], [], []
    every = lambda text: ' AND '.join([f'({text} ILIKE %s OR {text} ~* %s)'] * len(words))
    # The line starts a little before the word that was asked for.
    near = lambda text: f"CASE WHEN POSITION(LOWER(%s) IN LOWER({text}))>41 THEN '…'||REGEXP_REPLACE(SUBSTRING({text} FROM POSITION(LOWER(%s) IN LOWER({text}))-40 FOR 160),'^\\S*\\s+','') ELSE LEFT({text},160) END"
    parts.append(f"""(SELECT 'conversation' AS kind,c.id,c.title,COALESCE((SELECT {near('m.content')} FROM messages m WHERE m.conversation_id=c.id
        AND m.user_id=%s AND {every('m.content')} ORDER BY m.id DESC LIMIT 1),'') AS excerpt,NULL::text AS at,NULL::text AS amount,c.updated_at,{every('c.title')} AS named
        FROM conversations c WHERE c.user_id=%s AND ({every('c.title')} OR EXISTS(SELECT 1 FROM messages m WHERE m.conversation_id=c.id AND m.user_id=%s AND {every('m.content')}))
        ORDER BY named DESC,c.updated_at DESC LIMIT 6)""")
    values += [words[0], words[0], uid, *patterns, *patterns, uid, *patterns, uid, *patterns]
    for kind, table, number, title, more, line, at, amount, still in SOURCES:
        text = f"CONCAT_WS(' ',{title},{more})" if kind != 'key' else 'words'
        shown = line if line.endswith('::text') or line == "''" else near(line)
        when = f"TO_CHAR({at} AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')" if '_at' in at else at + '::text'
        changed = {'reminders': 'created_at', 'exam_plans': 'created_at'}.get(table, 'updated_at')
        parts.append(f"(SELECT '{kind}',{number},{title},{shown},{when},{amount}::text,{changed},{every(title)} AS named FROM {table} WHERE user_id=%s AND {still} AND {every(text)} ORDER BY named DESC,{changed} DESC LIMIT 6)")
        values += [*([words[0]] * 2 if shown != line else []), *patterns, uid, *patterns]
    told = "CONCAT_WS(' ',p.name,s.who,s.question,s.words)"
    parts.append(f"(SELECT 'story',s.id,COALESCE(p.name,s.who),{near('s.words')},NULL,NULL,s.updated_at,FALSE FROM stories s LEFT JOIN people p ON p.id=s.person_id WHERE s.user_id=%s AND {every(told)} ORDER BY s.id DESC LIMIT 6)")
    values += [words[0], words[0], uid, *patterns]
    # A dish stands with the last day it was eaten.
    parts.append(f"""(SELECT 'dish',(dish->>'id')::int,dish->>'name','',dish->'eaten'->-1->>'on',NULL,created_at,TRUE
        FROM food_plans,JSONB_ARRAY_ELEMENTS(COALESCE(inputs->'dishes','[]'::jsonb)) dish WHERE user_id=%s AND {every("(dish->>'name')")} ORDER BY 2 LIMIT 6)""")
    values += [uid, *patterns]
    # Only the newest reading of each kind: the older ones stand on Health.
    parts.append(f"""(SELECT 'health',0,kind,TRIM_SCALE(value)::text||COALESCE('/'||TRIM_SCALE(second)::text,''),TO_CHAR(taken_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),NULL,taken_at,FALSE
        FROM (SELECT DISTINCT ON (kind) * FROM body_readings WHERE user_id=%s ORDER BY kind,taken_at DESC,id DESC) newest WHERE {every(HEALTH)})""")
    values += [uid, *patterns]
    # What was decided in a meeting that is over.
    said = "CONCAT_WS('. ',n.note,n.next_step)"
    parts.append(f"(SELECT 'meeting',n.meeting_id,m.title,{near(said)},TO_CHAR(n.held_at AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"'),NULL,n.held_at,FALSE FROM meeting_notes n JOIN meetings m ON m.id=n.meeting_id WHERE m.user_id=%s AND {every("CONCAT_WS(' ',m.title," + said + ')')} AND ({every(said).replace(' AND ', ' OR ')}) ORDER BY n.held_at DESC LIMIT 6)")
    values += [words[0], words[0], uid, *patterns, *patterns]
    return f"SELECT * FROM ({' UNION ALL '.join(parts)}) found ORDER BY named DESC,updated_at DESC LIMIT {SEARCH_LIMIT}", values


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
                return jsonify(error='Please log in first.'), 401
            try:
                return fn(uid, *args, **kwargs)
            except (ValueError, TypeError):
                return jsonify(error='Check the search or focus session settings.'), 400
        return wrapped

    @app.get('/api/workspace/search')
    @private
    def search(uid):
        query, values = search_query(uid, search_words(request.args.get('q', '')))
        with db() as (_, cur):
            cur.execute(query, values)
            items = [{key: value.isoformat() if key == 'updated_at' else value for key, value in row.items() if key != 'named'} for row in cur.fetchall()]
        # Asked when, so what is still to come stands first, the nearest at the top.
        if WHEN.search(request.args['q']):
            today = datetime.now(timezone.utc).date().isoformat()
            items.sort(key=lambda item: item['at'] if (item['at'] or '') >= today else '~')
        return jsonify(items=items)

    @app.get('/api/workspace/today')
    @private
    def today(uid):
        now = datetime.now(timezone.utc)
        with db() as (_, cur):
            zone = alerts.zone_of(cur, uid)
            midnight = datetime.combine(now.astimezone(zone).date(), time.min, zone)
            tomorrow = datetime.combine(now.astimezone(zone).date() + timedelta(days=1), time.min, zone)
            local_date = midnight.date()
            # Every task finished or bill paid in the last 30 local days is one star in the sky.
            month = midnight - timedelta(days=29)
            (tasks, moments, finished, bills, counts, exam, recent, later), purse, circle, house, close, planned, noticed, lessons, lying, trip, chance, rest, vaccine, peg = together(cur,
                lambda c: read_all(c, [
                    ('''SELECT * FROM tasks WHERE user_id=%s AND completed=FALSE AND (due_at IS NULL OR due_at<%s)
                        ORDER BY CASE WHEN due_at<%s THEN 0 WHEN due_at IS NOT NULL THEN 1 ELSE 2 END,
                            CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
                            due_at NULLS LAST,id LIMIT 3''', (uid, tomorrow, now)),
                    # Medication schedules stay in their own log and off this overview.
                    ('''SELECT * FROM (
                        SELECT 'task' AS kind,id,title,due_at AS at FROM tasks
                            WHERE user_id=%s AND completed=FALSE AND due_at>=%s AND due_at<%s
                        UNION ALL
                        SELECT 'reminder',id,title,next_run_at FROM reminders
                            WHERE user_id=%s AND active=TRUE AND kind='general' AND next_run_at>=%s AND next_run_at<%s
                        ) moments ORDER BY at,kind,id LIMIT 12''', (uid, midnight, tomorrow, uid, midnight, tomorrow)),
                    ('''SELECT * FROM (
                        SELECT 'task' AS kind,id,completed_at AS at FROM tasks WHERE user_id=%s AND completed=TRUE AND completed_at>=%s
                        UNION ALL
                        SELECT 'bill',id,paid_at FROM bill_payments WHERE user_id=%s AND paid_at>=%s
                        UNION ALL
                        SELECT 'talk',id,created_at FROM person_talks WHERE user_id=%s AND created_at>=%s
                        ) finished ORDER BY at DESC,kind,id DESC LIMIT 90''', (uid, month, uid, month, uid, month)),
                    ('SELECT id,title,due_date FROM bills WHERE user_id=%s AND active ORDER BY due_date,id LIMIT 3', (uid,)),
                    ('''SELECT (SELECT COUNT(*) FROM tasks WHERE user_id=%s AND completed=FALSE) AS open_tasks,
                        (SELECT COUNT(*) FROM revision_items WHERE user_id=%s AND paused=FALSE AND next_review_at<=%s) AS due''', (uid, uid, now)),
                    ('SELECT id,title,exam_date FROM exam_plans WHERE user_id=%s AND exam_date BETWEEN %s AND %s ORDER BY exam_date,id LIMIT 1', (uid, local_date, local_date + timedelta(days=30))),
                    ('''SELECT id,title FROM conversations c WHERE user_id=%s AND is_archived=FALSE
                        AND EXISTS(SELECT 1 FROM messages m WHERE m.conversation_id=c.id AND m.user_id=%s)
                        ORDER BY updated_at DESC LIMIT 1''', (uid, uid)),
                    ('SELECT * FROM tasks WHERE user_id=%s AND completed=FALSE AND due_at>=%s ORDER BY due_at,id LIMIT 1', (uid, tomorrow))]),
                lambda c: money.state(c, uid, local_date),
                lambda c: family.summary(c, uid, zone),
                lambda c: household.soonest(c, uid, local_date),
                lambda c: people.load(c, uid, local_date),
                lambda c: meetings.upcoming(c, uid, now, zone),
                lambda c: notice.small_things(c, uid, now, zone),
                lambda c: classes.today(c, uid, local_date, zone),
                lambda c: sleep.asleep(c, uid),
                lambda c: trips.nearest(c, uid, local_date),
                lambda c: applications.nearest(c, uid, local_date),
                lambda c: daysoff.nearest(c, uid, local_date),
                lambda c: kin.soonest(c, uid, local_date),
                lambda c: pegs.soonest(c, uid, local_date))
        tasks = [b['task_to_dict'](row) for row in tasks]
        # On a day with nothing to do, the next thing is shown instead of an empty place.
        # Work with a day comes before work that can wait for ever, unless that one was called urgent.
        near = later and later[0]['due_at'] < midnight + timedelta(days=8) and not any(task['due_at'] or task['priority'] == 'high' for task in tasks)
        coming = b['task_to_dict'](later[0]) if later and (near or not tasks) else None
        day = [{**row, 'at': row['at'].isoformat()} for row in moments]
        stars = [{'kind': row['kind'], 'id': row['id'], 'today': row['at'] >= midnight} for row in finished]
        bills = [{'id': row['id'], 'title': row['title'], 'days': (row['due_date'] - local_date).days} for row in bills]
        purse = purse and {name: purse.get(name) for name in ('today_left', 'over', 'short')}
        close = [{'id': p['id'], 'name': p['name'], 'days': p['days'], 'due': p['due'], 'birthday': p['birthday_in'] == 0, 'phone': p['phone']} for p in close if not p['paused']][:6]
        local = lambda item: datetime.fromisoformat(item['starts_at']).astimezone(zone).date()
        day += [{'kind': 'meeting', 'id': m['id'], 'title': m['title'], 'at': m['starts_at'], 'minutes': m['minutes']} for m in planned if local(m) == local_date]
        day += lessons
        day = sorted(day, key=lambda item: datetime.fromisoformat(item['at']))[:12]
        meeting = {'id': planned[0]['id'], 'title': planned[0]['title'], 'days': (local(planned[0]) - local_date).days} if planned else None
        open_tasks, due = counts[0]['open_tasks'], counts[0]['due']
        next_exam = dict(id=exam[0]['id'], title=exam[0]['title'], exam_date=exam[0]['exam_date'].isoformat(), days_left=(exam[0]['exam_date'] - local_date).days) if exam else None
        recent = recent[0] if recent else None
        return jsonify(tasks=tasks, coming=coming, revision_due=due, recent_chat=recent,next_exam=next_exam,
                       day=day, open_tasks=open_tasks, stars=stars, bills=bills, people=close, meeting=meeting, money=purse, home=house, family=circle, noticed=noticed, asleep=lying, trip=trip, chance=chance, rest=rest, kin=vaccine, peg=peg)

    def settle(cur, row, now):
        if row and row['status'] == 'running' and focus_elapsed(row, now) >= row['duration_seconds']:
            cur.execute("""UPDATE focus_sessions SET status='completed',elapsed_seconds=duration_seconds,
                last_started_at=NULL,version=version+1 WHERE id=%s RETURNING *""", (row['id'],))
            return cur.fetchone()
        return row

    def serialized(row, now):
        if not row:
            return None
        return {'id': row['id'], 'task_id': row['task_id'], 'status': row['status'], 'version': row['version'],
                'duration_seconds': row['duration_seconds'], 'remaining_seconds': row['duration_seconds'] - focus_elapsed(row, now)}

    @app.route('/api/focus', methods=['GET', 'POST'])
    @private
    def focus(uid):
        now = datetime.now(timezone.utc)
        data = request.get_json(silent=True) or {}
        if not isinstance(data, dict):
            raise ValueError()
        with db() as (conn, cur):
            # Serialize starts and transitions per account, including across tabs.
            cur.execute('SELECT pg_advisory_xact_lock(82,%s)', (uid,))
            cur.execute('SELECT * FROM focus_sessions WHERE user_id=%s ORDER BY id DESC LIMIT 1 FOR UPDATE', (uid,))
            row = settle(cur, cur.fetchone(), now)
            if request.method == 'POST':
                client_id = str(UUID(str(data.get('client_id', ''))))
                minutes, task = data.get('minutes'), data.get('task_id')
                if type(minutes) is not int or not 1 <= minutes <= 120 or (task is not None and type(task) is not int):
                    raise ValueError()
                cur.execute('SELECT * FROM focus_sessions WHERE user_id=%s AND client_id=%s', (uid, client_id))
                existing = cur.fetchone()
                if existing:
                    conn.commit()
                    return jsonify(session=serialized(existing, now))
                if row and row['status'] in ('running', 'paused'):
                    conn.commit()
                    return jsonify(error='Finish the current focus session first.', session=serialized(row, now)), 409
                if task is not None:
                    cur.execute('SELECT id FROM tasks WHERE id=%s AND user_id=%s AND completed=FALSE', (task, uid))
                    if not cur.fetchone():
                        return jsonify(error='Choose an open task from your planner.'), 404
                cur.execute('''INSERT INTO focus_sessions(user_id,task_id,client_id,duration_seconds,status,last_started_at)
                    VALUES(%s,%s,%s,%s,'running',%s) RETURNING *''', (uid, task, client_id, minutes * 60, now))
                row = cur.fetchone()
                cur.execute('''DELETE FROM focus_sessions WHERE user_id=%s AND status NOT IN ('running','paused')
                    AND id NOT IN (SELECT id FROM focus_sessions WHERE user_id=%s ORDER BY id DESC LIMIT 100)''', (uid, uid))
            conn.commit()
        return jsonify(session=serialized(row, now))

    @app.patch('/api/focus/<int:session_id>')
    @private
    def change_focus(uid, session_id):
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or data.get('action') not in ('pause', 'resume', 'end') or type(data.get('version')) is not int:
            raise ValueError()
        now = datetime.now(timezone.utc)
        with db() as (conn, cur):
            cur.execute('SELECT pg_advisory_xact_lock(82,%s)', (uid,))
            cur.execute('SELECT * FROM focus_sessions WHERE id=%s AND user_id=%s FOR UPDATE', (session_id, uid))
            row = cur.fetchone()
            if not row:
                return jsonify(error='Focus session not found.'), 404
            if row['version'] != data['version']:
                return jsonify(error='This session changed in another tab. Refresh it before continuing.'), 409
            elapsed = focus_elapsed(row, now)
            action = data['action']
            if row['status'] in ('completed', 'cancelled'):
                return jsonify(session=serialized(row, now))
            if (action == 'pause' and row['status'] != 'running') or (action == 'resume' and row['status'] != 'paused'):
                return jsonify(error='Refresh the focus session before continuing.'), 409
            status = 'completed' if elapsed == row['duration_seconds'] else {'pause': 'paused', 'resume': 'running', 'end': 'cancelled'}[action]
            cur.execute('''UPDATE focus_sessions SET status=%s,elapsed_seconds=%s,last_started_at=%s,version=version+1
                WHERE id=%s RETURNING *''', (status, elapsed, now if status == 'running' else None, session_id))
            row = cur.fetchone()
            conn.commit()
        return jsonify(session=serialized(row, now))
