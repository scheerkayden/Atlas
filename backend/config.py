from pathlib import Path
from pydantic_settings import BaseSettings

# Default: atlas.db in the backend folder (legacy; used only if Supabase not configured)
_default_db = Path(__file__).resolve().parent / "atlas.db"

class Settings(BaseSettings):
    # Supabase (required for production)
    supabase_url: str = ""
    supabase_service_key: str = ""

    database_path: str = str(_default_db)

    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days

    # Admin login: second factor for school_admin (encrypted admin login)
    admin_secret: str = ""

    # Security: allowed origins for CORS (comma-separated; * for dev only)
    allowed_origins: str = "*"

    # Rate limit: auth attempts per minute per IP
    auth_rate_limit_per_minute: int = 10

    # Student email: comma-separated allowed domains for registration (e.g. school.edu). Empty = allow any.
    student_email_domains: str = ""

    class Config:
        env_file = ".env"

settings = Settings()

def use_supabase() -> bool:
    return bool(settings.supabase_url and settings.supabase_service_key)
