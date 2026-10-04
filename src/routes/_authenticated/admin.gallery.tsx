import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { imageSrc } from "@/lib/images";
import type { Artwork } from "@/lib/site.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/gallery")({
  component: GalleryAdmin,
});

type Draft = Omit<Artwork, "id" | "created_at"> & { id?: string };
const empty: Draft = {
  title: "", category: "Abstract", year: new Date().getFullYear(), medium: "", description: "",
  image_url: "", sold: false, featured: false, sort_order: 0,
};

function GalleryAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Draft | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-artworks"],
    queryFn: async () => {
      const { data, error } = await supabase.from("artworks").select("*").order("sort_order").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-artworks"] });
    qc.invalidateQueries({ queryKey: ["site"] });
  };

  async function remove(w: Artwork) {
    if (!confirm(`Delete "${w.title}"?`)) return;
    const { error } = await supabase.from("artworks").delete().eq("id", w.id);
    if (error) { toast.error(error.message); return; }
    if (w.image_url && !w.image_url.startsWith("/")) await supabase.storage.from("artworks").remove([w.image_url]);
    refresh();
  }

  return (
    <div>
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium">Gallery</h1>
          <p className="mt-1 text-sm text-muted-foreground">{data.length} artworks</p>
        </div>
        <Button onClick={() => setEditing({ ...empty, sort_order: data.length + 1 })}>Add artwork</Button>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((w) => (
            <div key={w.id} className="overflow-hidden rounded-lg border border-border bg-card">
              <img src={imageSrc(w.image_url)} alt={w.title} className="aspect-square w-full bg-secondary object-cover" />
              <div className="p-4">
                <p className="font-display text-lg">{w.title}</p>
                <p className="text-xs text-muted-foreground">
                  {w.category} · {w.year}{w.featured ? " · Featured" : ""}{w.sold ? " · Sold" : ""}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditing(w)}>Edit</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(w)}>Delete</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? "Edit artwork" : "New artwork"}</DialogTitle></DialogHeader>
          {editing && <ArtworkForm initial={editing} onDone={() => { setEditing(null); refresh(); }} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ArtworkForm({ initial, onDone }: { initial: Draft; onDone: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    let image_url = d.image_url;
    if (file) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("artworks").upload(path, file, { contentType: file.type });
      if (error) { setBusy(false); { toast.error(error.message); return; } }
      image_url = path;
    }
    if (!image_url) { setBusy(false); { toast.error("Please choose an image"); return; } }
    const { id, ...rest } = d;
    const payload = { ...rest, image_url };
    const { error } = id
      ? await supabase.from("artworks").update(payload).eq("id", id)
      : await supabase.from("artworks").insert(payload);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Artwork saved");
    onDone();
  }

  const preview = file ? URL.createObjectURL(file) : imageSrc(d.image_url);
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label>Image</Label>
        {preview && <img src={preview} alt="" className="aspect-square w-40 rounded-md object-cover" />}
        <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <div className="space-y-2"><Label>Title</Label><Input required value={d.title} onChange={(e) => set("title", e.target.value)} /></div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2"><Label>Category</Label><Input required value={d.category} onChange={(e) => set("category", e.target.value)} placeholder="Abstract, Portrait..." /></div>
        <div className="space-y-2"><Label>Year</Label><Input type="number" value={d.year} onChange={(e) => set("year", Number(e.target.value))} /></div>
      </div>
      <div className="space-y-2"><Label>Medium</Label><Input value={d.medium} onChange={(e) => set("medium", e.target.value)} placeholder="Oil on canvas" /></div>
      <div className="space-y-2"><Label>Description</Label><Textarea rows={3} value={d.description} onChange={(e) => set("description", e.target.value)} /></div>
      <div className="space-y-2"><Label>Display order</Label><Input type="number" value={d.sort_order} onChange={(e) => set("sort_order", Number(e.target.value))} /></div>
      <div className="flex gap-8">
        <label className="flex items-center gap-2 text-sm"><Switch checked={d.featured} onCheckedChange={(v) => set("featured", v)} /> Show on home page</label>
        <label className="flex items-center gap-2 text-sm"><Switch checked={d.sold} onCheckedChange={(v) => set("sold", v)} /> Sold</label>
      </div>
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving..." : "Save artwork"}</Button>
    </form>
  );
}
