import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Camera, Search, ShieldCheck, HeartHandshake } from "lucide-react";
import hero from "@/assets/hero-campus.jpg";
import { Button } from "@/components/ui/button";
import { ItemCard } from "@/components/ItemCard";
import { fetchItems } from "@/lib/items";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Campus SOS — Lost. Found. Reunited." },
      { name: "description", content: "Campus SOS helps students report lost items, post found ones and get reunited fast." },
      { property: "og:title", content: "Campus SOS — Lost. Found. Reunited." },
      { property: "og:description", content: "Smart campus lost & found for students and staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { data = [], isError } = useQuery({ queryKey: ["items"], queryFn: fetchItems });
  // Counters reflect real reports only; demo listings are excluded.
  const real = data.filter((i) => !i.is_demo);
  const stats = {
    active: real.filter((i) => i.status === "active").length,
    reunited: real.filter((i) => i.status === "reunited").length,
    total: real.length,
  };
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <img src={hero} alt="" width={1600} height={1008} className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="relative mx-auto max-w-6xl px-4 py-24 md:py-36">
          <p className="mb-4 inline-flex rounded-full border border-cyan/40 bg-navy/60 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-cyan">
            Smart Campus Lost & Found
          </p>
          <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.05] md:text-7xl">
            Lost. Found. <span className="text-cyan">Reunited.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-navy-foreground/80">
            Report a missing item in under a minute, browse what others have found, and get your things back safely.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" className="bg-gradient-cyan text-accent-foreground shadow-glow hover:opacity-90" asChild>
              <Link to="/report" search={{ type: "lost" }}>I lost something <ArrowRight /></Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/report" search={{ type: "found" }}>I found something</Link>
            </Button>
            <Button size="lg" variant="ghost" className="text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground" asChild>
              <Link to="/items"><Search /> Browse items</Link>
            </Button>
          </div>
          <dl className="mt-14 grid max-w-lg grid-cols-3 gap-6">
            {[["Listings", stats.total], ["Active", stats.active], ["Reunited", stats.reunited]].map(([k, v]) => (
              <div key={k}><dt className="text-xs uppercase tracking-wider text-navy-foreground/60">{k}</dt><dd className="font-display text-3xl font-bold">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-navy-foreground/70">
            {isError
              ? "Couldn't load report counts right now."
              : stats.total === 0
                ? "No reports yet — be the first to report a lost or found item."
                : "Live counts from student reports."}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 md:grid-cols-3">
        {[
          { icon: Camera, t: "Report in seconds", d: "Name, category, place, date and an optional photo." },
          { icon: ShieldCheck, t: "Privacy first", d: "Contact details stay hidden. Claims are verified by admins." },
          { icon: HeartHandshake, t: "Track every step", d: "Active → Claim Pending → Reunited → Closed." },
        ].map(({ icon: Icon, t, d }) => (
          <div key={t} className="rounded-2xl border bg-card p-6 shadow-card">
            <Icon className="h-8 w-8 text-accent" />
            <h3 className="mt-4 text-lg font-semibold">{t}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-3xl font-bold">Recent reports</h2>
          <Link to="/items" className="text-sm font-semibold text-primary hover:underline">View all →</Link>
        </div>
        {data.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
            <p className="text-muted-foreground">No reports yet. Lost or found something? Add it and it will appear here.</p>
            <Button className="mt-4" asChild><Link to="/report" search={{ type: "lost" }}>Report an item</Link></Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.slice(0, 8).map((i) => <ItemCard key={i.id} item={i} />)}
          </div>
        )}
      </section>
    </>
  );
}
