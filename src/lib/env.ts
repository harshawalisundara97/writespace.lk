// True when Supabase is configured. When false, the app runs in "demo mode":
// catalog reads come from an in-repo fixture and cart/checkout/admin are
// read-only, so the storefront is viewable with zero backend setup.
export function hasSupabase(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

// WS-001: the interactive "/play" drag-and-drop shopping experience ships
// behind a flag so it never regresses the proven storefront. It is OFF unless
// NEXT_PUBLIC_PLAY_ENABLED is "1"/"true". When off, /play 404s and the homepage
// shows no entry point. (NEXT_PUBLIC_* so both server and client can read it.)
export function isPlayEnabled(): boolean {
  const v = process.env.NEXT_PUBLIC_PLAY_ENABLED;
  return v === "1" || v === "true";
}

/** All three Supabase keys are present, so sign-in, permissions and the server client can work. */
export function isBackendReady(): boolean {
  return hasSupabase() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** The live site never falls back to sample data: with a key missing it shows a maintenance page. */
export function isSiteClosed(): boolean {
  return process.env.VERCEL_ENV === "production" && !isBackendReady();
}

/**
 * The sample admin (no sign-in) exists only for local development with no Supabase, and only when
 * switched on with ALLOW_DEMO_ADMIN=1. Never in a production build or anywhere on Vercel.
 */
export function isDemoAdminAllowed(): boolean {
  return !hasSupabase() && process.env.ALLOW_DEMO_ADMIN === "1" && process.env.NODE_ENV === "development" && !process.env.VERCEL_ENV;
}
