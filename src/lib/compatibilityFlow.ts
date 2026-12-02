import { z } from "zod";
import { ITEMS } from "./pcp";

export const AUTO_ADVANCE_MS = 260;
export const optionKeys = ["A", "B", "C", "D"] as const;
export type OptionKey = typeof optionKeys[number];
export type Answers = Record<string, number | string>;
export type OptionOrder = Record<string, OptionKey[]>;
export type FlowTiming = { first?: number; last?: number; intros?: string[] };
export type FlowProgress = { answers: Answers; option_order: OptionOrder; timing: FlowTiming; position: number; consent_at: string | null; started_at: string };

export function createOptionOrder(random: () => number = Math.random): OptionOrder {
  return Object.fromEntries(ITEMS.filter(item => item.sec === "B").map(item => {
    const options = [...optionKeys];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const a = options[i], b = options[j];
      if (a && b) { options[i] = b; options[j] = a; }
    }
    return [item.id, options];
  }));
}

export function firstUnanswered(answers: Answers): number {
  const index = ITEMS.findIndex(item => answers[item.id] == null);
  return index < 0 ? ITEMS.length : index;
}
export function resumePosition(progress: FlowProgress): number {
  return Math.max(0, Math.min(progress.position, firstUnanswered(progress.answers)));
}
export function canAdvance(answers: Answers, position: number): boolean {
  const item = ITEMS[position];
  return Boolean(item && answers[item.id] != null);
}
export function answerTiming(timing: FlowTiming, now: number): FlowTiming {
  return { ...timing, first: timing.first ?? now, last: now };
}
export const progressInput = z.object({
  answers: z.record(z.union([z.number().int().min(1).max(5), z.enum(optionKeys)])),
  option_order: z.record(z.array(z.enum(optionKeys)).length(4).refine(order => new Set(order).size === 4)),
  timing: z.object({ first: z.number().finite().nonnegative().optional(), last: z.number().finite().nonnegative().optional(), intros: z.array(z.enum(["A", "B", "C"])).optional() }).strict(),
  position: z.number().int().min(0).max(34),
}).strict().superRefine((data, ctx) => {
  for (const [id, value] of Object.entries(data.answers)) {
    const item = ITEMS.find(item => item.id === id);
    if (!item || (item.sec === "B" ? typeof value !== "string" : typeof value !== "number")) ctx.addIssue({ code: "custom", message: "Invalid saved answer." });
  }
  if (data.position > firstUnanswered(data.answers)) ctx.addIssue({ code: "custom", message: "Answer the current question before continuing." });
  if (data.timing.first !== undefined && data.timing.last !== undefined && data.timing.last < data.timing.first) ctx.addIssue({ code: "custom", message: "Invalid answer timing." });
  for (const item of ITEMS.filter(item => item.sec === "B")) if (!data.option_order[item.id]) ctx.addIssue({ code: "custom", message: "Missing option order." });
});