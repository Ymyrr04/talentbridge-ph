import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { buildCompatibilitySubmission } from "./compatibilityScoring";

export async function submitCompatibilityForCaller(supabase: SupabaseClient<Database>, userId: string) {
  const { data: applicant, error: roleError } = await supabase.rpc("has_role", { _user_id: userId, _role: "applicant" });
  if (roleError || !applicant) throw new Error("Only applicants can submit compatibility profiles.");
  const { data: completed, error: completionError } = await supabase.rpc("has_completed_compatibility", { _owner: userId });
  if (completionError) throw new Error("Could not check your compatibility profile. Please try again.");
  if (completed) throw new Error("Compatibility profile already completed.");
  const { data: progress, error: progressError } = await supabase.from("compatibility_progress").select("*").eq("owner_id", userId).maybeSingle();
  if (progressError) throw new Error("Could not read your saved answers. Please try again.");
  if (!progress) throw new Error("Consent and saved answers are required before submitting.");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("name").eq("id", userId).single();
  if (profileError || !profile) throw new Error("Could not read your account name. Please try again.");
  const submission = buildCompatibilitySubmission(progress, profile.name);
  // Load the privileged client only after verifying the caller and saved answers.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("complete_compatibility", {
    _owner: userId,
    _snapshot: progress as Json,
    _version: submission.version,
    _result: submission.result,
    _minutes: submission.minutesTaken,
  });
  if (error) {
    if (error.message.includes("already completed")) throw new Error("Compatibility profile already completed.");
    if (error.message.includes("answers changed")) throw new Error("Your answers changed. Please submit again.");
    if (error.message.includes("Consent")) throw new Error("Consent is required before submitting.");
    throw new Error("Could not submit your compatibility profile. Please try again.");
  }
  // Applicants receive completion only, never their restricted result.
  return { completed: true };
}