import { z } from "zod";
import { ITEMS, VERSION, scoreAll, payload } from "./pcp";

const option = z.enum(["A", "B", "C", "D"]);
const rating = z.number().int().min(1).max(5);
const object = z.record(z.unknown());
const timingSchema = object.superRefine((value, ctx) => {
  for (const key of ["first", "last"]) {
    const time = value[key];
    if (time !== undefined && (typeof time !== "number" || !Number.isFinite(time) || time < 0)) {
      ctx.addIssue({ code: "custom", message: "Invalid answer timing.", path: [key] });
    }
  }
  if (typeof value['first'] === "number" && typeof value['last'] === "number" && value['last'] < value['first']) {
    ctx.addIssue({ code: "custom", message: "Invalid answer timing." });
  }
});

/** Only the saved row is authoritative; submission has no answer inputs. */
export const submitCompatibilityInput = z.object({}).strict().default({});

export function validateCompatibilityAnswers(input: unknown): Record<string, number | string> {
  const answers = object.parse(input);
  if (Object.keys(answers).length !== 34) throw new Error("Answer all 34 questions before submitting.");
  const validated: Record<string, number | string> = {};
  for (const item of ITEMS) {
    const answer = (item.sec === "B" ? option : rating).safeParse(answers[item.id]);
    if (!answer.success) throw new Error(`Invalid or missing answer for ${item.id}. Answer all 34 questions.`);
    validated[item.id] = answer.data;
  }
  return validated;
}

export function buildCompatibilitySubmission(progress: {
  answers: unknown;
  option_order: unknown;
  timing: unknown;
  consent_at: string | null;
  started_at: string;
}, fullName: string, now = new Date()) {
  if (!progress.consent_at) throw new Error("Consent is required before submitting.");
  const answers = validateCompatibilityAnswers(progress.answers);
  const optionOrder = object.parse(progress.option_order);
  const timing = timingSchema.parse(progress.timing);
  const scored = scoreAll(answers, timing);
  const start = Date.parse(progress.started_at);
  if (!Number.isFinite(start) || start > now.getTime()) throw new Error("Invalid profile start time.");
  const result = payload(scored, {
    name: fullName,
    consent: true,
    finishedAt: now.toISOString(),
    timing,
    answers: progress.answers,
    optionOrder,
    recruiterArchetype: "",
  });
  const minutesTaken = result.minutes_taken ?? Math.round((now.getTime() - start) / 60000);
  // Strip undefined values and keep a plain JSON result suitable for storage.
  return { version: VERSION, minutesTaken, result: JSON.parse(JSON.stringify(result)) as import("@/integrations/supabase/types").Json };
}