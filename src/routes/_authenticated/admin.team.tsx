import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fieldErrors, passwordChangeInput } from "@/lib/schemas/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

      <PasswordCard />
    </div>
  );
}

/** Change the password of the account that is signed in right now. */
function PasswordCard() {
  const { session } = Route.useRouteContext();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    const parsed = passwordChangeInput.safeParse({
      currentPassword: current,
      newPassword: next,
      confirmPassword: confirm,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    if (!session.email) {
      setNotice("This session has no email address, so the password cannot be checked.");
      return;
    }

    setBusy(true);
    // Re-authenticate first: Supabase needs the current password before it will replace it.
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: session.email,
      password: parsed.data.currentPassword,
    });
    if (signInError) {
      setBusy(false);
      setErrors({ currentPassword: "That is not your current password." });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
    setBusy(false);
    if (error) {
      setNotice(error.message);
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    toast.success("Password updated — use the new one next time you sign in.");
  }

  return (
    <form onSubmit={submit} className="mt-10 rounded-lg border border-border p-6">
      <h2 className="font-display text-xl font-medium">Your password</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Signed in as {session.email ?? "this account"}. Changing it signs out other devices.
      </p>

      <div className="mt-6 space-y-4">
        <PasswordField
          id="current-password"
          label="Current password"
          autoComplete="current-password"
          value={current}
          onChange={setCurrent}
          error={errors["currentPassword"]}
        />
        <PasswordField
          id="new-password"
          label="New password"
          autoComplete="new-password"
          value={next}
          onChange={setNext}
          error={errors["newPassword"]}
          hint="At least 8 characters, with letters and numbers."
        />
        <PasswordField
          id="confirm-password"
          label="Repeat new password"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          error={errors["confirmPassword"]}
        />
      </div>

      <Button type="submit" className="mt-6" disabled={busy}>
        {busy ? "Saving..." : "Change password"}
      </Button>
      {notice && (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {notice}
        </p>
      )}
    </form>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  hint?: string;
  autoComplete: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
