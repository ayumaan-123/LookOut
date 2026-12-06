import asyncio
from contextlib import suppress
from fastapi import FastAPI, APIRouter, Query
import httpx
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# One entry per collection: every field a route filters, sorts or dedupes on. Add the index in the same edit as the query.
INDEXES: dict[str, list[IndexModel]] = {
    "status_checks": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("timestamp", DESCENDING)], name="timestamp_desc"),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str


class TinyFishTestResponse(BaseModel):
    ok: bool
    status: int | None = None
    sampleTitle: str


TINYFISH_SEARCH_URL = "https://api.search.tinyfish.ai"
TINYFISH_TEST_QUERY = "NSP scholarship portal India"


def tinyfish_error_message(status: int) -> str:
    messages = {
        400: "TinyFish rejected the search request",
        401: "TinyFish API key is invalid or missing",
        402: "TinyFish credits are unavailable",
        403: "TinyFish denied the search request",
        429: "TinyFish rate limit exceeded",
    }
    if status >= 500:
        return "TinyFish service is unavailable"
    return messages.get(status, "TinyFish search request failed")


# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}


@api_router.get("/health")
async def lookout_health():
    key_present = bool(os.environ.get("TINYFISH_API_KEY"))
    return {
        "mode": "replay",
        "defaultMode": "replay",
        "tinyfishKeyPresent": key_present,
        "keyPresent": key_present,
        "lastRecording": None,
        "database": {"kind": "none", "engine": None},
        "limits": {
            "runPerMinute": 0,
            "recheckPerMinute": 0,
            "readPerMinute": 0,
            "sseConnectionsPerIp": 0,
        },
        "cache": {"entries": 0, "bytes": 0},
        "retention": {
            "days": 30,
            "lastPurgeAt": None,
            "lastRemoved": {"runs": 0},
            "lastError": None,
        },
        "lastRunAt": None,
    }


@api_router.get("/test-tinyfish", response_model=TinyFishTestResponse)
async def test_tinyfish() -> TinyFishTestResponse:
    api_key = os.environ.get("TINYFISH_API_KEY")
    if not api_key:
        return TinyFishTestResponse(
            ok=False,
            status=None,
            sampleTitle="TINYFISH_API_KEY is not configured",
        )

    try:
        async with httpx.AsyncClient(timeout=10.0) as http_client:
            response = await http_client.get(
                TINYFISH_SEARCH_URL,
                params={"query": TINYFISH_TEST_QUERY},
                headers={"X-API-Key": api_key},
            )
    except (httpx.TimeoutException, httpx.RequestError):
        return TinyFishTestResponse(
            ok=False,
            status=None,
            sampleTitle="Unable to reach TinyFish",
        )

    if not response.is_success:
        return TinyFishTestResponse(
            ok=False,
            status=response.status_code,
            sampleTitle=tinyfish_error_message(response.status_code),
        )

    try:
        results = response.json().get("results", [])
        first_result = results[0]
        sample = first_result.get("title") or first_result.get("snippet")
        if not isinstance(sample, str) or not sample.strip():
            raise ValueError("Missing title and snippet")
    except (ValueError, TypeError, AttributeError, IndexError):
        return TinyFishTestResponse(
            ok=False,
            status=response.status_code,
            sampleTitle="TinyFish returned no usable search result",
        )

    return TinyFishTestResponse(
        ok=True,
        status=response.status_code,
        sampleTitle=sample.strip(),
    )

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks(limit: int = Query(20, ge=1, le=100)):
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).sort("timestamp", -1).limit(limit).to_list(limit)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())  # background: a big index build must not block boot

@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()  # stop a build still running before its client closes
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()