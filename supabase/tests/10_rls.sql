-- Behavioural tests for row-level security and partner functions.
-- Run after the migration. Any failed assertion raises an exception.
\set ON_ERROR_STOP on
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;  -- Supabase default; RLS does the restricting

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-00000000000c');
insert into public.names (id, name, normalized, gender, meaning, origin, origin_family, syllables) values
  ('felicity-girl', 'Felicity', 'felicity', 'girl', 'Happiness', 'Latin', 'Latin', 4),
  ('grace-girl', 'Grace', 'grace', 'girl', 'Grace', 'Latin', 'Latin', 1),
  ('hazel-girl', 'Hazel', 'hazel', 'girl', 'The hazel tree', 'Old English', 'Old English', 2);

-- A likes Felicity + Grace, passes Hazel.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into public.name_interactions (user_id, name_id, decision) values
  ('00000000-0000-0000-0000-00000000000a', 'felicity-girl', 'like'),
  ('00000000-0000-0000-0000-00000000000a', 'grace-girl', 'like'),
  ('00000000-0000-0000-0000-00000000000a', 'hazel-girl', 'pass');
select public.create_partner_invite() as code \gset

-- A cannot write rows for someone else.
do $$ begin
  begin
    insert into public.name_interactions values ('00000000-0000-0000-0000-00000000000b', 'grace-girl', 'like', now());
    raise exception 'FAIL: wrote another user''s interaction';
  exception when insufficient_privilege then null; end;
end $$;

-- B likes Felicity + Hazel and accepts A's invite.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
insert into public.name_interactions (user_id, name_id, decision) values
  ('00000000-0000-0000-0000-00000000000b', 'felicity-girl', 'like'),
  ('00000000-0000-0000-0000-00000000000b', 'hazel-girl', 'like');
select public.accept_partner_invite(:'code');

do $$ begin
  -- B cannot see A's raw likes or passes.
  if (select count(*) from public.name_interactions) <> 2 then raise exception 'FAIL: saw partner interactions'; end if;
  -- Only the mutual like is returned (not A's pass on Hazel, not A's one-sided Grace).
  if (select array_agg(name_id) from public.partner_matches()) <> array['felicity-girl'] then
    raise exception 'FAIL: wrong matches %', (select array_agg(name_id) from public.partner_matches());
  end if;
  if (select count(*) from public.partnerships) <> 1 then raise exception 'FAIL: partnership not visible to member'; end if;
end $$;

-- C (a stranger) sees nothing and cannot reuse the code.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select set_config('test.code', :'code', false);
do $$ begin
  if (select count(*) from public.partnerships) <> 0 then raise exception 'FAIL: stranger sees partnership'; end if;
  if (select count(*) from public.partner_matches()) <> 0 then raise exception 'FAIL: stranger sees matches'; end if;
  if (select count(*) from public.partner_invitations) <> 0 then raise exception 'FAIL: stranger sees invites'; end if;
end $$;
do $$ begin
  begin
    perform public.accept_partner_invite(current_setting('test.code', true));
    raise exception 'FAIL: reused invite';
  exception when others then
    if sqlerrm <> 'invite not found or expired' then raise; end if;
  end;
end $$;

-- Users cannot grant themselves premium.
do $$ begin
  begin
    insert into public.user_entitlements (user_id, entitlement, source, active)
      values ('00000000-0000-0000-0000-00000000000c', 'premium', 'hack', true);
    raise exception 'FAIL: self-granted entitlement';
  exception when insufficient_privilege then null; end;
end $$;

-- Signed-out visitors (the future website) can read names but nothing personal.
reset request.jwt.claim.sub;
set role anon;
do $$ begin
  if (select count(*) from public.names) <> 3 then raise exception 'FAIL: anon cannot read names'; end if;
  if (select count(*) from public.name_interactions) <> 0 then raise exception 'FAIL: anon sees interactions'; end if;
end $$;

-- A disconnects; matches disappear for both.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select public.end_partnership();
do $$ begin
  if (select count(*) from public.partner_matches()) <> 0 then raise exception 'FAIL: matches after disconnect'; end if;
end $$;

-- Account deletion cascades personal data.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  if exists (select 1 from public.name_interactions where user_id = '00000000-0000-0000-0000-00000000000a') then
    raise exception 'FAIL: data survived account deletion';
  end if;
end $$;

select 'ALL DATABASE TESTS PASSED' as result;
