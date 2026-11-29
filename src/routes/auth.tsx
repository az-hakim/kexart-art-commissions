import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getAdminSession } from "@/lib/admin.functions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: `Studio sign in — ${BRAND.titleSuffix}` },
      {
        name: "description",
        content: "Sign in to manage the gallery, site content and commissions.",
      },
      { property: "og:title", content: `Studio sign in — ${BRAND.titleSuffix}` },
      { property: "og:description", content: "Sign in to the studio admin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { denied?: "no-access" } =>
    search["denied"] === "no-access" ? { denied: "no-access" } : {},
  component: AuthPage,
});

type Status = "idle" | "checking" | "signed-in-no-access";

function AuthPage() {
  const navigate = useNavigate();
  // Bracket access: the search object is index-signed by the router.
  const denied = Route.useSearch()["denied"];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("checking");
  const [bootstrapBusy, setBootstrapBusy] = useState(false);

  // Send already-signed-in people where they belong instead of showing a dead form.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        if (!cancelled) setStatus("idle");
        return;
      }
      try {
        const session = await getAdminSession();
        if (cancelled) return;
        if (session.isAdmin) navigate({ to: "/admin", replace: true });
        else setStatus("signed-in-no-access");
      } catch {
        if (!cancelled) setStatus("idle");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      setMsg(error.message);
      return;
    }
    try {
      const session = await getAdminSession();
      setBusy(false);
      if (session.isAdmin) navigate({ to: "/admin", replace: true });
      else setStatus("signed-in-no-access");
    } catch {
      setBusy(false);
      setMsg("Signed in, but studio access could not be verified. Please try again.");
    }
  }

  /** One-time setup for a fresh project: the database only allows this when nobody is admin yet. */
  async function claimStudio() {
    setBootstrapBusy(true);
    setMsg(null);
    const { error } = await supabase.rpc("claim_first_admin");
    if (error) {
      setBootstrapBusy(false);
      setMsg(error.message);
      return;
    }
    try {
      const session = await getAdminSession();
      if (session.isAdmin) {
        navigate({ to: "/admin", replace: true });
        return;
      }
    } catch {
      // fall through to the message below
    }
    setBootstrapBusy(false);
    setMsg("This account still has no studio access. Ask the owner for an invitation.");
  }

  async function signOut() {
    await supabase.auth.signOut();
    setStatus("idle");
    setMsg(null);
    // Drop ?denied=… so the message does not outlive the session it described.
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <p className="eyebrow mb-3 text-center">
          {BRAND.name} {BRAND.suffix}
        </p>
        <h1 className="mb-8 text-center font-display text-3xl font-medium">Sign in</h1>

        {status === "signed-in-no-access" ? (
          <div className="space-y-4 rounded-lg border border-border bg-card p-6 text-center">
            <p className="font-display text-xl">No studio access</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              This account is signed in but is not a studio admin. Access is by invitation — ask the
              studio owner to add your email on the Team page.
            </p>
            <div className="flex flex-col gap-2">
              <Button variant="outline" onClick={signOut}>
                Sign out
              </Button>
              <button
                onClick={claimStudio}
                disabled={bootstrapBusy}
                className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {bootstrapBusy ? "Setting up..." : "First-time setup: make this the studio admin"}
              </button>
            </div>
            {msg && <p className="text-sm text-destructive">{msg}</p>}
          </div>
        ) : (
          <>
            <form
              onSubmit={submit}
              className="space-y-4 rounded-lg border border-border bg-card p-6"
            >
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy || status === "checking"}>
                {busy || status === "checking" ? "Please wait..." : "Sign in"}
              </Button>
              {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
              {denied && !msg && (
                <p className="text-sm text-destructive">
                  That account does not have studio access.
                </p>
              )}
            </form>
            <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
              Accounts are invite-only. Need access? Ask the studio owner to invite your email.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
