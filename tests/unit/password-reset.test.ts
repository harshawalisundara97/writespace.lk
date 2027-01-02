// Password reset: never reveals who has an account, never logs private data, never wastes a one-time link.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

type Err = { code?: string; status?: number; message?: string } | null;
const h = vi.hoisted(() => ({
  calls: [] as string[], later: [] as (() => Promise<void>)[], throwOn: "",
  request: null as unknown, verify: null as unknown, update: null as unknown, options: null as unknown, args: {} as Record<string, unknown>,
}));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: (f: () => Promise<void>) => { h.later.push(f); } }));
vi.mock("@/lib/env", () => ({ hasSupabase: () => true }));
vi.mock("@/lib/security/rate-limit", () => ({ TOO_MANY: "Too many", withinLimit: async () => true }));
vi.mock("@supabase/supabase-js", () => {
  const step = (name: string, result: () => unknown) => async (...args: unknown[]) => {
    h.calls.push(name); h.args[name] = args;
    if (h.throwOn === name) throw new Error("network down for ann@x.test");
    return result();
  };
  return { createClient: (_u: string, _k: string, options: unknown) => {
    h.options = options;
    return { auth: {
      resetPasswordForEmail: step("request", () => ({ error: h.request })),
      verifyOtp: step("verify", () => ({ data: { session: h.verify ? null : {} }, error: h.verify })),
      updateUser: step("update", () => ({ error: h.update })),
      signOut: step("signOut", () => ({ error: null })),
    } };
  } };
});

import { requestPasswordReset, resetPassword } from "@/lib/auth/reset-actions";
import { resetTokenFromHash } from "@/lib/auth/password-reset";

const token = "a1b2c3d4".repeat(7);
const good = { token, password: "new-password-1", confirm: "new-password-1" };
const err = (code: string, status: number): Err => ({ code, status, message: `failed for ann@x.test ${token}` });
let logged: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  Object.assign(h, { calls: [], later: [], throwOn: "", request: null, verify: null, update: null, args: {} });
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(JSON.stringify(logged.mock.calls)).not.toMatch(/ann@x\.test|a1b2c3d4|new-password/);
  logged.mockRestore();
});

describe("asking for a link", () => {
  it("answers before contacting Supabase, so timing reveals nothing", async () => {
    expect(await requestPasswordReset(" ann@x.test ")).toEqual({ ok: true });
    expect(h.calls).toEqual([]);
    await h.later[0]();
    expect(h.args.request).toEqual(["ann@x.test", { redirectTo: expect.stringMatching(/\/reset-password$/) }]);
  });
  it("answers the same when Supabase refuses or is down", async () => {
    h.request = err("over_email_send_rate_limit", 429);
    expect(await requestPasswordReset("ann@x.test")).toEqual({ ok: true });
    await h.later[0]();
    h.throwOn = "request";
    expect(await requestPasswordReset("ann@x.test")).toEqual({ ok: true });
    await h.later[1]();
    expect(logged).toHaveBeenCalledTimes(2);
  });
  it("refuses something that isn't an email", async () => {
    expect(await requestPasswordReset("ann")).toMatchObject({ ok: false });
    expect(h.later).toEqual([]);
  });
});

describe("choosing a new password", () => {
  it("saves it, then signs out every device and keeps no session", async () => {
    expect(await resetPassword(good)).toEqual({ ok: true });
    expect(h.calls).toEqual(["verify", "update", "signOut"]);
    expect(h.args.verify).toEqual([{ token_hash: token, type: "recovery" }]);
    expect(h.args.signOut).toEqual([{ scope: "global" }]);
    expect(h.options).toMatchObject({ auth: { persistSession: false } });
  });
  for (const [name, change, message] of [
    ["too short", { password: "short", confirm: "short" }, /at least 8/],
    ["too long in bytes", { password: "අ".repeat(30), confirm: "අ".repeat(30) }, /too long/],
    ["not matching", { confirm: "other-password" }, /don't match/],
  ] as const) {
    it(`${name}: refused without using up the link`, async () => {
      const res = await resetPassword({ ...good, ...change });
      expect(res).toMatchObject({ ok: false, error: expect.stringMatching(message) });
      expect(res.link).toBeUndefined();
      expect(h.calls).toEqual([]);
    });
  }
  it("an expired, used or made-up link asks for a new one", async () => {
    h.verify = err("otp_expired", 403);
    expect(await resetPassword(good)).toMatchObject({ ok: false, link: true, error: expect.stringMatching(/expired or has already been used/) });
    expect(h.calls).toEqual(["verify"]);
    expect(await resetPassword({ ...good, token: "x" })).toMatchObject({ ok: false, link: true });
    expect(h.calls).toEqual(["verify"]);
  });
  it("a temporary failure before the link is used lets them try again", async () => {
    h.verify = err("unexpected_failure", 500);
    const res = await resetPassword(good);
    expect([res.ok, res.link]).toEqual([false, undefined]);
    h.throwOn = "verify";
    expect((await resetPassword(good)).link).toBeUndefined();
  });
  it("a failure after the link is used asks for a new link and leaves nobody signed in", async () => {
    h.update = err("weak_password", 422);
    expect(await resetPassword(good)).toMatchObject({ ok: false, link: true, error: expect.stringMatching(/too easy/) });
    expect(h.calls).toEqual(["verify", "update", "signOut"]);
    h.throwOn = "update";
    expect(await resetPassword(good)).toMatchObject({ ok: false, link: true });
    expect(h.calls.at(-1)).toBe("signOut");
  });
  it("accepts the password they already had", async () => {
    h.update = err("same_password", 422);
    expect(await resetPassword(good)).toEqual({ ok: true });
  });
});

it("reads the link only from the part after #", () => {
  expect(resetTokenFromHash(`#token_hash=${token}`)).toBe(token);
  for (const bad of ["", "#", "#token_hash=", "#token_hash=<script>", "#access_token=abc", `#token_hash=${"a".repeat(300)}`]) expect(resetTokenFromHash(bad)).toBeNull();
});
