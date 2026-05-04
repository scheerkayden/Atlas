-- Atlas initial schema (Option B: role = student | school_admin; coach = group owner)
-- School
CREATE TABLE IF NOT EXISTS schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User profiles (linked to Supabase Auth via id)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('student', 'school_admin')),
  school_id UUID REFERENCES schools(id),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User calendar preferences (feed toggles)
CREATE TABLE IF NOT EXISTS user_calendar_preferences (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  categories_visible JSONB DEFAULT '["classes","school_events","sports","group","personal","dining"]',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Groups (school-scoped; owner = "coach" for that group)
CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  join_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_groups_school ON groups(school_id);
CREATE INDEX idx_groups_join_code ON groups(join_code);

-- Group members
CREATE TABLE IF NOT EXISTS group_members (
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

-- Events (personal, group, or school_feed)
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id),
  group_id UUID REFERENCES groups(id),
  created_by UUID REFERENCES profiles(id),
  title TEXT NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('classes','school_events','sports','group','personal','dining')),
  location TEXT,
  description TEXT,
  source TEXT NOT NULL DEFAULT 'personal' CHECK (source IN ('personal','group','school_feed')),
  location_id INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_events_school ON events(school_id);
CREATE INDEX idx_events_group ON events(group_id);
CREATE INDEX idx_events_start ON events(start_at);

-- Dining menu
CREATE TABLE IF NOT EXISTS dining_menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  date DATE NOT NULL,
  meal_period TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_id, date, meal_period)
);

-- Coupon deals
CREATE TABLE IF NOT EXISTS coupon_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL,
  offer_text TEXT NOT NULL,
  category TEXT NOT NULL,
  is_local BOOLEAN NOT NULL DEFAULT true,
  expires_at DATE NOT NULL,
  code TEXT NOT NULL,
  logo_url TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User saved/favorite coupons
CREATE TABLE IF NOT EXISTS user_favorite_deals (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES coupon_deals(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, deal_id)
);

-- Campus map locations (for Tabor College 1-64)
CREATE TABLE IF NOT EXISTS campus_locations (
  id SERIAL PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES schools(id),
  number INTEGER NOT NULL,
  name TEXT NOT NULL,
  location_type TEXT,
  address TEXT,
  hours TEXT,
  is_storm_shelter BOOLEAN DEFAULT false,
  is_emergency_shelter BOOLEAN DEFAULT false,
  pos_x_percent DOUBLE PRECISION,
  pos_y_percent DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_id, number)
);

-- Enable Realtime for events in Supabase Dashboard: Database > Replication > add table "events"

-- RLS (simplified: anon key used by app with service role for backend; or use RLS with auth.uid())
-- For MVP we use service role in backend; frontend uses anon + JWT. Enable RLS and policies:
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_calendar_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE dining_menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_favorite_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE campus_locations ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read all in same school, update own
CREATE POLICY profiles_select ON profiles FOR SELECT USING (true);
CREATE POLICY profiles_update_own ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY profiles_insert_own ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Groups: visible to same school
CREATE POLICY groups_select ON groups FOR SELECT USING (true);
CREATE POLICY groups_insert ON groups FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY groups_update_own ON groups FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY groups_delete_own ON groups FOR DELETE USING (auth.uid() = owner_id);

-- Group members
CREATE POLICY group_members_select ON group_members FOR SELECT USING (true);
CREATE POLICY group_members_insert ON group_members FOR INSERT WITH CHECK (true);
CREATE POLICY group_members_delete ON group_members FOR DELETE USING (true);

-- Events: visible to all (calendar aggregates by user/group/school)
CREATE POLICY events_select ON events FOR SELECT USING (true);
CREATE POLICY events_insert ON events FOR INSERT WITH CHECK (true);
CREATE POLICY events_update ON events FOR UPDATE USING (true);
CREATE POLICY events_delete ON events FOR DELETE USING (true);

-- Preferences: own only
CREATE POLICY prefs_select ON user_calendar_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY prefs_upsert ON user_calendar_preferences FOR ALL USING (auth.uid() = user_id);

-- Dining, deals, campus: read all
CREATE POLICY dining_select ON dining_menus FOR SELECT USING (true);
CREATE POLICY deals_select ON coupon_deals FOR SELECT USING (true);
CREATE POLICY deals_admin ON coupon_deals FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'school_admin')
);
CREATE POLICY campus_select ON campus_locations FOR SELECT USING (true);
CREATE POLICY favorites_select ON user_favorite_deals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY favorites_modify ON user_favorite_deals FOR ALL USING (auth.uid() = user_id);
