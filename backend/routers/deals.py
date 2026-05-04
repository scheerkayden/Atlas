from datetime import date
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from db import uuid4_str, table_select_one, table_select_all, table_insert, table_delete_many
from auth_jwt import require_user_id

router = APIRouter()

class CreateDealBody(BaseModel):
    business_name: str
    offer_text: str
    category: str
    is_local: bool = True
    expires_at: str
    code: str
    logo_url: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    address: str | None = None

@router.get("/")
def list_deals(
    category: str = Query(None),
    user_id: str = Depends(require_user_id),
):
    today = date.today().isoformat()
    # Supabase: get all non-expired deals (no built-in >= on column in simple select; we filter in code or use .gte)
    all_deals = table_select_all("coupon_deals")
    data = [d for d in all_deals if (d.get("expires_at") or "") >= today]
    data.sort(key=lambda d: d.get("expires_at") or "")
    for d in data:
        d["is_local"] = bool(d.get("is_local"))
    if category:
        data = [d for d in data if d.get("category") == category]
    fav_rows = table_select_all("user_favorite_deals", user_id=user_id)
    fav_ids = {r["deal_id"] for r in fav_rows}
    for d in data:
        d["is_favorite"] = d["id"] in fav_ids
    return data

@router.get("/favorites")
def favorites(user_id: str = Depends(require_user_id)):
    today = date.today().isoformat()
    fav_rows = table_select_all("user_favorite_deals", user_id=user_id)
    ids = [r["deal_id"] for r in fav_rows]
    if not ids:
        return []
    all_deals = table_select_all("coupon_deals")
    data = [d for d in all_deals if d["id"] in ids and (d.get("expires_at") or "") >= today]
    for d in data:
        d["is_favorite"] = True
    return data

@router.post("/{deal_id}/favorite")
def add_favorite(deal_id: str, user_id: str = Depends(require_user_id)):
    try:
        table_insert("user_favorite_deals", {"user_id": user_id, "deal_id": deal_id})
    except Exception:
        pass  # already exists
    return {"ok": True}

@router.delete("/{deal_id}/favorite")
def remove_favorite(deal_id: str, user_id: str = Depends(require_user_id)):
    table_delete_many("user_favorite_deals", user_id=user_id, deal_id=deal_id)
    return {"ok": True}

@router.post("/")
def create_deal(body: CreateDealBody, user_id: str = Depends(require_user_id)):
    did = uuid4_str()
    table_insert(
        "coupon_deals",
        {
            "id": did,
            "business_name": body.business_name,
            "offer_text": body.offer_text,
            "category": body.category,
            "is_local": 1 if body.is_local else 0,
            "expires_at": body.expires_at,
            "code": body.code,
            "logo_url": body.logo_url,
            "latitude": body.latitude,
            "longitude": body.longitude,
            "address": body.address,
        },
    )
    return table_select_one("coupon_deals", id=did)
