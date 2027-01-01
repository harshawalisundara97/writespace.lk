// Every public form that writes, emails or looks something up is limited, and refuses before doing it.
import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({ limits: [] as string[], work: [] as string[] }));
const TOO_MANY = "Too many attempts. Please wait a while and try again.";
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/env", () => ({ hasSupabase: () => true }));
vi.mock("@/lib/security/rate-limit", () => ({ TOO_MANY: "Too many attempts. Please wait a while and try again.", withinLimit: async (a: string) => { h.limits.push(a); return false; } }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => { h.work.push("auth"); return {}; } }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => { h.work.push("db"); return {}; } }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => { h.work.push("auth"); return {}; } }));
vi.mock("@/lib/cart/actions", () => ({ getCartLines: async () => [] }));
vi.mock("@/lib/catalog/queries", () => ({ getStoreSettings: async () => ({}) }));
vi.mock("@/lib/email/enquiry", () => ({ sendEnquiry: async () => { h.work.push("email"); return "sent"; } }));

import { signIn, signUp } from "@/lib/auth/actions";
import { requestPasswordReset, resetPassword } from "@/lib/auth/reset-actions";
import { saveGuestDetails } from "@/lib/auth/guest-actions";
import { trackOrder } from "@/lib/orders/track-actions";
import { requestStockAlert } from "@/lib/stock-alerts/actions";
import { requestQuote, acceptQuote } from "@/lib/quotes/actions";
import { POST } from "@/app/api/contact/route";

const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const id = "10000000-0000-4000-8000-000000000001";
beforeEach(() => { h.limits = []; h.work = []; });

describe("public forms", () => {
  const cases: [string, () => Promise<unknown>][] = [
    ["sign_in", () => signIn(form({ email: "a@x.test", password: "password1" }))],
    ["sign_up", () => signUp(form({ email: "a@x.test", password: "password1" }))],
    ["password_reset", () => requestPasswordReset("a@x.test")],
    ["password_set", () => resetPassword({ token: "a".repeat(56), password: "password1", confirm: "password1" })],
    ["guest_account", () => saveGuestDetails(id, "password1")],
    ["track", () => trackOrder({ orderNumber: "WS-20270101-123456", contact: "a@x.test" })],
    ["stock_alert", () => requestStockAlert({ variant_id: id, email: "a@x.test" })],
    ["quote", () => requestQuote({ contact_name: "Ann", email: "a@x.test" })],
    ["quote_accept", () => acceptQuote({ token: "a".repeat(64), line1: "1 Road", city: "Colombo", phone: "0771234567" })],
  ];
  for (const [action, run] of cases) {
    it(`${action} is limited`, async () => {
      expect(await run()).toMatchObject({ ok: false, error: TOO_MANY });
      expect([h.limits, h.work]).toEqual([[action], []]);
    });
  }
  const contact = (o = {}) => POST(new Request("https://x.test/api/contact", { method: "POST", body: JSON.stringify({ name: "Ann", email: "a@x.test", subject: "Hello", message: "Do you sell blue ink?", ...o }) }) as never);
  it("contact is limited with a 429", async () => {
    expect((await contact()).status).toBe(429);
    expect(h.work).toEqual([]);
  });
  it("a filled trap field is refused, not answered with a false success", async () => {
    expect((await contact({ company: "spam" })).status).toBe(400);
    expect(await requestQuote({ contact_name: "Ann", email: "a@x.test", website: "spam" })).toMatchObject({ ok: false });
  });
});
