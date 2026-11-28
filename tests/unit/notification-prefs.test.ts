import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFS, UNSUBSCRIBE_ALL, allowedAlerts, emailPrefsSchema, emailPrefsToRow, prefsFromRow, prefsToRow, validatePrefs,
} from "@/lib/account/notification-prefs";

describe("notification prefs mapping", () => {
  it("defaults: marketing off (opt-in), service emails on, email channel", () => {
    expect(prefsFromRow(null)).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS).toEqual({ marketing_email: false, cart_reminders: true, back_in_stock: true, order_channel: "email" });
  });
  it("maps DB opt-outs to toggles and back", () => {
    const row = { marketing_email_opt_in: true, cart_reminders_opt_out: true, back_in_stock_opt_out: false, order_updates_channel: "whatsapp" };
    const prefs = prefsFromRow(row);
    expect(prefs).toEqual({ marketing_email: true, cart_reminders: false, back_in_stock: true, order_channel: "whatsapp" });
    expect(prefsToRow(prefs)).toEqual(row);
  });
  it("unknown channel falls back to email", () => {
    expect(prefsFromRow({ order_updates_channel: "sms" }).order_channel).toBe("email");
  });
  it("unsubscribe-all switches off every email kind, never the order channel", () => {
    expect(emailPrefsToRow(UNSUBSCRIBE_ALL)).toEqual({ marketing_email_opt_in: false, cart_reminders_opt_out: true, back_in_stock_opt_out: true });
    expect("order_updates_channel" in emailPrefsToRow(UNSUBSCRIBE_ALL)).toBe(false);
  });
  it("email-prefs schema rejects extra keys (token page can't set the channel)", () => {
    expect(emailPrefsSchema.safeParse({ ...UNSUBSCRIBE_ALL, order_channel: "whatsapp" }).success).toBe(false);
    expect(emailPrefsSchema.safeParse(UNSUBSCRIBE_ALL).success).toBe(true);
  });
});

describe("validatePrefs", () => {
  const base = { marketing_email: true, cart_reminders: true, back_in_stock: false, order_channel: "email" };
  it("accepts valid input", () => {
    expect(validatePrefs(base, null)).toEqual({ ok: true, prefs: base });
  });
  it("rejects bad shapes", () => {
    expect(validatePrefs({ ...base, marketing_email: "yes" }, null).ok).toBe(false);
    expect(validatePrefs({ ...base, order_channel: "sms" }, null).ok).toBe(false);
    expect(validatePrefs(null, null).ok).toBe(false);
  });
  it("WhatsApp needs a phone number", () => {
    expect(validatePrefs({ ...base, order_channel: "whatsapp" }, "  ").ok).toBe(false);
    expect(validatePrefs({ ...base, order_channel: "whatsapp" }, "+94 77 123 4567").ok).toBe(true);
  });
});

describe("allowedAlerts", () => {
  const alerts = [
    { id: "a1", email: "guest@example.com", customer_id: null },
    { id: "a2", email: "member@example.com", customer_id: "c1" },
    { id: "a3", email: "Optout@Example.com", customer_id: null },
    { id: "a4", email: "other@example.com", customer_id: "c2" },
  ];
  it("drops alerts of opted-out accounts by id or email (case-insensitive)", () => {
    const res = allowedAlerts(alerts, { ids: ["c1"], emails: ["optout@example.com"] });
    expect(res.map((a) => a.id)).toEqual(["a1", "a4"]);
  });
  it("keeps everything when nobody opted out", () => {
    expect(allowedAlerts(alerts, { ids: [], emails: [] })).toHaveLength(4);
  });
});
