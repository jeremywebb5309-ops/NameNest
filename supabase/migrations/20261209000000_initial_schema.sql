-- Nest of Names initial schema (Phase 2 — prepared, not yet deployed).
--
-- Principles
-- * Name data is public read-only reference data.
-- * Everything personal is private to its owner via row-level security (RLS).
-- * Partners never read each other's raw likes/passes. Matches are computed by
--   a SECURITY DEFINER function that returns only names BOTH partners liked.
-- * Entitlements, purchases and AI usage are written only by server code
--   (service role / Edge Functions), never by the app directly.
-- * Deleting an auth user cascades to all personal data (account deletion).

create extension if not exists pg_trgm;

-- ─────────────────────────── Enums ───────────────────────────
create type public.gender_usage as enum ('boy', 'girl', 'neutral');
create type public.baby_gender as enum ('boy', 'girl', 'neutral', 'undecided');
create type public.verification_status as enum ('needs_review', 'verified', 'disputed');
create type public.decision as enum ('like', 'pass');

-- ─────────────────────── Reference data ──────────────────────
create table public.names (
  id text primary key,                         -- e.g. 'felicity-girl'
  name text not null check (char_length(name) between 1 and 40),
  normalized text not null,
  pronunciation text,
  gender public.gender_usage not null,
  meaning text not null,
  origin text not null,
  origin_family text not null,
  syllables smallint not null check (syllables between 1 and 8),
  char_count smallint generated always as (char_length(normalized)) stored,
  nicknames text[] not null default '{}',
  variants text[] not null default '{}',
  significance text,
  biblical boolean not null default false,
  verification public.verification_status not null default 'needs_review',
  dispute_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (normalized, gender),
  check (verification <> 'disputed' or dispute_note is not null)
);
create index names_gender_idx on public.names (gender);
create index names_normalized_trgm_idx on public.names using gin (normalized gin_trgm_ops);
create index names_first_letter_idx on public.names (left(normalized, 1));
create index names_biblical_idx on public.names (biblical) where biblical;

create table public.name_sources (
  id bigint generated always as identity primary key,
  name_id text not null references public.names (id) on delete cascade,
  label text not null,
  url text,
  license text
);
create index name_sources_name_idx on public.name_sources (name_id);

create table public.name_popularity (
  name_id text not null references public.names (id) on delete cascade,
  country char(2) not null default 'US',
  year smallint not null check (year between 1880 and 2200),
  sex char(1) not null check (sex in ('F', 'M')),
  rank integer check (rank > 0),                -- null = outside published top N
  births integer not null check (births >= 0),
  primary key (name_id, country, year, sex)
);
create index name_popularity_rank_idx on public.name_popularity (country, year, sex, rank);

create table public.name_categories (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  kind text not null check (kind in ('style', 'collection')),
  title text not null,
  description text
);

create table public.name_category_members (
  category_id bigint not null references public.name_categories (id) on delete cascade,
  name_id text not null references public.names (id) on delete cascade,
  primary key (category_id, name_id)
);
create index name_category_members_name_idx on public.name_category_members (name_id);

create table public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  rollout_percent smallint not null default 0 check (rollout_percent between 0 and 100),
  description text
);

-- ───────────────────────── Users ─────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  baby_gender public.baby_gender not null default 'undecided',
  last_name text check (char_length(last_name) <= 40),
  siblings text[] not null default '{}' check (cardinality(siblings) <= 12),
  styles text[] not null default '{}',
  origins text[] not null default '{}',
  meanings text[] not null default '{}',
  popularity text not null default 'any',
  name_length text not null default 'any',
  updated_at timestamptz not null default now()
);

create table public.name_interactions (
  user_id uuid not null references auth.users (id) on delete cascade,
  name_id text not null references public.names (id) on delete cascade,
  decision public.decision not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, name_id)
);
create index name_interactions_like_idx on public.name_interactions (name_id) where decision = 'like';

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  name_id text not null references public.names (id) on delete cascade,
  position integer not null default 0,
  shortlisted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, name_id)
);

create table public.saved_combinations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40),
  middle_name text not null check (char_length(middle_name) between 1 and 40),
  middle_name_2 text check (char_length(middle_name_2) <= 40),
  last_name text check (char_length(last_name) <= 40),
  score smallint not null check (score between 0 and 100),
  created_at timestamptz not null default now()
);
create index saved_combinations_user_idx on public.saved_combinations (user_id, created_at desc);

-- ──────────────────────── Partners ───────────────────────────
create table public.partner_invitations (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index partner_invitations_inviter_idx on public.partner_invitations (inviter_id);

create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  -- Each partner controls whether the other sees their ranked favorites.
  a_shares_rankings boolean not null default false,
  b_shares_rankings boolean not null default false,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check (user_a < user_b)
);
-- Only one active partnership per user.
create unique index partnerships_active_a on public.partnerships (user_a) where ended_at is null;
create unique index partnerships_active_b on public.partnerships (user_b) where ended_at is null;

create table public.shared_shortlist (
  partnership_id uuid not null references public.partnerships (id) on delete cascade,
  name_id text not null references public.names (id) on delete cascade,
  added_by uuid references auth.users (id) on delete set null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (partnership_id, name_id)
);

-- ─────────────────── Monetisation & usage ────────────────────
create table public.user_entitlements (
  user_id uuid not null references auth.users (id) on delete cascade,
  entitlement text not null,                    -- e.g. 'premium'
  source text not null,                         -- e.g. 'revenuecat'
  active boolean not null default false,
  expires_at timestamptz,                       -- null for lifetime purchases
  updated_at timestamptz not null default now(),
  primary key (user_id, entitlement)
);

create table public.purchase_events (
  id bigint generated always as identity primary key,
  -- Kept (anonymised) after account deletion for financial record-keeping.
  user_id uuid references auth.users (id) on delete set null,
  provider text not null,
  event_type text not null,
  product_id text,
  provider_event_id text unique,                -- idempotency for webhooks
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  feature text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_micro_usd bigint not null default 0,
  cached boolean not null default false,
  created_at timestamptz not null default now()
);
create index ai_usage_user_time_idx on public.ai_usage (user_id, created_at desc);

-- ─────────────────── Row-level security ──────────────────────
alter table public.names enable row level security;
alter table public.name_sources enable row level security;
alter table public.name_popularity enable row level security;
alter table public.name_categories enable row level security;
alter table public.name_category_members enable row level security;
alter table public.feature_flags enable row level security;
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.name_interactions enable row level security;
alter table public.favorites enable row level security;
alter table public.saved_combinations enable row level security;
alter table public.partner_invitations enable row level security;
alter table public.partnerships enable row level security;
alter table public.shared_shortlist enable row level security;
alter table public.user_entitlements enable row level security;
alter table public.purchase_events enable row level security;
alter table public.ai_usage enable row level security;

-- Public reference data: read-only for everyone (including signed-out users / the website).
create policy "names are public" on public.names for select to anon, authenticated using (true);
create policy "sources are public" on public.name_sources for select to anon, authenticated using (true);
create policy "popularity is public" on public.name_popularity for select to anon, authenticated using (true);
create policy "categories are public" on public.name_categories for select to anon, authenticated using (true);
create policy "category members are public" on public.name_category_members for select to anon, authenticated using (true);
create policy "flags are public" on public.feature_flags for select to anon, authenticated using (true);

-- Owner-only personal data.
create policy "own profile" on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "own preferences" on public.user_preferences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own interactions" on public.name_interactions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own favorites" on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own combinations" on public.saved_combinations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Invitations: the inviter can see and revoke their own. Accepting goes through a function.
create policy "inviter reads invites" on public.partner_invitations for select to authenticated
  using (inviter_id = auth.uid());
create policy "inviter revokes invites" on public.partner_invitations for update to authenticated
  using (inviter_id = auth.uid()) with check (inviter_id = auth.uid() and accepted_by is null);

-- Partnerships: members can read; changes go through functions.
create policy "members read partnership" on public.partnerships for select to authenticated
  using (auth.uid() in (user_a, user_b));

create or replace function public.is_active_partner_member(p_partnership uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.partnerships p
    where p.id = p_partnership and p.ended_at is null and auth.uid() in (p.user_a, p.user_b)
  );
$$;

create policy "members read shortlist" on public.shared_shortlist for select to authenticated
  using (public.is_active_partner_member(partnership_id));
create policy "members add to shortlist" on public.shared_shortlist for insert to authenticated
  with check (public.is_active_partner_member(partnership_id) and added_by = auth.uid());
create policy "members remove from shortlist" on public.shared_shortlist for delete to authenticated
  using (public.is_active_partner_member(partnership_id));

-- Read-only for the owner; written only by server code (service role bypasses RLS).
create policy "own entitlements" on public.user_entitlements for select to authenticated using (user_id = auth.uid());
create policy "own purchases" on public.purchase_events for select to authenticated using (user_id = auth.uid());
create policy "own ai usage" on public.ai_usage for select to authenticated using (user_id = auth.uid());

-- ─────────────────────── Functions ───────────────────────────
-- Create an invite code (8 chars, no ambiguous characters like 0/O/1/I).
create or replace function public.create_partner_invite()
returns text language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  new_code text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      into new_code from generate_series(1, 8);
    exit when not exists (select 1 from public.partner_invitations where code = new_code);
  end loop;
  insert into public.partner_invitations (inviter_id, code) values (auth.uid(), new_code);
  return new_code;
end;
$$;

-- Accept an invite and create the partnership.
create or replace function public.accept_partner_invite(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  inv public.partner_invitations;
  me uuid := auth.uid();
  new_id uuid;
begin
  if me is null then raise exception 'not authenticated'; end if;
  select * into inv from public.partner_invitations
    where code = upper(p_code) and accepted_by is null and revoked_at is null and expires_at > now()
    for update;
  if not found then raise exception 'invite not found or expired'; end if;
  if inv.inviter_id = me then raise exception 'cannot accept your own invite'; end if;
  if exists (select 1 from public.partnerships where ended_at is null and me in (user_a, user_b))
     or exists (select 1 from public.partnerships where ended_at is null and inv.inviter_id in (user_a, user_b)) then
    raise exception 'already connected to a partner';
  end if;
  insert into public.partnerships (user_a, user_b)
    values (least(me, inv.inviter_id), greatest(me, inv.inviter_id))
    returning id into new_id;
  update public.partner_invitations set accepted_by = me, accepted_at = now() where id = inv.id;
  return new_id;
end;
$$;

-- Disconnect: either partner can end the partnership at any time.
create or replace function public.end_partnership()
returns void language sql security definer set search_path = '' as $$
  update public.partnerships set ended_at = now()
  where ended_at is null and auth.uid() in (user_a, user_b);
$$;

-- Mutual matches: names BOTH partners liked. Never exposes passes or one-sided likes.
create or replace function public.partner_matches()
returns table (name_id text, matched_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with p as (
    select case when user_a = auth.uid() then user_b else user_a end as partner
    from public.partnerships
    where ended_at is null and auth.uid() in (user_a, user_b)
  )
  select mine.name_id, greatest(mine.updated_at, theirs.updated_at) as matched_at
  from public.name_interactions mine
  join p on true
  join public.name_interactions theirs
    on theirs.name_id = mine.name_id and theirs.user_id = p.partner and theirs.decision = 'like'
  where mine.user_id = auth.uid() and mine.decision = 'like'
  order by matched_at desc;
$$;

revoke all on function public.create_partner_invite() from public, anon;
revoke all on function public.accept_partner_invite(text) from public, anon;
revoke all on function public.end_partnership() from public, anon;
revoke all on function public.partner_matches() from public, anon;
grant execute on function public.create_partner_invite() to authenticated;
grant execute on function public.accept_partner_invite(text) to authenticated;
grant execute on function public.end_partnership() to authenticated;
grant execute on function public.partner_matches() to authenticated;
