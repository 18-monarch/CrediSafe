-- CrediSafe web / Android product alignment
-- Browser GPS and website simulations are previews, not verified driving.
-- This migration intentionally makes the Supabase web product history-only
-- until it consumes the Android server-authoritative trip and reward ledger.
--
-- IMPORTANT: review and apply this migration to Supabase before deploying
-- the matching web release. GitHub commits do not apply database migrations.

-- Align web level labels with Android:
-- total XP required for level L = round(100 * (L - 1)^1.5).
create or replace function public.level_for_xp(xp integer)
returns text
language sql
immutable
as $$
  select 'Level ' || coalesce(max(level_num), 1)::text
  from generate_series(1, 1000) as levels(level_num)
  where round(100.0 * power(level_num - 1, 1.5))
    <= greatest(coalesce(xp, 0), 0);
$$;

-- The previous web schema stored named tiers (Bronze/Gold/etc.). Allow the
-- shared numeric Level N labels and reconcile existing labels without deleting
-- any existing account balances or trip history.
alter table public.profiles
  drop constraint if exists profiles_level_check;

update public.profiles
set level = public.level_for_xp(total_xp)
where level is distinct from public.level_for_xp(total_xp);

alter table public.profiles
  add constraint profiles_level_check
  check (level ~ '^Level [1-9][0-9]{0,3}

-- Preserve the established RPC signature so existing clients can continue
-- storing a preview in trip history. Ignore client-supplied XP/reward values.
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

  if p_distance_km is null or p_distance_km < 0 or
     p_duration_seconds is null or p_duration_seconds < 0 then
    raise exception 'Invalid trip metrics';
  end if;

  if p_safety_score is null or p_safety_score < 0 or p_safety_score > 100 then
    raise exception 'Invalid preview score';
  end if;

  -- Validate incoming preview data against the current Android per-trip cap,
  -- but never credit this unverified client-side estimate to the profile.
  if p_xp_earned is null or p_xp_earned < 0 or p_xp_earned > 38 then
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
  -- ledgers. The web app is not yet connected to Android's verified user ID.
  return v_trip_id;
end;
$$;

grant execute on function public.record_trip_result(
  uuid, text, timestamptz, timestamptz, numeric, integer, numeric, numeric,
  integer, integer, numeric, integer, integer, jsonb, jsonb
) to authenticated;

-- Disable web-side voucher issuance even for legacy balances. These balances
-- may have originated from old web/browser GPS behavior and are not Android-
-- verified points. Keep history intact; no automatic destructive reset.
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
);

-- Preserve the established RPC signature so existing clients can continue
-- storing a preview in trip history. Ignore client-supplied XP/reward values.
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

  if p_distance_km is null or p_distance_km < 0 or
     p_duration_seconds is null or p_duration_seconds < 0 then
    raise exception 'Invalid trip metrics';
  end if;

  if p_safety_score is null or p_safety_score < 0 or p_safety_score > 100 then
    raise exception 'Invalid preview score';
  end if;

  -- Validate incoming preview data against the current Android per-trip cap,
  -- but never credit this unverified client-side estimate to the profile.
  if p_xp_earned is null or p_xp_earned < 0 or p_xp_earned > 38 then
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
  -- ledgers. The web app is not yet connected to Android's verified user ID.
  return v_trip_id;
end;
$$;

grant execute on function public.record_trip_result(
  uuid, text, timestamptz, timestamptz, numeric, integer, numeric, numeric,
  integer, integer, numeric, integer, integer, jsonb, jsonb
) to authenticated;

-- Disable web-side voucher issuance even for legacy balances. These balances
-- may have originated from old web/browser GPS behavior and are not Android-
-- verified points. Keep history intact; no automatic destructive reset.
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
