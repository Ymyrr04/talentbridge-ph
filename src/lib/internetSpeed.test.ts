import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SPEED_TESTS_PER_DAY, speedTestInput, speedRetestRecommended } from "./internetSpeed";

const migration = readFileSync("drizzle/migrations/0039_applicant_internet_speed_tests.sql", "utf8");
describe("internet speed rules", () => {
  it("accepts download/upload values from 0 through 10000", () => {
    expect(speedTestInput.parse({ downloadMbps: 0, uploadMbps: 10000 })).toEqual({ downloadMbps: 0, uploadMbps: 10000 });
  });
  for (const field of ["downloadMbps", "uploadMbps"] as const) {
    for (const bad of [-1, 10001, NaN, Infinity, "48", null]) it(`rejects ${field} ${String(bad)}`, () => {
      expect(speedTestInput.safeParse({ downloadMbps: 48, uploadMbps: 12, [field]: bad }).success).toBe(false);
    });
  }
  it("allows only 3 saves per applicant per UTC day", () => {
    expect(SPEED_TESTS_PER_DAY).toBe(3);
    expect(migration).toContain("tested_at>=day_start) >=3");
    expect(migration).toContain("date_trunc('day',now() AT TIME ZONE 'UTC')");
    expect(migration).toContain("pg_advisory_xact_lock");
  });
  it("only service role can call the atomic save function", () => {
    expect(migration).toContain("REVOKE ALL ON FUNCTION public.save_applicant_speed_test(uuid,numeric,numeric) FROM PUBLIC,anon,authenticated;");
    expect(migration).toContain("GRANT EXECUTE ON FUNCTION public.save_applicant_speed_test(uuid,numeric,numeric) TO service_role;");
  });
  it("clients receive internet results only for their own applications", () => {
    expect(migration).toContain("WHERE j.owner_id=auth.uid() AND t.speed_mbps IS NOT NULL AND t.speed_tested_at IS NOT NULL");
  });
  it("exactly six months does not yet need retesting", () => expect(speedRetestRecommended("2026-06-02T12:00:00Z", new Date("2026-12-02T12:00:00Z"))).toBe(false));
  it("older than six months recommends retesting", () => expect(speedRetestRecommended("2026-06-02T12:00:00Z", new Date("2026-12-02T12:00:01Z"))).toBe(true));
  it("month-end results expire after six calendar months", () => expect(speedRetestRecommended("2026-08-31T00:00:00Z", new Date("2027-03-01T00:00:00Z"))).toBe(true));
  it("retest recommendation does not remove speed points", () => {
    const scoreSql = readFileSync("drizzle/migrations/0038_optional_phone_number_score.sql", "utf8");
    expect(scoreSql).toContain("SELECT 'speed',5,EXISTS(SELECT 1 FROM t WHERE speed_mbps>=25 AND speed_tested_at IS NOT NULL)");
  });
});