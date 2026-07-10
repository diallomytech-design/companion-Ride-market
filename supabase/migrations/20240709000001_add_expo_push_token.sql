-- Adds a nullable Expo push token column so Edge Functions can notify a user
-- (new message, new ride request, offer accepted/declined) even when the app
-- isn't open. No RLS/grant changes needed: `users`' existing self-update
-- policy (auth.uid() = id) has no column-level lockdown (unlike drivers/trips,
-- which do restrict specific columns), so a client-side update of this column
-- by its owner is already permitted.

ALTER TABLE users ADD COLUMN expo_push_token TEXT;
