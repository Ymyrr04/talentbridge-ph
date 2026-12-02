import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { identityAttemptsRemaining, validateIdentityPhoto, startIdentityInput, reviewIdentityInput } from "./identityVerificationRules";

const sql = readFileSync("drizzle/migrations/0040_private_manual_identity_verification.sql", "utf8");
const grants = readFileSync("drizzle/migrations/0041_lock_identity_verification_grants.sql", "utf8");
describe("private manual identity verification", () => {
  it("allows exactly two attempts in a rolling 30-day window", () => {
    const now = new Date("2026-12-02T14:00:00Z");
    expect(identityAttemptsRemaining([], now)).toBe(2);
    expect(identityAttemptsRemaining(["2026-12-01T14:00:00Z"], now)).toBe(1);
    expect(identityAttemptsRemaining(["2026-12-01T14:00:00Z", "2026-11-03T14:00:00Z"], now)).toBe(0);
    expect(identityAttemptsRemaining(["2026-11-02T14:00:00Z"], now)).toBe(2);
    expect(sql).toContain("created_at>now()-interval '30 days')>=2");
    expect(sql).toContain("pg_advisory_xact_lock");
  });
  it("requires explicit consent before starting", () => {
    expect(startIdentityInput.safeParse({ consent: false }).success).toBe(false);
    expect(startIdentityInput.safeParse({ consent: true }).success).toBe(true);
  });
  it("requires the applicant role for starting and submitting requests", () => {
    const functions = readFileSync("src/lib/identityVerification.functions.ts", "utf8");
    expect(functions.match(/_role: "applicant"/g)).toHaveLength(2);
    expect(functions.match(/middleware\(\[requireSupabaseAuth\]\)/g)).toHaveLength(2);
    expect(sql.match(/IF NOT public.has_role\(_owner,'applicant'\)/g)).toHaveLength(2);
    expect(sql).toContain("REVOKE ALL ON FUNCTION public.begin_id_verification(uuid) FROM PUBLIC,anon,authenticated;");
    expect(sql).toContain("REVOKE ALL ON FUNCTION public.submit_id_verification(uuid,uuid) FROM PUBLIC,anon,authenticated;");
  });
  it("does not accept caller-selected owners or identity details", () => {
    expect(startIdentityInput.safeParse({ consent: true, owner: "someone else" }).success).toBe(false);
    expect(reviewIdentityInput.safeParse({ id: "ca14c3ac-1939-4165-b182-d3d9f498cb09", decision: "verified", birthdate: "1990-01-01" }).success).toBe(false);
  });
  it("restricts photos to JPG, PNG and WebP, no more than 10 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(() => validateIdentityPhoto({ type, size: 10 * 1024 * 1024 })).not.toThrow();
    expect(() => validateIdentityPhoto({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 })).toThrow();
    expect(() => validateIdentityPhoto({ type: "image/svg+xml", size: 100 })).toThrow();
    expect(() => validateIdentityPhoto({ type: "image/jpeg", size: 0 })).toThrow();
  });
  it("awards ID and selfie verification together only after admin approval", () => {
    expect(sql).toContain("NOT public.has_role(auth.uid(),'admin')");
    expect(sql).toContain("IF _decision='verified' THEN");
    expect(sql).toContain("INSERT INTO public.applicant_trust(owner_id,id_verified_at,selfie_verified_at)");
    expect(sql).toContain("r.submitted_at IS NULL OR r.status<>'pending'");
  });
  it("prevents replacing submitted photos", () => {
    expect(sql).toContain("v.status='pending' AND v.submitted_at IS NULL");
    expect(sql).toContain("public.identity_upload_allowed(name)");
  });
  it("denies client access to verification rows and private photos", () => {
    expect(sql).toContain("USING (owner_id=auth.uid() OR public.has_role(auth.uid(),'admin'))");
    expect(sql).toContain("(v.owner_id=auth.uid() OR public.has_role(auth.uid(),'admin'))");
    expect(sql).not.toContain("GRANT INSERT ON public.id_verifications TO authenticated");
    expect(sql).toContain("GRANT ALL ON public.id_verifications TO service_role");
    expect(grants).toContain("REVOKE ALL ON public.id_verifications FROM PUBLIC,anon,authenticated;");
    expect(grants).toContain("GRANT SELECT ON public.id_verifications TO authenticated;");
  });
  it("returns only a boolean badge with the permitted profile or application ID", () => {
    expect(sql).toContain("RETURNS TABLE(application_id uuid,id_verified boolean)");
    expect(sql).toContain("RETURNS TABLE(profile_id uuid,id_verified boolean)");
    expect(sql).toContain("WHERE j.owner_id=auth.uid() AND public.has_role(auth.uid(),'client')");
    expect(sql).toContain("WHERE p.status='published'");
  });
});