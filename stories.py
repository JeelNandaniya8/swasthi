"""Stories: what the people someone loves have told them. A question to ask, and a place where the answer is kept.
They belong to the person who wrote them down. Nobody else sees them and they are not given to the AI."""
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import wraps

from flask import jsonify, request

import alerts
from moments import day_of
from money import client_id_of
from together import read_all

LIMIT = 5000
PAGE = 60


def text_of(value, size, empty, long):
    """Line breaks are part of how a story is told, so only the spaces around it go."""
    value = value.replace('\r\n', '\n').replace('\0', '').strip() if isinstance(value, str) else ''
    if not value and empty:
        raise ValueError(empty)
    if len(value) > size:
        raise ValueError(long)
    return value


def clean(data, today):
    who = ' '.join(text_of(data.get('who'), 400, 'Write who told you.', 'Write a name of up to 80 characters.').split())
    if len(who) > 80:
        raise ValueError('Write a name of up to 80 characters.')
    return (who, text_of(data.get('question'), 200, None, 'Keep the question under 200 characters.'),
            text_of(data.get('words'), 6000, 'Write what they told you.', 'Keep one story under 6,000 characters. The rest can be another one.'), day_of(data, today))


# A name changed in "Your people" changes here too.
COLUMNS = 's.id,s.person_id,COALESCE(p.name,s.who) AS who,s.question,s.words,s.day'
story_dict = lambda row: {**{key: row[key] for key in ('id', 'person_id', 'who', 'question', 'words')}, 'day': row['day'].isoformat()}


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
            except ValueError as error:
                return jsonify(error=str(error)), 400
        return wrapped

    def details(cur, uid):
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the details.')
        today = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
        who, question, words, day = clean(data, today)
        cur.execute('SELECT id FROM people WHERE user_id=%s AND lower(name)=lower(%s) ORDER BY id LIMIT 1', (uid, who))
        person = cur.fetchone()
        return data, (person['id'] if person else None, who, question, words, day)

    def one(cur, uid, story_id):
        cur.execute(f'SELECT {COLUMNS} FROM stories s LEFT JOIN people p ON p.id=s.person_id WHERE s.id=%s AND s.user_id=%s', (story_id, uid))
        return cur.fetchone()

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/stories', methods=['GET', 'POST'])
    @private
    def story_list(uid):
        if request.method == 'GET':
            after = request.args.get('after', type=int)
            with db() as (_, cur):
                rows, people = read_all(cur, [
                    # The next page starts where this one ends, so nothing is skipped or shown twice.
                    (f'''SELECT {COLUMNS} FROM stories s LEFT JOIN people p ON p.id=s.person_id WHERE s.user_id=%s
                        AND (%s::bigint IS NULL OR (s.day,s.id)<(SELECT day,id FROM stories WHERE id=%s AND user_id=%s)) ORDER BY s.day DESC,s.id DESC LIMIT %s''',
                     (uid, after, after, uid, PAGE + 1)),
                    # Whoever has been quiet longest is asked first. What they were already asked is not asked again.
                    ('''SELECT p.id,p.name,p.phone,ARRAY(SELECT s.question FROM stories s WHERE s.person_id=p.id AND s.question<>'')::text[] AS asked
                        FROM people p WHERE p.user_id=%s AND NOT p.paused
                        ORDER BY GREATEST(p.since,(SELECT MAX(talked_on) FROM person_talks t WHERE t.person_id=p.id)),p.id''', (uid,))])
            return jsonify(stories=[story_dict(row) for row in rows[:PAGE]], more=len(rows) > PAGE, people=people)
        with db() as (conn, cur):
            data, values = details(cur, uid)
            client_id = client_id_of(data)
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT id FROM stories WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM stories WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO stories(user_id,client_id,person_id,who,question,words,day) VALUES(%s,%s,%s,%s,%s,%s,%s) RETURNING id', (uid, client_id, *values))
                row = cur.fetchone()
            story = one(cur, uid, row['id'])
            conn.commit()
        return jsonify(story=story_dict(story)), 201

    @app.route('/api/stories/<int:story_id>', methods=['GET', 'PUT', 'DELETE'])
    @private
    def story_one(uid, story_id):
        with db() as (conn, cur):
            row = one(cur, uid, story_id)
            if not row:
                return missing()
            if request.method == 'DELETE':
                cur.execute('DELETE FROM stories WHERE id=%s AND user_id=%s', (story_id, uid))
            elif request.method == 'PUT':
                _, values = details(cur, uid)
                cur.execute('UPDATE stories SET person_id=%s,who=%s,question=%s,words=%s,day=%s,updated_at=NOW() WHERE id=%s AND user_id=%s', (*values, story_id, uid))
                row = one(cur, uid, story_id)
            conn.commit()
        return jsonify(story=story_dict(row))
