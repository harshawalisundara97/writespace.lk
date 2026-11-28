"use client";

import type { EmailPrefs } from "@/lib/account/notification-prefs";

export const EMAIL_PREF_ITEMS: { key: keyof EmailPrefs; label: string; hint: string }[] = [
  { key: "marketing_email", label: "News and offers", hint: "New arrivals, back-to-school deals and occasional promotions." },
  { key: "cart_reminders", label: "Cart reminders", hint: "One email if you leave items in your cart." },
  { key: "back_in_stock", label: "Back-in-stock alerts", hint: "When an item you asked about is available again." },
];

// Shared by /account/profile and /unsubscribe so both edit the same flags.
export function EmailPrefToggles({ value, onChange, disabled }: {
  value: EmailPrefs; onChange: (next: EmailPrefs) => void; disabled?: boolean;
}) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper text-left">
      {EMAIL_PREF_ITEMS.map((item) => (
        <li key={item.key}>
          <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
            <input
              type="checkbox" checked={value[item.key]} disabled={disabled}
              onChange={(e) => onChange({ ...value, [item.key]: e.target.checked })}
              className="mt-1 h-4 w-4 shrink-0 accent-brand"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{item.label}</span>
              <span className="block text-sm text-ink-soft">{item.hint}</span>
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
