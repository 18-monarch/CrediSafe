-- CrediSafe web / Android product alignment
-- Browser GPS and website simulations are previews, not verified driving.
-- Android API + Neon remains the only authoritative real-driving reward ledger.
--
-- Review and apply this migration to Supabase before deploying the matching
-- web release. A GitHub commit does not apply SQL to a deployed database.

-- 1) Align website level labels with Android's numeric level formula:
-- total XP required for Level L = round(100 * (L - 1)^1.5).
create or replace function public.level_for_xp(xp integer)
returns text
language sql
immutable
as $$
  select 'Level ' || coalesce(max(level_num), 1)::text
  from generate_series(1, 1000) as levels(level_num)
  where round(100.0 * power((level_num - 1)::numeric, 1.5))
    <= greatest(coalesce(xp, 0), 0);
$$;

alter table public.profiles
  alter column level set default 'Level 1';

alter table public.profiles
  drop constraint if exists profiles_level_check;

update public.profiles
set level = public.level_for_xp(total_xp)
where level is distinct from public.level_for_xp(total_xp);

alter table public.profiles
  add constraint profiles_level_check
  check (level ~ '^Level [1-9][0-9]{0,3}$');

-- 2) Profile privacy and field-level write permissions.
-- Web users can read their own profile and edit only display name/city.
-- XP, reward points, level and streak are not client-writable.
drop policy if exists "Authenticated users can view leaderboard profiles" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
on public.profiles for select to authenticated
using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
revoke insert, update on table public.profiles from authenticated;
grant update (full_name, city) on table public.profiles to authenticated;

-- 3) Trips are created only through the security-definer preview RPC below.
-- Authenticated users may read their own trips, but cannot forge XP/scores
-- using a direct table insert or mutate a stored journey after creation.
drop policy if exists "Users can insert their own trips" on public.trips;
revoke insert, update, delete on table public.trips from authenticated;

-- GPS points may only be attached to a trip owned by the same authenticated
-- user. The trip row itself is already inserted through the guarded RPC.
drop policy if exists "Users can insert their own trip points" on public.trip_points;
create policy "Users can insert points for their own trips"
on public.trip_points for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.trips
    where public.trips.id = public.trip_points.trip_id
      and public.trips.user_id = (select auth.uid())
  )
);

-- Mark historical web trips as legacy previews before updating the reader.
-- Preserve old calculation details in the original row/metadata, but do not
-- treat these web-side values as Android-confirmed rewards.
update public.trips
set metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
  'accountAwardStatus', 'LEGACY_UNVERIFIED_PREVIEW',
  'legacyRulesetVersion', coalesce(metadata ->> 'xpVersion', 'legacy')
)
where mode in ('simulation', 'gps')
  and coalesce(metadata ->> 'accountAwardStatus', '') <> 'PREVIEW_ONLY';

-- Legacy streaks were based on browser/simulation activity, not verified
-- Android driving evidence. Reset the unverified streak counters while
-- preserving lifetime XP history and the original legacy trip records.
update public.profiles
set current_streak = 0,
    best_streak = 0,
    last_trip_date = null
where current_streak <> 0 or best_streak <> 0 or last_trip_date is not null;

-- 4) Keep the existing RPC signature for backwards-compatible web trip
-- history. Ignore client XP/reward values and never advance any account state.
create or replace function public.record_trip_result(
  p_vehicle_id uuid,
  p_mode text,
  p_started_at timestamptz,
  p_ended_at timestamptz,
  p_distance_km numeric,
  p_duration_seconds integer,
  p_average_speed_kmh numeric,
  p_maximum_speed_kmh numeric,
  p_overspeed_events integer,
  p_major_overspeed_events integer,
  p_gps_quality numeric,
  p_safety_score integer,
  p_xp_earned integer,
  p_events jsonb,
  p_metadata jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_trip_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_mode not in ('simulation', 'gps') then
    raise exception 'Invalid trip mode';
  end if;

  if p_started_at is null or p_ended_at is null or p_ended_at < p_started_at then
    raise exception 'Invalid trip time range';
  end if;

  if p_distance_km is null or p_distance_km < 0
     or p_duration_seconds is null or p_duration_seconds < 0 then
    raise exception 'Invalid trip metrics';
  end if;

  if p_safety_score is null or p_safety_score < 0 or p_safety_score > 100 then
    raise exception 'Invalid preview score';
  end if;

  -- Accept legacy client estimates during rollout; the value is ignored
  -- and the inserted trip always stores zero account XP.
  if p_xp_earned is null or p_xp_earned < 0 then
    raise exception 'Invalid XP preview';
  end if;

  if p_vehicle_id is not null and not exists (
    select 1 from public.vehicles
    where id = p_vehicle_id and user_id = v_user_id
  ) then
    raise exception 'Vehicle does not belong to the authenticated user';
  end if;

  insert into public.trips (
    user_id, vehicle_id, mode, started_at, ended_at, distance_km, duration_seconds,
    average_speed_kmh, maximum_speed_kmh, overspeed_events, major_overspeed_events,
    gps_quality, safety_score, xp_earned, events, metadata
  ) values (
    v_user_id,
    p_vehicle_id,
    p_mode,
    p_started_at,
    p_ended_at,
    greatest(p_distance_km, 0),
    greatest(p_duration_seconds, 0),
    greatest(coalesce(p_average_speed_kmh, 0), 0),
    greatest(coalesce(p_maximum_speed_kmh, 0), 0),
    greatest(coalesce(p_overspeed_events, 0), 0),
    greatest(coalesce(p_major_overspeed_events, 0), 0),
    least(1, greatest(0, coalesce(p_gps_quality, 0))),
    p_safety_score,
    0,
    coalesce(p_events, '[]'::jsonb),
    coalesce(p_metadata, '{}'::jsonb) || jsonb_build_object(
      'accountAwardStatus', 'PREVIEW_ONLY',
      'confirmedXp', 0,
      'confirmedRewardPoints', 0,
      'rulesetVersion', 'XP_RULESET_V1'
    )
  )
  returning id into v_trip_id;

  -- Deliberately do not update profiles, streaks, XP transactions or reward
  -- ledgers. Web and Android account IDs have not been formally linked.
  return v_trip_id;
end;
$$;

grant execute on function public.record_trip_result(
  uuid, text, timestamptz, timestamptz, numeric, integer, numeric, numeric,
  integer, integer, numeric, integer, integer, jsonb, jsonb
) to authenticated;

-- 5) Disable website voucher issuance for legacy web balances as well.
-- Preserve old rows for audit; do not make them appear Android-verified.
create or replace function public.claim_reward(p_reward_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  raise exception using
    errcode = '55000',
    message = 'Web reward redemption is paused until this account is connected to the Android verified rewards ledger.';
end;
$$;

grant execute on function public.claim_reward(uuid) to authenticated;
