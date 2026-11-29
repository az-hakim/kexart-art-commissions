import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Database } from "@/integrations/supabase/types";

type Commission = Database["public"]["Tables"]["commissions"]["Row"] & {
  artworks?: { title: string } | null;
};

export const Route = createFileRoute("/_authenticated/admin/")({
  component: CommissionsAdmin,
});

const statuses = [
  ["new", "New"],
  ["in_discussion", "In discussion"],
  ["accepted", "Accepted"],
  ["in_progress", "In progress"],
  ["completed", "Completed"],
  ["declined", "Declined"],
] as const;
const label = (s: string) => statuses.find(([k]) => k === s)?.[1] ?? s;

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
      return data;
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
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-commissions"] });

  async function update(patch: Partial<Commission>) {
    const { artworks: _a, ...clean } = patch;
    const { error } = await supabase.from("commissions").update(clean).eq("id", c.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Saved");
    refresh();
  }
  async function remove() {
    if (!confirm(`Delete the request from ${c.name}?`)) return;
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
          <SelectTrigger className="w-44">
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
      <div className="mt-4 space-y-2">
        <Textarea
          rows={2}
          placeholder="Private notes (price quoted, deadlines...)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="flex justify-between">
          <Button variant="ghost" size="sm" onClick={remove} className="text-destructive">
            Delete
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
  );
}
