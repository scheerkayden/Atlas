from fastapi import APIRouter, Depends
from db import table_select_one, table_select_all
from auth_jwt import require_user_id

router = APIRouter()

@router.get("/locations/school/{school_id}")
def get_campus_locations(school_id: str, user_id: str = Depends(require_user_id)):
    rows = table_select_all("campus_locations", school_id=school_id)
    rows.sort(key=lambda r: r.get("number") or 0)
    out = []
    for r in rows:
        d = dict(r)
        d["is_storm_shelter"] = bool(d.get("is_storm_shelter"))
        d["is_emergency_shelter"] = bool(d.get("is_emergency_shelter"))
        out.append(d)
    return out

@router.get("/locations/{location_id}")
def get_location(location_id: int, user_id: str = Depends(require_user_id)):
    row = table_select_one("campus_locations", id=location_id)
    if not row:
        return {}
    d = dict(row)
    d["is_storm_shelter"] = bool(d.get("is_storm_shelter"))
    d["is_emergency_shelter"] = bool(d.get("is_emergency_shelter"))
    return d
