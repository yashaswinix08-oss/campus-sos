import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { STATUS_LABEL, type ItemStatus } from "@/lib/items";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My reports — Campus SOS" },
      { name: "description", content: "Manage your lost and found reports and claims." },
      { property: "og:title", content: "My reports — Campus SOS" },
      { property: "og:description", content: "Your Campus SOS dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [items, claims] = await Promise.all([
        supabase.from("items").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
        supabase.from("claims").select("*, items(title, user_id)").order("created_at", { ascending: false }),
      ]);
      if (items.error) throw items.error;
      if (claims.error) throw claims.error;
      return { items: items.data, claims: claims.data };
    },
  });

  const updateStatus = async (id: string, status: ItemStatus) => {
    const { error } = await supabase.from("items").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast.error("Couldn't update status"); return; }
    toast.success(`Marked as ${STATUS_LABEL[status]}`);
    qc.invalidateQueries();
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this report permanently?")) return;
    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) { toast.error("Couldn't delete report"); return; }
    toast.success("Report deleted");
    qc.invalidateQueries();
  };

  const myClaims = data?.claims.filter((c) => c.claimant_id === user?.id) ?? [];
  const incoming = data?.claims.filter((c) => c.items?.user_id === user?.id) ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">My reports</h1>
          <p className="text-muted-foreground">{user?.email}</p>
        </div>
        <Button asChild><Link to="/report" search={{ type: "lost" }}>New report</Link></Button>
      </div>

      {isLoading ? <p className="mt-8 text-muted-foreground">Loading…</p> : (
        <>
          <section className="mt-8 space-y-3">
            {data?.items.length === 0 && <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">You haven't reported anything yet.</p>}
            {data?.items.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 shadow-card">
                <div className="min-w-0 flex-1">
                  <Link to="/items/$id" params={{ id: i.id }} className="font-semibold hover:underline">{i.title}</Link>
                  <p className="text-sm text-muted-foreground capitalize">{i.type} · {i.location}</p>
                </div>
                <StatusBadge status={i.status} />
                <Select value={i.status} onValueChange={(v) => updateStatus(i.id, v as ItemStatus)}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(i.id)}>Delete</Button>
              </div>
            ))}
          </section>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <section>
              <h2 className="text-xl font-semibold">Claims on my items</h2>
              <div className="mt-3 space-y-2">
                {incoming.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
                {incoming.map((c) => (
                  <div key={c.id} className="rounded-xl border bg-card p-3 text-sm">
                    <p className="font-medium">{c.items?.title} <span className="text-muted-foreground">· {c.status}</span></p>
                    <p className="mt-1 text-muted-foreground">"{c.message}"</p>
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h2 className="text-xl font-semibold">My claims</h2>
              <div className="mt-3 space-y-2">
                {myClaims.length === 0 && <p className="text-sm text-muted-foreground">You haven't claimed anything.</p>}
                {myClaims.map((c) => (
                  <Link key={c.id} to="/items/$id" params={{ id: c.item_id }} className="block rounded-xl border bg-card p-3 text-sm hover:border-accent">
                    <p className="font-medium">{c.items?.title}</p>
                    <p className="capitalize text-muted-foreground">Status: {c.status}</p>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
