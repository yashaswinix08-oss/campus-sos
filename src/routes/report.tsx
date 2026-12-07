import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, itemSchema } from "@/lib/items";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/report")({
  validateSearch: z.object({ type: z.enum(["lost", "found"]).catch("lost") }),
  head: () => ({
    meta: [
      { title: "Report a lost or found item — Campus SOS" },
      { name: "description", content: "Submit a lost or found item report with details and an optional photo." },
      { property: "og:title", content: "Report a lost or found item — Campus SOS" },
      { property: "og:description", content: "Submit a lost or found report on campus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Report,
});

type Errors = Partial<Record<string, string>>;

function Report() {
  const { type } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, loading } = useAuth();
  const [form, setForm] = useState({ title: "", category: "", description: "", event_date: "", location: "" });
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (loading) return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  if (!user)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-3xl font-bold">Sign in to report</h1>
        <p className="mt-2 text-muted-foreground">We need an account so you can track and manage your report.</p>
        <Button className="mt-6" asChild><Link to="/auth">Sign in or create account</Link></Button>
      </div>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = itemSchema.safeParse({ ...form, type });
    const errs: Errors = {};
    if (!parsed.success) parsed.error.issues.forEach((i) => (errs[i.path[0] as string] ??= i.message));
    if (file && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) errs['photo'] = "Use a JPG, PNG or WEBP image";
    if (file && file.size > 5 * 1024 * 1024) errs['photo'] = "Photo must be under 5 MB";
    setErrors(errs);
    if (!parsed.success || Object.keys(errs).length) { toast.error("Please fix the highlighted fields"); return; }

    setBusy(true);
    let photo_url: string | null = null;
    try {
      if (file) {
        const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file.type] ?? "jpg";
        const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("item-photos").upload(path, file, { contentType: file.type });
        if (error) {
          toast.error("Photo upload failed", { description: error.message });
          return;
        }
        photo_url = path;
      }
      const { data, error } = await supabase.from("items").insert({ ...parsed.data, photo_url, user_id: user.id }).select("id").single();
      if (error || !data) {
        if (photo_url) await supabase.storage.from("item-photos").remove([photo_url]);
        toast.error("Couldn't save your report. Please try again.");
        return;
      }
      toast.success("Report published!");
      qc.invalidateQueries({ queryKey: ["items"] });
      navigate({ to: "/items/$id", params: { id: data.id } });
    } catch {
      toast.error("Network error. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const field = (k: string) => errors[k] && <p className="text-sm text-destructive">{errors[k]}</p>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 inline-flex rounded-full border bg-card p-1">
        {(["lost", "found"] as const).map((t) => (
          <Link key={t} to="/report" search={{ type: t }} className={cn("rounded-full px-5 py-2 text-sm font-semibold capitalize", type === t ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
            I {t} something
          </Link>
        ))}
      </div>
      <h1 className="text-4xl font-bold">Report a {type} item</h1>
      <form onSubmit={submit} noValidate className="mt-8 space-y-5 rounded-3xl border bg-card p-6 shadow-card">
        <div className="space-y-1.5">
          <Label htmlFor="title">Item name *</Label>
          <Input id="title" maxLength={100} value={form.title} onChange={(e) => set("title")(e.target.value)} placeholder="e.g. Black JBL earbuds" />
          {field("title")}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Category *</Label>
            <Select value={form.category} onValueChange={set("category")}>
              <SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            {field("category")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="date">Date {type} *</Label>
            <Input id="date" type="date" max={new Date().toISOString().slice(0, 10)} value={form.event_date} onChange={(e) => set("event_date")(e.target.value)} />
            {field("event_date")}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="loc">Location *</Label>
          <Input id="loc" maxLength={120} value={form.location} onChange={(e) => set("location")(e.target.value)} placeholder="e.g. Main Library, 2nd floor" />
          {field("location")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="desc">Description *</Label>
          <Textarea id="desc" rows={4} maxLength={1000} value={form.description} onChange={(e) => set("description")(e.target.value)} placeholder="Color, brand, distinguishing marks… (don't include phone numbers)" />
          {field("description")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="photo">Photo (optional)</Label>
          <Input id="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          {previewUrl && (
            <div className="overflow-hidden rounded-lg border bg-secondary">
              <img src={previewUrl} alt="Selected item preview" className="max-h-64 w-full object-contain" />
            </div>
          )}
          {field("photo")}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Publishing…" : "Publish report"}</Button>
      </form>
    </div>
  );
}
