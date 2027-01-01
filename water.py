"""Glasses of water, counted under one habit. There is no goal here: for some hearts and kidneys less is right, and only a doctor knows."""
from datetime import datetime, timedelta, timezone

from flask import jsonify, request

import alerts

NAMED = r'\mwater\M|\mpaa?ni\M|પાણી|पानी'
# "Give the plants water" is care for something else.
OTHERS = r'\m(plants?|garden|trees?|birds?|cows?|dogs?|jha+d|chho?d|kunda|paudh\w*|balcony|terrace|lawn|field|farm|khetar|save|tank|tanki|bill)\M|\mwater (the|my|our|all)\M|ઝાડ|છોડ|કૂંડ|પક્ષી|ગાય|पौध|पेड़|गमल|पक्षी|गाय'
HABIT = "SELECT id,name FROM habits WHERE user_id=%s AND name ~* %s AND name !~* %s ORDER BY active DESC,id LIMIT 1"
MOST = 20


def drunk(cur, uid, today):
    """Today's glasses and those of the six days before it."""
    cur.execute('''SELECT e.entry_date AS day,e.times FROM habit_entries e WHERE e.habit_id=(SELECT id FROM (''' + HABIT + ''') AS one)
        AND e.entry_date BETWEEN %s AND %s ORDER BY e.entry_date DESC''', (uid, NAMED, OTHERS, today - timedelta(days=6), today))
    days = {row['day']: row['times'] for row in cur.fetchall()}
    return {'today': days.get(today, 0), 'days': [{'day': day.isoformat(), 'glasses': times} for day, times in days.items() if day != today]}


def register(app, b):
    @app.post('/api/water')
    def water():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        data = request.get_json(force=True, silent=True)
        glasses = data.get('glasses') if isinstance(data, dict) else None
        if type(glasses) is not int or not 1 <= abs(glasses) <= MOST:
            return jsonify(error='Write between 1 and 20 glasses.'), 400
        name = data.get('name')
        name = ' '.join(name.split())[:120] if isinstance(name, str) else ''
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                now = datetime.now(timezone.utc)
                today = now.astimezone(alerts.zone_of(cur, uid)).date()
                # Two glasses said at once wait for each other, so none is lost.
                cur.execute('SELECT 1 FROM users WHERE id=%s FOR UPDATE', (uid,))
                cur.execute(HABIT, (uid, NAMED, OTHERS))
                habit = cur.fetchone()
                if not habit and glasses > 0:
                    cur.execute("INSERT INTO habits(user_id,name,frequency,active,created_at,updated_at) VALUES(%s,%s,'daily',TRUE,%s,%s) RETURNING id", (uid, name or 'Water', now, now))
                    habit = cur.fetchone()
                before = 0
                if habit:
                    cur.execute('SELECT times FROM habit_entries WHERE habit_id=%s AND entry_date=%s', (habit['id'], today))
                    before = (cur.fetchone() or {}).get('times', 0)
                    after = before + glasses
                    if after > 99:
                        return jsonify(error='Write between 1 and 20 glasses.'), 400
                    if after > 0:
                        cur.execute('''INSERT INTO habit_entries(habit_id,user_id,entry_date,note,times,created_at) VALUES(%s,%s,%s,'',%s,%s)
                            ON CONFLICT (habit_id,entry_date) DO UPDATE SET times=EXCLUDED.times''', (habit['id'], uid, today, after, now))
                    else:
                        cur.execute('DELETE FROM habit_entries WHERE habit_id=%s AND entry_date=%s', (habit['id'], today))
            conn.commit()
            return jsonify(today=max(0, before + glasses))
        finally:
            conn.close()
