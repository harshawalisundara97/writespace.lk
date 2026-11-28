"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveGuestDetails } from "@/lib/auth/guest-actions";

// CUST-04: offered on the order confirmation page to signed-out shoppers. The email is the
// order's and isn't editable — orders attach to the account once that email is verified.
export function SaveDetails({ orderId, email }: { orderId: string; email: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exists, setExists] = useState(false);
  const [verify, setVerify] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    const res = await saveGuestDetails(orderId, password);
    setLoading(false);
    if (!res.ok) { setError(res.error); setExists(res.state === "exists"); return; }
    if (res.state === "verify") { setVerify(true); return; }
    router.replace(`/checkout/confirmation/${orderId}?account=created`);
    router.refresh();
  }

  if (verify) {
    return (
      <div className="mt-6 rounded-2xl border border-line p-6" role="status">
        <h2 className="font-display text-lg font-semibold">Check your inbox</h2>
        <p className="mt-1 text-sm text-ink-soft">
          We sent a link to <span className="font-medium text-ink break-all">{email}</span>. Once you verify it,
          this order and any earlier guest orders with that email appear in your account.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-line p-6">
      <div className="flex items-start gap-3">
        <UserPlus className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
        <div>
          <h2 className="font-display text-lg font-semibold">Save your details</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Set a password to track this order, check out faster and keep your delivery address.
          </p>
        </div>
      </div>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm text-ink-soft">Email</span>
          <input
            name="email" type="email" value={email} readOnly aria-readonly
            className="h-11 w-full rounded-xl border border-line bg-paper-2 px-3 text-ink-soft outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-ink-soft">Password</span>
          <input
            name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password"
            className="h-11 w-full rounded-xl border border-line bg-paper px-3 outline-none focus:ring-2 focus:ring-brand/30"
          />
          <span className="mt-1 block text-xs text-ink-soft">At least 8 characters.</span>
        </label>
        {error && (
          <p className="text-sm text-accent" role="alert">
            {error}{" "}
            {exists && <Link href={`/login?next=${encodeURIComponent("/account/orders")}`} className="underline">Sign in</Link>}
          </p>
        )}
        <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
          {loading ? "Saving…" : "Create account"}
        </Button>
      </form>
    </div>
  );
}
