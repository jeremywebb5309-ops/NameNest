# Supabase Edge Functions (planned)

Nothing is deployed yet. Planned server-side functions, in build order:

| Function | Phase | Purpose |
| --- | --- | --- |
| `revenuecat-webhook` | 3 | Verify RevenueCat webhooks, write `purchase_events` (idempotent on `provider_event_id`), update `user_entitlements`. |
| `ai-naming-assistant` | 3 | Call the AI provider server-side with structured output, validate against the names table, enforce per-user limits via `ai_usage`, cache common prompts. |
| `export-my-data` | 2 | Return all of a user's personal rows as JSON (data export request). |

Secrets (e.g. `OPENAI_API_KEY`) are set with `supabase secrets set` and are never shipped in the app.
