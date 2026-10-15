import { cn } from "@/lib/utils";
import { STATUS_LABEL, type ItemStatus } from "@/lib/items";

const styles: Record<ItemStatus, string> = {
  active: "bg-accent/20 text-primary border-accent/50",
  claim_pending: "bg-warning/15 text-foreground border-warning/50",
  reunited: "bg-success/15 text-success border-success/40",
  closed: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({ status, className }: { status: ItemStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold", styles[status], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-dashed border-muted-foreground/50 bg-background/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
      Demo
    </span>
  );
}
