import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { isBackendReady, isDemoAdminAllowed, isSiteClosed } from "@/lib/env";

const under = (path: string, base: string) => path === base || path.startsWith(base + "/");

// Says nothing about what is missing: that is for the server log, not visitors.
function unavailable(api: boolean): NextResponse {
  const headers = { "cache-control": "no-store", "retry-after": "600", "x-robots-tag": "noindex" };
  if (api) return NextResponse.json({ error: "Temporarily unavailable" }, { status: 503, headers });
  return new NextResponse(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Back soon</title>` +
    `<body style="font-family:system-ui;display:grid;place-items:center;min-height:90vh;margin:0;padding:24px;text-align:center"><main><h1>We'll be back soon</h1>` +
    `<p>This page is temporarily unavailable. Please try again later.</p></main></body></html>`,
    { status: 503, headers: { ...headers, "content-type": "text/html; charset=utf-8" } },
  );
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const api = under(path, "/api");
  const adminArea = under(path, "/admin") || under(path, "/api/admin");
  if (isSiteClosed() || (adminArea && !isBackendReady() && !isDemoAdminAllowed())) {
    console.error("[middleware] Supabase settings are missing; refusing", path);
    return unavailable(api);
  }

  // ?lang=si|ta|en (TASK-NEXT-010c): apply to this render and remember it. The URL keeps
  // its ?lang so hreflang alternates are crawlable without cookies.
  const lang = request.nextUrl.searchParams.get("lang");
  if (isLocale(lang)) request.cookies.set(LOCALE_COOKIE, lang);
  let response = NextResponse.next({ request });
  const withLocale = (res: NextResponse) => {
    if (isLocale(lang)) res.cookies.set(LOCALE_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return withLocale(response); // sample storefront (local and previews only; see above)

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refresh session.
  const user = await supabase.auth.getUser().then((r) => r.data.user, () => null);

  // Admin gate (first line of defense; server actions + RLS also enforce).
  if (adminArea) {
    if (!user) {
      if (api) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
      const to = new URL("/login", request.url);
      to.searchParams.set("next", path);
      return NextResponse.redirect(to);
    }
    const admin = await supabase.from("admin_users").select("id").eq("id", user.id).maybeSingle()
      .then((r) => r.data, () => null);
    if (!admin) {
      return api ? NextResponse.json({ error: "Forbidden" }, { status: 403 }) : NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Require auth for account area.
  if (under(path, "/account") && !user) {
    const to = new URL("/login", request.url);
    to.searchParams.set("next", path);
    return NextResponse.redirect(to);
  }

  return withLocale(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/webhooks|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
