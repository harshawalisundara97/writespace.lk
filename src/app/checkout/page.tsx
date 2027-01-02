import Link from "next/link";
import { CheckoutClient } from "@/components/checkout/checkout-client";
import { getCartId } from "@/lib/cart/actions";
import { issueFormToken } from "@/lib/security/form-token";
import { getCartSummary } from "@/lib/cart/summary";
import { Button } from "@/components/ui/button";
import { GoogleButton } from "@/components/auth/google-button";
import { isGoogleAuthEnabled } from "@/lib/auth/oauth";
import { getMyAddresses } from "@/lib/account/addresses";
import { getCurrentUser } from "@/lib/auth/user";
import { getStoreSettings } from "@/lib/catalog/queries";
import { toCodSettings } from "@/lib/checkout/cod";
import { isOnlinePaymentReady } from "@/lib/payments/online";
import { toGiftSettings } from "@/lib/checkout/gift";
import { toLoyaltySettings } from "@/lib/loyalty/rules";
import { getMyLoyalty } from "@/lib/loyalty/queries";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [summary, savedAddresses, user, settings] = await Promise.all([getCartSummary(), getMyAddresses(), getCurrentUser(), getStoreSettings()]);
  const loyaltySettings = toLoyaltySettings(settings);
  const loyalty = user && loyaltySettings.loyalty_enabled ? { settings: loyaltySettings, balance: (await getMyLoyalty()).balance } : null;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const onlineEnabled = isOnlinePaymentReady();
  const pk = onlineEnabled ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? null : null;

  if (summary.lines.length === 0) {
    return (
      <div className="ws-container grid min-h-[50vh] place-items-center py-16 text-center">
        <div>
          <h1 className="font-display text-2xl font-semibold">Your cart is empty</h1>
          <p className="mt-2 text-ink-soft">Add a few things before checking out.</p>
          <Link href="/products"><Button className="mt-5">Browse products</Button></Link>
        </div>
      </div>
    );
  }

  const cartId = await getCartId();
  const formToken = cartId ? issueFormToken(cartId) : "";

  return (
    <div className="ws-container py-10">
      <h1 className="mb-8 font-display text-3xl font-semibold">Checkout</h1>
      {!user && isGoogleAuthEnabled(process.env) && (
        <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-line bg-paper-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-soft">
            Check out faster and track this order — or{" "}
            <Link href="/login?next=/checkout" className="text-accent hover:underline">sign in with email</Link>.
          </p>
          <GoogleButton next="/checkout" className="sm:w-64 sm:shrink-0" />
        </div>
      )}
      <CheckoutClient
        key={cartId}
        formToken={formToken}
        lines={summary.lines}
        totals={summary.totals}
        deliveryTotals={summary.deliveryTotals}
        deliveryMethods={summary.deliveryMethods}
        currency={summary.currency}
        publishableKey={pk}
        onlineEnabled={onlineEnabled}
        siteUrl={siteUrl}
        savedAddresses={savedAddresses}
        defaultEmail={user?.email ?? ""}
        cod={toCodSettings(settings)}
        gift={toGiftSettings(settings)}
        loyalty={loyalty}
      />
    </div>
  );
}
