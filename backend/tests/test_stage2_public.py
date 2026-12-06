"""Stage 2 public bridge security, SSE and scholarship workflow regression checks."""
import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse

import pytest
import requests
from dotenv import dotenv_values

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL') or dotenv_values('/app/frontend/.env')['REACT_APP_BACKEND_URL']

def api(method, path, **kwargs):
    return requests.request(method, BASE_URL.rstrip('/') + '/api' + path, timeout=35, **kwargs)

def test_health_headers():
    r = api('GET', '/health')
    assert r.status_code == 200
    assert r.json()['ok'] is True
    assert r.json()['db'] in ('sqlite', 'postgres')
    assert r.json()['mode'] in ('live', 'replay', 'mock')
    assert "default-src 'none'" in r.headers['Content-Security-Policy']
    assert r.headers['X-Content-Type-Options'] == 'nosniff'
    assert 'X-Powered-By' not in r.headers

def test_unconfigured_preview_origin_is_rejected():
    r=api('GET','/health',headers={'Origin':'https://TEST_unrelated.preview.emergentagent.com'})
    assert r.status_code==403, f'Unconfigured preview origin allowed: {r.status_code}'
    assert r.json()['error']=='Origin not allowed'

@pytest.mark.parametrize('payload,headers,status', [
    ({'mode':'invalid'}, {}, 400),
    ({'mode':'mock','profile':{'fullName':'TEST_Private_Name'}}, {}, 400),
    ({'mode':'mock'}, {'Origin':'https://unauthorized.example'}, 403),
    ({'mode':'mock','padding':'x'*17000}, {}, 413),
])
def test_invalid_requests(payload, headers, status):
    r = api('POST','/runs',json=payload,headers=headers)
    assert r.status_code == status
    assert isinstance(r.json()['error'],str)

@pytest.fixture(scope='module')
def completed_run():
    r = api('POST','/runs',json={'mode':'mock','speed':1,'profile':{'institution':'TEST_Stage2_Public','course':'B.Tech','state':'Maharashtra'}})
    assert r.status_code == 201, r.text
    run_id = r.json()['runId']
    Path('/app/test_reports/public_test_run.json').write_text(json.dumps({'runId':run_id}))
    paused = api('POST',f'/runs/{run_id}/control',json={'paused':True})
    assert paused.json()['control']['paused'] is True
    time.sleep(.2)
    c = api('GET',f'/runs/{run_id}/control').json()['control']
    assert c == {'paused':True,'speed':1}
    resumed = api('POST',f'/runs/{run_id}/control',json={'paused':False,'speed':4})
    assert resumed.json()['control'] == {'paused':False,'speed':4}
    stream = api('GET', f'/runs/{run_id}/stream')
    assert stream.status_code == 200
    events = [json.loads(line[6:]) for line in stream.text.splitlines() if line.startswith('data: ')]
    assert events[-1]['kind'] == 'run.complete'
    time.sleep(.3)
    yield run_id, events
    # No public DELETE route exists. Cleanup is restricted to this fixture's exact run id by the reviewer.

def test_sse_and_reconnect(completed_run):
    run_id, events = completed_run
    for event in events:
        assert all(k in event for k in ['agent','building','portal','status','message','findingsCount','timestamp'])
    assert {'Mayor Tara','Scout','Libby','Gita'} <= {e['agent'] for e in events}
    r = api('GET',f'/runs/{run_id}/stream',headers={'Last-Event-ID':'5'})
    assert r.text.splitlines()[0] == 'id: 6'

def test_persisted_history(completed_run):
    run_id, _ = completed_run
    assert run_id in [r['id'] for r in api('GET','/history').json()['runs']]
    detail = api('GET',f'/history/{run_id}').json()
    assert detail['status'] == 'complete'
    assert len(detail['plan']['items']) == 5
    for item in detail['plan']['items']:
        assert urlparse(item['sourceUrl']).scheme == 'https'
        assert item['lastVerified']
        assert item['deadline'] is None
    assert 'TEST_Private_Name' not in json.dumps(detail)
    assert all(f['value'] is None for kit in detail['kits'] for f in kit['fields'] if f['profileKey']=='fullName')

def test_rejudge_and_recheck(completed_run):
    run_id,_ = completed_run
    r = api('POST',f'/runs/{run_id}/re-judge',json={'profile':{'state':'Karnataka'}})
    assert r.status_code == 200
    assert next(i for i in r.json()['plan']['items'] if i['source']=='mahadbt')['fit']=='conditional'
    r = api('POST','/items/nsp-scholarships/re-check',json={})
    assert r.status_code == 200
    assert r.json()['opportunityId']=='nsp-scholarships'
    assert r.json()['status'] in ('verified','unverified')
    r = api('POST','/recheck',json={'items':[{'opportunityId':'TEST_blocked','title':'TEST_blocked','deadline':None,'source':'test','sourceUrl':'https://untrusted.example/'}]})
    assert r.status_code == 200
    assert r.json()['results'][0]['reason']=='Source host is not allowlisted'

@pytest.mark.parametrize('portal',['NSP','MahaDBT','Buddy4Study'])
def test_draft_packets(portal):
    r=api('POST','/draft-kits',json={'portal':portal,'profile':{'institution':'TEST_Stage2_Public'}})
    assert r.status_code==201
    kit=r.json()['kit']
    assert kit['portal']==portal
    assert next(f for f in kit['fields'] if f['profileKey']=='fullName')['value'] is None
    assert len(kit['documents'])==6

def test_delete_created_run_supported(completed_run):
    run_id,_=completed_run
    r=api('DELETE',f'/runs/{run_id}')
    assert r.status_code in (200,204), f'UI Delete this run calls unsupported endpoint: {r.status_code} {r.text}'