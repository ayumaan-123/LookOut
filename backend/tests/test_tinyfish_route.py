"""TinyFish route contract/security: one live check, isolated simulated failure coverage."""
import json
import os
from pathlib import Path
import sys
from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest
import requests
from dotenv import load_dotenv
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / "frontend/.env")
sys.path.insert(0, str(ROOT / "backend"))
import server

FIELDS = {"ok", "status", "sampleTitle"}
SENTINEL = "TEST_SECRET_DO_NOT_EXPOSE"


def assert_contract(data):
    assert set(data) == FIELDS
    assert isinstance(data["ok"], bool)
    assert data["status"] is None or isinstance(data["status"], int)
    assert isinstance(data["sampleTitle"], str)
    assert SENTINEL not in json.dumps(data), "Test secret appeared in response"


@pytest.fixture
def simulated_client(monkeypatch):
    monkeypatch.setenv("TINYFISH_API_KEY", SENTINEL)
    upstream = AsyncMock()
    manager = MagicMock()
    manager.__aenter__ = AsyncMock(return_value=upstream)
    manager.__aexit__ = AsyncMock(return_value=False)
    factory = MagicMock(return_value=manager)
    monkeypatch.setattr(server.httpx, "AsyncClient", factory)
    return TestClient(server.app), upstream, factory


def test_live_public_route():
    base_url = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
    response = requests.get(f"{base_url}/api/test-tinyfish", timeout=25)
    assert response.status_code == 200
    data = response.json()
    assert_contract(data)
    key = os.environ.get("TINYFISH_API_KEY")
    assert not key or key not in response.text, "Backend secret leaked"
    if data["ok"]:
        assert 200 <= data["status"] < 300
        assert data["sampleTitle"].strip()
    else:
        assert data["sampleTitle"] in {
            "TINYFISH_API_KEY is not configured", "Unable to reach TinyFish",
            "TinyFish rejected the search request", "TinyFish API key is invalid or missing",
            "TinyFish credits are unavailable", "TinyFish denied the search request",
            "TinyFish rate limit exceeded", "TinyFish service is unavailable",
            "TinyFish search request failed", "TinyFish returned no usable search result",
        }
    print("LIVE_JSON=" + json.dumps(data))


def test_missing_key_no_request(simulated_client, monkeypatch):
    client, upstream, factory = simulated_client
    monkeypatch.delenv("TINYFISH_API_KEY", raising=False)
    response = client.get("/api/test-tinyfish")
    assert response.status_code == 200
    assert response.json() == {
        "ok": False, "status": None,
        "sampleTitle": "TINYFISH_API_KEY is not configured",
    }
    factory.assert_not_called()


def test_one_search_get_and_title(simulated_client):
    client, upstream, factory = simulated_client
    upstream.get.return_value = httpx.Response(200, json={
        "results": [{"title": "  TEST_Title  "}, {"title": "Second"}]
    })
    response = client.get("/api/test-tinyfish")
    assert response.status_code == 200
    assert response.json() == {"ok": True, "status": 200, "sampleTitle": "TEST_Title"}
    upstream.get.assert_awaited_once_with(
        "https://api.search.tinyfish.ai",
        params={"query": "NSP scholarship portal India"},
        headers={"X-API-Key": SENTINEL},
    )
    factory.assert_called_once_with(timeout=10.0)
    assert len(upstream.method_calls) == 1


@pytest.mark.parametrize("error_type", [httpx.ReadTimeout, httpx.ConnectError])
def test_transport_errors_sanitized(simulated_client, error_type):
    client, upstream, _ = simulated_client
    upstream.get.side_effect = error_type(SENTINEL)
    response = client.get("/api/test-tinyfish")
    assert response.status_code == 200
    data = response.json()
    assert_contract(data)
    assert data == {"ok": False, "status": None, "sampleTitle": "Unable to reach TinyFish"}
    upstream.get.assert_awaited_once()


@pytest.mark.parametrize("status", [400, 401, 402, 403, 429, 500, 302])
def test_upstream_errors_sanitized(simulated_client, status):
    client, upstream, _ = simulated_client
    upstream.get.return_value = httpx.Response(status, text=SENTINEL)
    response = client.get("/api/test-tinyfish")
    assert response.status_code == 200
    data = response.json()
    assert_contract(data)
    assert data == {"ok": False, "status": status, "sampleTitle": server.tinyfish_error_message(status)}
    upstream.get.assert_awaited_once()


@pytest.mark.parametrize("body", [b"invalid json", b"[]", b'{"results": []}', b'{"results": [null]}', b'{"results": [{"title": 42}]}'])
def test_malformed_success_sanitized(simulated_client, body):
    client, upstream, _ = simulated_client
    upstream.get.return_value = httpx.Response(200, content=body)
    response = client.get("/api/test-tinyfish")
    assert response.status_code == 200
    data = response.json()
    assert_contract(data)
    assert data == {"ok": False, "status": 200, "sampleTitle": "TinyFish returned no usable search result"}


def test_frontend_contains_no_backend_key():
    key = os.environ.get("TINYFISH_API_KEY")
    assert key, "Backend secret must be configured for leak scan"
    files = [ROOT / "frontend/.env"]
    for directory in (ROOT / "frontend/src", ROOT / "frontend/public", ROOT / "frontend/build", ROOT / "frontend/dist"):
        if directory.exists():
            files.extend(path for path in directory.rglob("*") if path.is_file())
    for path in files:
        content = path.read_bytes()
        assert key.encode() not in content, "Backend secret found in frontend file"
        assert b"TINYFISH_API_KEY" not in content, "Backend key variable found in frontend file"