import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { ARCHETYPES } from "./pcp";

const nullableText = z.string().nullable().optional();
const metric = z.object({
  result: nullableText, score_1_to_5: z.number().nullable().optional(),
  toward_right_pole_pct: z.number().nullable().optional(), left_pole: z.string(), right_pole: z.string(),
  natural: z.number().nullable().optional(), environment: z.number().nullable().optional(),
  consistency: nullableText, natural_vs_environment: nullableText, measurement: nullableText,
});
const ranking = z.object({ name: z.string(), resemblance_pct: z.number(), low_confidence: z.boolean(),
  why: z.array(z.object({ tendency: z.string(), metric: z.string(), toward: nullableText,
    toward_pct: z.number().nullable(), mixed_answers: z.boolean() })) });
export const savedCompatibilitySchema = z.object({
  candidate_name: z.string(), metrics: z.record(z.string(), metric),
  working_with: z.object({ manage: nullableText, communicate: nullableText, onboard: nullableText,
    comfort_with_change: nullableText, looking_for: z.array(z.string()), preferences: nullableText,
    self_vs_scenario: z.array(z.string()) }),
  archetypes: z.object({ provisional_ranking: z.array(ranking), provisional_clear_match: nullableText,
    provisional_blend: z.array(z.string()).nullable(), headline_low_confidence: z.boolean() }),
  flags: z.array(z.string()),
});
export type SavedCompatibility = z.infer<typeof savedCompatibilitySchema>;
export const calibrationChoices: string[] = [...ARCHETYPES.map((a: { name: string }) => a.name), "None fits"];
export const calibrationInput = z.object({ ownerId: z.string().uuid(), judgment: z.string().refine((v) => calibrationChoices.includes(v), "Choose an archetype or None fits.") });
export function compatibilityHeadline(result: SavedCompatibility) {
  if (result.archetypes.provisional_clear_match) return `Closest match: ${result.archetypes.provisional_clear_match}`;
  const blend = result.archetypes.provisional_blend ?? [];
  return blend.length ? `Blend: ${blend.join(" + ")}` : "No match available";
}
export const compatibilityDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
export function preferencePosition(value: number) { return Math.max(0, Math.min(100, (value - 1) / 4 * 100)); }
export function metricWarnings(m: z.infer<typeof metric>) {
  return [m.consistency === "Mixed answers" ? "Mixed answers" : null,
    m.natural_vs_environment?.startsWith("Gap") ? "Natural vs environment gap" : null,
    m.measurement === "fair" ? "3-question metric" : m.measurement === "indicative" ? "2-question metric" : m.measurement === "single" ? "1-question metric" : null].filter((v): v is string => v !== null);
}
export const adminCompatibilityList = queryOptions({
  queryKey: ["admin-compatibility", "list"],
  queryFn: async () => {
    const { data, error } = await supabase.from("compatibility_results")
      .select("owner_id,completed_at,minutes_taken,result,recruiter_archetype").order("completed_at", { ascending: false });
    if (error) throw new Error("Could not load compatibility profiles.");
    return (data ?? []).map((row) => ({ ...row, parsed: savedCompatibilitySchema.parse(row.result) }));
  },
});
export const adminCompatibilityDetail = (ownerId: string) => queryOptions({
  queryKey: ["admin-compatibility", ownerId],
  queryFn: async () => {
    z.string().uuid().parse(ownerId);
    const { data, error } = await supabase.from("compatibility_results")
      .select("owner_id,completed_at,minutes_taken,result,recruiter_archetype").eq("owner_id", ownerId).maybeSingle();
    if (error) throw new Error("Could not load this compatibility profile.");
    return data ? { ...data, parsed: savedCompatibilitySchema.parse(data.result) } : null;
  },
});
export async function saveCalibration(input: z.infer<typeof calibrationInput>) {
  const { ownerId, judgment } = calibrationInput.parse(input);
  // Only this column is writable; database grants, RLS and the protection trigger enforce admin-only edits.
  const { data, error } = await supabase.from("compatibility_results")
    .update({ recruiter_archetype: judgment }).eq("owner_id", ownerId).select("owner_id,recruiter_archetype").single();
  if (error || !data) throw new Error("Could not save your judgment.");
  return data;
}