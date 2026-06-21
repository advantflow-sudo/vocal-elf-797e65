-- Drop overly permissive policy
DROP POLICY "Service role full access" ON public.whatsapp_messages;

-- Only allow authenticated users (admin) to read messages from dashboard
CREATE POLICY "Authenticated users can read messages" ON public.whatsapp_messages
  FOR SELECT USING (auth.role() = 'authenticated');

-- Service role handles inserts via edge functions (bypasses RLS)
-- No INSERT policy needed for anon/authenticated since edge functions use service role