import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SCORE_ITEMS, scoreLevel, trustPayload, type TrustInputs } from "./applicantScore";

const sql = readFileSync("drizzle/migrations/0036_optional_applicant_score.sql", "utf8");
const scoreSql = readFileSync("drizzle/migrations/0038_optional_phone_number_score.sql", "utf8");
const grants = readFileSync("drizzle/migrations/0037_restrict_applicant_trust_column_grants.sql", "utf8");
const empty: TrustInputs = { linkedin_url: "", portfolio_url: "", backup_internet: false, backup_internet_note: "", backup_power: false, backup_power_note: "" };
describe("applicant score rules", () => {
  const points = { email: 5, phone: 5, id: 20, selfie: 10, cv: 5, profile: 10, video: 8, voice: 4, portfolio: 4, linkedin: 4, speed: 5, backup_internet: 5, backup_power: 5, assessment: 10 };
  for (const [item, value] of Object.entries(points)) it(`${item} awards ${value} points`, () => {
    expect(SCORE_ITEMS.find((i) => i.item === item)?.points).toBe(value);
    expect(scoreSql).toMatch(new RegExp(`SELECT '${item}',${value},EXISTS`));
  });
  it("all completed items total 100", () => expect(SCORE_ITEMS.reduce((sum, i) => sum + i.points, 0)).toBe(100));
  it("phone points come from a non-empty profile number, not verification", () => {
    expect(scoreSql).toContain("SELECT 'phone',5,EXISTS(SELECT 1 FROM profiles WHERE id=_owner AND nullif(btrim(phone),'') IS NOT NULL)");
    expect(scoreSql).not.toContain("phone_verified_at");
  });
  for (const [score, level] of [[0,"Getting started"],[39,"Getting started"],[40,"Good"],[69,"Good"],[70,"Strong"],[89,"Strong"],[90,"Excellent"],[100,"Excellent"]] as const) it(`${score} is ${level}`, () => expect(scoreLevel(score)).toBe(level));
  it("speed requires a measured result of at least 25 Mbps", () => expect(sql).toContain("speed_mbps>=25 AND speed_tested_at IS NOT NULL"));
  it("empty optional fields can be saved", () => expect(trustPayload(empty).portfolio_url).toBeNull());
  it("links must start with https", () => expect(() => trustPayload({ ...empty, linkedin_url: "http://linkedin.com/in/test" })).toThrow());
  it("links may be 300 characters but not 301", () => {
    const link = "https://example.org/" + "a".repeat(280);
    expect(link.length).toBe(300);
    expect(trustPayload({ ...empty, portfolio_url: link }).portfolio_url).toBe(link);
    expect(() => trustPayload({ ...empty, portfolio_url: link + "a" })).toThrow();
  });
  it("notes may be 120 characters but not 121", () => {
    expect(trustPayload({ ...empty, backup_power_note: "a".repeat(120) }).backup_power_note).toHaveLength(120);
    expect(() => trustPayload({ ...empty, backup_internet_note: "a".repeat(121) })).toThrow();
  });
  it("verification fields never enter the applicant save payload", () => {
    const payload = trustPayload({ ...empty, ...{ phone_verified_at: "2026-12-02", speed_mbps: 100, assessment_passed_at: "2026-12-02" } });
    expect(Object.keys(payload).sort()).toEqual(["backup_internet", "backup_internet_note", "backup_power", "backup_power_note", "linkedin_url", "portfolio_url"]);
  });
  it("database levels use 40, 70 and 90 boundaries", () => {
    expect(sql).toContain("WHEN _score<40 THEN 'Getting started' WHEN _score<70 THEN 'Good' WHEN _score<90 THEN 'Strong' ELSE 'Excellent'");
  });
  it("database grants allow only links, backup checkboxes and notes to be updated", () => {
    expect(grants).toContain("REVOKE ALL ON public.applicant_trust FROM anon, authenticated;");
    expect(grants).toContain("GRANT UPDATE (linkedin_url, portfolio_url, backup_internet, backup_internet_note, backup_power, backup_power_note) ON public.applicant_trust TO authenticated;");
  });
  it("database trigger rejects modified verification results", () => {
    for (const field of ["phone_verified_at", "id_verified_at", "selfie_verified_at", "speed_mbps", "speed_tested_at", "assessment_passed_at"]) {
      expect(sql).toContain(`NEW.${field} IS DISTINCT FROM OLD.${field}`);
    }
    expect(sql).toContain("RAISE EXCEPTION 'Verification results can only be set server-side.'");
  });
  it("score breakdown is limited to owner, admin or an application recipient", () => {
    expect(sql).toContain("auth.uid()=_owner OR public.has_role(auth.uid(),'admin')");
    expect(sql).toContain("a.applicant_id=_owner AND j.owner_id=auth.uid()");
    expect(sql).toContain("RAISE EXCEPTION 'Not allowed to view this applicant score.'");
  });
});