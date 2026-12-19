insert into public.categories (slug, name, emoji, quiet_phrase, supports_online, supports_offline, sort_order) values
 ('chess','Chess','♟️','play chess', true, true, 1),
 ('ludo','Ludo','🎲','play ludo', true, true, 2),
 ('cricket','Cricket','🏏','play cricket', false, true, 3),
 ('walks','Walks','🚶','go for a walk', false, true, 4),
 ('coffee','Coffee','☕','get tea or coffee', false, true, 5),
 ('online-games','Online games','🎮','play online games', true, false, 6),
 ('board-games','Board games','🧩','play board games', true, true, 7),
 ('just-talking','Just talking','💬','just talk', true, true, 8)
-- Migration 0015 adds the rest and sets names and order; keep its values.
on conflict (slug) do nothing;

-- Approximate centre points. Edit names or add areas any time.
insert into public.areas (slug, name, lat, lng) values
 ('dhanmondi','Dhanmondi',23.7461,90.3742),
 ('mirpur','Mirpur',23.8223,90.3654),
 ('mohammadpur','Mohammadpur',23.7662,90.3589),
 ('gulshan','Gulshan',23.7925,90.4078),
 ('banani','Banani',23.7937,90.4066),
 ('uttara','Uttara',23.8759,90.3795),
 ('bashundhara','Bashundhara',23.8193,90.4526),
 ('motijheel','Motijheel',23.7330,90.4172),
 ('old-dhaka','Old Dhaka',23.7104,90.4074),
 ('badda','Badda',23.7806,90.4261);
