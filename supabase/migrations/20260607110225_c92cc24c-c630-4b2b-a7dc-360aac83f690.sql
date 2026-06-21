
-- Lock down Supabase Realtime so only the owner can subscribe to topics
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner can receive realtime broadcasts" ON realtime.messages;
CREATE POLICY "Owner can receive realtime broadcasts"
ON realtime.messages
FOR SELECT
TO authenticated
USING (public.is_owner(auth.uid()));

DROP POLICY IF EXISTS "Owner can send realtime broadcasts" ON realtime.messages;
CREATE POLICY "Owner can send realtime broadcasts"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (public.is_owner(auth.uid()));
