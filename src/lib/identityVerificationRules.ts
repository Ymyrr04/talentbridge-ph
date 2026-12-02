import { z } from "zod";

export const ID_ATTEMPTS = 2;
export const ID_WINDOW_DAYS = 30;
export const ID_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const ID_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const startIdentityInput = z.object({ consent: z.literal(true) }).strict();
export const submitIdentityInput = z.object({ id: z.string().uuid() }).strict();
export const reviewIdentityInput = z.object({ id: z.string().uuid(), decision: z.enum(["verified", "failed", "name_mismatch"]) }).strict();

export function validateIdentityPhoto(file: { type: string; size: number }) {
  if (!ID_PHOTO_TYPES.includes(file.type)) throw new Error("Choose a JPG, PNG or WebP photo.");
  if (file.size <= 0 || file.size > ID_PHOTO_MAX_BYTES) throw new Error("Each photo must be no larger than 10 MB.");
}
export function identityAttemptsRemaining(dates: string[], now = new Date()) {
  const cutoff = now.getTime() - ID_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return Math.max(0, ID_ATTEMPTS - dates.filter((d) => new Date(d).getTime() > cutoff).length);
}