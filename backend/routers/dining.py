from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
import json
from db import uuid4_str, table_select_one, table_select_all, table_insert, table_update
from auth_jwt import require_user_id

router = APIRouter()

class UpsertDiningBody(BaseModel):
    school_id: str
    date: str
    meal_period: str
    items: list[str]

@router.get("/school/{school_id}")
def get_dining(school_id: str, date: str = Query(None), user_id: str = Depends(require_user_id)):
    if date:
        rows = table_select_all("dining_menus", school_id=school_id, date=date)
        rows.sort(key=lambda r: r.get("meal_period") or "")
    else:
        rows = table_select_all("dining_menus", school_id=school_id)
        rows.sort(key=lambda r: (r.get("date") or "", r.get("meal_period") or ""))
    out = []
    for r in rows:
        d = dict(r)
        if isinstance(d.get("items"), str):
            d["items"] = json.loads(d.get("items") or "[]")
        out.append(d)
    return out

@router.post("/")
def upsert_dining(body: UpsertDiningBody, user_id: str = Depends(require_user_id)):
    existing = table_select_one(
        "dining_menus",
        school_id=body.school_id,
        date=body.date,
        meal_period=body.meal_period,
    )
    if existing:
        table_update(
            "dining_menus",
            existing["id"],
            {"items": json.dumps(body.items)},
        )
        return table_select_one("dining_menus", id=existing["id"])
    did = uuid4_str()
    table_insert(
        "dining_menus",
        {
            "id": did,
            "school_id": body.school_id,
            "date": body.date,
            "meal_period": body.meal_period,
            "items": json.dumps(body.items),
        },
    )
    return table_select_one("dining_menus", id=did)
