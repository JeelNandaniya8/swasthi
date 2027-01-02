"""Owned search, local-day overview, timer transitions and private PDF viewing."""
import os
import uuid
from datetime import datetime, timedelta, timezone
from concurrent.futures import ThreadPoolExecutor
import pytest
from test_database_flows import db_app, one

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def switch(client, uid):
    with client.session_transaction() as session:
        session['user_id'] = uid


def insert(db, query, params=()):
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            return cur.fetchone() if cur.description else None


def message(db, uid=1, title='Saved conversation', content='ગુજરાતી keyword'):
    conversation = insert(db, 'INSERT INTO conversations(user_id,title,created_at,updated_at) VALUES(%s,%s,NOW(),NOW()) RETURNING id', (uid,title))['id']
    mid = insert(db, "INSERT INTO messages(user_id,conversation_id,role,content,created_at) VALUES(%s,%s,'user',%s,NOW()) RETURNING id", (uid,conversation,content))['id']
    return conversation, mid


def test_global_search_owned_content_unicode_and_literal_wildcards(db_app):
    _, client, db = db_app
    cid, _ = message(db)
    message(db, 2, 'Other secret', 'ગુજરાતી keyword')
    note = client.post('/api/quick-notes', json={'client_id':str(uuid.uuid4()),'title':'Note','content':'ગુજરાતી keyword 50%_off'}).json['note']
    task = client.post('/api/tasks', json={'title':'Task','details':'ગુજરાતી keyword'}).json['task']
    found = client.get('/api/workspace/search', query_string={'q':'ગુજરાતી'})
    assert found.status_code == 200, found.json
    assert {(x['kind'],x['id']) for x in found.json['items']} == {('conversation',cid),('note',note['id']),('task',task['id'])}
    assert client.get('/api/workspace/search', query_string={'q':'50%_'}).json['items'][0]['kind'] == 'note'
    assert client.get('/api/workspace/search?q=%25%25').json['items'] == []
    assert client.get('/api/workspace/search?q=a').status_code == 400
    switch(client,2)
    assert len(client.get('/api/workspace/search', query_string={'q':'ગુજરાતી'}).json['items']) == 1
    assert client.get('/api/workspace/search?q=50%25_').json['items'] == []


def test_today_uses_three_due_tasks_owned_revision_and_latest_saved_chat(db_app):
    _, client, db = db_app
    client.patch('/api/workspace/preferences', json={'timezone':'Asia/Kolkata'})
    due = datetime.now(timezone.utc)-timedelta(hours=1)
    expected = []
    for priority in ('low','high','medium'):
        item = client.post('/api/tasks', json={'title':priority,'due_at':due.isoformat(),'priority':priority}).json['task']
        expected.append(item['id'])
    client.post('/api/tasks', json={'title':'Future','due_at':(due+timedelta(days=3)).isoformat(),'priority':'high'})
    cid, mid = message(db)
    for idx,paused in enumerate((False,True)):
        insert(db, 'INSERT INTO revision_items(user_id,message_id,item_index,topic,front,back,paused) VALUES(1,%s,%s,\'Topic\',\'Question\',\'Answer\',%s)', (mid,idx,paused))
    message(db,2,'Other newer chat')
    data = client.get('/api/workspace/today');assert data.status_code == 200, data.json
    assert [t['id'] for t in data.json['tasks']] == [expected[1],expected[2],expected[0]]
    assert data.json['revision_due'] == 1 and data.json['recent_chat']['id'] == cid
    client.patch('/api/tasks/'+str(expected[1]),json={'completed':True})
    assert len(client.get('/api/workspace/today').json['tasks']) == 2
    switch(client,2)
    assert client.get('/api/workspace/today').json['tasks'] == []
    assert client.get('/api/workspace/today').json['revision_due'] == 0


def test_today_day_line_is_owned_local_and_leaves_medication_out(db_app):
    from zoneinfo import ZoneInfo
    _, client, db = db_app
    noon = datetime.now(ZoneInfo('Asia/Kolkata')).replace(hour=12, minute=0, second=0, microsecond=0)
    def reminder(uid, title, at, kind='general', active=True):
        insert(db, 'INSERT INTO reminders(user_id,title,next_run_at,created_at,kind,active) VALUES(%s,%s,%s,NOW(),%s,%s)', (uid,title,at,kind,active))
    client.post('/api/tasks', json={'title':'First minute','due_at':noon.replace(hour=0).isoformat()})
    client.post('/api/tasks', json={'title':'Tomorrow','due_at':(noon.replace(hour=0)+timedelta(days=1)).isoformat()})
    client.post('/api/tasks', json={'title':'No time'})
    reminder(1, 'Bill', noon)
    reminder(1, 'Paused', noon, active=False)
    reminder(1, 'Private medicine', noon, kind='medication')
    reminder(2, 'Other person', noon)
    data = client.get('/api/workspace/today').json
    assert [(x['kind'],x['title']) for x in data['day']] == [('task','First minute'),('reminder','Bill')]
    assert data['open_tasks'] == 3


def test_finished_tasks_become_owned_stars_for_thirty_days(db_app):
    _, client, db = db_app
    ids = [client.post('/api/tasks', json={'title':title}).json['task']['id'] for title in ('Now','Last week','Long ago','Reopened')]
    for task in ids:
        client.patch('/api/tasks/'+str(task), json={'completed':True})
    client.patch('/api/tasks/'+str(ids[3]), json={'completed':False})
    for task,days in ((ids[1],7),(ids[2],40)):
        insert(db, "UPDATE tasks SET completed_at=NOW()-%s*INTERVAL '1 day' WHERE id=%s", (days,task))
    assert client.get('/api/workspace/today').json['stars'] == [{'kind':'task','id':ids[0],'today':True},{'kind':'task','id':ids[1],'today':False}]
    switch(client,2)
    assert client.get('/api/workspace/today').json['stars'] == []


def test_focus_retries_versions_expiry_exports_and_task_ownership(db_app):
    _, client, db = db_app
    task = client.post('/api/tasks',json={'title':'Focus target'}).json['task']
    payload = {'minutes':25,'client_id':str(uuid.uuid4()),'task_id':task['id']}
    switch(client,2)
    assert client.post('/api/focus',json=payload).status_code == 404
    for wrong in (0, 121, 12.5, '25'):
        assert client.post('/api/focus', json={**payload, 'task_id': None, 'minutes': wrong}).status_code == 400, wrong
    switch(client,1)
    result = client.post('/api/focus',json=payload);assert result.status_code == 200,result.json
    current = result.json['session'];sid=current['id'];path='/api/focus/'+str(sid)
    assert current['remaining_seconds'] == 1500
    assert client.post('/api/focus',json=payload).json['session']['id'] == sid
    assert one(db,'SELECT count(*) AS n FROM focus_sessions')['n'] == 1
    assert client.post('/api/focus',json={**payload,'client_id':str(uuid.uuid4())}).status_code == 409
    insert(db,"UPDATE focus_sessions SET last_started_at=NOW()-INTERVAL '20 seconds' WHERE id=%s",(sid,))
    paused = client.patch(path,json={'action':'pause','version':1});assert paused.status_code == 200,paused.json
    assert 1478 <= paused.json['session']['remaining_seconds'] <= 1480
    assert client.patch(path,json={'action':'resume','version':1}).status_code == 409
    resumed = client.patch(path,json={'action':'resume','version':2});assert resumed.status_code == 200
    switch(client,2)
    assert client.patch(path,json={'action':'end','version':3}).status_code == 404
    assert client.get('/api/focus').json['session'] is None
    assert client.get('/api/export-data').json['focus_sessions'] == []
    switch(client,1)
    insert(db,"UPDATE focus_sessions SET last_started_at=NOW()-INTERVAL '30 minutes' WHERE id=%s",(sid,))
    completed = client.get('/api/focus').json['session']
    assert completed['status'] == 'completed' and completed['remaining_seconds'] == 0
    assert client.post('/api/focus',json=payload).json['session']['status'] == 'completed'
    assert client.get('/api/export-data').json['focus_sessions'][0]['status'] == 'completed'
    assert client.post('/api/focus',json={'minutes':50,'client_id':str(uuid.uuid4())}).status_code == 200
    for body in ({'minutes':True,'client_id':str(uuid.uuid4())},{'minutes':25,'client_id':'bad'},[],{'minutes':25,'client_id':str(uuid.uuid4()),'task_id':True}):
        assert client.post('/api/focus',json=body).status_code == 400
    assert client.post('/api/focus',json=payload,headers={'X-CSRF-Token':''}).status_code == 403


def test_simultaneous_focus_starts_create_one_active_session(db_app):
    backend, _, db = db_app
    def start(_):
        client=backend.app.test_client()
        with client.session_transaction() as session:
            session.update(user_id=1,session_version=1,csrf_token='local-csrf')
        return client.post('/api/focus',json={'minutes':25,'client_id':str(uuid.uuid4())},headers={'X-CSRF-Token':'local-csrf'}).status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(start,range(2))) == [200,409]
    assert one(db,"SELECT count(*) AS n FROM focus_sessions WHERE status='running'")['n'] == 1


def test_pdf_page_view_is_owned_inline_and_sandboxed(db_app):
    _, client, db = db_app
    cid,mid=message(db)
    aid=insert(db,"INSERT INTO chat_attachments(user_id,conversation_id,message_id,original_name,mime_type,size_bytes,content,created_at) VALUES(1,%s,%s,'lesson.pdf','application/pdf',8,%s,NOW()) RETURNING id",(cid,mid,b'%PDF-1.4'))['id']
    path='/api/attachments/'+str(aid)
    assert client.get(path).headers['Content-Disposition'].startswith('attachment')
    viewed=client.get(path+'/view')
    assert viewed.status_code == 200 and viewed.headers['Content-Disposition'].startswith('inline')
    assert 'sandbox' in viewed.headers['Content-Security-Policy']
    assert 'no-store' in viewed.headers['Cache-Control']
    switch(client,2)
    assert client.get(path+'/view').status_code == 404
    with client.session_transaction() as session:session.clear()
    for endpoint in (path+'/view','/api/workspace/today','/api/workspace/search?q=hi','/api/focus'):
        assert client.get(endpoint).status_code == 401


def test_today_prioritises_due_task_and_owned_upcoming_exam(db_app):
    _,client,db=db_app
    assert client.patch('/api/workspace/preferences',json={'timezone':'UTC'}).status_code==200
    client.post('/api/tasks',json={'title':'Undated high','priority':'high'})
    client.post('/api/tasks',json={'title':'Due now','priority':'low','due_at':(datetime.now(timezone.utc)-timedelta(minutes=1)).isoformat()})
    insert(db,"INSERT INTO exam_plans(user_id,client_id,title,exam_date,timezone,daily_minutes,topics) VALUES(1,%s,'My upcoming exam',CURRENT_DATE+2,'UTC',30,'[]')",(uuid.uuid4().hex,))
    insert(db,"INSERT INTO exam_plans(user_id,client_id,title,exam_date,timezone,daily_minutes,topics) VALUES(2,%s,'Other private exam',CURRENT_DATE+1,'UTC',30,'[]')",(uuid.uuid4().hex,))
    data=client.get('/api/workspace/today').json
    assert data['tasks'][0]['title']=='Due now'
    assert data['next_exam']['title']=='My upcoming exam' and data['next_exam']['days_left']==2
    switch(client,2)
    assert client.get('/api/workspace/today').json['next_exam']['title']=='Other private exam'


def test_search_answers_where_things_are_across_every_place(db_app):
    _, client, db = db_app
    insert(db, "INSERT INTO home_things(user_id,client_id,title,place,next_on,next_day,remind_days) VALUES(1,%s,'Passport','Blue file, steel cupboard','2030-02-01',1,7)", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO home_keys(user_id,kind,words) VALUES(1,'papers','The passport copies are with Meena')")
    insert(db, "INSERT INTO bills(user_id,client_id,title,amount,due_date,due_day,repeats,active) VALUES(1,%s,'Passport fee',1500,'2027-01-09',9,'once',TRUE)", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO bills(user_id,client_id,title,amount,due_date,due_day,repeats,active) VALUES(1,%s,'Passport old',1500,'2026-01-09',9,'once',FALSE)", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO reminders(user_id,title,note,next_run_at,recurrence,created_at) VALUES(1,'Passport office','Carry the old one','2027-01-10T04:30:00Z','once',NOW())")
    insert(db, "INSERT INTO meetings(user_id,client_id,title,place,starts_at,minutes,repeats) VALUES(1,%s,'Agent','Passport office','2027-01-11T04:30:00Z',30,'once')", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO people(user_id,client_id,name,phone,every_days,since) VALUES(1,%s,'Passport agent','',7,'2027-01-01')", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO debts(user_id,client_id,way,name,amount,note,since) VALUES(1,%s,'lent','Ravi',500,'passport photos','2027-01-02')", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO dreams(user_id,client_id,name,amount) VALUES(1,%s,'A stamp in my passport',90000)", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO journal_entries(user_id,title,content,entry_date,created_at,updated_at) VALUES(1,'Monday',%s,'2027-01-03',NOW(),NOW())", ('x' * 300 + ' the passport came',))
    insert(db, "INSERT INTO home_things(user_id,client_id,title,place) VALUES(2,%s,'Passport','Not yours')", (str(uuid.uuid4()),))
    items = client.get('/api/workspace/search', query_string={'q': 'Where did I keep the passport?'}).json['items']
    found = {item['kind']: item for item in items}
    assert sorted(item['kind'] for item in items) == ['bill', 'debt', 'dream', 'journal', 'key', 'meeting', 'person', 'reminder', 'thing']
    assert found['thing']['excerpt'] == 'Blue file, steel cupboard' and found['thing']['at'] == '2030-02-01'
    assert found['key']['title'] == 'papers' and found['bill']['amount'] == '1500.00'
    assert found['reminder']['at'] == '2027-01-10T04:30:00Z' and 'passport came' in found['journal']['excerpt']
    # A name comes before a passing mention, and every word must be there.
    assert [item['kind'] for item in items][-4:].count('journal') == 1
    assert [item['kind'] for item in client.get('/api/workspace/search?q=steel passport').json['items']] == ['thing']
    meeting = insert(db, "INSERT INTO meetings(user_id,client_id,title,place,starts_at,minutes,repeats) VALUES(1,%s,'Doctor','','2026-12-20T04:30:00Z',30,'once') RETURNING id", (str(uuid.uuid4()),))['id']
    insert(db, "INSERT INTO meeting_notes(meeting_id,user_id,held_at,note,next_step) VALUES(%s,1,'2026-12-20T04:30:00Z','Walk every morning, less salt','Blood test in March')", (meeting,))
    said = client.get('/api/workspace/search?q=doctor salt').json['items']
    assert [(item['kind'], item['id'], item['excerpt']) for item in said] == [('meeting', meeting, 'Walk every morning, less salt. Blood test in March')]
    assert len(client.get('/api/workspace/search?q=doctor').json['items']) == 1


def test_search_answers_everyday_questions(db_app):
    """A birthday, a blood group, the newest reading and the next weekly class are found by the words people use."""
    _, client, db = db_app
    insert(db, "INSERT INTO people(user_id,client_id,name,phone,every_days,since,birthday) VALUES(1,%s,'Ba','',7,'2027-01-01','03-14')", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO people(user_id,client_id,name,phone,every_days,since) VALUES(1,%s,'Kaka','',7,'2027-01-01')", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO body_facts(user_id,kind,value) VALUES(1,'blood','B+'),(2,'blood','O-')")
    for value, second, at in ((140, 90, '2026-12-01'), (128, 82, '2026-12-30')):
        insert(db, "INSERT INTO body_readings(user_id,client_id,kind,value,second,taken_at) VALUES(1,%s,'pressure',%s,%s,%s)", (str(uuid.uuid4()), value, second, at))
    insert(db, "INSERT INTO meetings(user_id,client_id,title,place,starts_at,minutes,repeats) VALUES(1,%s,'Physics class','',NOW()-INTERVAL '20 days',60,'weekly')", (str(uuid.uuid4()),))
    insert(db, "INSERT INTO debts(user_id,client_id,way,name,amount,note,since) VALUES(1,%s,'took','Riya',300,'','2027-01-02')", (str(uuid.uuid4()),))
    ask = lambda words: [(item['kind'], item['title'], item['excerpt']) for item in client.get('/api/workspace/search', query_string={'q': words}).json['items']]
    insert(db, "INSERT INTO people(user_id,client_id,name,phone,every_days,since,birthday) VALUES(1,%s,'દાદી','',7,'2027-01-01','06-03')", (str(uuid.uuid4()),))
    assert ask('દાદીનો જન્મદિવસ ક્યારે છે?') == [('person', 'દાદી', '06-03')]
    for words in ('Ba no birthday kyare che?', "when is Ba's birthday"):
        assert ask(words) == [('person', 'Ba', '03-14')], words
    for words in ('what is my blood group', 'maru blood group shu che', 'मेरा ब्लड ग्रुप क्या है'):
        assert ask(words) == [('health', 'blood', 'B+')], words
    # One thing has many names: the light bill is the one saved as Electricity.
    for title in ('Electricity', 'વીજળી', 'Delightful plants'):
        insert(db, "INSERT INTO bills(user_id,client_id,title,amount,due_date,due_day,repeats,active) VALUES(1,%s,%s,1500,'2030-01-09',9,'once',TRUE)", (str(uuid.uuid4()), title))
    insert(db, "INSERT INTO quick_notes(user_id,client_id,title,content) VALUES(1,%s,'Coffee with a parent','for a moment')", (str(uuid.uuid4()),))
    assert {title for _, title, _ in ask('light bill kyare bharvanu che?')} == {'Electricity', 'વીજળી', 'Delightful plants'}
    assert {title for _, title, _ in ask('बिजली का बिल कब भरना है')} == {'Electricity', 'વીજળી'}
    assert ask('ફી') == ask('kiraya') == ask('mummy') == []
    insert(db, "INSERT INTO exam_plans(user_id,client_id,title,exam_date,timezone,daily_minutes,topics) VALUES(1,%s,'Physics paper',CURRENT_DATE+9,'UTC',30,'[]'),(1,%s,'Maths paper',CURRENT_DATE-9,'UTC',30,'[]')", (str(uuid.uuid4()), str(uuid.uuid4())))
    assert ask('pariksha kyare che') == ask('when is my next exam') == [('exam', 'Physics paper', '')]
    assert ask('maru bp ketlu hatu') == [('health', 'pressure', '128/82')]
    assert ask('Riya ne ketla aapvana che') == ask('how much do I owe Riya') == [('debt', 'Riya', '')]
    soon = client.get('/api/workspace/search', query_string={'q': 'physics class kyare che'}).json['items']
    for name, days in (('Dentist old', -9), ('Dentist later', 30), ('Dentist soon', 2)):
        insert(db, "INSERT INTO meetings(user_id,client_id,title,place,starts_at,minutes,repeats) VALUES(1,%s,%s,'',NOW()+%s*INTERVAL '1 day',60,'once')", (str(uuid.uuid4()), name, days))
    assert [title for _, title, _ in ask('when is the next dentist')] == ['Dentist soon', 'Dentist later', 'Dentist old']
    left = datetime.fromisoformat(soon[0]['at'].replace('Z', '+00:00')) - datetime.now(timezone.utc)
    assert len(soon) == 1 and timedelta(0) < left <= timedelta(days=7)


def test_a_day_with_nothing_due_shows_what_comes_next(db_app):
    _, client, db = db_app
    assert client.get('/api/workspace/today').json['coming'] is None
    now = datetime.now(timezone.utc)
    far, near = [client.post('/api/tasks', json={'title': title, 'due_at': (now + timedelta(days=days)).isoformat()}).json['task'] for title, days in (('Far', 9), ('Near', 4))]
    other = insert(db, "INSERT INTO tasks(user_id,title,due_at,created_at,updated_at) VALUES(2,'Not mine',%s,NOW(),NOW()) RETURNING id", (now + timedelta(days=3),))
    data = client.get('/api/workspace/today').json
    assert data['tasks'] == [] and data['coming']['id'] == near['id'] not in (far['id'], other['id'])
    client.post('/api/tasks', json={'title': 'Any day'})
    data = client.get('/api/workspace/today').json
    # What falls due this week leads, and what can wait stands after it.
    assert data['coming']['id'] == near['id'] and data['tasks'][0]['title'] == 'Any day'
    client.post('/api/tasks', json={'title': 'Now please', 'priority': 'high'})
    data = client.get('/api/workspace/today').json
    assert data['coming'] is None and data['tasks'][0]['title'] == 'Now please'


def test_an_exam_written_as_work_is_offered_a_plan(db_app):
    _, client, db = db_app
    now = datetime.now(timezone.utc)
    client.post('/api/tasks', json={'title': 'Maths ni exam', 'due_at': (now + timedelta(days=12)).isoformat()})
    client.post('/api/tasks', json={'title': 'Exam form', 'due_at': (now + timedelta(days=6)).isoformat()})
    client.post('/api/tasks', json={'title': 'Physics exam', 'due_at': (now + timedelta(days=1)).isoformat()})
    seen = lambda: [item for item in client.get('/api/workspace/today').json['noticed'] if item['kind'] == 'exam']
    got = seen()
    assert len(got) == 1 and got[0]['title'] == 'Maths ni exam' and got[0]['count'] in (11, 12, 13)
    insert(db, "INSERT INTO exam_plans(user_id,client_id,title,exam_date,timezone,daily_minutes,topics) VALUES(1,%s,'Maths',%s,'UTC',30,'[]')", (str(uuid.uuid4()), got[0]['id']))
    assert seen() == []
