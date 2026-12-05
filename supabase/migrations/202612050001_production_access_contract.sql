-- CrediSafe production access-contract hardening
-- Reviewed against the live Supabase schema on 2026-12-05.
-- Forward-only: does not replay historical schema migrations, delete Auth users,
-- or overwrite existing profiles. Android API + Neon remain authoritative for
-- validated trips, safety decisions, XP and reward points.

begin;

-- Restore a profile for every existing Auth user without changing existing rows.
insert into public.profiles (id, full_name)
select
  u.id,
  coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'CrediSafe Driver'
  )
from auth.users as u
left join public.profiles as p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- Remove broad Data API grants and rebuild least-privilege access.
revoke all privileges on all tables in schema public from public, anon, authenticated;
revoke all privileges on all sequences in schema public from public, anon, authenticated;

grant select on table
  public.profiles,
  public.vehicles,
  public.trips,
  public.trip_points,
  public.xp_transactions,
  public.rewards,
  public.reward_claims,
  public.video_analyses,
  public.video_plate_detections
to authenticated;

-- Profile users can only edit display fields, never progression or balances.
grant update (full_name, city) on table public.profiles to authenticated;

-- Vehicle users can only edit user-entered descriptive fields.
-- Verification state is database/backend controlled.
grant insert (user_id, registration_number, make_model, vehicle_type, is_primary)
  on table public.vehicles to authenticated;
grant update (registration_number, make_model, vehicle_type, is_primary)
  on table public.vehicles to authenticated;

-- Remove direct browser write policies. Browser GPS is preview-only.
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Authenticated users can view leaderboard profiles" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own trips" on public.trips;
drop policy if exists "Users can insert their own trip points" on public.trip_points;

-- Fail closed for legacy XP/reward RPCs, preserving their signatures so stale
-- callers receive an explicit error instead of minting Supabase-side value.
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
security invoker
set search_path = ''
as $$
begin
  raise exception using
    errcode = '55000',
    message = 'Supabase trip writes are disabled. Use the Android CrediSafe server for validated journeys.';
end;
$$;

create or replace function public.claim_reward(p_reward_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception using
    errcode = '55000',
    message = 'Supabase reward redemption is disabled. Verified rewards are managed by the Android server ledger.';
end;
$$;

-- Trigger/event-trigger functions remain installed for PostgreSQL triggers,
-- but must not be callable as PostgREST RPCs.
revoke all privileges on function public.handle_new_user() from public, anon, authenticated;
revoke all privileges on function public.rls_auto_enable() from public, anon, authenticated;
revoke all privileges on function public.record_trip_result(
  uuid, text, timestamptz, timestamptz, numeric, integer, numeric, numeric,
  integer, integer, numeric, integer, integer, jsonb, jsonb
) from public, anon, authenticated;
revoke all privileges on function public.claim_reward(uuid) from public, anon, authenticated;
revoke all privileges on function public.level_for_xp(integer) from public, anon, authenticated;
revoke all privileges on function public.set_updated_at() from public, anon, authenticated;

alter function public.level_for_xp(integer) set search_path = pg_catalog;
alter function public.set_updated_at() set search_path = pg_catalog;

-- Verify the highest-risk invariants before committing.
do $$
begin
  if exists (
    select 1 from auth.users u
    left join public.profiles p on p.id = u.id
    where p.id is null
  ) then
    raise exception 'Profile reconciliation incomplete';
  end if;

  if has_table_privilege('anon', 'public.profiles', 'SELECT')
     or has_table_privilege('anon', 'public.vehicles', 'SELECT')
     or has_table_privilege('anon', 'public.trips', 'SELECT') then
    raise exception 'Anonymous Data API access remains on a core table';
  end if;

  if has_column_privilege('authenticated', 'public.profiles', 'total_xp', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'reward_points', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'level', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'current_streak', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'best_streak', 'UPDATE') then
    raise exception 'Website users can still update authoritative progression fields';
  end if;

  if not has_column_privilege('authenticated', 'public.profiles', 'full_name', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.profiles', 'city', 'UPDATE') then
    raise exception 'Required profile display-field updates are not granted';
  end if;

  if has_column_privilege('authenticated', 'public.vehicles', 'verification_status', 'INSERT')
     or has_column_privilege('authenticated', 'public.vehicles', 'verification_status', 'UPDATE') then
    raise exception 'Website users can still write vehicle verification state';
  end if;

  if has_table_privilege('authenticated', 'public.trips', 'INSERT')
     or has_table_privilege('authenticated', 'public.trip_points', 'INSERT')
     or has_table_privilege('authenticated', 'public.xp_transactions', 'INSERT')
     or has_table_privilege('authenticated', 'public.reward_claims', 'INSERT') then
    raise exception 'Website users can still write trip or reward-ledger rows';
  end if;

  if has_function_privilege('anon', 'public.record_trip_result(uuid,text,timestamp with time zone,timestamp with time zone,numeric,integer,numeric,numeric,integer,integer,numeric,integer,integer,jsonb,jsonb)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.record_trip_result(uuid,text,timestamp with time zone,timestamp with time zone,numeric,integer,numeric,numeric,integer,integer,numeric,integer,integer,jsonb,jsonb)', 'EXECUTE')
     or has_function_privilege('anon', 'public.claim_reward(uuid)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.claim_reward(uuid)', 'EXECUTE') then
    raise exception 'A legacy XP/reward RPC remains executable';
  end if;
end;
$$;

commit;
