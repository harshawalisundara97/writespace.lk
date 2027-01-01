// Password reset rules shared by the page and the server action.
import { z } from "zod";

// Supabase refuses passwords over 72 bytes. Checked before the link is used, because a link works only once.
export const newPasswordSchema = z
  .object({ password: z.string().min(8, "Password must be at least 8 characters"), confirm: z.string() })
  .refine((v) => new TextEncoder().encode(v.password).length <= 72, "Password is too long. Use 72 characters or fewer.")
  .refine((v) => v.password === v.confirm, "The two passwords don't match");

const TOKEN = /^[A-Za-z0-9_-]{20,200}$/;
export const isResetToken = (v: unknown): v is string => typeof v === "string" && TOKEN.test(v);

/** The emailed link is /reset-password#token_hash=…; the part after # never reaches a server or its logs. */
export function resetTokenFromHash(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("token_hash");
  return isResetToken(token) ? token : null;
}
