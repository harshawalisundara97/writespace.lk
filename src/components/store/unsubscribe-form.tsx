"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { EmailPrefToggles } from "@/components/account/email-pref-toggles";
import { saveEmailPreferences } from "@/lib/cart/unsubscribe-actions";
import { UNSUBSCRIBE_ALL, type EmailPrefs } from "@/lib/account/notification-prefs";

// Buttons (not a GET side effect) so email link scanners can't change anything.
export function UnsubscribeForm({ customerId, token, initial }: { customerId: string; token: string; initial: EmailPrefs }) {
  const [prefs, setPrefs] = useState<EmailPrefs>({
    marketing_email: initial.marketing_email, cart_reminders: initial.cart_reminders, back_in_stock: initial.back_in_stock,
  });
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  function save(next: EmailPrefs) {
    setMsg(null);
    start(async () => {
      const res = await saveEmailPreferences(customerId, token, next);
      if (res.ok) { setPrefs(next); setMsg({ text: "Saved — your email preferences are updated.", ok: true }); }
      else setMsg({ text: res.error ?? "Something went wrong", ok: false });
    });
  }

  return (
    <div className="mt-6 space-y-4">
      <EmailPrefToggles value={prefs} onChange={setPrefs} disabled={pending} />
      <div className="flex flex-wrap justify-center gap-3">
        <Button disabled={pending} onClick={() => save(prefs)}>{pending ? "Saving…" : "Save preferences"}</Button>
        <Button variant="outline" disabled={pending} onClick={() => save(UNSUBSCRIBE_ALL)}>Unsubscribe from all</Button>
      </div>
      {msg && <p role="status" className={msg.ok ? "font-medium text-mint" : "text-sm text-accent"}>{msg.text}</p>}
    </div>
  );
}
