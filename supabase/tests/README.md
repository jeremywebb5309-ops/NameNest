# Database tests

`00_supabase_stub.sql` imitates the small part of Supabase that the migration
relies on (an `auth.users` table, `auth.uid()`, and the `anon` /
`authenticated` roles) so the schema and its row-level security can be tested
with plain PostgreSQL. It is never deployed.

Run against a throwaway database:

```bash
createdb nestofnames_test
psql -d nestofnames_test -v ON_ERROR_STOP=1 \
  -f supabase/tests/00_supabase_stub.sql \
  -f supabase/migrations/20261209000000_initial_schema.sql \
  -f supabase/migrations/20261214000000_accounts_and_partners.sql \
  -f supabase/migrations/20261218133000_revoke_anon_partner_member_check.sql \
  -f supabase/tests/10_rls.sql \
  -f supabase/tests/20_accounts_partners.sql
```
