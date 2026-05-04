-- Atlas schema for Supabase (PostgreSQL). Run in Supabase SQL Editor (Dashboard).

-- Schools (no FK deps)
CREATE TABLE IF NOT EXISTS schools (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT,
    latitude REAL,
    longitude REAL,
    created_at TIMESTAMPTZ DEFAULT (now())
);

-- Users (auth + profile; sync with Supabase Auth or use this as source of truth)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL CHECK (role IN ('student', 'school_admin')),
    school_id TEXT REFERENCES schools(id),
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT (now()),
    updated_at TIMESTAMPTZ DEFAULT (now())
);

CREATE TABLE IF NOT EXISTS user_calendar_preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    categories_visible TEXT NOT NULL DEFAULT '["classes","school_events","sports","group","personal","dining"]',
    updated_at TIMESTAMPTZ DEFAULT (now())
);

CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES schools(id),
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    join_code TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT (now()),
    updated_at TIMESTAMPTZ DEFAULT (now())
);
CREATE INDEX IF NOT EXISTS idx_groups_school ON groups(school_id);
CREATE INDEX IF NOT EXISTS idx_groups_join_code ON groups(join_code);

CREATE TABLE IF NOT EXISTS group_members (
    group_id TEXT REFERENCES groups(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT (now()),
    PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    school_id TEXT REFERENCES schools(id),
    group_id TEXT REFERENCES groups(id),
    created_by TEXT REFERENCES users(id),
    title TEXT NOT NULL,
    start_at TEXT NOT NULL,
    end_at TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('classes','school_events','sports','group','personal','dining')),
    location TEXT,
    description TEXT,
    source TEXT NOT NULL DEFAULT 'personal' CHECK (source IN ('personal','group','school_feed')),
    location_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT (now()),
    updated_at TIMESTAMPTZ DEFAULT (now())
);
CREATE INDEX IF NOT EXISTS idx_events_school ON events(school_id);
CREATE INDEX IF NOT EXISTS idx_events_group ON events(group_id);
CREATE INDEX IF NOT EXISTS idx_events_start ON events(start_at);

CREATE TABLE IF NOT EXISTS dining_menus (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES schools(id),
    date TEXT NOT NULL,
    meal_period TEXT NOT NULL,
    items TEXT NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ DEFAULT (now()),
    UNIQUE(school_id, date, meal_period)
);

CREATE TABLE IF NOT EXISTS coupon_deals (
    id TEXT PRIMARY KEY,
    business_name TEXT NOT NULL,
    offer_text TEXT NOT NULL,
    category TEXT NOT NULL,
    is_local INTEGER NOT NULL DEFAULT 1,
    expires_at TEXT NOT NULL,
    code TEXT NOT NULL,
    logo_url TEXT,
    latitude REAL,
    longitude REAL,
    address TEXT,
    created_at TIMESTAMPTZ DEFAULT (now()),
    updated_at TIMESTAMPTZ DEFAULT (now())
);

CREATE TABLE IF NOT EXISTS user_favorite_deals (
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    deal_id TEXT REFERENCES coupon_deals(id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ DEFAULT (now()),
    PRIMARY KEY (user_id, deal_id)
);

CREATE TABLE IF NOT EXISTS campus_locations (
    id BIGSERIAL PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES schools(id),
    number INTEGER NOT NULL,
    name TEXT NOT NULL,
    location_type TEXT,
    address TEXT,
    hours TEXT,
    is_storm_shelter INTEGER DEFAULT 0,
    is_emergency_shelter INTEGER DEFAULT 0,
    pos_x_percent REAL,
    pos_y_percent REAL,
    created_at TIMESTAMPTZ DEFAULT (now()),
    UNIQUE(school_id, number)
);

-- Seed default school (idempotent)
INSERT INTO schools (id, name, address, latitude, longitude)
VALUES ('a0000000-0000-0000-0000-000000000001', 'Tabor College', '400 S. Jefferson, Hillsboro, KS 67063', 38.3522, -97.2044)
ON CONFLICT (id) DO NOTHING;
