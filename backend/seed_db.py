"""
Seed Supabase database with Tabor College data. Run after backend is set up and supabase_schema.sql has been applied: python seed_db.py
"""
from datetime import date, timedelta
import json
from db import get_supabase, uuid4_str, table_select_one, table_insert

SCHOOL_ID = "a0000000-0000-0000-0000-000000000001"

def main():
    # Ensure default school exists (schema may have already inserted it)
    existing = table_select_one("schools", id=SCHOOL_ID)
    if not existing:
        table_insert("schools", {
            "id": SCHOOL_ID,
            "name": "Tabor College",
            "address": "400 S. Jefferson, Hillsboro, KS 67063",
            "latitude": 38.3522,
            "longitude": -97.2044,
        })

    # Campus locations (idempotent: skip if number already exists for school)
    locations = [
        (12, "Adrienne's Coffee Shop", "dining", 0, 0, 35, 42),
        (13, "Athletic Center & Locker Room", "athletic", 1, 0, 72, 35),
        (14, "Bluejay Baseball Field", "athletic", 0, 0, 78, 28),
        (17, "Campus Recreation Center (CRC)", "athletic", 0, 0, 45, 38),
        (22, "Courtside Grill", "dining", 0, 0, 48, 40),
        (30, "H. W. Lohrenz Building (LOHR)", "academic", 0, 0, 28, 45),
        (33, "Historic Church", "other", 1, 0, 42, 50),
        (35, "Java Jays", "dining", 0, 0, 38, 44),
        (41, "Library (LIBR)", "academic", 0, 0, 32, 48),
        (54, "Shari Flaming Welcome Center (SFWC)", "admin", 0, 1, 40, 52),
        (55, "Solomon L. Loewen Natural Science Center (SLL)", "academic", 0, 0, 30, 50),
        (58, "Student Center, Gymnasium & Cafeteria (STCR)", "dining", 1, 0, 44, 46),
    ]
    for num, name, ltype, storm, emerg, x, y in locations:
        existing_loc = table_select_one("campus_locations", school_id=SCHOOL_ID, number=num)
        if not existing_loc:
            table_insert("campus_locations", {
                "school_id": SCHOOL_ID,
                "number": num,
                "name": name,
                "location_type": ltype,
                "is_storm_shelter": storm,
                "is_emergency_shelter": emerg,
                "pos_x_percent": x,
                "pos_y_percent": y,
            })

    # School feed events
    now = date.today()
    events = [
        (now + timedelta(days=7), "Homecoming Game", "school_events", "Joel H. Wiens Stadium"),
        (now + timedelta(days=3), "Fall Assembly", "school_events", "Student Center"),
        (now + timedelta(days=2), "Intramural Sign-up", "sports", "CRC"),
    ]
    for d, title, cat, loc in events:
        eid = uuid4_str()
        start = f"{d}T18:00:00"
        end = f"{d}T21:00:00" if "Game" in title else f"{d}T19:00:00"
        table_insert("events", {
            "id": eid,
            "school_id": SCHOOL_ID,
            "title": title,
            "start_at": start,
            "end_at": end,
            "category": cat,
            "source": "school_feed",
            "location": loc,
        })

    # Dining
    today = now.isoformat()
    for meal, items in [
        ("breakfast", ["Scrambled Eggs", "Bacon", "Oatmeal", "Fruit"]),
        ("lunch", ["Pizza", "Salad Bar", "Soup", "Sandwiches"]),
        ("dinner", ["Grilled Chicken", "Rice", "Vegetables", "Dessert"]),
    ]:
        existing_d = table_select_one("dining_menus", school_id=SCHOOL_ID, date=today, meal_period=meal)
        if existing_d:
            from db import table_update
            table_update("dining_menus", existing_d["id"], {"items": json.dumps(items)})
        else:
            table_insert("dining_menus", {
                "id": uuid4_str(),
                "school_id": SCHOOL_ID,
                "date": today,
                "meal_period": meal,
                "items": json.dumps(items),
            })

    # Deals
    deals = [
        ("Pizza Hut", "15% off any order", "food", 0, (now + timedelta(days=30)).isoformat(), "ATLAS15", None),
        ("Sonic", "Free medium drink with purchase", "food", 0, (now + timedelta(days=14)).isoformat(), "ATLASDRINK", None),
        ("Courtside Grill", "$2 off lunch combo", "food", 1, (now + timedelta(days=7)).isoformat(), "TABOR2", "Campus"),
        ("Java Jays", "Buy one get one 50% off coffee", "food", 1, (now + timedelta(days=7)).isoformat(), "JAVA50", "Campus"),
    ]
    for biz, offer, cat, local, exp_at, code, addr in deals:
        table_insert("coupon_deals", {
            "id": uuid4_str(),
            "business_name": biz,
            "offer_text": offer,
            "category": cat,
            "is_local": local,
            "expires_at": exp_at,
            "code": code,
            "address": addr,
        })

    print("Seed complete.")


if __name__ == "__main__":
    main()
