// Nothing may report success when the email or save behind it failed.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createFakeDb, type FakeCall, type Responder } from "./helpers/fake-db";

const h = vi.hoisted(() => ({
  send: vi.fn(async (_m: unknown): Promise<{ data: unknown; error: unknown }> => ({ data: { id: "1" }, error: null })),
  responder: null as unknown as Responder, calls: [] as FakeCall[], inbox: "shop@example.test" as string | null,
  rpc: vi.fn(async (_n: string, _a: unknown): Promise<{ data?: unknown; error: { message: string } | null }> => ({ data: true, error: null })),
}));
vi.mock("@/lib/security/rate-limit", () => ({ TOO_MANY: "Too many", withinLimit: async () => true }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("resend", () => ({ Resend: class { emails = { send: h.send }; } }));
vi.mock("@/lib/catalog/queries", () => ({ getStoreSettings: async () => ({ support_email: h.inbox, currency: "LKR" }) }));
vi.mock("@/lib/auth/guards", () => ({ checkPerm: async () => ({ ok: true, ctx: { userId: "a1", role: "admin", permissions: [] } }) }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ ...createFakeDb((c) => { h.calls.push(c); return h.responder(c); }).db, rpc: h.rpc }) }));

import { POST } from "@/app/api/contact/route";
import { sendOrderConfirmation } from "@/lib/email/order";
import { sendEmail } from "@/lib/email/marketing";
import { sendQuotePriced, sendQuoteRequestEmails } from "@/lib/email/quote";
import { recordOrderEmail } from "@/lib/email/order-log";
import { transitionOrder } from "@/lib/admin/order-actions";

const rejected = { data: null, error: { message: "domain not verified" } };
const contact = () => POST(new Request("http://x/api/contact", { method: "POST", body: JSON.stringify({ name: "Ann", email: "ann@example.test", subject: "Hi", message: "Do you sell blue ink?" }) }) as never);
const mail = { to: "ann@example.test", orderNumber: "WS-1", totalMinor: 100, currency: "LKR" };

beforeEach(() => {
  vi.clearAllMocks(); h.calls = []; h.inbox = "shop@example.test"; h.responder = () => ({ data: null });
  vi.stubEnv("RESEND_API_KEY", "re_test"); vi.stubEnv("CONTACT_INBOX", undefined);
  vi.spyOn(console, "error").mockImplementation(() => {}); vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("contact form", () => {
  it("succeeds only when the email service accepts the message", async () => {
    expect(await (await contact()).json()).toEqual({ ok: true });
  });
  it("fails when email is not set up, has no inbox, or is refused", async () => {
    h.send.mockResolvedValueOnce(rejected);
    expect((await contact()).status).toBe(502);
    vi.stubEnv("RESEND_API_KEY", "");
    expect((await contact()).status).toBe(503);
    vi.stubEnv("RESEND_API_KEY", "re_test"); h.inbox = null;
    const res = await contact();
    expect(res.status).toBe(503);
    expect((await res.json()).ok).toBe(false);
  });
});

describe("email senders report what happened", () => {
  const quote = { to: "a@example.test", contactName: "Ann", quoteNumber: "Q1", items: [], shippingMinor: 0, totalMinor: 1, savingsMinor: 0, validUntil: new Date(), url: "" };
  const request = { quoteNumber: "Q1", contactName: "Ann", email: "a@example.test", items: [], listSubtotalMinor: 1, currency: "LKR" };
  it("true when accepted, false when refused or not set up", async () => {
    expect(await sendOrderConfirmation(mail)).toBe(true);
    for (const break_ of [() => { h.send.mockResolvedValue(rejected); }, () => { vi.stubEnv("RESEND_API_KEY", ""); }]) {
      break_();
      expect(await sendOrderConfirmation(mail)).toBe(false);
      expect(await sendEmail("a@example.test", { subject: "s", html: "h" })).toBe(false);
      expect(await sendQuotePriced(quote)).toBe(false);
      expect(await sendQuoteRequestEmails(request, null)).toBe(false);
    }
    h.send.mockResolvedValue({ data: { id: "1" }, error: null });
  });
  it("records the result on the order so staff and the confirmation page can see it", async () => {
    const { db, calls } = createFakeDb();
    await recordOrderEmail(db as never, "o1", "confirmation", false);
    await recordOrderEmail(db as never, "o1", "confirmation", true);
    expect(calls.map((c) => (c.payload as { action: string }).action)).toEqual(["order.email_failed", "order.email_sent"]);
  });
});

describe("transitionOrder", () => {
  const row = { status: "fulfilled", order_number: "WS-1", email: "a@example.test", total_minor: 100, currency: "LKR", tracking_number: null, payment_method: "cod" };
  const db = (update: ReturnType<Responder>): Responder => (c) => c.table === "orders" ? (c.op === "select" ? { data: row } : update) : { data: null };
  it("reports a failed save and sends or records nothing", async () => {
    h.responder = db({ error: { message: "down" } });
    expect((await transitionOrder("o1", "shipped")).ok).toBe(false);
    expect(h.send).not.toHaveBeenCalled();
    expect(h.calls.some((c) => c.table === "audit_logs")).toBe(false);
  });
  it("refuses when someone else already moved the order", async () => {
    h.responder = db({ data: null });
    expect(await transitionOrder("o1", "shipped")).toEqual({ ok: false, error: "This order was just changed by someone else. Reload the page." });
    expect(h.calls.find((c) => c.op === "update")!.filters).toContainEqual(["status", "fulfilled"]);
  });
  it("cancels a cash order in one step, and says so when nothing was changed", async () => {
    h.responder = db({ data: { id: "o1" } });
    expect(await transitionOrder("o1", "cancelled")).toEqual({ ok: true });
    expect(h.rpc).toHaveBeenCalledWith("cancel_stocked_order", { p_order: "o1", p_from: "fulfilled", p_actor: "a1" });
    h.rpc.mockResolvedValueOnce({ data: null, error: { message: "stock failed" } });
    expect(await transitionOrder("o1", "cancelled")).toMatchObject({ ok: false });
    h.rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await transitionOrder("o1", "cancelled")).toMatchObject({ ok: false, error: expect.stringContaining("someone else") });
    expect(h.calls.some((c) => c.op === "update")).toBe(false);
  });
  it("warns when the shipped email did not go out", async () => {
    h.responder = db({ data: { id: "o1" } });
    h.send.mockResolvedValueOnce(rejected);
    expect(await transitionOrder("o1", "shipped")).toEqual({ ok: true, warning: "Order updated, but the customer's email could not be sent." });
  });
});
