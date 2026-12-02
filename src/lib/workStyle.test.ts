import { describe, expect, it } from "vitest";
import { parseWorkStyle } from "./workStyle";
import { readFileSync } from "node:fs";

describe("parseWorkStyle", () => {
  it("exposes actual saved archetype names without private scores or answers", () => {
    const parsed = parseWorkStyle({
      clear_match: "Independent Innovator", blend: null,
      ranking: [{ name: "Independent Innovator", resemblance_pct: 95, why: ["private"] }, { name: "Agile Operator" }],
      flags: ["f"], answers: { A1: 5 }, recruiter_archetype: "private", metrics: { score: 3 },
    });
    expect(parsed).toEqual({ clear_match: "Independent Innovator", blend: [], ranking: [{ name: "Independent Innovator" }, { name: "Agile Operator" }] });
  });
  it("preserves saved blend names and limits the ranking to three known archetypes", () => {
    const parsed = parseWorkStyle({ blend: ["Structured Executor", "Thoughtful Analyst", "unknown"], ranking: ["Structured Executor", "Thoughtful Analyst", "Direct Driver", "Agile Operator"].map(name => ({ name })) });
    expect(parsed?.blend).toEqual(["Structured Executor", "Thoughtful Analyst"]);
    expect(parsed?.ranking.map(a => a.name)).toEqual(["Structured Executor", "Thoughtful Analyst", "Direct Driver"]);
  });
  it("returns null when nothing is shared", () => { expect(parseWorkStyle(null)).toBeNull(); });
  it("rejects unknown archetypes and legacy summaries", () => { expect(parseWorkStyle({ clear_match: "unknown", manage: "Give space" })).toBeNull(); });
  it("requires sharing consent and an application to the employer's job for client reads", () => {
    const sql = readFileSync("drizzle/migrations/0049_share_client_archetypes.sql", "utf8");
    expect(sql).toMatch(/r\.shared_with_clients_at IS NOT NULL AND EXISTS\(SELECT 1 FROM public\.job_applications a JOIN public\.job_posts j ON j\.id=a\.job_id WHERE a\.applicant_id=_owner AND j\.owner_id=auth\.uid\(\)\)/);
  });
});
