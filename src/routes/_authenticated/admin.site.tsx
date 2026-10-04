import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { SiteSettings } from "@/lib/site.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/admin/site")({
  component: SiteAdmin,
});

type Field = { key: keyof SiteSettings; label: string; long?: boolean };
const sections: { title: string; fields: Field[] }[] = [
  { title: "Home page", fields: [
    { key: "hero_eyebrow", label: "Small heading" },
    { key: "hero_first_name", label: "First name" },
    { key: "hero_last_name", label: "Last name" },
    { key: "hero_intro", label: "Intro text", long: true },
  ] },
  { title: "About page", fields: [
    { key: "about_title", label: "Title" },
    { key: "about_bio", label: "Biography (blank line between paragraphs)", long: true },
  ] },
  { title: "Commissions", fields: [
    { key: "commission_intro", label: "Intro text", long: true },
    { key: "availability", label: "Availability" },
    { key: "turnaround", label: "Typical turnaround" },
    { key: "starting_price", label: "Starting price" },
  ] },
  { title: "Contact", fields: [
    { key: "contact_email", label: "Email" },
    { key: "instagram_url", label: "Instagram link" },
    { key: "behance_url", label: "Behance link" },
  ] },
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
  useEffect(() => { if (data) setForm(data); }, [data]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    const { id, ...rest } = form;
    const { error } = await supabase.from("site_settings").update({ ...rest, updated_at: new Date().toISOString() }).eq("id", id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Site updated");
    qc.invalidateQueries({ queryKey: ["site"] });
    qc.invalidateQueries({ queryKey: ["admin-settings"] });
  }

  if (!form) return <p className="text-sm text-muted-foreground">Loading...</p>;
  return (
    <form onSubmit={save} className="max-w-2xl space-y-10">
      <h1 className="font-display text-3xl font-medium">Site content</h1>
      {sections.map((s) => (
        <section key={s.title} className="space-y-4">
          <h2 className="eyebrow">{s.title}</h2>
          {s.fields.map((f) => (
            <div key={f.key} className="space-y-2">
              <Label htmlFor={f.key}>{f.label}</Label>
              {f.long ? (
                <Textarea id={f.key} rows={f.key === "about_bio" ? 7 : 3} value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : (
                <Input id={f.key} value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              )}
            </div>
          ))}
        </section>
      ))}
      <Button type="submit" disabled={busy} className="sticky bottom-6">{busy ? "Saving..." : "Save changes"}</Button>
    </form>
  );
}
