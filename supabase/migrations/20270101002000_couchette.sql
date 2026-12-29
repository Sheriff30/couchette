-- Couchette, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists couchette;
grant usage on schema couchette to anon, authenticated, service_role;

create table couchette.lines (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ar text not null,
  number smallint not null unique,
  -- [{city, at}]: minutes after midnight of the day it leaves, in the time of each city.
  stops jsonb not null,
  -- How full it usually is, out of a hundred. It is a sample railway, so the others on board are made up.
  crowd smallint not null,
  place smallint not null
);
create table couchette.trips (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(left(replace(gen_random_uuid()::text, '-', ''), 6)),
  user_id uuid not null references auth.users (id) on delete cascade,
  line_id uuid not null references couchette.lines (id),
  on_date date not null,
  from_city text not null,
  to_city text not null,
  kind text not null check (kind in ('six', 'four', 'cabin')),
  name text not null check (char_length(name) between 1 and 80),
  breakfast text not null check (breakfast in ('warm', 'cold', 'none')),
  -- A knock on the door half an hour before their stop.
  has_wake_up boolean not null,
  total integer not null,
  booked_at timestamptz not null default clock_timestamp()
);
create table couchette.berths (
  trip_id uuid not null references couchette.trips (id) on delete cascade,
  line_id uuid not null,
  on_date date not null,
  -- Coach, compartment and bed: 3-05-2.
  berth text not null,
  -- A bed is sold once a night.
  primary key (line_id, on_date, berth)
);
create index trips_user_idx on couchette.trips (user_id, on_date);
create index trips_line_idx on couchette.trips (line_id);
create index berths_trip_idx on couchette.berths (trip_id);

alter table couchette.lines enable row level security;
alter table couchette.trips enable row level security;
alter table couchette.berths enable row level security;
grant select on couchette.lines to anon, authenticated;
grant select on couchette.trips, couchette.berths to authenticated;
grant all on all tables in schema couchette to service_role;
create policy "Anyone can read the timetable" on couchette.lines for select to anon, authenticated using (true);
create policy "People see their trips" on couchette.trips for select to authenticated using (user_id = (select auth.uid()));
create policy "People see their beds" on couchette.berths for select to authenticated
  using (exists (select 1 from couchette.trips t where t.id = trip_id and t.user_id = (select auth.uid())));

-- Every bed of one kind on a train, and whether the made-up passengers have it. Families take whole compartments.
create function couchette.beds_of(line couchette.lines, day date, kind text) returns table (berth text, is_crowd boolean)
language sql stable set search_path = '' as $$
  select k.coach || '-' || lpad(c::text, 2, '0') || '-' || b,
    abs(hashtext(line.slug || day || kind || c) % 100) < line.crowd * 0.45
      or (kind <> 'cabin' and abs(hashtext(line.slug || day || kind || c || '-' || b) % 100) < line.crowd * 0.6)
  from (select case kind when 'cabin' then 1 when 'four' then 2 else 3 end coach, case kind when 'cabin' then 2 when 'four' then 4 else 6 end beds) k
    cross join lateral generate_series(1, 9) c cross join lateral generate_series(1, k.beds) b;
$$;

create function couchette.taken_berths(line uuid, day date, kind text) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(x.berth), '{}') from (
    select b.berth from couchette.lines l, couchette.beds_of(l, day, kind) b where l.id = line and b.is_crowd
    union select t.berth from couchette.berths t where t.line_id = line and t.on_date = day
  ) x;
$$;

-- What a bed costs from one city to another: by the hour, and by how many share the room.
create function couchette.price_of(minutes integer, kind text) returns integer
language sql immutable set search_path = '' as $$
  select (round((900 + minutes * case kind when 'cabin' then 11.5 when 'four' then 7.5 else 5 end) / 100.0) * 100)::integer;
$$;

create function couchette.book(line uuid, day date, from_city text, to_city text, kind text, beds text[], name text, breakfast text, wake_up boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  l couchette.lines;
  leaves integer;
  arrives integer;
  made couchette.trips;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into l from couchette.lines x where x.id = line;
  select (s ->> 'at')::integer into leaves from jsonb_array_elements(l.stops) s where s ->> 'city' = book.from_city;
  select (s ->> 'at')::integer into arrives from jsonb_array_elements(l.stops) s where s ->> 'city' = book.to_city;
  if leaves is null or arrives is null or arrives <= leaves or day <= current_date or day > current_date + 60 then
    raise exception 'no_train' using errcode = 'P0001';
  end if;
  if cardinality(beds) not between 1 and 6 then raise exception 'too_many' using errcode = 'P0001'; end if;
  if (select count(*) from couchette.trips t where t.user_id = me and t.booked_at > now() - interval '1 day') >= 20 then
    raise exception 'enough' using errcode = 'P0001';
  end if;
  -- One at a time for each train, so that two people can't both be told yes.
  perform pg_advisory_xact_lock(hashtext(line::text || day));
  if (select count(*) from couchette.beds_of(l, day, kind) b where b.berth = any (beds)) <> cardinality(beds) or beds && couchette.taken_berths(line, day, kind) then
    raise exception 'taken' using errcode = 'P0001';
  end if;
  insert into couchette.trips (user_id, line_id, on_date, from_city, to_city, kind, name, breakfast, has_wake_up, total)
  values (me, line, day, book.from_city, book.to_city, kind, btrim(book.name), book.breakfast, wake_up,
    cardinality(beds) * (couchette.price_of(arrives - leaves, kind) + case book.breakfast when 'warm' then 900 when 'cold' then 600 else 0 end))
  returning * into made;
  insert into couchette.berths (trip_id, line_id, on_date, berth) select made.id, line, day, unnest(beds);
  return made.code;
end $$;

create function couchette.cancel(trip uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from couchette.trips t where t.id = trip and t.user_id = (select auth.uid()) and t.on_date > current_date;
  return found;
end $$;
revoke execute on all functions in schema couchette from public, anon;
grant execute on function couchette.taken_berths(uuid, date, text) to anon, authenticated;
grant execute on function couchette.book(uuid, date, text, text, text, text[], text, text, boolean), couchette.cancel(uuid) to authenticated;

insert into couchette.lines (slug, name_en, name_ar, number, stops, crowd, place) values
  ('alpine', 'The Alpine', 'الألبي', 201, '[{"city": "berlin", "at": 1150}, {"city": "leipzig", "at": 1225}, {"city": "nuremberg", "at": 1360}, {"city": "innsbruck", "at": 1640}, {"city": "verona", "at": 1805}, {"city": "venice", "at": 1895}]', 35, 1),
  ('alpine-back', 'The Alpine', 'الألبي', 202, '[{"city": "venice", "at": 1170}, {"city": "verona", "at": 1260}, {"city": "innsbruck", "at": 1425}, {"city": "nuremberg", "at": 1705}, {"city": "leipzig", "at": 1840}, {"city": "berlin", "at": 1915}]', 52, 2),
  ('baltic', 'The Baltic', 'البلطيقي', 203, '[{"city": "stockholm", "at": 1085}, {"city": "malmo", "at": 1360}, {"city": "hamburg", "at": 1675}, {"city": "berlin", "at": 1810}]', 69, 3),
  ('baltic-back', 'The Baltic', 'البلطيقي', 204, '[{"city": "berlin", "at": 1170}, {"city": "hamburg", "at": 1305}, {"city": "malmo", "at": 1620}, {"city": "stockholm", "at": 1895}]', 46, 4),
  ('danube', 'The Danube', 'الدانوب', 205, '[{"city": "vienna", "at": 1180}, {"city": "budapest", "at": 1340}, {"city": "belgrade", "at": 1750}, {"city": "sofia", "at": 2085}]', 63, 5),
  ('danube-back', 'The Danube', 'الدانوب', 206, '[{"city": "sofia", "at": 1170}, {"city": "belgrade", "at": 1505}, {"city": "budapest", "at": 1915}, {"city": "vienna", "at": 2075}]', 40, 6),
  ('atlantic', 'The Atlantic', 'الأطلسي', 207, '[{"city": "paris", "at": 1215}, {"city": "bordeaux", "at": 1400}, {"city": "burgos", "at": 1670}, {"city": "madrid", "at": 1890}]', 57, 7),
  ('atlantic-back', 'The Atlantic', 'الأطلسي', 208, '[{"city": "madrid", "at": 1170}, {"city": "burgos", "at": 1390}, {"city": "bordeaux", "at": 1660}, {"city": "paris", "at": 1845}]', 74, 8),
  ('nile', 'The Nile', 'النيل', 209, '[{"city": "cairo", "at": 1185}, {"city": "minya", "at": 1390}, {"city": "asyut", "at": 1505}, {"city": "luxor", "at": 1760}, {"city": "aswan", "at": 1960}]', 51, 9),
  ('nile-back', 'The Nile', 'النيل', 210, '[{"city": "aswan", "at": 1170}, {"city": "luxor", "at": 1370}, {"city": "asyut", "at": 1625}, {"city": "minya", "at": 1740}, {"city": "cairo", "at": 1945}]', 68, 10),
  ('bosphorus', 'The Bosphorus', 'البوسفور', 211, '[{"city": "istanbul", "at": 1200}, {"city": "edirne", "at": 1410}, {"city": "plovdiv", "at": 1660}, {"city": "sofia", "at": 1830}]', 45, 11),
  ('bosphorus-back', 'The Bosphorus', 'البوسفور', 212, '[{"city": "sofia", "at": 1170}, {"city": "plovdiv", "at": 1340}, {"city": "edirne", "at": 1590}, {"city": "istanbul", "at": 1800}]', 62, 12);
