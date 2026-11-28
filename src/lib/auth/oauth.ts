// Google sign-in (CUST-05) — pure helpers shared by the button and /auth/callback.

export const DEFAULT_AFTER_SIGN_IN = "/account/orders";

// Only same-site relative paths survive; anything else (absolute URLs, protocol-relative
// "//evil", backslash tricks, control characters, the callback itself) falls back to the
// default. Prevents an open redirect through ?next=.
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_AFTER_SIGN_IN;
  const next = raw.trim();
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return DEFAULT_AFTER_SIGN_IN;
  for (let i = 0; i < next.length; i++) if (next.charCodeAt(i) < 32) return DEFAULT_AFTER_SIGN_IN;
  if (next.startsWith("/auth/callback")) return DEFAULT_AFTER_SIGN_IN;
  return next;
}

// The button only shows once the owner has created the Google OAuth client and enabled the
// provider in Supabase (NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=1); never in demo mode.
export function isGoogleAuthEnabled(env: Record<string, string | undefined>): boolean {
  const flag = env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY && (flag === "1" || flag === "true"));
}

export function oauthCallbackUrl(origin: string, next: string): string {
  const url = new URL("/auth/callback", origin);
  const safe = safeNextPath(next);
  if (safe !== DEFAULT_AFTER_SIGN_IN) url.searchParams.set("next", safe);
  return url.toString();
}

// Google puts the display name in full_name and name (Supabase copies both); trim and cap it.
export function nameFromMetadata(meta: Record<string, unknown> | null | undefined): string | null {
  for (const key of ["full_name", "name"]) {
    const v = meta?.[key];
    if (typeof v === "string" && v.trim()) return v.trim().slice(0, 120);
  }
  return null;
}
