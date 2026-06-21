-- Store WhatsApp conversation messages
CREATE TABLE public.whatsapp_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone_number TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('incoming', 'outgoing')),
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

-- Allow the service role (edge functions) to insert/read
-- No user-level RLS needed since this is managed by the backend
CREATE POLICY "Service role full access" ON public.whatsapp_messages
  FOR ALL USING (true) WITH CHECK (true);

-- Index for quick lookups by phone number
CREATE INDEX idx_whatsapp_messages_phone ON public.whatsapp_messages (phone_number, created_at DESC);