-- Behavioural tests for the Phase 2 migration (accounts, sync, partner matching).
-- Run after both migrations and 10_rls.sql. Any failed assertion raises an exception.
\set ON_ERROR_STOP on
grant all on all tables in schema public to anon, authenticated;

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000d'),
  ('00000000-0000-0000-0000-00000000000e');

-- D: likes are stored by name id even though the cloud names table doesn't list them.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
insert into public.profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000d', 'Dee');
insert into public.name_interactions (user_id, name_id, decision) values
  ('00000000-0000-0000-0000-00000000000d', 'zara-girl', 'like'),
  ('00000000-0000-0000-0000-00000000000d', 'milo-boy', 'like'),
  ('00000000-0000-0000-0000-00000000000d', 'ruby-girl', 'pass');
insert into public.favorites (user_id, name_id, position, shortlisted) values
  ('00000000-0000-0000-0000-00000000000d', 'zara-girl', 0, true);

do $$ begin
  begin
    insert into public.name_interactions values ('00000000-0000-0000-0000-00000000000d', 'Not An Id!', 'like', now());
    raise exception 'FAIL: accepted a malformed name id';
  exception when check_violation then null; end;
end $$;

-- The same unused invite code comes back instead of a new one each time.
select code as code_d from public.get_or_create_partner_invite() \gset
select set_config('test.code_d', :'code_d', false);
do $$ begin
  if (select code from public.get_or_create_partner_invite()) <> current_setting('test.code_d') then
    raise exception 'FAIL: invite code changed';
  end if;
  if (select count(*) from public.my_partner()) <> 0 then raise exception 'FAIL: partner before connecting'; end if;
end $$;

-- E joins with the code.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
insert into public.profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000e', 'Em');
insert into public.name_interactions (user_id, name_id, decision) values
  ('00000000-0000-0000-0000-00000000000e', 'zara-girl', 'like'),
  ('00000000-0000-0000-0000-00000000000e', 'ruby-girl', 'like'),
  ('00000000-0000-0000-0000-00000000000e', 'milo-boy', 'pass');
select public.accept_partner_invite(lower(:'code_d'));

do $$ begin
  if (select partner_name from public.my_partner()) is distinct from 'Dee' then raise exception 'FAIL: partner name for E'; end if;
  -- E still cannot read D's profile or favorites directly.
  if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL: read partner profile row'; end if;
  if (select count(*) from public.favorites) <> 0 then raise exception 'FAIL: read partner favorites'; end if;
  if (select array_agg(name_id) from public.partner_matches()) <> array['zara-girl'] then
    raise exception 'FAIL: wrong matches %', (select array_agg(name_id) from public.partner_matches());
  end if;
end $$;

-- D sees E, and cannot make a new invite while connected.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
do $$ begin
  if (select partner_name from public.my_partner()) is distinct from 'Em' then raise exception 'FAIL: partner name for D'; end if;
  begin
    perform public.get_or_create_partner_invite();
    raise exception 'FAIL: invite while connected';
  exception when others then
    if sqlerrm <> 'already connected to a partner' then raise; end if;
  end;
end $$;

-- Changing a decision moves updated_at.
reset role;
update public.name_interactions set updated_at = now() - interval '1 day'
  where user_id = '00000000-0000-0000-0000-00000000000d' and name_id = 'ruby-girl';
set role authenticated;
update public.name_interactions set decision = 'like'
  where user_id = '00000000-0000-0000-0000-00000000000d' and name_id = 'ruby-girl';
do $$ begin
  if (select updated_at from public.name_interactions where name_id = 'ruby-girl') < now() - interval '1 hour' then
    raise exception 'FAIL: updated_at did not move';
  end if;
  if (select count(*) from public.partner_matches()) <> 2 then raise exception 'FAIL: new match not found'; end if;
end $$;

-- Signed-out visitors can't call the account functions.
reset request.jwt.claim.sub;
set role anon;
do $$ begin
  begin
    perform public.delete_my_account();
    raise exception 'FAIL: anon called delete_my_account';
  exception when insufficient_privilege then null; end;
  begin
    perform public.my_partner();
    raise exception 'FAIL: anon called my_partner';
  exception when insufficient_privilege then null; end;
  begin
    perform public.is_active_partner_member('00000000-0000-0000-0000-000000000000');
    raise exception 'FAIL: anon called is_active_partner_member';
  exception when insufficient_privilege then null; end;
end $$;

-- E deletes their account from the app: their data goes, and D is no longer connected.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
select public.delete_my_account();
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
do $$ begin
  if (select count(*) from public.my_partner()) <> 0 then raise exception 'FAIL: still connected after partner deleted account'; end if;
  if (select count(*) from public.partner_matches()) <> 0 then raise exception 'FAIL: matches after partner deleted account'; end if;
  -- D can invite again.
  if (select count(*) from public.get_or_create_partner_invite()) <> 1 then raise exception 'FAIL: cannot invite again'; end if;
end $$;
reset role;
do $$ begin
  if exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000e') then raise exception 'FAIL: user not deleted'; end if;
  if exists (select 1 from public.name_interactions where user_id = '00000000-0000-0000-0000-00000000000e') then
    raise exception 'FAIL: likes survived account deletion';
  end if;
  if exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-00000000000e') then
    raise exception 'FAIL: profile survived account deletion';
  end if;
end $$;

select 'PHASE 2 DATABASE TESTS PASSED' as result;
