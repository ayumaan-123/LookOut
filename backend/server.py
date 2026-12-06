from contextlib import asynccontextmanager
from pathlib import Path
import asyncio
import os
import subprocess

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import Response, StreamingResponse


ROOT = Path(__file__).parent
NODE_PORT = 8002
NODE_URL = f"http://127.0.0.1:{NODE_PORT}"
HOP_HEADERS = {"connection", "content-length", "transfer-encoding", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailers", "upgrade"}
CLIENT_IP_HEADERS = {"cf-connecting-ip", "x-forwarded-for", "x-real-ip", "true-client-ip"}
TRUSTED_INTERNAL_HEADERS = {"x-lookout-origin-host"}


async def wait_for_node(process: subprocess.Popen) -> None:
    async with httpx.AsyncClient(timeout=0.5) as client:
        for _ in range(80):
            if process.poll() is not None:
                raise RuntimeError("Lookout API process exited during startup")
            try:
                response = await client.get(f"{NODE_URL}/api/health")
                if response.status_code == 200:
                    return
            except httpx.RequestError:
                pass
            await asyncio.sleep(0.1)
    raise RuntimeError("Lookout API process did not become ready")


@asynccontextmanager
async def lifespan(app: FastAPI):
    env = os.environ.copy()
    env["LOOKOUT_NODE_PORT"] = str(NODE_PORT)
    output = open("/tmp/lookout-node.out.log", "a", encoding="utf-8")
    errors = open("/tmp/lookout-node.err.log", "a", encoding="utf-8")
    process = subprocess.Popen(["node", "server.mjs"], cwd=ROOT, env=env, stdout=output, stderr=errors)
    await wait_for_node(process)
    app.state.node_process = process
    app.state.http = httpx.AsyncClient(timeout=None)
    try:
        yield
    finally:
        await app.state.http.aclose()
        process.terminate()
        try:
            process.wait(timeout=8)
        except subprocess.TimeoutExpired:
            process.kill()
        output.close()
        errors.close()


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.api_route("/{path:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"])
async def proxy(path: str, request: Request):
    body = await request.body()
    headers = {key: value for key, value in request.headers.items() if key.lower() not in HOP_HEADERS and key.lower() not in CLIENT_IP_HEADERS and key.lower() not in TRUSTED_INTERNAL_HEADERS and key.lower() != "host"}
    headers["x-lookout-origin-host"] = request.headers.get("host", "")
    upstream_request = app.state.http.build_request(request.method, f"{NODE_URL}/{path}", params=request.query_params, headers=headers, content=body)
    try:
        upstream = await app.state.http.send(upstream_request, stream=True)
    except httpx.RequestError:
        return Response(content='{"error":"API unavailable"}', status_code=503, media_type="application/json")
    response_headers = {key: value for key, value in upstream.headers.items() if key.lower() not in HOP_HEADERS}
    if upstream.headers.get("content-type", "").startswith("text/event-stream"):
        async def stream_body():
            try:
                async for chunk in upstream.aiter_raw():
                    yield chunk
            finally:
                await upstream.aclose()
        return StreamingResponse(stream_body(), status_code=upstream.status_code, headers=response_headers, media_type="text/event-stream")
    content = await upstream.aread()
    await upstream.aclose()
    return Response(content=content, status_code=upstream.status_code, headers=response_headers)