-- Atlas seed: one school (Tabor College), admin user created via app; school events, dining, deals, campus locations
INSERT INTO schools (id, name, address, latitude, longitude) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Tabor College', '400 S. Jefferson, Hillsboro, KS 67063', 38.3522, -97.2044)
ON CONFLICT DO NOTHING;

-- Campus locations for Tabor College (numbers 1-64 from map legend; pos_x_percent, pos_y_percent are approximate for overlay)
-- We only insert a subset with names; full 64 can be added. pos_* are 0-100 for pin placement on map image.
INSERT INTO campus_locations (school_id, number, name, location_type, is_storm_shelter, is_emergency_shelter, pos_x_percent, pos_y_percent) VALUES
  ('a0000000-0000-0000-0000-000000000001', 12, 'Adrienne''s Coffee Shop', 'dining', false, false, 35, 42),
  ('a0000000-0000-0000-0000-000000000001', 13, 'Athletic Center & Locker Room', 'athletic', true, false, 72, 35),
  ('a0000000-0000-0000-0000-000000000001', 14, 'Bluejay Baseball Field', 'athletic', false, false, 78, 28),
  ('a0000000-0000-0000-0000-000000000001', 17, 'Campus Recreation Center (CRC)', 'athletic', false, false, 45, 38),
  ('a0000000-0000-0000-0000-000000000001', 22, 'Courtside Grill', 'dining', false, false, 48, 40),
  ('a0000000-0000-0000-0000-000000000001', 30, 'H. W. Lohrenz Building (LOHR)', 'academic', false, false, 28, 45),
  ('a0000000-0000-0000-0000-000000000001', 33, 'Historic Church', 'other', true, false, 42, 50),
  ('a0000000-0000-0000-0000-000000000001', 35, 'Java Jays', 'dining', false, false, 38, 44),
  ('a0000000-0000-0000-0000-000000000001', 41, 'Library (LIBR)', 'academic', false, false, 32, 48),
  ('a0000000-0000-0000-0000-000000000001', 54, 'Shari Flaming Welcome Center (SFWC)', 'admin', false, true, 40, 52),
  ('a0000000-0000-0000-0000-000000000001', 55, 'Solomon L. Loewen Natural Science Center (SLL)', 'academic', false, false, 30, 50),
  ('a0000000-0000-0000-0000-000000000001', 58, 'Student Center, Gymnasium & Cafeteria (STCR)', 'dining', true, false, 44, 46)
ON CONFLICT (school_id, number) DO NOTHING;

-- Sample school feed events (admin-managed)
INSERT INTO events (school_id, group_id, created_by, title, start_at, end_at, category, source, location) VALUES
  ('a0000000-0000-0000-0000-000000000001', NULL, NULL, 'Homecoming Game', NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days' + INTERVAL '3 hours', 'school_events', 'school_feed', 'Joel H. Wiens Stadium'),
  ('a0000000-0000-0000-0000-000000000001', NULL, NULL, 'Fall Assembly', NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days' + INTERVAL '1 hour', 'school_events', 'school_feed', 'Student Center'),
  ('a0000000-0000-0000-0000-000000000001', NULL, NULL, 'Intramural Sign-up', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days' + INTERVAL '2 hours', 'sports', 'school_feed', 'CRC');

-- Dining menu sample
INSERT INTO dining_menus (school_id, date, meal_period, items) VALUES
  ('a0000000-0000-0000-0000-000000000001', CURRENT_DATE, 'breakfast', '["Scrambled Eggs","Bacon","Oatmeal","Fruit"]'),
  ('a0000000-0000-0000-0000-000000000001', CURRENT_DATE, 'lunch', '["Pizza","Salad Bar","Soup","Sandwiches"]'),
  ('a0000000-0000-0000-0000-000000000001', CURRENT_DATE, 'dinner', '["Grilled Chicken","Rice","Vegetables","Dessert"]')
ON CONFLICT (school_id, date, meal_period) DO UPDATE SET items = EXCLUDED.items;

-- Coupon deals (national + local)
INSERT INTO coupon_deals (business_name, offer_text, category, is_local, expires_at, code, address) VALUES
  ('Pizza Hut', '15% off any order', 'food', false, CURRENT_DATE + 30, 'ATLAS15', NULL),
  ('Sonic', 'Free medium drink with purchase', 'food', false, CURRENT_DATE + 14, 'ATLASDRINK', NULL),
  ('Courtside Grill', '$2 off lunch combo', 'food', true, CURRENT_DATE + 7, 'TABOR2', 'Campus'),
  ('Java Jays', 'Buy one get one 50% off coffee', 'food', true, CURRENT_DATE + 7, 'JAVA50', 'Campus');
