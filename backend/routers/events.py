from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from db import (
    uuid4_str,
    table_select_one,
    table_select_all,
    table_insert,
    table_update,
    table_delete,
    events_get_my_personal_and_group,
    events_get_school_feed,
)
from auth_jwt import require_user_id

router = APIRouter()

class CreateEventBody(BaseModel):
    title: str
    start_at: str
    end_at: str
    category: str
    location: str | None = None
    description: str | None = None
    group_id: str | None = None
    school_id: str | None = None
    source: str = "personal"
    location_id: int | None = None

class UpdateEventBody(BaseModel):
    title: str | None = None
    start_at: str | None = None
    end_at: str | None = None
    category: str | None = None
    location: str | None = None
    description: str | None = None

CATEGORIES = ["classes", "school_events", "sports", "group", "personal", "dining"]


@router.get("/school/{school_id}")
def get_school_events(
    school_id: str,
    start: str = Query(None),
    end: str = Query(None),
    user_id: str = Depends(require_user_id),
):
    """School feed events (JWT required)."""
    data = events_get_school_feed(school_id)
    if start:
        data = [e for e in data if e.get("start_at") and e["start_at"] >= start]
    if end:
        data = [e for e in data if e.get("end_at") and e["end_at"] <= end]
    return data


@router.get("/my")
def get_my_events(
    user_id: str = Depends(require_user_id),
    school_id: str = Query(None),
    start: str = Query(None),
    end: str = Query(None),
):
    group_rows = table_select_all("group_members", user_id=user_id)
    group_ids = [r["group_id"] for r in group_rows]
    data = events_get_my_personal_and_group(user_id, group_ids)
    if school_id:
        school_feed = events_get_school_feed(school_id)
        for e in school_feed:
            if e not in data:
                data.append(e)
    seen = set()
    unique = []
    for e in data:
        if e["id"] not in seen:
            seen.add(e["id"])
            unique.append(e)
    if start:
        unique = [e for e in unique if e.get("start_at") and e["start_at"] >= start]
    if end:
        unique = [e for e in unique if e.get("end_at") and e["end_at"] <= end]
    unique.sort(key=lambda e: e.get("start_at") or "")
    return unique


@router.post("/")
def create_event(body: CreateEventBody, created_by: str = Depends(require_user_id)):
    if body.category not in CATEGORIES:
        raise HTTPException(400, "invalid category")
    eid = uuid4_str()
    table_insert(
        "events",
        {
            "id": eid,
            "title": body.title,
            "start_at": body.start_at,
            "end_at": body.end_at,
            "category": body.category,
            "location": body.location,
            "description": body.description,
            "group_id": body.group_id,
            "school_id": body.school_id,
            "source": body.source,
            "created_by": created_by,
            "location_id": body.location_id,
        },
    )
    return table_select_one("events", id=eid)


@router.patch("/{event_id}")
def update_event(event_id: str, body: UpdateEventBody, user_id: str = Depends(require_user_id)):
    from datetime import datetime, timezone
    payload = body.model_dump(exclude_none=True)
    if body.category and body.category not in CATEGORIES:
        raise HTTPException(400, "invalid category")
    if payload:
        payload["updated_at"] = datetime.now(timezone.utc).isoformat()
        table_update("events", event_id, payload)
    row = table_select_one("events", id=event_id)
    if not row:
        raise HTTPException(404, "Event not found")
    return row


@router.delete("/{event_id}")
def delete_event(event_id: str, user_id: str = Depends(require_user_id)):
    table_delete("events", event_id)
    return {"ok": True}
