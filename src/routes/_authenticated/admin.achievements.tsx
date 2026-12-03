import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Achievement } from "@/lib/site.functions";
import { imageSrc } from "@/lib/images";
import { uploadImage } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/admin/achievements")({
  component: AchievementsAdmin,
});

/**
 * Generated Supabase types predate `achievements`, so the table is typed narrowly here
 * rather than hand-editing `src/integrations/supabase/types.ts`.
 */
type Err = { message: string } | null;
type Table = {
  select: (columns: string) => {
    order: (
      column: string,
      options: { ascending: boolean },
    ) => {
      order: (column: string) => PromiseLike<{ data: Achievement[] | null; error: Err }>;
    };
  };
  insert: (row: Record<string, unknown>) => PromiseLike<{ error: Err }>;
  update: (patch: Record<string, unknown>) => {
    eq: (column: string, value: string) => PromiseLike<{ error: Err }>;
  };
  delete: () => {
    eq: (column: string, value: string) => PromiseLike<{ error: Err }>;
  };
};
const achievementsTable = (supabase as unknown as { from: (table: string) => Table }).from(
  "achievements",
);

function AchievementsAdmin() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-achievements"],
    queryFn: async () => {
      const { data, error } = await achievementsTable
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-achievements"] });
    qc.invalidateQueries({ queryKey: ["site"] });
  };

  async function add() {
    const { error } = await achievementsTable.insert({
      title: "New achievement",
      description: "",
      year: String(new Date().getFullYear()),
      sort_order: data.length + 1,
      visible: false,
    });
    if (error) toast.error(error.message);
    else refresh();
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium">Achievements</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Exhibitions, awards and press. Visible entries appear under the About page.
          </p>
        </div>
        <Button onClick={add}>Add achievement</Button>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
          Nothing here yet. Add your first exhibition or award.
        </p>
      ) : (
        <div className="space-y-4">
          {data.map((a) => (
            <Row key={a.id} a={a} onChange={refresh} />
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ a, onChange }: { a: Achievement; onChange: () => void }) {
  const [d, setD] = useState(a);
  const [busy, setBusy] = useState(false);
  const dirty =
    d.title !== a.title ||
    d.description !== a.description ||
    d.year !== a.year ||
    d.image_url !== a.image_url ||
    d.sort_order !== a.sort_order;

  async function save(patch: Partial<Achievement>) {
    setBusy(true);
    const { error } = await achievementsTable.update(patch).eq("id", a.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Saved");
    onChange();
  }

  async function remove() {
    if (!confirm(`Delete “${a.title || "this achievement"}”?`)) return;
    const { error } = await achievementsTable.delete().eq("id", a.id);
    if (error) toast.error(error.message);
    else onChange();
  }

  async function upload(file?: File) {
    if (!file) return;
    try {
      const { url } = await uploadImage(file, d.title);
      setD({ ...d, image_url: url });
      toast.success("Photo uploaded — remember to save");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_100px_90px]">
        <div className="space-y-1">
          <Label htmlFor={`title-${a.id}`}>Title</Label>
          <Input
            id={`title-${a.id}`}
            value={d.title}
            placeholder="10th Art Exhibition"
            onChange={(e) => setD({ ...d, title: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`year-${a.id}`}>Year</Label>
          <Input
            id={`year-${a.id}`}
            value={d.year}
            placeholder="2026"
            onChange={(e) => setD({ ...d, year: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`order-${a.id}`}>Order</Label>
          <Input
            id={`order-${a.id}`}
            type="number"
            aria-label="Order"
            value={d.sort_order}
            onChange={(e) => setD({ ...d, sort_order: Number(e.target.value) || 0 })}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`desc-${a.id}`}>Description (blank line between paragraphs)</Label>
        <Textarea
          id={`desc-${a.id}`}
          rows={4}
          value={d.description}
          onChange={(e) => setD({ ...d, description: e.target.value })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {d.image_url ? (
          <img
            src={imageSrc(d.image_url)}
            alt=""
            className="h-20 w-20 rounded-md object-cover outline-1 -outline-offset-1 outline-black/5"
          />
        ) : (
          <span className="text-xs text-muted-foreground">No photo</span>
        )}
        <Input
          type="file"
          accept="image/*"
          aria-label="Achievement photo"
          className="max-w-xs"
          onChange={(e) => upload(e.target.files?.[0])}
        />
        {d.image_url && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setD({ ...d, image_url: "" })}
          >
            Remove photo
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={a.visible} onCheckedChange={(v) => save({ visible: v })} /> Visible on
          site
        </label>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" className="text-destructive" onClick={remove}>
            Delete
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!dirty || busy}
            onClick={() =>
              save({
                title: d.title,
                description: d.description,
                year: d.year,
                image_url: d.image_url,
                sort_order: d.sort_order,
              })
            }
          >
            {busy ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
