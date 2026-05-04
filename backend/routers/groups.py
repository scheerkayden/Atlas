import secrets
import string
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from db import uuid4_str, table_select_one, table_select_all, table_select_in, table_insert, table_delete_many
from auth_jwt import require_user_id

router = APIRouter()

def generate_join_code():
    return "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))

class CreateGroupBody(BaseModel):
    name: str
    category: str
    school_id: str

class JoinGroupBody(BaseModel):
    join_code: str

def _group_with_owner(group_id: str):
    g = table_select_one("groups", id=group_id)
    if not g:
        return None
    u = table_select_one("users", id=g["owner_id"]) if g.get("owner_id") else None
    g = dict(g)
    g["owner_name"] = u.get("full_name") if u else None
    g["owner_email"] = u.get("email") if u else None
    return g

@router.get("/school/{school_id}")
def list_groups(school_id: str, user_id: str = Depends(require_user_id)):
    rows = table_select_all("groups", school_id=school_id)
    out = []
    for r in rows:
        r = dict(r)
        u = table_select_one("users", id=r["owner_id"]) if r.get("owner_id") else None
        r["owner_name"] = u.get("full_name") if u else None
        out.append(r)
    return out

@router.post("/")
def create_group(body: CreateGroupBody, owner_id: str = Depends(require_user_id)):
    join_code = generate_join_code()
    while table_select_one("groups", join_code=join_code):
        join_code = generate_join_code()
    gid = uuid4_str()
    table_insert(
        "groups",
        {
            "id": gid,
            "name": body.name,
            "category": body.category,
            "school_id": body.school_id,
            "owner_id": owner_id,
            "join_code": join_code,
        },
    )
    table_insert("group_members", {"group_id": gid, "user_id": owner_id})
    return table_select_one("groups", id=gid)

@router.post("/join")
def join_group(body: JoinGroupBody, user_id: str = Depends(require_user_id)):
    code = body.join_code.upper().strip()
    group = table_select_one("groups", join_code=code)
    if not group:
        raise HTTPException(404, "Invalid join code")
    group = dict(group)
    existing = table_select_one("group_members", group_id=group["id"], user_id=user_id)
    if existing:
        return {"message": "Already a member", "group": group}
    table_insert("group_members", {"group_id": group["id"], "user_id": user_id})
    return {"message": "Joined", "group": group}

@router.delete("/{group_id}/leave")
def leave_group(group_id: str, user_id: str = Depends(require_user_id)):
    g = table_select_one("groups", id=group_id)
    if g and g.get("owner_id") == user_id:
        raise HTTPException(400, "Owner cannot leave; delete group or transfer ownership")
    table_delete_many("group_members", group_id=group_id, user_id=user_id)
    return {"ok": True}

@router.get("/my")
def my_groups(user_id: str = Depends(require_user_id)):
    rows = table_select_all("group_members", user_id=user_id)
    ids = [r["group_id"] for r in rows]
    if not ids:
        return []
    return table_select_in("groups", "id", ids)

@router.get("/{group_id}")
def get_group(group_id: str, user_id: str = Depends(require_user_id)):
    row = _group_with_owner(group_id)
    if not row:
        raise HTTPException(404, "Group not found")
    return row
