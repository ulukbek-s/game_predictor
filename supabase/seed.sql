-- Run in Supabase SQL editor after migration (as postgres role).
-- Then set your user as admin: update public.profiles set is_admin = true where id = auth.uid();

insert into public.tournaments (name, slug, description, sport, starts_at, ends_at, score_multiplier)
values
  ('Winter Clutch Series', 'winter-clutch', 'Cross-sport precision ladder with boosted multipliers.', 'mixed', now() - interval '2 days', now() + interval '30 days', 1.25),
  ('CS2 Reflex League', 'cs2-reflex', 'Gun round tempo + trade timing.', 'cs2', now() - interval '1 day', now() + interval '14 days', 1.4),
  ('PitchSense Premier', 'pitchsense', 'Football moment prediction.', 'football', now() - interval '3 days', now() + interval '21 days', 1.1)
on conflict (slug) do nothing;

insert into public.matches (tournament_id, home_team, away_team, sport, status, stream_url, match_clock_ms, home_score, away_score, started_at, metadata)
select t.id, 'Neon United', 'Pulse City FC', 'football', 'live', 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 312000, 1, 1, now() - interval '6 minutes', '{"league":"Demo Premier"}'::jsonb
from public.tournaments t where t.slug = 'pitchsense' limit 1;

insert into public.matches (tournament_id, home_team, away_team, sport, status, stream_url, match_clock_ms, home_score, away_score, started_at, metadata)
select t.id, 'Team Aurora', 'Volt Esports', 'cs2', 'live', 'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', 428000, 9, 8, now() - interval '12 minutes', '{"map":"Mirage"}'::jsonb
from public.tournaments t where t.slug = 'cs2-reflex' limit 1;

-- Sample ground-truth events for the first two live matches (ids resolved by subselect)
insert into public.match_events (match_id, event_type, match_time_ms, payload)
select m.id, 'danger', 280000, '{"xG":0.22}'::jsonb from public.matches m join public.tournaments t on m.tournament_id = t.id where t.slug = 'pitchsense' limit 1;

insert into public.match_events (match_id, event_type, match_time_ms, payload)
select m.id, 'shot', 305000, '{"distance":19}'::jsonb from public.matches m join public.tournaments t on m.tournament_id = t.id where t.slug = 'pitchsense' limit 1;

insert into public.match_events (match_id, event_type, match_time_ms, payload)
select m.id, 'kill', 401000, '{"weapon":"AK-47"}'::jsonb from public.matches m join public.tournaments t on m.tournament_id = t.id where t.slug = 'cs2-reflex' limit 1;

insert into public.event_detections (match_id, label, confidence, match_time_ms, pipeline_status, explanation)
select m.id, 'AI predicted high action', 0.82, 318000, 'demo_simulated', 'Spectator audio + tempo delta (simulated).' from public.matches m join public.tournaments t on m.tournament_id = t.id where t.slug = 'pitchsense' limit 1;

insert into public.event_detections (match_id, label, confidence, match_time_ms, pipeline_status, explanation)
select m.id, 'AI detected goal moment', 0.76, 309500, 'demo_simulated', 'Crowd swell + box occupancy heuristic (simulated).' from public.matches m join public.tournaments t on m.tournament_id = t.id where t.slug = 'pitchsense' limit 1;
