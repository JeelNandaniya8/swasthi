"""Swasthi on an Android phone: the address the app opens, the proof that both are ours, and today for the home screen.

The home screen reads with its own key. That key opens one short summary and nothing else, and it stops working when the
person changes the password or logs out everywhere. Money and medicine names never go to the home screen."""
from pathlib import Path

from flask import Response, g, jsonify, redirect, request, send_file
from itsdangerous import BadSignature, URLSafeTimedSerializer

PACKAGE = 'io.github.jeelnandaniya8.swasthi'
# The public fingerprint of the key the app is signed with. It is not a secret; the key itself is never in this project.
SIGNED_BY = ('61:00:86:6D:E6:D7:C0:E1:17:AB:E4:3C:15:C4:72:66:65:01:4D:81:DD:16:0D:54:D9:81:06:8A:C4:22:26:31',)
VERSION = '1.0'
FILES = Path(__file__).resolve().parent / 'downloads'
# What each device takes, and the name its size has on the page.
KINDS = {'Swasthi.apk': ('SIZE', 'application/vnd.android.package-archive'), 'Swasthi-Setup.exe': ('SIZE_WINDOWS', 'application/vnd.microsoft.portable-executable'),
         'Swasthi.dmg': ('SIZE_MAC', 'application/x-apple-diskimage'), 'Swasthi.deb': ('SIZE_LINUX', 'application/vnd.debian.binary-package'),
         'Swasthi.rpm': ('SIZE_FEDORA', 'application/x-rpm')}
KEPT_FOR = 400 * 24 * 60 * 60


def short(day, profile):
    """Only what a home screen needs: no amounts, no notes, no ids."""
    call = next((p for p in day['people'] if p['birthday'] or p['due']), None)
    bill = next((item for item in day['bills'] if item['days'] <= 2), None)
    return {'language': profile['language'] or 'en', 'zone': profile['workspace_timezone'],
            'items': [{'kind': item['kind'], 'title': item['title'][:80], 'at': item['at']} for item in day['day']],
            'bill': bill and {'title': bill['title'][:80], 'days': bill['days']},
            'person': call and {'name': call['name'][:80], 'birthday': call['birthday']}}


def register(app, b):
    def sealed():
        return URLSafeTimedSerializer(app.secret_key, salt='swasthi-home-screen')

    @app.get('/.well-known/assetlinks.json')
    def same_owner():
        return jsonify([{'relation': ['delegate_permission/common.handle_all_urls'], 'target': {
            'namespace': 'android_app', 'package_name': PACKAGE, 'sha256_cert_fingerprints': list(SIGNED_BY)}}])

    @app.get('/app')
    def phone_page():
        language = request.args.get('lang')
        page = b['public_file_response']('get.html').get_data(as_text=True)
        sizes = [(name, f'{(FILES / file).stat().st_size / 1e6:.1f}') for file, (name, _) in KINDS.items()]
        for name, value in (('LANG', language if language in ('gu', 'hi') else 'en'), ('VERSION', VERSION), *sizes):
            page = page.replace('{{' + name + '}}', value)
        return Response(page, mimetype='text/html')

    @app.get('/download/<name>')
    def app_file(name):
        if name not in KINDS:
            return jsonify(error='There is no such file here.'), 404
        return send_file(FILES / name, mimetype=KINDS[name][1], as_attachment=True, download_name=name, max_age=300)

    @app.get('/open')
    def opened_by_app():
        """Words the phone heard stay after the # of the address. They never reach this server on the way in."""
        return redirect('/dashboard?in=app', code=302)

    @app.post('/api/phone/key')
    def give_key():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.'), 401
        response = jsonify(key=sealed().dumps([uid, b['session']['session_version']]))
        response.headers['Cache-Control'] = 'no-store'
        return response

    @app.get('/api/phone/day')
    def phone_day():
        scheme, _, key = (request.headers.get('Authorization') or '').partition(' ')
        try:
            uid, version = sealed().loads(key if scheme == 'Bearer' else '', max_age=KEPT_FOR)
        except (BadSignature, ValueError, TypeError):
            return jsonify(error='Open Swasthi once to show your day here.'), 401
        profile = b['user_at'](uid, version)
        if not profile:
            return jsonify(error='Open Swasthi once to show your day here.'), 401
        # From here on this request is that person, for this one answer only. No session is made.
        g.authenticated_user_id, g.authenticated_user_profile = uid, profile
        response = jsonify(short(app.view_functions['today']().get_json(), profile))
        response.headers['Cache-Control'] = 'no-store'
        return response
