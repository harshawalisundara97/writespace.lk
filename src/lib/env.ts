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
