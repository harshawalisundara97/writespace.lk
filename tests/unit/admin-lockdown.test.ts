// /admin is never open to the public: not with missing keys, not with a broken session, not to customers.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const s = vi.hoisted(() => ({
  user: null as { id: string } | null, staff: false,
  userError: null as Error | null, lookupError: null as Error | null,
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: async () => { if (s.userError) throw s.userError; return { data: { user: s.user } }; } },
    from: () => {
      const q = {
        select: () => q, eq: () => q,
        maybeSingle: async () => { if (s.lookupError) throw s.lookupError; return { data: s.staff ? { id: "x" } : null }; },
      };
      return q;
    },
  }),
}));

import { middleware } from "@/middleware";

const KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"] as const;
const go = (path: string) => middleware(new NextRequest(`https://shop.test${path}`));
const passed = (r: Response) => r.headers.get("x-middleware-next") === "1";
const ADMIN = ["/admin", "/admin/orders", "/admin/orders/1/invoice", "/admin/settings", "/api/admin/products/export", "/api/admin/reports/export"];

beforeEach(() => {
  Object.assign(s, { user: null, staff: false, userError: null, lookupError: null });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("ALLOW_DEMO_ADMIN", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("missing keys", () => {
  for (const env of ["production", "preview", ""]) {
    for (const key of KEYS) {
      it(`admin answers 503 when ${key} is missing (${env || "self-hosted"})`, async () => {
        vi.stubEnv("VERCEL_ENV", env);
        vi.stubEnv(key, "");
        s.user = { id: "u" }; s.staff = true;
        for (const p of ADMIN) {
          const r = await go(p);
          expect([p, r.status, passed(r)]).toEqual([p, 503, false]);
          expect(r.headers.get("cache-control")).toBe("no-store");
        }
      });
    }
  }
  it("the live site shows maintenance everywhere instead of sample data", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    for (const p of ["/", "/products", "/checkout", "/account"]) expect((await go(p)).status).toBe(503);
  });
  it("names no key or setting in the response", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(await (await go("/admin")).text()).not.toMatch(/supabase|key|env/i);
  });
  it("previews can still show the sample storefront", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(passed(await go("/products"))).toBe(true);
  });
});

describe("who gets past the door", () => {
  const denied = async () => {
    for (const p of ADMIN) {
      const r = await go(p);
      expect([p, passed(r)]).toEqual([p, false]);
      expect(p.startsWith("/api/") ? [401, 403] : [307]).toContain(r.status);
    }
  };
  it("signed-out visitors don't", denied);
  it("customers don't", async () => { s.user = { id: "c" }; await denied(); });
  it("an unreadable session doesn't", async () => { s.userError = new Error("bad jwt"); s.staff = true; await denied(); });
  it("a failed staff lookup doesn't", async () => { s.user = { id: "c" }; s.lookupError = new Error("db down"); await denied(); });
  it("staff do", async () => { s.user = { id: "s" }; s.staff = true; expect(passed(await go("/admin"))).toBe(true); });
  it("a path that only starts with the same letters is not treated as admin", async () => {
    expect(passed(await go("/administration-supplies"))).toBe(true);
  });
});
