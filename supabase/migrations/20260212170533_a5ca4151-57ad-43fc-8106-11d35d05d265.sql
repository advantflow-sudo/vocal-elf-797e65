-- Replace overly permissive insert policy with a scoped one
DROP POLICY IF EXISTS "Service role can insert messages" ON public.whatsapp_messages;

-- Allow authenticated users to insert messages linked to themselves
CREATE POLICY "Users can insert own messages"
ON public.whatsapp_messages
FOR INSERT
WITH CHECK (auth.uid() = user_id);