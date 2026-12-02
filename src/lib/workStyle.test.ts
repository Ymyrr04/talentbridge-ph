import { describe, expect, it } from "vitest";
import { parseWorkStyle } from "./workStyle";
import { METRICS } from "./pcp";

describe("parseWorkStyle", () => {
  it("keeps only allowed fields and orders metrics like the question bank", () => {
    const names = (METRICS as { name: string }[]).map(m => m.name);
    const parsed = parseWorkStyle({
      manage: "Give space", looking_for: ["A"], archetypes: [{ name: "x" }], flags: ["f"],
      metrics: [{ name: names[1], left_pole: "L", right_pole: "R", result: "Flexible", score_1_to_5: 3 }, { name: names[0], result: "Leans: L" }],
    });
    expect(parsed).not.toHaveProperty("archetypes");
    expect(parsed).not.toHaveProperty("flags");
    expect(parsed?.metrics.map(m => m.name)).toEqual([names[0], names[1]]);
    expect(parsed?.metrics[1]).not.toHaveProperty("score_1_to_5");
  });
  it("returns null when nothing is shared", () => { expect(parseWorkStyle(null)).toBeNull(); });
});
