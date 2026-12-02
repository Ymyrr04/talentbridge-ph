import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { submitCompatibilityInput } from "./compatibilityScoring";

/** submit-compatibility: no owner, answers, option order, or timing in the body. */
export const submitCompatibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => submitCompatibilityInput.parse(input))
  .handler(async ({ context }) => {
    const { submitCompatibilityForCaller } = await import("./compatibility.server");
    return submitCompatibilityForCaller(context.supabase, context.userId);
  });