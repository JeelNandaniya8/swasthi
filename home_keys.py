"""Keys for home: what the family would need to know if the person were not there to ask.
It is a page for finding things, not for opening them, so passwords and full numbers are refused.
The entries belong to the person who wrote them. No other account sees them and they are not given to the AI."""
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from functools import wraps
import re
import unicodedata

from flask import jsonify, request


KINDS = ('call', 'papers', 'bank', 'cover', 'owed', 'runs', 'accounts', 'letter')
LIMIT = 4000
AGES = timedelta(days=365)
SECRET = 'Leave out passwords, PINs and full numbers. The last four digits are enough to find the right one.'
PHONE = re.compile(r'(?<!\d)(?:\+?91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}(?!\d)')
# Long numbers are Aadhaar, card or account numbers, however they are spaced.
LONG = re.compile(r'\d(?:[ -]?\d){10,}')
ACCOUNT = re.compile(r'(?:\ba/?c\b|account|ખાતા|ખાતું|खाता|खाते)[^\n\d]{0,24}\d(?:[ -]?\d){8,}', re.I)
WORD = r'(?:\bpass ?words?\b|\bpasscode\b|\bm?pin\b(?! ?code)|\bcvv\b|\botp\b|પાસવર્ડ|પિન(?! ?કોડ)|पासवर्ड|पिन(?! ?कोड))'
# "The locker PIN is with Ba" is help. "PIN 4821" is the secret itself.
NAMED = re.compile(WORD + r'[^\n\w]{0,4}(?:(?:is|no|number|છે|નંબર|है|नंबर)[^\n\w]{0,4})?(?=[^\s,;.]*\d)[^\s,;]{3,}', re.I)


def plain_digits(text):
    return ''.join(str(unicodedata.decimal(c)) if unicodedata.decimal(c, None) is not None else c for c in text)


def secret(text):
    text = plain_digits(text)
    return bool(NAMED.search(text) or ACCOUNT.search(text) or LONG.search(PHONE.sub('phone', text)))


def clean(data):
    value = data.get('words')
    value = value.replace('\r\n', '\n').replace('\0', '').strip() if isinstance(value, str) else ''
    if not value:
        raise ValueError('Write what they would need to know.')
    if len(value) > LIMIT:
        raise ValueError('Keep one key under 4,000 characters.')
    if secret(value):
        raise ValueError(SECRET)
    return value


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

    def listed(cur, uid):
        cur.execute('SELECT kind,words,updated_at,checked_at FROM home_keys WHERE user_id=%s', (uid,))
        now = datetime.now(timezone.utc)
        rows = {row['kind']: row for row in cur.fetchall()}
        return [{'kind': kind, 'words': rows[kind]['words'], 'checked': rows[kind]['checked_at'].isoformat(), 'old': now - rows[kind]['checked_at'] >= AGES}
                for kind in KINDS if kind in rows]

    @app.get('/api/keys')
    @private
    def key_list(uid):
        with db() as (_, cur):
            return jsonify(keys=listed(cur, uid))

    @app.route('/api/keys/<kind>', methods=['PUT', 'DELETE'])
    @private
    def key_one(uid, kind):
        if kind not in KINDS:
            return jsonify(error='This is no longer on your list.'), 404
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM home_keys WHERE user_id=%s AND kind=%s', (uid, kind))
            else:
                data = request.get_json(silent=True)
                if not isinstance(data, dict):
                    raise ValueError('Check the details.')
                if data.get('still') is True:
                    # Nothing changed; the person only looked and said that it is still true.
                    cur.execute('UPDATE home_keys SET checked_at=NOW() WHERE user_id=%s AND kind=%s', (uid, kind))
                    if not cur.rowcount:
                        return jsonify(error='This is no longer on your list.'), 404
                else:
                    cur.execute('''INSERT INTO home_keys(user_id,kind,words) VALUES(%s,%s,%s)
                        ON CONFLICT(user_id,kind) DO UPDATE SET words=EXCLUDED.words,updated_at=NOW(),checked_at=NOW()''', (uid, kind, clean(data)))
            keys = listed(cur, uid)
            conn.commit()
        return jsonify(keys=keys)
