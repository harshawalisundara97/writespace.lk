import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createFakeDb } from "./helpers/fake-db";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => { throw new Error("REDIRECT:" + url); }),
}));

const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  adminRow: null as { role: string; permissions: string[] } | null,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: state.user } }) } }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => createFakeDb(() => ({ data: state.adminRow })).db,
}));

import { getAdminContext, requireAdmin, requirePerm, checkPerm, can } from "@/lib/auth/guards";

describe("admin guards", () => {
  const env = { ...process.env };
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service";
    state.user = null;
    state.adminRow = null;
  });
  afterEach(() => { process.env = { ...env }; });

  it("nobody is an admin while any key is missing", async () => {
    state.user = { id: "a1" };
    state.adminRow = { role: "admin", permissions: [] };
    for (const k of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) {
      const old = process.env[k];
      delete process.env[k];
      expect(await getAdminContext()).toBeNull();
      process.env[k] = old;
    }
  });

  it("the sample admin needs an explicit local opt-in and never works in a production build", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    vi.stubEnv("ALLOW_DEMO_ADMIN", "1");
    vi.stubEnv("NODE_ENV", "development");
    expect(await getAdminContext()).toMatchObject({ userId: "demo-admin" });
    vi.stubEnv("NODE_ENV", "production");
    expect(await getAdminContext()).toBeNull();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(await getAdminContext()).toBeNull();
    vi.unstubAllEnvs();
  });

  it("returns null for anonymous users and non-admin users", async () => {
    expect(await getAdminContext()).toBeNull();
    state.user = { id: "u1" };
    expect(await getAdminContext()).toBeNull();
  });

  it("requireAdmin redirects to login when not an admin", async () => {
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login?next=/admin");
  });

  it("admin role passes every permission", async () => {
    state.user = { id: "a1" };
    state.adminRow = { role: "admin", permissions: [] };
    const ctx = await requirePerm("settings:write");
    expect(ctx.userId).toBe("a1");
    expect(can(ctx, "staff:write")).toBe(true);
  });

  it("staff passes only granted permissions", async () => {
    state.user = { id: "s1" };
    state.adminRow = { role: "staff", permissions: ["orders:write"] };
    await expect(requirePerm("orders:write")).resolves.toMatchObject({ role: "staff" });
    await expect(requirePerm("refunds:create")).rejects.toThrow("REDIRECT:/admin");
  });

  it("checkPerm returns ok:false instead of throwing on refusal", async () => {
    state.user = { id: "s1" };
    state.adminRow = { role: "staff", permissions: ["orders:write"] };
    await expect(checkPerm("orders:write")).resolves.toMatchObject({ ok: true, ctx: { role: "staff" } });
    await expect(checkPerm("refunds:create")).resolves.toMatchObject({ ok: false, error: expect.stringContaining("refunds:create") });
  });
});
