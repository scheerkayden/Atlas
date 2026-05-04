from fastapi import APIRouter, HTTPException
from db import table_select_one, table_select_all

router = APIRouter()

@router.get("/")
def list_schools():
    return table_select_all("schools")

@router.get("/{school_id}")
def get_school(school_id: str):
    row = table_select_one("schools", id=school_id)
    if not row:
        raise HTTPException(404, "School not found")
    return row
