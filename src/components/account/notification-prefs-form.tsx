"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmailPrefToggles } from "@/components/account/email-pref-toggles";
import { updateNotificationPrefs } from "@/lib/account/notification-actions";
import type { NotificationPrefs, OrderChannel } from "@/lib/account/notification-prefs";

const CHANNELS: { id: OrderChannel; label: string; hint: string }[] = [
  { id: "email", label: "Email", hint: "Order confirmations, shipping and delivery updates." },
  { id: "whatsapp", label: "Email + WhatsApp", hint: "We'll also message your profile phone number once WhatsApp updates launch." },
];

export function NotificationPrefsForm({ initial, hasPhone }: { initial: NotificationPrefs; hasPhone: boolean }) {
  const router = useRouter();
  const [prefs, setPrefs] = useState<NotificationPrefs>(initial);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [pending, start] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    start(async () => {
      const res = await updateNotificationPrefs(prefs);
      setMsg({ text: res.ok ? "Preferences saved" : res.error ?? "Could not save", ok: res.ok });
      if (res.ok) router.refresh();
    });
  }

  return (
    <form onSubmit={save} className="max-w-md space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm text-ink-soft">Emails</legend>
        <EmailPrefToggles value={prefs} onChange={(next) => setPrefs({ ...prefs, ...next })} disabled={pending} />
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm text-ink-soft">Order updates</legend>
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
          {CHANNELS.map((c) => (
            <li key={c.id}>
              <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
                <input
                  type="radio" name="order_channel" value={c.id} checked={prefs.order_channel === c.id} disabled={pending}
                  onChange={() => setPrefs({ ...prefs, order_channel: c.id })}
                  className="mt-1 h-4 w-4 shrink-0 accent-brand"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{c.label}</span>
                  <span className="block text-sm text-ink-soft">{c.hint}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        {prefs.order_channel === "whatsapp" && !hasPhone && (
          <p className="text-sm text-accent">Add a phone number above to choose WhatsApp.</p>
        )}
      </fieldset>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save preferences"}</Button>
        {msg && <span role="status" className={msg.ok ? "text-sm text-mint" : "text-sm text-accent"}>{msg.text}</span>}
      </div>
    </form>
  );
}
