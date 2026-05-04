"""Rate limiter for auth and other endpoints (industry-standard security)."""
from slowapi import Limiter
from slowapi.util import get_remote_address
from config import settings

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[f"{settings.auth_rate_limit_per_minute}/minute"],
)
