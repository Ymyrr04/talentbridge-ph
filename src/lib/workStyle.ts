import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { METRICS } from "@/lib/pcp";

export type WorkStyleMetric = { name: string; left_pole: string | null; right_pole: string | null; result: string | null };
export type WorkStyleSummary = {
  manage: string | null; communicate: string | null; onboard: string | null; comfort_with_change: string | null;
  looking_for: string[]; preferences: string | null; metrics: WorkStyleMetric[];
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);

/** Keeps only the allowed summary fields, in the question bank's metric order. */
export function parseWorkStyle(raw: unknown): WorkStyleSummary | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const order = (METRICS as { name: string }[]).map(m => m["name"]);
  const metrics = (Array.isArray(r["metrics"]) ? r["metrics"] : [])
    .map(m => (m && typeof m === "object" ? m as Record<string, unknown> : {}))
    .map(m => ({ name: str(m["name"]) ?? "", left_pole: str(m["left_pole"]), right_pole: str(m["right_pole"]), result: str(m["result"]) }))
    .filter(m => m.name)
    .sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return {
    manage: str(r["manage"]), communicate: str(r["communicate"]), onboard: str(r["onboard"]),
    comfort_with_change: str(r["comfort_with_change"]),
    looking_for: Array.isArray(r["looking_for"]) ? r["looking_for"].filter((x): x is string => typeof x === "string") : [],
    preferences: str(r["preferences"]), metrics,
  };
}

export const workStyleQuery = (owner: string) => queryOptions({
  queryKey: ["work-style", owner],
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
