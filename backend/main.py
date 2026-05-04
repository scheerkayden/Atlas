from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler
from routers import auth, events, groups, deals, dining, map as map_router, schools, profile
from db import init_schema
from limiter import limiter

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_schema()  # No-op; schema is in Supabase (run supabase_schema.sql in Dashboard)
    yield

app = FastAPI(title="Atlas API", version="1.0.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Security: CORS from config (use specific origins in production)
from config import settings
_origins = [o.strip() for o in settings.allowed_origins.split(",") if o.strip()]
if "*" in _origins:
    _origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security headers (industry standard)
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response
app.add_middleware(SecurityHeadersMiddleware)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
# Apply rate limiting to auth routes (via decorators in auth router)
app.include_router(profile.router, prefix="/profile", tags=["profile"])
app.include_router(events.router, prefix="/events", tags=["events"])
app.include_router(groups.router, prefix="/groups", tags=["groups"])
app.include_router(deals.router, prefix="/deals", tags=["deals"])
app.include_router(dining.router, prefix="/dining", tags=["dining"])
app.include_router(map_router.router, prefix="/map", tags=["map"])
app.include_router(schools.router, prefix="/schools", tags=["schools"])

@app.get("/")
def root():
    return {
        "message": "Atlas API",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health():
    return {"status": "ok"}
