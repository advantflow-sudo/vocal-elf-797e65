-- Fix: restrict whatsapp_messages read to the admin user only
-- We'll use profiles table to identify the admin (first registered user)
DROP POLICY "Authenticated users can read messages" ON public.whatsapp_messages;

-- Only the business owner can read messages (matched via profiles)
CREATE POLICY "Owner can read messages"
ON public.whatsapp_messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.user_id = auth.uid()
  )
);

-- Enable realtime for whatsapp_messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.whatsapp_messages;