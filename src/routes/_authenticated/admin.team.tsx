import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/team")({
  component: TeamAdmin,
});

function TeamAdmin() {
  const { session } = Route.useRouteContext();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const { data = [] } = useQuery({
    queryKey: ["admins"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_admins");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admins"] });

  async function add(e: FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase.rpc("grant_admin_by_email", { _email: email.trim() });
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data) {
      toast.error("No account with that email yet — ask them to create one at /auth first.");
      return;
    }
    toast.success("Admin added");
    setEmail("");
    refresh();
  }
  async function remove(id: string) {
    const { error } = await supabase.rpc("revoke_admin", { _user_id: id });
    if (error) {
      toast.error(error.message);
      return;
    }
    refresh();
  }

  return (
    <div className="max-w-xl">
      <h1 className="font-display text-3xl font-medium">Team</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Invite the person from Supabase → Authentication → Users, then add their email here to give
        them studio access. Accounts cannot be created from this site.
      </p>
      <form onSubmit={add} className="mt-6 flex gap-2">
        <Input
          type="email"
          required
          placeholder="helper@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit">Add admin</Button>
      </form>
      <ul className="mt-8 divide-y divide-border rounded-lg border border-border">
        {data.map((a) => (
          <li key={a.user_id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>
              {a.email}
              {a.user_id === session.userId ? " (you)" : ""}
            </span>
            {a.user_id !== session.userId && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => remove(a.user_id)}
              >
                Remove
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
