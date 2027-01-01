// Every admin action, page and route checks the person on the server, and refuses before touching data.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createFakeDb } from "./helpers/fake-db";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn((u: string) => { throw new Error("REDIRECT:" + u); }), notFound: vi.fn() }));
const h = vi.hoisted(() => ({
  user: null as { id: string } | null, row: null as { role: string; permissions: string[] } | null,
  touched: [] as string[], rpc: [] as string[], verified: true,
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: h.user } }) } }) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    ...createFakeDb((c) => {
      if (c.table === "admin_users" && c.op === "select") return { data: h.row };
      if (c.table === "customers" && c.op === "select") return { data: { id: "new-person" } };
      h.touched.push(`${c.op} ${c.table}`);
      return { data: null };
    }).db,
    rpc: async (n: string) => { h.rpc.push(n); return { data: null, error: null }; },
    storage: { from: () => { h.touched.push("storage"); return {}; } },
    auth: { admin: { getUserById: async () => ({ data: { user: { email_confirmed_at: h.verified ? "2027-01-01" : null } } }) } },
  }),
}));

const files = (dir: string, match: RegExp): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p, match) : match.test(f) ? [p] : [];
});
const ACTIONS = files("src/lib/admin", /-actions\.ts$/);
const PAGES = files("src/app/admin", /^page\.tsx$/);

beforeEach(() => {
  Object.assign(h, { user: null, row: null, touched: [], rpc: [], verified: true });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("ALLOW_DEMO_ADMIN", "");
});
afterEach(() => vi.unstubAllEnvs());

async function callAll(): Promise<{ name: string; out: unknown }[]> {
  const res: { name: string; out: unknown }[] = [];
  for (const f of ACTIONS) {
    const mod = (await import(/* @vite-ignore */ "../../" + f)) as Record<string, unknown>;
    for (const [name, fn] of Object.entries(mod)) {
      if (typeof fn !== "function") continue;
      const out = await (fn as (...a: unknown[]) => Promise<unknown>)("x", "x", "x").catch((e: Error) => e.message);
      res.push({ name, out });
    }
  }
  return res;
}

describe("admin actions", () => {
  it("finds them all", async () => { expect((await callAll()).length).toBeGreaterThanOrEqual(30); });

  const sentToLogin = async () => {
    for (const r of await callAll()) expect(r).toEqual({ name: r.name, out: "REDIRECT:/login?next=/admin" });
    expect([h.touched, h.rpc]).toEqual([[], []]);
  };
  it("send signed-out visitors away without touching data", sentToLogin);
  it("send customers away without touching data", async () => { h.user = { id: "c" }; await sentToLogin(); });
  it("send everyone away when a key is missing", async () => {
    h.user = { id: "a" }; h.row = { role: "admin", permissions: [] };
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    await sentToLogin();
  });
  it("refuse staff who lack the permission, without touching data", async () => {
    h.user = { id: "s" }; h.row = { role: "staff", permissions: [] };
    for (const r of await callAll()) expect(r).toMatchObject({ name: r.name, out: { ok: false, error: expect.stringContaining("permission") } });
    expect([h.touched, h.rpc]).toEqual([[], []]);
  });
});

describe("admin pages", () => {
  const PERM: Record<string, string> = {
    "audit": "requireAdminRole()", "": "requireAdmin()",
    "orders": "orders:write", "quotes": "orders:write", "reports": "orders:write", "refunds": "refunds:create",
    "products": "products:write", "bundles": "products:write", "book-lists": "products:write", "reviews": "products:write",
    "search": "products:write", "categories": "products:write", "inventory": "inventory:write",
    "promotions": "promotions:write", "banners": "promotions:write", "customers": "customers:write",
    "staff": "staff:write", "settings": "settings:write",
  };
  for (const p of PAGES) {
    const section = p.replace("src/app/admin", "").split("/")[1].replace("page.tsx", "");
    it(`${p} checks ${PERM[section]} first`, () => {
      const body = readFileSync(p, "utf8").split(/export default async function[^\n]*\n/)[1] ?? "";
      const want = PERM[section]?.includes("(") ? PERM[section] : `requirePerm("${PERM[section]}")`;
      const first = body.split("\n").find((l) => l.includes("await")) ?? "";
      expect(first).toContain(want);
    });
  }
});

describe("admin downloads", () => {
  const routes: [string, string, (r: Record<string, unknown>) => Promise<Response>][] = [
    ["product export", "products:write", (m) => (m.GET as () => Promise<Response>)()],
    ["invoice", "orders:write", (m) => (m.GET as (r: Request, c: unknown) => Promise<Response>)(new Request("https://x.test/a"), { params: Promise.resolve({ id: "1" }) })],
  ];
  const path: Record<string, string> = { "product export": "../../src/app/api/admin/products/export/route", invoice: "../../src/app/admin/orders/[id]/invoice/route" };
  for (const [name, perm, call] of routes) {
    it(`${name} needs ${perm}`, async () => {
      const mod = await import(/* @vite-ignore */ path[name]);
      expect((await call(mod)).status).toBe(403);
      h.user = { id: "s" }; h.row = { role: "staff", permissions: ["promotions:write"] };
      expect((await call(mod)).status).toBe(403);
      expect(h.touched).toEqual([]);
    });
  }
  it("email preview is staff only", async () => {
    const { GET } = await import("@/app/api/email-preview/route");
    const { NextRequest } = await import("next/server");
    expect((await GET(new NextRequest("https://x.test/api/email-preview"))).status).toBe(403);
  });
});

describe("adding staff", () => {
  it("refuses an account whose email was never verified", async () => {
    const { inviteStaff } = await import("@/lib/admin/staff-actions");
    h.user = { id: "a" }; h.row = { role: "admin", permissions: [] }; h.verified = false;
    // The actor is an admin; the person being added has no staff row yet.
    const real = h.row; let n = 0;
    Object.defineProperty(h, "row", { configurable: true, get: () => (n++ === 0 ? real : null), set: () => {} });
    expect(await inviteStaff("new@example.test", "staff", [])).toMatchObject({ ok: false, error: expect.stringMatching(/verif/i) });
    expect(h.touched.filter((t) => t.startsWith("insert"))).toEqual([]);
    Object.defineProperty(h, "row", { configurable: true, writable: true, value: null });
  });
});
