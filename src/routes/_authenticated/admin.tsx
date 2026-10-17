import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import { STATUS_LABEL, type ItemStatus } from "@/lib/items";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Campus SOS" },
      { name: "description", content: "Administrator tools for reports and claims." },
      { property: "og:title", content: "Admin — Campus SOS" },
      { property: "og:description", content: "Campus SOS admin dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { isAdmin, loading } = useAuth();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin"],
    enabled: isAdmin,
    queryFn: async () => {
      const [items, claims, profiles] = await Promise.all([
        supabase.from("items").select("*").eq("is_demo", false).order("created_at", { ascending: false }),
        supabase.from("claims").select("*, items(title)").order("created_at", { ascending: false }),
        supabase.from("profiles").select("id, display_name"),
      ]);
      if (items.error || claims.error) throw items.error ?? claims.error;
      const names = Object.fromEntries((profiles.data ?? []).map((p) => [p.id, p.display_name]));
      return { items: items.data, claims: claims.data, names };
    },
  });

  if (loading) return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  if (!isAdmin)
    return (
      <div className="p-20 text-center">
        <h1 className="text-2xl font-bold">Access restricted</h1>
        <p className="mt-2 text-muted-foreground">Only campus administrators can view this page.</p>
      </div>
    );

  const setStatus = async (id: string, status: ItemStatus) => {
    const { error } = await supabase.from("items").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast.error("Update failed"); return; }
    toast.success("Status updated");
    qc.invalidateQueries();
  };
  const del = async (id: string) => {
    if (!confirm("Delete this report?")) return;
    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) { toast.error("Delete failed"); return; }
    toast.success("Report deleted");
    qc.invalidateQueries();
  };
  const decide = async (id: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("claims").update({ status }).eq("id", id);
    if (error) { toast.error("Update failed"); return; }
    toast.success(status === "approved" ? "Claim approved — item marked Reunited" : "Claim rejected");
    qc.invalidateQueries();
  };

  const pending = data?.claims.filter((c) => c.status === "pending") ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-bold">Admin dashboard</h1>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {(Object.keys(STATUS_LABEL) as ItemStatus[]).map((s) => (
          <div key={s} className="rounded-2xl border bg-card p-4 shadow-card">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{STATUS_LABEL[s]}</p>
            <p className="font-display text-3xl font-bold">{data?.items.filter((i) => i.status === s).length ?? 0}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-2xl font-semibold">Pending claims ({pending.length})</h2>
      <div className="mt-3 space-y-3">
        {pending.length === 0 && <p className="text-sm text-muted-foreground">No claims waiting for review.</p>}
        {pending.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 shadow-card">
            <div className="min-w-0 flex-1">
              <Link to="/items/$id" params={{ id: c.item_id }} className="font-semibold hover:underline">{c.items?.title}</Link>
              <p className="text-sm text-muted-foreground">By {data?.names[c.claimant_id] || "Student"} · {new Date(c.created_at).toLocaleString()}</p>
              <p className="mt-1 text-sm">"{c.message}"</p>
            </div>
            <Button size="sm" onClick={() => decide(c.id, "approved")}>Approve</Button>
            <Button size="sm" variant="outline" onClick={() => decide(c.id, "rejected")}>Reject</Button>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-2xl font-semibold">All reports</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border bg-card shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="p-3">Item</th><th className="p-3">Type</th><th className="p-3">Location</th><th className="p-3">Status</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {data?.items.map((i) => (
              <tr key={i.id} className="border-t">
                <td className="p-3"><Link to="/items/$id" params={{ id: i.id }} className="font-medium hover:underline">{i.title}</Link> {i.is_demo && <DemoBadge />}</td>
                <td className="p-3 capitalize">{i.type}</td>
                <td className="p-3">{i.location}</td>
                <td className="p-3">
                  <Select value={i.status} onValueChange={(v) => setStatus(i.id, v as ItemStatus)}>
                    <SelectTrigger className="h-8 w-40"><StatusBadge status={i.status} /></SelectTrigger>
                    <SelectContent>{Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </td>
                <td className="p-3 text-right"><Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(i.id)}>Delete</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
