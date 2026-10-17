import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Calendar, MapPin, PackageSearch, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import { claimSchema, usePhotoUrl } from "@/lib/items";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/items/$id")({
  head: () => ({
    meta: [
      { title: "Item details — Campus SOS" },
      { name: "description", content: "View details of a lost or found item on campus and submit a claim." },
      { property: "og:title", content: "Item details — Campus SOS" },
      { property: "og:description", content: "Lost or found item on campus." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ItemDetail,
});

function ItemDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: item, isLoading } = useQuery({
    queryKey: ["item", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("items").select("*").eq("id", id).eq("is_demo", false).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const photo = usePhotoUrl(item?.photo_url ?? null);
  const [message, setMessage] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isLoading) return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  if (!item)
    return (
      <div className="p-16 text-center">
        <h1 className="text-2xl font-bold">Item not found</h1>
        <Link to="/items" className="mt-4 inline-block text-primary underline">Back to listings</Link>
      </div>
    );

  const isOwner = user?.id === item.user_id;
  const canClaim = !!user && !isOwner && !item.is_demo && (item.status === "active" || item.status === "claim_pending");

  const submitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = claimSchema.safeParse({ message });
    if (!parsed.success) { setErr(parsed.error.issues[0]?.message ?? "Invalid input"); return; }
    setErr(null);
    setBusy(true);
    const { error } = await supabase.from("claims").insert({ item_id: item.id, claimant_id: user!.id, message: parsed.data.message });
    setBusy(false);
    if (error) { toast.error("Couldn't submit claim. Please try again."); return; }
    toast.success("Claim submitted! An admin will review it.");
    setMessage("");
    qc.invalidateQueries();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link to="/items" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All items</Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-3xl border bg-secondary shadow-card">
          {photo ? <img src={photo} alt={item.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-primary/25"><PackageSearch className="h-24 w-24" /></div>}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={"rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider " + (item.type === "lost" ? "bg-navy text-navy-foreground" : "bg-gradient-cyan text-accent-foreground")}>{item.type}</span>
            <StatusBadge status={item.status} />
            {item.is_demo && <DemoBadge />}
          </div>
          <h1 className="mt-4 text-4xl font-bold">{item.title}</h1>
          <div className="mt-4 space-y-2 text-muted-foreground">
            <p className="flex items-center gap-2"><Tag className="h-4 w-4" />{item.category}</p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4" />{item.location}</p>
            <p className="flex items-center gap-2"><Calendar className="h-4 w-4" />{new Date(item.event_date).toLocaleDateString(undefined, { dateStyle: "long" })}</p>
          </div>
          <p className="mt-6 whitespace-pre-line leading-relaxed">{item.description}</p>

          <div className="mt-8 rounded-2xl border bg-card p-5 shadow-card">
            {item.is_demo ? (
              <p className="text-sm text-muted-foreground">This is a <b>demo listing</b> for the prototype — claims are disabled.</p>
            ) : isOwner ? (
              <p className="text-sm">This is your report. Manage it from <Link to="/dashboard" className="font-semibold text-primary underline">My reports</Link>.</p>
            ) : !user ? (
              <p className="text-sm"><Link to="/auth" className="font-semibold text-primary underline">Sign in</Link> to claim this item or say you found it.</p>
            ) : canClaim ? (
              <form onSubmit={submitClaim} className="space-y-3">
                <h2 className="text-lg font-semibold">{item.type === "found" ? "Is this yours?" : "Found this item?"}</h2>
                <p className="text-sm text-muted-foreground">Describe identifying details only the owner would know. Your contact info stays private — an admin coordinates the handover.</p>
                <Textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={600} rows={4} placeholder="e.g. It has my initials on the back and a cracked corner…" />
                {err && <p className="text-sm text-destructive">{err}</p>}
                <Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit claim"}</Button>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">This report is no longer accepting claims.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
