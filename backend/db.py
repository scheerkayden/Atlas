"""
Supabase database layer for Atlas. All data access goes through this module.
"""
import uuid
from config import settings

_supabase_client = None

def get_supabase():
    global _supabase_client
    if _supabase_client is None:
        if not settings.supabase_url or not settings.supabase_service_key:
            raise RuntimeError(
                "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY in .env"
            )
        from supabase import create_client
        _supabase_client = create_client(
            settings.supabase_url,
            settings.supabase_service_key,
        )
    return _supabase_client

def uuid4_str():
    return str(uuid.uuid4())

# ---- Generic helpers (return dict or list of dicts; Supabase returns .data) ----

def _one(res):
    data = res.data if hasattr(res, "data") else res
    if isinstance(data, list):
        return data[0] if data else None
    return data

def _list(res):
    data = res.data if hasattr(res, "data") else res
    return list(data) if data else []

def table_select_one(table: str, **filters):
    q = get_supabase().table(table).select("*")
    for k, v in filters.items():
        q = q.eq(k, v)
    return _one(q.limit(1).execute())

def table_select_all(table: str, order_by: str | None = None, **filters):
    q = get_supabase().table(table).select("*")
    for k, v in filters.items():
        q = q.eq(k, v)
    if order_by:
        q = q.order(order_by)
    return _list(q.execute())

def table_select_in(table: str, column: str, values: list, order_by: str | None = None):
    if not values:
        return []
    q = get_supabase().table(table).select("*").in_(column, values)
    if order_by:
        q = q.order(order_by)
    return _list(q.execute())

def table_insert(table: str, data: dict):
    res = get_supabase().table(table).insert(data).execute()
    return _one(res)

def table_update(table: str, id_value: str | int, data: dict, id_field: str = "id"):
    q = get_supabase().table(table).update(data).eq(id_field, id_value)
    res = q.execute()
    return _one(res) if res.data else None

def table_delete(table: str, id_value: str | int, id_field: str = "id"):
    get_supabase().table(table).delete().eq(id_field, id_value).execute()
    return None

def table_delete_many(table: str, **filters):
    q = get_supabase().table(table).delete()
    for k, v in filters.items():
        q = q.eq(k, v)
    q.execute()

# ---- Events: complex query (created_by = user OR group_id IN list) ----

def events_get_my_personal_and_group(user_id: str, group_ids: list):
    sb = get_supabase()
    if not group_ids:
        res = sb.table("events").select("*").eq("created_by", user_id).execute()
        return _list(res)
    # created_by = user_id OR group_id IN (group_ids)
    or_part = f"created_by.eq.{user_id},group_id.in.({','.join(group_ids)})"
    res = sb.table("events").select("*").or_(or_part).order("start_at").execute()
    return _list(res)

def events_get_school_feed(school_id: str):
    res = get_supabase().table("events").select("*").eq("school_id", school_id).eq("source", "school_feed").order("start_at").execute()
    return _list(res)

# ---- Backward compatibility: no-op init_schema (schema lives in Supabase) ----

def init_schema(conn=None):
    """No-op when using Supabase. Run supabase_schema.sql in Supabase Dashboard."""
    pass
