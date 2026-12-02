import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const ID_ATTEMPTS = 2;
export const ID_WINDOW_DAYS = 30;
export const ID_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const ID_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const startIdentityInput = z.object({ consent: z.literal(true) }).strict();
export const submitIdentityInput = z.object({ id: z.string().uuid() }).strict();
export const reviewIdentityInput = z.object({ id: z.string().uuid(), decision: z.enum(["verified", "failed", "name_mismatch"]) }).strict();

export function validateIdentityPhoto(file: { type: string; size: number }) {
  if (!ID_PHOTO_TYPES.includes(file.type)) throw new Error("Choose a JPG, PNG or WebP photo.");
  if (file.size <= 0 || file.size > ID_PHOTO_MAX_BYTES) throw new Error("Each photo must be no larger than 10 MB.");
}
export function identityAttemptsRemaining(dates: string[], now = new Date()) {
  const cutoff = now.getTime() - ID_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return Math.max(0, ID_ATTEMPTS - dates.filter((d) => new Date(d).getTime() > cutoff).length);
}
export const identityQuery = (owner: string) => queryOptions({
  queryKey: ["id-verifications", owner],
  queryFn: async () => {
    const { data, error } = await supabase.from("id_verifications")
      .select("id,status,created_at,updated_at,submitted_at,id_path,selfie_path")
      .eq("owner_id", owner).order("created_at", { ascending: false });
    if (error) throw new Error("Could not load your verification status.");
    return data ?? [];
  },
  refetchInterval: 15000,
});
export const clientApplicationIdentityQuery = queryOptions({
  queryKey: ["incoming-application-identity"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("incoming_application_identity");
    if (error) throw new Error("Could not load verification badges.");
    return Object.fromEntries((data ?? []).map((r) => [r.application_id, r.id_verified]));
  },
});
export const clientTalentIdentityQuery = queryOptions({
  queryKey: ["browse-talent-identity"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("browse_talent_identity");
    if (error) throw new Error("Could not load verification badges.");
    return Object.fromEntries((data ?? []).map((r) => [r.profile_id, r.id_verified]));
  },
});