-- Fix overly permissive RLS on whatsapp_messages
-- Drop the old policy that allows any authenticated user to read all messages
DROP POLICY IF EXISTS "Owner can read messages" ON public.whatsapp_messages;

-- Add a user_id column to link messages to the admin who owns them
ALTER TABLE public.whatsapp_messages ADD COLUMN IF NOT EXISTS user_id UUID;

-- Backfill existing messages with the first admin user
UPDATE public.whatsapp_messages 
SET user_id = (SELECT user_id FROM public.profiles LIMIT 1)
WHERE user_id IS NULL;

-- Create proper RLS policy scoped to the message owner
CREATE POLICY "Users can read own messages"
ON public.whatsapp_messages
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert messages"
ON public.whatsapp_messages
FOR INSERT
WITH CHECK (true);