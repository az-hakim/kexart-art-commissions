import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Testimonial } from "@/lib/site.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/admin/testimonials")({
  component: TestimonialsAdmin,
});

function TestimonialsAdmin() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .order("sort_order")
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    qc.invalidateQueries({ queryKey: ["site"] });
  };

  async function add() {
    const { error } = await supabase.from("testimonials").insert({
      quote: "New testimonial",
      author: "Client name",
      sort_order: data.length + 1,
      visible: false,
    });
    if (error) toast.error(error.message);
    else refresh();
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium">Testimonials</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Visible quotes appear on the home page.
          </p>
        </div>
        <Button onClick={add}>Add testimonial</Button>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <div className="space-y-4">
          {data.map((t) => (
            <Row key={t.id} t={t} onChange={refresh} />
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ t, onChange }: { t: Testimonial; onChange: () => void }) {
  const [d, setD] = useState(t);
  const dirty =
    d.quote !== t.quote ||
    d.author !== t.author ||
    d.role !== t.role ||
    d.sort_order !== t.sort_order;
  async function save(patch: Partial<Testimonial>) {
    const { error } = await supabase.from("testimonials").update(patch).eq("id", t.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Saved");
    onChange();
  }
  async function remove() {
    if (!confirm("Delete this testimonial?")) return;
    const { error } = await supabase.from("testimonials").delete().eq("id", t.id);
    if (error) toast.error(error.message);
    else onChange();
  }
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-5">
      <Textarea rows={2} value={d.quote} onChange={(e) => setD({ ...d, quote: e.target.value })} />
      <div className="grid grid-cols-[1fr_1fr_80px] gap-3">
        <Input
          value={d.author}
          placeholder="Name"
          onChange={(e) => setD({ ...d, author: e.target.value })}
        />
        <Input
          value={d.role}
          placeholder="e.g. Collector, London"
          onChange={(e) => setD({ ...d, role: e.target.value })}
        />
        <Input
          type="number"
          value={d.sort_order}
          aria-label="Order"
          onChange={(e) => setD({ ...d, sort_order: Number(e.target.value) })}
        />
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={t.visible} onCheckedChange={(v) => save({ visible: v })} /> Visible on
          site
        </label>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" className="text-destructive" onClick={remove}>
            Delete
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!dirty}
            onClick={() =>
              save({ quote: d.quote, author: d.author, role: d.role, sort_order: d.sort_order })
            }
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
