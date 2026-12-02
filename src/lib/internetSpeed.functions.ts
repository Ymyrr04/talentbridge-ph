import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { speedTestInput } from "@/lib/internetSpeed";

/** Save the caller's own measured result; never accept an owner or test date. */
export const saveSpeedTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => speedTestInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isApplicant, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "applicant" });
    if (roleError || !isApplicant) throw new Error("Only applicants can save speed tests.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("save_applicant_speed_test", {
      _owner: context.userId, _download: data.downloadMbps, _upload: data.uploadMbps,
    });
    if (error) {
      if (error.message.includes("3-test limit")) throw new Error("You have reached today's 3-test limit. Try again tomorrow.");
      throw new Error("Could not save your speed test. Please try again.");
    }
    const saved = result?.[0];
    if (!saved) throw new Error("Could not save your speed test. Please try again.");
    return saved;
  });