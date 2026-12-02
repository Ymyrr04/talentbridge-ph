import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ARCHETYPES } from "@/lib/pcp";

export type WorkStyleSummary = {
  clear_match: string | null; blend: string[]; ranking: { name: string }[];
};

const archetypeName = (v: unknown) => typeof v === "string" && ARCHETYPES.some((a: { name: string }) => a.name === v) ? v : null;

/** Only saved archetype names cross this boundary; scores and internal details stay private. */
export function parseWorkStyle(raw: unknown): WorkStyleSummary | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const blend = (Array.isArray(r["blend"]) ? r["blend"] : []).map(archetypeName).filter((name): name is string => name !== null);
  const ranking = (Array.isArray(r["ranking"]) ? r["ranking"] : []).flatMap(item => {
    const name = archetypeName(item && typeof item === "object" ? (item as Record<string, unknown>)["name"] : null);
    return name ? [{ name }] : [];
  }).slice(0, 3);
  const clear_match = archetypeName(r["clear_match"]);
  return clear_match || blend.length || ranking.length ? { clear_match, blend, ranking } : null;
}

export const workStyleQuery = (owner: string) => queryOptions({
  queryKey: ["work-style", "archetypes", owner],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("compatibility_summary", { _owner: owner });
    if (error) throw error;
    return parseWorkStyle(data);
  },
});

export const compatibilitySharingQuery = (owner: string) => queryOptions({
  queryKey: ["compatibility-sharing", owner],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("my_compatibility_sharing");
    if (error) throw error;
    return data?.[0] ?? null;
  },
});

export const clientWorkStyleQuery = queryOptions({
  queryKey: ["incoming-application-work-style"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("incoming_application_work_style");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map(r => [r.application_id, r.applicant_id]));
  },
});

export async function setCompatibilitySharing(share: boolean) {
  const { error } = await supabase.rpc("set_compatibility_sharing", { _share: share });
  if (error) throw error;
}
