import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
export { identityAttemptsRemaining, validateIdentityPhoto, reviewIdentityInput } from "./identityVerificationRules";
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