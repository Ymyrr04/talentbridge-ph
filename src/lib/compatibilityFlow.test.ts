import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ITEMS } from "./pcp";
import { AUTO_ADVANCE_MS, answerTiming, canAdvance, createOptionOrder, firstUnanswered, progressInput, resumePosition } from "./compatibilityFlow";
import { SCORE_ITEMS } from "./applicantScore";

describe("compatibility applicant flow rules", () => {
  it("shuffles each of the nine B items once with all A–D options", () => {
    const order = createOptionOrder(() => 0);
    expect(Object.keys(order)).toHaveLength(9);
    expect(order['B1']).toEqual(["B", "C", "D", "A"]);
    for (const values of Object.values(order)) expect([...values].sort()).toEqual(["A", "B", "C", "D"]);
  });
  it("does not allow skipping an unanswered item", () => {
    expect(firstUnanswered({ A2: 2 })).toBe(0);
    expect(canAdvance({}, 0)).toBe(false);
    expect(canAdvance({ A1: 5 }, 0)).toBe(true);
    expect(resumePosition({ answers: { A1: 5 }, position: 25, option_order: {}, timing: {}, consent_at: "2026-12-02", started_at: "2026-12-02" })).toBe(1);
  });
  it("resumes the saved earlier position for back navigation", () => {
    expect(resumePosition({ answers: { A1: 5, A2: 4 }, position: 0, option_order: {}, timing: {}, consent_at: "2026-12-02", started_at: "2026-12-02" })).toBe(0);
  });
  it("preserves first answer time and updates last answer time", () => {
    expect(answerTiming({}, 1000)).toEqual({ first: 1000, last: 1000 });
    expect(answerTiming({ first: 1000, last: 2000, intros: ["A"] }, 3000)).toEqual({ first: 1000, last: 3000, intros: ["A"] });
  });
  it("uses the requested 260ms auto-advance delay", () => expect(AUTO_ADVANCE_MS).toBe(260));
  it("validates saved answers, order, timing and no skipping", () => {
    const progress = { answers: { A1: 5 }, position: 1, option_order: createOptionOrder(), timing: { first: 1, last: 2, intros: ["A"] } };
    expect(progressInput.safeParse(progress).success).toBe(true);
    expect(progressInput.safeParse({ ...progress, position: 2 }).success).toBe(false);
    expect(progressInput.safeParse({ ...progress, answers: { A1: "A" } }).success).toBe(false);
    expect(progressInput.safeParse({ ...progress, answers: { B1: 4 } }).success).toBe(false);
    expect(progressInput.safeParse({ ...progress, option_order: { B1: ["A", "A", "C", "D"] } }).success).toBe(false);
    expect(progressInput.safeParse({ ...progress, timing: { first: 2, last: 1 } }).success).toBe(false);
  });
  it("allows finishing only after all 34 items", () => {
    const answers = Object.fromEntries(ITEMS.map(item => [item.id, item.sec === "B" ? "A" : 3]));
    expect(firstUnanswered(answers)).toBe(34);
    expect(progressInput.safeParse({ answers, position: 34, option_order: createOptionOrder(), timing: {} }).success).toBe(true);
  });
  it("awards exactly 10 completion points without changing the 100-point total", () => {
    expect(SCORE_ITEMS.find(item => item.item === "assessment")?.points).toBe(10);
    expect(SCORE_ITEMS.reduce((sum, item) => sum + item.points, 0)).toBe(100);
    const sql = readFileSync("drizzle/migrations/0046_compatibility_completion_score.sql", "utf8");
    expect(sql).toContain("SELECT 'assessment',10,EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=_owner)");
    expect(sql).not.toContain("assessment_passed_at");
  });
});