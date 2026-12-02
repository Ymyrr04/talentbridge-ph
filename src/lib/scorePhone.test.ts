import { describe, expect, it } from "vitest";
import { scorePhoneValue, splitScorePhone } from "./scorePhone";

describe("optional score phone", () => {
  it("can be left empty or removed", () => expect(scorePhoneValue("+63", "")).toBeNull());
  it("allows 7 digits total", () => expect(scorePhoneValue("+63", "12345")).toBe("+6312345"));
  it("rejects fewer than 7 total digits", () => expect(() => scorePhoneValue("+63", "1234")).toThrow("7–15"));
  it("allows 15 digits total", () => expect(scorePhoneValue("+63", "1".repeat(13))).toHaveLength(16));
  it("rejects more than 15 total digits", () => expect(() => scorePhoneValue("+63", "1".repeat(14))).toThrow("7–15"));
  for (const number of ["1234abc", "123 4567", "123-4567", "+1234567", "１２３４５６７"]) it(`rejects non-digit input ${number}`, () => expect(() => scorePhoneValue("+1", number)).toThrow("digits only"));
  it("requires a real country calling code", () => expect(() => scorePhoneValue("+999", "1234567")).toThrow("country code"));
  it("splits saved numbers without losing digits", () => {
    const split = splitScorePhone("+639171234567");
    expect(split).toEqual({ code: "+63", number: "9171234567" });
    expect(scorePhoneValue(split.code, split.number)).toBe("+639171234567");
  });
});