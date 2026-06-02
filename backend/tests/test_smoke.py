"""CI smoke tests — no Supabase required."""
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

REQUIRED_PATH_PREFIXES = (
    "/auth",
    "/events",
    "/groups",
    "/deals",
    "/dining",
    "/map",
    "/schools",
    "/profile",
)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_root():
    response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body.get("health") == "/health"
    assert body.get("docs") == "/docs"


def test_openapi_includes_routers():
    response = client.get("/openapi.json")
    assert response.status_code == 200
    paths = response.json().get("paths", {})
    path_keys = "".join(paths.keys())
    for prefix in REQUIRED_PATH_PREFIXES:
        assert prefix in path_keys, f"missing routes for {prefix}"


def test_security_headers():
    response = client.get("/health")
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("X-Frame-Options") == "DENY"
    assert response.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
