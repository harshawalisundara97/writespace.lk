import { describe, it, expect, vi, beforeEach } from "vitest";
import { createHash } from "node:crypto";
import { NextRequest } from "next/server";

const markPaid = vi.fn();
const markFailed = vi.fn();
vi.mock("@/lib/payments/order-payment", () => ({ markPaid, markFailed }));

// Minimal Supabase admin-client fake: webhook_events (dedupe), orders (lookup), audit_logs.
const seen = new Set<string>();
const audits: { action: string }[] = [];
let order: { id: string; total_minor: number; currency: string } | null;
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => ({
      insert: async (row: { id?: string; action?: string }) => {
        if (table === "webhook_events") {
          if (seen.has(row.id!)) return { error: { message: "duplicate" } };
          seen.add(row.id!);
        }
        if (table === "audit_logs") audits.push(row as { action: string });
        return { error: null };
      },
      delete: () => ({ eq: async (_c: string, id: string) => { seen.delete(id); return { error: null }; } }),
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: order }) }) }),
    }),
  }),
}));

const { POST } = await import("@/app/api/webhooks/payhere/route");

const md5 = (s: string) => createHash("md5").update(s).digest("hex").toUpperCase();
const MID = "1211149", SECRET = "s3cret";

function notice(over: Record<string, string> = {}, secret = SECRET) {
  const f = {
    merchant_id: MID, order_id: "ord-1", payment_id: "320025071278",
    payhere_amount: "2465.00", payhere_currency: "LKR", status_code: "2", method: "VISA", ...over,
  };
  const md5sig = md5(f.merchant_id + f.order_id + f.payhere_amount + f.payhere_currency + f.status_code + md5(secret));
  return new NextRequest("http://localhost/api/webhooks/payhere", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...f, md5sig }).toString(),
  });
}

beforeEach(() => {
  vi.stubEnv("PAYHERE_MERCHANT_ID", MID);
  vi.stubEnv("PAYHERE_MERCHANT_SECRET", SECRET);
  seen.clear(); audits.length = 0; markPaid.mockReset(); markFailed.mockReset();
  order = { id: "ord-1", total_minor: 246500, currency: "LKR" };
});

describe("POST /api/webhooks/payhere", () => {
  it("marks the order paid with PayHere's payment_id", async () => {
    const res = await POST(notice());
    expect(res.status).toBe(200);
    expect(markPaid).toHaveBeenCalledWith(expect.anything(), "ord-1", "320025071278",
      { provider: "payhere", payment_id: "320025071278", method: "VISA" });
  });
  it("ignores a duplicate notice", async () => {
    await POST(notice());
    const res = await POST(notice());
    expect(await res.json()).toMatchObject({ duplicate: true });
    expect(markPaid).toHaveBeenCalledTimes(1);
  });
  it("rejects a bad signature", async () => {
    const res = await POST(notice({}, "wrong"));
    expect(res.status).toBe(400);
    expect(markPaid).not.toHaveBeenCalled();
  });
  it("rejects a missing field", async () => {
    const req = new NextRequest("http://localhost/api/webhooks/payhere", { method: "POST", body: "order_id=x" });
    expect((await POST(req)).status).toBe(400);
  });
  it("returns 503 when PayHere is not configured", async () => {
    vi.stubEnv("PAYHERE_MERCHANT_SECRET", "");
    expect((await POST(notice())).status).toBe(503);
  });
  it("does not fulfil when the amount doesn't match the order", async () => {
    const res = await POST(notice({ payhere_amount: "10.00" }));
    expect(await res.json()).toMatchObject({ mismatch: true });
    expect(markPaid).not.toHaveBeenCalled();
    expect(audits.map((a) => a.action)).toContain("payment.amount_mismatch");
  });
  it("cancels on failed/canceled, ignores pending, audits chargebacks", async () => {
    await POST(notice({ status_code: "-2" }));
    await POST(notice({ status_code: "-1" }));
    expect(markFailed).toHaveBeenCalledTimes(2);
    await POST(notice({ status_code: "0" }));
    expect(markPaid).not.toHaveBeenCalled();
    await POST(notice({ status_code: "-3" }));
    expect(audits.map((a) => a.action)).toContain("payment.chargeback");
  });
  it("frees the dedupe row on handler error so a retry reprocesses", async () => {
    markPaid.mockRejectedValueOnce(new Error("db down"));
    expect((await POST(notice())).status).toBe(500);
    expect((await POST(notice())).status).toBe(200);
    expect(markPaid).toHaveBeenCalledTimes(2);
  });
});
