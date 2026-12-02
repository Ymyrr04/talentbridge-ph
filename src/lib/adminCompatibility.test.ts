import { describe, it, expect, vi } from "vitest";
import { ITEMS, scoreAll, payload } from "./pcp";
const mocks = vi.hoisted(() => ({ update: vi.fn(), from: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { calibrationChoices, calibrationInput, saveCalibration, savedCompatibilitySchema, compatibilityHeadline, preferencePosition, metricWarnings } from "./adminCompatibility";
const ownerId = "96ba4789-e6b5-49ae-ad5e-a95370715178";
const answers = Object.fromEntries(ITEMS.map((item) => [item.id, item.sec === "B" ? "A" : 3]));
const saved = () => savedCompatibilitySchema.parse(payload(scoreAll(answers, {}), { name: "Test Applicant", consent: true, finishedAt: "2026-12-02T14:50:00Z", answers, timing: {}, optionOrder: {}, recruiterArchetype: "" }));
describe("admin compatibility presentation and calibration", () => {
  it("reads all 10 saved metrics and all 8 saved rankings without rescoring", () => {
    const result = saved();
    expect(Object.keys(result.metrics)).toHaveLength(10);
    expect(result.archetypes.provisional_ranking).toHaveLength(8);
    expect(result.candidate_name).toBe("Test Applicant");
  });
  it("uses the stored closest match or blend, never invents an assignment", () => {
    const result = saved();
    result.archetypes.provisional_clear_match = "Direct Driver";
    expect(compatibilityHeadline(result)).toBe("Closest match: Direct Driver");
    result.archetypes.provisional_clear_match = null;
    result.archetypes.provisional_blend = ["Agile Operator", "Thoughtful Analyst"];
    expect(compatibilityHeadline(result)).toBe("Blend: Agile Operator + Thoughtful Analyst");
  });
  it("accepts exactly 8 archetypes plus None fits for calibration", () => {
    expect(calibrationChoices).toHaveLength(9);
    for (const judgment of calibrationChoices) expect(calibrationInput.safeParse({ ownerId, judgment }).success).toBe(true);
    expect(calibrationInput.safeParse({ ownerId, judgment: "Pass" }).success).toBe(false);
  });
  it("writes only recruiter_archetype and targets the selected applicant", async () => {
    const eq = vi.fn().mockReturnValue({ select: () => ({ single: mocks.single }) });
    mocks.update.mockReturnValue({ eq }); mocks.from.mockReturnValue({ update: mocks.update });
    mocks.single.mockResolvedValue({ data: { owner_id: ownerId, recruiter_archetype: "None fits" }, error: null });
    await saveCalibration({ ownerId, judgment: "None fits" });
    expect(mocks.from).toHaveBeenCalledWith("compatibility_results");
    expect(mocks.update).toHaveBeenCalledWith({ recruiter_archetype: "None fits" });
    expect(eq).toHaveBeenCalledWith("owner_id", ownerId);
  });
  it("maps each 1–5 pole to a fixed preference position", () => {
    expect([1, 2, 3, 4, 5].map(preferencePosition)).toEqual([0, 25, 50, 75, 100]);
  });
  it("preserves saved mixed/gap and fewer-question warnings", () => {
    expect(metricWarnings({ left_pole: "Guided", right_pole: "Independent", consistency: "Mixed answers", natural_vs_environment: "Gap: prefers a different environment", measurement: "indicative" })).toEqual(["Mixed answers", "Natural vs environment gap", "2-question metric"]);
  });
});