import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { supabase } from "@/integrations/supabase/client";
import { imageSrc } from "@/lib/images";
import { uploadImage, removeImage } from "@/lib/upload";
import type { Artwork, ArtworkImage } from "@/lib/site.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/gallery")({
  component: GalleryAdmin,
});

type Draft = Omit<Artwork, "id" | "created_at" | "deleted_at"> & { id?: string };

/**
 * `image_width` / `image_height` are real columns that the generated Supabase
 * types don't list yet (the schema is shared with another app and is deliberately
 * not regenerated), so artwork writes go through this narrow shape.
 */
const artworksTable = (
  supabase as unknown as {
    from: (table: "artworks") => {
      update: (values: Record<string, unknown>) => {
        eq: (column: string, value: string) => Promise<{ error: { message: string } | null }>;
      };
      insert: (values: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
    };
  }
).from("artworks");
const empty: Draft = {
  title: "",
  category: "Abstract",
  year: new Date().getFullYear(),
  medium: "",
  description: "",
  image_url: "",
  sold: false,
  featured: false,
  sort_order: 0,
  price: "",
  for_sale: false,
  dimensions: "",
};

function GalleryAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-artworks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("artworks")
        .select("*")
        .order("sort_order")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const active = data.filter((w) => !w.deleted_at);
  const deleted = data.filter((w) => w.deleted_at);
  const [order, setOrder] = useState<Artwork[]>([]);
  useEffect(() => setOrder(active), [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-artworks"] });
    qc.invalidateQueries({ queryKey: ["site"] });
  };

  async function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = order.findIndex((w) => w.id === e.active.id);
    const to = order.findIndex((w) => w.id === e.over!.id);
    const next = arrayMove(order, from, to);
    setOrder(next);
    const results = await Promise.all(
      next.map((w, i) =>
        supabase
          .from("artworks")
          .update({ sort_order: i + 1 })
          .eq("id", w.id),
      ),
    );
    if (results.some((r) => r.error)) toast.error("Could not save the new order");
    else toast.success("Order saved");
    refresh();
  }

  /** Soft delete: the work disappears from the site but can be restored. */
  async function archive(w: Artwork) {
    if (!confirm(`Remove "${w.title}" from the gallery? You can restore it from Removed.`)) return;
    const { error } = await supabase
      .from("artworks")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", w.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Moved to Removed");
    refresh();
  }

  async function restore(w: Artwork) {
    const { error } = await supabase.from("artworks").update({ deleted_at: null }).eq("id", w.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Restored");
    refresh();
  }

  /** Permanent delete — only offered for works already in Removed, confirmed twice. */
  async function purge(w: Artwork) {
    if (!confirm(`Delete "${w.title}" permanently?`)) return;
    if (!confirm("This removes the images too and cannot be undone. Continue?")) return;
    const { data: imgs } = await supabase
      .from("artwork_images")
      .select("image_url")
      .eq("artwork_id", w.id);
    const { error } = await supabase.from("artworks").delete().eq("id", w.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await Promise.all([w.image_url, ...(imgs ?? []).map((i) => i.image_url)].map(removeImage));
    toast.success("Deleted");
    refresh();
  }

  return (
    <div>
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium">Gallery</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {active.length} artworks · drag cards to reorder
          </p>
        </div>
        <div className="flex items-center gap-3">
          {deleted.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setShowDeleted((v) => !v)}>
              {showDeleted ? "Back to gallery" : `Removed (${deleted.length})`}
            </Button>
          )}
          <Button onClick={() => setEditing({ ...empty, sort_order: active.length + 1 })}>
            Add artwork
          </Button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : showDeleted ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            These works are hidden from the site. Restore one, or delete it permanently.
          </p>
          {deleted.map((w) => (
            <div
              key={w.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3"
            >
              <div className="flex items-center gap-3">
                <img
                  src={imageSrc(w.image_url)}
                  alt=""
                  className="h-14 w-14 rounded-md object-cover"
                />
                <div>
                  <p className="font-display text-lg">{w.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Removed {new Date(w.deleted_at!).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => restore(w)}>
                  Restore
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => purge(w)}
                >
                  Delete forever
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={order.map((w) => w.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {order.map((w) => (
                <SortableCard
                  key={w.id}
                  w={w}
                  onEdit={() => setEditing(w)}
                  onDelete={() => archive(w)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Edit artwork" : "New artwork"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <ArtworkForm
              initial={editing}
              onDone={() => {
                setEditing(null);
                refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SortableCard({
  w,
  onEdit,
  onDelete,
}: {
  w: Artwork;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: w.id,
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`overflow-hidden rounded-lg border border-border bg-card ${isDragging ? "z-10 shadow-lg" : ""}`}
    >
      <img
        {...attributes}
        {...listeners}
        src={imageSrc(w.image_url)}
        alt={w.title}
        className="aspect-square w-full cursor-grab touch-none bg-secondary object-cover active:cursor-grabbing"
      />
      <div className="p-4">
        <p className="font-display text-lg">{w.title}</p>
        <p className="text-xs text-muted-foreground">
          {[
            w.category,
            w.year,
            w.featured && "Featured",
            w.sold ? "Sold" : w.for_sale && (w.price || "For sale"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="outline" onClick={onEdit}>
            Edit
          </Button>
          <Button size="sm" variant="ghost" className="text-destructive" onClick={onDelete}>
            Remove
          </Button>
        </div>
      </div>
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
    try {
      const uploaded = file ? await uploadImage(file, d.title) : null;
      const image_url = uploaded?.url ?? d.image_url;
      if (!image_url) throw new Error("Please choose an image");
      const { id, ...rest } = d;
      // New uploads store the real size of their largest WebP copy so the grid and
      // detail page can reserve space before the image loads.
      const payload = {
        ...rest,
        image_url,
        ...(uploaded ? { image_width: uploaded.width, image_height: uploaded.height } : {}),
      };
      const { error } = id
        ? await artworksTable.update(payload).eq("id", id)
        : await artworksTable.insert(payload);
      if (error) throw error;
      toast.success("Artwork saved");
      onDone();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const preview = file ? URL.createObjectURL(file) : imageSrc(d.image_url);
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label>Main image</Label>
        {preview && (
          <img src={preview} alt="" className="aspect-square w-40 rounded-md object-cover" />
        )}
        <Input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      {d.id ? (
        <ExtraPhotos artworkId={d.id} title={d.title} />
      ) : (
        <p className="text-xs text-muted-foreground">Save first to add more photos.</p>
      )}
      <div className="space-y-2">
        <Label>Title</Label>
        <Input required value={d.title} onChange={(e) => set("title", e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Category</Label>
          <Input
            required
            value={d.category}
            onChange={(e) => set("category", e.target.value)}
            placeholder="Abstract, Portrait..."
          />
        </div>
        <div className="space-y-2">
          <Label>Year</Label>
          <Input
            type="number"
            value={d.year}
            onChange={(e) => set("year", Number(e.target.value))}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Medium</Label>
          <Input
            value={d.medium}
            onChange={(e) => set("medium", e.target.value)}
            placeholder="Oil on canvas"
          />
        </div>
        <div className="space-y-2">
          <Label>Size</Label>
          <Input
            value={d.dimensions}
            onChange={(e) => set("dimensions", e.target.value)}
            placeholder="60 × 80 cm"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea
          rows={3}
          value={d.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 items-end gap-4">
        <label className="flex items-center gap-2 pb-2 text-sm">
          <Switch checked={d.for_sale} onCheckedChange={(v) => set("for_sale", v)} /> For sale
        </label>
        <div className="space-y-2">
          <Label>Price</Label>
          <Input
            value={d.price}
            disabled={!d.for_sale}
            onChange={(e) => set("price", e.target.value)}
            placeholder="৳45,000 or $400"
          />
        </div>
      </div>
      <div className="flex gap-8">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={d.featured} onCheckedChange={(v) => set("featured", v)} /> Show on home
          page
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={d.sold} onCheckedChange={(v) => set("sold", v)} /> Sold
        </label>
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Saving..." : "Save artwork"}
      </Button>
    </form>
  );
}

function ExtraPhotos({ artworkId, title }: { artworkId: string; title: string }) {
  const qc = useQueryClient();
  const key = ["admin-artwork-images", artworkId];
  const { data = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("artwork_images")
        .select("*")
        .eq("artwork_id", artworkId)
        .order("sort_order");
      if (error) throw error;
      return data as ArtworkImage[];
    },
  });
  const [busy, setBusy] = useState(false);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ["site"] });
  };

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const [i, f] of Array.from(files).entries()) {
        const { url } = await uploadImage(f, title);
        const { error } = await supabase
          .from("artwork_images")
          .insert({ artwork_id: artworkId, image_url: url, sort_order: data.length + i + 1 });
        if (error) throw error;
      }
      refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
    setBusy(false);
  }
  async function del(img: ArtworkImage) {
    const { error } = await supabase.from("artwork_images").delete().eq("id", img.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await removeImage(img.image_url);
    refresh();
  }

  return (
    <div className="space-y-2">
      <Label>More photos (details, angles)</Label>
      <div className="flex flex-wrap gap-2">
        {data.map((img) => (
          <div key={img.id} className="relative">
            <img
              src={imageSrc(img.image_url)}
              alt=""
              className="h-20 w-20 rounded-md object-cover"
            />
            <button
              type="button"
              onClick={() => del(img)}
              aria-label="Remove photo"
              className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-destructive text-xs text-destructive-foreground"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <Input
        type="file"
        accept="image/*"
        multiple
        disabled={busy}
        onChange={(e) => add(e.target.files)}
      />
    </div>
  );
}
