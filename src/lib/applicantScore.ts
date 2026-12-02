import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const SCORE_ITEMS = [
  { item: "email", label: "Email confirmed", points: 5, group: "Identity", to: "/applicant/settings" },
  { item: "phone", label: "Phone number added", points: 5, group: "Identity" },
  { item: "id", label: "ID verified", points: 15, group: "Identity" },
  { item: "selfie", label: "Selfie verified", points: 10, group: "Identity" },
  { item: "cv", label: "CV uploaded", points: 5, group: "Profile", to: "/applicant/settings" },
  { item: "profile", label: "At least 1 published profile with all fields", points: 10, group: "Profile", to: "/applicant/profiles" },
  { item: "video", label: "Any profile with intro video", points: 8, group: "Profile", to: "/applicant/profiles" },
  { item: "voice", label: "Any profile with voice intro", points: 4, group: "Profile", to: "/applicant/profiles" },
  { item: "portfolio", label: "Portfolio link", points: 4, group: "Profile" },
  { item: "linkedin", label: "LinkedIn link", points: 4, group: "Profile" },
  { item: "speed", label: "Internet speed ≥ 25 Mbps", points: 5, group: "Work setup" },
  { item: "backup_internet", label: "Backup internet", points: 5, group: "Work setup" },
  { item: "backup_power", label: "Backup power", points: 5, group: "Work setup" },
  { item: "assessment", label: "Professional Compatibility Profile", detail: "about 20 minutes", points: 15, group: "Work style", to: "/applicant/compatibility" },
] as const;

export type ScoreItem = { item: string; points: number; done: boolean };
export function scoreLevel(score: number) {
  return score < 40 ? "Getting started" : score < 70 ? "Good" : score < 90 ? "Strong" : "Excellent";
}
export function parseBreakdown(value: unknown): ScoreItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is ScoreItem => typeof v === "object" && v !== null && typeof v.item === "string" && typeof v.points === "number" && typeof v.done === "boolean");
}
export const applicantScoreQuery = (owner: string) => queryOptions({
  queryKey: ["applicant-score", owner],
  staleTime: 0,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("applicant_score", { _owner: owner });
    if (error) throw error;
    const result = data?.[0];
    if (!result) throw new Error("Could not load your score.");
    return { ...result, breakdown: parseBreakdown(result.breakdown) };
  },
});
export const applicantTrustQuery = (owner: string) => queryOptions({
  queryKey: ["applicant-trust", owner],
  queryFn: async () => {
    const { data, error } = await supabase.from("applicant_trust").select("linkedin_url, portfolio_url, backup_internet, backup_internet_note, backup_power, backup_power_note").eq("owner_id", owner).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export type TrustInputs = {
  linkedin_url: string; portfolio_url: string;
  backup_internet: boolean; backup_internet_note: string;
  backup_power: boolean; backup_power_note: string;
};
export type TrustRecord = { [K in keyof TrustInputs]: TrustInputs[K] extends boolean ? boolean : string | null };
export function trustPayload(value: TrustInputs) {
  const link = (raw: string) => {
    const text = raw.trim();
    if (!text) return null;
    let url: URL;
    try { url = new URL(text); } catch { throw new Error("Links must be valid https:// URLs, up to 300 characters."); }
    if (!text.startsWith("https://") || url.protocol !== "https:" || text.length > 300) throw new Error("Links must be valid https:// URLs, up to 300 characters.");
    return text;
  };
  const note = (raw: string) => {
    const text = raw.trim();
    if (text.length > 120) throw new Error("Backup notes must be 120 characters or fewer.");
    return text || null;
  };
  return {
    linkedin_url: link(value.linkedin_url), portfolio_url: link(value.portfolio_url),
    backup_internet: value.backup_internet, backup_internet_note: note(value.backup_internet_note),
    backup_power: value.backup_power, backup_power_note: note(value.backup_power_note),
  };
}