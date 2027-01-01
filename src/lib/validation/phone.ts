import { z } from "zod";

// Sri Lankan numbers: 9 digits after the 0 / +94. Mobiles 070–078; landlines by area code.
const NATIONAL = /^(7[0-8]|11|2[1-7]|3[1-8]|4[157]|5[124578]|6[3567]|81|91)\d{7}$/;

/** "0771234567" for any usual way of writing a Sri Lankan number, or null if it isn't one. */
export function toSriLankanPhone(raw: string): string | null {
  const s = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(s)) return null;
  const national = s.replace(/\D/g, "").replace(/^(0094|94|0)(?=\d{9}$)/, "");
  return NATIONAL.test(national) && !national.endsWith("0000000") ? `0${national}` : null;
}

/** Required phone the courier can call. Saved in one form so limits and tracking can compare it. */
export const phoneSchema = z.string().max(30).transform((v, ctx) => {
  const phone = toSriLankanPhone(v);
  if (phone) return phone;
  ctx.addIssue({ code: "custom", message: "Enter a valid Sri Lankan phone number, like 077 123 4567" });
  return z.NEVER;
});
