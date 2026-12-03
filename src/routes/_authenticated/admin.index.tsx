import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DEPOSIT_METHODS, emailCommissionUpdate, STATUS_LABELS } from "@/lib/commission.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Database } from "@/integrations/supabase/types";

/** Deposit columns are newer than the generated types; kept here until they are regenerated. */
type DepositFields = {
  deposit_method: string;
  deposit_reference: string;
  deposit_proof: string;
  deposit_submitted_at: string | null;
  deposit_confirmed_at: string | null;
  deposit_rejected_at: string | null;
};
type Commission = Database["public"]["Tables"]["commissions"]["Row"] &
  DepositFields & {
    artworks?: { title: string } | null;
  };
type Message = Database["public"]["Tables"]["commission_messages"]["Row"];

export const Route = createFileRoute("/_authenticated/admin/")({
  component: CommissionsAdmin,
});

const statuses = Object.entries(STATUS_LABELS);
const label = (s: string) => STATUS_LABELS[s] ?? s;

function CommissionsAdmin() {
  const [filter, setFilter] = useState("all");
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-commissions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commissions")
        .select("*, artworks(title)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as Commission[];
    },
  });
  const visible = filter === "all" ? data : data.filter((c) => c.status === filter);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium">Commission requests</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.filter((c) => c.status === "new").length} new · {data.length} total
          </p>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {statuses.map(([k, l]) => (
              <SelectItem key={k} value={k}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : visible.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          No commission requests yet.
        </p>
      ) : (
        <div className="space-y-4">
          {visible.map((c) => (
            <CommissionRow key={c.id} c={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function CommissionRow({ c }: { c: Commission }) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState(c.notes);
  const [quote, setQuote] = useState({
    quoted_total: c.quoted_total,
    deposit_amount: c.deposit_amount,
    eta: c.eta,
    public_note: c.public_note,
  });
  const [open, setOpen] = useState(false);
  const [depositBusy, setDepositBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-commissions"] });

  const trackingUrl =
    typeof window === "undefined" ? "" : `${window.location.origin}/track/${c.access_token}`;

  async function update(patch: Partial<Commission>) {
    const { artworks: _a, ...clean } = patch;
    const { error } = await supabase
      .from("commissions")
      .update(clean as Database["public"]["Tables"]["commissions"]["Update"])
      .eq("id", c.id);
    if (error) {
      toast.error(error.message);
      return false;
    }
    toast.success("Saved");
    refresh();
    return true;
  }

  async function confirmDeposit() {
    setDepositBusy(true);
    const ok = await update({
      status: "in_progress",
      deposit_confirmed_at: new Date().toISOString(),
    });
    setDepositBusy(false);
    if (ok) await emailCustomer();
  }

  async function rejectDeposit() {
    if (!confirm("Mark this deposit as not received? The customer can send a new reference."))
      return;
    setDepositBusy(true);
    await update({
      status: "accepted",
      deposit_confirmed_at: null,
      deposit_rejected_at: new Date().toISOString(),
    });
    setDepositBusy(false);
  }

  async function saveQuote() {
    const { error } = await supabase
      .from("commissions")
      .update({ ...quote, updated_at: new Date().toISOString() })
      .eq("id", c.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Quote saved");
      refresh();
    }
  }

  async function emailCustomer() {
    const result = await emailCommissionUpdate({ data: { id: c.id, note: quote.public_note } });
    if (result.ok) toast.success("Update emailed to the customer");
    else toast.error(result.message);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      toast.success("Tracking link copied");
    } catch {
      toast.error("Could not copy — select the link manually");
    }
  }

  async function remove() {
    if (!confirm(`Delete the request from ${c.name}? This cannot be undone.`)) return;
    const { error } = await supabase.from("commissions").delete().eq("id", c.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    refresh();
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-display text-lg">{c.name}</p>
          <a
            href={`mailto:${c.email}`}
            className="text-sm text-accent underline underline-offset-4"
          >
            {c.email}
          </a>
          <p className="mt-1 text-xs text-muted-foreground">
            {c.inquiry_type}
            {c.artworks ? ` · "${c.artworks.title}"` : ""} ·{" "}
            {new Date(c.created_at).toLocaleString()}
          </p>
        </div>
        <Select value={c.status} onValueChange={(v) => update({ status: v })}>
          <SelectTrigger className="w-52">
            <SelectValue>{label(c.status)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {statuses.map(([k, l]) => (
              <SelectItem key={k} value={k}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{c.message}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <button onClick={copyLink} className="underline underline-offset-4 hover:text-foreground">
          Copy tracking link
        </button>
        <span>·</span>
        <button
          onClick={() => setOpen((o) => !o)}
          className="underline underline-offset-4 hover:text-foreground"
        >
          {open ? "Hide details" : "Quote, messages & notes"}
        </button>
      </div>

      {open && (
        <div className="mt-5 space-y-5 border-t border-border pt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs uppercase tracking-wider text-muted-foreground">
              Total
              <Input
                value={quote.quoted_total}
                onChange={(e) => setQuote({ ...quote, quoted_total: e.target.value })}
                placeholder="৳45,000"
              />
            </label>
            <label className="space-y-1 text-xs uppercase tracking-wider text-muted-foreground">
              Deposit
              <Input
                value={quote.deposit_amount}
                onChange={(e) => setQuote({ ...quote, deposit_amount: e.target.value })}
                placeholder="50%"
              />
            </label>
            <label className="space-y-1 text-xs uppercase tracking-wider text-muted-foreground">
              Delivery
              <Input
                value={quote.eta}
                onChange={(e) => setQuote({ ...quote, eta: e.target.value })}
                placeholder="6 weeks"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs uppercase tracking-wider text-muted-foreground">
            Message shown to the customer
            <Textarea
              rows={2}
              value={quote.public_note}
              onChange={(e) => setQuote({ ...quote, public_note: e.target.value })}
              placeholder="Great brief — here is the quote. I can start once the deposit is in."
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={saveQuote}>
              Save quote
            </Button>
            <Button size="sm" onClick={emailCustomer}>
              Email update
            </Button>
          </div>

          {(c.deposit_reference || c.status === "accepted" || c.status === "deposit_review") && (
            <div className="rounded-md border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Deposit</p>
                {c.deposit_confirmed_at ? (
                  <span className="text-xs">
                    Confirmed {new Date(c.deposit_confirmed_at).toLocaleDateString()}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {c.deposit_reference
                      ? "Waiting for your confirmation"
                      : "Waiting for the customer"}
                  </span>
                )}
              </div>
              {c.deposit_reference ? (
                <>
                  <p className="mt-2 text-sm">
                    <span className="font-medium">
                      {DEPOSIT_METHODS[c.deposit_method] ?? c.deposit_method}
                    </span>{" "}
                    · {c.deposit_reference}
                    {c.deposit_submitted_at &&
                      ` · ${new Date(c.deposit_submitted_at).toLocaleString()}`}
                  </p>
                  {c.deposit_proof && (
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {c.deposit_proof}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No transaction ID yet.</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={confirmDeposit}
                  disabled={depositBusy || !c.deposit_reference || Boolean(c.deposit_confirmed_at)}
                >
                  Confirm deposit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={rejectDeposit}
                  disabled={depositBusy || !c.deposit_reference || Boolean(c.deposit_confirmed_at)}
                >
                  Not received
                </Button>
              </div>
            </div>
          )}

          <MessageThread commissionId={c.id} />

          <div className="space-y-2">
            <Textarea
              rows={2}
              placeholder="Private notes (price quoted, deadlines...)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="flex justify-between">
              <Button variant="ghost" size="sm" onClick={remove} className="text-destructive">
                Delete request
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={notes === c.notes}
                onClick={() => update({ notes })}
              >
                Save notes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MessageThread({ commissionId }: { commissionId: string }) {
  const qc = useQueryClient();
  const key = ["admin-messages", commissionId];
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const { data = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commission_messages")
        .select("*")
        .eq("commission_id", commissionId)
        .order("created_at");
      if (error) throw error;
      return data as Message[];
    },
  });

  async function send() {
    if (!body.trim()) return;
    setSending(true);
    const { error } = await supabase
      .from("commission_messages")
      .insert({ commission_id: commissionId, sender: "artist", body: body.trim() });
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setBody("");
    qc.invalidateQueries({ queryKey: key });
  }

  return (
    <div className="space-y-3">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">Conversation</p>
      {data.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}
      {data.map((m) => (
        <div
          key={m.id}
          className={
            m.sender === "artist"
              ? "rounded-md bg-secondary/60 p-3 text-sm"
              : "rounded-md border border-border p-3 text-sm"
          }
        >
          <p className="mb-1 text-xs text-muted-foreground">
            {m.sender === "artist" ? "You" : "Customer"} · {new Date(m.created_at).toLocaleString()}
          </p>
          <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
        </div>
      ))}
      <div className="flex gap-2">
        <Input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Reply to the customer…"
          maxLength={4000}
        />
        <Button size="sm" onClick={send} disabled={sending || !body.trim()}>
          Send
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Replies appear on the customer's tracking page the next time they open it.
      </p>
    </div>
  );
}
