import json
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from db import table_select_one, table_insert, table_update
from auth_jwt import require_user_id

router = APIRouter()

class UpdateProfileBody(BaseModel):
    full_name: str | None = None
    avatar_url: str | None = None
    school_id: str | None = None

class PreferencesBody(BaseModel):
    categories_visible: list[str]

def _user_safe(row):
    if not row:
        return None
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row.get("full_name"),
        "role": row.get("role"),
        "school_id": row.get("school_id"),
        "avatar_url": row.get("avatar_url"),
    }

@router.get("/{user_id}")
def get_profile(user_id: str, current_user_id: str = Depends(require_user_id)):
    if user_id != current_user_id:
        raise HTTPException(403, "Can only view own profile")
    row = table_select_one("users", id=user_id)
    if not row:
        raise HTTPException(404, "Profile not found")
    return _user_safe(row)

@router.patch("/{user_id}")
def update_profile(user_id: str, body: UpdateProfileBody, current_user_id: str = Depends(require_user_id)):
    from datetime import datetime, timezone
    if user_id != current_user_id:
        raise HTTPException(403, "Can only update own profile")
    payload = body.model_dump(exclude_none=True)
    if not payload:
        return get_profile(user_id)
    payload["updated_at"] = datetime.now(timezone.utc).isoformat()
    table_update("users", user_id, payload)
    row = table_select_one("users", id=user_id)
    if not row:
        raise HTTPException(404, "Profile not found")
    return _user_safe(row)

@router.get("/{user_id}/preferences")
def get_preferences(user_id: str, current_user_id: str = Depends(require_user_id)):
    if user_id != current_user_id:
        raise HTTPException(403, "Can only view own preferences")
    row = table_select_one("user_calendar_preferences", user_id=user_id)
    if not row:
        return {"categories_visible": ["classes", "school_events", "sports", "group", "personal", "dining"]}
    cats = row.get("categories_visible")
    if isinstance(cats, str):
        cats = json.loads(cats)
    return {"categories_visible": cats}

@router.put("/{user_id}/preferences")
def update_preferences(user_id: str, body: PreferencesBody, current_user_id: str = Depends(require_user_id)):
    if user_id != current_user_id:
        raise HTTPException(403, "Can only update own preferences")
    if not body.categories_visible:
        raise HTTPException(400, "categories_visible required")
    # Upsert: insert or update
    existing = table_select_one("user_calendar_preferences", user_id=user_id)
    payload = {"user_id": user_id, "categories_visible": json.dumps(body.categories_visible)}
    if existing:
        table_update("user_calendar_preferences", user_id, {"categories_visible": json.dumps(body.categories_visible)}, id_field="user_id")
    else:
        table_insert("user_calendar_preferences", payload)
    return {"categories_visible": body.categories_visible}
