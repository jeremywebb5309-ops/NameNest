-- Signed-out visitors don't need the partner membership check. The shared
-- shortlist policies that use it apply to signed-in users only, so only they
-- keep execute. (Flagged by Supabase's security advisor; already applied to the
-- live project on Dec 18, 2026.)
revoke execute on function public.is_active_partner_member(uuid) from public, anon;
grant execute on function public.is_active_partner_member(uuid) to authenticated;
