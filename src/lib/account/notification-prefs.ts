// Notification preferences — CUST-08. Pure rules shared by the account page,
// the tokenised /unsubscribe page and the senders (NEXT-005 back-in-stock,
// NEXT-006 cart reminders). DB columns live on `customers` (0017, 0027).
import { z } from "zod";

export const ORDER_CHANNELS = ["email", "whatsapp"] as const;
export type OrderChannel = (typeof ORDER_CHANNELS)[number];

/** Email kinds a shopper can switch off (order emails are transactional and always sent). */
export interface EmailPrefs {
  marketing_email: boolean;
  cart_reminders: boolean;
  back_in_stock: boolean;
}

export interface NotificationPrefs extends EmailPrefs {
  /** "whatsapp" = email + WhatsApp. Stored only; WhatsApp sending isn't built. */
  order_channel: OrderChannel;
}

export interface PrefsRow {
  marketing_email_opt_in: boolean;
  cart_reminders_opt_out: boolean;
  back_in_stock_opt_out: boolean;
  order_updates_channel: string;
}

export const PREFS_COLUMNS = "marketing_email_opt_in,cart_reminders_opt_out,back_in_stock_opt_out,order_updates_channel";

/** Marketing is opt-in (consent); service emails are on until switched off. */
export const DEFAULT_PREFS: NotificationPrefs = { marketing_email: false, cart_reminders: true, back_in_stock: true, order_channel: "email" };

export function prefsFromRow(row: Partial<PrefsRow> | null | undefined): NotificationPrefs {
  if (!row) return { ...DEFAULT_PREFS };
  return {
    marketing_email: row.marketing_email_opt_in === true,
    cart_reminders: row.cart_reminders_opt_out !== true,
    back_in_stock: row.back_in_stock_opt_out !== true,
    order_channel: row.order_updates_channel === "whatsapp" ? "whatsapp" : "email",
  };
}

/** Columns for the email kinds only (the unsubscribe page never touches the order channel). */
export function emailPrefsToRow(p: EmailPrefs): Omit<PrefsRow, "order_updates_channel"> {
  return {
    marketing_email_opt_in: p.marketing_email,
    cart_reminders_opt_out: !p.cart_reminders,
    back_in_stock_opt_out: !p.back_in_stock,
  };
}

export function prefsToRow(p: NotificationPrefs): PrefsRow {
  return { ...emailPrefsToRow(p), order_updates_channel: p.order_channel };
}

export const emailPrefsSchema = z.object({
  marketing_email: z.boolean(),
  cart_reminders: z.boolean(),
  back_in_stock: z.boolean(),
}).strict();

export const prefsSchema = emailPrefsSchema.extend({ order_channel: z.enum(ORDER_CHANNELS) }).strict();

export const UNSUBSCRIBE_ALL: EmailPrefs = { marketing_email: false, cart_reminders: false, back_in_stock: false };

/** Validates account-page input. WhatsApp needs a phone number on the profile. */
export function validatePrefs(raw: unknown, phone: string | null | undefined):
  { ok: true; prefs: NotificationPrefs } | { ok: false; error: string } {
  const parsed = prefsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Invalid preferences" };
  if (parsed.data.order_channel === "whatsapp" && !phone?.trim()) {
    return { ok: false, error: "Add a phone number to your profile to choose WhatsApp." };
  }
  return { ok: true, prefs: parsed.data };
}

export interface AlertRecipient { id: string; email: string; customer_id: string | null }

/**
 * Back-in-stock alerts that may be sent: drops alerts whose account — by
 * customer_id, or by the same email (case-insensitive) — switched these emails off.
 */
export function allowedAlerts<T extends AlertRecipient>(
  alerts: T[], optedOut: { ids: Iterable<string>; emails: Iterable<string> },
): T[] {
  const ids = new Set(optedOut.ids);
  const emails = new Set([...optedOut.emails].map((e) => e.toLowerCase()));
  return alerts.filter((a) => !(a.customer_id && ids.has(a.customer_id)) && !emails.has(a.email.toLowerCase()));
}
