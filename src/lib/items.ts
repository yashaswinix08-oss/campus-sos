import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Item = Database["public"]["Tables"]["items"]["Row"];
export type ItemStatus = Database["public"]["Enums"]["item_status"];
export type Claim = Database["public"]["Tables"]["claims"]["Row"];

export const CATEGORIES = [
  "Electronics",
  "ID & Cards",
  "Bags",
  "Keys",
  "Stationery",
  "Accessories",
  "Clothing",
  "Personal",
  "Other",
] as const;

export const STATUS_LABEL: Record<ItemStatus, string> = {
  active: "Active",
  claim_pending: "Claim Pending",
  reunited: "Reunited",
  closed: "Closed",
};

export const itemSchema = z.object({
  type: z.enum(["lost", "found"]),
  title: z.string().trim().min(2, "Item name is too short").max(100, "Max 100 characters"),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: "Choose a category" }) }),
  description: z.string().trim().min(10, "Describe the item (at least 10 characters)").max(1000, "Max 1000 characters"),
  event_date: z
    .string()
    .min(1, "Pick a date")
    .refine((d) => new Date(d) <= new Date(), "Date can't be in the future"),
  location: z.string().trim().min(2, "Enter a location").max(120, "Max 120 characters"),
});

export const claimSchema = z.object({
  message: z
    .string()
    .trim()
    .min(10, "Add proof of ownership (at least 10 characters)")
    .max(600, "Max 600 characters"),
});

export async function fetchItems() {
  const { data, error } = await supabase.from("items").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export function usePhotoUrl(path: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return setUrl(null);
    supabase.storage
      .from("item-photos")
      .createSignedUrl(path, 3600)
      .then(({ data }) => setUrl(data?.signedUrl ?? null));
  }, [path]);
  return url;
}
