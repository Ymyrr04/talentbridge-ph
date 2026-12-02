import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { ITEMS, METRICS, ARCHETYPES, scoreAll, VERSION, payload } from "./pcp";
import { buildCompatibilitySubmission, submitCompatibilityInput, validateCompatibilityAnswers } from "./compatibilityScoring";

const { finish } = vi.hoisted(() => ({ finish: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: finish } }));
import { submitCompatibilityForCaller } from "./compatibility.server";

const now = new Date("2026-12-02T14:33:00Z");
const validAnswers = () => Object.fromEntries(ITEMS.map(item => [item.id, item.sec === "B" ? "A" : 3]));
const saved = () => ({
  owner_id: "b22aff8e-b373-4828-98d9-9c2c79d44e3f", answers: validAnswers(),
  option_order: { B1: ["D", "B", "A", "C"] }, timing: { first: now.getTime() - 600000, last: now.getTime() },
  position: 34, consent_at: "2026-12-02T14:22:00Z", started_at: "2026-12-02T14:23:00Z", updated_at: "2026-12-02T14:33:00Z",
});

describe("compatibility scoring validation", () => {
  it("keeps the approved source byte-for-byte unchanged", () => {
    expect(createHash("sha256").update(readFileSync("src/lib/pcp.ts")).digest("hex")).toBe("a7e18ecfccc3aef03afb8a3cbcf71843d8294eee5a26096df8da9024fbcc7fe8");
  });
  it("contains 34 items, 10 metrics and 8 archetypes", () => {
    expect(ITEMS).toHaveLength(34);
    expect(METRICS).toHaveLength(10);
    expect(ARCHETYPES).toHaveLength(8);
  });
  it("requires exactly 34 known answers", () => {
    expect(ITEMS).toHaveLength(34);
    expect(Object.keys(validateCompatibilityAnswers(validAnswers())).length).toBe(34);
    const missing = validAnswers(); delete missing['A1'];
    expect(() => validateCompatibilityAnswers(missing)).toThrow();
    expect(() => validateCompatibilityAnswers({ ...validAnswers(), extra: 3 })).toThrow();
    expect(() => validateCompatibilityAnswers({ ...missing, extra: 3 })).toThrow();
  });
  for (const id of ["A1", "C1"]) {
    it(`${id} accepts integers 1 through 5 only`, () => {
      for (const value of [1, 2, 3, 4, 5]) expect(validateCompatibilityAnswers({ ...validAnswers(), [id]: value })[id]).toBe(value);
      for (const value of [0, 6, 1.5, "3", null, NaN, Infinity]) expect(() => validateCompatibilityAnswers({ ...validAnswers(), [id]: value })).toThrow();
    });
  }
  it("all B items accept only A through D, including collaboration B9", () => {
    for (const item of ITEMS.filter(item => item.sec === "B")) {
      for (const value of ["A", "B", "C", "D"]) expect(validateCompatibilityAnswers({ ...validAnswers(), [item.id]: value })[item.id]).toBe(value);
      for (const value of ["E", "a", 1, null]) expect(() => validateCompatibilityAnswers({ ...validAnswers(), [item.id]: value })).toThrow();
    }
  });
  it("rejects missing consent", () => {
    expect(() => buildCompatibilitySubmission({ ...saved(), consent_at: null }, "Test Applicant", now)).toThrow("Consent");
  });
  it("saves exactly the sandbox payload with the account name and completion time", () => {
    const row = saved();
    const output = buildCompatibilitySubmission(row, "Test Applicant", now);
    const result = output.result as Record<string, unknown>;
    const expected = payload(scoreAll(row.answers, row.timing), {
      name: "Test Applicant", consent: true, finishedAt: now.toISOString(), timing: row.timing,
      answers: row.answers, optionOrder: row.option_order, recruiterArchetype: "",
    });
    expect(output.version).toBe("WP-v1.6-draft");
    expect(output.version).toBe(VERSION);
    expect(result).toEqual(JSON.parse(JSON.stringify(expected)));
    expect(result['candidate_name']).toBe("Test Applicant");
    expect(result['completed_at']).toBe("2026-12-02T14:33:00.000Z");
    expect(result['raw_answers']).toEqual(row.answers);
    expect(result['option_order']).toEqual(row.option_order);
  });
  it("stores archetype evidence and low-confidence flags without changing scores", () => {
    const row = saved();
    const result = buildCompatibilitySubmission(row, "Test Applicant", now).result as Record<string, unknown>;
    const original = payload(scoreAll(row.answers, row.timing), { name: "Test Applicant", consent: true, finishedAt: now.toISOString(), timing: row.timing, answers: row.answers, optionOrder: row.option_order, recruiterArchetype: "" });
    expect(result['archetypes']).toEqual(original.archetypes);
    expect(original.archetypes.recruiter_selected).toBeNull();
    expect(original.archetypes.provisional_ranking).toHaveLength(8);
  });
  it("stores 10 measured minutes and timing checks from the saved row", () => {
    const output = buildCompatibilitySubmission(saved(), "Test Applicant", now);
    expect(output.minutesTaken).toBe(10);
    expect((output.result as Record<string, unknown>)['checks']).toEqual({ neutral_pct: 100, same_answer_pct: 100, mixed_areas: 0, seconds_per_question: 18.18 });
  });
  it("uses the persisted start time if answer timing is absent", () => {
    const output = buildCompatibilitySubmission({ ...saved(), timing: {} }, "Test Applicant", now);
    expect(output.minutesTaken).toBe(10);
    expect((output.result as Record<string, unknown>)['minutes_taken']).toBeNull();
  });
  it("rejects malformed timing", () => {
    for (const timing of [{ first: Infinity }, { last: "10" }, { first: 20, last: 10 }]) {
      expect(() => buildCompatibilitySubmission({ ...saved(), timing }, "Test Applicant", now)).toThrow();
    }
  });
  it("never accepts answers, timing or caller-selected owners in the request", () => {
    expect(submitCompatibilityInput.parse(undefined)).toEqual({});
    expect(submitCompatibilityInput.parse({})).toEqual({});
    for (const input of [{ answers: validAnswers() }, { owner_id: saved().owner_id }, { timing: {} }, { option_order: {} }]) {
      expect(submitCompatibilityInput.safeParse(input).success).toBe(false);
    }
  });
});

function caller({ applicant = true, completed = false, progress = saved() as ReturnType<typeof saved> | null } = {}) {
  const maybeSingle = vi.fn().mockResolvedValue({ data: progress, error: null });
  const single = vi.fn().mockResolvedValue({ data: { name: "Test Applicant" }, error: null });
  const eq = vi.fn().mockReturnValue({ maybeSingle, single });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });
  const rpc = vi.fn().mockImplementation(async (name: string) => ({ data: name === "has_role" ? applicant : completed, error: null }));
  return { supabase: { rpc, from } as unknown as SupabaseClient<Database>, rpc, from, eq };
}

describe("compatibility submission permissions and atomic persistence", () => {
  it("restricts completed-result edits to recruiter_archetype even with inherited grants", () => {
    const sql = readFileSync("drizzle/migrations/0045_lock_compatibility_result_grants.sql", "utf8");
    expect(sql).toContain("REVOKE ALL ON public.compatibility_results FROM PUBLIC,anon,authenticated;");
    expect(sql).toContain("GRANT UPDATE(recruiter_archetype) ON public.compatibility_results TO authenticated;");
    expect(sql).not.toContain("GRANT UPDATE ON public.compatibility_results TO authenticated");
    expect(sql).toContain("(to_jsonb(NEW)-'recruiter_archetype') IS DISTINCT FROM (to_jsonb(OLD)-'recruiter_archetype')");
  });
  beforeEach(() => { finish.mockReset(); finish.mockResolvedValue({ error: null }); });
  it("rejects clients or admins before reading answers or writing results", async () => {
    const context = caller({ applicant: false });
    await expect(submitCompatibilityForCaller(context.supabase, saved().owner_id)).rejects.toThrow("Only applicants");
    expect(context.from).not.toHaveBeenCalled(); expect(finish).not.toHaveBeenCalled();
  });
  it("rejects repeat submissions", async () => {
    const context = caller({ completed: true });
    await expect(submitCompatibilityForCaller(context.supabase, saved().owner_id)).rejects.toThrow("already completed");
    expect(finish).not.toHaveBeenCalled();
  });
  it("rejects missing progress", async () => {
    const context = caller({ progress: null });
    await expect(submitCompatibilityForCaller(context.supabase, saved().owner_id)).rejects.toThrow("required");
    expect(finish).not.toHaveBeenCalled();
  });
  it("reads only the caller's saved row and returns completion, not results", async () => {
    const context = caller();
    await expect(submitCompatibilityForCaller(context.supabase, saved().owner_id)).resolves.toEqual({ completed: true });
    expect(context.eq).toHaveBeenCalledWith("owner_id", saved().owner_id);
    expect(context.eq).toHaveBeenCalledWith("id", saved().owner_id);
    expect(context.from).toHaveBeenCalledWith("profiles");
    expect(finish).toHaveBeenCalledWith("complete_compatibility", expect.objectContaining({ _owner: saved().owner_id, _snapshot: saved(), _version: "WP-v1.6-draft", _minutes: 10 }));
    expect(finish).toHaveBeenCalledWith("complete_compatibility", expect.objectContaining({ _result: expect.objectContaining({ candidate_name: "Test Applicant", consent: true }) }));
  });
  it("does not write when stored answers are incomplete", async () => {
    const context = caller({ progress: { ...saved(), answers: {} } });
    await expect(submitCompatibilityForCaller(context.supabase, saved().owner_id)).rejects.toThrow("34");
    expect(finish).not.toHaveBeenCalled();
  });
  it("reports snapshot changes without overwriting a newer draft", async () => {
    finish.mockResolvedValue({ error: { message: "Your answers changed. Please submit again." } });
    await expect(submitCompatibilityForCaller(caller().supabase, saved().owner_id)).rejects.toThrow("answers changed");
  });
});