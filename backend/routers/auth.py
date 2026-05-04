import logging
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, EmailStr, field_validator
from db import (
    init_schema,
    uuid4_str,
    table_select_one,
    table_insert,
)
from auth_jwt import hash_password, verify_password, create_access_token, require_user_id
from config import settings
from limiter import limiter

router = APIRouter()
_AUTH_LIMIT = f"{settings.auth_rate_limit_per_minute}/minute"
logger = logging.getLogger(__name__)

# Rate limiting (industry standard): use slowapi in main and limit here via dependency or decorator
def _rate_limit_key(request: Request) -> str:
    return request.client.host if request.client else "unknown"

class RegisterBody(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    school_id: str
    role: str = "student"

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        v = (v or "").strip()
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v

class LoginBody(BaseModel):
    email: EmailStr
    password: str

class AdminLoginBody(BaseModel):
    email: EmailStr
    password: str
    admin_secret: str


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _allowed_student_email(email: str) -> bool:
    """If student_email_domains is set, email must be from one of those domains."""
    domains = settings.student_email_domains
    if not domains:
        return True
    allowed = [d.strip().lower() for d in domains.split(",") if d.strip()]
    if not allowed:
        return True
    return any(email.endswith("@" + d) for d in allowed)


@router.post("/register")
@limiter.limit(_AUTH_LIMIT)
def register(request: Request, body: RegisterBody):
    if body.role not in ("student", "school_admin"):
        raise HTTPException(400, "role must be student or school_admin")
    email = _normalize_email(body.email)
    if not _allowed_student_email(email):
        raise HTTPException(
            400,
            "Registration is only allowed with a student email from an approved domain",
        )
    password = (body.password or "").strip()
    if not password:
        raise HTTPException(400, "Password is required")
    init_schema()
    existing = table_select_one("users", email=email)
    if existing:
        raise HTTPException(400, "Email already registered")
    uid = uuid4_str()
    table_insert(
        "users",
        {
            "id": uid,
            "email": email,
            "password_hash": hash_password(password),
            "full_name": body.full_name,
            "school_id": body.school_id,
            "role": body.role,
        },
    )
    token = create_access_token({"sub": uid})
    return {"access_token": token, "token_type": "bearer", "user_id": uid, "email": email}


@router.post("/login")
@limiter.limit(_AUTH_LIMIT)
def login(request: Request, body: LoginBody):
    email = _normalize_email(body.email)
    password = (body.password or "").strip()
    row = table_select_one("users", email=email)
    user_found = row is not None
    password_ok = verify_password(password, row["password_hash"]) if row else False
    if not user_found:
        logger.warning("Login failed: no user with email (normalized) %s", email)
    elif not password_ok:
        logger.warning("Login failed: wrong password for user %s", email)
    if not row or not password_ok:
        raise HTTPException(401, "Invalid email or password")
    token = create_access_token({"sub": row["id"]})
    return {"access_token": token, "token_type": "bearer", "user_id": row["id"], "email": row["email"]}


@router.post("/admin/login")
@limiter.limit(_AUTH_LIMIT)
def admin_login(request: Request, body: AdminLoginBody):
    """Encrypted admin login: requires admin_secret (second factor) and valid school_admin credentials."""
    if not settings.admin_secret or body.admin_secret != settings.admin_secret:
        raise HTTPException(401, "Invalid admin credentials")
    email = _normalize_email(body.email)
    password = (body.password or "").strip()
    row = table_select_one("users", email=email)
    if not row:
        raise HTTPException(401, "Invalid email or password")
    if row.get("role") != "school_admin":
        raise HTTPException(403, "Admin access only")
    if not verify_password(password, row["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    token = create_access_token({"sub": row["id"], "role": "school_admin"})
    return {"access_token": token, "token_type": "bearer", "user_id": row["id"], "email": row["email"]}


@router.get("/me")
def me(user_id: str = Depends(require_user_id)):
    row = table_select_one("users", id=user_id)
    if not row:
        raise HTTPException(404, "User not found")
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row.get("full_name"),
        "role": row.get("role"),
        "school_id": row.get("school_id"),
        "avatar_url": row.get("avatar_url"),
    }
