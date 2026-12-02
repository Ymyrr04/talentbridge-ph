import { z } from "zod";

export const SPEED_TESTS_PER_DAY = 3;
export const speedTestInput = z.object({
  downloadMbps: z.number().finite().min(0).max(10000),
  uploadMbps: z.number().finite().min(0).max(10000),
});

export function speedTestDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function speedRetestRecommended(testedAt: string, now = new Date()) {
  const tested = new Date(testedAt);
  if (!Number.isFinite(tested.getTime())) return false;
  const expires = new Date(tested);
  const targetMonth = expires.getUTCMonth() + 6;
  const day = expires.getUTCDate();
  expires.setUTCDate(1);
  expires.setUTCMonth(targetMonth);
  const lastDay = new Date(Date.UTC(expires.getUTCFullYear(), expires.getUTCMonth() + 1, 0)).getUTCDate();
  expires.setUTCDate(Math.min(day, lastDay));
  return now.getTime() > expires.getTime();
}