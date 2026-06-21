import { supabase } from "@/integrations/supabase/client";

export type AuditAction = "confirm" | "reject" | "snooze" | "unsnooze" | "snooze_auto_cleared";

interface LogParams {
  action: AuditAction;
  appointment_id?: string;
  client_name?: string;
  service?: string;
  appointment_date?: string;
  appointment_time?: string;
  notes?: string;
}

export const logBookingAction = async (params: LogParams) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await (supabase.from as any)("booking_audit_log").insert({
      user_id: user.id,
      action: params.action,
      appointment_id: params.appointment_id ?? null,
      client_name: params.client_name ?? null,
      service: params.service ?? null,
      appointment_date: params.appointment_date ?? null,
      appointment_time: params.appointment_time ?? null,
      notes: params.notes ?? null,
    });
  } catch (e) {
    console.warn("Audit log failed:", e);
  }
};
