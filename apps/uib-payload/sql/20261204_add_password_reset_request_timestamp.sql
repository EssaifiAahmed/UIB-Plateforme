-- Payload includes this field in user queries when password reset throttling is enabled.
ALTER TABLE payload.users
  ADD COLUMN IF NOT EXISTS reset_password_requested_at timestamp(3) with time zone;
