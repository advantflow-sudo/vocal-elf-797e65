import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Shield, UserPlus, Trash2, Crown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";

interface AdminRow {
  user_id: string;
  email: string;
  granted_at: string;
}

const AdminManagement = () => {
  const { user } = useAuth();
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [working, setWorking] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase.rpc as any)("list_admin_users");
    if (error) {
      toast.error(error.message);
      setAdmins([]);
    } else {
      setAdmins((data as AdminRow[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const grant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setWorking(true);
    const { error } = await (supabase.rpc as any)("grant_admin_role", { target_email: email.trim() });
    setWorking(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`${email.trim()} promoted to admin`);
    setEmail("");
    load();
  };

  const revoke = async (row: AdminRow) => {
    if (row.user_id === user?.id) {
      toast.error("You cannot revoke your own admin role");
      return;
    }
    if (!confirm(`Revoke admin access from ${row.email}?`)) return;
    const { error } = await (supabase.rpc as any)("revoke_admin_role", { target_user_id: row.user_id });
    if (error) { toast.error(error.message); return; }
    toast.success("Admin role revoked");
    load();
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Admin Management</h1>
          <p className="font-body text-sm text-muted-foreground">Promote trusted users to admin access</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" /> Promote a user
          </CardTitle>
          <CardDescription>
            The user must already have an account. Enter their sign-in email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={grant} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Label htmlFor="email" className="sr-only">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="person@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={working}>
              {working ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              Grant admin
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Crown className="w-5 h-5 text-primary" /> Current admins
          </CardTitle>
          <CardDescription>
            {loading ? "Loading…" : `${admins.length} admin${admins.length === 1 ? "" : "s"} with full dashboard access`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading && <div className="text-center text-muted-foreground py-6"><Loader2 className="w-5 h-5 animate-spin inline" /></div>}
          {!loading && admins.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">No admins found.</p>
          )}
          {admins.map((a) => (
            <div key={a.user_id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/50">
              <div className="min-w-0">
                <div className="font-medium truncate">{a.email}</div>
                <div className="text-xs text-muted-foreground">
                  Since {new Date(a.granted_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  {a.user_id === user?.id && <span className="ml-2 text-primary">· you</span>}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => revoke(a)}
                disabled={a.user_id === user?.id}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4" />
                Revoke
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminManagement;
