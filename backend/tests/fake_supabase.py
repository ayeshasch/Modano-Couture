"""A stand-in for Supabase Storage, answering the way its documentation describes."""

from __future__ import annotations

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse

KEY = "sb_secret_for_tests_only"
app = FastAPI()
files: dict[str, tuple[bytes, str]] = {}
buckets: dict[str, dict] = {}


def _missing() -> JSONResponse:
    return JSONResponse(
        {"statusCode": "404", "error": "not_found", "message": "Object not found"}, 400
    )


@app.middleware("http")
async def _only_with_key(request: Request, call_next):
    if request.headers.get("apikey") != KEY:
        return JSONResponse({"message": "Invalid API key"}, 401)
    return await call_next(request)


@app.get("/storage/v1/bucket/{name}")
def read_bucket(name: str):
    return buckets.get(name) or _missing()


@app.post("/storage/v1/bucket")
async def create_bucket(request: Request):
    body = await request.json()
    buckets[body["id"]] = body
    return {"name": body["id"]}


@app.post("/storage/v1/object/list/{bucket}")
async def list_objects(bucket: str, request: Request):
    body = await request.json()
    start = f"{bucket}/{body['prefix']}/"
    found: dict[str, str | None] = {}
    for path in files:
        if path.startswith(start):
            name, deeper, _ = path[len(start):].partition("/")
            found[name] = None if deeper else path
    names = sorted(found)[body["offset"]: body["offset"] + body["limit"]]
    return [{"name": name, "id": found[name]} for name in names]


@app.post("/storage/v1/object/{path:path}")
async def upload(path: str, request: Request):
    files[path] = (await request.body(), request.headers["content-type"])
    return {"Key": path}


@app.get("/storage/v1/object/{path:path}")
def download(path: str):
    if path not in files:
        return _missing()
    return Response(files[path][0], media_type=files[path][1])


@app.delete("/storage/v1/object/{bucket}")
async def remove(bucket: str, request: Request):
    wanted = (await request.json())["prefixes"]
    return [{"name": name} for name in wanted if files.pop(f"{bucket}/{name}", None)]
