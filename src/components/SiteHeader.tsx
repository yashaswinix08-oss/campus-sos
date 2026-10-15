import { Link, useNavigate } from "@tanstack/react-router";
import { LifeBuoy, Menu, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const links = [
    { to: "/items", label: "Browse" },
    { to: "/report", label: "Report item" },
    ...(user ? [{ to: "/dashboard", label: "My reports" }] : []),
    ...(isAdmin ? [{ to: "/admin", label: "Admin" }] : []),
  ] as const;

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-navy-foreground/10 bg-navy/95 text-navy-foreground backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-cyan text-accent-foreground">
            <LifeBuoy className="h-5 w-5" />
          </span>
          Campus<span className="text-cyan">SOS</span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="text-sm font-medium opacity-80 hover:opacity-100" activeProps={{ className: "text-cyan opacity-100" }}>
              {l.label}
            </Link>
          ))}
          {user ? (
            <Button size="sm" variant="secondary" onClick={signOut}>Sign out</Button>
          ) : (
            <Button size="sm" variant="secondary" asChild><Link to="/auth">Sign in</Link></Button>
          )}
        </nav>
        <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="flex flex-col gap-3 border-t border-navy-foreground/10 px-4 py-4 md:hidden">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="font-medium">{l.label}</Link>
          ))}
          {user ? (
            <Button size="sm" variant="secondary" onClick={() => { setOpen(false); signOut(); }}>Sign out</Button>
          ) : (
            <Button size="sm" variant="secondary" asChild><Link to="/auth" onClick={() => setOpen(false)}>Sign in</Link></Button>
          )}
        </nav>
      )}
    </header>
  );
}
