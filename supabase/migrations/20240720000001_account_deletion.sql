-- Real account deletion: never a hard row delete (would cascade-destroy
-- other people's shared trip/payment/message/review history via the
-- ON DELETE CASCADE chain from users -> drivers/trips/payments/messages/
-- reviews). Instead, delete-account (Edge Function) anonymizes this row in
-- place and bans the auth account from signing in again - see that
-- function for the full flow.

ALTER TABLE users ADD COLUMN deleted_at TIMESTAMPTZ;
