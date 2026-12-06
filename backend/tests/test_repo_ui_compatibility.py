"""UI-only replacement: public health contract, deferred endpoints and source parity."""
import os
from pathlib import Path

import pytest
import requests
from dotenv import load_dotenv

load_dotenv('/app/frontend/.env')
BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/')


def test_public_health_contract():
    response = requests.get(f'{BASE_URL}/api/health', timeout=20)
    assert response.status_code == 200
    health = response.json()
    assert health['mode'] == health['defaultMode'] == 'replay'
    assert isinstance(health['tinyfishKeyPresent'], bool)
    assert health['keyPresent'] == health['tinyfishKeyPresent']
    assert health['lastRecording'] is None
    assert health['database'] == {'kind': 'none', 'engine': None}
    assert set(health['limits']) == {'runPerMinute', 'recheckPerMinute', 'readPerMinute', 'sseConnectionsPerIp'}
    assert 'TINYFISH_API_KEY' not in response.text


@pytest.mark.parametrize('method,path', [('get', '/api/history'), ('get', '/api/runs'), ('post', '/api/runs')])
def test_deferred_routes_are_not_implemented(method, path):
    response = requests.request(method, f'{BASE_URL}{path}', timeout=20)
    assert response.status_code == 404
    assert response.json() == {'detail': 'Not Found'}


def test_reference_modules_transplanted():
    reference = Path('/tmp/lookout-ref/web/src')
    current = Path('/app/frontend/src')
    allowed = {'main.jsx', 'styles.css', 'city/Landmarks.jsx', 'offline/sw-template.js'}
    for source in reference.rglob('*'):
        if source.is_file() and str(source.relative_to(reference)) not in allowed:
            assert source.read_bytes() == (current / source.relative_to(reference)).read_bytes(), str(source)


def test_production_offline_shell_generated():
    sw = Path('/app/frontend/dist/sw.js').read_text()
    assert '__VERSION__' not in sw and '__SHELL__' not in sw
    assert '/index.html' in sw
    assert '/assets/index-' in sw


def test_backend_secret_not_in_public_assets_or_health():
    from dotenv import dotenv_values
    secret = dotenv_values('/app/backend/.env').get('TINYFISH_API_KEY')
    if not secret:
        pytest.skip('Backend key is not configured')
    for directory in ['src', 'public', 'dist']:
        for source in (Path('/app/frontend') / directory).rglob('*'):
            if source.is_file():
                assert secret.encode() not in source.read_bytes(), f'Secret exposed in {source}'
    health = requests.get(f'{BASE_URL}/api/health', timeout=20)
    assert secret not in health.text