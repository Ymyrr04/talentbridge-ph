import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { startIdentityInput, submitIdentityInput } from "@/lib/identityVerificationRules";

export const startIdVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => startIdentityInput.parse(input))
  .handler(async ({ context }) => {
    const { data: applicant, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "applicant" });
    if (roleError || !applicant) throw new Error("Only applicants can verify their ID.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("begin_id_verification", { _owner: context.userId });
    if (error) {
      if (error.message.includes("2-attempt limit")) throw new Error("You have reached the 2-attempt limit for 30 days. Please try again later.");
      if (error.message.includes("already verified")) throw new Error("Your ID and selfie are already verified.");
      throw new Error("Could not start verification. Please try again.");
    }
    return data;
  });

export const submitIdVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => submitIdentityInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: applicant, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "applicant" });
    if (roleError || !applicant) throw new Error("Only applicants can verify their ID.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("submit_id_verification", { _owner: context.userId, _id: data.id });
    if (error) throw new Error("Could not submit verification. Upload both photos and try again.");
    return { submitted: true };
  });