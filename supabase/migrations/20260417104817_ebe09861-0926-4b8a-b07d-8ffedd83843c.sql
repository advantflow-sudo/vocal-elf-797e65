CREATE TABLE public.booking_audit_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  action TEXT NOT NULL,
  appointment_id UUID,
  client_name TEXT,
  service TEXT,
  appointment_date DATE,
  appointment_time TIME,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.booking_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view all audit logs"
ON public.booking_audit_log
FOR SELECT
TO authenticated
USING (public.is_owner(auth.uid()));

CREATE POLICY "Owners can insert audit logs"
ON public.booking_audit_log
FOR INSERT
TO authenticated
WITH CHECK (public.is_owner(auth.uid()) AND auth.uid() = user_id);

CREATE INDEX idx_booking_audit_log_created_at ON public.booking_audit_log(created_at DESC);