import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Mints a short-lived photo link only for items the caller can see under items RLS.
export const getItemPhotoUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ path: z.string().min(1).max(300) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: item } = await context.supabase
      .from("items")
      .select("id")
      .eq("photo_url", data.path)
      .limit(1)
      .maybeSingle();
    if (!item) return { url: null as string | null };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed } = await supabaseAdmin.storage.from("item-photos").createSignedUrl(data.path, 60);
    return { url: signed?.signedUrl ?? null };
  });
