import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin/subscribers")({
  component: SubscribersAdmin,
});

function SubscribersAdmin() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-subscribers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("newsletter_subscribers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  function download() {
    const csv = ["email,signed_up", ...data.map((s) => `${s.email},${s.created_at}`)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "isratart-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  async function remove(id: string) {
    const { error } = await supabase.from("newsletter_subscribers").delete().eq("id", id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["admin-subscribers"] });
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium">Newsletter</h1>
          <p className="mt-1 text-sm text-muted-foreground">{data.length} subscribers</p>
        </div>
        <Button onClick={download} disabled={!data.length}>
          Download list
        </Button>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          No subscribers yet.
        </p>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {data.map((s) => (
            <div key={s.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <span>{s.email}</span>
              <div className="flex items-center gap-4">
                <span className="text-xs text-muted-foreground">
                  {new Date(s.created_at).toLocaleDateString()}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => remove(s.id)}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
