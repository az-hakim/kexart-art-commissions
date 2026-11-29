import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { asStats, asSteps, type SiteSettings, type Stat, type Step } from "@/lib/site.functions";
import { imageSrc } from "@/lib/images";
import { uploadImage } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/admin/site")({
  component: SiteAdmin,
});

type TextKey = {
  [K in keyof SiteSettings]: SiteSettings[K] extends string ? K : never;
}[keyof SiteSettings];
type Field = { key: TextKey; label: string; long?: boolean; image?: boolean };
const sections: { title: string; fields: Field[]; extra?: "stats" | "steps" }[] = [
  {
    title: "Home page",
    extra: "stats",
    fields: [
      { key: "hero_image_url", label: "Main photo", image: true },
      { key: "hero_eyebrow", label: "Small heading" },
      { key: "hero_first_name", label: "First name" },
      { key: "hero_last_name", label: "Last name" },
      { key: "hero_intro", label: "Intro text", long: true },
    ],
  },
  {
    title: "About page",
    fields: [
      { key: "about_image_url", label: "Portrait photo", image: true },
      { key: "about_title", label: "Title" },
      { key: "about_bio", label: "Biography (blank line between paragraphs)", long: true },
      { key: "about_quote", label: "Quote (leave empty to hide)", long: true },
      { key: "about_quote_author", label: "Quote author" },
    ],
  },
  { title: "Process", extra: "steps", fields: [{ key: "process_intro", label: "Small heading" }] },
  {
    title: "Commissions",
    fields: [
      { key: "commission_intro", label: "Intro text", long: true },
      { key: "availability", label: "Availability" },
      { key: "turnaround", label: "Typical turnaround" },
      { key: "starting_price", label: "Starting price" },
    ],
  },
  {
    title: "Newsletter & contact",
    fields: [
      { key: "newsletter_text", label: "Newsletter signup text", long: true },
      { key: "contact_email", label: "Email" },
      { key: "instagram_url", label: "Instagram link" },
      { key: "behance_url", label: "Behance link" },
    ],
  },
];

function SiteAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data;
    },
  });
  const [form, setForm] = useState<SiteSettings | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    const { id, ...rest } = form;
    const { error } = await supabase
      .from("site_settings")
      .update({ ...rest, updated_at: new Date().toISOString() })
      .eq("id", id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Site updated");
    qc.invalidateQueries({ queryKey: ["site"] });
    qc.invalidateQueries({ queryKey: ["admin-settings"] });
  }

  async function upload(key: TextKey, file?: File) {
    if (!file || !form) return;
    try {
      const path = await uploadImage(file);
      setForm({ ...form, [key]: path });
      toast.success("Photo uploaded — remember to save");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  if (!form) return <p className="text-sm text-muted-foreground">Loading...</p>;
  const stats = asStats(form.stats);
  const steps = asSteps(form.process_steps);
  const setStats = (v: Stat[]) => setForm({ ...form, stats: v });
  const setSteps = (v: Step[]) => setForm({ ...form, process_steps: v });

  return (
    <form onSubmit={save} className="max-w-2xl space-y-10">
      <h1 className="font-display text-3xl font-medium">Site content</h1>

      <section className="space-y-4 rounded-lg border border-border bg-card p-5">
        <h2 className="font-display text-xl font-medium">Commission slots</h2>
        <p className="text-sm text-muted-foreground">
          Turning this off hides the inquiry form and shows your message instead. The site also
          stops accepting requests once the limit is reached.
        </p>
        <label className="flex items-center gap-3 text-sm">
          <Switch
            checked={form.commissions_open}
            onCheckedChange={(v) => setForm({ ...form, commissions_open: v })}
          />
          Accepting new commissions
        </label>
        <div className="space-y-2">
          <Label htmlFor="max_active_commissions">Maximum active commissions</Label>
          <Input
            id="max_active_commissions"
            type="number"
            min={0}
            value={form.max_active_commissions}
            onChange={(e) =>
              setForm({ ...form, max_active_commissions: Number(e.target.value) || 0 })
            }
          />
          <p className="text-xs text-muted-foreground">0 means no limit.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="waitlist_text">Message when closed</Label>
          <Textarea
            id="waitlist_text"
            rows={2}
            value={form.waitlist_text}
            onChange={(e) => setForm({ ...form, waitlist_text: e.target.value })}
          />
        </div>
      </section>
      {sections.map((s) => (
        <section key={s.title} className="space-y-4">
          <h2 className="eyebrow">{s.title}</h2>
          {s.fields.map((f) => (
            <div key={f.key} className="space-y-2">
              <Label htmlFor={f.key}>{f.label}</Label>
              {f.image ? (
                <div className="flex items-center gap-4">
                  {form[f.key] ? (
                    <img
                      src={imageSrc(form[f.key])}
                      alt=""
                      className="h-24 w-20 rounded-md object-cover"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">Using default photo</span>
                  )}
                  <Input
                    id={f.key}
                    type="file"
                    accept="image/*"
                    onChange={(e) => upload(f.key, e.target.files?.[0])}
                  />
                  {form[f.key] && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setForm({ ...form, [f.key]: "" })}
                    >
                      Reset
                    </Button>
                  )}
                </div>
              ) : f.long ? (
                <Textarea
                  id={f.key}
                  rows={f.key === "about_bio" ? 7 : 3}
                  value={form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              ) : (
                <Input
                  id={f.key}
                  value={form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              )}
            </div>
          ))}
          {s.extra === "stats" && (
            <div className="space-y-2">
              <Label>Numbers under intro</Label>
              {stats.map((st, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    className="w-28"
                    value={st.value}
                    placeholder="120+"
                    onChange={(e) =>
                      setStats(stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))
                    }
                  />
                  <Input
                    value={st.label}
                    placeholder="Artworks"
                    onChange={(e) =>
                      setStats(stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStats(stats.filter((_, j) => j !== i))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStats([...stats, { value: "", label: "" }])}
              >
                Add number
              </Button>
            </div>
          )}
          {s.extra === "steps" && (
            <div className="space-y-4">
              <Label>Steps (shown on home and process pages)</Label>
              {steps.map((st, i) => (
                <div key={i} className="space-y-2 rounded-md border border-border p-3">
                  <div className="flex gap-2">
                    <span className="pt-2 font-display text-accent">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Input
                      value={st.title}
                      placeholder="Step title"
                      onChange={(e) =>
                        setSteps(
                          steps.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)),
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSteps(steps.filter((_, j) => j !== i))}
                    >
                      Remove
                    </Button>
                  </div>
                  <Textarea
                    rows={2}
                    value={st.text}
                    placeholder="Description"
                    onChange={(e) =>
                      setSteps(steps.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))
                    }
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSteps([...steps, { title: "", text: "" }])}
              >
                Add step
              </Button>
            </div>
          )}
        </section>
      ))}
      <Button type="submit" disabled={busy} className="sticky bottom-6">
        {busy ? "Saving..." : "Save changes"}
      </Button>
    </form>
  );
}
