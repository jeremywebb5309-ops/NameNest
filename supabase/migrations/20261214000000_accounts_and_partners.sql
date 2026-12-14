-- Nest of Names Phase 2: accounts, sync and partner matching.
--
-- Run after 20261209000000_initial_schema.sql.
--
-- * The name list ships inside the app (v1), so the cloud `names` table can stay
--   empty. Personal rows therefore keep a name id without a foreign key to it.
-- * `updated_at` on likes/passes now moves on every change, so "matched at" is right.
-- * Partners can see each other's first name (and nothing else) via my_partner().
-- * delete_my_account() lets people delete their account from inside the app
--   (required by the App Store when an app offers sign-in).

-- ───────────── Personal rows no longer require the cloud names table ─────────────
alter table public.name_interactions drop constraint if exists name_interactions_name_id_fkey;
alter table public.favorites drop constraint if exists favorites_name_id_fkey;
alter table public.shared_shortlist drop constraint if exists shared_shortlist_name_id_fkey;

alter table public.name_interactions
  add constraint name_interactions_name_id_format check (name_id ~ '^[a-z0-9-]{1,80}$');
alter table public.favorites
  add constraint favorites_name_id_format check (name_id ~ '^[a-z0-9-]{1,80}$');
alter table public.shared_shortlist
  add constraint shared_shortlist_name_id_format check (name_id ~ '^[a-z0-9-]{1,80}$');

-- ───────────────────────── Keep updated_at current ─────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger name_interactions_touch before update on public.name_interactions
  for each row execute function public.touch_updated_at();
create trigger user_preferences_touch before update on public.user_preferences
  for each row execute function public.touch_updated_at();

-- ─────────────────────────────── Partner info ───────────────────────────────
-- Returns the active partner's first name and when you connected. Nothing else
-- about the partner (email, likes, passes) is exposed.
create or replace function public.my_partner()
returns table (partner_name text, connected_at timestamptz, shares_rankings boolean)
language sql stable security definer set search_path = '' as $$
  select pr.display_name,
         p.created_at,
         case when p.user_a = auth.uid() then p.b_shares_rankings else p.a_shares_rankings end
  from public.partnerships p
  left join public.profiles pr
    on pr.id = case when p.user_a = auth.uid() then p.user_b else p.user_a end
  where p.ended_at is null and auth.uid() in (p.user_a, p.user_b)
  limit 1;
$$;

-- Returns your newest unused invite code, or makes one. Avoids piling up codes.
create or replace function public.get_or_create_partner_invite()
returns table (code text, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  existing public.partner_invitations;
  new_code text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if exists (select 1 from public.partnerships where ended_at is null and auth.uid() in (user_a, user_b)) then
    raise exception 'already connected to a partner';
  end if;
  select * into existing from public.partner_invitations i
    where i.inviter_id = auth.uid() and i.accepted_by is null and i.revoked_at is null
      and i.expires_at > now() + interval '1 day'
    order by i.created_at desc limit 1;
  if found then
    return query select existing.code, existing.expires_at;
    return;
  end if;
  new_code := public.create_partner_invite();
  return query
    select i.code, i.expires_at from public.partner_invitations i where i.code = new_code;
end;
$$;

-- ───────────────────────────── Account deletion ─────────────────────────────
-- Deletes the signed-in user. Every personal row cascades (see the initial schema).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.my_partner() from public, anon;
revoke all on function public.get_or_create_partner_invite() from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.my_partner() to authenticated;
grant execute on function public.get_or_create_partner_invite() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
