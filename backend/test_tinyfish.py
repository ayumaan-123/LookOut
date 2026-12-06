from fastapi.testclient import TestClient
import httpx

import server


client = TestClient(server.app)


def test_missing_key_returns_safe_configuration_error(monkeypatch):
    monkeypatch.delenv("TINYFISH_API_KEY", raising=False)

    response = client.get("/api/test-tinyfish")

    assert response.status_code == 200
    assert response.json() == {
        "ok": False,
        "status": None,
        "sampleTitle": "TINYFISH_API_KEY is not configured",
    }


def test_search_returns_first_title_and_makes_one_request(monkeypatch):
    monkeypatch.setenv("TINYFISH_API_KEY", "test-secret")
    calls = []

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url, **kwargs):
            calls.append((url, kwargs))
            return httpx.Response(
                200,
                json={"results": [{"title": "National Scholarship Portal"}]},
            )

    monkeypatch.setattr(server.httpx, "AsyncClient", FakeAsyncClient)

    response = client.get("/api/test-tinyfish")

    assert response.json() == {
        "ok": True,
        "status": 200,
        "sampleTitle": "National Scholarship Portal",
    }
    assert len(calls) == 1
    assert calls[0] == (
        "https://api.search.tinyfish.ai",
        {
            "params": {"query": "NSP scholarship portal India"},
            "headers": {"X-API-Key": "test-secret"},
        },
    )


def test_upstream_error_is_sanitized(monkeypatch):
    monkeypatch.setenv("TINYFISH_API_KEY", "never-return-this")

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, *args, **kwargs):
            return httpx.Response(401, text="secret upstream details")

    monkeypatch.setattr(server.httpx, "AsyncClient", FakeAsyncClient)

    response = client.get("/api/test-tinyfish")

    assert response.json() == {
        "ok": False,
        "status": 401,
        "sampleTitle": "TinyFish API key is invalid or missing",
    }
    assert "never-return-this" not in response.text
    assert "secret upstream details" not in response.text