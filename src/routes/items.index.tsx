import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ItemCard } from "@/components/ItemCard";
import { CATEGORIES, STATUS_LABEL, fetchItems } from "@/lib/items";

export const Route = createFileRoute("/items/")({
  head: () => ({
    meta: [
      { title: "Browse lost & found items — Campus SOS" },
      { name: "description", content: "Search lost and found items on campus by name, category and location." },
      { property: "og:title", content: "Browse lost & found items — Campus SOS" },
      { property: "og:description", content: "Search lost and found items on campus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Browse,
});

function Browse() {
  const { data = [], isLoading, error } = useQuery({ queryKey: ["items"], queryFn: fetchItems });
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState("");
  const [cat, setCat] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(
    () =>
      data.filter(
        (i) =>
          i.title.toLowerCase().includes(q.toLowerCase().trim()) &&
          i.location.toLowerCase().includes(loc.toLowerCase().trim()) &&
          (cat === "all" || i.category === cat) &&
          (type === "all" || i.type === type) &&
          (status === "all" || i.status === status),
      ),
    [data, q, loc, cat, type, status],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-bold">Browse items</h1>
      <p className="mt-1 text-muted-foreground">Listings marked <b>Demo</b> are sample data; all others are real reports.</p>
      <div className="mt-6 grid gap-3 rounded-2xl border bg-card p-4 shadow-card md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by item name…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Input placeholder="Location…" value={loc} onChange={(e) => setLoc(e.target.value)} />
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Select value={type} onValueChange={setType}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Lost & found</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
              <SelectItem value="found">Found</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any status</SelectItem>
              {Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      {error && <p className="mt-6 text-destructive">Couldn't load items. Please refresh.</p>}
      {isLoading ? (
        <p className="mt-10 text-muted-foreground">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-10 text-center text-muted-foreground">No items match your filters.</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((i) => <ItemCard key={i.id} item={i} />)}
        </div>
      )}
    </div>
  );
}
