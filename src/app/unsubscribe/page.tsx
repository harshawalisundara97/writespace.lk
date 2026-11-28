import type { Metadata } from "next";
import { UnsubscribeForm } from "@/components/store/unsubscribe-form";
import { unsubscribeSecret, verifyUnsubscribeToken } from "@/lib/cart/abandoned";
import { getPrefsForCustomer } from "@/lib/account/notification-queries";

export const metadata: Metadata = { title: "Email preferences", robots: { index: false } };

type SP = Record<string, string | string[] | undefined>;

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const c = typeof sp.c === "string" ? sp.c : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  const prefs = verifyUnsubscribeToken(c, t, unsubscribeSecret()) ? await getPrefsForCustomer(c) : null;
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-3xl font-semibold">Email preferences</h1>
      {prefs ? (
        <>
          <p className="mt-3 text-ink-soft">Choose which emails you get from WriteSpace.lk. Order emails are always sent.</p>
          <UnsubscribeForm customerId={c} token={t} initial={prefs} />
        </>
      ) : (
        <p className="mt-3 text-ink-soft">This unsubscribe link is invalid or has expired. Contact us and we&apos;ll update your preferences.</p>
      )}
    </div>
  );
}
