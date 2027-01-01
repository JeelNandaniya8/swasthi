"""Logging in to the computer app through the person's own browser.

The app keeps a secret and sends only its seal to the browser. The browser, where the person is already known, gives back a
code made for that seal. The code opens nothing without the secret, and is good for three minutes."""
import hashlib
import re

from flask import jsonify, request
from itsdangerous import BadSignature, URLSafeTimedSerializer

KEPT_FOR = 180


def register(app, b):
    def sealed():
        return URLSafeTimedSerializer(app.secret_key, salt='swasthi-computer')

    @app.get('/computer')
    def computer_page():
        return b['public_file_response']('computer.html')

    @app.post('/api/desk/code')
    def desk_code():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in again.'), 401
        data = request.get_json(silent=True)
        seal = data.get('seal') if isinstance(data, dict) else None
        if not isinstance(seal, str) or not re.fullmatch(r'[0-9a-f]{64}', seal):
            return jsonify(error='Start again from the Swasthi app on your computer.'), 400
        response = jsonify(code=sealed().dumps([uid, b['session']['session_version'], seal]))
        response.headers['Cache-Control'] = 'no-store'
        return response

    @app.post('/api/desk/enter')
    def desk_enter():
        data = request.get_json(silent=True)
        code, proof = (data.get('code'), data.get('proof')) if isinstance(data, dict) else (None, None)
        refused = jsonify(error='This took too long. Press the button once more.'), 401
        if not isinstance(code, str) or not isinstance(proof, str) or len(code) > 600 or len(proof) != 64:
            return refused
        try:
            uid, version, seal = sealed().loads(code, max_age=KEPT_FOR)
        except (BadSignature, ValueError, TypeError):
            return refused
        if seal != hashlib.sha256(proof.encode()).hexdigest() or not b['user_at'](uid, version):
            return refused
        b['start_user_session']({'id': uid, 'session_version': version}, True)
        return jsonify(ok=True)
