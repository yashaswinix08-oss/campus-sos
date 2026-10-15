import { Link } from "@tanstack/react-router";
import { Calendar, MapPin, PackageSearch } from "lucide-react";
import { type Item, usePhotoUrl } from "@/lib/items";
import { DemoBadge, StatusBadge } from "./StatusBadge";

export function ItemCard({ item }: { item: Item }) {
  const photo = usePhotoUrl(item.photo_url);
  return (
    <Link
      to="/items/$id"
      params={{ id: item.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card transition hover:-translate-y-1 hover:shadow-glow"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
        {photo ? (
          <img src={photo} alt={item.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center text-primary/30">
            <PackageSearch className="h-14 w-14" />
          </div>
        )}
        <span
          className={
            "absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider " +
            (item.type === "lost" ? "bg-navy text-navy-foreground" : "bg-gradient-cyan text-accent-foreground")
          }
        >
          {item.type}
        </span>
        {item.is_demo && <span className="absolute right-3 top-3"><DemoBadge /></span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold">{item.title}</h3>
        </div>
        <p className="text-xs font-medium text-muted-foreground">{item.category}</p>
        <div className="mt-auto space-y-1 pt-2 text-sm text-muted-foreground">
          <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{item.location}</p>
          <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{new Date(item.event_date).toLocaleDateString()}</p>
        </div>
        <StatusBadge status={item.status} className="mt-2 self-start" />
      </div>
    </Link>
  );
}
