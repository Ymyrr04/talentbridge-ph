import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { submitCompatibilityInput } from "./compatibilityScoring";
import { z } from "zod";
import { createOptionOrder, progressInput } from "./compatibilityFlow";

/** submit-compatibility: no owner, answers, option order, or timing in the body. */
export const submitCompatibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => submitCompatibilityInput.parse(input))
  .handler(async ({ context }) => {
    const { submitCompatibilityForCaller } = await import("./compatibility.server");
    return submitCompatibilityForCaller(context.supabase, context.userId);
  });

export const getCompatibilityState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: applicant, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "applicant" });
    if (roleError || !applicant) throw new Error("Only applicants can view this profile.");
    const { data: completed, error } = await context.supabase.rpc("has_completed_compatibility", { _owner: context.userId });
    if (error) throw new Error("Could not load your compatibility profile.");
    const { data: profile, error: profileError } = await context.supabase.from("profiles").select("name").eq("id", context.userId).single();
    if (profileError) throw new Error("Could not load your name.");
    if (completed) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: result, error: resultError } = await supabaseAdmin.from("compatibility_results").select("completed_at").eq("owner_id", context.userId).single();
      if (resultError) throw new Error("Could not load your completion date.");
      return { completed: true, completedAt: result.completed_at, name: profile.name, progress: null };
    }
    const { data: progress, error: progressError } = await context.supabase.from("compatibility_progress").select("*").eq("owner_id", context.userId).maybeSingle();
    if (progressError) throw new Error("Could not load your saved progress.");
    return { completed: false, completedAt: null, name: profile.name, progress };
  });

export const startCompatibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ consent: z.literal(true) }).strict().parse(input))
  .handler(async ({ context }) => {
    const { data: applicant, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "applicant" });
    if (roleError || !applicant) throw new Error("Only applicants can start this profile.");
    const { data: existing, error: readError } = await context.supabase.from("compatibility_progress").select("*").eq("owner_id", context.userId).maybeSingle();
    if (readError) throw new Error("Could not load your saved progress.");
    if (existing?.consent_at) return existing;
    const { data, error } = await context.supabase.from("compatibility_progress").upsert({
      owner_id: context.userId, consent_at: new Date().toISOString(), option_order: createOptionOrder(),
    }, { onConflict: "owner_id", ignoreDuplicates: !existing }).select("*").maybeSingle();
    if (error) throw new Error("Could not start your compatibility profile.");
    if (data) {
      if (!data.consent_version) {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: versioned, error: versionError } = await supabaseAdmin.from("compatibility_progress").update({ consent_version: "share-v1" }).eq("owner_id", context.userId).select("*").single();
        if (versionError) throw new Error("Could not start your compatibility profile.");
        return versioned;
      }
      return data;
    }
    const { data: raced, error: raceError } = await context.supabase.from("compatibility_progress").select("*").eq("owner_id", context.userId).single();
    if (raceError) throw new Error("Could not start your compatibility profile.");
    return raced;
  });

export const saveCompatibilityProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => progressInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: applicant, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "applicant" });
    if (roleError || !applicant) throw new Error("Only applicants can save this profile.");
    const { data: saved, error: savedError } = await context.supabase.from("compatibility_progress").select("consent_at,option_order").eq("owner_id", context.userId).single();
    if (savedError || !saved.consent_at) throw new Error("Consent is required before answering.");
    for (const [id, order] of Object.entries(data.option_order)) {
      const original = saved.option_order && typeof saved.option_order === "object" && !Array.isArray(saved.option_order) ? saved.option_order[id] : null;
      if (JSON.stringify(original) !== JSON.stringify(order)) throw new Error("Your option order changed. Please reload your saved progress.");
    }
    const { error } = await context.supabase.from("compatibility_progress").update({ answers: data.answers, timing: data.timing, position: data.position }).eq("owner_id", context.userId);
    if (error) throw new Error("Could not save your answer. Please try again.");
    return { saved: true };
  });