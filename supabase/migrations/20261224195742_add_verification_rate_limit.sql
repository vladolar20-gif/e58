/*
# Rate limiting for Discord verification code checks

1. New Functions
- `check_verification_rate(p_ip text)` (SECURITY DEFINER): allows max 5 code-check attempts
  per IP per hour, to prevent brute-forcing 6-digit codes. Called by the public edge
  function route with the anon key. Uses its own small table; inserts a hit and returns
  whether the caller is still under the limit.
2. New Tables
- `verification_rate_hits`: one row per attempt (ip, created_at).
3. Security
- RLS enabled; no anon/authenticated policies (server-side only).
- Grant on table to service_role only; EXECUTE on the function to anon+authenticated
  (needed by the public route).
*/

CREATE TABLE IF NOT EXISTS verification_rate_hits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE verification_rate_hits ENABLE ROW LEVEL SECURITY;

GRANT INSERT, SELECT, DELETE ON verification_rate_hits TO service_role;

CREATE OR REPLACE FUNCTION check_verification_rate(p_ip text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count bigint;
BEGIN
  SELECT count(*) INTO recent_count
  FROM verification_rate_hits
  WHERE ip = p_ip AND created_at > now() - interval '1 hour';

  IF recent_count >= 5 THEN
    RETURN jsonb_build_object('allowed', false);
  END IF;

  INSERT INTO verification_rate_hits (ip) VALUES (p_ip);
  DELETE FROM verification_rate_hits WHERE created_at < now() - interval '2 hours';

  RETURN jsonb_build_object('allowed', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION check_verification_rate(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION check_verification_rate(text) TO anon, authenticated;
